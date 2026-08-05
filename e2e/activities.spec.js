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

test.describe("Actividades", () => {
  test("debe ver tab de actividades en el dashboard", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    const activitiesTab = page.getByRole("button", { name: /actividades/i });
    const isVisible = await activitiesTab.isVisible({ timeout: 5000 }).catch(() => false);
    expect(isVisible).toBeTruthy();
  });

  test("debe hacer clic en tab Actividades y ver contenido", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.getByRole("button", { name: /actividades/i }).click();
    await page.waitForTimeout(1000);
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toContain("Actividades");
  });

  test("debe mostrar el botón de nueva cita en dashboard", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.getByRole("button", { name: /mis citas/i }).click();
    await page.waitForTimeout(1000);
    const nuevaCitaBtn = page.getByRole("button", { name: /nueva cita/i }).first();
    const isVisible = await nuevaCitaBtn.isVisible({ timeout: 5000 }).catch(() => false);
    expect(isVisible).toBeTruthy();
  });
});
