import type { NextConfig } from "next";
import { buildContentSecurityPolicy } from "./src/config/security/csp";

const isDevelopment = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), usb=(), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
];

const contentSecurityPolicy = buildContentSecurityPolicy(
  isDevelopment ? "development" : "production",
);

const nextConfig: NextConfig = {
  ...(isDevelopment ? { allowedDevOrigins: ["127.0.0.1", "localhost"] } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/inicio", destination: "/", permanent: true },
      { source: "/muro", destination: "/social", permanent: true },
      { source: "/seller", destination: "/sellers", permanent: false },
      { source: "/seller/b2b", destination: "/b2b", permanent: false },
      { source: "/seller/b2b/:path*", destination: "/b2b/:path*", permanent: false },
      { source: "/jobs", destination: "/services", permanent: false },
      { source: "/jobs/:path*", destination: "/services/:path*", permanent: false },
      { source: "/explorar", destination: "/marketplace", permanent: false },
      { source: "/servicios", destination: "/services", permanent: false },
      { source: "/servicios/:path*", destination: "/services/:path*", permanent: false },
      { source: "/productos", destination: "/products", permanent: false },
      { source: "/ads", destination: "/marketing", permanent: false },
      { source: "/publicidad", destination: "/marketing", permanent: false },
      { source: "/productos/:path*", destination: "/products/:path*", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...securityHeaders,
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
