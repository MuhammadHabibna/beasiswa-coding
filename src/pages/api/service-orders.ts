import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { createSupabaseAdminClient, getContactTikTokUrl } from '../../lib/supabase';
import { checkRateLimit } from '../../lib/security';

const ALLOWED_PLATFORMS: Record<string, string> = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  x: 'X (Twitter)',
  facebook: 'Facebook',
  threads: 'Threads',
  linkedin: 'LinkedIn',
  reddit: 'Reddit',
  pinterest: 'Pinterest',
  bluesky: 'Bluesky',
  twitch: 'Twitch',
  telegram: 'Telegram',
  tiktok_shop: 'TikTok Shop',
  other: 'Platform Publik Lainnya',
};

export const POST: APIRoute = async ({ request, locals }) => {
  const admin = createSupabaseAdminClient();
  const rl = await checkRateLimit(admin, `service_order:${locals.clientIpHash}`, 5, 900);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: `Terlalu banyak permintaan pesanan. Coba lagi dalam ${rl.retryAfter} detik atau hubungi via DM TikTok @muhammadhabibna.`,
      }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter) } }
    );
  }

  const body = await request.json().catch(() => ({}));
  const customerName = String(body.customer_name || '').trim().slice(0, 120);
  const customerWhatsapp = String(body.customer_whatsapp || '').trim().slice(0, 60);
  const platform = String(body.platform || 'youtube').trim().toLowerCase();
  const customPlatformName = String(body.custom_platform || '').trim().slice(0, 60);
  const targetUrls = String(body.target_urls || '').trim().slice(0, 2000);
  const commentQty = Math.max(100, Math.min(500000, Math.floor(Number(body.comment_qty) || 1000)));
  const rawNotes = String(body.notes || '').trim().slice(0, 440);
  const notes =
    platform === 'other' && customPlatformName
      ? `[Platform: ${customPlatformName}] ${rawNotes}`.trim().slice(0, 500)
      : rawNotes;

  if (!customerName || !customerWhatsapp || !targetUrls) {
    return new Response(
      JSON.stringify({ error: 'Nama, username TikTok / kontak Anda, dan link target wajib diisi.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_PLATFORMS, platform)) {
    return new Response(JSON.stringify({ error: 'Platform tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const platformDisplay =
    platform === 'other' && customPlatformName
      ? customPlatformName
      : ALLOWED_PLATFORMS[platform];

  const unitPrice = commentQty >= 10000 ? 5 : 10;
  const estimatedTotal = commentQty * unitPrice;

  const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const orderCode = `SCR-${datePart}-${codeSuffix}`;

  if (admin) {
    await admin.from('service_orders').insert({
      order_code: orderCode,
      customer_name: customerName,
      customer_whatsapp: customerWhatsapp,
      platform,
      target_urls: targetUrls,
      comment_qty: commentQty,
      unit_price_idr: unitPrice,
      estimated_total_idr: estimatedTotal,
      notes: notes || null,
      status: 'inquiry_wa',
    });
  }

  const tiktokUrl = getContactTikTokUrl();
  const formattedTotal = 'Rp ' + estimatedTotal.toLocaleString('id-ID');
  const dmText = [
    `Halo Admin @muhammadhabibna, saya ingin pesan Jasa Scraping Data Media Sosial:`,
    `Kode Pesanan: ${orderCode}`,
    `Nama: ${customerName}`,
    `Username TikTok / Kontak: ${customerWhatsapp}`,
    `Platform: ${platformDisplay}`,
    `Target Jumlah: ${commentQty.toLocaleString('id-ID')} data/komentar (Rp ${unitPrice}/item)`,
    `Estimasi Total: ${formattedTotal}`,
    `Link Target:`,
    targetUrls,
    rawNotes ? `Catatan: ${rawNotes}` : '',
    ``,
    `Mohon konfirmasi ketersediaan & instruksi pembayaran.`,
  ]
    .filter(Boolean)
    .join('\n');

  return new Response(
    JSON.stringify({
      ok: true,
      order_code: orderCode,
      unit_price_idr: unitPrice,
      estimated_total_idr: estimatedTotal,
      dm_url: tiktokUrl,
      dm_text: dmText,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
