# INVESTYUK

**Investment Information & Intelligence**: website informasi peluang investasi daerah Kabupaten ABC dengan pencarian cerdas, rekomendasi, dan pengelompokan peluang.

![Status](https://img.shields.io/badge/status-branch%20new--progress--2%20%C2%B7%20non--AI%20~95%25-blue) ![Next.js](https://img.shields.io/badge/Next.js-16.4.3-000000?logo=nextdotjs&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-7.10.1-2D3748?logo=prisma&logoColor=white) ![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> **Proyek akademik** (tugas besar Manajemen Proyek, S1 Informatika, berdasarkan KAK simulasi). **Kabupaten ABC fiktif**; seluruh angka, lokasi, dan konten adalah data contoh.

## Progres Branch `new-progress-2`

> Branch `main` tetap aman pada versi sebelumnya. Seluruh perubahan pada branch ini **tidak mengubah `prisma/schema.prisma`**.

### Persentase Capaian terhadap KAK

| Lingkup | Capaian | Keterangan |
|---|---|---|
| **Aplikasi Non-AI** | **~95%** | Publik (ID/EN), inquiry/tracking, auth, akun, 9 modul dashboard, UU PDP, SEO & E2E |
| **Aplikasi Keseluruhan** (termasuk AI) | **~72–75%** | Pengurai kalimat, koreksi typo, semantic search, dan pengelompokan K-Means selesai |
| **Keseluruhan KAK** (13 Luaran + Manajemen Proyek) | **~58–62%** | Naik dari ~20–25% di branch `main` (dokumen formal & manajemen proyek menyusul) |

### Ringkasan Perubahan dari Branch `main`

- **Halaman Publik & SEO (ID/EN):** detail peluang (`/peluang/[slug]` + JSON-LD), sektor, prosedur, FAQ, edukasi (Markdown aman), potensi, tentang, `404`/`error.tsx`, `robots.txt`, dan `sitemap.xml`.
- **Katalog, Peta, Bandingkan & Rekomendasi:** `/peluang` (filter multi, urutan, paginasi, toggle Daftar/Peta fiksi Kabupaten ABC), `/bandingkan` (+ salin tautan), dan `/rekomendasi` rule-based berbobot.
- **Inquiry, Tracking & UU PDP:** `/inquiry` (validasi Zod, consent, anti-spam, email Mailpit), `/lacak` (event publik, respons seragam), `/kebijakan-privasi` (+ form hapus/anonimisasi), dan `/syarat` (draf template).
- **Autentikasi & Akun:** JWT `httpOnly`, kontrol peran di server, `/masuk`, `/daftar`, `/verifikasi-email`, `/lupa-password`, `/reset-password`, `/akun` (profil, password, riwayat inquiry, simpan peluang), dan menu pengguna di header.
- **Dashboard Pengelola (9 Modul):** ringkasan KPI & grafik Recharts, CRUD peluang (upload gambar aman + pilih sampul), kelola inquiry (filter, masking, audit reveal kontak, balasan email, catatan internal), CRUD sektor/kecamatan/dinas & konten (dengan pratinjau Markdown), pengguna & peran (paginasi & filter), hapus/anonimisasi data (paginasi & transaksi atomik), audit log (filter aksi, aktor, tanggal), serta halaman status AI.
- **Pengujian, Keamanan & Docker:** header keamanan di `next.config.ts`, layanan `migrate` otomatis pada profil `app` di `docker-compose.yml`, i18n modular (`messages/features/{id,en}/`), unit test Vitest (`323` test), dan E2E test Playwright (`16` test di `tests/e2e/`).

### Ringkasan 13 Luaran KAK (Bagian E)

| No | Luaran KAK | Persen | Status Singkat |
|---|---|---|---|
| E1 | Website responsif | ~95% | Seluruh rute jadi, peluang memakai foto ilustrasi AI; tinggal uji lintas perangkat |
| E2 | Source code JavaScript | ~88% | Kode non-AI, modul AI, unit test, E2E & build selesai; evaluasi AI menyusul |
| E3 | Database MySQL | 100% | 20 tabel Prisma, migrasi, seed 40 peluang, Docker `migrate` |
| E4 | Dokumen SRS & SDD | ~40% | Bahan PRD & ERD tersedia; dokumen formal belum disusun |
| E5 | Prototype / UI/UX | ~60% | Mockup Beranda & UI produksi ada; wireframe halaman lain menyusul |
| E6 | *Smart search* | ~25% | Keyword, filter, pengurai kalimat, koreksi typo & semantic selesai; evaluasi kueri uji menyusul (persentase perlu dihitung ulang tim) |
| E7 | Rekomendasi sederhana | ~95% | Rule-based berbobot + alasan + Peluang Serupa aktif |
| E8 | Pengelompokan data | ~30% | Skema, filter kelompok & K-Means dengan evaluasi elbow & silhouette di `/dashboard/ai` selesai (persentase perlu dihitung ulang tim) |
| E9 | Dokumentasi data & metode AI | ~25% | Spesifikasi PRD ada; laporan evaluasi & ≥30 kueri uji menyusul |
| E10 | Test plan, test case, hasil uji, UAT | ~35% | Vitest (323 unit test) & Playwright E2E (16 test); dokumen uji, OWASP, ISO 25010 & UAT menyusul |
| E11 | Catatan konfigurasi instalasi | ~90% | README, Troubleshooting, `.env.example`, Docker siap |
| E12 | *User manual* | 0% | Belum dibuat |
| E13 | *Developer / technical manual* | ~40% | README, Panduan Prisma, ERD ada; kompilasi manual utuh menyusul |
| G–I | Manajemen Proyek (Jadwal, RAB, Notula) | 0% | Belum ada di repo (3 Mar–31 Agu 2027, maks Rp400 jt, notula 2 mingguan) |

### Perlu Didiskusikan Kelompok

1. **Lingkup AI (Smart Search):** semantic search sudah digabung. Apakah tetap dinyalakan saat demo (memori server naik ratusan MB, unduhan model pertama butuh internet), atau dimatikan dengan `SEMANTIC_SEARCH=off`?
2. **Layanan Opsional (CAPTCHA & OAuth):** apakah ingin mengaktifkan **Cloudflare Turnstile** (kunci di `.env`) dan **Google OAuth** untuk login, atau cukup proteksi lokal + email/password?
3. **Upgrade Keamanan Next.js `16.4.3`:** `next dev` dan `next build` menampilkan peringatan kerentanan keamanan dan menyarankan `next upgrade`. Perlu keputusan bersama karena aturan repo mengunci versi Next.js.
4. **Konten, Legal & Aset:** verifikasi data fiktif `prisma/seed-data/`, tinjauan draf Kebijakan Privasi & Syarat Penggunaan, desain logo final, serta tinjauan foto ilustrasi AI + pencatatan atribusi lisensi.
5. **Dokumen & Manajemen Proyek:** penyusunan SRS/SDD, User/Developer Manual, Test Plan/UAT, jadwal rinci, RAB (maks Rp400 juta), dan notula koordinasi Diskominfo tiap 2 minggu.

## Setup

**Prasyarat:** [Git](https://git-scm.com/downloads), [Node.js 22+](https://nodejs.org/), dan [Docker Desktop](https://www.docker.com/products/docker-desktop/) (backend WSL2). Jalankan semua perintah di PowerShell.

1. Ambil kode dan masuk ke foldernya.

   ```powershell
   git clone https://github.com/F4ntasyc/INVESTYUK.git
   cd INVESTYUK
   ```

2. Pasang dependensi (Prisma Client ikut dibuat otomatis).

   ```powershell
   npm install
   ```

3. Buat `.env`, lalu edit di VS Code. `SEED_TEST_PASSWORD` biarkan apa adanya.

   ```powershell
   Copy-Item .env.example .env
   ```

   - Password MySQL cukup huruf dan angka (tanpa `@ # : / % ? & +` dan spasi).
   - Password di `MYSQL_ROOT_PASSWORD` dan di dalam `DATABASE_URL` harus sama persis.
   - Port di `DATABASE_URL` adalah `3307`, mis. `mysql://root:investyuk123@localhost:3307/investyuk`.
   - Isi `AUTH_SECRET` dengan hasil perintah ini:

     ```powershell
     node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
     ```

4. Nyalakan MySQL dan Mailpit, lalu ulangi `docker compose ps` sampai `investyuk-db` berstatus `(healthy)`.

   ```powershell
   docker compose up -d
   docker compose ps
   ```

5. Buat tabel database. Kalau Prisma menawarkan reset, jawab `N`.

   ```powershell
   npm run db:migrate
   ```

6. Isi data contoh fiktif (aman diulang).

   ```powershell
   npm run db:seed
   ```

7. Jalankan aplikasi, lalu buka http://localhost:3000 (EN: http://localhost:3000/en). Email uji masuk ke http://localhost:8025.

   ```powershell
   npm run dev
   ```

**Akun uji** (password semua akun = nilai `SEED_TEST_PASSWORD`, hanya untuk lokal):

| Email | Peran |
|---|---|
| `admin@investyuk.test` | ADMIN |
| `dinas.pertanian@investyuk.test` | DINAS (Pertanian) |
| `dinas.pariwisata@investyuk.test` | DINAS (Pariwisata, Ekonomi Kreatif) |
| `investor1@investyuk.test` | INVESTOR |
| `investor2@investyuk.test` | INVESTOR |

> [!WARNING]
> Jangan ubah `MYSQL_ROOT_PASSWORD` setelah `docker compose up` pertama (password tersimpan di volume database).
> Jangan jalankan `docker compose down -v` atau `npm run db:reset` kecuali memang mau menghapus semua data.
> Jangan commit `.env`.

**Kerja harian**
- Mulai: `docker compose up -d`, lalu `npm run dev`.
- Selesai: `Ctrl+C` di terminal dev, lalu `docker compose stop` (data aman).
- Setelah `git pull`: `npm install`, lalu `npm run db:migrate`, lalu `npm run db:seed`.

Macet? Lihat [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md). Baru pakai Prisma? Lihat [docs/PANDUAN_PRISMA.md](docs/PANDUAN_PRISMA.md).

## Daftar isi

- [Progres Branch new-progress-2](#progres-branch-new-progress-2)
- [Setup](#setup)
- [Tentang](#tentang)
- [Tech stack](#tech-stack)
- [Arsitektur](#arsitektur)
- [Variabel lingkungan](#variabel-lingkungan)
- [Skrip npm](#skrip-npm)
- [Struktur proyek](#struktur-proyek)
- [Aturan tim](#aturan-tim)
- [Dokumentasi](#dokumentasi)
- [Roadmap](#roadmap)
- [Perlindungan data pribadi](#perlindungan-data-pribadi)
- [Atribusi](#atribusi) · [Lisensi](#lisensi) · [Penulis](#penulis)
- Panduan terpisah: [Panduan Prisma](docs/PANDUAN_PRISMA.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

## Tentang

INVESTYUK memusatkan informasi sektor unggulan, peluang investasi, lokasi, prosedur, dan persyaratan; menyediakan **inquiry** dengan **kode tracking** tanpa wajib akun; **Sistem Cerdas** untuk menemukan peluang yang relevan; serta **dashboard** bagi dinas dan admin. Situs ini **edukatif dan informatif**: tidak ada transaksi investasi, dan AI tidak memberi saran atau keputusan investasi.

| Pengguna | Fitur utama |
|---|---|
| Pengunjung & investor (tanpa login) | Beranda *search-first*, sektor unggulan, daftar/detail peluang, peta lokasi, filter, bandingkan hingga 3 peluang, rekomendasi, prosedur, FAQ, artikel, inquiry + Lacak Inquiry, dua bahasa (ID/EN) |
| Investor terdaftar (opsional) | Riwayat inquiry, peluang tersimpan, masuk dengan email + password atau Google |
| Dinas & admin | Dashboard KPI, kelola peluang/sektor/kecamatan/konten, kelola inquiry (penugasan, balasan, status), pengguna & peran, audit log, Pengelolaan AI (admin) |

### Sistem Cerdas

| Fitur | Pendekatan |
|---|---|
| **Smart search** | Kueri bahasa alami diurai menjadi filter (mis. "lahan perikanan di bawah 500 juta") dan pencarian kata. Bila hasilnya kurang dari 3, semantic search dengan model embedding multibahasa lokal menambahkan peluang yang maknanya dekat |
| **Rekomendasi** | Rule-based scoring dari preferensi + content-based filtering untuk "Peluang Serupa"; setiap hasil disertai alasan |
| **Pengelompokan** | Kategori manual (sektor, kecamatan) + K-Means atas fitur numerik peluang |

Semua keluaran berasal dari data di database dan diberi catatan bahwa informasinya estimasi, bukan nasihat keuangan.

## Tech stack

Versi diambil dari `package.json` dan `docker-compose.yml`.

| Lapisan | Teknologi | Versi |
|---|---|---|
| Runtime | Node.js | `>=22` (Dockerfile: `node:22-slim`) |
| Framework | Next.js (App Router), React | `16.4.3`, `19.3.0` |
| Bahasa | TypeScript | `^5` |
| Styling | Tailwind CSS | `^4` |
| Linter | ESLint + `eslint-config-next` | `^9`, `16.4.3` |
| ORM | Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-mariadb`) | `7.10.1` (dikunci) |
| Seed | `tsx` (menjalankan `prisma/seed.ts`), `bcryptjs` (hash password) | `4.23.15`, `3.0.3` |
| Database | MySQL (Docker) | `mysql:8.4` |
| Email lokal | Mailpit (Docker) | `axllent/mailpit:latest` |
| Komponen UI | shadcn/ui (style `new-york`, komponen disalin ke `src/components/ui`) | dependensi: `radix-ui` `1.8.1`, `cn` `0.5.0`, `class-variance-authority` `0.7.1`, `tw-animate-css` `1.4.0` |
| Ikon | lucide-react | `1.63.0` |
| Internasionalisasi | next-intl (ID default tanpa prefix, EN di `/en`) | `4.14.9` |
| Autentikasi | Auth.js (email + password, Google) | (direncanakan) |
| Grafik & peta | Recharts, peta fiksi SVG buatan sendiri | (direncanakan) |
| Pengujian | Vitest, Playwright | (direncanakan) |

## Arsitektur

```mermaid
flowchart LR
    B["Browser"] --> N["Next.js<br/>UI + Route Handlers / Server Actions"]
    N --> A["Auth.js"]
    N --> P["Prisma"]
    P --> D[("MySQL 8")]
    N --> M["Modul AI<br/>parser · fuzzy · embedding · rekomendasi · K-Means"]
    M --> C[("Cache model embedding")]
    N --> E["SMTP (Mailpit lokal)"]
    N --> U[("Volume uploads")]
```

## Variabel lingkungan

Variabel di `.env.example` (aturan pengisian lengkap: [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md#aturan-isi-file-env)):

| Variabel | Fungsi | Contoh nilai |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | Password root MySQL di container `db` (dibaca `docker-compose.yml`) | `investyuk123` |
| `MYSQL_DATABASE` | Nama database yang dibuat container `db` | `investyuk` |
| `DATABASE_URL` | Koneksi Prisma dari Windows ke MySQL (dipakai `prisma7.config.ts`, `src/lib/db-config.ts`, `src/lib/prisma.ts`) | `mysql://root:investyuk123@localhost:3307/investyuk` |
| `AUTH_SECRET` | Rahasia penanda tangan sesi login (minimal 16 karakter) | hasil perintah `node -e ...` di [Setup](#setup) |
| `AUTH_URL` | Alamat dasar aplikasi, dipakai di tautan email dan sitemap | `http://localhost:3000` |
| `SMTP_HOST` / `SMTP_PORT` | SMTP; lokal memakai Mailpit (belum dipakai kode) | `localhost` / `1025` |
| `MAIL_FROM` | Alamat pengirim email (belum dipakai kode) | `INVESTYUK <no-reply@investyuk.local>` |
| `DATABASE_POOL_SIZE` | Jumlah koneksi database server web, 1 sampai 100; kosong = 10 | (kosong) |
| `TRUSTED_IP_HEADER` | Header berisi alamat pengunjung yang ditimpa proxy; lihat [Dibuka lewat Cloudflare Tunnel](#dibuka-lewat-cloudflare-tunnel). Kosong = semua header alamat diabaikan | (kosong) |
| `SEMANTIC_SEARCH` | `off` mematikan semantic search; bawaannya nyala. Pencarian kata tetap jalan | `on` |
| `SEED_TEST_PASSWORD` | Password semua akun uji dari `npm run db:seed` (khusus lokal; seed berhenti bila kosong) | `Uji-Investyuk-2026` |

### Dibuka lewat Cloudflare Tunnel

Untuk membuka web sementara ke luar, misalnya saat uji pengguna:

1. Ganti sandi akun uji, karena sandi bawaannya tertulis di repositori ini. Ulangi setiap kali sesudah `npm run db:seed`, sebab seed mengembalikan sandi lama.

   ```powershell
   npx tsx scripts/ganti-sandi-uji.ts
   ```

2. Nyalakan tunnel lebih dulu untuk mendapat alamatnya, dan biarkan terminalnya terbuka. Alamat ini berganti setiap kali tunnel dinyalakan ulang.

   ```powershell
   cloudflared tunnel --url http://localhost:3000
   ```

3. Isi dua variabel ini di `.env`, dengan alamat dari langkah 2.

   ```dotenv
   TRUSTED_IP_HEADER=cf-connecting-ip
   AUTH_URL=https://alamat-dari-cloudflare
   ```

4. Di terminal lain, jalankan hasil build (bukan `npm run dev`) yang hanya bisa dibuka dari laptop ini. Tulis `localhost`, jangan `127.0.0.1`: dengan `127.0.0.1` halaman berbahasa Indonesia teralih ke dirinya sendiri terus-menerus. `--keepAliveTimeout` menahan sambungan yang menganggur lebih lama dari `cloudflared` (90 detik), supaya permintaan tidak dikirim lewat sambungan yang baru saja ditutup server.

   ```powershell
   npm run build
   npm run start -- -H localhost --keepAliveTimeout 100000
   ```

> [!WARNING]
> `TRUSTED_IP_HEADER` hanya aman bila server **tidak bisa dibuka selain lewat proxy** yang selalu menimpa header itu. Kalau port 3000 juga terbuka ke jaringan (bawaan `npm run start` dan Docker), siapa pun di jaringan itu bisa memalsukan alamatnya dan melewati batas percobaan.

Email dari aplikasi tetap masuk ke Mailpit di laptop, jadi peserta tidak menerimanya.

Batas percobaan dihitung per alamat pengunjung: login 5 kali salah per alamat dan email (ditambah 20 per email dari semua alamat), daftar, kirim inquiry, dan hapus data masing-masing 5 per jam, lupa sandi 5, reset sandi 10, dan lacak 15 per 15 menit. Bila `TRUSTED_IP_HEADER` kosong, semua orang berbagi satu jatah, jadi jatah per alamat selain login dikalikan 20.

Direncanakan (belum ada di `.env.example`, jangan ditambahkan dulu): `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` (login Google), `CAPTCHA_SITE_KEY` / `CAPTCHA_SECRET_KEY` (CAPTCHA form inquiry), `UPLOAD_DIR` (folder unggahan gambar).

File `.env` **tidak boleh** di-commit (sudah di `.gitignore`); yang di-commit hanya `.env.example`.

## Skrip npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan Next.js |
| `npm run build` / `npm run start` | Build produksi / menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm run db:generate` | `prisma generate`: membuat ulang Prisma Client (setelah `schema.prisma` berubah) |
| `npm run db:migrate` | `prisma migrate dev`: menerapkan migrasi / membuat migrasi baru |
| `npm run db:studio` | `prisma studio`: melihat dan mengedit isi database di browser |
| `npm run db:seed` | `prisma db seed`: mengisi data contoh fiktif (`tsx prisma/seed.ts`, didaftarkan di `prisma7.config.ts`); aman diulang |
| `npm run ai:embeddings` | Menghitung embedding semua peluang; yang teksnya tidak berubah dilewati |
| `npm run db:reset` | `prisma migrate reset`: **MENGHAPUS SEMUA DATA** lalu menerapkan ulang migrasi; tidak menjalankan seed otomatis |
| `postinstall` | Otomatis setelah `npm install`: `prisma generate` |

Direncanakan: `npm test` (Vitest), `npm run test:e2e` (Playwright), `npm run test:ai` (evaluasi Sistem Cerdas dengan kueri uji).

### Semantic search

- Jalankan `npm run ai:embeddings` sekali di database yang belum punya embedding. `npm run db:seed` juga menghitungnya, dan dashboard memperbaruinya setiap kali teks peluang disimpan.
- Model diunduh sekali, sekitar 135 MB, jadi pemakaian pertama **butuh internet**. Setelah itu dibaca dari `.cache/embeddings` (di Docker: volume `model_cache`).
- Untuk mematikannya, isi `SEMANTIC_SEARCH=off` di `.env` lalu nyalakan ulang server. Bila model gagal dimuat, pencarian kata tetap jalan tanpa pesan error.

## Struktur proyek

```text
INVESTYUK/
├─ docs/
│  ├─ INVESTYUK_PRD.md, INVESTYUK_ERD.md
│  ├─ PANDUAN_PRISMA.md        # Prisma untuk pemula
│  ├─ TROUBLESHOOTING.md       # solusi error umum
│  └─ UI/beranda.png           # mockup Beranda
├─ messages/
│  ├─ id.json                  # terjemahan ID (namespace: metadata, common, nav, footer, home, peluang, comingSoon)
│  └─ en.json                  # terjemahan EN
├─ prisma/
│  ├─ schema.prisma            # 20 model, 5 enum
│  ├─ migrations/              # 20261028115043_init/ (migrasi awal), migration_lock.toml
│  ├─ seed.ts                  # orkestrasi seed (npm run db:seed)
│  └─ seed-data/               # data fiktif ID/EN: agencies, sectors, districts, opportunities,
│                              # procedures, faqs, articles, users, inquiries
├─ public/images/              # logo, peta-kabupaten.svg, peluang/ (foto ilustrasi AI), sektor/ (SVG)
├─ src/
│  ├─ app/
│  │  ├─ [locale]/
│  │  │  ├─ layout.tsx         # font, <html lang>, skip link, navbar + footer
│  │  │  ├─ page.tsx           # Beranda (dirender saat request; membaca database)
│  │  │  ├─ peluang/           # daftar peluang + pencarian ?q= ; peluang/[slug] = detail peluang
│  │  │  └─ potensi/, sektor/, prosedur/, edukasi/, faq/, inquiry/, lacak/, tentang/, ...
│  │  │                        # rute publik lain, semuanya sudah berisi
│  │  ├─ globals.css           # token desain (Tailwind 4 @theme + variabel shadcn)
│  │  └─ favicon.ico
│  ├─ components/
│  │  ├─ ui/                   # komponen shadcn/ui (button, card, input, badge, select, ...)
│  │  ├─ site/                 # navbar, footer, OpportunityCard, CompareButton, KotakCari
│  │  └─ home/                 # section Beranda: hero, statistik, akses cepat, rekomendasi, unggulan
│  ├─ config/images.ts         # daftar semua path gambar + key alt text
│  ├─ generated/prisma/        # Prisma Client (dibuat otomatis, tidak di-commit)
│  ├─ i18n/                    # routing.ts (id/en, 'as-needed'), request.ts, navigation.ts
│  ├─ lib/
│  │  ├─ prisma.ts             # PrismaClient singleton + adapter MariaDB
│  │  ├─ db-config.ts          # DATABASE_URL -> config driver (dipakai aplikasi & seed)
│  │  ├─ ai/                   # embedding, kemiripan makna, hasil dekat
│  │  ├─ search/               # pengurai kalimat, koreksi typo, log pencarian
│  │  ├─ data/                 # query halaman publik (hanya PUBLISHED, BigInt sudah diformat)
│  │  ├─ actions/              # Server Action (rekomendasi sementara)
│  │  ├─ format.ts             # format Rupiah, angka, daftar sesuai bahasa
│  │  └─ sector-colors.ts      # warna sektor -> kelas token tint/icon
│  ├─ instrumentation.ts       # memanaskan model embedding saat server menyala
│  ├─ global.d.ts              # tipe key terjemahan next-intl
│  └─ proxy.ts                 # routing bahasa (Next.js 16: pengganti middleware.ts)
├─ .env.example
├─ AGENTS.md                   # dibuat otomatis oleh `next dev`
├─ components.json             # konfigurasi shadcn/ui
├─ docker-compose.yml          # db (MySQL 8.4), mailpit, app (profile, belum siap)
├─ Dockerfile, .dockerignore
├─ eslint.config.mjs, next.config.ts, tsconfig.json
├─ package.json
└─ prisma7.config.ts           # konfigurasi Prisma CLI (schema, migrasi, perintah seed)
```

Direncanakan: `tests/ai-eval/`; `docs/screenshots/`.

## Aturan tim

1. Buat branch dari `main`: `feat/...` untuk fitur, `fix/...` untuk perbaikan (mis. `feat/smart-search`).
2. Pesan commit mengikuti [Conventional Commits](https://www.conventionalcommits.org/), mis. `feat: tambah filter kelompok peluang`.
3. Jangan commit `.env`, password, atau kunci API.
4. Ubah struktur tabel **hanya** lewat `prisma/schema.prisma` + `npm run db:migrate` (bukan phpMyAdmin/DBeaver); jangan edit migrasi yang sudah di-commit. Detail: [Panduan Prisma](docs/PANDUAN_PRISMA.md#aturan-tim-untuk-database).
5. Jangan upgrade Prisma (dikunci `7.10.1`) atau Next.js tanpa diskusi tim.
6. Jangan ubah `MYSQL_ROOT_PASSWORD` sembarangan (lihat [Troubleshooting](docs/TROUBLESHOOTING.md#p1000-authentication-failed-password-berubah)).
7. `AGENTS.md` dibuat ulang otomatis oleh `next dev`. Biarkan isinya, dan commit bila berubah.

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [`docs/INVESTYUK_PRD.md`](docs/INVESTYUK_PRD.md) | Kebutuhan produk, alur pengguna, spesifikasi UI, arsitektur, pengujian, risiko |
| [`docs/INVESTYUK_ERD.md`](docs/INVESTYUK_ERD.md) | Diagram ERD, daftar tabel, aturan data, dan `schema.prisma` |
| [`docs/PANDUAN_PRISMA.md`](docs/PANDUAN_PRISMA.md) | Prisma untuk pemula: fungsi tiap file, migrate/generate/seed/studio, alur mengubah schema, contoh query |
| [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md) | Solusi error umum, aturan `.env`, hasil yang diharapkan tiap langkah Setup |

## Roadmap

Status: seluruh halaman publik, SEO (`robots.txt`, `sitemap.xml`, JSON-LD), inquiry & tracking, autentikasi + akun investor, 9 modul dashboard pengelola, peta fiksi Kabupaten ABC, bandingkan, rekomendasi rule-based, unit test Vitest, dan E2E Playwright sudah tersedia. Pengurai kalimat, koreksi typo, dan semantic search pada pencarian, serta pengelompokan K-Means juga sudah selesai. **Belum selesai:** dokumen formal proyek.

**Fase 0, Fondasi**
- [x] Repo
- [x] Next.js + Tailwind CSS
- [x] Prisma
- [x] Docker Compose (MySQL + Mailpit + profil `app` dengan layanan `migrate` otomatis `migrate deploy` & `db seed`)
- [x] shadcn/ui
- [x] next-intl (ID default, EN di `/en`)
- [x] Token desain

**Fase 1, Data**
- [x] Skema database + migrasi awal (20 tabel)
- [x] Seed (40 peluang, dua bahasa; konten wajib diverifikasi tim)

**Fase 2, Halaman publik inti**
- [x] Layout publik: navbar (dropdown, menu pengguna, menu ponsel, ID | EN) dan footer
- [x] Beranda: hero + pencarian, statistik dari database, akses cepat, rekomendasi rule-based, peluang unggulan
- [x] Daftar peluang `/peluang` dengan pencarian keyword, batang filter (sektor, kecamatan, kisaran modal, kelompok K-Means), urutan, paginasi, dan toggle Daftar/Peta
- [x] Detail peluang `/peluang/[slug]`, `/sektor`, `/sektor/[slug]`, `/prosedur`, `/faq`, `/edukasi`, `/edukasi/[slug]`, `/potensi`, `/tentang`, `/kebijakan-privasi`, `/syarat`
- [x] Halaman 404 & error dua bahasa

**Fase 3, Pencarian & AI dasar**
- [x] Rekomendasi rule-based berbobot (dengan alasan spesifik dari data, halaman `/rekomendasi` + mini-form Beranda)
- [x] Pengurai kalimat (bahasa alami menjadi filter) dan koreksi typo (`src/lib/search/`)
- [x] Pengelompokan K-Means (dijalankan dari `/dashboard/ai`)

**Fase 4, Inquiry & autentikasi**
- [x] Form inquiry (`/inquiry`), validasi Zod, persetujuan tercatat, honeypot/time-trap/rate limit, titik pasang Turnstile CAPTCHA
- [x] Kode tracking unik, email notifikasi via Mailpit, dan halaman `/lacak` (kode + email, hanya event publik)
- [x] Autentikasi email + password (JWT `jose`), daftar (`/daftar`), verifikasi email, lupa/reset password, akun investor (`/akun`) dengan penautan inquiry lama & sinkronisasi peluang tersimpan
- [ ] Masuk dengan Google OAuth (opsional; menunggu kredensial tim)

**Fase 5, Dashboard**
- [x] Ringkasan KPI + grafik Recharts (`/dashboard`)
- [x] CRUD peluang + upload gambar aman (`/dashboard/peluang`)
- [x] Kelola inquiry + masking kontak + pembukaan kontak ter-audit + penugasan + balasan email + catatan internal (`/dashboard/inquiry`)
- [x] CRUD sektor, kecamatan, dinas (`/dashboard/sektor`), konten publik (`/dashboard/konten`), pengguna & peran (`/dashboard/pengguna`)

**Fase 6, Peningkatan**
- [x] Peta interaktif Kabupaten ABC (fiksi, SVG)
- [x] Bandingkan hingga 3 peluang (`/bandingkan`)
- [x] Peluang Serupa (skor numerik + sektor; dapat diperkaya dengan embedding)
- [x] Stub monitoring Pengelolaan AI (`/dashboard/ai`)
- [x] Audit log (`/dashboard/audit`) & hak hapus/anonimisasi data (`/kebijakan-privasi#hapus-data`, `/dashboard/hapus-data`)
- [x] Semantic search sebagai tambahan pencarian kata (`src/lib/ai/`)

**Fase 7, Mutu & dokumentasi**
- [x] Setup Vitest + 323 unit test (`tests/unit/`, jalankan dengan `npm test`)
- [x] Setup Playwright + 16 E2E test (`tests/e2e/`, jalankan dengan `npm run test:e2e`)
- [x] Header keamanan dasar (`next.config.ts`) & metadata SEO (`robots.ts`, `sitemap.ts`, JSON-LD)
- [ ] Evaluasi kueri AI, UAT, SRS/SDD, manual pengguna & developer

**Di luar versi ini:** asisten tanya-jawab (RAG), hosting publik, notifikasi WhatsApp/SMS, dark mode.

## Perlindungan data pribadi

- Data yang diminta seminimal mungkin (nama, email, pesan; sisanya opsional) dengan persetujuan tercatat.
- Kontak investor di-*mask* pada daftar; pembukaannya dicatat di audit log.
- Akses data dibatasi per peran; dinas hanya melihat inquiry sektornya.
- Investor dapat meminta datanya dihapus/dianonimkan.
- Log pencarian bersifat anonim.

## Atribusi

Catat di sini sumber dan lisensi seluruh foto, ikon, dan font yang dipakai (mis. Unsplash/Pexels, lucide-react, Plus Jakarta Sans, Inter) sebelum repositori dipublikasikan.

- Model embedding: [`Xenova/multilingual-e5-small`](https://huggingface.co/Xenova/multilingual-e5-small), konversi ONNX dari [`intfloat/multilingual-e5-small`](https://huggingface.co/intfloat/multilingual-e5-small) (lisensi MIT). Halaman konversinya tidak mencantumkan lisensi sendiri.
- Logo dan ikon situs (`public/images/logo-mark.svg`, `src/app/icon.png`, `src/app/apple-icon.png`): dibuat dengan GPT (OpenAI).
- Foto peluang (37 file di `public/images/peluang/`): dari 27 gambar yang dibuat dengan GPT (OpenAI). Ilustrasi, bukan lokasi sebenarnya.

> **Gambar sektor dan gambar cadangan masih placeholder (SVG).** Artikel edukasi memakai foto peluang atau ilustrasi SVG menurut peta di `src/config/artikel.ts`. Semua file gambar ada di `public/images/` dan path-nya terdaftar di `src/config/images.ts`; saat aset asli datang, cukup ganti file dan path di sana, lalu tambahkan sumber dan lisensinya di bagian ini.

> **Konten seed** (dinas, kecamatan, peluang, angka, artikel, FAQ, terjemahan EN) fiktif dan **dibuat dengan bantuan AI, sehingga wajib diverifikasi tim** sebelum dipakai untuk demo atau laporan (PRD bagian 10). Datanya ada di `prisma/seed-data/`.

## Lisensi

Proyek akademik. Lisensi belum ditentukan; tambahkan berkas `LICENSE` bila repositori akan dibuka untuk umum.

## Penulis

`[Nama tim / anggota]` · S1 Informatika, Telkom University
