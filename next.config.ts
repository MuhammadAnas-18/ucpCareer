import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Default is 1mb — resumes (PDFs) uploaded via the Apply server action
    // need more headroom.
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
