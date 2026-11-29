/** @type {import("next").NextConfig} */
const extraDevOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig = {
  // Next.js 16 blocks development assets requested from unlisted LAN origins.
  allowedDevOrigins: [...new Set(['192.168.1.36',"172.24.96.1", "172.31.224.1", ...extraDevOrigins])],
  reactStrictMode: true,
  // The frontend workspace is the Next.js project root. Keep the output directory
  // aligned with frontend/vercel.json for the eventual Vercel Root Directory switch.
  distDir: "dist",
  poweredByHeader: false,
  experimental: {
    // Product images are base64-encoded before being sent through this proxy.
    // Keep this aligned with the 12 MB decoded-image aggregate budget and Express.
    proxyClientMaxBodySize: "18mb",
  },
  async rewrites() {
    // In Docker, Next.js proxies API and image requests over the private
    // Compose network. In ordinary local development, use the host backend.
    const backendUrl = process.env.BACKEND_INTERNAL_URL ||
      (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "");

    if (!backendUrl) return [];

    return {
      beforeFiles: [
        { source: "/api/:path*", destination: `${backendUrl}/api/:path*` },
        { source: "/uploads/:path*", destination: `${backendUrl}/uploads/:path*` },
      ],
    };
  },
};

export default nextConfig;
