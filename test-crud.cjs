const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false, args: ['--start-maximized'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

  // === LOGIN ===
  await page.goto('http://localhost:5174', { waitUntil: 'networkidle', timeout: 30000 });
  await page.fill('input[type="email"]', 'aprendiz@test.com');
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);
  const enterBtn = page.getByRole('button', { name: /entrar al panel/i });
  if (await enterBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await enterBtn.click();
    await page.waitForTimeout(3000);
  }

  // === CREAR CITA NUEVA ===
  console.log('=== CREANDO CITA ===');
  await page.locator('button').filter({ hasText: 'Mis Citas' }).click();
  await page.waitForTimeout(1000);
  await page.locator('button').filter({ hasText: /nueva cita/i }).click();
  await page.waitForTimeout(2000);

  // Seleccionar primera dependencia válida
  const depSelect = page.locator('.modal-content select').first();
  for (const opt of await depSelect.locator('option').all()) {
    const val = await opt.getAttribute('value');
    if (val && val !== '') { await depSelect.selectOption(val); break; }
  }
  await page.waitForTimeout(1500);

  // Fecha próximo lunes
  const d = new Date();
  d.setDate(d.getDate() + ((1 + 7 - d.getDay()) % 7 || 7));
  await page.locator('.modal-content input[type="date"]').fill(d.toISOString().split('T')[0]);
  await page.waitForTimeout(2000);

  // Slot
  const slots = page.locator('.slot-option:not(.unavailable)');
  if (await slots.count() > 0) await slots.first().click();

  // Motivo (más de 10 chars)
  await page.locator('.modal-content textarea').first().fill('Cita de prueba para verificar CRUD completo de Editar y Cancelar en el sistema');
  
  // Submit y esperar
  await page.locator('.modal-content button[type="submit"]').click();
  await page.waitForTimeout(5000);
  
  // Ver toast
  const toast = await page.locator('[data-sonner-toaster] li').first().textContent().catch(() => 'NO TOAST');
  console.log('Toast crear:', toast);
  
  // Si modal sigue abierto, cerrar
  if (await page.locator('.modal-overlay').isVisible({ timeout: 1000 }).catch(() => false)) {
    await page.locator('.modal-overlay').click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(1000);
  }

  // === IR A RESUMEN ===
  await page.locator('button').filter({ hasText: 'Resumen' }).click();
  await page.waitForTimeout(2000);
  
  const cards = await page.locator('.appointment-card').count();
  const editBtns = await page.locator('button').filter({ hasText: 'Editar' }).count();
  const cancelBtns = await page.locator('button').filter({ hasText: 'Cancelar' }).count();
  console.log(`Citas: ${cards}, Editar: ${editBtns}, Cancelar: ${cancelBtns}`);
  
  await page.screenshot({ path: './test-screenshots/50-resumen.png', fullPage: true });

  // === TEST EDITAR ===
  if (editBtns > 0) {
    console.log('\n=== TEST EDITAR ===');
    page.removeAllListeners('dialog');
    let dialogMsg = '';
    let dialogAppeared = false;
    page.on('dialog', async d => { dialogMsg = d.message(); dialogAppeared = true; await d.accept(); });
    
    await page.locator('button').filter({ hasText: 'Editar' }).first().click();
    await page.waitForTimeout(3000);
    
    await page.screenshot({ path: './test-screenshots/51-editar.png', fullPage: true });
    
    const modalVis = await page.locator('.modal-overlay').isVisible({ timeout: 2000 }).catch(() => false);
    const formVis = await page.locator('.appointment-form').isVisible({ timeout: 1000 }).catch(() => false);
    
    if (modalVis && formVis && !dialogAppeared) {
      console.log('✅ EDITAR FUNCIONA - Modal de edición abierto');
      
      // Modificar el motivo
      const textarea = page.locator('.appointment-form textarea').first();
      if (await textarea.count() > 0) {
        await textarea.clear();
        await textarea.fill('Motivo editado desde Playwright - verificación de CRUD');
        console.log('  Motivo editado');
      }
      
      await page.screenshot({ path: './test-screenshots/52-modal-editar.png', fullPage: true });
      
      // Submit edición
      const editSubmit = page.locator('.appointment-form button[type="submit"]');
      if (await editSubmit.isVisible().catch(() => false)) {
        await editSubmit.click();
        await page.waitForTimeout(3000);
        
        const editToast = await page.locator('[data-sonner-toaster] li').first().textContent().catch(() => 'NO TOAST');
        console.log('  Toast edición:', editToast);
        await page.screenshot({ path: './test-screenshots/53-despues-editar.png', fullPage: true });
      }
      
      // Cerrar modal si sigue abierto
      if (await page.locator('.modal-overlay').isVisible({ timeout: 1000 }).catch(() => false)) {
        const closeBtn = page.locator('.modal-content button').filter({ hasText: /cancelar|cerrar/i }).first();
        if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click();
        await page.waitForTimeout(500);
      }
    } else if (dialogAppeared) {
      console.log('❌ BUG: Editar dispara dialog de:', dialogMsg);
    } else {
      console.log('❌ Modal no abrió');
    }
  }

  // === TEST CANCELAR ===
  const cancelBtns2 = await page.locator('button').filter({ hasText: 'Cancelar' }).count();
  if (cancelBtns2 > 0) {
    console.log('\n=== TEST CANCELAR ===');
    page.removeAllListeners('dialog');
    let cancelDialog = false;
    let cancelMsg = '';
    page.on('dialog', async d => { cancelMsg = d.message(); cancelDialog = true; await d.accept(); });
    
    await page.locator('button').filter({ hasText: 'Cancelar' }).first().click();
    await page.waitForTimeout(3000);
    
    await page.screenshot({ path: './test-screenshots/54-cancelar.png', fullPage: true });
    
    const cancelToast = await page.locator('[data-sonner-toaster] li').first().textContent().catch(() => 'NO TOAST');
    console.log(`  Dialog: ${cancelDialog} "${cancelMsg}"`);
    console.log(`  Toast: "${cancelToast}"`);
    
    if (cancelDialog && cancelMsg.includes('cancelar')) {
      console.log('✅ CANCELAR FUNCIONA');
    }
  }

  console.log('\n=== ERRORES ===');
  errors.forEach(e => console.log('  -', e));
  
  console.log('\nNavegador abierto 8 segundos...');
  await page.waitForTimeout(8000);
  await browser.close();
  console.log('=== FIN ===');
})().catch(err => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
