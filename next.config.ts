import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "*.ngrok-free.app", 
    "*.ngrok.io", 
    "*.trycloudflare.com",
    "localhost", 
    "192.168.*.*", 
    "10.*.*.*", 
    "172.*.*.*"
  ],
};

export default nextConfig;

