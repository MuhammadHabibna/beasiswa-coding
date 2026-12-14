import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { createSupabaseAdminClient, getEnv } from '../../../lib/supabase';

function inferScope(productName: string, packs: Array<{ slug: string; pack_type: string; lynk_match_key: string | null }>): string | null {
  const lower = productName.toLowerCase();
  if (lower.includes('lifetime') || lower.includes('all access') || lower.includes('all-access')) {
    return 'all';
  }
  for (const p of packs) {
    const key = (p.lynk_match_key || p.slug.replace(/-/g, ' ')).toLowerCase().trim();
    if (key && lower.includes(key)) {
      return p.pack_type === 'lifetime' ? 'all' : `pack:${p.slug}`;
    }
  }
  return null;
}

export const POST: APIRoute = async ({ request }) => {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return new Response(JSON.stringify({ error: 'Supabase admin not configured' }), { status: 500 });
  }

  let payload: any;
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), { status: 400 });
  }

  const data = payload?.data ?? payload;
  const grandTotal = data?.totals?.grandTotal ?? data?.grandTotal ?? '';
  const refId = String(data?.refId ?? data?.ref_id ?? data?.message_id ?? `lynk_${Date.now()}`);
  const messageId = String(data?.message_id ?? '');

  // Verify Lynk.id SHA-256 signature if LYNK_MERCHANT_KEY is configured
  const merchantKey = getEnv('LYNK_MERCHANT_KEY');
  if (merchantKey) {
    const incomingSig =
      request.headers.get('x-lynk-signature') ||
      request.headers.get('x-signature') ||
      '';
    const expectedSig = crypto
      .createHash('sha256')
      .update(`${grandTotal}${refId}${messageId}${merchantKey}`)
      .digest('hex');

    if (!incomingSig || incomingSig.toLowerCase() !== expectedSig.toLowerCase()) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 401 });
    }
  }

  const customerEmail = String(
    data?.customer?.email || data?.customer_email || data?.email || ''
  )
    .trim()
    .toLowerCase();
  const customerName = String(
    data?.customer?.name || data?.customer_name || data?.name || ''
  ).trim();
  const customerPhone = String(
    data?.customer?.phone || data?.customer_phone || data?.whatsapp || ''
  ).trim();

  const items = Array.isArray(data?.items) ? data.items : [];
  const productNames: string[] = items
    .map((i: any) => String(i?.name || i?.title || ''))
    .filter(Boolean);
  const primaryProductName = productNames.join(', ') || String(data?.product_name || 'Produk Lynk.id');

  const { data: packs } = await admin
    .from('studio_packs')
    .select('slug, pack_type, lynk_match_key');
  const packList = packs || [];

  const matchedScopes = new Set<string>();
  for (const name of productNames.length ? productNames : [primaryProductName]) {
    const scope = inferScope(name, packList);
    if (scope) matchedScopes.add(scope);
  }

  const grantedScopeSummary = Array.from(matchedScopes).join(',') || null;

  // Idempotent order insert/upsert
  const { data: orderRow, error: orderErr } = await admin
    .from('orders')
    .upsert(
      {
        source: 'lynk',
        ref_id: refId,
        customer_name: customerName || null,
        customer_email: customerEmail || 'unknown@lynk.id',
        customer_phone: customerPhone || null,
        product_name: primaryProductName,
        granted_scope: grantedScopeSummary,
        amount_idr: Number(grandTotal) || 0,
        status: 'paid',
        raw_payload: payload,
      },
      { onConflict: 'ref_id' }
    )
    .select('id')
    .single();

  if (orderErr) {
    return new Response(JSON.stringify({ error: orderErr.message }), { status: 500 });
  }

  // Provision Supabase Auth user & entitlements automatically if email & scope matched
  let provisionedUserId: string | null = null;
  if (customerEmail && customerEmail.includes('@') && matchedScopes.size > 0) {
    // Try creating user (if already exists, look up via profiles)
    const { data: created } = await admin.auth.admin.createUser({
      email: customerEmail,
      email_confirm: true,
      user_metadata: {
        full_name: customerName || customerEmail.split('@')[0],
        whatsapp: customerPhone,
      },
    });
    if (created?.user?.id) {
      provisionedUserId = created.user.id;
    } else {
      const { data: existingProf } = await admin
        .from('profiles')
        .select('id')
        .ilike('email', customerEmail)
        .maybeSingle();
      if (existingProf?.id) provisionedUserId = existingProf.id;
    }

    for (const scope of matchedScopes) {
      const { data: existingEnt } = await admin
        .from('entitlements')
        .select('id')
        .ilike('email', customerEmail)
        .eq('scope', scope)
        .maybeSingle();

      if (existingEnt?.id) {
        await admin
          .from('entitlements')
          .update({
            user_id: provisionedUserId,
            order_id: orderRow?.id || null,
            is_active: true,
            revoked_at: null,
          })
          .eq('id', existingEnt.id);
      } else {
        await admin.from('entitlements').insert({
          user_id: provisionedUserId,
          email: customerEmail,
          scope,
          order_id: orderRow?.id || null,
          granted_by: 'lynk_webhook',
          is_active: true,
        });
      }
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      ref_id: refId,
      granted_scopes: Array.from(matchedScopes),
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
