import type { APIRoute } from 'astro';
import { createSupabaseAdminClient } from '../../../../lib/supabase';
import { userHasPackAccess } from '../../../../lib/catalog';

export const GET: APIRoute = async ({ params, locals, request }) => {
  if (!locals.user) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (locals.isSuspended) {
    return new Response('Account suspended', { status: 403 });
  }
  if (locals.deviceBlocked) {
    return new Response('Device limit reached', { status: 403 });
  }

  const slug = String(params.slug || '').trim();
  const admin = createSupabaseAdminClient();
  if (!admin || !slug || !/^[a-z0-9-]+$/.test(slug)) {
    return new Response('Not found', { status: 404 });
  }

  const { data: doc, error } = await admin
    .from('skill_documents')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !doc) {
    return new Response('Skill tidak ditemukan', { status: 404 });
  }

  const allowed =
    doc.is_free_preview ||
    userHasPackAccess(locals.entitlements, locals.isAdmin, doc.pack_slug);

  if (!allowed) {
    return new Response('Akses ditolak: paket ini belum terbuka di akun Anda.', { status: 403 });
  }

  await admin.from('access_logs').insert({
    user_id: locals.user.id,
    email: (locals.user.email || '').toLowerCase(),
    action: 'download_skill',
    resource_slug: slug,
    ip_address: locals.clientIpMasked,
    ip_hash: locals.clientIpHash,
    device_hash: locals.deviceHash || null,
    user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
  });

  const watermarkFooter = `\n\n---\n<!-- Lisensi Personal Studio AI BEACODE | Akun: ${locals.user.email} | Versi: ${doc.version} | Dilarang menyebarluaskan ulang tanpa izin -->\n`;
  const fileBody = `${doc.markdown_content}${watermarkFooter}`;
  const downloadFilename =
    slug === 'nalarlab-technical-guardrails'
      ? 'technical-guardrails.md'
      : doc.doc_type === 'setup_guide'
      ? `${slug}.md`
      : `${slug}-SKILL.md`;

  return new Response(fileBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${downloadFilename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
};
