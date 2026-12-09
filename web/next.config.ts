import type { NextConfig } from "next";

// Static export. BASE_PATH is only for a GitHub Pages project site, served under /<repo>.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.BASE_PATH ?? "",
  // next dev otherwise writes an AGENTS.md into this folder
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
