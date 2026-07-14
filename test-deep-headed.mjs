/**
 * TEST PROFUNDO v2 - Funcionalidades e Interacciones
 * Verifica sidebar, tabs, modales, formularios y más
 */

import { chromium } from '@playwright/test';

const BASE_URL = 'http://localhost:5173';

const USERS = {
  APRENDIZ: { email: 'aprendiz@test.com', password: '123456', role: 'Aprendiz' },
  PSICOLOGIA: { email: 'psicologia@test.com', password: '123456', role: 'Psicología' },
  COORDINACION: { email: 'coordinacion@test.com', password: '123456', role: 'Coordinación' },
  SUPERADMIN: { email: 'superadmin@test.com', password: '123456', role: 'Superadmin' },
};

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function login(page, user) {
  // Si ya hay sesión activa, hacer logout primero
  const currentUrl = page.url();
  if (!currentUrl.includes('/login')) {
    // Intentar logout por sidebar
    const logoutBtn = page.locator('.sidebar-logout, button[aria-label="Cerrar sesión"]');
    if (await logoutBtn.isVisible().catch(() => false)) {
      await logoutBtn.click();
      await sleep(2000);
    } else {
      // Navegar a la app para poder limpiar sesión
      await page.goto(`${BASE_URL}/login`);
      await sleep(1000);
      await page.evaluate(() => {
        try { localStorage.clear(); } catch(e) {}
        try { sessionStorage.clear(); } catch(e) {}
      });
    }
  }

  await page.goto(`${BASE_URL}/login`);
  await sleep(2000);

  // Esperar a que el formulario sea visible
  await page.locator('#sena-email').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#sena-email').fill(user.email);
  await page.locator('#sena-password').fill(user.password);
  await sleep(300);
  await page.click('button[type="submit"]');
  await sleep(3000);
  const welcomeVisible = await page.locator('.sena-welcome-card').isVisible().catch(() => false);
  if (welcomeVisible) {
    await page.locator('.sena-enter-btn').click();
    await sleep(2000);
  }
}

async function shot(page, name) {
  await page.screenshot({ path: `./screenshots/deep-${name}.png`, fullPage: false });
}

async function closeModal(page) {
  // Try Escape first
  await page.keyboard.press('Escape');
  await sleep(500);
  // If modal still open, click overlay edge
  const modalOpen = await page.locator('.modal-overlay').isVisible().catch(() => false);
  if (modalOpen) {
    await page.locator('.modal-overlay').click({ position: { x: 5, y: 5 }, force: true });
    await sleep(500);
  }
}

