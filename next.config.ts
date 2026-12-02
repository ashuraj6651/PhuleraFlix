import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  // `next build` uses .next by default. Set NEXT_BUILD_DIST_DIR to build into
  // an isolated directory (e.g. while a dev server is using .next).
  distDir: process.env.NEXT_BUILD_DIST_DIR || ".next",
  typescript: {
    // Type safety is enforced via `tsc --noEmit` (see README / CI);
    // keep production builds resilient here.
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
