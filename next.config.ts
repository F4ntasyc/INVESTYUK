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
  // onnxruntime (model embedding) tidak ikut terbaca penelusuran file Next.js, jadi disebut di
  // sini, hanya untuk sistem tempat build dijalankan. Tanpa ini semantic diam-diam mati di Docker.
  outputFileTracingIncludes: {
    "/*": [
      "node_modules/onnxruntime-node/package.json",
      "node_modules/onnxruntime-node/dist/**/*",
      `node_modules/onnxruntime-node/bin/napi-v6/${process.platform}/${process.arch}/**/*`,
      "node_modules/onnxruntime-common/package.json",
      "node_modules/onnxruntime-common/dist/cjs/**/*",
    ],
  },
  // Cache model tidak ikut hasil build: di Docker foldernya berupa volume.
  outputFileTracingExcludes: { "/*": [".cache/**/*"] },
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
