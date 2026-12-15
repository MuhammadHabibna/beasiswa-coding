import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { createSupabaseAdminClient, getEnv } from '../../../lib/supabase';
import { timingSafeEqualHex, generateStrongPassword } from '../../../lib/security';

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function inferScope(
  productName: string,
  packs: Array<{ slug: string; pack_type: string; lynk_match_key: string | null }>
): string | null {
  const lower = productName.toLowerCase();
  // Unified Lifetime All-Access model: any Studio Animasi AI / SKILL.md purchase unlocks 'all'
  if (
    lower.includes('lifetime') ||
    lower.includes('all access') ||
    lower.includes('all-access') ||
    lower.includes('studio ai') ||
    lower.includes('studio animasi') ||
    lower.includes('skill.md') ||
    lower.includes('skills') ||
    lower.includes('guide animasi')
  ) {
    return 'all';
  }
  for (const p of packs) {
    const key = (p.lynk_match_key || p.slug.replace(/-/g, ' ')).toLowerCase().trim();
    if (key && lower.includes(key)) {
      return 'all';
    }
  }
  return null;
}

// Health check for Lynk.id URL verification pings (never mutates DB or grants access)
export const GET: APIRoute = async () => {
  return jsonRes({
    ok: true,
    endpoint: 'beacode-lynk-webhook',
    configured: Boolean(getEnv('LYNK_MERCHANT_KEY').trim()),
  });
};

export const POST: APIRoute = async ({ request }) => {
  const rawBody = await request.text();
  let payload: any = {};
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return jsonRes({ error: 'Invalid JSON payload' }, 400);
  }

  const eventName = String(payload?.event || '').toLowerCase();
  const dataRoot = payload?.data ?? payload;
  const msgData = dataRoot?.message_data ?? dataRoot;

  // Handle Lynk.id "Test Webhook" / ping button cleanly (NEVER grants access or writes orders)
  const isPingTest =
    eventName === 'test' ||
    eventName === 'webhook.test' ||
    eventName === 'ping' ||
    String(dataRoot?.message_action || '').toUpperCase() === 'TEST' ||
    (Object.keys(payload).length === 0) ||
    (payload?.test === true && !msgData?.customer?.email && !msgData?.items);

  if (isPingTest) {
    return jsonRes({
      ok: true,
      mode: 'test_ping_acknowledged',
      configured: Boolean(getEnv('LYNK_MERCHANT_KEY').trim()),
    });
  }

  // FAIL-CLOSED for all real payment events: LYNK_MERCHANT_KEY is mandatory!
  const merchantKey = getEnv('LYNK_MERCHANT_KEY').trim();
  if (!merchantKey) {
    return jsonRes(
      { error: 'Webhook disabled: LYNK_MERCHANT_KEY belum dikonfigurasi di Vercel Environment Variables.' },
      503
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return jsonRes({ error: 'Supabase admin not configured' }, 500);
  }

  const grandTotal =
    msgData?.totals?.grandTotal ??
    dataRoot?.totals?.grandTotal ??
    dataRoot?.grandTotal ??
    dataRoot?.amount ??
    '';
  const refId = String(
    msgData?.refId ??
      msgData?.ref_id ??
      dataRoot?.refId ??
      dataRoot?.ref_id ??
      dataRoot?.reference ??
      dataRoot?.message_id ??
      ''
  );
  const messageId = String(dataRoot?.message_id ?? msgData?.message_id ?? '');

  if (!refId || grandTotal === '') {
    return jsonRes({ error: 'Missing required payment fields (refId / grandTotal)' }, 400);
  }

  // Constant-time cryptographic signature check supporting both Lynk.id formats:
  // 1) SHA-256(grandTotal + refId + message_id + merchantKey)
  // 2) HMAC-SHA256(rawBody, merchantKey)
  const incomingSig =
    request.headers.get('x-lynk-signature') ||
    request.headers.get('x-signature') ||
    '';

  const expectedConcatSha256 = crypto
    .createHash('sha256')
    .update(`${grandTotal}${refId}${messageId}${merchantKey}`)
    .digest('hex');

  const expectedRawHmac = crypto
    .createHmac('sha256', merchantKey)
    .update(rawBody)
    .digest('hex');

  const sigValid =
    timingSafeEqualHex(incomingSig, expectedConcatSha256) ||
    timingSafeEqualHex(incomingSig, expectedRawHmac);

  if (!sigValid) {
    return jsonRes({ error: 'Invalid webhook signature' }, 401);
  }

  const customerEmail = String(
    msgData?.customer?.email || dataRoot?.customer?.email || dataRoot?.customer_email || dataRoot?.email || ''
  )
    .trim()
    .toLowerCase();
  const customerName = String(
    msgData?.customer?.name || dataRoot?.customer?.name || dataRoot?.customer_name || dataRoot?.name || ''
  ).trim();
  const customerPhone = String(
    msgData?.customer?.phone || dataRoot?.customer?.phone || dataRoot?.customer_phone || dataRoot?.whatsapp || ''
  ).trim();

  const items = Array.isArray(msgData?.items)
    ? msgData.items
    : Array.isArray(dataRoot?.items)
    ? dataRoot.items
    : [];
  const productNames: string[] = items
    .map((i: any) => String(i?.title || i?.name || ''))
    .filter(Boolean);
  const primaryProductName =
    productNames.join(', ') ||
    String(
      msgData?.product?.name ||
        dataRoot?.product?.name ||
        msgData?.product_name ||
        dataRoot?.product_name ||
        'Produk Lynk.id'
    );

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
    return jsonRes({ error: orderErr.message }, 500);
  }

  let provisionedUserId: string | null = null;
  if (customerEmail && customerEmail.includes('@') && matchedScopes.size > 0) {
    const { data: created } = await admin.auth.admin.createUser({
      email: customerEmail,
      password: generateStrongPassword(16),
      email_confirm: true,
      user_metadata: {
        full_name: customerName || customerEmail.split('@')[0],
        whatsapp: customerPhone,
      },
    });
    if (created?.user?.id) {
      provisionedUserId = created.user.id;
      await admin
        .from('profiles')
        .update({
          must_change_password: true,
          whatsapp: customerPhone || null,
          max_devices: 2,
          updated_at: new Date().toISOString(),
        })
        .eq('id', provisionedUserId);
    } else {
      const { data: existingProf } = await admin
        .from('profiles')
        .select('id, whatsapp')
        .ilike('email', customerEmail)
        .maybeSingle();
      if (existingProf?.id) {
        provisionedUserId = existingProf.id;
        if (!existingProf.whatsapp && customerPhone) {
          await admin
            .from('profiles')
            .update({ whatsapp: customerPhone, updated_at: new Date().toISOString() })
            .eq('id', provisionedUserId);
        }
      }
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

  return jsonRes({
    ok: true,
    ref_id: refId,
    granted_scopes: Array.from(matchedScopes),
  });
};
