import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.CF_PAGES ? {} : { output: "standalone" as const }),
  ...(process.env.CF_PAGES ? { typescript: { ignoreBuildErrors: true } } : {}),
  transpilePackages: ["@finsaint/core", "@finsaint/auth"],

  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },

  // Redirect /api/* to backend in development
  async rewrites() {
    return process.env.NODE_ENV === "development"
      ? [
          {
            source: "/api/v1/:path*",
            destination:
              "https://portal-api.on-forge.com/api/v1/:path*",
          },
        ]
      : [];
  },
};

export default nextConfig;
