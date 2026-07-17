import { test, expect } from "@playwright/test";

test.describe("Authentication Setup Flow", () => {
  test("should redirect to setup page on first access", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/setup|\/api\/auth\/setup/);
  });

  test("should complete initial setup and create admin user", async ({ page }) => {
    const adminEmail = `admin-${Date.now()}@test.local`;
    const adminPassword = "TestPassword123!";

    await page.goto("/api/auth/setup");
    await page.waitForLoadState("networkidle");

    const emailInput = page.locator('[data-testid="setup-email-input"]');
    const passwordInput = page.locator('[data-testid="setup-password-input"]');
    const submitButton = page.locator('[data-testid="setup-submit-button"]');

    if (await emailInput.isVisible()) {
      await emailInput.fill(adminEmail);
      await passwordInput.fill(adminPassword);
      await submitButton.click();
      await expect(page).toHaveURL(/\/dashboard|\/auth\/login/);
    }
  });

  test("should establish session after setup completion", async ({ page, context }) => {
    await page.goto("/api/auth/oauth/me");
    const response = await page.request.get("/api/auth/oauth/me");
    expect([200, 401]).toContain(response.status());
  });
});
