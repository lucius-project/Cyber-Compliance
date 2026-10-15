import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      // Evidence uploads go through a Server Action; 25 MB file cap
      // (src/lib/evidence-file-types.ts) plus headroom for multipart overhead.
      bodySizeLimit: "26mb",
    },
  },
};

export default nextConfig;
