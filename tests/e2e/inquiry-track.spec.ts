import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const TEST_EMAIL = "e2e.probe@investyuk.test";

/** Environment proses menang atas .env, supaya database salinan bisa dipakai untuk tes. */
function env(name: string): string {
  if (process.env[name]) return process.env[name];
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

const ISIAN = {
  "#inq-message": "Baris pertama dari penguji.\nBaris kedua tetap ada.",
  "#inq-name": "Penguji Isian",
  "#inq-email": TEST_EMAIL,
  "#inq-phone": "0812 0000 0000",
  "#inq-org": "PT Uji Isian",
};
const persetujuan = (page: Page) => page.locator("#inq-consent");
const slugTerpilih = (page: Page) => page.locator('input[name="opportunitySlug"]');

async function isiForm(page: Page) {
  for (const [kolom, nilai] of Object.entries(ISIAN)) await page.fill(kolom, nilai);
  await persetujuan(page).check();
}
async function harusPulih(page: Page) {
  for (const [kolom, nilai] of Object.entries(ISIAN)) await expect(page.locator(kolom)).toHaveValue(nilai);
  await expect(page.locator("#inq-message-n")).toContainText(/^51 /);
  await expect(persetujuan(page)).not.toBeChecked();
}
/** Memilih peluang pertama lewat tombol "Pilih peluang", lalu mengembalikan slug-nya. */
async function pilihPeluang(page: Page) {
  await page.getByRole("button", { name: "Pilih peluang" }).click();
  await page.locator(".pemilih li button").nth(1).click();
  await expect(page).toHaveURL(/\/inquiry\?peluang=/);
  return new URL(page.url()).searchParams.get("peluang")!;
}

test.describe("Isian inquiry tidak hilang", () => {
  const galat: string[] = [];
  test.beforeEach(async ({ page }) => {
    galat.length = 0;
    page.on("pageerror", (e) => galat.push(e.message));
    page.on("console", (m) => {
      if (/hydrat|Minified React error/i.test(m.text())) galat.push(m.text());
    });
    await page.goto("/inquiry");
  });
  test.afterEach(() => expect(galat).toEqual([]));
  test.afterAll(() => cleanupTestInquiry());

  test("Kebijakan Privasi dibuka di tab baru tanpa mencentang, dan isian ada saat kembali", async ({
    page,
  }) => {
    await isiForm(page);
    await persetujuan(page).uncheck();
    const tautan = page.getByRole("link", { name: "Kebijakan Privasi (tab baru)" });
    await expect(tautan).toHaveAttribute("rel", "noopener");
    const [tab] = await Promise.all([page.waitForEvent("popup"), tautan.click()]);
    await expect(tab).toHaveURL(/\/kebijakan-privasi$/);
    await tab.close();
    await harusPulih(page);

    await persetujuan(page).check();
    await page.goto("/kebijakan-privasi");
    await page.goBack();
    await harusPulih(page);
  });

  test("muat ulang mengembalikan isian, peluang, dan status salah", async ({ page }) => {
    await isiForm(page);
    const slug = await pilihPeluang(page);
    await page.reload();
    await harusPulih(page);
    await expect(slugTerpilih(page)).toHaveValue(slug);

    await page.fill("#inq-email", "bukan-email");
    await page.reload();
    await expect(page.locator("#inq-email-err")).toBeVisible();
    await expect(page.locator("#inq-name-err")).toHaveCount(0);
  });

  test("ganti bahasa mempertahankan isian dan peluang", async ({ page }) => {
    await isiForm(page);
    const slug = await pilihPeluang(page);
    await page.locator('.nav-bahasa a[hreflang="en"]:visible').first().click();
    await expect(page).toHaveURL(/\/en\/inquiry/);
    await harusPulih(page);
    await expect(slugTerpilih(page)).toHaveValue(slug);
    await expect(page.getByRole("link", { name: "Privacy Policy (new tab)" })).toBeVisible();
  });

  test("buka halaman lain lalu kembali; peluang di alamat menang atas simpanan", async ({ page }) => {
    await isiForm(page);
    const slug = await pilihPeluang(page);
    await page.locator('a[href="/peluang"]:visible').first().click();
    await expect(page).toHaveURL(/\/peluang$/);
    await page.goBack();
    await harusPulih(page);

    // Alamat tanpa peluang: pilihan terakhir dipulihkan.
    await page.goto("/inquiry");
    await harusPulih(page);
    await expect(page).toHaveURL(new RegExp(`peluang=${slug}$`));
    await expect(slugTerpilih(page)).toHaveValue(slug);

    // Alamat dengan peluang lain: alamatnya yang dipakai.
    await page.getByRole("button", { name: "Ganti" }).click();
    const lain = page.locator('.pemilih li button[aria-pressed="false"]').nth(2);
    await lain.click();
    await expect(page).not.toHaveURL(new RegExp(`peluang=${slug}$`));
    await page.goto(`/inquiry?peluang=${slug}`);
    await harusPulih(page);
    await expect(slugTerpilih(page)).toHaveValue(slug);

    // "Pertanyaan umum" juga diingat.
    await page.getByRole("button", { name: "Ganti" }).click();
    await page.locator(".pemilih li button").first().click();
    await expect(page).toHaveURL(/\/inquiry$/);
    await page.reload();
    await harusPulih(page);
    await expect(slugTerpilih(page)).toHaveValue("none");
  });

  test("teks yang diketik sebelum JavaScript siap tidak ditimpa", async ({ page }) => {
    await isiForm(page);
    let lepas = () => {};
    const tahan = new Promise<void>((ok) => (lepas = ok));
    await page.route(/\/_next\/.*\.js/, async (rute) => {
      await tahan;
      await rute.continue();
    });
    await page.goto("/inquiry", { waitUntil: "commit" });
    await page.fill("#inq-name", "Nama Lebih Baru");
    lepas();
    await expect(page.locator("#inq-org")).toHaveValue(ISIAN["#inq-org"]);
    await expect(page.locator("#inq-name")).toHaveValue("Nama Lebih Baru");
  });

  test("simpanan menang atas data akun, dan keluar akun menghapusnya", async ({ context, page }) => {
    const token = execFileSync("node", ["scripts/dev-session.mjs", "investor1@investyuk.test"], {
      encoding: "utf8",
    }).trim();
    await context.addCookies([{ name: "investyuk_session", value: token, url: page.url() }]);
    await page.reload();
    await expect(page.locator("#inq-email")).toHaveValue("investor1@investyuk.test");
    await isiForm(page);
    await page.reload();
    await harusPulih(page);

    await page.locator('header button[aria-haspopup="menu"]:visible').click();
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/inquiry");
    await expect(page.locator("#inq-message-n")).toContainText(/^0 /);
    for (const kolom of Object.keys(ISIAN)) await expect(page.locator(kolom)).toHaveValue("");
  });

  test("form tetap berfungsi saat sessionStorage ditolak", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "sessionStorage", {
        get() {
          throw new DOMException("ditolak", "SecurityError");
        },
      });
    });
    await page.reload();
    await isiForm(page);
    await expect(page.locator("#inq-message-n")).toContainText(/^51 /);
    const slug = await pilihPeluang(page);
    await expect(slugTerpilih(page)).toHaveValue(slug);
  });

  test("setelah terkirim, form baru kosong", async ({ page }) => {
    await isiForm(page);
    await pilihPeluang(page);
    await page.waitForTimeout(2300);
    await page.getByRole("button", { name: /Kirim Inquiry/i }).click();
    await expect(page.getByText(/Inquiry berhasil dikirim/i)).toBeVisible();
    await page.getByRole("link", { name: "Ajukan inquiry lain" }).click();
    await expect(page.locator("#inq-message-n")).toContainText(/^0 /);
    for (const kolom of Object.keys(ISIAN)) await expect(page.locator(kolom)).toHaveValue("");
    await expect(slugTerpilih(page)).toHaveValue("none");
    await expect(persetujuan(page)).not.toBeChecked();
  });
});
