import type { NextConfig } from "next";

// Static export: the whole app is client-side and local-first, so it can be
// hosted for free on Cloudflare Pages / GitHub Pages with no server.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
