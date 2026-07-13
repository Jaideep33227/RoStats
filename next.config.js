/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Roblox CDN + proxy image hosts. Remote patterns keep next/image happy.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.rbxcdn.com" },
      { protocol: "https", hostname: "**.roblox.com" },
      { protocol: "https", hostname: "tr.rbxcdn.com" },
    ],
  },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};

module.exports = nextConfig;
