import { test } from "@playwright/test";

test("debug login response bodies", async ({ page }) => {
  const bodies = [];
  page.on("response", async (resp) => {
    const url = resp.url();
    if (url.includes("/rest/v1/")) {
      try {
        const body = await resp.text();
        bodies.push(`[${resp.status()}] ${url}\n${body.slice(0, 1200)}`);
      } catch { /* response body not available */ }
    }
  });

  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#sena-email").fill("aprendiz@test.com");
  await page.locator("#sena-password").fill("123456");
  await page.locator('button[type="submit"]').click();

  await page.waitForTimeout(10000);

  console.log("===== REST RESPONSES =====");
  console.log(bodies.join("\n\n----\n\n"));
  console.log("===== PAGE URL =====", page.url());
});
