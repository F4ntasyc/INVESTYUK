import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

function sessionToken(email: string): string {
  return execFileSync("node", ["scripts/dev-session.mjs", email], {
    encoding: "utf8",
  }).trim();
}

test.describe("Auth & RBAC protection", () => {
  test("guest is redirected to /masuk for /akun and /dashboard", async ({ page }) => {
    await page.goto("/akun");
    await expect(page).toHaveURL(/\/masuk/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/masuk/);
  });

  test("admin can access dashboard and audit filters", async ({ context, page }) => {
    const token = sessionToken("admin@investyuk.test");
    await context.addCookies([
      {
        name: "investyuk_session",
        value: token,
        url: "http://localhost:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Dashboard");

    await page.goto("/dashboard/audit");
    await expect(page.locator('input[name="aktor"]')).toBeVisible();
    await expect(page.locator('input[name="dari"]')).toBeVisible();
    await expect(page.locator('input[name="sampai"]')).toBeVisible();

    await page.goto("/dashboard/pengguna");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Pengguna/i);

    await page.goto("/dashboard/hapus-data");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Hapus/i);
  });

  test("dinas can access inquiries but is redirected from admin-only routes", async ({
    context,
    page,
  }) => {
    const token = sessionToken("dinas.pertanian@investyuk.test");
    await context.addCookies([
      {
        name: "investyuk_session",
        value: token,
        url: "http://localhost:3000",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.goto("/dashboard/inquiry");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Inquiry/i);

    await page.goto("/dashboard/pengguna");
    await expect(page).not.toHaveURL(/\/dashboard\/pengguna/);
  });
});
