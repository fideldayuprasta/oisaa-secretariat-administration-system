import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bundle mandiri untuk deployment di Coolify.
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
