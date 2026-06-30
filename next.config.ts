import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "pub-311d1a03915940fdbfc41e7b4a6a018e.r2.dev",
      },
    ],
  },
};

export default nextConfig;
