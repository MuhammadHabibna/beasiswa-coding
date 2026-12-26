import { defineMiddleware } from 'astro:middleware';
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
  getClientIp,
} from './lib/supabase';
import {
  applySecurityHeaders,
  createSignedDeviceCookie,
  verifySignedDeviceCookie,
  hmacSha256,
  hashIp,
  maskIp,
  verifyCsrfOrigin,
} from './lib/security';

const DEVICE_COOKIE = 'bc_device_id';

function summarizeUa(ua: string): string {
  if (!ua) return 'Browser Tidak Dikenal';
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Macintosh|Mac OS/i.test(ua)
    ? 'macOS'
    : /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad/i.test(ua)
    ? 'iOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'OS Lain';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${browser} di ${os}`;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, cookies, locals, redirect } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const isHttps =
    request.url.startsWith('https://') ||
    request.headers.get('x-forwarded-proto') === 'https';

  locals.supabase = null;
  locals.user = null;
  locals.isAdmin = false;
  locals.isSuspended = false;
  locals.mustChangePassword = false;
  locals.entitlements = [];
  locals.clientIp = getClientIp(request);
  locals.clientIpMasked = maskIp(locals.clientIp);
  locals.clientIpHash = hashIp(locals.clientIp);
  locals.deviceHash = '';
  locals.deviceBlocked = false;
  locals.deviceBlockReason = '';

  // Skip heavy work for static assets
  if (
    path.startsWith('/_astro/') ||
    path.startsWith('/images/') ||
    path === '/favicon.ico'
  ) {
    return next();
  }

  // CSRF Origin Check for all browser-facing mutating API routes (except external Lynk webhook which uses SHA-256 signature)
  if (path.startsWith('/api/') && !path.startsWith('/api/webhooks/')) {
    const csrf = verifyCsrfOrigin(request);
    if (!csrf.ok) {
      const blocked = new Response(JSON.stringify({ error: csrf.reason || 'CSRF check failed' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
      applySecurityHeaders(blocked, request);
      return blocked;
    }
  }

  const needsAuth =
    path.startsWith('/akses') ||
    path.startsWith('/admin') ||
    path.startsWith('/api/admin') ||
    path.startsWith('/api/access') ||
    path.startsWith('/api/auth');

  const rawCookie = request.headers.get('cookie') || '';
  const hasSbCookie = rawCookie.includes('sb-');

  if (needsAuth || hasSbCookie) {
    const supabase = createSupabaseServerClient(request, cookies);
    locals.supabase = supabase;

    if (supabase) {
      const { data } = await supabase.auth.getUser();
      const user = data?.user || null;
      locals.user = user;

      if (user) {
        const emailLower = (user.email || '').toLowerCase();
        const admin = createSupabaseAdminClient();

        if (admin) {
          const isMemberArea =
            path === '/akses' ||
            path.startsWith('/akses/doc') ||
            path.startsWith('/api/access');

          // Fetch profile, entitlements, and (if needed) devices in ONE parallel roundtrip
          const [profRes, entRes, devRes] = await Promise.all([
            admin
              .from('profiles')
              .select('is_admin, max_devices, is_suspended, must_change_password')
              .eq('id', user.id)
              .maybeSingle(),
            admin
              .from('entitlements')
              .select('scope, user_id')
              .eq('is_active', true)
              .is('revoked_at', null)
              .or(`user_id.eq.${user.id},email.ilike.${emailLower}`),
            isMemberArea
              ? admin
                  .from('user_devices')
                  .select('*')
                  .eq('user_id', user.id)
                  .order('last_seen_at', { ascending: false })
              : Promise.resolve({ data: null }),
          ]);

          const prof = profRes.data;
          const entRows = entRes.data;

          // Strict DB-backed admin flag ONLY (no loose email-string bypass!)
          const isAdmin = Boolean(prof?.is_admin);
          const isSuspended = Boolean(prof?.is_suspended);
          locals.isAdmin = isAdmin;
          locals.isSuspended = isSuspended;
          locals.mustChangePassword = Boolean(prof?.must_change_password);

          // Instant Kill-Switch for Suspended Accounts
          if (isSuspended && !path.startsWith('/api/auth/logout')) {
            await supabase.auth.signOut();
            if (path.startsWith('/api/')) {
              const r = new Response(
                JSON.stringify({ error: 'Akun Anda sedang dinonaktifkan oleh admin.' }),
                { status: 403, headers: { 'Content-Type': 'application/json' } }
              );
              applySecurityHeaders(r, request);
              return r;
            }
            return redirect(
              '/akses/login?error=' +
                encodeURIComponent('Akun Anda sedang dinonaktifkan oleh admin. Hubungi DM TikTok @muhammadhabibna.')
            );
          }

          if (entRows && entRows.length > 0) {
            locals.entitlements = Array.from(new Set(entRows.map((e) => e.scope)));
            if (entRows.some((e) => !e.user_id)) {
              await admin
                .from('entitlements')
                .update({ user_id: user.id })
                .ilike('email', emailLower)
                .is('user_id', null);
            }
          }

          // Signed-Cookie Device Limit + Salted IP Hash Guard on Member Area
          if (!isAdmin && isMemberArea) {
            const cookieVal = cookies.get(DEVICE_COOKIE)?.value;
            let rawDeviceToken = verifySignedDeviceCookie(cookieVal);
            if (!rawDeviceToken) {
              const created = createSignedDeviceCookie();
              rawDeviceToken = created.rawToken;
              cookies.set(DEVICE_COOKIE, created.signedCookie, {
                path: '/',
                httpOnly: true,
                secure: isHttps,
                sameSite: 'lax',
                maxAge: 60 * 60 * 24 * 365,
              });
            }
            const deviceHash = hmacSha256(`${user.id}:${rawDeviceToken}`, 'device-hash-v1');
            locals.deviceHash = deviceHash;

            const ua = request.headers.get('user-agent') || '';
            const maxDevices = prof?.max_devices ?? 2;

            const allDevices = devRes.data || [];
            const current = allDevices.find((d) => d.device_hash === deviceHash);

            if (current) {
              if (current.is_blocked) {
                locals.deviceBlocked = true;
                locals.deviceBlockReason =
                  'Perangkat ini diblokir oleh admin. Hubungi admin melalui DM TikTok @muhammadhabibna jika Anda pemilik sah akun ini.';
              } else {
                const ipChanged =
                  current.last_ip_hash &&
                  current.last_ip_hash !== locals.clientIpHash &&
                  locals.clientIp !== 'unknown';
                const lastSeenMs = current.last_seen_at ? Date.parse(current.last_seen_at) : 0;
                const shouldTouchLastSeen = ipChanged || Date.now() - lastSeenMs > 120_000;

                if (shouldTouchLastSeen) {
                  const ops: PromiseLike<unknown>[] = [
                    admin
                      .from('user_devices')
                      .update({
                        last_seen_at: new Date().toISOString(),
                        last_ip: locals.clientIpMasked,
                        last_ip_hash: locals.clientIpHash,
                        user_agent: ua.slice(0, 300),
                      })
                      .eq('id', current.id),
                  ];
                  if (ipChanged) {
                    ops.push(
                      admin.from('access_logs').insert({
                        user_id: user.id,
                        email: emailLower,
                        action: 'ip_change_detected',
                        resource_slug: path,
                        ip_address: locals.clientIpMasked,
                        ip_hash: locals.clientIpHash,
                        device_hash: deviceHash,
                        user_agent: ua.slice(0, 300),
                      })
                    );
                  }
                  await Promise.all(ops);
                }
              }
            } else {
              const activeCount = allDevices.filter((d) => !d.is_blocked).length;
              if (activeCount >= maxDevices) {
                locals.deviceBlocked = true;
                locals.deviceBlockReason = `Batas perangkat tercapai (${activeCount}/${maxDevices} perangkat aktif). Satu akun hanya berlaku untuk perangkat pribadi Anda. Hubungi admin via DM TikTok @muhammadhabibna untuk reset perangkat jika Anda ganti laptop/HP.`;
                await admin.from('access_logs').insert({
                  user_id: user.id,
                  email: emailLower,
                  action: 'device_limit_hit',
                  resource_slug: path,
                  ip_address: locals.clientIpMasked,
                  ip_hash: locals.clientIpHash,
                  device_hash: deviceHash,
                  user_agent: ua.slice(0, 300),
                });
              } else {
                await Promise.all([
                  admin.from('user_devices').insert({
                    user_id: user.id,
                    device_hash: deviceHash,
                    device_label: summarizeUa(ua),
                    last_ip: locals.clientIpMasked,
                    last_ip_hash: locals.clientIpHash,
                    user_agent: ua.slice(0, 300),
                  }),
                  admin.from('access_logs').insert({
                    user_id: user.id,
                    email: emailLower,
                    action: 'device_registered',
                    resource_slug: path,
                    ip_address: locals.clientIpMasked,
                    ip_hash: locals.clientIpHash,
                    device_hash: deviceHash,
                    user_agent: ua.slice(0, 300),
                  }),
                ]);
              }
            }
          }
        }
      }
    }
  }

  // Route Guards
  const isLoginRoute = path === '/akses/login' || path === '/akses/callback';
  if (path.startsWith('/akses') && !isLoginRoute && !locals.user) {
    return redirect(`/akses/login?next=${encodeURIComponent(path + url.search)}`);
  }

  if (path === '/akses/login' && locals.user) {
    const nextUrl = url.searchParams.get('next');
    if (nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
      return redirect(nextUrl);
    }
    return redirect(locals.isAdmin ? '/admin' : '/akses');
  }

  if (path.startsWith('/admin')) {
    if (!locals.user) {
      return redirect(`/akses/login?next=${encodeURIComponent(path)}`);
    }
    if (!locals.isAdmin) {
      return redirect('/akses');
    }
  }

  const response = await next();

  // Apply OWASP Security Headers on every response
  applySecurityHeaders(response, request);

  if (path.startsWith('/akses') || path.startsWith('/admin') || path.startsWith('/api/') || hasSbCookie) {
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  } else if (request.method === 'GET' && response.status === 200) {
    response.headers.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    response.headers.set('Vercel-CDN-Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  }

  return response;
});