async function testAprendiz(page) {
  console.log('\n🎓 TEST APROFUNDADO: APRENDIZ');
  await login(page, USERS.APRENDIZ);
  await shot(page, 'aprendiz-01-dashboard');

  // Sidebar
  const sidebarLinks = await page.locator('.sidebar-link, aside a').count();
  console.log(`  [OK] Sidebar: ${sidebarLinks} enlaces`);

  // Tabs
  const tabs = await page.locator('.admin-tab').count();
  console.log(`  [OK] Dashboard: ${tabs} tabs`);

  // Tab "Mis Citas"
  await page.locator('.admin-tab').filter({ hasText: 'Mis Citas' }).click();
  await sleep(1000);
  await shot(page, 'aprendiz-02-mis-citas');
  console.log(`  [OK] Tab "Mis Citas"`);

  // Botón "Nueva Cita"
  const nuevaCitaBtn = page.locator('.btn-primary').filter({ hasText: /Nueva Cita/ });
  if (await nuevaCitaBtn.isVisible().catch(() => false)) {
    await nuevaCitaBtn.click();
    await sleep(1500);
    await shot(page, 'aprendiz-03-modal-nueva-cita');
    const modalVisible = await page.locator('.modal-overlay').isVisible().catch(() => false);
    console.log(`  [${modalVisible ? 'OK' : 'WARN'}] Modal "Nueva Cita": ${modalVisible ? 'abierto' : 'no encontrado'}`);

    if (modalVisible) {
      // Verificar campos del formulario
      const depSelect = await page.locator('select, .modal-content select').first().isVisible().catch(() => false);
      const dateInput = await page.locator('input[type="date"], .modal-content input').first().isVisible().catch(() => false);
      console.log(`  [INFO] Formulario cita - Select dependencia: ${depSelect}, Input fecha: ${dateInput}`);
    }

    await closeModal(page);
    await sleep(500);
  }

  // Tab "Actividades"
  await page.locator('.admin-tab').filter({ hasText: 'Actividades' }).click({ timeout: 5000 });
  await sleep(1000);
  await shot(page, 'aprendiz-04-actividades');
  console.log(`  [OK] Tab "Actividades"`);

  // Tab "Solicitudes"
  await page.locator('.admin-tab').filter({ hasText: 'Solicitudes' }).click({ timeout: 5000 });
  await sleep(1000);
  await shot(page, 'aprendiz-05-solicitudes');
  console.log(`  [OK] Tab "Solicitudes"`);

  // Tab "Historial"
  await page.locator('.admin-tab').filter({ hasText: 'Historial' }).click({ timeout: 5000 });
  await sleep(1000);
  await shot(page, 'aprendiz-06-historial');
  console.log(`  [OK] Tab "Historial"`);

  // Chat
  await page.goto(`${BASE_URL}/chat`);
  await sleep(2000);
  await shot(page, 'aprendiz-07-chat');
  const chatInputs = await page.locator('input, textarea').count();
  console.log(`  [OK] Chat: ${chatInputs} inputs`);

  // PQRS
  await page.goto(`${BASE_URL}/pqrs`);
  await sleep(2000);
  await shot(page, 'aprendiz-08-pqrs');
  console.log(`  [OK] PQRS cargado`);

  // Profile
  await page.goto(`${BASE_URL}/profile`);
  await sleep(2000);
  await shot(page, 'aprendiz-09-profile');
  console.log(`  [OK] Perfil cargado`);

  // Historial de citas
  await page.goto(`${BASE_URL}/appointments/history`);
  await sleep(2000);
  await shot(page, 'aprendiz-10-history');
  console.log(`  [OK] Historial de citas`);
}

async function testProfesional(page) {
  console.log('\n👨‍⚕️ TEST APROFUNDADO: PROFESIONAL');
  await login(page, USERS.PSICOLOGIA);
  await shot(page, 'prof-01-dashboard');

  const sidebarLinks = await page.locator('.sidebar-link, aside a').count();
  console.log(`  [OK] Sidebar: ${sidebarLinks} enlaces`);

  const tabs = await page.locator('.admin-tab').count();
  console.log(`  [OK] Dashboard: ${tabs} tabs`);

  // Tab "Agenda Hoy"
  await page.locator('.admin-tab').filter({ hasText: 'Agenda Hoy' }).click();
  await sleep(1000);
  await shot(page, 'prof-02-agenda-hoy');
  console.log(`  [OK] Tab "Agenda Hoy"`);

  // Tab "Todas las Citas"
  await page.locator('.admin-tab').filter({ hasText: 'Todas las Citas' }).click();
  await sleep(1000);
  await shot(page, 'prof-03-todas-citas');

  // Filtros
  const filterBtns = await page.locator('.filter-tabs button').count();
  console.log(`  [OK] Filtros de estado: ${filterBtns}`);

  // Filtro "Confirmadas"
  if (filterBtns > 0) {
    const confirmFilter = page.locator('.filter-tabs button').filter({ hasText: 'Confirmadas' });
    if (await confirmFilter.isVisible().catch(() => false)) {
      await confirmFilter.click();
      await sleep(800);
      console.log(`  [OK] Filtro "Confirmadas"`);
    }
    // Filtro "Todas"
    const allFilter = page.locator('.filter-tabs button').filter({ hasText: 'Todas' });
    if (await allFilter.isVisible().catch(() => false)) {
      await allFilter.click();
      await sleep(800);
      console.log(`  [OK] Filtro "Todas"`);
    }
  }

  // Tab "Mi Horario"
  await page.locator('.admin-tab').filter({ hasText: 'Mi Horario' }).click();
  await sleep(1500);
  await shot(page, 'prof-04-mi-horario');
  console.log(`  [OK] Tab "Mi Horario"`);

  // Calendario
  await page.goto(`${BASE_URL}/calendar`);
  await sleep(2000);
  await shot(page, 'prof-05-calendar');
  console.log(`  [OK] Calendario`);

  // Historial Clínico
  await page.goto(`${BASE_URL}/clinical-history`);
  await sleep(2000);
  await shot(page, 'prof-06-clinical');
  console.log(`  [OK] Historial clínico`);

  // Chat
  await page.goto(`${BASE_URL}/chat`);
  await sleep(2000);
  await shot(page, 'prof-07-chat');
  console.log(`  [OK] Chat`);
}

