import type { APIRoute } from 'astro';
import { createSupabaseServerClient } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  if (!locals.user) {
    return new Response(JSON.stringify({ error: 'Sesi tidak ditemukan. Silakan login ulang.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = await request.json().catch(() => ({}));
  const password = String(body.password || '');

  if (password.length < 8) {
    return new Response(JSON.stringify({ error: 'Password baru minimal 8 karakter.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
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

  return new Response(
    JSON.stringify({ ok: true, message: 'Password berhasil disimpan. Anda dapat login dengan email & password ini.' }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
