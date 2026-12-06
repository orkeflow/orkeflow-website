import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  turbopack: { root },
  poweredByHeader: false,
  images: {
    // Next 16 blocks query strings on local images unless listed exactly.
    localPatterns: [
      { pathname: "/**", search: "" },
    ],
  },
  // Retired public addresses lead to the home page or its contact section.
  async redirects() {
    return [
      { source: "/iletisim", destination: "/#iletisim", permanent: true },
      { source: "/admin", destination: "/", permanent: true },
      // "Kaynaklar" became the blog on 2026-11-20; keep old links and rankings.
      { source: "/kaynaklar", destination: "/blog", permanent: true },
      { source: "/kaynaklar/:slug", destination: "/blog/:slug", permanent: true },
      // 2026-12-07: the order product moved from WhatsApp to Telegram and was renamed; keep old links and rankings.
      { source: "/whatsapp-siparis-asistani", destination: "/tezgah-yazili-siparis", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/media/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
      {
        source: "/brand/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
};

export default nextConfig;