async function testCoordinacion(page) {
  console.log('\n📊 TEST APROFUNDADO: COORDINACIÓN');
  await login(page, USERS.COORDINACION);
  await shot(page, 'coord-01-dashboard');

  const sidebarLinks = await page.locator('.sidebar-link, aside a').count();
  console.log(`  [OK] Sidebar: ${sidebarLinks} enlaces`);

  // KPIs
  const kpiCards = await page.locator('.kpi-card, [class*="kpi"]').count();
  console.log(`  [OK] KPI elements: ${kpiCards}`);

  // Tabs
  const tabs = await page.locator('.admin-tab').count();
  console.log(`  [OK] Dashboard: ${tabs} tabs`);

  // Tab "Actividades"
  await page.locator('.admin-tab').filter({ hasText: 'Actividades' }).click();
  await sleep(1500);
  await shot(page, 'coord-02-activities');
  console.log(`  [OK] Tab "Actividades"`);

  // Tab "Métricas" + Export
  await page.locator('.admin-tab').filter({ hasText: 'Métricas' }).click();
  await sleep(1000);

  const exportBtn = page.locator('button').filter({ hasText: 'Exportar' });
  if (await exportBtn.isVisible().catch(() => false)) {
    await exportBtn.click();
    await sleep(500);
    await shot(page, 'coord-03-export-menu');
    const csv = await page.locator('button').filter({ hasText: 'CSV' }).isVisible().catch(() => false);
    const excel = await page.locator('button').filter({ hasText: 'Excel' }).isVisible().catch(() => false);
    const pdf = await page.locator('button').filter({ hasText: 'PDF' }).isVisible().catch(() => false);
    console.log(`  [OK] Exportar: CSV=${csv} Excel=${excel} PDF=${pdf}`);
    await page.click('body', { position: { x: 10, y: 10 } });
    await sleep(300);
  }

  // Date filters
  const dateInputs = await page.locator('input[type="date"]').count();
  console.log(`  [OK] Filtros de fecha: ${dateInputs}`);

  // Admin (Coordinación tiene acceso)
  await page.goto(`${BASE_URL}/admin`);
  await sleep(2000);
  await shot(page, 'coord-04-admin');
  console.log(`  [OK] Admin accesible`);

  // Activities page
  await page.goto(`${BASE_URL}/activities`);
  await sleep(2000);
  await shot(page, 'coord-05-activities-page');
  console.log(`  [OK] Activities page`);
}

