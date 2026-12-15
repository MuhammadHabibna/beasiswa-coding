import { createSupabaseAdminClient } from './supabase';
import { digitalProducts as fallbackDigitalProducts } from '../data/digitalProducts';
import { pijak2027, aicamp2026 } from '../data/programs';

export interface StudioPackRecord {
  slug: string;
  name: string;
  short_title: string;
  badge_text: string;
  accent_hex: string;
  pack_type: 'lifetime' | 'account_pack';
  price_idr: number;
  original_price_idr: number | null;
  tagline: string;
  description: string;
  cover_image: string;
  youtube_shorts_url: string | null;
  highlights: string[];
  lynk_url: string;
  lynk_match_key: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface SkillMetaRecord {
  id: string;
  slug: string;
  pack_slug: string;
  title: string;
  summary: string;
  doc_type: 'setup_guide' | 'global_skill' | 'account_skill' | 'workflow_prompt' | 'style_skill';
  version: string;
  changelog_note: string;
  is_free_preview: boolean;
  sort_order: number;
  updated_at: string;
}

export interface SkillFullRecord extends SkillMetaRecord {
  markdown_content: string;
}

export interface ChangelogRecord {
  id: string;
  version: string;
  pack_slug: string;
  title: string;
  notes: string;
  published_at: string;
}

export interface LegacyProductRecord {
  id: string;
  title: string;
  category_key: string;
  category: string;
  sub_type: string;
  tech_badge: string;
  description: string;
  price_idr: number;
  original_price_idr: number | null;
  discount_percent: number | null;
  badge: string | null;
  image_url: string;
  lynk_url: string;
  features: string[];
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface ScholarshipRecord {
  id: string;
  title: string;
  provider: string;
  badge: string;
  status: string;
  quota: string;
  deadline_label: string;
  deadline_iso: string | null;
  summary: string;
  mandatory_note: string;
  cta_link: string;
  details_route: string;
  banner_image: string;
  is_active: boolean;
  sort_order: number;
}

export function formatRupiah(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(Number(amount))) return 'Rp 0';
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/,
    /youtu\.be\/([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/watch\?(?:[^#]*&)?v=([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/,
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m?.[1]) return m[1];
  }
  return null;
}

export function parseYouTubeUrls(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function extractYouTubeIds(raw: string | null | undefined): string[] {
  const urls = parseYouTubeUrls(raw);
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const u of urls) {
    const id = extractYouTubeId(u);
    if (id && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

export function userHasPackAccess(
  entitlements: string[],
  isAdmin: boolean,
  packSlug: string
): boolean {
  if (isAdmin) return true;
  if (!entitlements || entitlements.length === 0) return false;
  if (entitlements.includes('all')) return true;
  if (
    packSlug === 'core-setup' ||
    packSlug === 'global-cinema' ||
    packSlug === 'lintas-akun' ||
    packSlug === 'gaya-animasi'
  ) {
    return entitlements.length > 0;
  }
  return entitlements.includes(`pack:${packSlug}`);
}

const FALLBACK_STUDIO_PACKS: StudioPackRecord[] = [
  {
    slug: 'lifetime-all-access',
    name: 'Lifetime All-Access BEACODE Studio AI',
    short_title: 'LIFETIME ALL-ACCESS',
    badge_text: 'ALL-IN LIFETIME',
    accent_hex: '#E65B1B',
    pack_type: 'lifetime',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Sekali bayar Rp 39.000, buka seluruh panduan 7 langkah, 6 style akun, 16 SKILL.md siap pasang, dan update selamanya.',
    description: 'Akses penuh seumur hidup untuk membangun video animasi AI end-to-end dengan Claude Code, Antigravity, Codex CLI, dan Gemini CLI.',
    cover_image: '/images/studio/pack_lifetime.jpg',
    youtube_shorts_url: null,
    highlights: [
      'Akses seluruh 6 Style Akun + 16 file SKILL.md siap pasang',
      'Panduan interaktif 7 langkah dari nol hingga render MP4 30fps',
      'Update seumur hidup di portal /akses tanpa bayar ulang',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'lifetime',
    is_featured: true,
    is_active: true,
    sort_order: 0,
  },
];

const CATALOG_CACHE_TTL_MS = 60_000;
const catalogCache = new Map<string, { data: unknown; expiresAt: number }>();

function readCache<T>(key: string): T | null {
  const hit = catalogCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    catalogCache.delete(key);
    return null;
  }
  return hit.data as T;
}

function writeCache<T>(key: string, data: T): T {
  catalogCache.set(key, { data, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS });
  return data;
}

export function invalidateCatalogCache(): void {
  catalogCache.clear();
}

export async function getStudioPacks(includeInactive = false): Promise<StudioPackRecord[]> {
  const cacheKey = `studio_packs:${includeInactive ? 'all' : 'active'}`;
  const cached = readCache<StudioPackRecord[]>(cacheKey);
  if (cached) return cached;

  const admin = createSupabaseAdminClient();
  if (!admin) return FALLBACK_STUDIO_PACKS;
  let q = admin.from('studio_packs').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) q = q.eq('is_active', true);
  const { data, error } = await q;
  if (error || !data || data.length === 0) return FALLBACK_STUDIO_PACKS;
  const mapped = data.map((row) => ({
    ...row,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
  })) as StudioPackRecord[];
  return writeCache(cacheKey, mapped);
}

export async function getStudioPackBySlug(slug: string): Promise<StudioPackRecord | null> {
  const packs = await getStudioPacks(false);
  return packs.find((p) => p.slug === slug) || null;
}

export async function getPublicSkillMetadata(): Promise<SkillMetaRecord[]> {
  const cacheKey = 'public_skill_meta';
  const cached = readCache<SkillMetaRecord[]>(cacheKey);
  if (cached) return cached;

  const admin = createSupabaseAdminClient();
  if (!admin) return [];
  const { data, error } = await admin
    .from('skill_documents')
    .select('id, slug, pack_slug, title, summary, doc_type, version, changelog_note, is_free_preview, sort_order, updated_at')
    .order('sort_order', { ascending: true });
  if (error || !data) return [];
  return writeCache(cacheKey, data as SkillMetaRecord[]);
}

export async function getSkillChangelogs(limit = 10): Promise<ChangelogRecord[]> {
  const cacheKey = `skill_changelogs:${limit}`;
  const cached = readCache<ChangelogRecord[]>(cacheKey);
  if (cached) return cached;

  const admin = createSupabaseAdminClient();
  if (!admin) return [];
  const { data, error } = await admin
    .from('skill_changelogs')
    .select('*')
    .order('published_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return writeCache(cacheKey, data as ChangelogRecord[]);
}

export async function getLegacyProducts(includeInactive = false): Promise<LegacyProductRecord[]> {
  const cacheKey = `legacy_products:${includeInactive ? 'all' : 'active'}`;
  const cached = readCache<LegacyProductRecord[]>(cacheKey);
  if (cached) return cached;

  const admin = createSupabaseAdminClient();
  if (admin) {
    let q = admin.from('legacy_products').select('*').order('sort_order', { ascending: true });
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (!error && data && data.length > 0) {
      const mapped = data.map((r) => ({
        ...r,
        features: Array.isArray(r.features) ? r.features : [],
      })) as LegacyProductRecord[];
      return writeCache(cacheKey, mapped);
    }
  }
  return fallbackDigitalProducts
    .filter((p) => p.status === 'available')
    .map((p, idx) => ({
      id: p.id,
      title: p.title,
      category_key: p.categoryKey,
      category: p.category,
      sub_type: p.subType,
      tech_badge: p.techBadge,
      description: p.description,
      price_idr: p.priceNum,
      original_price_idr: p.originalPrice ? Number(p.originalPrice.replace(/\D/g, '')) : null,
      discount_percent: p.discountPercent || null,
      badge: p.badge || null,
      image_url: p.image,
      lynk_url: p.link,
      features: p.features,
      is_featured: Boolean(p.isFeatured),
      is_active: true,
      sort_order: idx + 1,
    }));
}

export async function getScholarshipPrograms(includeInactive = false): Promise<ScholarshipRecord[]> {
  const cacheKey = `scholarships:${includeInactive ? 'all' : 'active'}`;
  const cached = readCache<ScholarshipRecord[]>(cacheKey);
  if (cached) return cached;

  const admin = createSupabaseAdminClient();
  if (admin) {
    let q = admin.from('scholarship_programs').select('*').order('sort_order', { ascending: true });
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (!error && data && data.length > 0) {
      return writeCache(cacheKey, data as ScholarshipRecord[]);
    }
  }
  return [
    {
      id: 'pijak-2027',
      title: pijak2027.title,
      provider: pijak2027.organizer,
      badge: 'Pendaftaran Dibuka',
      status: 'open',
      quota: pijak2027.quota,
      deadline_label: 'Tutup 31 Desember 2026',
      deadline_iso: pijak2027.deadlineISO,
      summary: pijak2027.description,
      mandatory_note: 'WAJIB MENYELESAIKAN minimal 1 (satu) course di IBM SkillsBuild untuk validasi seleksi pendaftaran.',
      cta_link: pijak2027.ctaLink,
      details_route: '/pijak-2027',
      banner_image: '/images/pijak_banner_2027.jpg',
      is_active: true,
      sort_order: 1,
    },
    {
      id: 'ai-camp-2026',
      title: aicamp2026.title,
      provider: aicamp2026.organizer,
      badge: 'Pendaftaran Dibuka',
      status: 'open',
      quota: aicamp2026.quota,
      deadline_label: 'SMK: 31 Des 2026 • Umum/Mhs: 31 Jan 2027',
      deadline_iso: aicamp2026.deadlineISO,
      summary: aicamp2026.description,
      mandatory_note: 'WAJIB menyelesaikan Misi 1 di Bitt: minimal 1 course Financial Literacy Series dan 1 course Inspirational Series.',
      cta_link: aicamp2026.ctaLink,
      details_route: '/ai-camp-2026',
      banner_image: '/images/coding_camp_header.png',
      is_active: true,
      sort_order: 2,
    },
  ];
}
