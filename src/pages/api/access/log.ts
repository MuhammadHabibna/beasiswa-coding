import type { APIRoute } from 'astro';
import { createSupabaseAdminClient } from '../../../lib/supabase';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user || locals.isSuspended || locals.deviceBlocked) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || 'copy_skill').slice(0, 50);
  const resourceSlug = String(body.slug || '').slice(0, 120);

  const admin = createSupabaseAdminClient();
  if (admin) {
    await admin.from('access_logs').insert({
      user_id: locals.user.id,
      email: (locals.user.email || '').toLowerCase(),
      action,
      resource_slug: resourceSlug,
      ip_address: locals.clientIpMasked,
      ip_hash: locals.clientIpHash,
      device_hash: locals.deviceHash || null,
      user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
