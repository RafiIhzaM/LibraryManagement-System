import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5082',
        pathname: '/uploads/**',
      },
      // Production: tambahkan domain backend saat deploy
      ...(process.env.NEXT_PUBLIC_IMAGE_HOSTNAME
        ? [{
            protocol: (process.env.NEXT_PUBLIC_IMAGE_PROTOCOL || 'https') as 'http' | 'https',
            hostname: process.env.NEXT_PUBLIC_IMAGE_HOSTNAME,
            pathname: '/uploads/**',
          }]
        : []),
    ],
  },
};

export default nextConfig;
