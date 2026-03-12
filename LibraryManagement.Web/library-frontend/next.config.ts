import type { NextConfig } from "next";

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5082',
        pathname: '/uploads/**', // Mengizinkan semua gambar di dalam folder uploads
      },
      // Jika nanti Anda deploy backend ke server asli, tambahkan domainnya di sini
      // {
      //   protocol: 'https',
      //   hostname: 'api.griyaliterasi.com',
      // },
    ],
  },
};


export default nextConfig;
