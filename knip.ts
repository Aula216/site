import type { KnipConfig } from "knip";

const config: KnipConfig = {
  project: ["src/**/*.{ts,tsx,mdx}"],
  ignoreDependencies: ["tailwindcss"],
};

export default config;
