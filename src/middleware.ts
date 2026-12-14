import { defineMiddleware } from 'astro:middleware';
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
  getAdminEmail,
  getClientIp,
  sha256,
  generateRandomToken,
} from './lib/supabase';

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

  locals.supabase = null;
  locals.user = null;
  locals.isAdmin = false;
  locals.entitlements = [];
  locals.clientIp = getClientIp(request);
  locals.deviceHash = '';
  locals.deviceBlocked = false;
  locals.deviceBlockReason = '';

  // Skip auth work for public static assets
  if (
    path.startsWith('/_astro/') ||
    path.startsWith('/images/') ||
    path === '/favicon.ico'
  ) {
    return next();
  }

  const needsAuth =
    path.startsWith('/akses') ||
    path.startsWith('/admin') ||
    path.startsWith('/api/admin') ||
    path.startsWith('/api/access') ||
    path.startsWith('/api/auth');

  // Even on public pages, check lightweight login state if auth cookie exists so Navbar shows Member pill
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
          // Ensure profile exists & read admin flag + max_devices
          const { data: prof } = await admin
            .from('profiles')
            .select('is_admin, max_devices')
            .eq('id', user.id)
            .maybeSingle();

          const isAdmin =
            Boolean(prof?.is_admin) || emailLower === getAdminEmail();
          locals.isAdmin = isAdmin;

          // Fetch active entitlements (by user_id OR lower(email))
          const { data: entRows } = await admin
            .from('entitlements')
            .select('scope, user_id')
            .eq('is_active', true)
            .is('revoked_at', null)
            .or(`user_id.eq.${user.id},email.ilike.${emailLower}`);

          if (entRows && entRows.length > 0) {
            locals.entitlements = Array.from(new Set(entRows.map((e) => e.scope)));
            // Backfill user_id if granted by email before first login
            if (entRows.some((e) => !e.user_id)) {
              await admin
                .from('entitlements')
                .update({ user_id: user.id })
                .ilike('email', emailLower)
                .is('user_id', null);
            }
          }

          // Device + IP guard on member content area (admins are exempt from lockouts)
          if (
            !isAdmin &&
            (path === '/akses' ||
              path.startsWith('/akses/doc') ||
              path.startsWith('/api/access'))
          ) {
            let deviceToken = cookies.get(DEVICE_COOKIE)?.value;
            if (!deviceToken) {
              deviceToken = generateRandomToken(20);
              cookies.set(DEVICE_COOKIE, deviceToken, {
                path: '/',
                httpOnly: true,
                sameSite: 'lax',
                maxAge: 60 * 60 * 24 * 365,
              });
            }
            const deviceHash = sha256(`${user.id}:${deviceToken}`);
            locals.deviceHash = deviceHash;

            const ua = request.headers.get('user-agent') || '';
            const maxDevices = prof?.max_devices ?? 2;

            const { data: existingDevices } = await admin
              .from('user_devices')
              .select('*')
              .eq('user_id', user.id)
              .order('last_seen_at', { ascending: false });

            const allDevices = existingDevices || [];
            const current = allDevices.find((d) => d.device_hash === deviceHash);

            if (current) {
              if (current.is_blocked) {
                locals.deviceBlocked = true;
                locals.deviceBlockReason =
                  'Perangkat ini diblokir oleh admin. Hubungi WhatsApp admin jika Anda pemilik sah akun ini.';
              } else {
                const ipChanged =
                  current.last_ip &&
                  current.last_ip !== locals.clientIp &&
                  locals.clientIp !== 'unknown';
                await admin
                  .from('user_devices')
                  .update({
                    last_seen_at: new Date().toISOString(),
                    last_ip: locals.clientIp,
                    user_agent: ua.slice(0, 300),
                  })
                  .eq('id', current.id);
                if (ipChanged) {
                  await admin.from('access_logs').insert({
                    user_id: user.id,
                    email: emailLower,
                    action: 'ip_change_detected',
                    resource_slug: path,
                    ip_address: locals.clientIp,
                    device_hash: deviceHash,
                    user_agent: ua.slice(0, 300),
                  });
                }
              }
            } else {
              const activeCount = allDevices.filter((d) => !d.is_blocked).length;
              if (activeCount >= maxDevices) {
                locals.deviceBlocked = true;
                locals.deviceBlockReason = `Batas perangkat tercapai (${activeCount}/${maxDevices} perangkat aktif). Satu akun hanya berlaku untuk perangkat pribadi Anda. Hubungi admin via WhatsApp untuk reset perangkat jika Anda ganti laptop/HP.`;
                await admin.from('access_logs').insert({
                  user_id: user.id,
                  email: emailLower,
                  action: 'device_limit_hit',
                  resource_slug: path,
                  ip_address: locals.clientIp,
                  device_hash: deviceHash,
                  user_agent: ua.slice(0, 300),
                });
              } else {
                await admin.from('user_devices').insert({
                  user_id: user.id,
                  device_hash: deviceHash,
                  device_label: summarizeUa(ua),
                  last_ip: locals.clientIp,
                  user_agent: ua.slice(0, 300),
                });
                await admin.from('access_logs').insert({
                  user_id: user.id,
                  email: emailLower,
                  action: 'device_registered',
                  resource_slug: path,
                  ip_address: locals.clientIp,
                  device_hash: deviceHash,
                  user_agent: ua.slice(0, 300),
                });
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
    if (nextUrl && nextUrl.startsWith('/')) {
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

  // Set smart caching headers
  if (path.startsWith('/akses') || path.startsWith('/admin') || path.startsWith('/api/')) {
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  } else if (request.method === 'GET' && response.status === 200) {
    response.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  }

  return response;
});
