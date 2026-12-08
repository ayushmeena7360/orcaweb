import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy. Everything (fonts, images, scripts) is served from this origin.
 * 'unsafe-inline' for scripts is needed by the App Router's inline bootstrap + the reveal
 * boot script; 'unsafe-eval' only in development (React Refresh). blob: covers three.js.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "media-src 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // no upgrade-insecure-requests: HSTS already forces HTTPS on the real domain, and the
  // directive would break `next start` over plain http://localhost
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The live WordPress site uses trailing slashes on every URL; keep them identical for SEO.
  trailingSlash: true,
  poweredByHeader: false,
  // admin logo uploads are capped at 1.5 MB in code; leave headroom for the form fields
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  images: { formats: ["image/avif", "image/webp"] },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // WordPress archive URLs → new blog index
      { source: "/category/blog/", destination: "/blog/", permanent: true },
      { source: "/category/blog/page/:n/", destination: "/blog/", permanent: true },
      { source: "/author/:name/", destination: "/about/", permanent: true },
      // WordPress feeds have no equivalent; send to blog rather than 404
      { source: "/feed/", destination: "/blog/", permanent: true },
      { source: "/comments/feed/", destination: "/blog/", permanent: true },
      // common aliases
      { source: "/about-us/", destination: "/about/", permanent: true },
      { source: "/contact/", destination: "/contact-us/", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // uploaded client logos: opened directly they can never run script (listed after the
        // site-wide rule so this CSP wins)
        source: "/api/client-logo/:file",
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox" }],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/:all*(png|jpg|jpeg|webp|avif|svg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
