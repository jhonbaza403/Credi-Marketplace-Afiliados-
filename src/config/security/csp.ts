export type CspEnvironment = "development" | "production";

const BASE_DIRECTIVES = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://*.r2.cloudflarestorage.com https://*.cloudflarestream.com https://*.videodelivery.net",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.livekit.cloud wss://*.livekit.cloud https://*.r2.cloudflarestorage.com https://*.cloudflarestream.com https://*.videodelivery.net https://*.videodelivery.net https://generativelanguage.googleapis.com https://api.stripe.com https://*.twilio.com https://business.coinbase.com",
  "media-src 'self' blob: https://*.supabase.co https://*.r2.cloudflarestorage.com https://*.cloudflarestream.com https://*.videodelivery.net",
  "frame-src 'self' https://*.supabase.co https://videodelivery.net https://*.cloudflarestream.com",
  "upgrade-insecure-requests",
] as const;

/** Single source of truth for the browser Content Security Policy. */
export function buildContentSecurityPolicy(environment: CspEnvironment): string {
  const scriptSources = environment === "development"
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

  return [
    ...BASE_DIRECTIVES.slice(0, 4),
    BASE_DIRECTIVES[4],
    scriptSources,
    ...BASE_DIRECTIVES.slice(5),
  ].join("; ");
}
