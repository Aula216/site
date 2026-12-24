import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  // Images come from R2 through /media, which the Worker's image optimizer cannot reach.
  images: { unoptimized: true },
  pageExtensions: ["mdx", "ts", "tsx"],
  experimental: {
    // While a deploy spreads, a page and its stylesheet can come from two versions of the Worker.
    // See docs/architecture.md.
    inlineCss: true,
    mdxRs: true,
    optimizePackageImports: ["lucide-react"],
  },
  redirects: async () => [
    { source: "/admin/desk", destination: "/hoy", permanent: true },
    { source: "/admin/settings", destination: "/admin/locations", permanent: true },
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
