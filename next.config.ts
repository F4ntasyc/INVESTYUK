import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Plugin membaca konfigurasi dari src/i18n/request.ts
const withNextIntl = createNextIntlPlugin();

const isProd = process.env.NODE_ENV === "production";

// Header keamanan (PRD 7). CSP penuh dengan nonce belum dipasang; direktif di
// bawah menutup clickjacking, plugin, dan pembajakan base/form tanpa memutus
// skrip inline Next.js.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  ...(isProd
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  output: "standalone", // dibutuhkan Dockerfile
  turbopack: {
    rules: {
      // Tailwind CSS v4 lewat loader @tailwindcss/turbopack (tanpa postcss.config)
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
