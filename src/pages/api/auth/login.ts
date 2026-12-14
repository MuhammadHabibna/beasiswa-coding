import type { APIRoute } from 'astro';
import { createSupabaseServerClient, getSiteUrl } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerClient(request, cookies);
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'Konfigurasi Supabase belum aktif.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: Record<string, string> = {};
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    body = await request.json();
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
  const nextPath = body.next && body.next.startsWith('/') ? body.next : '/akses';

  if (!email || !email.includes('@')) {
    return new Response(JSON.stringify({ error: 'Masukkan alamat email yang valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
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

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return new Response(
      JSON.stringify({
        error: 'Email atau password salah. Jika baru pertama kali akses, gunakan tab Kirim Magic Link ke Email.',
      }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(JSON.stringify({ ok: true, redirect: nextPath }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
