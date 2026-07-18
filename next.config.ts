import type { NextConfig } from "next";

// GitHub Pages: set NEXT_PUBLIC_BASE_PATH=/nama-repo saat build (lihat .github/workflows/deploy.yml)
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export", // static HTML export (WAJIB untuk GitHub Pages)
  trailingSlash: true,
  basePath,
  assetPrefix: basePath ? `${basePath}/` : undefined,
  images: {
    unoptimized: true, // GitHub Pages tidak support image optimization
    remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }], // avatar Google
  },
};

export default nextConfig;
