import Link from "next/link";

export default function RootNotFound() {
  return (
    <html lang="id">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          background: "#f6f8fb",
          color: "#0f172a",
          padding: "4rem 1.5rem",
        }}
      >
        <main style={{ maxWidth: "36rem", margin: "0 auto" }}>
          <h1 style={{ fontSize: "2rem", color: "#0b2545", marginBottom: "0.75rem" }}>
            404 · Halaman tidak ditemukan
          </h1>
          <p style={{ color: "#475569", marginBottom: "1.5rem" }}>
            Maaf, alamat yang Anda buka tidak tersedia.
          </p>
          <Link
            href="/"
            style={{
              display: "inline-block",
              background: "#2563eb",
              color: "#fff",
              padding: "0.75rem 1.5rem",
              borderRadius: "999px",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Kembali ke Beranda
          </Link>
        </main>
      </body>
    </html>
  );
}
