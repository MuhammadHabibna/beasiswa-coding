import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';

export function getEnv(key: string, fallback = ''): string {
  const fromProc = typeof process !== 'undefined' ? process.env[key] : undefined;
  if (fromProc !== undefined && fromProc !== '') return fromProc;
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[key];
  if (fromMeta !== undefined && fromMeta !== '') return fromMeta;
  return fallback;
}

export function getSupabaseUrl(): string {
  return getEnv('PUBLIC_SUPABASE_URL');
}

export function getSupabasePublishableKey(): string {
  return getEnv('PUBLIC_SUPABASE_ANON_KEY');
}

export function getSupabaseSecretKey(): string {
  return getEnv('SUPABASE_SERVICE_ROLE_KEY');
}

export function getAdminEmail(): string {
  return getEnv('ADMIN_EMAIL', 'zenmatho62@gmail.com').toLowerCase();
}

export function getContactWhatsApp(): string {
  return getEnv('CONTACT_WHATSAPP', '6285730470740');
}

export function getContactTikTokUrl(): string {
  return 'https://www.tiktok.com/@muhammadhabibna';
}

export function getSiteUrl(request?: Request): string {
  if (request) {
    try {
      const u = new URL(request.url);
      if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
        return `${u.protocol}//${u.host}`;
      }
    } catch {
      // fall through
    }
  }
  return getEnv('PUBLIC_SITE_URL', 'https://beacode.vercel.app').replace(/\/+$/, '');
}

export function createSupabaseServerClient(
  request: Request,
  cookies: AstroCookies
): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) return null;

  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https';

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('cookie') ?? '');
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, {
            ...options,
            path: options?.path || '/',
            httpOnly: options?.httpOnly ?? true,
            secure: options?.secure ?? isHttps,
            sameSite: (options?.sameSite as 'lax' | 'strict' | 'none' | undefined) ?? 'lax',
          });
        });
      },
    },
  });
}

let cachedAdminClient: SupabaseClient | null = null;
let cachedAdminKey = '';

export function createSupabaseAdminClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();
  if (!url || !secretKey) return null;

  const cacheKey = `${url}|${secretKey.slice(0, 12)}`;
  if (cachedAdminClient && cachedAdminKey === cacheKey) {
    return cachedAdminClient;
  }

  cachedAdminClient = createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  cachedAdminKey = cacheKey;
  return cachedAdminClient;
}

export function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    'unknown'
  );
}

export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function generateRandomToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString('hex');
}
