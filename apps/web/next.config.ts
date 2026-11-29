import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@kokrochina/api", "@kokrochina/core", "@kokrochina/db", "@kokrochina/ui"],
  typedRoutes: true,
  poweredByHeader: false,
  // Photos are resized in the browser (≤ 1600 px WebP) but a few at once can exceed 1 MB.
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default config;
