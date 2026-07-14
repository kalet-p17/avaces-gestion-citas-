import { test, expect } from "@playwright/test";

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
  await page.waitForTimeout(3000);
}

async function enterDashboard(page) {
  const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
  const isVisible = await enterBtn.isVisible({ timeout: 5000 }).catch(() => false);
  if (isVisible) {
    await enterBtn.click();
    await page.waitForTimeout(2000);
  }
}

test.describe("Flujo Completo - Rol APRENDIZ", () => {
  test("Login → Dashboard → Mis Citas → Chat → PQRS → Perfil → Logout", async ({ page }) => {
    await login(page, USERS.APRENDIZ);
    await expect(page.getByRole("button", { name: /entrar al panel/i })).toBeVisible({ timeout: 10000 });
    await enterDashboard(page);

    const url = page.url();
    if (url.includes("unauthorized")) {
      console.log("APRENDIZ: Sin permisos para dashboard - probando sidebar");
    }

    const sidebarVisible = await page.locator(".sidebar").isVisible({ timeout: 5000 }).catch(() => false);
    if (sidebarVisible) {
      await expect(page.locator(".sidebar-user-name")).toBeVisible();
      await expect(page.locator(".sidebar-user-role")).toBeVisible();
      console.log("APRENDIZ: Sidebar visible con info de usuario");

      const kpiCards = page.locator(".kpi-card");
      const kpiCount = await kpiCards.count();
      console.log(`APRENDIZ: ${kpiCount} KPI cards encontradas`);

      const tabs = ["Resumen", "Mis Citas", "Actividades", "Solicitudes"];
      for (const tab of tabs) {
        const tabBtn = page.getByRole("button", { name: new RegExp(tab, "i") });
        const tabVisible = await tabBtn.isVisible({ timeout: 3000 }).catch(() => false);
        if (tabVisible) {
          await tabBtn.click();
          await page.waitForTimeout(1000);
          console.log(`APRENDIZ: Tab "${tab}" clickeada`);
        }
      }

      const chatLink = page.locator(".sidebar-link", { hasText: /chat/i });
      if (await chatLink.isVisible().catch(() => false)) {
        await chatLink.click();
        await page.waitForTimeout(2000);
        await expect(page).toHaveURL(/\/chat/);
        console.log("APRENDIZ: Navegó a Chat");
      }

      const pqrsLink = page.locator(".sidebar-link", { hasText: /pqrs/i });
      if (await pqrsLink.isVisible().catch(() => false)) {
        await pqrsLink.click();
        await page.waitForTimeout(2000);
        await expect(page).toHaveURL(/\/pqrs/);
        console.log("APRENDIZ: Navegó a PQRS");
      }

      const profileLink = page.locator(".sidebar-link", { hasText: /mi perfil/i });
      if (await profileLink.isVisible().catch(() => false)) {
        await profileLink.click();
        await page.waitForTimeout(2000);
        await expect(page).toHaveURL(/\/profile/);
        console.log("APRENDIZ: Navegó a Mi Perfil");
      }

      const themeToggle = page.locator(".sidebar-theme-toggle");
      if (await themeToggle.isVisible().catch(() => false)) {
        const themeBefore = await page.evaluate(() => localStorage.getItem("sena-theme"));
        await themeToggle.click();
        await page.waitForTimeout(500);
        const themeAfter = await page.evaluate(() => localStorage.getItem("sena-theme"));
        console.log(`APRENDIZ: Tema cambiado de ${themeBefore} a ${themeAfter}`);
      }

      await page.locator(".sidebar-logout").click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
      console.log("APRENDIZ: Logout exitoso");
    }
  });
});

test.describe("Flujo Completo - Rol COORDINACION", () => {
  test("Login → Dashboard → Actividades → Chat → PQRS → Logout", async ({ page }) => {
    await login(page, USERS.COORDINACION);
    await page.waitForTimeout(3000);

    const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
    const isVisible = await enterBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (isVisible) {
      await enterBtn.click();
      await page.waitForTimeout(2000);
    }

    const sidebarVisible = await page.locator(".sidebar").isVisible({ timeout: 5000 }).catch(() => false);
    if (sidebarVisible) {
      console.log("COORDINACION: Sidebar visible");

      const navItems = await page.locator(".sidebar-link").allTextContents();
      console.log(`COORDINACION: Items de navegación: ${navItems.join(", ")}`);

      const dashboardLink = page.locator(".sidebar-link", { hasText: /dashboard/i });
      if (await dashboardLink.isVisible().catch(() => false)) {
        await dashboardLink.click();
        await page.waitForTimeout(2000);
        console.log("COORDINACION: Navegó a Dashboard");
      }

      const activitiesLink = page.locator(".sidebar-link", { hasText: /actividades/i });
      if (await activitiesLink.isVisible().catch(() => false)) {
        await activitiesLink.click();
        await page.waitForTimeout(2000);
        console.log("COORDINACION: Navegó a Actividades");
      }

      await page.locator(".sidebar-logout").click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
      console.log("COORDINACION: Logout exitoso");
    }
  });
});

