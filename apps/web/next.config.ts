import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@molo/core", "@molo/db", "@molo/ui"],
  typedRoutes: true,
  poweredByHeader: false,
};

export default config;
