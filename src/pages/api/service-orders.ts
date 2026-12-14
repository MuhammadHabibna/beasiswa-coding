import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { createSupabaseAdminClient, getContactWhatsApp } from '../../lib/supabase';

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const customerName = String(body.customer_name || '').trim();
  const customerWhatsapp = String(body.customer_whatsapp || '').trim();
  const platform = String(body.platform || 'youtube').toLowerCase();
  const targetUrls = String(body.target_urls || '').trim();
  const commentQty = Math.max(100, Math.min(500000, Number(body.comment_qty) || 1000));
  const notes = String(body.notes || '').trim();

  if (!customerName || !customerWhatsapp || !targetUrls) {
    return new Response(
      JSON.stringify({ error: 'Nama, nomor WhatsApp, dan link target wajib diisi.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!['youtube', 'tiktok', 'instagram'].includes(platform)) {
    return new Response(JSON.stringify({ error: 'Platform tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Transparent pricing:
  // YouTube (Official API): Rp 10/komentar normal, Promo Rp 5/komentar min 10.000 komentar
  // TikTok & Instagram: Rp 10/komentar normal, Promo Rp 5/komentar min 10.000 (konfirmasi akhir di WA)
  const unitPrice = commentQty >= 10000 ? 5 : 10;
  const estimatedTotal = commentQty * unitPrice;

  const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const orderCode = `SCR-${datePart}-${codeSuffix}`;

  const admin = createSupabaseAdminClient();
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

  const waTarget = getContactWhatsApp();
  const formattedTotal = 'Rp ' + estimatedTotal.toLocaleString('id-ID');
  const waText = [
    `Halo Admin beacode, saya ingin pesan Jasa Scraping Komentar:`,
    `Kode Pesanan: ${orderCode}`,
    `Nama: ${customerName}`,
    `Platform: ${platform.toUpperCase()}`,
    `Target Jumlah: ${commentQty.toLocaleString('id-ID')} komentar (Rp ${unitPrice}/komentar)`,
    `Estimasi Total: ${formattedTotal}`,
    `Link Target:`,
    targetUrls,
    notes ? `Catatan: ${notes}` : '',
    ``,
    `Mohon konfirmasi ketersediaan & instruksi pembayaran.`,
  ]
    .filter(Boolean)
    .join('\n');

  const waUrl = `https://wa.me/${waTarget}?text=${encodeURIComponent(waText)}`;

  return new Response(
    JSON.stringify({
      ok: true,
      order_code: orderCode,
      unit_price_idr: unitPrice,
      estimated_total_idr: estimatedTotal,
      wa_url: waUrl,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
