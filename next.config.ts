import type { NextConfig } from "next";

const backend = new URL(
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:5000",
);

if (!["http:", "https:"].includes(backend.protocol) || backend.username || backend.password) {
  throw new Error("BACKEND_URL must be an HTTP or HTTPS URL without credentials");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [
      { source: "/auth/:path*", destination: backend.origin + "/auth/:path*" },
      { source: "/api/:path*", destination: backend.origin + "/api/:path*" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/:path(verify-otp|reset-password)",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
};

export default nextConfig;
