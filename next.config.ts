import type { NextConfig } from "next";

const supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://localhost").hostname;

const isDev = process.env.NODE_ENV !== "production";

// The Vercel toolbar (vercel.live, plus Pusher for its live comments) is needed on preview
// deployments only. VERCEL_ENV is "production", "preview" or "development" on Vercel and is
// unset elsewhere (local builds).
const allowVercelToolbar = ["preview", "development"].includes(process.env.VERCEL_ENV ?? "");
const vercelToolbar = allowVercelToolbar ? " https://vercel.live" : "";
const vercelToolbarConnect = allowVercelToolbar
  ? " https://vercel.live wss://ws-us3.pusher.com"
  : "";

// Cloudflare Turnstile (bot check for the site chatbot, specs/009-site-chatbot): its script and
// its challenge iframe come from challenges.cloudflare.com. Allowed only when a site key is set,
// so the policy stays as tight as before while the chatbot is off.
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? " https://challenges.cloudflare.com"
  : "";
const frameSources = `${vercelToolbar}${turnstile}`.trim();

/**
 * SEC-005: Content Security Policy (enforced; violations still go to report-uri).
 * Static (no nonce) so cached and partially prerendered pages stay static;
 * Next.js inline bootstrap scripts therefore need 'unsafe-inline'.
 * Follow-up: a nonce-based policy for the admin and auth pages only would drop 'unsafe-inline'
 * there, but it makes those pages dynamic and needs testing on a preview deployment first.
 * vercel.live is the Vercel preview toolbar, allowed on preview deployments only.
 * challenges.cloudflare.com is Turnstile, allowed only when the chatbot's site key is set.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${vercelToolbar}${turnstile}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://${supabaseHost}`,
  "font-src 'self' data:",
  `connect-src 'self' https://${supabaseHost} wss://${supabaseHost}${vercelToolbarConnect}`,
  frameSources ? `frame-src ${frameSources}` : "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "report-uri /api/csp-report",
].join("; ");

/** Baseline security headers (OWASP Secure Headers). */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Military ID card photos (max 5 MB) are uploaded through a Server Action.
  // Site photos are uploaded through Server Actions too (several phone photos at once).
  experimental: {
    serverActions: { bodySizeLimit: "55mb" },
    // PERF-002: inline the (small, ~14 KB) CSS so it no longer blocks the first render on mobile.
    inlineCss: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseHost,
        pathname: "/storage/v1/object/public/site-media/**",
      },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
