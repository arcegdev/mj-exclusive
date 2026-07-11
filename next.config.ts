import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['local-origin.dev', '*.local-origin.dev', '192.168.0.202'],
  reactStrictMode: true,
  env: {
    SECRET_KEY: process.env.SECRET_KEY,
    SUPABASE_KEY: process.env.SUPABASE_KEY,
  },
  /* config options here */
};

export default nextConfig;
