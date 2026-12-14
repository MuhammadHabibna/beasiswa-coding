import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { createSupabaseAdminClient, getSiteUrl } from '../../../lib/supabase';
import {
  checkRateLimit,
  generateStrongPassword,
  writeAdminAuditLog,
} from '../../../lib/security';
import { extractYouTubeId, parseYouTubeUrls, invalidateCatalogCache } from '../../../lib/catalog';

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const VALID_SCOPES = new Set([
  'all',
  'pack:nalar-lab',
  'pack:nalar-rasa',
  'pack:ruang-tadabbur',
  'pack:nalar-berita',
  'pack:coba-bikin',
  'pack:gang-senja',
]);

async function findAuthUserIdByEmail(admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>, email: string): Promise<string | null> {
  const { data: prof } = await admin
    .from('profiles')
    .select('id')
    .ilike('email', email)
    .maybeSingle();
  if (prof?.id) return prof.id;

  const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  const found = listData?.users?.find((u) => (u.email || '').toLowerCase() === email);
  return found?.id || null;
}

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user || !locals.isAdmin) {
    return jsonRes({ error: 'Khusus admin terverifikasi.' }, 403);
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return jsonRes({ error: 'Supabase admin client tidak aktif.' }, 500);
  }

  // Re-verify is_admin directly against DB on every admin mutation (zero stale state)
  const { data: adminProfile } = await admin
    .from('profiles')
    .select('is_admin, is_suspended')
    .eq('id', locals.user.id)
    .maybeSingle();

  if (!adminProfile?.is_admin || adminProfile?.is_suspended) {
    return jsonRes({ error: 'Hak akses admin tidak valid.' }, 403);
  }

  // Admin rate limit: max 60 mutations per 5 minutes
  const rl = await checkRateLimit(admin, `admin:${locals.user.id}`, 60, 300);
  if (!rl.allowed) {
    return jsonRes({ error: `Batas rate admin tercapai. Tunggu ${rl.retryAfter} detik.` }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '');
  const adminEmail = (locals.user.email || '').toLowerCase();

  // 1. Grant Access + High-Entropy CSPRNG Password + Max Devices + Magic Link
  if (action === 'grant_access') {
    const email = String(body.email || '').trim().toLowerCase();
    const displayName = String(body.display_name || '').trim().slice(0, 120);
    const whatsapp = String(body.whatsapp || '').trim().slice(0, 30);
    const scope = String(body.scope || 'all').trim();
    const customPassword = String(body.password || '').trim();
    const amountIdr = Math.max(0, Math.floor(Number(body.amount_idr) || 0));
    const maxDevices = Math.min(5, Math.max(1, Math.floor(Number(body.max_devices) || 2)));
    const forceResetIfExists = Boolean(body.reset_password_if_exists);

    if (!email || !email.includes('@') || email.length > 200) {
      return jsonRes({ error: 'Email pembeli tidak valid.' }, 400);
    }
    if (!VALID_SCOPES.has(scope)) {
      return jsonRes({ error: 'Scope paket tidak valid.' }, 400);
    }
    if (customPassword && (customPassword.length < 8 || customPassword.length > 128)) {
      return jsonRes({ error: 'Password kustom minimal 8 karakter.' }, 400);
    }

    const assignedPassword = customPassword || generateStrongPassword(14);
    let userId: string | null = null;
    let passwordChanged = false;

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: assignedPassword,
      email_confirm: true,
      user_metadata: {
        full_name: displayName || email.split('@')[0],
        whatsapp,
      },
    });

    if (created?.user?.id) {
      userId = created.user.id;
      passwordChanged = true;
    } else {
      userId = await findAuthUserIdByEmail(admin, email);
      if (!userId && createErr) {
        return jsonRes({ error: 'Gagal membuat akun user: ' + createErr.message }, 400);
      }
      if (userId && (customPassword.length >= 8 || forceResetIfExists)) {
        const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
          password: assignedPassword,
        });
        if (updErr) return jsonRes({ error: updErr.message }, 400);
        passwordChanged = true;
      }
    }

    if (userId) {
      await admin
        .from('profiles')
        .update({
          display_name: displayName || undefined,
          whatsapp: whatsapp || undefined,
          max_devices: maxDevices,
          is_suspended: false,
          must_change_password: passwordChanged ? true : undefined,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
    }

    let magicLink = '';
    const { data: linkData } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: {
        redirectTo: `${getSiteUrl(request)}/akses/callback?next=/akses`,
      },
    });
    if (linkData?.properties?.action_link) {
      magicLink = linkData.properties.action_link;
    }

    const refId = `MAN-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const { data: orderRow } = await admin
      .from('orders')
      .insert({
        source: 'admin_manual',
        ref_id: refId,
        customer_name: displayName || email.split('@')[0],
        customer_email: email,
        customer_phone: whatsapp || null,
        product_name: scope === 'all' ? 'Lifetime All-Access Studio AI' : `Paket ${scope}`,
        granted_scope: scope,
        amount_idr: amountIdr,
        status: 'paid',
      })
      .select('id')
      .single();

    const { data: existingEnt } = await admin
      .from('entitlements')
      .select('id')
      .ilike('email', email)
      .eq('scope', scope)
      .maybeSingle();

    if (existingEnt?.id) {
      await admin
        .from('entitlements')
        .update({
          user_id: userId,
          order_id: orderRow?.id || null,
          is_active: true,
          revoked_at: null,
          granted_by: 'admin_manual',
        })
        .eq('id', existingEnt.id);
    } else {
      await admin.from('entitlements').insert({
        user_id: userId,
        email,
        scope,
        order_id: orderRow?.id || null,
        granted_by: 'admin_manual',
        is_active: true,
      });
    }

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'grant_access',
      target: email,
      details: { scope, max_devices: maxDevices, amount_idr: amountIdr, password_set: passwordChanged },
      ip: locals.clientIp,
    });

    const siteUrl = getSiteUrl(request);
    const scopeLabel = scope === 'all' ? 'Lifetime All-Access (Semua 6 Style Akun)' : scope;
    const messageLines = [
      `Halo ${displayName || 'Kak'}, akses Studio AI BEACODE Anda sudah AKTIF!`,
      `Paket: ${scopeLabel}`,
      `Link Portal: ${siteUrl}/akses/login`,
      `Email: ${email}`,
      passwordChanged
        ? `Password Sementara: ${assignedPassword}`
        : `Password: gunakan password akun Anda sebelumnya (atau klik Magic Link di bawah)`,
      magicLink ? `Link Masuk Cepat (1x Klik): ${magicLink}` : '',
      ``,
      `Keamanan: 1 akun hanya untuk pemakaian pribadi (maks. ${maxDevices} perangkat aktif). Segera ganti password pribadi di dalam menu /akses.`,
    ]
      .filter(Boolean)
      .join('\n');

    const cleanWa = whatsapp.replace(/\D/g, '').replace(/^0/, '62');
    const waUrl = cleanWa
      ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(messageLines)}`
      : '';

    // NOTE: assignedPassword is shown ONCE in this admin response and NEVER persisted in plaintext in DB.
    return jsonRes({
      ok: true,
      email,
      scope,
      max_devices: maxDevices,
      password: passwordChanged ? assignedPassword : '(tetap pakai password lama user)',
      magic_link: magicLink,
      share_text: messageLines,
      wa_url: waUrl,
    });
  }

  // 2. One-Click Reset / Generate Fresh Password for Existing Member
  if (action === 'reset_member_password') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) return jsonRes({ error: 'Email tidak valid.' }, 400);

    const userId = await findAuthUserIdByEmail(admin, email);
    if (!userId) return jsonRes({ error: 'Akun user tidak ditemukan.' }, 404);

    // Prevent accidental reset of admin via this button
    const { data: targetProf } = await admin
      .from('profiles')
      .select('is_admin, whatsapp, display_name')
      .eq('id', userId)
      .maybeSingle();
    if (targetProf?.is_admin) {
      return jsonRes({ error: 'Password admin harus diubah melalui panel /akses akun sendiri.' }, 400);
    }

    const newPassword = generateStrongPassword(14);
    const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
      password: newPassword,
    });
    if (updErr) return jsonRes({ error: updErr.message }, 400);

    await admin
      .from('profiles')
      .update({ must_change_password: true, updated_at: new Date().toISOString() })
      .eq('id', userId);

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'reset_member_password',
      target: email,
      ip: locals.clientIp,
    });

    const siteUrl = getSiteUrl(request);
    const shareText = [
      `Halo ${targetProf?.display_name || 'Kak'}, berikut password baru akun Studio AI BEACODE Anda:`,
      `Link Login: ${siteUrl}/akses/login`,
      `Email: ${email}`,
      `Password Baru: ${newPassword}`,
      `Silakan login lalu segera ganti password pribadi di dalam portal /akses.`,
    ].join('\n');

    const cleanWa = (targetProf?.whatsapp || '').replace(/\D/g, '').replace(/^0/, '62');
    const waUrl = cleanWa ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(shareText)}` : '';

    return jsonRes({ ok: true, email, password: newPassword, share_text: shareText, wa_url: waUrl });
  }

  // 3. Suspend / Unsuspend Member Account (Instant Kill-Switch)
  if (action === 'toggle_suspend') {
    const email = String(body.email || '').trim().toLowerCase();
    const suspend = Boolean(body.suspend);
    const userId = await findAuthUserIdByEmail(admin, email);
    if (!userId) return jsonRes({ error: 'User tidak ditemukan.' }, 404);

    const { data: targetProf } = await admin
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .maybeSingle();
    if (targetProf?.is_admin) {
      return jsonRes({ error: 'Tidak dapat menonaktifkan akun admin.' }, 400);
    }

    const { error } = await admin
      .from('profiles')
      .update({ is_suspended: suspend, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) return jsonRes({ error: error.message }, 400);

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: suspend ? 'suspend_user' : 'unsuspend_user',
      target: email,
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true, is_suspended: suspend });
  }

  // 4. Toggle / Revoke Entitlement
  if (action === 'toggle_entitlement') {
    const id = String(body.id || '');
    const active = Boolean(body.is_active);
    const { data: entRow } = await admin
      .from('entitlements')
      .select('email, scope')
      .eq('id', id)
      .maybeSingle();

    const { error } = await admin
      .from('entitlements')
      .update({
        is_active: active,
        revoked_at: active ? null : new Date().toISOString(),
      })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: active ? 'restore_entitlement' : 'revoke_entitlement',
      target: entRow?.email || id,
      details: { scope: entRow?.scope },
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true });
  }

  // 5. Reset User Devices
  if (action === 'reset_devices') {
    const userId = String(body.user_id || '');
    const { error } = await admin.from('user_devices').delete().eq('user_id', userId);
    if (error) return jsonRes({ error: error.message }, 400);

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'reset_devices',
      target: userId,
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true });
  }

  // 6. Update Studio Pack
  if (action === 'update_pack') {
    const slug = String(body.slug || '');
    const rawYtList: string[] = Array.isArray(body.youtube_shorts_urls)
      ? body.youtube_shorts_urls.map((u: unknown) => String(u || '').trim()).filter(Boolean)
      : parseYouTubeUrls(typeof body.youtube_shorts_url === 'string' ? body.youtube_shorts_url : '');

    if (rawYtList.length > 10) {
      return jsonRes({ error: 'Maksimal 10 URL contoh video YouTube Shorts per paket.' }, 400);
    }

    const seenYtIds = new Set<string>();
    const cleanYtUrls: string[] = [];
    for (const rawUrl of rawYtList) {
      const ytId = extractYouTubeId(rawUrl);
      if (!ytId) {
        return jsonRes(
          { error: `URL YouTube tidak valid: "${rawUrl}". Gunakan tautan youtube.com/shorts/..., youtu.be/..., atau youtube.com/watch?v=...` },
          400
        );
      }
      if (!seenYtIds.has(ytId)) {
        seenYtIds.add(ytId);
        cleanYtUrls.push(rawUrl);
      }
    }

    const serializedYtUrls = cleanYtUrls.length > 0 ? cleanYtUrls.join('\n') : null;

    const { error } = await admin
      .from('studio_packs')
      .update({
        price_idr: Math.max(0, Math.floor(Number(body.price_idr) || 0)),
        original_price_idr: body.original_price_idr ? Math.max(0, Math.floor(Number(body.original_price_idr))) : null,
        lynk_url: String(body.lynk_url || 'https://lynk.id/habib.creations').trim(),
        youtube_shorts_url: serializedYtUrls,
        lynk_match_key: body.lynk_match_key ? String(body.lynk_match_key).trim() : null,
        tagline: String(body.tagline || '').trim(),
        is_active: body.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('slug', slug);
    if (error) return jsonRes({ error: error.message }, 400);
    invalidateCatalogCache();

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'update_pack',
      target: slug,
      details: { price_idr: Number(body.price_idr) || 0, youtube_count: cleanYtUrls.length },
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true, youtube_count: cleanYtUrls.length });
  }

  // 7. Update Skill Document + Optional Changelog
  if (action === 'update_skill') {
    const id = String(body.id || '');
    const version = String(body.version || 'v1.1').trim();
    const title = String(body.title || '').trim();
    const summary = String(body.summary || '').trim();
    const changelogNote = String(body.changelog_note || '').trim();
    const markdownContent = String(body.markdown_content || '');
    const packSlug = String(body.pack_slug || 'all');
    const postChangelog = Boolean(body.post_changelog);

    const { error } = await admin
      .from('skill_documents')
      .update({
        title,
        summary,
        version,
        changelog_note: changelogNote || `Update ${version}`,
        markdown_content: markdownContent,
        is_free_preview: Boolean(body.is_free_preview),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);
    invalidateCatalogCache();

    if (postChangelog && changelogNote) {
      await admin.from('skill_changelogs').insert({
        version,
        pack_slug: packSlug,
        title: `Update ${title} (${version})`,
        notes: changelogNote,
      });
    }

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'update_skill',
      target: title,
      details: { version, pack_slug: packSlug },
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true });
  }

  // 8. Update Scholarship Program
  if (action === 'update_scholarship') {
    const id = String(body.id || '');
    const { error } = await admin
      .from('scholarship_programs')
      .update({
        badge: String(body.badge || 'Pendaftaran Dibuka').trim(),
        deadline_label: String(body.deadline_label || '').trim(),
        mandatory_note: String(body.mandatory_note || '').trim(),
        cta_link: String(body.cta_link || '').trim(),
        is_active: body.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);
    invalidateCatalogCache();

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'update_scholarship',
      target: id,
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true });
  }

  // 9. Update Legacy Product
  if (action === 'update_legacy_product') {
    const id = String(body.id || '');
    const { error } = await admin
      .from('legacy_products')
      .update({
        price_idr: Math.max(0, Math.floor(Number(body.price_idr) || 0)),
        lynk_url: String(body.lynk_url || '').trim(),
        badge: body.badge ? String(body.badge).trim() : null,
        is_active: body.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);
    invalidateCatalogCache();

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'update_legacy_product',
      target: id,
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true });
  }

  // 10. Update Service Order Status
  if (action === 'update_service_order') {
    const id = String(body.id || '');
    const status = String(body.status || 'confirmed');
    if (!['inquiry_wa', 'confirmed', 'processing', 'completed', 'cancelled'].includes(status)) {
      return jsonRes({ error: 'Status tidak valid.' }, 400);
    }
    const { error } = await admin
      .from('service_orders')
      .update({ status })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);

    await writeAdminAuditLog(admin, {
      adminUserId: locals.user.id,
      adminEmail,
      action: 'update_service_order',
      target: id,
      details: { status },
      ip: locals.clientIp,
    });

    return jsonRes({ ok: true });
  }

  return jsonRes({ error: 'Action tidak dikenal.' }, 400);
};
