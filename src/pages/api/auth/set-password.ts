import type { APIRoute } from 'astro';
import { createSupabaseServerClient, createSupabaseAdminClient } from '../../../lib/supabase';
import { checkRateLimit } from '../../../lib/security';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  if (!locals.user) {
    return new Response(JSON.stringify({ error: 'Sesi tidak ditemukan. Silakan login ulang.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const admin = createSupabaseAdminClient();
  const rl = await checkRateLimit(admin, `setpw:${locals.user.id}`, 6, 600);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ error: `Terlalu sering mengubah password. Coba lagi dalam ${rl.retryAfter} detik.` }),
      { status: 429, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const body = await request.json().catch(() => ({}));
  const password = String(body.password || '');

  if (password.length < 8 || password.length > 128) {
    return new Response(JSON.stringify({ error: 'Password baru harus 8 sampai 128 karakter.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return new Response(
      JSON.stringify({ error: 'Password baru wajib mengandung kombinasi huruf dan angka.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const supabase = createSupabaseServerClient(request, cookies);
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'Konfigurasi Supabase belum aktif.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (admin) {
    await admin
      .from('profiles')
      .update({ must_change_password: false, updated_at: new Date().toISOString() })
      .eq('id', locals.user.id);

    await admin.from('access_logs').insert({
      user_id: locals.user.id,
      email: (locals.user.email || '').toLowerCase(),
      action: 'password_updated',
      resource_slug: '/api/auth/set-password',
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      device_hash: locals.deviceHash || null,
      user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
    });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      message: 'Password pribadi berhasil disimpan dan di-hash aman (bcrypt). Gunakan email & password ini untuk login berikutnya.',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
