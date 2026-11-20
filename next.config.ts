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
  // The repository root holds the brand kit; this app is self-contained.
  turbopack: { root },
  poweredByHeader: false,
  images: {
    // Next 16 blocks query strings on local images unless listed exactly.
    // Keep `search` in step with POSTER_SRC in src/components/hero-film.tsx.
    localPatterns: [
      { pathname: "/**", search: "" },
      { pathname: "/media/orkeflow-hero-poster.jpg", search: "?v=20261004-hq" },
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
