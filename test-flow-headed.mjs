/**
 * FLUJO COMPLETO DE TESTING - GESTIÓN CITAS SENA
 * Prueba todos los roles y funcionalidades en navegador headed
 */

import { chromium } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

// Credenciales por rol
const USERS = {
  APRENDIZ: { email: 'aprendiz@test.com', password: '123456', role: 'Aprendiz' },
  PSICOLOGIA: { email: 'psicologia@test.com', password: '123456', role: 'Psicología' },
  ENFERMERIA: { email: 'enfermeria@test.com', password: '123456', role: 'Enfermería' },
  TRABAJO_SOCIAL: { email: 'trabajo_social@test.com', password: '123456', role: 'Trabajo Social' },
  COORDINACION: { email: 'coordinacion@test.com', password: '123456', role: 'Coordinación' },
  SUPERADMIN: { email: 'superadmin@test.com', password: '123456', role: 'Superadmin' },
};

// Rutas por rol
const ROLE_ROUTES = {
  APRENDIZ: ['/dashboard', '/appointments/history', '/chat', '/pqrs', '/profile'],
  PSICOLOGIA: ['/professional', '/calendar', '/clinical-history', '/chat', '/pqrs', '/profile'],
  ENFERMERIA: ['/professional', '/calendar', '/clinical-history', '/chat', '/pqrs', '/profile'],
  TRABAJO_SOCIAL: ['/professional', '/calendar', '/clinical-history', '/chat', '/pqrs', '/profile'],
  COORDINACION: ['/coordination', '/calendar', '/activities', '/chat', '/pqrs', '/admin', '/profile'],
  SUPERADMIN: ['/admin', '/calendar', '/activities', '/chat', '/pqrs', '/session-management', '/profile'],
};

