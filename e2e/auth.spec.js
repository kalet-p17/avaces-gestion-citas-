import { test, expect } from "@playwright/test";

const TEST_EMAIL = "aprendiz@test.com";
const TEST_PASSWORD = "123456";

test.describe("Autenticación", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
  });

  test("debe mostrar el formulario de login", async ({ page }) => {
    await expect(page.locator("#sena-email")).toBeVisible();
    await expect(page.locator("#sena-password")).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("debe login exitoso con credenciales válidas", async ({ page }) => {
    await page.locator("#sena-email").fill(TEST_EMAIL);
    await page.locator("#sena-password").fill(TEST_PASSWORD);
    await page.locator('button[type="submit"]').click();

    await expect(page.getByRole("button", { name: /entrar al panel/i })).toBeVisible({
      timeout: 10000,
    });
  });

  test("debe mostrar error con credenciales inválidas", async ({ page }) => {
    await page.locator("#sena-email").fill("invalido@test.com");
    await page.locator("#sena-password").fill("wrongpassword");
    await page.locator('button[type="submit"]').click();

    await expect(page.locator(".sena-error")).toBeVisible({ timeout: 10000 });
  });

  test("debe navegar a la página de registro", async ({ page }) => {
    await page.getByRole("link", { name: /crear cuenta/i }).click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.locator("#reg-fullname")).toBeVisible();
  });

  test("debe navegar a recuperar contraseña", async ({ page }) => {
    await page.getByRole("link", { name: /olvidaste tu contraseña/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
  });

  test("debe redirigir rutas protegidas a login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("debe completar flujo completo: login → entrar al panel", async ({ page }) => {
    await page.locator("#sena-email").fill(TEST_EMAIL);
    await page.locator("#sena-password").fill(TEST_PASSWORD);
    await page.locator('button[type="submit"]').click();

    const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
    await expect(enterBtn).toBeVisible({ timeout: 10000 });
    await enterBtn.click();

    await page.waitForTimeout(3000);
    const url = page.url();
    const isDashboard = url.includes("/dashboard") || url.includes("/unauthorized") || url.includes("/admin") || url.includes("/coordination") || url.includes("/professional");
    expect(isDashboard).toBeTruthy();
  });

  test("debe cerrar sesión correctamente", async ({ page }) => {
    await page.locator("#sena-email").fill(TEST_EMAIL);
    await page.locator("#sena-password").fill(TEST_PASSWORD);
    await page.locator('button[type="submit"]').click();

    await expect(page.getByRole("button", { name: /entrar al panel/i })).toBeVisible({
      timeout: 10000,
    });

    await page.locator(".sena-logout-btn").click();
    await expect(page.locator("#sena-email")).toBeVisible({ timeout: 10000 });
  });
});
