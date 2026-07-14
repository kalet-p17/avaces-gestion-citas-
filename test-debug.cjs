const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false, args: ['--start-maximized'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('http://localhost:5174', { waitUntil: 'networkidle', timeout: 30000 });
  
  // Login
  await page.fill('input[type="email"]', 'aprendiz@test.com');
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);

  const enterBtn = page.getByRole('button', { name: /entrar al panel/i });
  if (await enterBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await enterBtn.click();
    await page.waitForTimeout(3000);
  }

  console.log('URL:', page.url());
  
  // Debug: ver HTML de las tarjetas de citas
  const cardsHtml = await page.locator('.appointment-card').first().innerHTML().catch(() => 'NO ENCONTRADO');
  console.log('=== HTML PRIMERA TARJETA ===');
  console.log(cardsHtml);
  
  // Buscar TODOS los botones
  const allButtons = await page.locator('button').allTextContents();
  console.log('\n=== TODOS LOS BOTONES EN LA PÁGINA ===');
  allButtons.forEach((t, i) => console.log(`  [${i}] "${t.trim()}"`));
  
  // Buscar botones con texto Editar
  const editBtns = page.locator('button', { hasText: 'Editar' });
  console.log(`\nBotones con "Editar": ${await editBtns.count()}`);
  
  // Buscar botones con texto Cancelar
  const cancelBtns = page.locator('button', { hasText: 'Cancelar' });
  console.log(`Botones con "Cancelar": ${await cancelBtns.count()}`);

  // Debug: ver la sección de overview
  const overviewSection = await page.locator('.overview-section').first().innerHTML().catch(() => 'NO ENCONTRADO');
  console.log('\n=== HTML PRIMERA SECCIÓN OVERVIEW ===');
  console.log(overviewSection.substring(0, 2000));

  if (consoleErrors.length > 0) {
    console.log('\n=== ERRORES DE CONSOLA ===');
    consoleErrors.forEach(e => console.log('  -', e));
  }
  
  await page.waitForTimeout(5000);
  await browser.close();
})().catch(err => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
