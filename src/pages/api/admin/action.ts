import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import {
  createSupabaseAdminClient,
  getSiteUrl,
} from '../../../lib/supabase';

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user || !locals.isAdmin) {
    return jsonRes({ error: 'Khusus admin.' }, 403);
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return jsonRes({ error: 'Supabase admin client tidak aktif.' }, 500);
  }

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '');

  // 1. Grant Access (Auto-create buyer auth account + password/magic link + entitlement)
  if (action === 'grant_access') {
    const email = String(body.email || '').trim().toLowerCase();
    const displayName = String(body.display_name || '').trim();
    const whatsapp = String(body.whatsapp || '').trim();
    const scope = String(body.scope || 'all').trim();
    const customPassword = String(body.password || '').trim();
    const amountIdr = Number(body.amount_idr) || 0;

    if (!email || !email.includes('@')) {
      return jsonRes({ error: 'Email pembeli tidak valid.' }, 400);
    }

    const generatedPassword =
      customPassword.length >= 8
        ? customPassword
        : `Bea-${crypto.randomBytes(4).toString('hex')}`;

    let userId: string | null = null;
    let passwordAssigned = false;

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: generatedPassword,
      email_confirm: true,
      user_metadata: {
        full_name: displayName || email.split('@')[0],
        whatsapp,
      },
    });

    if (created?.user?.id) {
      userId = created.user.id;
      passwordAssigned = true;
    } else {
      // User likely exists -> find via profiles or listUsers
      const { data: prof } = await admin
        .from('profiles')
        .select('id')
        .ilike('email', email)
        .maybeSingle();

      if (prof?.id) {
        userId = prof.id;
      } else {
        const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
        const found = listData?.users?.find((u) => (u.email || '').toLowerCase() === email);
        if (found?.id) userId = found.id;
      }

      if (userId && customPassword.length >= 8) {
        await admin.auth.admin.updateUserById(userId, { password: customPassword });
        passwordAssigned = true;
      }
      if (!userId && createErr) {
        return jsonRes({ error: 'Gagal membuat akun user: ' + createErr.message }, 400);
      }
    }

    // Generate 1-click magic link too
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

    // Record manual order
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

    // Upsert entitlement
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

    const siteUrl = getSiteUrl(request);
    const scopeLabel = scope === 'all' ? 'Lifetime All-Access (Semua 6 Style Akun)' : scope;
    const messageLines = [
      `Halo ${displayName || 'Kak'}, akses Studio AI beacode Anda sudah AKTIF!`,
      `Paket: ${scopeLabel}`,
      `Link Login: ${siteUrl}/akses/login`,
      `Email: ${email}`,
      passwordAssigned ? `Password Sementara: ${generatedPassword}` : `Login menggunakan password akun Anda atau Magic Link di bawah:`,
      magicLink ? `Link Masuk Cepat (1x Klik): ${magicLink}` : '',
      ``,
      `Catatan: 1 akun hanya untuk pemakaian pribadi (maks. 2 perangkat aktif). Terima kasih!`,
    ]
      .filter(Boolean)
      .join('\n');

    const cleanWa = whatsapp.replace(/\D/g, '').replace(/^0/, '62');
    const waUrl = cleanWa
      ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(messageLines)}`
      : '';

    return jsonRes({
      ok: true,
      email,
      scope,
      password: passwordAssigned ? generatedPassword : '(menggunakan password lama user)',
      magic_link: magicLink,
      share_text: messageLines,
      wa_url: waUrl,
    });
  }

  // 2. Toggle / Revoke Entitlement
  if (action === 'toggle_entitlement') {
    const id = String(body.id || '');
    const active = Boolean(body.is_active);
    const { error } = await admin
      .from('entitlements')
      .update({
        is_active: active,
        revoked_at: active ? null : new Date().toISOString(),
      })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);
    return jsonRes({ ok: true });
  }

  // 3. Reset User Devices (unlocks device limit)
  if (action === 'reset_devices') {
    const userId = String(body.user_id || '');
    const { error } = await admin.from('user_devices').delete().eq('user_id', userId);
    if (error) return jsonRes({ error: error.message }, 400);
    return jsonRes({ ok: true });
  }

  // 4. Update Studio Pack (price, Lynk.id URL, YouTube Shorts URL, match key, active)
  if (action === 'update_pack') {
    const slug = String(body.slug || '');
    const { error } = await admin
      .from('studio_packs')
      .update({
        price_idr: Number(body.price_idr) || 0,
        original_price_idr: body.original_price_idr ? Number(body.original_price_idr) : null,
        lynk_url: String(body.lynk_url || 'https://lynk.id/habib.creations').trim(),
        youtube_shorts_url: body.youtube_shorts_url ? String(body.youtube_shorts_url).trim() : null,
        lynk_match_key: body.lynk_match_key ? String(body.lynk_match_key).trim() : null,
        tagline: String(body.tagline || '').trim(),
        is_active: body.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('slug', slug);
    if (error) return jsonRes({ error: error.message }, 400);
    return jsonRes({ ok: true });
  }

  // 5. Update Skill Document + Optional Changelog Entry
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

    if (postChangelog && changelogNote) {
      await admin.from('skill_changelogs').insert({
        version,
        pack_slug: packSlug,
        title: `Update ${title} (${version})`,
        notes: changelogNote,
      });
    }
    return jsonRes({ ok: true });
  }

  // 6. Update Scholarship Program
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
    return jsonRes({ ok: true });
  }

  // 7. Update Legacy Lynk.id Product
  if (action === 'update_legacy_product') {
    const id = String(body.id || '');
    const { error } = await admin
      .from('legacy_products')
      .update({
        price_idr: Number(body.price_idr) || 0,
        lynk_url: String(body.lynk_url || '').trim(),
        badge: body.badge ? String(body.badge).trim() : null,
        is_active: body.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);
    return jsonRes({ ok: true });
  }

  // 8. Update Service Order Status
  if (action === 'update_service_order') {
    const id = String(body.id || '');
    const status = String(body.status || 'confirmed');
    const { error } = await admin
      .from('service_orders')
      .update({ status })
      .eq('id', id);
    if (error) return jsonRes({ error: error.message }, 400);
    return jsonRes({ ok: true });
  }

  return jsonRes({ error: 'Action tidak dikenal.' }, 400);
};
