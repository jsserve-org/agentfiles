import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server bundle for a slim production Docker image.
  output: "standalone",
  // Allow large request bodies for server actions; the upload API uses raw
  // route handlers which are not subject to this limit.
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
