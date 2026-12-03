import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@thirteen/rules", "@thirteen/shared"],
  devIndicators: false,
};

export default config;
