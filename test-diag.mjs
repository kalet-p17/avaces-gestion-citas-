/**
 * Quick diagnostic test - checks if the app renders at all
 */
import { chromium } from '@playwright/test';

async function diagnose() {
  const browser = await chromium.launch({ headless: false, args: ['--start-maximized'], viewport: null });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const jsErrors = [];
  page.on('pageerror', err => {
    jsErrors.push(err.message);
    console.log(`[JS ERROR] ${err.message}`);
  });
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`[CONSOLE ERROR] ${msg.text()}`);
    }
  });

  console.log('Navigating to login...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  const rootHTML = await page.evaluate(() => document.getElementById('root')?.innerHTML?.substring(0, 500));
  console.log(`Root HTML length: ${rootHTML?.length || 0}`);
  console.log(`Root HTML preview: ${rootHTML?.substring(0, 200)}`);

  if (rootHTML?.length > 10) {
    console.log('App is rendering! Checking login form...');
    const emailVisible = await page.locator('#sena-email').isVisible().catch(() => false);
    console.log(`Email input visible: ${emailVisible}`);

    if (emailVisible) {
      await page.locator('#sena-email').fill('aprendiz@test.com');
      await page.locator('#sena-password').fill('123456');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(3000);

      // Check for welcome card
      const welcomeVisible = await page.locator('.sena-welcome-card').isVisible().catch(() => false);
      console.log(`Welcome card visible: ${welcomeVisible}`);

      if (welcomeVisible) {
        await page.locator('.sena-enter-btn').click();
        await page.waitForTimeout(3000);

        const dashboardHTML = await page.evaluate(() => document.getElementById('root')?.innerHTML?.substring(0, 500));
        console.log(`Dashboard HTML length: ${dashboardHTML?.length || 0}`);

        const sidebarLinks = await page.locator('.sidebar-link').count();
        console.log(`Sidebar links: ${sidebarLinks}`);

        const tabs = await page.locator('.admin-tab').count();
        console.log(`Tabs: ${tabs}`);

        await page.screenshot({ path: './screenshots/diag-dashboard.png' });
      }
    }
  } else {
    console.log('App NOT rendering! Root is empty.');
    await page.screenshot({ path: './screenshots/diag-blank.png' });
  }

  console.log(`\nJS Errors captured: ${jsErrors.length}`);
  jsErrors.forEach(e => console.log(`  - ${e.substring(0, 200)}`));

  await browser.close();
}

diagnose().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
