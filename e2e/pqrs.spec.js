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

test.describe("PQRS", () => {
  test("debe navegar a PQRS desde el sidebar", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /pqrs/i }).click();
    await expect(page).toHaveURL(/\/pqrs/, { timeout: 5000 });
    await page.waitForTimeout(2000);
    const hasContent = await page.locator(".dashboard-container, .admin-tab-nav, .appointment-filters").first().isVisible({ timeout: 5000 }).catch(() => false);
    expect(hasContent).toBeTruthy();
  });

  test("debe mostrar header de PQRS", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /pqrs/i }).click();
    await page.waitForTimeout(2000);
    const header = page.locator("h1", { hasText: /pqrs/i });
    const isVisible = await header.isVisible({ timeout: 5000 }).catch(() => false);
    expect(isVisible).toBeTruthy();
  });

  test("debe mostrar filtros de PQRS", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /pqrs/i }).click();
    await page.waitForTimeout(2000);
    const filters = page.locator("select");
    const count = await filters.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });
});
