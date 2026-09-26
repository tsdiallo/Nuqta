import type { NextConfig } from "next";

// `MOBILE=1 next build` exports static files (out/) for the Android and iOS apps (Capacitor):
// no server, so no custom headers, and images served as they are.
const mobile = process.env.MOBILE === "1";

const nextConfig: NextConfig = mobile
  ? { output: "export", trailingSlash: true, images: { unoptimized: true }, env: { NEXT_PUBLIC_NUQTA_APP: "1" } }
  : {
    async headers() {
      return [
        { source: "/sw-v2.js", headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ] },
        { source: "/(.*)", headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ] },
      ];
    },
  };

export default nextConfig;
