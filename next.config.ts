import type { NextConfig } from "next";

// Static export: the whole app is client-side and local-first, so it can be
// hosted for free on GitHub Pages / Cloudflare Pages with no server.
const nextConfig: NextConfig = {
  output: "export",
  // Set NEXT_PUBLIC_BASE_PATH (e.g. "/polyglot-lab") when hosting under a sub-path such as GitHub Pages.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
