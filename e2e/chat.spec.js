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

test.describe("Chat", () => {
  test("debe navegar a chat desde el sidebar", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /chat/i }).click();
    await expect(page).toHaveURL(/\/chat/, { timeout: 5000 });
    await page.waitForTimeout(2000);
    const hasContent = await page.locator(".chat-layout, .chat-sidebar, .chat-main, .dashboard-container").first().isVisible({ timeout: 5000 }).catch(() => false);
    expect(hasContent).toBeTruthy();
  });

  test("debe mostrar header de chat", async ({ page }) => {
    await loginAndEnter(page);
    if (page.url().includes("unauthorized")) {
      test.skip(true, "Usuario sin permisos");
      return;
    }
    await page.locator(".sidebar-link", { hasText: /chat/i }).click();
    await page.waitForTimeout(2000);
    const header = page.locator("h1", { hasText: /chat/i });
    const isVisible = await header.isVisible({ timeout: 5000 }).catch(() => false);
    expect(isVisible).toBeTruthy();
  });
});
