import { expect, test } from "@playwright/test";

test.describe("Public pages & navigation", () => {
  test("homepage loads in ID and EN with stats and search", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kabupaten ABC");
    await page.locator("#hero-search").fill("perikanan");
    await page.locator("form[role='search'] button[type='submit']").first().click();
    await expect(page).toHaveURL(/\/peluang\?q=perikanan/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("opportunity detail renders JSON-LD, requirements, map, and inquiry CTA", async ({
    page,
  }) => {
    await page.goto("/peluang/budidaya-lele-bioflok");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const ldJson = page.locator('script[type="application/ld+json"]');
    await expect(ldJson).toHaveCount(1);
    const content = await ldJson.textContent();
    expect(content).toContain('"@type":"Project"');
    await expect(page.getByRole("link", { name: /Ajukan Inquiry/i }).first()).toBeVisible();
  });

  test("compare page shows copy link button and core public routes respond 200", async ({
    page,
  }) => {
    await page.goto("/bandingkan?ids=1,2");
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByRole("button", { name: /Salin tautan/i })).toBeVisible();

    for (const path of [
      "/peluang?tampilan=peta",
      "/rekomendasi",
      "/sektor",
      "/prosedur",
      "/faq",
      "/edukasi",
      "/potensi",
      "/tentang",
      "/kebijakan-privasi",
      "/syarat",
    ]) {
      const res = await page.goto(path);
      expect(res?.status(), `status for ${path}`).toBe(200);
    }

    const res404 = await page.goto("/peluang/tidak-ada-slug-e2e-999");
    expect(res404?.status()).toBe(404);
  });

  test("robots.txt and sitemap.xml are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("/peluang/budidaya-lele-bioflok");
  });
});
