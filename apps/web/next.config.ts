import type { NextConfig } from "next";

const config: NextConfig = {
  // The browser tests build into their own folders.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  transpilePackages: ["@thirteen/rules", "@thirteen/shared"],
  devIndicators: false,
  headers: async () => [
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        // Invite and reset links must not leak to other sites.
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
};

export default config;
