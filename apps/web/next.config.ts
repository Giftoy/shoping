import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@kokrochina/core", "@kokrochina/db", "@kokrochina/ui"],
  typedRoutes: true,
  poweredByHeader: false,
};

export default config;
