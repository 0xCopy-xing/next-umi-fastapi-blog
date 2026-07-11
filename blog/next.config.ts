import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '9105',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9105',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'server',
        port: '9105',
        pathname: '/uploads/**',
      },
    ],
  },
};

export default nextConfig;
