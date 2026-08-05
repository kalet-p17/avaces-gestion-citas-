import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

const USERS = {
  APRENDIZ: { email: "aprendiz@test.com", password: "123456", role: "Aprendiz" },
  PSICOLOGIA: { email: "psicologia@test.com", password: "123456", role: "Psicología" },
  ENFERMERIA: { email: "enfermeria@test.com", password: "123456", role: "Enfermería" },
  TRABAJO_SOCIAL: { email: "trabajo_social@test.com", password: "123456", role: "Trabajo Social" },
  COORDINACION: { email: "coordinacion@test.com", password: "123456", role: "Coordinación" },
  SUPERADMIN: { email: "admin@test.com", password: "123456", role: "Superadmin" },
};

async function login(page, user) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#sena-email").fill(user.email);
  await page.locator("#sena-password").fill(user.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(4000);
  const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
  if (await enterBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await enterBtn.click();
    await page.waitForTimeout(3000);
  }
}

test.setTimeout(120000);

test("Screenshots for presentation", async ({ page }) => {
  const screenshotDir = path.join(process.cwd(), "presentation-screenshots");
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir);

  // 1. Login page
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path.join(screenshotDir, "01-login-page.png"), fullPage: true });

  // 2. Aprendiz Dashboard
  await login(page, USERS.APRENDIZ);
  await page.screenshot({ path: path.join(screenshotDir, "02-aprendiz-dashboard.png"), fullPage: true });

  // 3. Aprendiz - Mis Citas tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll(".admin-tab, .sidebar-link"));
    const citaBtn = btns.find(b => b.textContent.toLowerCase().includes("mis citas"));
    if (citaBtn) (citaBtn).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "03-aprendiz-mis-citas.png"), fullPage: true });

  // 4. Aprendiz - New appointment form
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.toLowerCase().includes("nueva cita"));
    if (btn) (btn).click();
  });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(screenshotDir, "04-aprendiz-nueva-cita.png"), fullPage: true });
  // Close modal
  await page.evaluate(() => {
    const modal = document.querySelector(".modal-overlay");
    if (modal) {
      const closeBtn = modal.querySelector("button");
      if (closeBtn) closeBtn.click();
    }
  });
  if (await page.evaluate(() => document.querySelector(".modal-overlay"))) {
    await page.keyboard.press("Escape");
  }
  await page.waitForTimeout(500);

  // 5. Aprendiz - Activities tab
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll(".admin-tab, .sidebar-link"));
    const actBtn = btns.find(b => b.textContent.toLowerCase().includes("actividades"));
    if (actBtn) (actBtn).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "05-aprendiz-actividades.png"), fullPage: true });

  // 6. Aprendiz - Chat
  await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll(".sidebar-link")).find(l => l.textContent.toLowerCase().includes("chat"));
    if (link) (link).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "06-aprendiz-chat.png"), fullPage: true });

  // 7. Aprendiz - PQRS
  await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll(".sidebar-link")).find(l => l.textContent.toLowerCase().includes("pqrs"));
    if (link) (link).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "07-aprendiz-pqrs.png"), fullPage: true });

  // 8. Aprendiz - Profile
  await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll(".sidebar-link")).find(l => l.textContent.toLowerCase().includes("perfil"));
    if (link) (link).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "08-aprendiz-perfil.png"), fullPage: true });

  // 9. PSICOLOGIA Professional Dashboard
  await page.goto("/logout");
  await page.waitForLoadState("networkidle");
  await login(page, USERS.PSICOLOGIA);
  await page.screenshot({ path: path.join(screenshotDir, "09-psicologia-dashboard.png"), fullPage: true });

  // 10. PSICOLOGIA - Gestion de Citas
  await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll(".sidebar-link")).find(l => l.textContent.toLowerCase().includes("gestión de citas") || l.textContent.toLowerCase().includes("gestion de citas"));
    if (link) (link).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "10-psicologia-gestion-citas.png"), fullPage: true });

  // 11. ENFERMERIA Dashboard
  await page.goto("/logout");
  await page.waitForLoadState("networkidle");
  await login(page, USERS.ENFERMERIA);
  await page.screenshot({ path: path.join(screenshotDir, "11-enfermeria-dashboard.png"), fullPage: true });

  // 12. TRABAJO_SOCIAL Dashboard
  await page.goto("/logout");
  await page.waitForLoadState("networkidle");
  await login(page, USERS.TRABAJO_SOCIAL);
  await page.screenshot({ path: path.join(screenshotDir, "12-trabajo-social-dashboard.png"), fullPage: true });

  // 13. COORDINACION Dashboard
  await page.goto("/logout");
  await page.waitForLoadState("networkidle");
  await login(page, USERS.COORDINACION);
  await page.screenshot({ path: path.join(screenshotDir, "13-coordinacion-dashboard.png"), fullPage: true });

  // 14. SUPERADMIN Dashboard
  await page.goto("/logout");
  await page.waitForLoadState("networkidle");
  await login(page, USERS.SUPERADMIN);
  await page.screenshot({ path: path.join(screenshotDir, "14-superadmin-dashboard.png"), fullPage: true });

  // 15. SUPERADMIN - Administración
  await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll(".sidebar-link")).find(l => l.textContent.toLowerCase().includes("administración") || l.textContent.toLowerCase().includes("administracion"));
    if (link) (link).click();
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(screenshotDir, "15-superadmin-admin.png"), fullPage: true });

  console.log("Screenshots saved to:", screenshotDir);
});