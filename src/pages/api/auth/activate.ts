import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
} from '../../../lib/supabase';
import { checkRateLimit } from '../../../lib/security';

function jsonRes(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
  });
}

function normalizePhone(raw: string): string {
  let digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) {
    digits = '0' + digits.slice(2);
  } else if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) {
    digits = '0' + digits;
  }
  return digits;
}

function normalizeRef(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^#+/, '')
    .toUpperCase();
}

function safeEqualString(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const GENERIC_MISMATCH_MSG =
  'Email atau data verifikasi (Nomor WhatsApp / ID Transaksi Lynk.id) tidak cocok dengan pesanan aktif. Pastikan email sama persis dengan yang dipakai saat checkout di Lynk.id.';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const supabase = createSupabaseServerClient(request, cookies);
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) {
    return jsonRes({ error: 'Konfigurasi server belum siap.' }, 500);
  }

  let body: Record<string, string> = {};
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    body = await request.json().catch(() => ({}));
  } else {
    const fd = await request.formData();
    body = {
      email: String(fd.get('email') || ''),
      verification: String(fd.get('verification') || ''),
      password: String(fd.get('password') || ''),
      confirm_password: String(fd.get('confirm_password') || ''),
      next: String(fd.get('next') || '/akses'),
    };
  }

  const email = (body.email || '').trim().toLowerCase();
  const verificationRaw = (body.verification || '').trim();
  const password = body.password || '';
  const confirmPassword = body.confirm_password;
  const rawNext = String(body.next || '/akses');
  const nextPath = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/akses';

  if (!email || !email.includes('@') || email.length > 200) {
    return jsonRes({ error: 'Masukkan alamat email pembeli yang valid.' }, 400);
  }
  if (!verificationRaw || verificationRaw.length < 4 || verificationRaw.length > 120) {
    return jsonRes(
      { error: 'Masukkan Nomor WhatsApp saat checkout (contoh: 0857xxxx) atau ID Transaksi Lynk.id.' },
      400
    );
  }
  if (password.length < 8 || password.length > 128) {
    return jsonRes({ error: 'Password baru minimal 8 karakter (maksimal 128 karakter).' }, 400);
  }
  if (typeof confirmPassword === 'string' && confirmPassword.length > 0 && password !== confirmPassword) {
    return jsonRes({ error: 'Konfirmasi password tidak cocok. Silakan periksa kembali.' }, 400);
  }

  // Dual-layer distributed rate limit:
  // 1) Max 5 attempts per 15 minutes per IP + email
  // 2) Max 12 attempts per 15 minutes per IP globally (stops cross-email spraying)
  const [rlPair, rlIp] = await Promise.all([
    checkRateLimit(admin, `activate:${locals.clientIpHash}:${email}`, 5, 900),
    checkRateLimit(admin, `activate-ip:${locals.clientIpHash}`, 12, 900),
  ]);

  if (!rlPair.allowed || !rlIp.allowed) {
    const retryAfter = Math.max(rlPair.retryAfter, rlIp.retryAfter, 60);
    return jsonRes(
      { error: `Terlalu banyak percobaan aktivasi. Silakan coba lagi dalam ${retryAfter} detik.` },
      429,
      { 'Retry-After': String(retryAfter) }
    );
  }

  const ua = (request.headers.get('user-agent') || '').slice(0, 300);

  // Fetch profile, active entitlements, and paid orders in one parallel roundtrip
  const [profRes, entRes, ordRes] = await Promise.all([
    admin
      .from('profiles')
      .select('id, email, whatsapp, is_admin, is_suspended, must_change_password')
      .ilike('email', email)
      .maybeSingle(),
    admin
      .from('entitlements')
      .select('id, scope, user_id')
      .ilike('email', email)
      .eq('is_active', true)
      .is('revoked_at', null),
    admin
      .from('orders')
      .select('ref_id, customer_phone, status')
      .ilike('customer_email', email)
      .eq('status', 'paid')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const prof = profRes.data;
  const activeEnts = entRes.data || [];
  const paidOrders = ordRes.data || [];

  // Hard security block: never allow activating unknown, suspended, unpaid, or admin accounts
  if (!prof || prof.is_admin || prof.is_suspended || activeEnts.length === 0) {
    await admin.from('access_logs').insert({
      email,
      action: 'activate_failed',
      resource_slug: '/api/auth/activate',
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      user_agent: ua,
    });
    return jsonRes({ error: GENERIC_MISMATCH_MSG }, 401);
  }

  // Constant-time proof matching against normalized WhatsApp phone (>= 8 digits) OR Lynk.id Ref ID (>= 4 chars)
  const inputPhone = normalizePhone(verificationRaw);
  const inputRef = normalizeRef(verificationRaw);

  const candidatePhones = new Set<string>();
  if (prof.whatsapp) {
    const p = normalizePhone(prof.whatsapp);
    if (p.length >= 8) candidatePhones.add(p);
  }
  for (const o of paidOrders) {
    if (o.customer_phone) {
      const p = normalizePhone(o.customer_phone);
      if (p.length >= 8) candidatePhones.add(p);
    }
  }

  const candidateRefs = new Set<string>();
  for (const o of paidOrders) {
    if (o.ref_id) {
      const r = normalizeRef(o.ref_id);
      if (r.length >= 4) candidateRefs.add(r);
    }
  }

  let matchedBy: 'phone' | 'ref_id' | null = null;

  if (inputPhone.length >= 8) {
    for (const cand of candidatePhones) {
      if (safeEqualString(inputPhone, cand)) {
        matchedBy = 'phone';
        break;
      }
      // Handle uncommon international prefix formatting cleanly if >= 9 digits suffix matches identically
      if (inputPhone.length >= 9 && cand.length >= 9 && safeEqualString(inputPhone.slice(-9), cand.slice(-9))) {
        matchedBy = 'phone';
        break;
      }
    }
  }

  if (!matchedBy && inputRef.length >= 4) {
    for (const cand of candidateRefs) {
      if (safeEqualString(inputRef, cand)) {
        matchedBy = 'ref_id';
        break;
      }
    }
  }

  // Verify proof BEFORE revealing activation status (eliminates email enumeration)
  if (!matchedBy) {
    await admin.from('access_logs').insert({
      user_id: prof.id,
      email,
      action: 'activate_failed',
      resource_slug: '/api/auth/activate',
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      user_agent: ua,
    });
    return jsonRes({ error: GENERIC_MISMATCH_MSG }, 401);
  }

  // ONE-TIME GATE: once buyer has set their own password, self-activation is permanently locked!
  if (!prof.must_change_password) {
    await admin.from('access_logs').insert({
      user_id: prof.id,
      email,
      action: 'activate_already_done',
      resource_slug: '/api/auth/activate',
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      user_agent: ua,
    });
    return jsonRes(
      {
        error:
          'Akun ini sudah pernah diaktivasi sebelumnya. Silakan masuk menggunakan tab Masuk (Email & Password).',
      },
      409
    );
  }

  // Atomically set buyer's personal password and lock one-time activation flag
  const { error: pwErr } = await admin.auth.admin.updateUserById(prof.id, {
    password,
    email_confirm: true,
  });
  if (pwErr) {
    return jsonRes({ error: 'Gagal menyimpan password baru. Silakan coba lagi.' }, 500);
  }

  await Promise.all([
    admin
      .from('profiles')
      .update({ must_change_password: false, updated_at: new Date().toISOString() })
      .eq('id', prof.id),
    admin
      .from('entitlements')
      .update({ user_id: prof.id })
      .ilike('email', email)
      .is('user_id', null),
    admin.from('access_logs').insert({
      user_id: prof.id,
      email,
      action: `account_activated_${matchedBy}`,
      resource_slug: '/api/auth/activate',
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      user_agent: ua,
    }),
  ]);

  // Sign buyer in immediately so HttpOnly session cookies are set in 1 step
  const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
  if (signInErr) {
    return jsonRes({
      ok: true,
      message: 'Password berhasil dibuat! Silakan masuk memakai email dan password baru Anda.',
    });
  }

  return jsonRes({
    ok: true,
    redirect: nextPath,
    message: 'Aktivasi berhasil! Mengalihkan Anda ke Portal Guide Studio AI...',
  });
};
