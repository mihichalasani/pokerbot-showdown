import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next dev` otherwise appends its own block to AGENTS.md, which holds only this project's rules.
  agentRules: false,
};

export default nextConfig;
