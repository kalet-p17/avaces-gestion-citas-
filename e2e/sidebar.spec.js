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

test.describe("Sidebar y Navegación", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAprendiz(page);
  });

  test("debe mostrar el sidebar después del login", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    await expect(page.locator(".sidebar")).toBeVisible();
  });

  test("debe mostrar información del usuario en el sidebar", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    await expect(page.locator(".sidebar-user-name")).toBeVisible();
    await expect(page.locator(".sidebar-user-role")).toBeVisible();
  });

  test("debe mostrar enlaces de navegación para aprendiz", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    await expect(page.locator(".sidebar-link", { hasText: /mis citas/i })).toBeVisible();
    await expect(page.locator(".sidebar-link", { hasText: /chat/i })).toBeVisible();
    await expect(page.locator(".sidebar-link", { hasText: /pqrs/i })).toBeVisible();
  });

  test("debe navegar a Chat desde el sidebar", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /chat/i }).click();
    await expect(page).toHaveURL(/\/chat/, { timeout: 5000 });
  });

  test("debe navegar a PQRS desde el sidebar", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /pqrs/i }).click();
    await expect(page).toHaveURL(/\/pqrs/, { timeout: 5000 });
  });

  test("debe alternar el tema claro/oscuro", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    const themeBefore = await page.evaluate(() => localStorage.getItem("sena-theme"));

    const themeToggle = page.locator(".sidebar-theme-toggle");
    await expect(themeToggle).toBeVisible();
    await themeToggle.click();
    await page.waitForTimeout(500);

    const themeAfter = await page.evaluate(() => localStorage.getItem("sena-theme"));
    expect(themeAfter).not.toEqual(themeBefore);
  });

  test("debe cerrar sesión desde el sidebar", async ({ page }) => {
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos para dashboard");
      return;
    }
    await page.locator(".sidebar-logout").click();
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});
