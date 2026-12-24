import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const TEST_EMAIL = "e2e.probe@investyuk.test";

/** Ambil satu nilai dari .env, sama seperti scripts/dev-session.mjs. */
function env(name: string): string {
  const line = readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`));
  return (line ?? "").slice(name.length + 1).replace(/^"|"$/g, "");
}

function cleanupTestInquiry() {
  try {
    execFileSync(
      "docker",
      [
        "exec",
        "investyuk-db",
        "mysql",
        "-uroot",
        `-p${env("MYSQL_ROOT_PASSWORD")}`,
        env("MYSQL_DATABASE"),
        "-e",
        `DELETE FROM inquiries WHERE email='${TEST_EMAIL}'; DELETE FROM audit_logs WHERE action='inquiry.create' AND entityId NOT IN (SELECT id FROM inquiries);`,
      ],
      { stdio: "ignore" },
    );
  } catch {
    /* abaikan bila docker tidak tersedia */
  }
}

test.describe("Inquiry & tracking flow", () => {
  test.afterAll(() => {
    cleanupTestInquiry();
  });

  test("requires consent, submits inquiry, tracks with matching email, rejects mismatch", async ({
    page,
  }) => {
    await page.goto("/inquiry");
    await page.fill("#inq-name", "Penguji E2E");
    await page.fill("#inq-email", TEST_EMAIL);
    await page.fill("#inq-message", "Pesan uji otomatis untuk memverifikasi alur inquiry dan lacak.");

    // Tunggu >2 detik agar lolos time-trap anti-spam
    await page.waitForTimeout(2300);

    // Kirim tanpa centang persetujuan -> harus ditolak
    await page.getByRole("button", { name: /Kirim Inquiry/i }).click();
    await expect(page.locator("#inq-consent-err")).toBeVisible();

    // Centang persetujuan dan kirim ulang
    await page.locator('input[name="consent"]').check();
    await page.getByRole("button", { name: /Kirim Inquiry/i }).click();

    await expect(page.getByText(/Inquiry berhasil dikirim/i)).toBeVisible();
    const codeText = (await page.locator("[data-kode]").first().textContent())?.trim() ?? "";
    expect(codeText).toMatch(/^INV-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{2}$/);

    // Lacak dengan email salah -> tidak ditemukan
    await page.goto(`/lacak?kode=${encodeURIComponent(codeText)}`);
    await page.fill("#track-email", "wrong@investyuk.test");
    await page.getByRole("button", { name: /Lacak status/i }).click();
    await expect(page.getByText(/Inquiry tidak ditemukan/i)).toBeVisible();

    // Lacak dengan email benar -> berhasil tampilkan status
    await page.fill("#track-email", TEST_EMAIL);
    await page.getByRole("button", { name: /Lacak status/i }).click();
    await expect(page.getByRole("heading", { name: /Pertanyaan Anda sudah diterima/i })).toBeVisible();
    await expect(page.getByText(codeText).first()).toBeVisible();
    await expect(page.getByText(/Inquiry diterima sistem/i)).toBeVisible();
  });
});