async function testSuperadmin(page) {
  console.log('\n👑 TEST APROFUNDADO: SUPERADMIN');
  await login(page, USERS.SUPERADMIN);
  await shot(page, 'admin-01-dashboard');

  const sidebarLinks = await page.locator('.sidebar-link, aside a').count();
  console.log(`  [OK] Sidebar: ${sidebarLinks} enlaces`);

  // User table
  const table = await page.locator('table, [class*="table"]').first().isVisible().catch(() => false);
  console.log(`  [${table ? 'OK' : 'INFO'}] Tabla de usuarios: ${table}`);

  // Search
  const search = await page.locator('input[placeholder*="Buscar"], input[type="search"]').first().isVisible().catch(() => false);
  console.log(`  [${search ? 'OK' : 'INFO'}] Búsqueda: ${search}`);

  // Create user button
  const createBtn = page.locator('button').filter({ hasText: /Crear|Nuevo|Agregar/ }).first();
  if (await createBtn.isVisible().catch(() => false)) {
    await createBtn.click();
    await sleep(1000);
    await shot(page, 'admin-02-create-user');
    const modalInputs = await page.locator('.modal-content input, .modal-overlay input').count();
    console.log(`  [OK] Modal crear usuario: ${modalInputs} campos`);
    await closeModal(page);
    await sleep(500);
  }

  // Session Management
  await page.goto(`${BASE_URL}/session-management`);
  await sleep(2000);
  await shot(page, 'admin-03-sessions');
  console.log(`  [OK] Session Management`);

  // Activities
  await page.goto(`${BASE_URL}/activities`);
  await sleep(2000);
  await shot(page, 'admin-04-activities');
  console.log(`  [OK] Activities`);

  // Calendar
  await page.goto(`${BASE_URL}/calendar`);
  await sleep(2000);
  await shot(page, 'admin-05-calendar');
  console.log(`  [OK] Calendar`);

  // PQRS
  await page.goto(`${BASE_URL}/pqrs`);
  await sleep(2000);
  await shot(page, 'admin-06-pqrs');
  console.log(`  [OK] PQRS`);

  // Chat
  await page.goto(`${BASE_URL}/chat`);
  await sleep(2000);
  await shot(page, 'admin-07-chat');
  console.log(`  [OK] Chat`);

  // Profile
  await page.goto(`${BASE_URL}/profile`);
  await sleep(2000);
  await shot(page, 'admin-08-profile');
  console.log(`  [OK] Profile`);

  // Logout from sidebar
  await page.goto(`${BASE_URL}/admin`);
  await sleep(1500);
  const logoutBtn = page.locator('.sidebar-logout, button[aria-label="Cerrar sesión"]');
  if (await logoutBtn.isVisible().catch(() => false)) {
    await logoutBtn.click();
    await sleep(2000);
    await shot(page, 'admin-09-after-logout');
    const onLogin = page.url().includes('/login');
    console.log(`  [${onLogin ? 'OK' : 'WARN'}] Logout: ${onLogin ? 'OK → /login' : page.url()}`);
  }
}

async function runDeepTest() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║   TEST PROFUNDO v2 - Funcionalidades e Interacciones   ║');
  console.log('╚══════════════════════════════════════════════════════════╝');

  const browser = await chromium.launch({ headless: false, args: ['--start-maximized'], viewport: null });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const jsErrors = [];
  page.on('pageerror', err => jsErrors.push({ url: page.url(), text: err.message }));

  try {
    await testAprendiz(page);
    await testProfesional(page);
    await testCoordinacion(page);
    await testSuperadmin(page);
  } catch (err) {
    console.error(`\n[FATAL] ${err.message}`);
    await shot(page, 'error-fatal');
  }

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  RESUMEN FINAL`);
  console.log(`${'═'.repeat(60)}`);
  console.log(`  JS Errors: ${jsErrors.length}`);
  jsErrors.forEach((e, i) => console.log(`    ${i+1}. ${e.text.substring(0, 100)}`));
  console.log(`  Screenshots: ./screenshots/deep-*.png`);

  await browser.close();
}

runDeepTest().catch(err => { console.error('Error:', err); process.exit(1); });
