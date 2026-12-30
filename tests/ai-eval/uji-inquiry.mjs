// D-06: kirim 20 inquiry bersamaan, beberapa putaran, lalu cocokkan isi database.
//   UJI_DB=investyuk_uji_beban BASE_URL=http://localhost:3100 node tests/ai-eval/uji-inquiry.mjs [putaran]
// HEADER_IP = nama header alamat yang dipercaya server (TRUSTED_IP_HEADER), supaya batas per
// alamat tidak ikut membatasi uji ini.
import { aksi, BASE, sql } from "./server-action.mjs";

const PUTARAN = Number(process.argv[2] ?? 5);
const HEADER_IP = process.env.HEADER_IP ?? "x-forwarded-for";
const slug = sql("select slug from opportunities where status='PUBLISHED' order by id limit 20").map((r) => r.slug);
const awal = Number(sql("select ifnull(max(id),0) m from inquiries")[0].m);
const cap = Date.now().toString(36);
let gagal = 0;
for (let p = 1; p <= PUTARAN; p++) {
  const mulai = performance.now();
  // Separuh lagi membuka halaman pencarian pada saat yang sama, seperti pemakaian sungguhan.
  const lain = Array.from({ length: 10 }, (_, i) => fetch(`${BASE}/peluang?q=kopi${i}`).then((r) => r.text()));
  const hasil = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      aksi("submitInquiryAction", "/inquiry", {
        header: { [HEADER_IP]: `198.51.${p}.${i + 1}` },
        awal: { status: "idle" },
        form: {
          locale: i % 2 ? "en" : "id", name: `Uji Serentak ${i}`, email: `uji-${cap}-${p}-${i}@example.com`,
          phone: "", organization: "", message: "Pesan uji kiriman bersamaan, boleh dihapus.",
          opportunitySlug: slug[i % slug.length], consent: "on", website: "", renderedAt: String(Date.now() - 20_000),
        },
      }),
    ),
  );
  await Promise.all(lain);
  const ok = hasil.filter((r) => r.hasil.includes('"status":"ok"')).length;
  gagal += 20 - ok;
  console.log(`putaran ${p}: ${ok}/20 berhasil, ${Math.round(performance.now() - mulai)} ms`);
  for (const r of hasil) if (!r.hasil.includes('"status":"ok"')) console.log("  ", r.http, r.hasil);
}
const [c] = sql(
  `select count(*) inquiry, (select count(*) from inquiry_events e join inquiries i on i.id=e.inquiryId where i.id>${awal} and e.type='CREATED') peristiwa, count(distinct trackingCode) kode from inquiries where id>${awal}`,
);
console.log(`database: ${c.inquiry} inquiry, ${c.peristiwa} peristiwa CREATED, ${c.kode} kode unik; gagal ${gagal}`);
process.exitCode = gagal ? 1 : 0;
