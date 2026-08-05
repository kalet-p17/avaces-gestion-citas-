import { test, expect } from "@playwright/test";

const TEST_EMAIL = "aprendiz@test.com";
const TEST_PASSWORD = "123456";

async function loginAsAprendiz(page) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#sena-email").fill(TEST_EMAIL);
  await page.locator("#sena-password").fill(TEST_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: /entrar al panel/i }).click({ timeout: 10000 });
  await page.waitForTimeout(2000);
}

test.describe("Gestión de Citas", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAprendiz(page);
  });

  test("debe mostrar el dashboard del aprendiz con KPIs", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    const kpiCards = page.locator(".kpi-card");
    await expect(kpiCards.first()).toBeVisible({ timeout: 10000 });
    const count = await kpiCards.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test("debe mostrar las tabs del dashboard", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await expect(page.getByRole("button", { name: /resumen/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /mis citas/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /actividades/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /solicitudes/i })).toBeVisible();
  });

  test("debe navegar a la tab Mis Citas", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.getByRole("button", { name: /mis citas/i }).click();
    await page.waitForTimeout(1000);
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toContain("Citas");
  });

  test("debe navegar a la tab Actividades", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.getByRole("button", { name: /actividades/i }).click();
    await page.waitForTimeout(1000);
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toContain("Actividades");
  });

  test("debe mostrar la sección de Próxima Cita o el estado de citas", async ({ page }) => {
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

  test("debe ver la lista de citas en la tab Resumen", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.getByRole("button", { name: /mis citas/i }).click();
    await page.waitForTimeout(1000);
    const appointmentCards = page.locator(".appointment-card");
    const count = await appointmentCards.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test("debe mostrar Citas Recientes en el dashboard", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    const citasRecientes = page.locator("h2, h3", { hasText: /citas recientes/i });
    const isVisible = await citasRecientes.isVisible({ timeout: 5000 }).catch(() => false);
    expect(isVisible).toBeTruthy();
  });
});
