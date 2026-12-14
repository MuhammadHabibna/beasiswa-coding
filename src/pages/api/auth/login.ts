import type { APIRoute } from 'astro';
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
  getSiteUrl,
} from '../../../lib/supabase';
import { checkRateLimit } from '../../../lib/security';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const supabase = createSupabaseServerClient(request, cookies);
  const admin = createSupabaseAdminClient();
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'Konfigurasi Supabase belum aktif.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: Record<string, string> = {};
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    body = await request.json().catch(() => ({}));
  } else {
    const fd = await request.formData();
    body = {
      email: String(fd.get('email') || ''),
      password: String(fd.get('password') || ''),
      mode: String(fd.get('mode') || 'password'),
      next: String(fd.get('next') || '/akses'),
    };
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  const mode = body.mode || 'password';
  const rawNext = String(body.next || '/akses');
  const nextPath = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/akses';

  if (!email || !email.includes('@') || email.length > 200) {
    return new Response(JSON.stringify({ error: 'Masukkan alamat email yang valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Distributed brute-force rate limit: max 8 attempts per 10 minutes per IP+email
  const rl = await checkRateLimit(
    admin,
    `login:${locals.clientIpHash}:${email}`,
    8,
    600
  );
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: `Terlalu banyak percobaan login. Coba lagi dalam ${rl.retryAfter} detik.`,
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(rl.retryAfter),
        },
      }
    );
  }

  if (mode === 'magic') {
    const redirectTo = `${getSiteUrl(request)}/akses/callback?next=${encodeURIComponent(nextPath)}`;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectTo,
        shouldCreateUser: true,
      },
    });
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(
      JSON.stringify({
        ok: true,
        message: 'Tautan login (Magic Link) telah dikirim ke email Anda. Periksa kotak masuk atau folder spam.',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!password) {
    return new Response(JSON.stringify({ error: 'Password wajib diisi untuk mode login password.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !signInData?.user) {
    if (admin) {
      await admin.from('access_logs').insert({
        email,
        action: 'login_failed',
        resource_slug: '/api/auth/login',
        ip_address: locals.clientIpMasked,
        ip_hash: locals.clientIpHash,
        user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
      });
    }
    return new Response(
      JSON.stringify({
        error: 'Email atau password salah. Jika baru pertama kali akses, gunakan tab Kirim Magic Link ke Email.',
      }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Check suspension immediately before returning redirect
  if (admin) {
    const { data: prof } = await admin
      .from('profiles')
      .select('is_admin, is_suspended')
      .eq('id', signInData.user.id)
      .maybeSingle();

    if (prof?.is_suspended) {
      await supabase.auth.signOut();
      return new Response(
        JSON.stringify({ error: 'Akun ini sedang dinonaktifkan oleh admin.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await admin.from('access_logs').insert({
      user_id: signInData.user.id,
      email,
      action: 'login_success',
      resource_slug: '/api/auth/login',
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
    });

    const dest = prof?.is_admin && nextPath === '/akses' ? '/admin' : nextPath;
    return new Response(JSON.stringify({ ok: true, redirect: dest }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true, redirect: nextPath }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