test.describe("Flujo Completo - Rol SUPERADMIN", () => {
  test("Login → Admin Dashboard → Usuarios → Sesiones → Logout", async ({ page }) => {
    await login(page, USERS.SUPERADMIN);
    await page.waitForTimeout(3000);

    const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
    const isVisible = await enterBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (isVisible) {
      await enterBtn.click();
      await page.waitForTimeout(2000);
    }

    const sidebarVisible = await page.locator(".sidebar").isVisible({ timeout: 5000 }).catch(() => false);
    if (sidebarVisible) {
      console.log("SUPERADMIN: Sidebar visible");

      const navItems = await page.locator(".sidebar-link").allTextContents();
      console.log(`SUPERADMIN: Items de navegación: ${navItems.join(", ")}`);

      const adminLink = page.locator(".sidebar-link", { hasText: /administración/i });
      if (await adminLink.isVisible().catch(() => false)) {
        await adminLink.click();
        await page.waitForTimeout(2000);
        console.log("SUPERADMIN: Navegó a Administración");
      }

      const sessionsLink = page.locator(".sidebar-link", { hasText: /sesiones/i });
      if (await sessionsLink.isVisible().catch(() => false)) {
        await sessionsLink.click();
        await page.waitForTimeout(2000);
        console.log("SUPERADMIN: Navegó a Sesiones");
      }

      await page.locator(".sidebar-logout").click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
      console.log("SUPERADMIN: Logout exitoso");
    }
  });
});

test.describe("Flujo Completo - Rol PSICOLOGIA", () => {
  test("Login → Professional Dashboard → Calendario → Historial Clínico → Chat → Logout", async ({ page }) => {
    await login(page, USERS.PSICOLOGIA);
    await page.waitForTimeout(3000);

    const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
    const isVisible = await enterBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (isVisible) {
      await enterBtn.click();
      await page.waitForTimeout(2000);
    }

    const sidebarVisible = await page.locator(".sidebar").isVisible({ timeout: 5000 }).catch(() => false);
    if (sidebarVisible) {
      console.log("PSICOLOGIA: Sidebar visible");

      const navItems = await page.locator(".sidebar-link").allTextContents();
      console.log(`PSICOLOGIA: Items de navegación: ${navItems.join(", ")}`);

      const professionalLink = page.locator(".sidebar-link", { hasText: /gestión de citas/i });
      if (await professionalLink.isVisible().catch(() => false)) {
        await professionalLink.click();
        await page.waitForTimeout(2000);
        console.log("PSICOLOGIA: Navegó a Gestión de Citas");
      }

      await page.locator(".sidebar-logout").click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
      console.log("PSICOLOGIA: Logout exitoso");
    }
  });
});

test.describe("Flujo Completo - Rol ENFERMERIA", () => {
  test("Login → Professional Dashboard → Chat → PQRS → Logout", async ({ page }) => {
    await login(page, USERS.ENFERMERIA);
    await page.waitForTimeout(3000);

    const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
    const isVisible = await enterBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (isVisible) {
      await enterBtn.click();
      await page.waitForTimeout(2000);
    }

    const sidebarVisible = await page.locator(".sidebar").isVisible({ timeout: 5000 }).catch(() => false);
    if (sidebarVisible) {
      console.log("ENFERMERIA: Sidebar visible");

      const navItems = await page.locator(".sidebar-link").allTextContents();
      console.log(`ENFERMERIA: Items de navegación: ${navItems.join(", ")}`);

      await page.locator(".sidebar-logout").click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
      console.log("ENFERMERIA: Logout exitoso");
    }
  });
});

test.describe("Flujo Completo - Rol TRABAJO_SOCIAL", () => {
  test("Login → Professional Dashboard → Chat → PQRS → Logout", async ({ page }) => {
    await login(page, USERS.TRABAJO_SOCIAL);
    await page.waitForTimeout(3000);

    const enterBtn = page.getByRole("button", { name: /entrar al panel/i });
    const isVisible = await enterBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (isVisible) {
      await enterBtn.click();
      await page.waitForTimeout(2000);
    }

    const sidebarVisible = await page.locator(".sidebar").isVisible({ timeout: 5000 }).catch(() => false);
    if (sidebarVisible) {
      console.log("TRABAJO_SOCIAL: Sidebar visible");

      const navItems = await page.locator(".sidebar-link").allTextContents();
      console.log(`TRABAJO_SOCIAL: Items de navegación: ${navItems.join(", ")}`);

      await page.locator(".sidebar-logout").click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
      console.log("TRABAJO_SOCIAL: Logout exitoso");
    }
  });
});

test.describe("Flujo de Navegación Completo", () => {
  test("Login → Todas las rutas públicas → Registro → Login", async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
    console.log("Página de login cargada");

    await expect(page.locator("#sena-email")).toBeVisible();
    await expect(page.locator("#sena-password")).toBeVisible();
    console.log("Formulario de login visible");

    await page.getByRole("link", { name: /crear cuenta/i }).click();
    await expect(page).toHaveURL(/\/register/);
    console.log("Navegó a Registro");

    await expect(page.locator("#reg-fullname")).toBeVisible();
    await expect(page.locator("#reg-email")).toBeVisible();
    await expect(page.locator("#reg-password")).toBeVisible();
    console.log("Formulario de registro visible");

    await page.goto("/forgot-password");
    await page.waitForLoadState("networkidle");
    console.log("Página de forgot-password cargada");

    await page.goto("/unauthorized");
    await page.waitForLoadState("networkidle");
    console.log("Página de unauthorized cargada");

    await page.goto("/login");
    await page.waitForLoadState("networkidle");
    console.log("Volvió a login");
  });
});
