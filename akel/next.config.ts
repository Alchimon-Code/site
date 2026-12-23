import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["*.e2b.app", "*.app.github.dev"],
  turbopack: { root: import.meta.dirname },
};

export default config;
