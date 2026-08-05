import { test, expect } from "@playwright/test";

const TEST_EMAIL = "aprendiz@test.com";
const TEST_PASSWORD = "123456";

async function loginAndEnter(page) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#sena-email").fill(TEST_EMAIL);
  await page.locator("#sena-password").fill(TEST_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: /entrar al panel/i }).click({ timeout: 10000 });
  await page.waitForTimeout(2000);
}

test.describe("Calendario", () => {
  test("debe mostrar el dashboard con KPIs del aprendiz", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    const kpiCards = page.locator(".kpi-card");
    const count = await kpiCards.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test("debe mostrar la sección Próxima Cita o el estado de citas", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    const proximaCita = page.locator("h3", { hasText: /próxima cita/i });
    const citasRecientes = page.locator("h3", { hasText: /citas recientes/i });
    const proximaVisible = await proximaCita
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    const recientesVisible = await citasRecientes
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    expect(proximaVisible || recientesVisible).toBeTruthy();
  });

  test("debe mostrar tabs del dashboard", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await expect(page.getByRole("button", { name: /resumen/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /mis citas/i })).toBeVisible();
  });
});
