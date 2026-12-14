import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SUPABASE_URL = process.env.PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'zenmatho62@gmail.com').toLowerCase();
const SKILLS_SOURCE_DIR = process.env.SKILLS_SOURCE_DIR || 'D:\\Dokumen\\Konten claude\\.agents\\skills';
const VERSION_TAG = process.env.SKILL_VERSION || 'v1.0';

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error('Missing PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Strip Unicode emojis to keep all content strictly clean
const EMOJI_REGEX =
  /[\u{1F300}-\u{1F9FF}\u{1FA00}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;

const REDACT_HANDLES = [
  /@howcomeidyt/gi,
  /@lorongsebelas/gi,
  /@AnimarasaStudio/gi,
  /@KisahLogis/gi,
  /@fiqhrodedhen/gi,
  /@just_animation14/gi,
  /@doctorhaw/gi,
  /@13malamkelam/gi,
  /@segmentzerostories/gi,
  /@muslim\.levelingidn/gi,
  /@TiknoClip/gi,
  /@jiwayangteduh/gi,
  /@kononkatanyaya/gi,
  /@KokoLogi-2d/gi,
  /@SeandainyaKamuPenemu/gi,
  /@SiUbud7/gi,
  /Kisah Teduh/gi,
  /InfoEkspress/gi,
  /Ceritology/gi,
  /EH LAH\?/gi,
];

function stripFrontmatter(md) {
  if (md.startsWith('---')) {
    const end = md.indexOf('\n---', 3);
    if (end !== -1) {
      return md.slice(end + 4).trim();
    }
  }
  return md.trim();
}

const OWN_HANDLES = new Set([
  '@nalar.lab_',
  '@nalar.rasa_',
  '@ruang.tadabbur_',
  '@nalar.berita_',
  '@cobabikin.id',
  '@gangsenja.id',
  '@anthropic-ai',
  '@openai',
  '@google',
]);

function sanitizeSkillMarkdown(raw, meta) {
  let text = stripFrontmatter(raw);
  text = text.replace(/\r\n/g, '\n');

  // Remove emojis
  text = text.replace(EMOJI_REGEX, '');

  // Redact benchmark creator handles / internal study paths
  for (const re of REDACT_HANDLES) {
    text = text.replace(re, 'studi benchmark visual');
  }
  // Redact any remaining external @handles except own studio handles & npm package scopes
  text = text.replace(/(?<![\w.])@[a-zA-Z0-9._-]{3,}/g, (match) => {
    return OWN_HANDLES.has(match.toLowerCase()) ? match : 'referensi benchmark';
  });

  // Replace local machine paths and internal repo references
  text = text.replace(/D:\\Dokumen\\Konten claude/gi, './studio-workspace');
  text = text.replace(/C:\\Users\\[^\s`'")]+/gi, './workspace');
  text = text.replace(/_backend\/research\/[^\s`'")\]]+/gi, 'referensi riset internal studio');
  text = text.replace(/_backend\/plan\/[^\s`'")\]]+/gi, 'dokumen evaluasi studio');

  // Redact any accidental secret pattern
  text = text.replace(/\b(sk_[a-zA-Z0-9_-]{16,}|sb_secret_[a-zA-Z0-9_-]{12,}|ghp_[a-zA-Z0-9]{20,})\b/g, '[REDACTED_KEY]');

  // Clean double spaces introduced by emoji stripping
  text = text.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

  const header = [
    `> **Paket:** ${meta.packLabel} | **Versi:** ${VERSION_TAG} | **Format:** SKILL.md Siap Pasang`,
    `> **Cara pakai cepat:** Simpan file ini sebagai \`.agents/skills/${meta.slug}/SKILL.md\` (Antigravity / Codex) atau \`.claude/skills/${meta.slug}/SKILL.md\` (Claude Code), lalu sebut nama skill ini di prompt Anda.`,
    '',
    '---',
    '',
  ].join('\n');

  return header + text;
}

const STUDIO_PACKS = [
  {
    slug: 'lifetime-all-access',
    name: 'Lifetime All-Access Studio AI',
    short_title: 'LIFETIME ALL-ACCESS',
    badge_text: 'BEST VALUE',
    accent_hex: '#CA2C12',
    pack_type: 'lifetime',
    price_idr: 99000,
    original_price_idr: 299000,
    tagline: 'Sekali bayar, buka seluruh 6 gaya akun, 11 SKILL.md siap pasang, panduan pemula dari nol, dan update selamanya.',
    description:
      'Paket paling lengkap untuk kreator dan pemula yang ingin langsung membangun ekosistem video animasi AI end-to-end. Mencakup seluruh 6 style akun studio, 3 master skill sinematik lintas akun, panduan instalasi Claude Code / Codex CLI / Antigravity di terminal, rekomendasi model hemat biaya, serta akses update skill baru tanpa bayar ulang.',
    cover_image: '/images/studio/pack_lifetime.jpg',
    youtube_shorts_url: null,
    highlights: [
      'Akses penuh seluruh 6 Style Akun (hemat Rp 9.000 dibanding beli satuan 6x + bonus semua update baru)',
      '11 file SKILL.md siap copy & download untuk Claude Code, Codex CLI, dan Antigravity',
      'Panduan pemula end-to-end: instalasi terminal, struktur folder, hingga render MP4 30fps',
      'Rekomendasi model AI, sinkronisasi audio offline 0 kredit (faster-whisper), & QA checklist',
      'Update seumur hidup di portal /akses setiap kali standar skill dan workflow diperbarui',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'lifetime',
    is_featured: true,
    is_active: true,
    sort_order: 0,
  },
  {
    slug: 'nalar-lab',
    name: 'Style Akun: Nalar Lab 3D Cinema',
    short_title: 'NALAR LAB',
    badge_text: '3D CINEMA',
    accent_hex: '#E65B1B',
    pack_type: 'account_pack',
    price_idr: 18000,
    original_price_idr: 45000,
    tagline: 'Animasi 3D Three.js bergaya Comic-Stroke, drama bersambung, dan cerita logika sehari-hari.',
    description:
      'Paket khusus gaya visual Nalar Lab: karakter 3D artikulasi, efek outline Comic-Ink Stroke, cold-open flash-forward hook, kamera film multi-shot, dan pacing cepat 25-40 cut per episode. Sudah termasuk panduan instalasi pemula dan 3 master skill global.',
    cover_image: '/images/studio/pack_nalar_lab.jpg',
    youtube_shorts_url: null,
    highlights: [
      '2 SKILL.md inti: 3D Cinema Drama + Cerita Logis 3D Comic-Stroke',
      'Termasuk 3 Master Skill Global (Multi-Scene SFX, Finishing DOF/Shadow, Micro-Shorts)',
      'Termasuk 4 Panduan Pemula End-to-End (Instalasi CLI sampai render video)',
      'Akses update lifetime khusus style Nalar Lab di portal member',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'nalar lab',
    is_featured: false,
    is_active: true,
    sort_order: 1,
  },
  {
    slug: 'nalar-rasa',
    name: 'Style Akun: Nalar Rasa 2D Emosi',
    short_title: 'NALAR RASA',
    badge_text: '2D SLICE OF LIFE',
    accent_hex: '#2563EB',
    pack_type: 'account_pack',
    price_idr: 18000,
    original_price_idr: 45000,
    tagline: 'Animasi 2D sinematik slice-of-life keluarga, mindset stoik, dan metafora visual emosional.',
    description:
      'Paket produksi animasi 2D berlatar hangat dan penuh detail ruangan (lived-in stage), protagonis bercahaya, tipografi editorial serif, comic speech bubble, serta rotasi 3 format repostable termasuk micro-metaphor tanpa VO.',
    cover_image: '/images/studio/pack_nalar_rasa.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md lengkap produksi 2D Letterbox Cinema & anti-bug visual',
      'Pola 3 format viral: Micro-Metaphor 0-kredit, Slice-of-Life, & POV Meja Malam',
      'Termasuk 4 Panduan Pemula End-to-End & 3 Master Skill Global',
      'Akses update lifetime khusus style Nalar Rasa',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'nalar rasa',
    is_featured: false,
    is_active: true,
    sort_order: 2,
  },
  {
    slug: 'ruang-tadabbur',
    name: 'Style Akun: Ruang Tadabbur Cinema',
    short_title: 'RUANG TADABBUR',
    badge_text: '3D REFLEKSI',
    accent_hex: '#10B981',
    pack_type: 'account_pack',
    price_idr: 18000,
    original_price_idr: 45000,
    tagline: 'Pure visual storyteller 3D sinematik dan 3 mode variasi non-monoton untuk konten hikmah.',
    description:
      'Standar produksi konten refleksi dan kisah hikmah tanpa teks berlebih di layar. Dilengkapi 2 SKILL.md mendalam: arsitektur panggung 3D tenang dan 3 mode visual variasi (POV Meja Taktil, Glassmorphic, serta Chibi 3D cepat).',
    cover_image: '/images/studio/pack_ruang_tadabbur.jpg',
    youtube_shorts_url: null,
    highlights: [
      '2 SKILL.md khusus: Pure Visual Storyteller + 3 Mode Visual Variasi',
      'Workflow pre-produksi VO-Ready elastis hemat kredit audio',
      'Termasuk 4 Panduan Pemula End-to-End & 3 Master Skill Global',
      'Akses update lifetime khusus style Ruang Tadabbur',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'ruang tadabbur',
    is_featured: false,
    is_active: true,
    sort_order: 3,
  },
  {
    slug: 'nalar-berita',
    name: 'Style Akun: Nalar Berita Editorial 3D',
    short_title: 'NALAR BERITA',
    badge_text: '3D EDITORIAL',
    accent_hex: '#7C3AED',
    pack_type: 'account_pack',
    price_idr: 18000,
    original_price_idr: 45000,
    tagline: 'Storytelling berita dan fenomena viral bergaya 3D semi-meme yang ringan, tajam, dan terverifikasi.',
    description:
      'Ubah isu ekonomi, teknologi, dan peristiwa viral menjadi video 3D naratif yang menghibur tanpa gaya presenter kaku. Lengkap dengan standar prop 3D relevan, kamera non-zoom, dan guardrail verifikasi fakta lintas media.',
    cover_image: '/images/studio/pack_nalar_berita.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md editorial 3D semi-meme + aturan anti-template set',
      'Guardrail verifikasi sumber berita silang agar aman & kredibel',
      'Termasuk 4 Panduan Pemula End-to-End & 3 Master Skill Global',
      'Akses update lifetime khusus style Nalar Berita',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'nalar berita',
    is_featured: false,
    is_active: true,
    sort_order: 4,
  },
  {
    slug: 'coba-bikin',
    name: 'Style Akun: Coba Bikin 3D X-Ray',
    short_title: 'COBA BIKIN',
    badge_text: '3D X-RAY',
    accent_hex: '#0891B2',
    pack_type: 'account_pack',
    price_idr: 18000,
    original_price_idr: 45000,
    tagline: 'Konten What-If absurd, tangga rekayasa benda, dan visual X-Ray Cutaway 3D kasat mata.',
    description:
      'Playbook lengkap membuat video edukasi sains ringan dengan formula Hook Ultra-Absurd, 5-6 tangga sebab-akibat tanpa jargon kuliah berat, visual belahan penampang X-Ray 3D, serta panduan desain karakter chibi original.',
    cover_image: '/images/studio/pack_coba_bikin.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md formula Hook What-If + Tangga Rekayasa + 3D X-Ray Cutaway',
      'Standar desain karakter original anti-plagiat & pop-assembly prop',
      'Termasuk 4 Panduan Pemula End-to-End & 3 Master Skill Global',
      'Akses update lifetime khusus style Coba Bikin',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'coba bikin',
    is_featured: false,
    is_active: true,
    sort_order: 5,
  },
  {
    slug: 'gang-senja',
    name: 'Style Akun: Gang Senja 2.5D Mistis',
    short_title: 'GANG SENJA',
    badge_text: '2.5D MISTIS',
    accent_hex: '#DC2626',
    pack_type: 'account_pack',
    price_idr: 18000,
    original_price_idr: 45000,
    tagline: 'Universe horor hangat kampung 2.5D dengan cast tetap, komedi deadpan, dan atmosfer malam.',
    description:
      'Panduan merancang serial horor-mistis bernuansa kampung yang variatif (mistis-haru, horor koplak deadpan, tongkrongan warung) dengan sistem lore antar-episode, efek double-exposure, dual-color subtitle, dan desain SFX bernapas.',
    cover_image: '/images/studio/pack_gang_senja.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md 4 arketipe cerita, sistem cast tetap, & palet malam hangat',
      'Teknik efek ghostly double-exposure & 0% template latar berulang',
      'Termasuk 4 Panduan Pemula End-to-End & 3 Master Skill Global',
      'Akses update lifetime khusus style Gang Senja',
    ],
    lynk_url: 'https://lynk.id/habib.creations',
    lynk_match_key: 'gang senja',
    is_featured: false,
    is_active: true,
    sort_order: 6,
  },
];

const CORE_SETUP_GUIDES = [
  {
    slug: '01-roadmap-end-to-end-video-ai',
    pack_slug: 'core-setup',
    title: '01. Roadmap End-to-End: Dari Nol Sampai Video Animasi AI Siap Upload',
    summary: 'Peta kerja lengkap bagaimana 1 file SKILL.md mengarahkan AI menulis naskah, membangun adegan 3D/2.5D berbasis kode, menyinkronkan audio, hingga render MP4.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Panduan pemula perdana siap pakai',
    is_free_preview: true,
    sort_order: 1,
    markdown_content: `# Roadmap End-to-End: Membuat Video Animasi AI Berbasis Kode & Skills

Panduan ini dirancang untuk pemula total agar paham alur produksi video animasi 3D dan 2.5D seperti ekosistem studio **beacode** tanpa harus membuka Blender atau After Effects secara manual.

## Mengapa Menggunakan SKILL.md + AI Coding Agent?

Saat Anda meminta AI biasa membuat animasi, hasilnya sering kaku, prop melayang, kamera diam, atau alurnya membosankan. Dengan **SKILL.md**, Anda menanamkan standar sutradara (pacing shot 1,2-2,8 detik, sudut kamera film, aturan bayangan, hukum visualisasi objek, dan checklist QA) langsung ke otak agen AI.

## Alur Produksi 6 Langkah (End-to-End)

1. **Siapkan Workspace & Pasang SKILL.md**
   Letakkan file \`SKILL.md\` dari paket yang Anda miliki ke folder \`.agents/skills/<nama-skill>/SKILL.md\` (untuk Antigravity / Codex) atau \`.claude/skills/<nama-skill>/SKILL.md\` (untuk Claude Code).
2. **Rancang Ide & Naskah Berbasis Formula Hook**
   Minta agen membaca skill terkait untuk menyusun konsep, Cold-Open Hook 3-4 detik pertama, dan naskah penuh 165-180 WPM (sekitar 65-90 detik).
3. **Generate Voice-Over & Timestamp Kata (Offline 0 Kredit)**
   Buat audio VO (menggunakan ElevenLabs, Edge-TTS gratis, atau rekaman suara sendiri), lalu jalankan \`faster-whisper\` lokal di Python agar setiap pergantian adegan terkunci presisi pada jeda kata.
4. **Bangun Adegan HTML5 Canvas / Three.js WebGL**
   Agen AI menulis file adegan berbasis HTML/JS lengkap dengan animasi karakter, kamera dinamis, efek DOF/bayangan, dan cue SFX per aksi objek.
5. **Inspeksi Visual (Contact Sheet QA 16-Frame)**
   Sebelum merender video penuh, jalankan skrip tangkapan layar 16 frame untuk mengecek apakah ada karakter terpotong, teks bertumpuk, atau latar terlalu kosong.
6. **Render MP4 30fps & Mixing Audio Otomatis**
   Gunakan headless Chrome/Edge + FFmpeg untuk merender frame-by-frame menjadi video MP4 tajam 1080x1920 (9:16), lalu gabungkan VO + SFX + BGM menjadi dua versi: versi musik lengkap (TikTok/IG) dan versi tanpa musik (aman klaim YouTube).

## Cara Mengupdate Skill Saat Ada Versi Baru

Karena akses Anda bersifat **Lifetime**, setiap kali kami memperbarui standar visual atau menambahkan teknik animasi baru, file di portal \`/akses\` ini otomatis menampilkan versi terbaru beserta riwayat perubahannya. Anda cukup klik tombol **Copy SKILL.md** atau **Download .md** lalu timpa file lama di workspace Anda.`,
  },
  {
    slug: '02-instalasi-terminal-claude-codex-antigravity',
    pack_slug: 'core-setup',
    title: '02. Instalasi Lengkap Pemula: Terminal, Node.js, Python, Claude Code, Codex CLI & Antigravity',
    summary: 'Langkah demi langkah dari laptop kosong: instalasi runtime dasar, CLI AI agent di terminal Windows/Mac, struktur folder skill, dan perintah pertama.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Panduan instalasi multi-agent 2026',
    is_free_preview: false,
    sort_order: 2,
    markdown_content: `# Panduan Instalasi Lengkap untuk Pemula (Windows & macOS)

Ikuti langkah berurutan ini di laptop Anda. Tidak perlu pengalaman coding sebelumnya.

## Bagian A: Instalasi Runtime Dasar

### 1. Install Node.js (v20 LTS atau v24)
- Unduh installer resmi dari \`https://nodejs.org\` (pilih versi **LTS**).
- Jalankan installer, klik Next sampai selesai.
- Buka **PowerShell** (Windows) atau **Terminal** (Mac), cek dengan:
\`\`\`bash
node -v
npm -v
\`\`\`

### 2. Install Python 3.11+ (Untuk Sinkronisasi Audio & FFmpeg)
- Unduh dari \`https://python.org/downloads\`.
- **Penting di Windows:** Centang kotak **"Add python.exe to PATH"** saat instalasi.
- Buat virtual environment di folder proyek Anda:
\`\`\`bash
mkdir studio-animasi
cd studio-animasi
python -m venv .venv
# Aktifkan di Windows PowerShell:
.\\.venv\\Scripts\\Activate.ps1
# Atau di macOS/Linux:
source .venv/bin/activate

pip install faster-whisper imageio-ffmpeg pillow requests
\`\`\`

---

## Bagian B: Pilih & Install AI Coding Agent di Terminal

Anda bebas memilih salah satu (atau menggabungkan ketiganya sesuai kuota):

### Opsi 1: Antigravity IDE (Paling Ramah Pemula)
1. Unduh dan install aplikasi **Google Antigravity** (IDE / CLI \`agy\`).
2. Buka folder \`studio-animasi\` sebagai workspace.
3. Simpan semua file \`SKILL.md\` ke dalam folder:
   \`studio-animasi/.agents/skills/<nama-skill>/SKILL.md\`
4. Antigravity otomatis membaca seluruh skill tersebut setiap kali Anda memberi perintah di chat.

### Opsi 2: Claude Code (Terminal CLI)
\`\`\`bash
npm install -g @anthropic-ai/claude-code
cd studio-animasi
claude
\`\`\`
- Login menggunakan akun Anthropic Pro/Max atau API key saat diminta pertama kali.
- Simpan file skill Anda di:
  \`studio-animasi/.claude/skills/<nama-skill>/SKILL.md\`
- Buat file \`CLAUDE.md\` di root proyek yang merujuk ke folder skill agar Claude Code selalu taat aturan produksi.

### Opsi 3: OpenAI Codex CLI (Terminal CLI)
\`\`\`bash
npm install -g @openai/codex
cd studio-animasi
codex
\`\`\`
- Login dengan akun ChatGPT Plus/Pro atau OpenAI API key.
- Simpan file skill di \`.agents/skills/<nama-skill>/SKILL.md\` dan buat \`AGENTS.md\` di root folder proyek sebagai peta aturan global.

### Opsi 4: Gemini CLI (Terminal Gratis Kuota Harian)
\`\`\`bash
npm install -g @google/gemini-cli
cd studio-animasi
gemini
\`\`\`
- Login dengan akun Google Anda. Sangat cocok untuk brainstorming naskah, riset fakta, dan membuat kerangka awal secara hemat.

---

## Bagian C: Struktur Folder Proyek yang Rapi

\`\`\`text
studio-animasi/
├── AGENTS.md                  # Aturan utama workspace
├── .agents/
│   └── skills/
│       ├── nalar-multiscene-sfx-hook-cinema/SKILL.md
│       ├── cinema-finishing-dof-shadow-cta/SKILL.md
│       └── <nama-paket-akun>/SKILL.md
├── scenes/                    # File HTML animasi yang dihasilkan AI
├── audio/                     # VO, hasil faster-whisper JSON, SFX
└── output/                    # Video MP4 final 9:16
\`\`\`

## Contoh Prompt Pertama di Terminal / Antigravity

Setelah skill terpasang, cukup kirim prompt seperti ini:
\`\`\`text
Baca skill di .agents/skills/nalar-multiscene-sfx-hook-cinema/SKILL.md dan
.agents/skills/<nama-skill-paket>/SKILL.md.
Buatkan 1 episode animasi 9:16 berdurasi 65 detik tentang [TOPIK ANDA].
Tahap 1: Tulis naskah ber-hook kuat dan beat sheet scene-by-scene dulu sebelum menulis kode HTML.
\`\`\``,
  },
  {
    slug: '03-rekomendasi-model-ai-dan-hemat-biaya',
    pack_slug: 'core-setup',
    title: '03. Rekomendasi Model AI per Tahap & Strategi Hemat Biaya Produksi',
    summary: 'Model mana yang paling bagus untuk naskah, coding Three.js, perbaikan bug visual, serta trik menekan biaya VO dan rendering hingga nyaris gratis.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Komparasi model terbaru 2026',
    is_free_preview: false,
    sort_order: 3,
    markdown_content: `# Rekomendasi Model AI & Strategi Hemat Biaya Produksi

Memilih model yang tepat di setiap langkah membuat kualitas visual jauh lebih tinggi sekaligus menghemat kuota langganan Anda.

## 1. Pemetaan Model Terbaik per Tahap

| Tahap Produksi | Rekomendasi Utama | Alternatif Hemat | Alasan |
|---|---|---|---|
| **Riset Topik & Penulisan Naskah** | Claude Sonnet / Gemini Pro | Gemini Flash / ChatGPT Plus | Bahasa Indonesia natural, ritme hook tajam, tidak kaku. |
| **Coding Adegan 3D (Three.js) & 2.5D Canvas** | Claude Sonnet / Opus atau Gemini Pro | Codex (GPT-5 / o3-mini) | Konsisten menangani koordinat 3D, geometri prop, dan easing animasi tanpa banyak bug spasial. |
| **Review Visual Contact Sheet (QA)** | Model Multimodal Vision (Gemini Pro / Claude Sonnet) | Gemini Flash | Bisa membaca gambar 16-frame contact sheet untuk mendeteksi clipping, posisi teks, atau ruang kosong. |
| **Refactor & Perbaikan Bug Kecil** | Gemini Flash / Claude Haiku / Codex mini | Model ringan apa saja | Cepat dan irit kuota untuk edit warna, timing, atau typo subtitle. |

## 2. Strategi Audio VO (Dari Gratis sampai Studio Grade)

1. **Opsi 0 Rupiah (Pemula / Tes Validasi):**
   - **Rekam suara sendiri** pakai HP di ruangan tenang, lalu bersihkan noise dengan Adobe Podcast Enhance (gratis) atau Audacity.
   - **Edge-TTS (Python \`edge-tts\`):** Suara neural Bahasa Indonesia (\`id-ID-ArdiNeural\` / \`id-ID-GadisNeural\`) 100% gratis tanpa API key.
2. **Opsi Kualitas Tinggi (Skala Produksi):**
   - **ElevenLabs (model v3 / Multilingual v2):** Mendukung tag emosi ekspresif untuk drama dan storytelling.
   - **Trik Hemat Kredit:** Bangun dan QA seluruh visual adegan dulu dalam mode *VO-Ready* (estimasi durasi), baru generate VO final setelah naskah 100% terkunci. Gunakan potongan VO klimaks untuk Cold-Open Hook (0 kredit tambahan).

## 3. Wajib Sinkronisasi Timestamp Offline (\`faster-whisper\`)

Jangan menebak detik pergantian adegan secara manual. Jalankan \`faster-whisper\` lokal (model \`small\` atau \`medium\`) di laptop Anda:
- Biaya: **Rp 0 (100% offline)**.
- Hasil: Timestamp presisi per kata hingga milidetik sehingga animasi objek muncul tepat saat kata bendanya diucapkan (*Hukum Show-Every-Noun*).

## 4. Biaya Rendering = Rp 0 (Tanpa Cloud GPU)

Karena animasi dibangun dengan **HTML5 Canvas 2D** dan **Three.js WebGL**, laptop biasa sudah cukup untuk merender frame 1080x1920 via headless browser (Chrome/Edge) lalu menggabungkannya dengan FFmpeg lokal. Tidak perlu menyewa render farm.`,
  },
  {
    slug: '04-pipeline-render-audio-qa-dan-upload',
    pack_slug: 'core-setup',
    title: '04. Pipeline Teknis: Headless Render 30fps, Contact Sheet QA & Export Dual Audio',
    summary: 'Standar teknis mengubah file HTML animasi menjadi MP4 siap upload ke YouTube Shorts, TikTok, dan Reels dengan kualitas tajam dan aman hak cipta.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Standar render dan QA 16-frame',
    is_free_preview: false,
    sort_order: 4,
    markdown_content: `# Pipeline Render, Contact Sheet QA & Mixing Audio

Setelah agen AI selesai menyusun file adegan HTML animasi Anda, ikuti 4 tahap standar ini agar hasil MP4 tajam, mulus 30fps, dan bebas bug visual.

## 1. Standar Kontrak Waktu Deterministik (\`window.renderAt(t)\`)

Pastikan setiap file adegan HTML yang ditulis agen AI menyediakan fungsi global:
\`\`\`javascript
window.renderAt = function(timeInSeconds) {
  // Update seluruh posisi karakter, kamera, prop, dan partikel
  // murni berdasarkan parameter timeInSeconds (bukan Date.now()!)
};
\`\`\`
Dengan fungsi deterministik ini, browser tidak pernah mengalami *frame drop* saat dirender menjadi 30fps meskipun laptop Anda sedang menjalankan aplikasi lain.

## 2. Contact Sheet QA 16-Frame Sebelum Render Penuh

Sebelum merender ribuan frame, perintahkan agen AI mengambil **16 tangkapan layar** merata dari awal sampai akhir durasi lalu menggabungkannya menjadi 1 gambar grid 4x4. Periksa 5 hal wajib:
1. Tidak ada karakter atau tangan menembus meja/dinding (*zero clipping*).
2. Tidak ada teks subtitle terpotong batas kanan/kiri atau tertimpa UI TikTok/Shorts di 20% area bawah.
3. Setiap objek memiliki bayangan (*contact shadow* / *drop shadow*) agar tidak terlihat melayang.
4. Latar belakang terisi penuh dan bervariasi (tidak tembok polos monoton).
5. Ekspresi wajah dan aksi prop sesuai narasi detik tersebut.

## 3. Render Frame-by-Frame ke MP4 via FFmpeg

Gunakan skrip Node.js (Playwright atau Puppeteer / CDP) untuk memanggil \`window.renderAt(frame / 30)\`, mengambil buffer PNG/JPEG, lalu menyalurkannya langsung ke \`ffmpeg\`:
\`\`\`bash
ffmpeg -y -framerate 30 -i frame_%05d.png \\
  -i audio_final.wav \\
  -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \\
  -c:a aac -b:a 192k -shortest output_9x16.mp4
\`\`\`

## 4. Aturan Wajib Dual-Export Audio (Aman Monetisasi)

Selalu ekspor **2 versi file MP4** untuk setiap episode:
- **Versi Main (Dengan BGM):** Untuk TikTok dan Instagram Reels, atau memakai BGM original bebas hak cipta.
- **Versi \`_Tanpa_Musik\` (Hanya VO + SFX):** Khusus cadangan upload YouTube Shorts / jika ingin menambahkan musik trending langsung di aplikasi TikTok/IG tanpa bentrok klaim Content ID.

Jaga loudness final di kisaran **-16 LUFS** (filter FFmpeg \`loudnorm\`) agar suara terdengar lantang dan jernih di speaker ponsel.`,
  },
];

const SKILL_MAP = [
  {
    folder: 'nalar-multiscene-sfx-hook-cinema',
    pack_slug: 'global-cinema',
    packLabel: 'Master Skill Lintas Akun (Termasuk di Semua Paket)',
    title: 'Master Skill: Multi-Scene Quick Cuts, Show-Every-Noun & Object-Level SFX',
    summary: 'Aturan inti pacing 1,2-2,8 detik per shot, 7 pola hook pembuka, visualisasi setiap kata benda, gerak kamera film, dan kepadatan SFX.',
    doc_type: 'global_skill',
    sort_order: 10,
  },
  {
    folder: 'cinema-finishing-dof-shadow-cta',
    pack_slug: 'global-cinema',
    packLabel: 'Master Skill Lintas Akun (Termasuk di Semua Paket)',
    title: 'Master Skill: Finishing Bayangan 100%, Smooth DOF & Motion Blur',
    summary: 'Standar finishing visual global: bayangan wajib semua objek, depth-of-field halus, rack focus, motion blur whip-pan, dan aturan dual-audio.',
    doc_type: 'global_skill',
    sort_order: 11,
  },
  {
    folder: 'absurd-micro-shorts',
    pack_slug: 'global-cinema',
    packLabel: 'Master Skill Lintas Akun (Termasuk di Semua Paket)',
    title: 'Master Skill: Format Absurd Micro-Shorts 7-25 Detik Hemat VO',
    summary: '4 format video pendek 7-25 detik (Pengakuan Absurd, Fakta-Plesetan, Pantangan Horor-Komedi, Cek Rumor) untuk stok konten cepat dan high-rewatch.',
    doc_type: 'global_skill',
    sort_order: 12,
  },
  {
    folder: 'nalar-cinema-3d-bareminimum',
    pack_slug: 'nalar-lab',
    packLabel: 'Style Akun: Nalar Lab 3D Cinema',
    title: 'Skill Nalar Lab: Standar Produksi 3D Cinema Drama & Rig Karakter',
    summary: 'Playbook produksi drama 3D Three.js bersambung: multi-shot kamera, animasi jalan halus anti-moonwalk, cold-open flash-forward, dan kepadatan latar 3 lapis.',
    doc_type: 'account_skill',
    sort_order: 20,
  },
  {
    folder: 'nalar-pilar4-cerita-logis',
    pack_slug: 'nalar-lab',
    packLabel: 'Style Akun: Nalar Lab 3D Cinema',
    title: 'Skill Nalar Lab: Cerita Logis 3D Comic-Stroke & Fast-Paced Narrator',
    summary: 'Formula cerita logika sehari-hari 65-75 detik dengan narator cepat 165-180 WPM, efek Comic-Ink Stroke 3D, ekspresi komedi 2D-on-3D, dan mode X-Ray.',
    doc_type: 'account_skill',
    sort_order: 21,
  },
  {
    folder: 'nalar-rasa-production',
    pack_slug: 'nalar-rasa',
    packLabel: 'Style Akun: Nalar Rasa 2D Emosi',
    title: 'Skill Nalar Rasa: Produksi 2D Slice-of-Life Cinema & Anti-Bug Runbook',
    summary: 'Runbook lengkap animasi 2D emosional: panggung letterbox kaya objek, protagonis bercahaya, 3 rotasi format viral, tipografi serif, dan QA audio.',
    doc_type: 'account_skill',
    sort_order: 30,
  },
  {
    folder: 'ruang-tadabbur-cinema',
    pack_slug: 'ruang-tadabbur',
    packLabel: 'Style Akun: Ruang Tadabbur Cinema',
    title: 'Skill Ruang Tadabbur: Pure Visual Storyteller 3D & VO-Ready Pipeline',
    summary: 'Standar produksi konten refleksi dan kisah hikmah 3D tanpa teks non-naskah, 3 mode visual khas, dan alur pre-produksi hemat kredit VO.',
    doc_type: 'account_skill',
    sort_order: 40,
  },
  {
    folder: 'tadabbur-leveling-jiwateduh-modes',
    pack_slug: 'ruang-tadabbur',
    packLabel: 'Style Akun: Ruang Tadabbur Cinema',
    title: 'Skill Variasi Mode: POV Meja Malam Taktil, Glassmorphic & Chibi 3D',
    summary: 'Panduan teknis 3 mode visual non-monoton (Canvas 2D + Three.js): close-up tangan/meja malam garis neon emas, visual glassmorphic, dan drama chibi cepat.',
    doc_type: 'account_skill',
    sort_order: 41,
  },
  {
    folder: 'nalar-berita-editorial',
    pack_slug: 'nalar-berita',
    packLabel: 'Style Akun: Nalar Berita Editorial 3D',
    title: 'Skill Nalar Berita: Storytelling Editorial 3D Semi-Meme & Fact-Check',
    summary: 'Standar penyajian isu viral dan kebijakan publik dalam animasi 3D menghibur, prop realistis, kamera non-zoom, dan protokol verifikasi lintas media.',
    doc_type: 'account_skill',
    sort_order: 50,
  },
  {
    folder: 'coba-bikin-absurd-3d',
    pack_slug: 'coba-bikin',
    packLabel: 'Style Akun: Coba Bikin 3D X-Ray',
    title: 'Skill Coba Bikin: Formula What-If Absurd, Tangga Rekayasa & 3D X-Ray Cutaway',
    summary: 'Playbook konten edukasi sains ringan: Hook Template C, 5-6 tangga sebab-akibat tanpa jargon berat, karakter chibi original, dan cutaway 3D.',
    doc_type: 'account_skill',
    sort_order: 60,
  },
  {
    folder: 'gang-senja-mystical-story',
    pack_slug: 'gang-senja',
    packLabel: 'Style Akun: Gang Senja 2.5D Mistis',
    title: 'Skill Gang Senja: Horor-Mistis Kampung 2.5D, Cast Tetap & Deadpan Comedy',
    summary: 'Playbook cerita horor hangat kampung: 4 arketipe cerita, sistem cast tetap, efek ghostly double-exposure, dual-color subtitle, dan desain SFX bernapas.',
    doc_type: 'account_skill',
    sort_order: 70,
  },
];

const LEGACY_PRODUCTS = [
  {
    id: 'dataset-kemensos',
    title: 'Dataset 24K++ Analisis Sentimen Kemensos (Cleaned & Labeled)',
    category_key: 'dataset-ai',
    category: 'Dataset & AI / NLP',
    sub_type: 'Curated Dataset',
    tech_badge: 'CSV • 24.000+ Records',
    description: 'Dataset 24.000+ opini dan komentar publik Bahasa Indonesia yang sudah melewati tahap pembersihan dan pelabelan sistematis untuk eksperimen Machine Learning.',
    price_idr: 15000,
    original_price_idr: 150000,
    discount_percent: 90,
    badge: 'Diskon 90%',
    image_url: 'https://cdn.lynkid.my.id/draft-products/24-01-2026/1769250279364_9616195.webp',
    lynk_url: 'https://lynk.id/habib.creations/ygmjo4yeqwl0',
    features: [
      'Lebih dari 24.000 baris data teks opini publik berbahasa Indonesia',
      'Sudah melalui preprocessing & multi-class sentiment labeling',
      'Format CSV terstruktur siap langsung dimuat ke Pandas atau PyTorch',
      'Mempercepat tahap pengumpulan data untuk eksperimen & riset',
    ],
    is_featured: true,
    sort_order: 1,
  },
  {
    id: 'focus-pet',
    title: '[Source Code] Focus Pet: Gamified Pomodoro Timer',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'Web Application',
    tech_badge: 'Next.js 15 • Shadcn UI',
    description: 'Aplikasi Pomodoro Timer berbasis web dengan gamifikasi virtual pet interaktif, sistem XP/level, pelacakan tugas, dan suara ambient lo-fi.',
    price_idr: 25000,
    original_price_idr: null,
    discount_percent: null,
    badge: 'Terlaris',
    image_url: 'https://cdn.lynkid.my.id/products/11-12-2025/1765466137467_4634359.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/57mkl2g215r5',
    features: [
      'Next.js 15 App Router, TypeScript & Tailwind CSS',
      'Komponen Modern Shadcn UI + Mode Terang/Gelap',
      'Sistem Level, XP, & Virtual Pet dengan Zustand State',
      'Full Source Code siap dikustomisasi & deploy ke Vercel',
    ],
    is_featured: true,
    sort_order: 2,
  },
  {
    id: 'syntax-racers',
    title: '[Source Code] SyntaxRacers: Game Typing Speed Khusus Programmer',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'Web Game',
    tech_badge: 'Next.js 14 • Tailwind CSS',
    description: 'Game adu kecepatan mengetik syntax kode pemrograman real-time khusus developer untuk melatih akurasi dan kecepatan mengetik baris kode multi-bahasa.',
    price_idr: 25000,
    original_price_idr: null,
    discount_percent: null,
    badge: null,
    image_url: 'https://cdn.lynkid.my.id/products/10-12-2025/1765375122751_6970068.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/w7212k7l3gd8',
    features: [
      'Kalkulator kecepatan mengetik WPM & akurasi karakter real-time',
      'Snippet kode asli multi-bahasa (JavaScript, Python, TypeScript)',
      'Antarmuka responsif dan ringan berbasis Tailwind CSS',
      'Full Source Code bersih siap dijadikan proyek portofolio',
    ],
    is_featured: true,
    sort_order: 3,
  },
  {
    id: 'math-battle-arena',
    title: '[Game] Math Battle Arena: Duel Matematika Interaktif',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'Web Game',
    tech_badge: 'HTML5 • JS • Synthesized SFX',
    description: 'Game edukasi matematika dua mode seru (Tug of War melawan CPU & Time Attack) dengan sistem combo multiplier, Fever Mode, dan efek suara sintetis.',
    price_idr: 20000,
    original_price_idr: null,
    discount_percent: null,
    badge: null,
    image_url: 'https://cdn.lynkid.my.id/products/09-12-2025/1765273721086_3385369.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/w3qp18yknnz5',
    features: [
      '2 Mode Permainan: Tug of War (vs CPU) & Time Attack 90 detik',
      'Sistem Combo hingga 3x Multiplier dan visual Fever Mode',
      '3 Tingkat kesulitan AI dengan timer visual progresif',
      'Kode ringan murni HTML5/CSS3/JS, langsung jalan di browser',
    ],
    is_featured: false,
    sort_order: 4,
  },
  {
    id: 'tiktok-intelligence',
    title: '[Source Code] TikTok Intelligence Dashboard: Scrape Komentar',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'Scraper Dashboard',
    tech_badge: 'React Vite • TypeScript • Apify',
    description: 'Dashboard analitik untuk scraping ribuan komentar TikTok berdasarkan kata kunci atau URL video secara otomatis, lengkap dengan filter tanggal dan ekspor CSV.',
    price_idr: 35000,
    original_price_idr: null,
    discount_percent: null,
    badge: null,
    image_url: 'https://cdn.lynkid.my.id/products/13-12-2025/1765621209715_5321368.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/6w31og8jmmvr',
    features: [
      'Mode Monthly Discovery: cari & scrape video otomatis dari rentang tanggal',
      'Dukung multi-URL analisis komentar & penghitung engagement unik',
      'Ekspor hasil data komentar bersih ke CSV siap olah riset',
      'API Key tersimpan aman di Local Storage browser',
    ],
    is_featured: true,
    sort_order: 5,
  },
  {
    id: 'youtube-comment-scraper',
    title: 'Commentary: Website Scraping Komentar YouTube + Export CSV',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'Scraper Web App',
    tech_badge: 'Next.js 14 • YouTube Data API',
    description: 'Aplikasi web modern berbasis Next.js 14 untuk menarik hingga ribuan komentar video YouTube resmi melalui Data API v3 lalu mengekspornya rapi ke CSV.',
    price_idr: 35000,
    original_price_idr: null,
    discount_percent: null,
    badge: 'Promo',
    image_url: 'https://cdn.lynkid.my.id/products/09-12-2025/1765273603706_2133133.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/6k6o88jn5j48',
    features: [
      'Menggunakan YouTube Data API v3 yang cepat dan resmi',
      'Stateless tanpa database tambahan, API Key aman di browser pengguna',
      'Ekspor komentar, penulis, likes, dan tanggal langsung ke CSV Excel',
      'UI Shadcn + Framer Motion responsif mendukung Dark Mode',
    ],
    is_featured: false,
    sort_order: 6,
  },
  {
    id: 'topup-game-template',
    title: 'Website TopUp Game Online Template (Source Code + SQL)',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'Full-Stack Template',
    tech_badge: 'Source Code • Database SQL',
    description: 'Template website toko top up game digital siap kustomisasi lengkap dengan struktur database SQL, katalog layanan game, dan alur transaksi pesanan.',
    price_idr: 55000,
    original_price_idr: 256000,
    discount_percent: 78,
    badge: 'Diskon 78%',
    image_url: 'https://cdn.lynkid.my.id/draft-products/26-03-2025/1742975256420_7996595',
    lynk_url: 'https://lynk.id/habib.creations/zroq5xmyqz9e',
    features: [
      'Full Source Code storefront top up digital siap modifikasi',
      'Termasuk skema dan file dump database SQL',
      'Tata letak katalog game & panel checkout terstruktur',
      'Hemat waktu build dari nol untuk bisnis maupun tugas akhir',
    ],
    is_featured: false,
    sort_order: 7,
  },
  {
    id: 'custom-sentiment-web',
    title: 'Source Code Website Analisis Sentimen Custom + UI Interaktif',
    category_key: 'source-code',
    category: 'Source Code & Web',
    sub_type: 'AI Web Platform',
    tech_badge: 'Web App • Sentiment Pipeline',
    description: 'Paket aplikasi website analisis sentimen kustom untuk mendemonstrasikan klasifikasi opini pengguna secara real-time lengkap dengan dashboard visualisasi.',
    price_idr: 350000,
    original_price_idr: 650000,
    discount_percent: 46,
    badge: 'Diskon 46%',
    image_url: 'https://cdn.lynkid.my.id/draft-products/23-01-2026/1769169875360_7368143.webp',
    lynk_url: 'https://lynk.id/habib.creations/qnj5z32xeqkw',
    features: [
      'Interface web interaktif siap pakai untuk demo model analisis sentimen',
      'Dukungan visualisasi distribusi label positif, netral, dan negatif',
      'Dokumentasi struktur aplikasi untuk kustomisasi dataset baru',
      'Cocok untuk showcase portofolio dan presentasi proyek',
    ],
    is_featured: false,
    sort_order: 8,
  },
  {
    id: 'nlp-asbc',
    title: 'Source Code & Dataset NLP Lengkap: ASBC, Sentimen & Sarkasme',
    category_key: 'dataset-ai',
    category: 'Dataset & AI / NLP',
    sub_type: 'NLP Model + Dataset',
    tech_badge: 'IndoBERT • DeBERTa • Python',
    description: 'Pipeline NLP end-to-end untuk Aspect-Based Sentiment Classification (ASBC), analisis sentimen, dan deteksi sarkasme komentar menggunakan transformer modern.',
    price_idr: 35000,
    original_price_idr: null,
    discount_percent: null,
    badge: 'Riset Favorit',
    image_url: 'https://cdn.lynkid.my.id/products/29-12-2025/1766998960121_5844018.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/j85enk287nke',
    features: [
      'Model Pretrained: IndoBERT, DeBERTa, dan XLM-RoBERTa',
      'Dataset komentar Bahasa Indonesia teranotasi siap pakai',
      'Jupyter Notebook training & evaluasi metrik lengkap siap run',
      'Sangat relevan untuk referensi skripsi & eksperimen NLP',
    ],
    is_featured: true,
    sort_order: 9,
  },
  {
    id: 'deteksi-daun-padi',
    title: 'Source Code & Model Deteksi Penyakit Pada Daun Padi',
    category_key: 'dataset-ai',
    category: 'Dataset & AI / NLP',
    sub_type: 'Computer Vision',
    tech_badge: 'Python • Deep Learning CNN',
    description: 'Proyek klasifikasi citra berbasis Deep Learning untuk mendeteksi kategori penyakit pada daun padi dari gambar lapangan, siap dipelajari untuk Computer Vision.',
    price_idr: 25000,
    original_price_idr: null,
    discount_percent: null,
    badge: null,
    image_url: 'https://cdn.lynkid.my.id/products/12-01-2026/1768204049422_4279805.webp?width=800&quality=95',
    lynk_url: 'https://lynk.id/habib.creations/53ejdmooy1n7',
    features: [
      'Implementasi pipeline klasifikasi citra Computer Vision lengkap',
      'Notebook pelatihan, validasi akurasi, dan inferensi gambar baru',
      'Struktur folder rapi mudah dijalankan ulang di Google Colab',
      'Relevan untuk studi agritech & portofolio Deep Learning',
    ],
    is_featured: false,
    sort_order: 10,
  },
  {
    id: 'kaggle-house-price-gbr',
    title: 'Kaggle Competition House Price with GBR Model (Source Code + CSV)',
    category_key: 'dataset-ai',
    category: 'Dataset & AI / NLP',
    sub_type: 'Tabular ML',
    tech_badge: 'Scikit-Learn • Gradient Boosting',
    description: 'Notebook penyelesaian kompetisi Kaggle regresi harga rumah menggunakan algoritma Gradient Boosting Regressor (GBR), lengkap dengan feature engineering.',
    price_idr: 1500,
    original_price_idr: null,
    discount_percent: null,
    badge: 'Hemat',
    image_url: 'https://cdn.lynkid.my.id/draft-products/01-04-2025/1743489517112_7603231',
    lynk_url: 'https://lynk.id/habib.creations/d1q9px2jjv7d',
    features: [
      'Implementasi regresi Gradient Boosting Regressor (GBR)',
      'Tahapan lengkap EDA, pembersihan missing value & encoding',
      'Termasuk contoh file CSV hasil prediksi siap submit ke Kaggle',
      'Referensi ringkas untuk latihan data tabular pemula',
    ],
    is_featured: false,
    sort_order: 11,
  },
  {
    id: 'course-ml',
    title: 'FULL COURSE MACHINE LEARNING: Beginner to Pro AI/ML Engineer',
    category_key: 'ecourse',
    category: 'E-Course & Modul',
    sub_type: 'Video & Notebook',
    tech_badge: 'Python • Scikit-Learn • AI',
    description: 'Panduan lengkap teori dan praktik Machine Learning dari nol hingga membangun model prediksi terstruktur untuk portofolio karier AI dan Data Science.',
    price_idr: 5000,
    original_price_idr: 15000,
    discount_percent: 67,
    badge: 'Best Value',
    image_url: 'https://cdn.lynkid.my.id/products/26-03-2025/1743007381159_6364327',
    lynk_url: 'https://lynk.id/habib.creations/qwlxp5y280wo',
    features: [
      'Materi terstruktur mulai dari konsep regresi, klasifikasi, hingga evaluasi',
      'Disertai notebook kode Python lengkap & contoh kasus nyata',
      'Cocok untuk persiapan materi sebelum masuk jalur AI Camp atau Pijak',
      'Akses selamanya ke seluruh file materi yang diunduh',
    ],
    is_featured: true,
    sort_order: 12,
  },
  {
    id: '100-days-python',
    title: '100 Days of Learning Python: Belajar Step by Step untuk Pemula',
    category_key: 'ecourse',
    category: 'E-Course & Modul',
    sub_type: 'Modul Belajar',
    tech_badge: 'Python • Notebook Terstruktur',
    description: 'Panduan belajar Python bertahap untuk pemula dari sintaks dasar, perulangan, struktur data, hingga manipulasi fungsi dalam format latihan terstruktur.',
    price_idr: 7500,
    original_price_idr: 35000,
    discount_percent: 79,
    badge: 'Diskon 79%',
    image_url: 'https://cdn.lynkid.my.id/draft-products/01-05-2025/1746067389823_4966096.webp',
    lynk_url: 'https://lynk.id/habib.creations/znkn5ykkmxwp',
    features: [
      'Materi fundamental Python terurut dari tingkat paling dasar',
      'Membahas logika control flow, loop, list, tuple, set, dan dictionary',
      'Cocok sebagai bekal persiapan tes seleksi teknis beasiswa IT',
      'Format ringkas dan langsung berorientasi praktik',
    ],
    is_featured: false,
    sort_order: 13,
  },
  {
    id: '100-python-quizzes',
    title: '100 Python Quizzes with Answer + Explanation',
    category_key: 'ecourse',
    category: 'E-Course & Modul',
    sub_type: 'Bank Latihan',
    tech_badge: 'Python • 100 Soal + Bahasan',
    description: 'Koleksi 100 kuis logika dan sintaks Python dilengkapi kunci jawaban serta penjelasan teknis detail untuk menguji kesiapan coding dan interview teknis.',
    price_idr: 5000,
    original_price_idr: 26500,
    discount_percent: 81,
    badge: 'Diskon 81%',
    image_url: 'https://cdn.lynkid.my.id/draft-products/22-04-2025/1745316967805_3141397.webp',
    lynk_url: 'https://lynk.id/habib.creations/wjxn74qgkpe1',
    features: [
      '100 soal latihan teruji mencakup tipe data, fungsi, dan logika',
      'Setiap soal dilengkapi kunci jawaban dan penjelasan alasan teknisnya',
      'Ideal untuk melatih ketelitian sebelum tes penilaian coding',
      'Langsung dapat dipelajari di laptop maupun ponsel',
    ],
    is_featured: false,
    sort_order: 14,
  },
];

const SCHOLARSHIP_PROGRAMS = [
  {
    id: 'pijak-2027',
    title: 'Beasiswa Pijak 2027 x IBM SkillsBuild',
    provider: 'IBM SkillsBuild & Dicoding Indonesia',
    badge: 'Pendaftaran Dibuka',
    status: 'open',
    quota: '60.000 Kuota Peserta',
    deadline_label: 'Tutup 31 Desember 2026',
    deadline_iso: '2026-12-31T23:59:59+07:00',
    summary: 'Program pelatihan AI-Native Web Development 100% gratis bersama IBM SkillsBuild dan Dicoding dari level dasar hingga proyek portofolio industri.',
    mandatory_note: 'WAJIB MENYELESAIKAN minimal 1 (satu) course di IBM SkillsBuild untuk validasi seleksi pendaftaran.',
    cta_link: 'https://www.dicoding.com/pijak/registration?ref=4086292',
    details_route: '/pijak-2027',
    banner_image: '/images/pijak_banner_2027.jpg',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'ai-camp-2026',
    title: 'AI Camp 2026 powered by DBS Foundation',
    provider: 'DBS Foundation & Dicoding Indonesia',
    badge: 'Pendaftaran Dibuka',
    status: 'open',
    quota: 'Gratis Online Nasional',
    deadline_label: 'SMK: 31 Des 2026 • Umum/Mhs: 31 Jan 2027',
    deadline_iso: '2027-01-31T23:59:59+07:00',
    summary: 'Pelatihan intensif Data Scientist (SMK) dan AI Engineer (Mahasiswa & Umum) lengkap dengan literasi finansial, mentoring, dan sertifikasi industri.',
    mandatory_note: 'WAJIB menyelesaikan Misi 1 di Bitt: minimal 1 course Financial Literacy Series dan 1 course Inspirational Series.',
    cta_link: 'https://www.dicoding.com/aicamp/registration?ref=4086292',
    details_route: '/ai-camp-2026',
    banner_image: '/images/coding_camp_header.png',
    is_active: true,
    sort_order: 2,
  },
];

async function main() {
  console.log('1. Upserting studio_packs (7 packs)...');
  const { error: packErr } = await supabase
    .from('studio_packs')
    .upsert(STUDIO_PACKS, { onConflict: 'slug' });
  if (packErr) throw new Error('studio_packs upsert failed: ' + packErr.message);

  console.log('2. Preparing core setup guides (4 docs) + 11 sanitized SKILL.md files...');
  const allDocs = [...CORE_SETUP_GUIDES];

  for (const item of SKILL_MAP) {
    const filePath = path.join(SKILLS_SOURCE_DIR, item.folder, 'SKILL.md');
    if (!fs.existsSync(filePath)) {
      console.warn(`  [WARN] Missing skill file: ${filePath}`);
      continue;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const cleanMd = sanitizeSkillMarkdown(raw, {
      slug: item.folder,
      packLabel: item.packLabel,
    });
    allDocs.push({
      slug: item.folder,
      pack_slug: item.pack_slug,
      title: item.title,
      summary: item.summary,
      doc_type: item.doc_type,
      version: VERSION_TAG,
      markdown_content: cleanMd,
      changelog_note: `Sinkronisasi resmi versi ${VERSION_TAG}`,
      is_free_preview: false,
      sort_order: item.sort_order,
    });
  }

  const { error: docErr } = await supabase
    .from('skill_documents')
    .upsert(allDocs, { onConflict: 'slug' });
  if (docErr) throw new Error('skill_documents upsert failed: ' + docErr.message);
  console.log(`   Synced ${allDocs.length} skill documents.`);

  console.log('3. Seeding initial skill_changelogs if empty...');
  const { count: clCount } = await supabase
    .from('skill_changelogs')
    .select('*', { count: 'exact', head: true });
  if (!clCount) {
    const { error: clErr } = await supabase.from('skill_changelogs').insert([
      {
        version: 'v1.0',
        pack_slug: 'all',
        title: 'Rilis Perdana: 6 Style Akun, 11 SKILL.md & 4 Panduan End-to-End Pemula',
        notes: 'Seluruh 11 file SKILL.md telah dibersihkan dan dilengkapi panduan instalasi terminal (Claude Code, Codex CLI, Antigravity), rekomendasi model AI, serta pipeline render 30fps.',
      },
    ]);
    if (clErr) throw new Error('skill_changelogs insert failed: ' + clErr.message);
  }

  console.log('4. Upserting legacy_products (14 Lynk.id products)...');
  const { error: legErr } = await supabase
    .from('legacy_products')
    .upsert(LEGACY_PRODUCTS, { onConflict: 'id' });
  if (legErr) throw new Error('legacy_products upsert failed: ' + legErr.message);

  console.log('5. Upserting scholarship_programs (Pijak 2027 & AI Camp 2026)...');
  const { error: schErr } = await supabase
    .from('scholarship_programs')
    .upsert(SCHOLARSHIP_PROGRAMS, { onConflict: 'id' });
  if (schErr) throw new Error('scholarship_programs upsert failed: ' + schErr.message);

  console.log(`6. Ensuring admin entitlement for ${ADMIN_EMAIL}...`);
  const { error: entErr } = await supabase.from('entitlements').upsert(
    {
      email: ADMIN_EMAIL,
      scope: 'all',
      granted_by: 'system_seed',
      is_active: true,
      revoked_at: null,
    },
    { onConflict: 'email,scope', ignoreDuplicates: true }
  );
  // Note: functional unique index lower(email) may not match onConflict 'email,scope' directly; check gracefully
  if (entErr) {
    const { data: existing } = await supabase
      .from('entitlements')
      .select('id')
      .eq('email', ADMIN_EMAIL)
      .eq('scope', 'all')
      .maybeSingle();
    if (!existing) {
      const { error: insErr } = await supabase.from('entitlements').insert({
        email: ADMIN_EMAIL,
        scope: 'all',
        granted_by: 'system_seed',
        is_active: true,
      });
      if (insErr) console.warn('  Admin entitlement note:', insErr.message);
    }
  }

  console.log('ALL SYNC COMPLETE!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
