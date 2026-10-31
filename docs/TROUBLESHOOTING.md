# Troubleshooting

← Kembali ke [README](../README.md) · Baru pakai Prisma? Lihat [PANDUAN_PRISMA.md](PANDUAN_PRISMA.md)

Semua perintah dijalankan di PowerShell dari folder proyek.

**Database**
- [P2039 "pool failed to retrieve a connection from pool"](#p2039-pool-failed-to-retrieve-a-connection-from-pool)
- [P1000 Authentication failed: port dipakai MySQL lain](#p1000-authentication-failed-port-dipakai-mysql-lain)
- [P1000 Authentication failed: password berubah](#p1000-authentication-failed-password-berubah)
- [ERROR 2002 Can't connect through socket](#error-2002-cant-connect-through-socket)

**Aplikasi & Prisma**
- [Cannot find module '@/generated/prisma/client'](#cannot-find-module-generatedprismaclient)
- [Port 3000 sudah dipakai](#port-3000-sudah-dipakai)
- [Banner Prisma "Update available 7.10.1 -> 8.x"](#banner-prisma-update-available-7101---8x)

**Lingkungan**
- [Docker Desktop belum jalan](#docker-desktop-belum-jalan)
- [Warning "LF will be replaced by CRLF"](#warning-lf-will-be-replaced-by-crlf)
- [Memasang dan mengecek prasyarat](#memasang-dan-mengecek-prasyarat)
- [Aturan isi file .env](#aturan-isi-file-env)
- [Profile Docker `app` belum bisa dipakai](#profile-docker-app-belum-bisa-dipakai)
- [Mematikan container: stop, down, down -v](#mematikan-container-stop-down-down--v)

**Rujukan**
- [Hasil yang diharapkan tiap langkah Setup](#hasil-yang-diharapkan-tiap-langkah-setup)
- [Akun uji dan data contoh](#akun-uji-dan-data-contoh)
- [Alamat layanan](#alamat-layanan)

---

## P2039 "pool failed to retrieve a connection from pool"

**Gejala:** `npm run dev` jalan, tetapi halaman yang membaca database error 500. Di terminal muncul `P2039` / `DriverAdapterError: pool failed to retrieve a connection from pool (pool connections: active=0 idle=0 limit=…)`.

**Penyebab yang mungkin:**

1. **Database belum jalan atau belum siap.** Container `db` mati, atau masih inisialisasi.
2. **Autentikasi MySQL 8 setelah restart.** MySQL 8 memakai `caching_sha2_password`. Tepat setelah MySQL dinyalakan, login pertama butuh kunci RSA server, dan driver menolak memintanya kecuali `allowPublicKeyRetrieval` aktif. **Ini sudah ditangani di kode** (`src/lib/db-config.ts`, dipakai `src/lib/prisma.ts` dan `prisma/seed.ts`), jadi `.env` tidak perlu diubah. Kalau masih muncul, kemungkinan besar penyebabnya nomor 1 atau 3.
3. **`DATABASE_URL` salah** (port bukan `3307`, password beda dengan `MYSQL_ROOT_PASSWORD`). Lihat dua entri P1000 di bawah.

**Solusi:**

```powershell
docker compose ps
```

Kalau `investyuk-db` tidak ada atau tidak `Up`:

```powershell
docker compose up -d
```

Ulangi `docker compose ps` sampai `investyuk-db` berstatus `(healthy)`, lalu muat ulang halaman. Bila masih gagal, hentikan `npm run dev` (`Ctrl+C`) dan jalankan lagi.

## P1000 Authentication failed: port dipakai MySQL lain

**Gejala:** `npm run db:migrate` gagal dengan `P1000: Authentication failed`.

**Penyebab:** MySQL lain di Windows (XAMPP, Laragon, atau service MySQL) memakai port 3306/3307, sehingga Prisma terhubung ke MySQL yang salah.

**Solusi:**

```powershell
netstat -ano | findstr :3307
```

Ambil angka PID di kolom terakhir, lalu:

```powershell
tasklist /FI "PID eq <PID>"
```

- Pastikan `DATABASE_URL` memakai port `3307`.
- Kalau prosesnya bukan Docker (`com.docker.backend.exe` / `wslrelay.exe`), hentikan MySQL lain itu, **atau** ganti port host di `docker-compose.yml` (mis. `"3308:3306"`) dan di `DATABASE_URL`, lalu jalankan `docker compose up -d` lagi.

## P1000 Authentication failed: password berubah

**Gejala:** `P1000: Authentication failed`, padahal port sudah benar.

**Penyebab:** `MYSQL_ROOT_PASSWORD` diubah setelah volume `db_data` terbentuk. MySQL hanya memakai password saat inisialisasi pertama; volume masih menyimpan password lama.

**Cek:**

```powershell
docker compose exec db mysql -uroot -p -e "SELECT 'login OK';"
```

Masukkan password dari `.env`. Kalau hasilnya `Access denied`, penyebabnya ini.

**Solusi:**

> [!CAUTION]
> **`docker compose down -v` MENGHAPUS SEMUA DATA DATABASE.** Lakukan hanya bila datanya boleh hilang.

```powershell
docker compose down -v
docker compose up -d
```

Tunggu sampai `(healthy)` (`docker compose ps`), lalu terapkan migrasi dan isi data contoh lagi:

```powershell
npm run db:migrate
npm run db:seed
```

## ERROR 2002 Can't connect through socket

**Gejala:** `ERROR 2002 (HY000): Can't connect to local MySQL server through socket` saat `docker compose exec db mysql ...`.

**Penyebab:** MySQL masih inisialisasi.

**Solusi:** tunggu sampai `docker compose ps` menunjukkan `(healthy)`, lalu ulangi.

## Cannot find module '@/generated/prisma/client'

**Gejala:** error import saat `npm run dev` atau di editor.

**Penyebab:** Prisma Client belum dibuat (mis. `npm install` dilewati atau `schema.prisma` berubah).

**Solusi:**

```powershell
npm run db:generate
```

## Port 3000 sudah dipakai

**Gejala:** `npm run dev` melaporkan port 3000 sedang dipakai.

**Solusi:** cari prosesnya:

```powershell
netstat -ano | findstr :3000
```

Hentikan proses itu, atau jalankan di port lain:

```powershell
npm run dev -- -p 3001
```

## Banner Prisma "Update available 7.10.1 -> 8.x"

**Gejala:** banner muncul saat menjalankan perintah Prisma.

**Solusi:** **jangan upgrade.** Versi Prisma dikunci di `7.10.1` untuk proyek ini.

## Docker Desktop belum jalan

**Gejala:** `error during connect` atau pesan tentang `pipe/docker_engine` saat menjalankan `docker`.

**Solusi:** buka Docker Desktop dan tunggu statusnya **Running**, lalu ulangi perintah.

## Warning "LF will be replaced by CRLF"

**Gejala:** muncul saat `git add`.

**Solusi:** aman, abaikan.

## Memasang dan mengecek prasyarat

| Alat | Versi | Catatan |
|---|---|---|
| Git | terbaru | |
| Node.js | 22 atau lebih baru | Dockerfile memakai `node:22-slim`; `package.json` mewajibkan `>=22` |
| Docker Desktop | terbaru | Pakai backend **WSL2** (Settings → General) |

Instalasi lewat `winget`, lalu **tutup dan buka ulang terminal**:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Docker.DockerDesktop -e
```

Cek versi:

```powershell
git --version
node -v
npm -v
docker --version
docker compose version
```

Semua perintah harus mencetak versi; `node -v` menunjukkan `v22.x` atau lebih baru.

## Aturan isi file .env

| Variabel | Isi |
|---|---|
| `MYSQL_ROOT_PASSWORD` | Password root MySQL pilihanmu, mis. `investyuk123` |
| `MYSQL_DATABASE` | Biarkan `investyuk` |
| `DATABASE_URL` | `mysql://root:investyuk123@localhost:3307/investyuk` (password sama dengan di atas) |
| `AUTH_SECRET` | String acak dari perintah `node -e ...` di README |
| `AUTH_URL`, `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | Biarkan nilai dari `.env.example` |
| `SEED_TEST_PASSWORD` | Biarkan `Uji-Investyuk-2026` (password semua akun uji, khusus lokal) |

- Password MySQL **tanpa karakter khusus** (`@ # : / % ? & +` dan spasi). Pakai huruf dan angka saja.
- Password di `MYSQL_ROOT_PASSWORD` dan di dalam `DATABASE_URL` harus **sama persis**.
- Port di `DATABASE_URL` adalah **3307** (bukan 3306).
- Edit `.env` dengan **VS Code**. Jangan menulis `.env` lewat PowerShell `Set-Content`/`Out-File`, karena bisa menambah BOM dan membuat variabel pertama tidak terbaca.
- **Jangan ubah `MYSQL_ROOT_PASSWORD`** setelah `docker compose up` pertama (lihat [P1000 password berubah](#p1000-authentication-failed-password-berubah)).
- Kalau seed berhenti dengan `[seed] SEED_TEST_PASSWORD belum diisi`, tambahkan baris `SEED_TEST_PASSWORD=Uji-Investyuk-2026` ke `.env`.

## Profile Docker `app` belum bisa dipakai

Profile `app` di `docker-compose.yml` **belum bisa dipakai** karena Dockerfile belum menjalankan `prisma generate`. Jangan jalankan `docker compose --profile app up`. Aplikasi dijalankan dengan `npm run dev` di Windows; Docker hanya untuk database dan Mailpit.

## Mematikan container: stop, down, down -v

| Perintah | Container | Data database |
|---|---|---|
| `docker compose stop` | Dihentikan, tetap ada | **Aman** |
| `docker compose down` | Dihapus | **Aman** (volume `db_data` tetap) |
| `docker compose down -v` | Dihapus | **TERHAPUS SEMUA** (volume ikut dihapus) |

Log MySQL bisa dilihat dengan `docker compose logs -f db` (keluar: `Ctrl+C`).

## Hasil yang diharapkan tiap langkah Setup

| Langkah | Hasil yang diharapkan |
|---|---|
| 1. `git clone` + `cd` | Folder `INVESTYUK` berisi `package.json`, `docker-compose.yml`, `prisma/`, dan `src/` |
| 2. `npm install` | Di akhir output ada `✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma` (dibuat otomatis oleh skrip `postinstall`) |
| 3. `.env` | File `.env` ada di root proyek dan semua variabelnya terisi |
| 4. `docker compose up -d` | `docker compose ps`: `investyuk-db` berstatus `Up ... (healthy)` (pertama kali 20–60 detik) dan `investyuk-mailpit` berstatus `Up` |
| 5. `npm run db:migrate` | Migrasi `20261028115043_init` diterapkan, atau `Already in sync` bila sudah pernah. Kalau Prisma menawarkan **reset** database, jawab **TIDAK** (`N`) |
| 6. `npm run db:seed` | `[seed] Selesai. Jumlah baris per tabel:` dengan antara lain `opportunities 40`, `users 5`, `inquiries 12`, lalu `The seed command has been executed.` |
| 7. `npm run dev` | Terminal menampilkan `Local: http://localhost:3000`. Hentikan dengan `Ctrl+C` |

## Akun uji dan data contoh

`npm run db:seed` mengisi data fiktif dua bahasa: 6 dinas, 7 sektor, 9 kecamatan, 40 peluang, prosedur, FAQ, artikel, akun uji, dan contoh inquiry. Aman dijalankan berulang kali (tidak membuat data ganda). Password semua akun = nilai `SEED_TEST_PASSWORD` di `.env` (bawaan `.env.example`: `Uji-Investyuk-2026`), **hanya untuk lingkungan lokal**.

| Email | Peran | Keterangan |
|---|---|---|
| `admin@investyuk.test` | ADMIN | Akses penuh |
| `dinas.pertanian@investyuk.test` | DINAS | Dinas Pertanian dan Ketahanan Pangan (sektor Pertanian) |
| `dinas.pariwisata@investyuk.test` | DINAS | Dinas Pariwisata dan Ekonomi Kreatif (sektor Pariwisata, Ekonomi Kreatif) |
| `investor1@investyuk.test` | INVESTOR | Punya 2 inquiry dan 3 peluang tersimpan |
| `investor2@investyuk.test` | INVESTOR | Punya 1 inquiry dan 2 peluang tersimpan |

## Alamat layanan

| Layanan | Alamat |
|---|---|
| Aplikasi | http://localhost:3000 (EN: http://localhost:3000/en) |
| Mailpit (kotak masuk email uji) | http://localhost:8025 |
| MySQL (dari Windows) | `localhost:3307`, user `root` |