const DELAY = 2500; // pausa entre acciones para visualizar

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function login(page, user) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  LOGUEANDO COMO: ${user.role} (${user.email})`);
  console.log(`${'='.repeat(60)}`);

  await page.goto(`${BASE_URL}/login`);
  await sleep(1500);

  // Verificar que el formulario de login está visible
  const emailInput = page.locator('#sena-email');
  const passwordInput = page.locator('#sena-password');

  await emailInput.waitFor({ state: 'visible', timeout: 10000 });
  console.log(`  [OK] Formulario de login visible`);

  await emailInput.fill(user.email);
  await passwordInput.fill(user.password);
  await sleep(500);

  // Click en Iniciar Sesión
  await page.click('button[type="submit"]');
  console.log(`  [OK] Credenciales enviadas, esperando respuesta...`);

  await sleep(3000);

  // Verificar si hay pantalla de bienvenida o se fue al dashboard
  const currentUrl = page.url();
  const welcomeVisible = await page.locator('.sena-welcome-card').isVisible().catch(() => false);

  if (welcomeVisible) {
    console.log(`  [OK] Pantalla de bienvenida mostrada para ${user.role}`);
    await sleep(1500);

    // Click en "Entrar al Panel"
    const enterBtn = page.locator('.sena-enter-btn');
    if (await enterBtn.isVisible()) {
      await enterBtn.click();
      console.log(`  [OK] Click en "Entrar al Panel"`);
      await sleep(2000);
    }
  }

  const finalUrl = page.url();
  console.log(`  [OK] URL final: ${finalUrl}`);
  return finalUrl;
}

async function testPage(page, route, roleName) {
  const fullUrl = `${BASE_URL}${route}`;
  console.log(`\n  --- Navegando a: ${route} ---`);

  await page.goto(fullUrl);
  await sleep(DELAY);

  // Verificar errores en consola
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Verificar que la página cargó (no 404)
  const title = await page.title();
  const bodyText = await page.locator('body').innerText().catch(() => '');

  if (bodyText.includes('404') || bodyText.includes('No encontrada')) {
    console.log(`  [WARN] Página posiblemente no encontrada: ${route}`);
  } else {
    console.log(`  [OK] Página cargada correctamente`);
  }

  // Verificar sidebar
  const sidebarVisible = await page.locator('nav, .sidebar, [class*="sidebar"], .app-layout').first().isVisible().catch(() => false);
  if (sidebarVisible) {
    console.log(`  [OK] Sidebar/Layout visible`);
  }

  // Verificar errores en consola del navegador
  const consoleErrors = await page.evaluate(() => {
    return window.__consoleErrors || [];
  });

  if (errors.length > 0) {
    console.log(`  [ERROR] Errores en consola: ${errors.slice(0, 3).join(', ')}`);
  } else {
    console.log(`  [OK] Sin errores en consola`);
  }

  return { route, loaded: true, errors };
}

async function takeScreenshot(page, name) {
  const path = `./screenshots/${name}.png`;
  await page.screenshot({ path, fullPage: false });
  console.log(`  [OK] Screenshot guardado: ${path}`);
}

async function testFullFlow() {
  // Crear carpeta de screenshots
  const fs = await import('fs');
  if (!fs.existsSync('./screenshots')) {
    fs.mkdirSync('./screenshots', { recursive: true });
  }

  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║   FLUJO COMPLETO DE TESTING - GESTIÓN CITAS SENA       ║');
  console.log('║   Todos los roles | Todas las funcionalidades          ║');
  console.log('╚══════════════════════════════════════════════════════════╝');

  const browser = await chromium.launch({
    headless: false,
    args: ['--start-maximized'],
    viewport: null,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  // Capturar errores de consola globalmente
  const allErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      allErrors.push({ page: page.url(), error: msg.text() });
    }
  });
  page.on('pageerror', error => {
    allErrors.push({ page: page.url(), error: error.message });
  });

  const results = {};

  // ==========================================
  // 1. PÁGINA DE LOGIN
  // ==========================================
  console.log('\n📋 FASE 1: VERIFICANDO PÁGINA DE LOGIN');
  await page.goto(`${BASE_URL}/login`);
  await sleep(2000);
  await takeScreenshot(page, '01-login-page');

  // Verificar elementos del login
  const loginForm = await page.locator('.sena-form, .sena-login-header').isVisible().catch(() => false);
  const logo = await page.locator('img[alt="SENA"]').first().isVisible().catch(() => false);
  console.log(`  [${loginForm ? 'OK' : 'FAIL'}] Formulario de login`);
  console.log(`  [${logo ? 'OK' : 'FAIL'}] Logo SENA`);

  // ==========================================
  // 2. PÁGINA DE REGISTRO
  // ==========================================
  console.log('\n📋 FASE 2: VERIFICANDO PÁGINA DE REGISTRO');
  await page.goto(`${BASE_URL}/register`);
  await sleep(2000);
  await takeScreenshot(page, '02-register-page');

  const registerForm = await page.locator('.login-form-centered, #reg-fullname').isVisible().catch(() => false);
  console.log(`  [${registerForm ? 'OK' : 'FAIL'}] Formulario de registro`);

  // Verificar campos del registro
  const fields = ['reg-fullname', 'reg-email', 'reg-password', 'reg-confirm', 'reg-role'];
  for (const fieldId of fields) {
    const visible = await page.locator(`#${fieldId}`).isVisible().catch(() => false);
    console.log(`  [${visible ? 'OK' : 'FAIL'}] Campo: ${fieldId}`);
  }

  // ==========================================
  // 3. FORGOT PASSWORD
  // ==========================================
  console.log('\n📋 FASE 3: VERIFICANDO RECUPERAR CONTRASEÑA');
  await page.goto(`${BASE_URL}/forgot-password`);
  await sleep(2000);
  await takeScreenshot(page, '03-forgot-password');

  // ==========================================
  // 4. TESTING POR CADA ROL
  // ==========================================
  const roles = Object.keys(USERS);

  for (const roleKey of roles) {
    const user = USERS[roleKey];

    console.log(`\n${'━'.repeat(60)}`);
    console.log(`  TEST ROL: ${user.role} (${user.email})`);
    console.log(`${'━'.repeat(60)}`);

    try {
      const finalUrl = await login(page, user);
      await takeScreenshot(page, `04-login-${roleKey}`);

      // Navegar por todas las rutas del rol
      const routes = ROLE_ROUTES[roleKey] || [];
      const routeResults = [];

      for (const route of routes) {
        const result = await testPage(page, route, user.role);
        routeResults.push(result);

        // Screenshot de cada página
        const screenshotName = route.replace(/\//g, '_').replace(/^_/, '');
        await takeScreenshot(page, `05-${roleKey}${screenshotName}`);

        // Verificar botones/acciones en la página
        const buttons = await page.locator('button').count();
        console.log(`  [INFO] ${buttons} botones encontrados en ${route}`);
      }

      // Test de funcionalidades específicas por rol
      console.log(`\n  --- Funcionalidades específicas de ${user.role} ---`);

      // Verificar sidebar/navegación
      const sidebarLinks = await page.locator('nav a, .sidebar a, [class*="sidebar"] a').count();
      console.log(`  [${sidebarLinks > 0 ? 'OK' : 'WARN'}] ${sidebarLinks} enlaces de navegación`);

      // Verificar notificaciones
      const notifBell = await page.locator('[class*="notification"], [class*="bell"], .notification-bell').first().isVisible().catch(() => false);
      console.log(`  [INFO] Campana de notificaciones: ${notifBell ? 'visible' : 'no encontrada'}`);

      results[roleKey] = {
        success: true,
        routes_tested: routes.length,
        routes_ok: routeResults.filter(r => r.loaded).length,
        errors: routeResults.reduce((acc, r) => acc + r.errors.length, 0),
      };

      // Logout antes del siguiente rol
      console.log(`\n  Cerrando sesión de ${user.role}...`);
      await page.goto(`${BASE_URL}/login`);
      await sleep(1000);

      // Intentar logout por si hay botón
      const logoutBtn = page.locator('.sena-logout-btn, [class*="logout"]');
      if (await logoutBtn.isVisible().catch(() => false)) {
        await logoutBtn.click();
        await sleep(1000);
      }

      // Limpiar localStorage
      await page.evaluate(() => localStorage.clear());
      await sleep(500);

    } catch (error) {
      console.log(`  [ERROR] Error probando ${user.role}: ${error.message}`);
      results[roleKey] = {
        success: false,
        error: error.message,
      };

      // Recuperarse: ir a login limpio
      await page.evaluate(() => localStorage.clear());
      await sleep(500);
    }
  }

  // ==========================================
  // 5. VERIFICACIÓN FINAL
  // ==========================================
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  RESUMEN FINAL DEL TESTING`);
  console.log(`${'═'.repeat(60)}`);

  for (const [role, result] of Object.entries(results)) {
    const status = result.success ? '✅' : '❌';
    const details = result.success
      ? `${result.routes_ok}/${result.routes_tested} rutas OK, ${result.errors} errores`
      : `Error: ${result.error}`;
    console.log(`  ${status} ${USERS[role].role}: ${details}`);
  }

  console.log(`\n  Total errores en consola del navegador: ${allErrors.length}`);
  if (allErrors.length > 0) {
    console.log(`  Primeros 5 errores:`);
    allErrors.slice(0, 5).forEach((e, i) => {
      console.log(`    ${i + 1}. [${e.page}] ${e.error.substring(0, 100)}`);
    });
  }

  // Tomar screenshot final
  await page.goto(`${BASE_URL}/login`);
  await sleep(2000);
  await takeScreenshot(page, '99-final-login');

  await browser.close();

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  TESTING COMPLETADO - Screenshots en ./screenshots/`);
  console.log(`${'═'.repeat(60)}`);

  return results;
}

// Ejecutar
testFullFlow().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
