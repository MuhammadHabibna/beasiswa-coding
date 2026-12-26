import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getEnv } from './supabase';

function getSigningSecret(): Buffer {
  const dedicated = getEnv('APP_SIGNING_SECRET');
  if (dedicated && dedicated.length >= 16) {
    return crypto.createHash('sha256').update(dedicated).digest();
  }
  const fallbackSeed = getEnv('SUPABASE_SERVICE_ROLE_KEY') || getEnv('PUBLIC_SUPABASE_ANON_KEY') || 'dev-fallback-only';
  return crypto
    .createHmac('sha256', fallbackSeed)
    .update('beacode-domain-signing-key-v1')
    .digest();
}

export function hmacSha256(value: string, purpose: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${purpose}:${value}`)
    .digest('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const cleanA = (a || '').trim().toLowerCase();
  const cleanB = (b || '').trim().toLowerCase();
  if (!cleanA || !cleanB || cleanA.length !== cleanB.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(cleanA, 'utf8'), Buffer.from(cleanB, 'utf8'));
  } catch {
    return false;
  }
}

export function createSignedDeviceCookie(): { rawToken: string; signedCookie: string } {
  const rawToken = crypto.randomBytes(24).toString('hex');
  const sig = hmacSha256(rawToken, 'device-cookie-v1');
  return { rawToken, signedCookie: `${rawToken}.${sig}` };
}

export function verifySignedDeviceCookie(cookieValue: string | undefined): string | null {
  if (!cookieValue || !cookieValue.includes('.')) return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!/^[a-f0-9]{48}$/.test(rawToken) || !/^[a-f0-9]{64}$/.test(providedSig)) {
    return null;
  }
  const expectedSig = hmacSha256(rawToken, 'device-cookie-v1');
  if (!timingSafeEqualHex(providedSig, expectedSig)) return null;
  return rawToken;
}

export function hashIp(ip: string): string {
  return hmacSha256(ip || 'unknown', 'ip-hash-v1');
}

export function maskIp(ip: string): string {
  if (!ip || ip === 'unknown') return 'unknown';
  if (ip.includes('.')) {
    const segs = ip.split('.');
    if (segs.length === 4) {
      return `${segs[0]}.${segs[1]}.xxx.xxx`;
    }
  }
  if (ip.includes(':')) {
    const segs = ip.split(':');
    return `${segs.slice(0, 2).join(':')}::xxxx`;
  }
  return 'masked';
}

export function generateStrongPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;

  const chars: string[] = [
    upper[crypto.randomInt(upper.length)],
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];

  while (chars.length < length) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function verifyCsrfOrigin(request: Request): { ok: boolean; reason?: string } {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { ok: true };
  }

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(request.url).origin.toLowerCase());
  } catch {
    // ignore
  }

  const configuredSite = getEnv('PUBLIC_SITE_URL', 'https://beacode.vercel.app').trim();
  if (configuredSite) {
    try {
      allowedOrigins.add(new URL(configuredSite).origin.toLowerCase());
    } catch {
      // ignore
    }
  }

  const rawHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const proto =
    (request.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase() ||
    (request.url.startsWith('https://') ? 'https' : 'http');

  if (rawHost && !/[/\\]/.test(rawHost)) {
    const hostOnly = rawHost.split(':')[0];
    if (
      hostOnly === 'beacode.web.id' ||
      hostOnly === 'www.beacode.web.id' ||
      hostOnly === 'beacode.vercel.app' ||
      hostOnly.endsWith('.vercel.app') ||
      hostOnly === 'localhost' ||
      hostOnly === '127.0.0.1'
    ) {
      allowedOrigins.add(`${proto}://${rawHost}`);
    }
  }

  const origin = (request.headers.get('origin') || '').trim().toLowerCase();
  const referer = (request.headers.get('referer') || '').trim().toLowerCase();
  const fetchSite = (request.headers.get('sec-fetch-site') || '').trim().toLowerCase();

  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return { ok: false, reason: 'Cross-site request blocked (Sec-Fetch-Site)' };
  }

  if (origin) {
    if (!allowedOrigins.has(origin)) {
      return { ok: false, reason: 'Origin mismatch blocked (CSRF protection)' };
    }
    return { ok: true };
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin.toLowerCase();
      if (!allowedOrigins.has(refOrigin)) {
        return { ok: false, reason: 'Referer mismatch blocked (CSRF protection)' };
      }
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Malformed Referer header' };
    }
  }

  // Allow non-browser same-host API test tools only when no Origin/Referer/Sec-Fetch-Site is sent,
  // unless an explicit cross-origin header is present. Browser cross-site POSTs always send Origin.
  return { ok: true };
}

export async function checkRateLimit(
  admin: SupabaseClient | null,
  bucketKey: string,
  maxHits: number,
  windowSeconds: number
): Promise<{ allowed: boolean; currentHits: number; retryAfter: number }> {
  if (!admin) return { allowed: true, currentHits: 0, retryAfter: 0 };
  const hashedKey = hmacSha256(bucketKey, 'ratelimit-v1');
  const { data, error } = await admin.rpc('check_rate_limit', {
    p_bucket_key: hashedKey,
    p_max_hits: maxHits,
    p_window_seconds: windowSeconds,
  });
  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return { allowed: true, currentHits: 0, retryAfter: 0 };
  }
  const row = data[0];
  return {
    allowed: Boolean(row.allowed),
    currentHits: Number(row.current_hits) || 0,
    retryAfter: Number(row.retry_after_seconds) || 0,
  };
}

export function applySecurityHeaders(response: Response, request: Request): void {
  const isHttps = request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https';

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  response.headers.set('X-XSS-Protection', '0');

  if (isHttps) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' https://cdn.lynkid.my.id https://i.ytimg.com data: blob:",
    "media-src 'self' https://*.r2.dev https://*.supabase.co blob:",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    "connect-src 'self' https://*.supabase.co",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  response.headers.set('Content-Security-Policy', csp);
}

export async function writeAdminAuditLog(
  admin: SupabaseClient,
  params: {
    adminUserId: string;
    adminEmail: string;
    action: string;
    target?: string;
    details?: Record<string, unknown>;
    ip: string;
  }
): Promise<void> {
  await admin.from('admin_audit_logs').insert({
    admin_user_id: params.adminUserId,
    admin_email: params.adminEmail.toLowerCase(),
    action: params.action,
    target: params.target || null,
    details: params.details || null,
    ip_masked: maskIp(params.ip),
    ip_hash: hashIp(params.ip),
  });
}
