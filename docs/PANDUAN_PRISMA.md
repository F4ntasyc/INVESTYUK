# Panduan Prisma (untuk pemula)

← Kembali ke [README](../README.md) · Macet? Lihat [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

## Prisma itu apa?

Prisma adalah **ORM** (*Object-Relational Mapping*): perantara antara kode TypeScript dan database MySQL. Kita tidak menulis SQL secara langsung. Kita memanggil fungsi seperti `prisma.opportunity.findMany()`, lalu Prisma menerjemahkannya ke SQL, menjalankannya, dan mengembalikan hasil yang sudah bertipe. Salah ketik nama kolom langsung ketahuan di editor, bukan saat aplikasi berjalan.

## Perbandingan dengan yang mungkin sudah kamu kenal

| Kebutuhan | PHP native + phpMyAdmin | Laravel | Prisma (proyek ini) |
|---|---|---|---|
| Mendefinisikan tabel | `CREATE TABLE` manual atau klik di phpMyAdmin | File migration PHP (`Schema::create`) | Tulis `model` di `prisma/schema.prisma` |
| Mengubah tabel | `ALTER TABLE` manual atau klik | Migration baru (`php artisan make:migration`) | Edit `schema.prisma`, lalu `npm run db:migrate -- --name <nama>`; SQL dibuat otomatis |
| Query data | `mysqli`/PDO + string SQL | Eloquent (`Opportunity::where(...)->get()`) | `prisma.opportunity.findMany({ where: ... })` |
| Data awal | Import file `.sql` | Seeder (`php artisan db:seed`) | `prisma/seed.ts` (`npm run db:seed`) |
| Melihat isi database | phpMyAdmin | phpMyAdmin / Tinker | `npm run db:studio` (Prisma Studio di browser) |

## Fungsi tiap file

| File / folder | Fungsi |
|---|---|
| `prisma/schema.prisma` | **Sumber kebenaran** struktur database: semua `model` (tabel), kolom, relasi, dan `enum` |
| `prisma/migrations/` | Riwayat perubahan struktur dalam bentuk file SQL (satu folder per perubahan). Di-commit dan **tidak boleh diedit** setelah di-commit |
| `prisma7.config.ts` | Konfigurasi Prisma CLI: lokasi schema, folder migrasi, perintah seed, dan `DATABASE_URL` |
| `src/lib/prisma.ts` | Satu objek `prisma` untuk dipakai aplikasi Next.js (terhubung lewat adapter MariaDB) |
| `src/lib/db-config.ts` | Mengubah `DATABASE_URL` menjadi konfigurasi driver (dipakai aplikasi dan seed), termasuk `allowPublicKeyRetrieval` agar koneksi tetap jalan tepat setelah MySQL dinyalakan |
| `src/generated/prisma/` | Prisma Client hasil `prisma generate`. Dibuat otomatis, **tidak di-commit**, jangan diedit |
| `prisma/seed.ts` + `prisma/seed-data/` | Skrip pengisi data contoh fiktif dan datanya |

## Migrate vs generate vs seed vs studio

| Perintah | Yang dilakukan | Kapan dipakai |
|---|---|---|
| `npm run db:migrate` | Menerapkan migrasi yang belum ada di database; bila `schema.prisma` berubah, membuat migrasi baru | Setelah `git pull`, atau setelah mengubah schema |
| `npm run db:generate` | Membuat ulang Prisma Client (kode TypeScript) dari `schema.prisma`; tidak menyentuh database | Bila editor error `Cannot find module '@/generated/prisma/client'` atau tipe belum ikut berubah |
| `npm run db:seed` | Mengisi/menyegarkan data contoh | Setelah setup pertama, setelah reset, atau saat data contoh ingin dikembalikan |
| `npm run db:studio` | Membuka Prisma Studio untuk melihat dan mengedit data | Kapan saja ingin melihat isi tabel |

## Alur kerja mengubah schema

1. **Koordinasi dulu** di grup tim: siapa mengubah apa, supaya tidak ada dua migrasi yang bertabrakan.
2. Ambil perubahan terbaru dan samakan database:

   ```powershell
   git pull
   npm run db:migrate
   ```

3. Edit `prisma/schema.prisma` (mis. tambah kolom).
4. Buat dan terapkan migrasi dengan nama deskriptif (huruf kecil dan garis bawah):

   ```powershell
   npm run db:migrate -- --name tambah_kolom_website_dinas
   ```

   Prisma membuat folder `prisma/migrations/<tanggal>_tambah_kolom_website_dinas/migration.sql`, menerapkannya ke database, dan membuat ulang Prisma Client.
   (Kalau `--name` tidak terbaca, Prisma akan menanyakan nama migrasi; atau pakai `npx prisma migrate dev --name tambah_kolom_website_dinas`.)
5. **Buka `migration.sql` dan periksa.** Waspadai `DROP COLUMN` / `DROP TABLE`, karena datanya akan hilang di komputer semua anggota tim.
6. Commit `schema.prisma` **bersama** folder migrasi barunya dalam satu commit.

## Contoh query: Prisma berdampingan dengan SQL

Di kode aplikasi (server), impor dengan `import { prisma } from "@/lib/prisma";`.

**Ambil data dengan filter**

```ts
const hasil = await prisma.opportunity.findMany({
  where: { status: "PUBLISHED", investmentValue: { lt: BigInt(500_000_000) } },
  orderBy: { investmentValue: "asc" },
  take: 10,
});
```

```sql
SELECT * FROM opportunities
WHERE status = 'PUBLISHED' AND investmentValue < 500000000
ORDER BY investmentValue ASC
LIMIT 10;
```

**Tambah data**

```ts
await prisma.faq.create({
  data: {
    questionId: "Apakah ada biaya?",
    questionEn: "Is there a fee?",
    answerId: "Tidak.",
    answerEn: "No.",
    sortOrder: 11,
  },
});
```

```sql
INSERT INTO faqs (questionId, questionEn, answerId, answerEn, sortOrder)
VALUES ('Apakah ada biaya?', 'Is there a fee?', 'Tidak.', 'No.', 11);
```

**Ambil data beserta relasinya**

```ts
const peluang = await prisma.opportunity.findUnique({
  where: { slug: "pembangunan-resort-pantai" },
  include: { sector: true, district: true, images: { orderBy: { sortOrder: "asc" } } },
});
// peluang.sector.nameId, peluang.district.name, peluang.images[0].url
```

```sql
SELECT o.*, s.*, d.*
FROM opportunities o
JOIN sectors s   ON s.id = o.sectorId
JOIN districts d ON d.id = o.districtId
WHERE o.slug = 'pembangunan-resort-pantai';
-- lalu: SELECT * FROM opportunity_images WHERE opportunityId = ? ORDER BY sortOrder;
```

**Menghitung**

```ts
const jumlahBaru = await prisma.inquiry.count({ where: { status: "NEW" } });
```

```sql
SELECT COUNT(*) FROM inquiries WHERE status = 'NEW';
```

## Aturan tim untuk database

1. **Ubah struktur tabel HANYA lewat `schema.prisma` + `npm run db:migrate`.** Jangan menambah/mengubah kolom lewat phpMyAdmin, DBeaver, atau SQL manual. Database akan berbeda dari riwayat migrasi (*drift*), dan Prisma akan meminta reset yang menghapus data.
2. **Jangan edit atau hapus migrasi yang sudah di-commit.** Kalau ada yang salah, buat migrasi baru yang memperbaikinya.
3. **Setelah `git pull`, jalankan `npm run db:migrate`** supaya database kamu mengikuti perubahan anggota tim lain.
4. **Koordinasi sebelum mengubah schema**, dan commit schema + migrasi bersama-sama.
5. **`BigInt` tidak bisa langsung di-`JSON.stringify`.** Kolom uang (`investmentValue`) bertipe `BigInt`, sehingga `JSON.stringify(peluang)` akan error `Do not know how to serialize a BigInt`. Ubah dulu, mis. `peluang.investmentValue.toString()`, sebelum dikirim ke klien atau ke Client Component.

## Seed dan reset

| | `npm run db:seed` | `npm run db:reset` |
|---|---|---|
| Yang dilakukan | Mengisi/menyegarkan data contoh. Data contoh dikembalikan ke nilai awal; FAQ dan prosedur dihapus lalu dibuat ulang; data lain yang kamu buat sendiri tetap ada | **MENGHAPUS SEMUA DATA**, mengosongkan database, lalu menerapkan ulang semua migrasi |
| Kapan dipakai | Setelah setup pertama, setelah reset, atau saat data contoh berantakan karena uji coba | Hanya bila database lokal rusak atau *drift* dan tidak bisa diperbaiki dengan cara lain |
| Seed otomatis? | Ya | **Tidak.** Di Prisma 7.10.1, `migrate reset` (dan `migrate dev`) tidak menjalankan seed; jalankan `npm run db:seed` sesudahnya |

> [!CAUTION]
> **`npm run db:reset` MENGHAPUS SEMUA DATA** di database lokal kamu (termasuk data yang kamu buat sendiri) dan tidak bisa dibatalkan. Prisma akan meminta konfirmasi; baca baik-baik sebelum menjawab `y`.

Setelah reset:

```powershell
npm run db:reset
npm run db:seed
```
