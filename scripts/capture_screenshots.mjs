import { chromium } from "playwright";

const BASE = "http://localhost:5174";
const OUT = "manual_assets";

const USERS = {
  APRENDIZ: { email: "aprendiz@test.com", password: "123456" },
  PROFESIONAL: { email: "psicologia@test.com", password: "123456" },
  SUPERADMIN: { email: "admin@test.com", password: "123456" },
};

async function login(page, user) {
  await page.goto(`${BASE}/`);
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  await page.goto(`${BASE}/login`);
  await page.waitForLoadState("networkidle");
  await page.locator("#sena-email").fill(user.email);
  await page.locator("#sena-password").fill(user.password);
  await page.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: /entrar al panel/i }).click({ timeout: 10000 });
  await page.waitForTimeout(2500);
}

async function shot(page, name) {
  await page.waitForTimeout(1500);
  const url = page.url();
  console.log(`capturado ${name} -> ${url}`);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
}

async function goSidebar(page, text) {
  const link = page.locator(".sidebar-link", { hasText: new RegExp(text, "i") }).first();
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    await link.click();
    return true;
  }
  return false;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });

// Login (pública)
await page.goto(`${BASE}/login`);
await page.waitForLoadState("networkidle");
await page.screenshot({ path: `${OUT}/login.png`, fullPage: false });
console.log("capturado login");

// --- APRENDIZ ---
await login(page, USERS.APRENDIZ);
await shot(page, "dashboard_aprendiz");
await goSidebar(page, "mis citas"); await shot(page, "mis_citas");
await goSidebar(page, "actividades"); await shot(page, "actividades");
await goSidebar(page, "chat"); await shot(page, "chat");
await goSidebar(page, "pqrs"); await shot(page, "pqrs");
await goSidebar(page, "mi perfil"); await shot(page, "perfil");

// --- PROFESIONAL ---
await login(page, USERS.PROFESIONAL);
await shot(page, "dashboard_profesional");
await goSidebar(page, "calendario"); await shot(page, "calendario");
await goSidebar(page, "historial"); await shot(page, "historial_clinico");
await goSidebar(page, "chat"); await shot(page, "chat_profesional");

// --- SUPERADMIN ---
await login(page, USERS.SUPERADMIN);
await shot(page, "dashboard_superadmin");
await goSidebar(page, "administración"); await shot(page, "admin_usuarios");

await browser.close();
console.log("Captura de screenshots completada.");
