import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SUPABASE_URL = process.env.PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'zenmatho62@gmail.com').toLowerCase();
const SKILLS_SOURCE_DIR =
  process.env.SKILLS_SOURCE_DIR || 'D:\\Dokumen\\Konten claude\\_Publik';
const VERSION_TAG = process.env.SKILL_VERSION || 'v2.2';

function findSkillFile(rootDir, folderName, relFile) {
  // Check direct path first (<root>/folder/relFile or <root>/skills/folder/relFile)
  const directCandidates = [
    path.join(rootDir, folderName, relFile),
    path.join(rootDir, 'skills', folderName, relFile),
  ];
  for (const c of directCandidates) {
    if (fs.existsSync(c)) return c;
  }
  // Check nested package folders (<root>/paket-*/skills/folder/relFile or any subdir)
  if (!fs.existsSync(rootDir)) return null;
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const nested = [
      path.join(rootDir, entry.name, 'skills', folderName, relFile),
      path.join(rootDir, entry.name, folderName, relFile),
    ];
    for (const c of nested) {
      if (fs.existsSync(c)) return c;
    }
  }
  return null;
}

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error('Missing PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Strip Unicode emojis cleanly without breaking valid YAML/Markdown
const EMOJI_REGEX = /\p{Extended_Pictographic}|\uFE0F|\u200D/gu;

function normalizeDashes(text) {
  let out = text;
  out = out.replace(/(\d)\s*[\u2013\u2014]\s*(\d)/g, '$1-$2');
  out = out.replace(/\|\s*[\u2013\u2014]\s*\|/g, '| - |');
  out = out.replace(/\s+[\u2013\u2014]\s+/g, ', ');
  out = out.replace(/[\u2013\u2014]/g, ' - ');
  return out;
}

function sanitizeSkillMarkdown(raw, meta) {
  let text = String(raw || '').replace(/\r\n/g, '\n').trim();

  // Separate valid Agent Skills YAML frontmatter so line-1 frontmatter stays 100% intact
  let frontmatter = '';
  let body = text;
  if (text.startsWith('---\n')) {
    const endIdx = text.indexOf('\n---', 4);
    if (endIdx !== -1) {
      frontmatter = text.slice(0, endIdx + 4);
      body = text.slice(endIdx + 4).trim();
    }
  }

  // Clean frontmatter gently (only emojis/dashes, never alter YAML keys or quotes)
  if (frontmatter) {
    frontmatter = normalizeDashes(frontmatter.replace(EMOJI_REGEX, ''));
  }

  // Clean body: strip emojis, normalize em-dash/en-dash, fix minor redaction leftovers
  body = body.replace(EMOJI_REGEX, '');
  body = normalizeDashes(body);
  body = body.replace(/ \(\)(?=\s|$)/g, '');
  body = body.replace(/Riset kamera: R4 `@segmentzerostories` di\./g, 'Riset kamera: referensi R4 `@segmentzerostories`.');
  body = body.replace(/via browser di dan dibangun/g, 'via browser dan dibangun');
  body = body.replace(/ \(gunakan!\)/g, '');
  body = body.replace(/`\(\s*\)`/g, '');

  // Safety net: strip any accidental local machine paths or secrets
  body = body.replace(/D:\\Dokumen\\Konten claude/gi, './studio-workspace');
  body = body.replace(/C:\\Users\\[^\s`'")]+/gi, './workspace');
  body = body.replace(/_backend\/research\/[^\s`'")\]]+/gi, 'referensi riset studio');
  body = body.replace(/_backend\/plan\/[^\s`'")\]]+/gi, 'dokumen evaluasi studio');
  body = body.replace(
    /\b(sk_[a-zA-Z0-9_-]{16,}|sb_secret_[a-zA-Z0-9_-]{12,}|ghp_[a-zA-Z0-9]{20,})\b/g,
    '[REDACTED_KEY]'
  );

  // Clean redundant whitespace while preserving fenced code indentation
  body = body.replace(/\n{3,}/g, '\n\n').trim();

  if (frontmatter) {
    return `${frontmatter}\n\n${body}`;
  }
  return body;
}

const STUDIO_PACKS = [
  {
    slug: 'lifetime-all-access',
    name: 'Lifetime All-Access BEACODE Studio AI',
    short_title: 'LIFETIME ALL-ACCESS',
    badge_text: 'ALL-IN LIFETIME',
    accent_hex: '#E65B1B',
    pack_type: 'lifetime',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Satu kali bayar Rp 39.000 untuk membuka panduan 7 langkah, 6 style akun animasi AI, 25 gaya animasi 3D + demo video, 41 SKILL.md siap pasang, dan pembaruan selamanya.',
    description:
      'Akses penuh seumur hidup untuk seluruh ekosistem Studio Animasi AI BEACODE. Langsung dapatkan alur panduan terstruktur dari nol sampai render, 6 style akun siap pilih, 25 gaya animasi 3D lengkap dengan video contoh resmi, 6 Master Skill Global, 3 Skill Lintas Akun, 7 Skill Khusus Akun, prompt siap salin, serta seluruh pembaruan skill di masa depan.',
    cover_image: '/media/demos/gaya-kartun-3d-sinematik.jpg',
    youtube_shorts_url: null,
    highlights: [
      'Akses penuh seluruh 6 Style Akun (@nalar.lab_, @nalar.rasa_, @ruang.tadabbur_, @nalar.berita_, @cobabikin.id, @gangsenja.id)',
      '25 Gaya Animasi 3D Three.js lengkap dengan video demo 9:16 dan file SKILL.md siap pasang',
      '16 file SKILL.md inti (6 Global + 3 Lintas Akun + 7 Khusus Akun) + Technical Guardrails',
      'Panduan interaktif 7 langkah dari nol: setup alat, buat karakter, 3D/2D via kode, naskah, suara, storyboard, render',
      'Update seumur hidup gratis di portal /akses tanpa biaya tambahan',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
    lynk_match_key: 'lifetime',
    is_featured: true,
    is_active: true,
    sort_order: 0,
  },
  {
    slug: 'nalar-lab',
    name: 'Style 01: Nalar Lab 3D Cinema',
    short_title: '@nalar.lab_',
    badge_text: '3D CINEMA • 2 SKILL',
    accent_hex: '#E65B1B',
    pack_type: 'account_pack',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Animasi 3D Three.js bergaya Comic-Stroke, drama bersambung, dan cerita nalar sehari-hari.',
    description:
      'Termasuk dalam akses Lifetime All-Access (Rp 39.000). Dilengkapi 2 SKILL.md khusus (Drama 3D Standar Minimal + Cerita Nalar Sehari-hari), dokumen Technical Guardrails, 2 Skill Lintas Akun, dan 6 Master Skill Global 3D.',
    cover_image: '/media/demos/nalarlab-drama-3d-standar-minimal.jpg',
    youtube_shorts_url: null,
    highlights: [
      '2 SKILL.md khusus akun: nalarlab-drama-3d-standar-minimal & nalarlab-cerita-nalar-sehari-hari',
      'Bonus dokumen teknis: technical-guardrails.md anti-bug render 3D',
      'Terhubung dengan 6 Skill Global 3D + 2 Skill Lintas Akun (Multiscene & Absurd Shorts)',
      'Langsung terbuka otomatis di Lifetime All-Access Rp 39.000',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
    lynk_match_key: 'nalar lab',
    is_featured: false,
    is_active: true,
    sort_order: 1,
  },
  {
    slug: 'nalar-rasa',
    name: 'Style 02: Nalar Rasa 2D Emosi',
    short_title: '@nalar.rasa_',
    badge_text: '2D SLICE OF LIFE',
    accent_hex: '#2563EB',
    pack_type: 'account_pack',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Animasi 2D stickman sinematik, slice-of-life hangat, dan metafora visual emosional tanpa Three.js.',
    description:
      'Termasuk dalam akses Lifetime All-Access (Rp 39.000). Ringan dirender (2D murni), kaya suasana ruangan malam, protagonis bercahaya, tipografi editorial, dan 2 Skill Lintas Akun (Multiscene SFX + Mode Taktil/Kaca/Chibi).',
    cover_image: '/media/demos/nalarrasa-produksi-stickman-2d.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md khusus: nalarrasa-produksi-stickman-2d + anti-bug runbook',
      'Cocok untuk laptop ringan (2D murni, cepat render) + global-finishing',
      'Terhubung dengan 2 Skill Lintas Akun (Multiscene & Mode Taktil-Kaca-Chibi)',
      'Langsung terbuka otomatis di Lifetime All-Access Rp 39.000',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
    lynk_match_key: 'nalar rasa',
    is_featured: false,
    is_active: true,
    sort_order: 2,
  },
  {
    slug: 'ruang-tadabbur',
    name: 'Style 03: Ruang Tadabbur Cinema',
    short_title: '@ruang.tadabbur_',
    badge_text: '3D REFLEKSI',
    accent_hex: '#10B981',
    pack_type: 'account_pack',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Pure visual storyteller 3D tenang untuk kisah hikmah, lengkap dengan 3 mode variasi non-monoton.',
    description:
      'Termasuk dalam akses Lifetime All-Access (Rp 39.000). Standar produksi konten refleksi dan kisah hikmah tanpa teks berlebih di layar, didukung seluruh 3 Skill Lintas Akun (termasuk Mode Taktil, Huruf Kaca, & Chibi) serta 6 Skill Global 3D.',
    cover_image: '/media/demos/ruangtadabbur-produksi-kisah.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md khusus: ruangtadabbur-produksi-kisah + alur VO-Ready hemat kredit',
      'Terhubung dengan seluruh 3 Skill Lintas Akun (Multiscene, Absurd Shorts, Mode Taktil-Kaca-Chibi)',
      'Didukung penuh oleh 6 Master Skill Global 3D (Cahaya, Kamera, Karakter, Fisika, QA, Finishing)',
      'Langsung terbuka otomatis di Lifetime All-Access Rp 39.000',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
    lynk_match_key: 'ruang tadabbur',
    is_featured: false,
    is_active: true,
    sort_order: 3,
  },
  {
    slug: 'nalar-berita',
    name: 'Style 04: Nalar Berita Editorial 3D',
    short_title: '@nalar.berita_',
    badge_text: '3D EDITORIAL',
    accent_hex: '#7C3AED',
    pack_type: 'account_pack',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Storytelling berita dan fenomena viral bergaya 3D semi-meme yang tajam, ringan, dan terverifikasi.',
    description:
      'Termasuk dalam akses Lifetime All-Access (Rp 39.000). Ubah berita ekonomi, teknologi, dan isu viral menjadi animasi 3D naratif dengan 3 karakter khas, guardrail cek fakta silang, 2 Skill Lintas Akun, dan 6 Skill Global 3D.',
    cover_image: '/media/demos/nalarberita-editorial-3d.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md khusus: nalarberita-editorial-3d + protokol cek fakta lintas sumber',
      'Standar set studio non-template, prop 3D relevan, dan kamera editorial',
      'Terhubung dengan 6 Skill Global 3D + 2 Skill Lintas Akun (Multiscene & Absurd Shorts)',
      'Langsung terbuka otomatis di Lifetime All-Access Rp 39.000',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
    lynk_match_key: 'nalar berita',
    is_featured: false,
    is_active: true,
    sort_order: 4,
  },
  {
    slug: 'coba-bikin',
    name: 'Style 05: Coba Bikin 3D X-Ray',
    short_title: '@cobabikin.id',
    badge_text: '3D X-RAY',
    accent_hex: '#0891B2',
    pack_type: 'account_pack',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Konten What-If absurd, tangga rekayasa benda, dan visual X-Ray Cutaway 3D kasat mata.',
    description:
      'Termasuk dalam akses Lifetime All-Access (Rp 39.000). Playbook lengkap membuat video edukasi sains ringan dengan Hook What-If, visual belahan penampang X-Ray 3D, karakter chibi original, 6 Skill Global 3D, dan Absurd Micro-Shorts.',
    cover_image: '/media/demos/cobabikin-absurd-what-if-3d.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md khusus: cobabikin-absurd-what-if-3d + teknik belahan X-Ray Cutaway',
      'Formula 5-6 tangga sebab-akibat tanpa jargon kuliah berat',
      'Terhubung dengan 6 Skill Global 3D + Skill Lintas Absurd Micro-Shorts',
      'Langsung terbuka otomatis di Lifetime All-Access Rp 39.000',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
    lynk_match_key: 'coba bikin',
    is_featured: false,
    is_active: true,
    sort_order: 5,
  },
  {
    slug: 'gang-senja',
    name: 'Style 06: Gang Senja 2.5D Mistis',
    short_title: '@gangsenja.id',
    badge_text: '2.5D MISTIS',
    accent_hex: '#DC2626',
    pack_type: 'account_pack',
    price_idr: 39000,
    original_price_idr: 199000,
    tagline: 'Universe horor hangat kampung 2.5D dengan cast tetap, komedi deadpan, dan atmosfer malam.',
    description:
      'Termasuk dalam akses Lifetime All-Access (Rp 39.000). Panduan serial horor-mistis bernuansa kampung 2.5D (mistis-haru, horor koplak deadpan, tongkrongan warung) dengan sistem lore antar-episode, efek double-exposure, dan SFX bernapas.',
    cover_image: '/media/demos/gangsenja-cerita-mistis.jpg',
    youtube_shorts_url: null,
    highlights: [
      'SKILL.md khusus: gangsenja-cerita-mistis (4 arketipe cerita & cast tetap)',
      'Teknik 2.5D ringan dirender + efek ghostly double-exposure & dual-color subtitle',
      'Terhubung dengan Skill Global Finishing & Lintas Absurd Micro-Shorts',
      'Langsung terbuka otomatis di Lifetime All-Access Rp 39.000',
    ],
    lynk_url: 'https://lynk.id/habib.creations/50erex1egq3o',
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
    summary: 'Peta kerja ringkas bagaimana 41 file SKILL.md (16 skill inti + 25 gaya animasi 3D) mengarahkan AI menulis naskah, membangun adegan 3D/2D berbasis kode, menyinkronkan audio, hingga render MP4.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Panduan pemula terverifikasi paket _Publik (41 SKILL.md + 25 Gaya 3D)',
    is_free_preview: true,
    sort_order: 1,
    markdown_content: `# Roadmap End-to-End: Produksi Video Animasi AI 9:16 dengan Agent Skills

Panduan ini menjelaskan alur produksi video animasi pendek vertikal (9:16) berbasis 3D (Three.js) dan 2D/2.5D (HTML5 Canvas) menggunakan AI Coding Agent serta **41 file SKILL.md** siap pasang (16 skill inti + 25 gaya animasi 3D), tanpa perlu menguasai Blender atau After Effects secara manual.

## Mengapa Menggunakan SKILL.md?

Jika Anda meminta AI biasa membuat animasi, hasilnya sering kaku, prop melayang, kamera statis, atau karakter berubah antar adegan. Dengan **SKILL.md** berformat standar **Agent Skills** (memiliki YAML frontmatter \`name\` dan \`description\` di baris pertama), AI langsung membaca aturan sutradara sebelum menulis satu baris kode pun:

- **6 Skill \`global-\`**: fondasi teknis yang berlaku lintas proyek (bayangan & cahaya Three.js, gerak kamera film, gerak karakter, fisika objek, QA render, dan finishing akhir).
- **3 Skill \`lintas-\`**: penguat retensi untuk beberapa seri (tempo padat multi-scene + SFX per objek, format micro-shorts absurd 7-25 detik, dan 3 mode visual alternatif).
- **7 Skill Khusus Seri (+ 1 Technical Guardrails)**: identitas visual dan pola cerita untuk 6 seri (Nalar Lab memiliki 2 skill + 1 referensi teknis; 5 seri lainnya masing-masing 1 skill).
- **25 Skill \`gaya-\` (Animasi 3D Three.js)**: 25 gaya visual lengkap dengan video contoh 9:16 (dari Kartun 3D Sinematik, Clay Stop Motion, Wayang Kulit, hingga Terminal ASCII).

## Alur Produksi 7 Langkah

1. **Kunci Gaya Visual (\`gaya.md\`)**: pilih 1 dari 6 style akun di portal \`/akses\` (atau bongkar pola video referensi).
2. **Desain Karakter & Warna HEX**: buat turnaround sheet bersih (4 pose + 4 ekspresi) satu kali saja di ChatGPT atau Gemini.
3. **Bangun Karakter Terpusat (\`karakter.md\`)**: ubah sheet menjadi 1 file karakter 3D/2D yang dipanggil ulang di semua adegan agar konsisten.
4. **Tulis Naskah 40-60 Detik & Cek Fakta**: susun hook 3-5 detik pertama tanpa salam pembuka, lalu kunci seluruh angka dan fakta sebelum membuat suara.
5. **Buat Suara Narasi (VO) & Timing Kata**: gunakan ElevenLabs (untuk monetisasi komersial), \`edge-tts\` gratis, atau suara sendiri, lalu ekstrak timing per kata via \`faster-whisper\`.
6. **Storyboard 1 Frame per Shot (QA)**: inspeksi contact sheet untuk memastikan nol objek terpotong, nol karakter melayang, dan subtitle aman dari tombol bawah TikTok/Reels/Shorts.
7. **Render 2 Versi MP4 (30fps)**: ekspor versi lengkap (dengan BGM pelan) dan versi \`_tanpa_musik\` (VO + SFX saja) agar fleksibel dan aman hak cipta.

## Catatan Penting Penggunaan Skill

- **Standar Berpendirian**: angka di dalam skill (jumlah SFX per menit, batas blur, durasi ideal) adalah standar seri ini, bukan aturan kaku. Anda bebas menyesuaikannya.
- **Ganti Placeholder Outro**: pada \`global-finishing-bayangan-dof-cta\`, ganti penanda \`[URL-situsmu]\` dan \`[nama situsmu]\` dengan alamat brand Anda sendiri.
- **Contoh Nama Fungsi**: nama fungsi proyek asli (seperti \`createCobaBikinHero3D\` atau \`editorial_toon_3d.js\`) adalah rujukan gaya, bukan dependensi wajib. Kode contoh di \`global-3d-*\` berdiri sendiri.
- **Update Lifetime**: setiap kali ada pembaruan skill, versi terbaru langsung muncul di portal \`/akses\` tanpa biaya tambahan.`,
  },
  {
    slug: '02-instalasi-terminal-claude-codex-antigravity',
    pack_slug: 'core-setup',
    title: '02. Instalasi Lengkap Pemula: Runtime, Folder Skill & Cara Pasang di Semua Platform AI',
    summary: 'Panduan langkah demi langkah memasang Node.js, Python, dan 41 SKILL.md (16 skill inti + 25 gaya 3D) di Claude Code, Antigravity, Codex CLI, Gemini CLI, hingga claude.ai dan ChatGPT web.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Diperbarui dengan struktur folder _Publik dan panduan unggah web',
    is_free_preview: false,
    sort_order: 2,
    markdown_content: `# Panduan Instalasi Lengkap (Terminal CLI, IDE & Web)

Ikuti panduan ini secara berurutan di laptop Windows atau macOS. Tidak diperlukan pengalaman coding sebelumnya.

## Bagian A: Instalasi Runtime Dasar (Untuk Render Lokal)

### 1. Install Node.js (Versi LTS)
- Unduh installer resmi dari \`https://nodejs.org\` lalu pilih **LTS**.
- Jalankan installer sampai selesai, lalu cek di PowerShell (Windows) atau Terminal (macOS):
\`\`\`bash
node -v
npm -v
\`\`\`

### 2. Install Python 3.11+ (Untuk Timing Audio & FFmpeg)
- Unduh dari \`https://python.org/downloads\`.
- **Wajib di Windows**: centang **"Add python.exe to PATH"** sebelum klik Install.
- Buat folder proyek dan virtual environment:
\`\`\`bash
mkdir studio-animasi
cd studio-animasi
python -m venv .venv
# Aktifkan di Windows PowerShell:
.\\.venv\\Scripts\\Activate.ps1
# Atau di macOS / Linux:
source .venv/bin/activate

pip install faster-whisper edge-tts imageio-ffmpeg pillow requests
\`\`\`

---

## Bagian B: Cara Memasang 41 File SKILL.md (16 Inti + 25 Gaya 3D)

Setiap file \`SKILL.md\` di BEACODE sudah berformat **Agent Skills** (memiliki YAML frontmatter \`name\` dan \`description\` kurang dari 200 karakter, satu baris, tanpa tanda \`<\` atau \`>\`) sehingga kompatibel di seluruh platform berikut:

### Opsi 1: Antigravity IDE / OpenAI Codex CLI
- Simpan tiap skill di dalam folder proyek:
  \`studio-animasi/.agents/skills/<nama-skill>/SKILL.md\`
- Instalasi Codex CLI (opsional via terminal):
\`\`\`bash
npm install -g @openai/codex
cd studio-animasi
codex
\`\`\`

### Opsi 2: Claude Code (Terminal CLI)
\`\`\`bash
npm install -g @anthropic-ai/claude-code
cd studio-animasi
claude
\`\`\`
- Simpan tiap skill di:
  \`studio-animasi/.claude/skills/<nama-skill>/SKILL.md\`

### Opsi 3: Gemini CLI (Terminal dengan Kuota Gratis Harian)
\`\`\`bash
npm install -g @google/gemini-cli
cd studio-animasi
gemini
\`\`\`
- Simpan tiap skill di:
  \`studio-animasi/.gemini/skills/<nama-skill>/SKILL.md\`

### Opsi 4: claude.ai (Web) atau ChatGPT (Web)
1. Buat 1 folder sesuai nama skill, misalnya \`nalarlab-cerita-nalar-sehari-hari/\`.
2. Simpan file hasil unduhan ke dalam folder tersebut dan ubah namanya menjadi \`SKILL.md\`.
3. Kompres (zip) folder tersebut dengan posisi **folder skill berada di tingkat paling atas zip**.
4. Unggah file zip tersebut melalui menu **Skills** di claude.ai atau ChatGPT.

---

## Bagian C: Struktur Folder Skill yang Tepat

Catatan penting: dokumen referensi \`nalarlab-technical-guardrails\` disimpan di dalam subfolder \`references/\` milik \`nalarlab-drama-3d-standar-minimal\`, bukan di folder terpisah.

\`\`\`text
studio-animasi/
├── .agents/skills/                         # atau .claude/skills/ atau .gemini/skills/
│   ├── global-finishing-bayangan-dof-cta/SKILL.md
│   ├── global-3d-bayangan-cahaya/SKILL.md
│   ├── global-3d-gerak-kamera/SKILL.md
│   ├── global-3d-gerak-karakter/SKILL.md
│   ├── global-3d-fisika-objek/SKILL.md
│   ├── global-3d-qa-render/SKILL.md
│   ├── lintas-multiscene-sfx-hook/SKILL.md
│   ├── lintas-absurd-micro-shorts/SKILL.md
│   ├── lintas-mode-taktil-kaca-chibi/SKILL.md
│   ├── nalarlab-drama-3d-standar-minimal/
│   │   ├── SKILL.md
│   │   └── references/technical-guardrails.md
│   ├── nalarlab-cerita-nalar-sehari-hari/SKILL.md
│   ├── nalarrasa-produksi-stickman-2d/SKILL.md
│   ├── ruangtadabbur-produksi-kisah/SKILL.md
│   ├── nalarberita-editorial-3d/SKILL.md
│   ├── cobabikin-absurd-what-if-3d/SKILL.md
│   └── gangsenja-cerita-mistis/SKILL.md
├── referensi/                              # Video referensi gaya
├── assets/                                 # Turnaround sheet & daftar HEX
├── karakter/                               # File karakter 3D/2D terpusat
├── naskah/                                 # Naskah final terverifikasi
├── audio/                                  # File vo.mp3 & hasil timing
└── hasil/                                  # Contact sheet QA & MP4 final
\`\`\`

## Contoh Prompt Pertama Setelah Skill Terpasang

\`\`\`text
Baca skill global-finishing-bayangan-dof-cta, global-3d-bayangan-cahaya, lintas-multiscene-sfx-hook,
dan nalarlab-cerita-nalar-sehari-hari di folder skill proyek ini.
Buatkan 1 konsep dan naskah video animasi 9:16 durasi 60 detik tentang [TOPIK ANDA].
Tahap 1: Tampilkan 5 pilihan hook, draf naskah, dan rencana shot dulu sebelum menulis kode.
\`\`\``,
  },
  {
    slug: '03-rekomendasi-model-ai-dan-hemat-biaya',
    pack_slug: 'core-setup',
    title: '03. Rekomendasi Model AI per Tahap & Strategi Hemat Biaya Produksi',
    summary: 'Panduan memilih model AI paling tepat untuk naskah, coding Three.js/Canvas, review visual QA, serta strategi menekan biaya VO dan render.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Komparasi model terbaru dan panduan hemat biaya',
    is_free_preview: false,
    sort_order: 3,
    markdown_content: `# Rekomendasi Model AI & Strategi Hemat Biaya Produksi

Memilih model yang tepat pada tiap tahap meningkatkan kualitas animasi sekaligus menghemat kuota langganan Anda.

## 1. Pemetaan Model Terbaik per Tahap

| Tahap Produksi | Rekomendasi Utama | Alternatif Hemat | Alasan |
|---|---|---|---|
| **Riset Topik & Penulisan Naskah** | Claude Sonnet / Gemini Pro | Gemini Flash / ChatGPT Plus | Bahasa Indonesia natural, ritme hook tajam, tidak terasa kaku. |
| **Coding Adegan 3D (Three.js) & 2D Canvas** | Claude Sonnet / Opus atau Gemini Pro | Codex (GPT-5 / o3-mini) | Stabil menangani koordinat 3D, geometri prop, dan animasi kamera tanpa banyak bug spasial. |
| **Review Visual Contact Sheet (QA)** | Model Vision (Gemini Pro / Claude Sonnet) | Gemini Flash | Mampu membaca grid contact sheet untuk mendeteksi objek terpotong, melayang, atau teks bertumpuk. |
| **Revisi Ringan & Perbaikan Bug Kecil** | Gemini Flash / Claude Haiku / Codex mini | Model cepat apa saja | Irit kuota untuk ubah warna, posisi teks, atau tempo shot. |

## 2. Strategi Audio Narasi (VO)

1. **Opsi Rp 0 (Latihan & Validasi):**
   - **Rekam suara sendiri** di ruangan tenang, lalu bersihkan noise memakai Adobe Podcast Enhance (gratis) atau Audacity.
   - **\`edge-tts\` (Python)**: suara neural Bahasa Indonesia (\`id-ID-ArdiNeural\` atau \`id-ID-GadisNeural\`) gratis tanpa API key.
2. **Opsi Komersial / Monetisasi:**
   - **ElevenLabs (minimal paket Starter)**: suara ekspresif dan memiliki lisensi komersial.
   - **Hemat Kredit**: kunci naskah dan cek seluruh fakta terlebih dahulu sebelum generate audio. Simpan API key ElevenLabs hanya di file \`.env\`, jangan pernah ditempel di kolom chat AI.

## 3. Sinkronisasi Timestamp Offline (\`faster-whisper\`)

Jangan menebak detik pergantian adegan secara manual. Jalankan \`faster-whisper\` lokal di laptop:
- Biaya: **Rp 0 (100% offline)**.
- Manfaat: menghasilkan timestamp presisi per kata agar kemunculan objek dan pergantian kamera tepat mengikuti narasi.

## 4. Biaya Render = Rp 0 (Lokal di Laptop)

Seluruh animasi dibangun dengan **HTML5 Canvas 2D** dan **Three.js WebGL**, sehingga laptop biasa cukup untuk merender 1080x1920 via headless browser (Chrome/Edge) dan FFmpeg lokal tanpa menyewa cloud GPU.`,
  },
  {
    slug: '04-pipeline-render-audio-qa-dan-upload',
    pack_slug: 'core-setup',
    title: '04. Pipeline Teknis: Render Deterministik 30fps, Contact Sheet QA & Dual Audio',
    summary: 'Standar teknis mengubah adegan HTML/JS menjadi video MP4 9:16 yang tajam, mulus 30fps, bebas bug visual, dan siap upload ke semua platform.',
    doc_type: 'setup_guide',
    version: VERSION_TAG,
    changelog_note: 'Selaras dengan global-3d-qa-render dan global-finishing-bayangan-dof-cta',
    is_free_preview: false,
    sort_order: 4,
    markdown_content: `# Pipeline Render, Contact Sheet QA & Mixing Audio

Setelah agen AI membangun file adegan animasi, ikuti 4 standar ini (selaras dengan skill \`global-3d-qa-render\` dan \`global-finishing-bayangan-dof-cta\`) agar video final tajam dan bebas bug.

## 1. Kontrak Waktu Deterministik (\`window.renderAt(t)\`)

Pastikan setiap adegan menyediakan fungsi global berbasis waktu \`t\` (detik) tanpa \`Math.random()\` dan tanpa \`Date.now()\`:
\`\`\`javascript
window.renderAt = function(timeInSeconds) {
  // Seluruh posisi karakter, kamera, prop, dan partikel
  // dihitung murni dari parameter timeInSeconds
};
\`\`\`
Pendekatan ini menjamin nol frame drop saat render 30fps meskipun laptop sedang menjalankan aplikasi lain, serta memungkinkan render paralel lebih cepat.

## 2. Contact Sheet QA Sebelum Render Penuh

Sebelum merender ribuan frame, minta AI menangkap **1 frame per shot** (atau grid 16 frame merata) lalu periksa 5 hal wajib:
1. Nol karakter atau tangan menembus meja/dinding (anti-clipping).
2. Nol teks subtitle terpotong sisi layar atau tertutup tombol UI di 20% area bawah.
3. Semua objek memiliki bayangan (\`contact shadow\` / shadow map) sehingga terlihat menapak.
4. Latar belakang kaya konteks dan tidak kosong polos.
5. Ekspresi wajah serta prop relevan dengan kata yang sedang diucapkan narator.

## 3. Render Frame-by-Frame ke MP4 via FFmpeg

Gunakan skrip Node.js (Playwright/Puppeteer) untuk memanggil \`window.renderAt(frame / 30)\` lalu gabungkan frame dan audio dengan FFmpeg:
\`\`\`bash
ffmpeg -y -framerate 30 -i frame_%05d.png \\
  -i audio_final.wav \\
  -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \\
  -c:a aac -b:a 192k -shortest output_9x16.mp4
\`\`\`

## 4. Wajib Ekspor 2 Versi Audio

Selalu simpan **2 file MP4** di folder \`hasil/\`:
- **\`video_final.mp4\` (Dengan BGM)**: musik latar lembut (mengecil otomatis saat narasi berbicara) untuk unggahan standar.
- **\`video_final_tanpa_musik.mp4\` (VO + SFX saja)**: untuk memasang musik trending langsung di TikTok/Reels atau mencegah klaim Content ID di YouTube Shorts.

Jaga loudness akhir di kisaran **-16 LUFS** (filter FFmpeg \`loudnorm\`) agar vokal terdengar jernih di speaker HP.`,
  },
];

const SKILL_MAP = [
  {
    folder: 'global-finishing-bayangan-dof-cta',
    pack_slug: 'global-cinema',
    packLabel: 'Global: Fondasi Semua Video',
    title: 'Finishing Sinematik, Bayangan & 2 Versi Audio',
    summary: 'Membuat hasil akhir tampak seperti film: semua objek punya bayangan rapi, latar blur lembut, outro ajakan, dan otomatis mengekspor 2 versi audio (dengan musik & tanpa musik).',
    doc_type: 'global_skill',
    sort_order: 10,
  },
  {
    folder: 'global-3d-bayangan-cahaya',
    pack_slug: 'global-cinema',
    packLabel: 'Global: Fondasi Video 3D',
    title: 'Pencahayaan & Suasana Mood 3D',
    summary: 'Mengatur arah lampu dan bayangan Three.js agar karakter 3D tampak menapak lantai dan suasana siang, sore, atau malam langsung terasa.',
    doc_type: 'global_skill',
    sort_order: 11,
  },
  {
    folder: 'global-3d-gerak-kamera',
    pack_slug: 'global-cinema',
    packLabel: 'Global: Fondasi Video 3D',
    title: 'Gerak Kamera Sinematik Vertikal 9:16',
    summary: 'Panduan sudut dan gerakan kamera film (geser, putar, zoom halus, pindah fokus) agar layar vertikal tidak statis dan kamera tidak menembus tembok.',
    doc_type: 'global_skill',
    sort_order: 12,
  },
  {
    folder: 'global-3d-gerak-karakter',
    pack_slug: 'global-cinema',
    packLabel: 'Global: Fondasi Video 3D',
    title: 'Gerak Karakter 3D Alami (Anti Kaku)',
    summary: 'Membuat karakter berjalan, berlari, berbelok, dan duduk secara natural dengan kedipan mata halus, tanpa terlihat meluncur atau kaku.',
    doc_type: 'global_skill',
    sort_order: 13,
  },
  {
    folder: 'global-3d-fisika-objek',
    pack_slug: 'global-cinema',
    packLabel: 'Global: Fondasi Video 3D',
    title: 'Fisika & Ukuran Prop Objek 3D',
    summary: 'Memastikan roda berputar sesuai laju, benda menapak permukaan, ukuran antar benda masuk akal, dan tulisan di papan tidak terbalik.',
    doc_type: 'global_skill',
    sort_order: 14,
  },
  {
    folder: 'global-3d-qa-render',
    pack_slug: 'global-cinema',
    packLabel: 'Global: Fondasi Video 3D',
    title: 'Cek Error Visual (QA) & Render Cepat',
    summary: 'Standar pengecekan contact sheet sebelum render penuh serta teknik render paralel agar ekspor video 30fps stabil dan cepat.',
    doc_type: 'global_skill',
    sort_order: 15,
  },
  {
    folder: 'lintas-multiscene-sfx-hook',
    pack_slug: 'lintas-akun',
    packLabel: 'Lintas Konten (Lab, Rasa, Tadabbur, Berita)',
    title: 'Tempo Cepat, Efek Suara & Hook Pembuka',
    summary: 'Formula agar penonton betah sampai akhir: pergantian adegan tiap 1-3 detik, benda yang disebut langsung muncul, efek suara pas objek, dan pembuka penahan scroll.',
    doc_type: 'workflow_prompt',
    sort_order: 16,
  },
  {
    folder: 'lintas-absurd-micro-shorts',
    pack_slug: 'lintas-akun',
    packLabel: 'Lintas Konten (Lab, Berita, Tadabbur, Coba Bikin, Gang Senja)',
    title: 'Format Video Singkat Absurd (7-25 Detik)',
    summary: 'Empat pola video super pendek yang hemat kredit suara, cepat diproduksi, dan memancing penonton memutar ulang.',
    doc_type: 'workflow_prompt',
    sort_order: 17,
  },
  {
    folder: 'lintas-mode-taktil-kaca-chibi',
    pack_slug: 'lintas-akun',
    packLabel: 'Lintas Konten (Ruang Tadabbur, Nalar Rasa)',
    title: '3 Gaya Visual Variasi (Taktil, Kaca, Chibi)',
    summary: 'Tiga tampilan alternatif agar feed tidak monoton: gaya objek nyata di meja malam, tipografi huruf kaca, dan animasi chibi 3D cepat.',
    doc_type: 'workflow_prompt',
    sort_order: 18,
  },
  {
    folder: 'nalarlab-drama-3d-standar-minimal',
    pack_slug: 'nalar-lab',
    packLabel: 'Khusus Konten: Nalar Lab (1/2)',
    title: 'Drama 3D Bersambung & Ending Gantung',
    summary: 'Standar membuat cerita drama 3D berseri di atas 1 menit dengan pembuka cuplikan klimaks, latar penuh detail, dan penutup yang memicu rasa penasaran.',
    doc_type: 'account_skill',
    sort_order: 20,
  },
  {
    folder: 'nalarlab-cerita-nalar-sehari-hari',
    pack_slug: 'nalar-lab',
    packLabel: 'Khusus Konten: Nalar Lab (2/2)',
    title: 'Cerita Logika Sehari-hari Gaya Komik 3D',
    summary: 'Formula video 65-75 detik bergaya garis komik 3D untuk menjelaskan fenomena harian secara cepat, ringan, dan dilengkapi belahan X-Ray.',
    doc_type: 'account_skill',
    sort_order: 21,
  },
  {
    folder: 'nalarlab-drama-3d-standar-minimal',
    customFile: 'references/technical-guardrails.md',
    customSlug: 'nalarlab-technical-guardrails',
    pack_slug: 'nalar-lab',
    packLabel: 'Khusus Konten: Nalar Lab (Referensi)',
    title: 'Catatan Teknis Anti-Bug Render 3D',
    summary: 'Daftar pencegahan error teknis Three.js dan WebGL agar hasil render Nalar Lab bebas glitch, bebas flicker, dan konsisten di semua adegan.',
    doc_type: 'account_skill',
    sort_order: 22,
  },
  {
    folder: 'nalarrasa-produksi-stickman-2d',
    pack_slug: 'nalar-rasa',
    packLabel: 'Khusus Konten: Nalar Rasa',
    title: 'Animasi Stickman 2D Hangat & Emosional',
    summary: 'Panduan membuat cerita refleksi diri dan keluarga bergaya stickman 2D yang ringan dirender, dengan pencahayaan hangat dan tipografi bersih.',
    doc_type: 'account_skill',
    sort_order: 30,
  },
  {
    folder: 'ruangtadabbur-produksi-kisah',
    pack_slug: 'ruang-tadabbur',
    packLabel: 'Khusus Konten: Ruang Tadabbur',
    title: 'Kisah Hikmah 3D Visual Tenang (Minim Teks)',
    summary: 'Standar membuat cerita hikmah dan kontemplasi 3D dengan visual tenang tanpa teks berlebihan serta alur produksi hemat kredit suara.',
    doc_type: 'account_skill',
    sort_order: 40,
  },
  {
    folder: 'nalarberita-editorial-3d',
    pack_slug: 'nalar-berita',
    packLabel: 'Khusus Konten: Nalar Berita',
    title: 'Berita & Isu Viral Gaya 3D Semi-Komedi',
    summary: 'Cara mengubah berita ekonomi, teknologi, dan isu terkini menjadi cerita 3D yang santai, menghibur, namun tetap akurat dengan verifikasi lintas sumber.',
    doc_type: 'account_skill',
    sort_order: 50,
  },
  {
    folder: 'cobabikin-absurd-what-if-3d',
    pack_slug: 'coba-bikin',
    packLabel: 'Khusus Konten: Coba Bikin',
    title: 'Eksperimen What-If & Bedah Benda X-Ray 3D',
    summary: 'Formula video sains ringan berawal dari ide ekstrem lucu, dijelaskan lewat 5-6 langkah logis dan visual belahan penampang 3D tanpa istilah rumit.',
    doc_type: 'account_skill',
    sort_order: 60,
  },
  {
    folder: 'gangsenja-cerita-mistis',
    pack_slug: 'gang-senja',
    packLabel: 'Khusus Konten: Gang Senja',
    title: 'Serial Mistis Kampung & Horor Komedi 2.5D',
    summary: 'Panduan membuat cerita mistis hangat bernuansa kampung dengan karakter tetap antar episode, atmosfer malam 2.5D ringan, dan subtitle dua warna.',
    doc_type: 'account_skill',
    sort_order: 70,
  },
  // 25 GAYA ANIMASI (paket-gaya-animasi)
  { folder: 'gaya-anime-cel', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 01: Anime Cel', summary: 'Garis tegas, bayangan 2-3 tingkat, mata ekspresif, dan garis kecepatan. Cocok untuk komedi, drama, atau aksi cepat.', doc_type: 'style_skill', sort_order: 101 },
  { folder: 'gaya-kartun-3d-sinematik', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 02: Kartun 3D Sinematik', summary: 'Proporsi chibi, material lembut, cahaya hangat tiga titik, dan DOF halus. Cocok untuk cerita keluarga, petualangan, dan drama ringan.', doc_type: 'style_skill', sort_order: 102 },
  { folder: 'gaya-sketsa-pensil', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 03: Sketsa Pensil', summary: 'Sketsa pensil di atas kertas dengan garis goyang, arsiran manual, dan bagian terhapus. Cocok untuk komedi dan cerita personal.', doc_type: 'style_skill', sort_order: 103 },
  { folder: 'gaya-kartun-jadul', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 04: Kartun Jadul 1930-an', summary: 'Gaya karet-selang klasik 1930-an dengan mata piringan, grain film, dan gerak membal. Cocok untuk komedi slapstick dan humor nostalgia.', doc_type: 'style_skill', sort_order: 104 },
  { folder: 'gaya-flipbook', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 05: Flipbook Kertas', summary: 'Gambar per halaman dengan efek ibu jari membalik dan goyang kertas. Cocok untuk komedi pendek dan animasi buatan tangan.', doc_type: 'style_skill', sort_order: 105 },
  { folder: 'gaya-lukis-pedesaan', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 06: Lukis Pedesaan', summary: 'Lukisan cat air dan gouache pemandangan desa, sawah, gunung, dan langit hangat. Cocok untuk dongeng, nostalgia, dan kuliner tradisional.', doc_type: 'style_skill', sort_order: 106 },
  { folder: 'gaya-clay-stop-motion', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 07: Clay Stop Motion', summary: 'Plastisin stop motion dengan bentuk organik, tekstur tangan, dan gerak 8-12 fps. Cocok untuk kuliner, prakarya, dan dongeng hangat.', doc_type: 'style_skill', sort_order: 107 },
  { folder: 'gaya-boneka-rajut', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 08: Boneka Rajut', summary: 'Boneka benang rajut dan kain felt dengan tekstur wol, jahitan terlihat, dan gerak lembut. Cocok untuk dongeng anak dan momen hangat.', doc_type: 'style_skill', sort_order: 108 },
  { folder: 'gaya-kertas-guntingan', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 09: Kertas Guntingan', summary: 'Papercraft potongan kertas berlapis dengan bayangan antarlapis dan gerak teater boneka. Cocok untuk prakarya, dongeng, dan kuliner.', doc_type: 'style_skill', sort_order: 109 },
  { folder: 'gaya-origami', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 10: Origami Lipat', summary: 'Dunia kertas terlipat dengan sudut tajam dan animasi melipat. Cocok untuk prakarya, dongeng, dan penjelasan transformasi bentuk.', doc_type: 'style_skill', sort_order: 110 },
  { folder: 'gaya-kardus-bekas', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 11: Kardus Bekas DIY', summary: 'Dunia kardus bekas lengkap dengan lakban, coretan spidol, tekukan, dan gerak kikuk. Cocok untuk DIY, komedi, dan cerita keluarga.', doc_type: 'style_skill', sort_order: 111 },
  { folder: 'gaya-kolase-daun-bunga', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 12: Kolase Daun & Bunga', summary: 'Kolase daun dan bunga kering yang disusun menjadi tokoh dan latar. Cocok untuk dongeng alam, kuliner, dan cerita bernuansa lembut.', doc_type: 'style_skill', sort_order: 112 },
  { folder: 'gaya-dunia-blok', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 13: Dunia Blok Voxel', summary: 'Dunia serba kotak bergaya voxel untuk karakter, benda, dan alam. Cocok untuk menjelaskan sistem, proses, dan materi padat secara visual.', doc_type: 'style_skill', sort_order: 113 },
  { folder: 'gaya-pixel-retro', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 14: Pixel Retro 16-Bit', summary: 'Pixel art ala game 16-bit dengan palet terbatas dan sprite beranimasi. Cocok untuk topik teknologi, game, dan nostalgia.', doc_type: 'style_skill', sort_order: 114 },
  { folder: 'gaya-low-poly', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 15: Low Poly Modern', summary: 'Permukaan faset datar, palet gradien bersih, dan pencahayaan ringan. Cocok untuk teknologi, data, dan produksi rutin cepat.', doc_type: 'style_skill', sort_order: 115 },
  { folder: 'gaya-papan-tulis-kapur', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 16: Papan Tulis Kapur', summary: 'Tulisan dan diagram digambar langsung dengan debu kapur dan penghapus. Cocok untuk menjelaskan rumus, alur, dan materi edukasi padat.', doc_type: 'style_skill', sort_order: 116 },
  { folder: 'gaya-terminal-ascii', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 17: Terminal ASCII', summary: 'Layar terminal hijau/amber dengan seni ASCII, teks bergulir, kursor, dan diagram karakter. Cocok untuk coding, data, dan materi teknis.', doc_type: 'style_skill', sort_order: 117 },
  { folder: 'gaya-buku-pop-up', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 18: Buku Pop-Up', summary: 'Halaman buku terbuka dengan adegan kertas tegak dan tab geser. Cocok untuk cerita rakyat, sejarah, dan dongeng anak.', doc_type: 'style_skill', sort_order: 118 },
  { folder: 'gaya-batik-hidup', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 19: Batik Hidup', summary: 'Motif batik yang bergerak dan membentuk tokoh serta latar. Cocok untuk cerita rakyat, sejarah, dan konten bernuansa budaya Indonesia.', doc_type: 'style_skill', sort_order: 119 },
  { folder: 'gaya-lukisan-gua-purba', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 20: Lukisan Gua Purba', summary: 'Lukisan dinding gua prasejarah dengan pigmen oker, arang, dan cahaya obor. Cocok untuk sejarah awal manusia, asal-usul, dan mitos.', doc_type: 'style_skill', sort_order: 120 },
  { folder: 'gaya-wayang-beber', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 21: Wayang Beber', summary: 'Gulungan lukisan tradisional yang dibeber dan dibaca per adegan. Cocok untuk cerita sejarah dan rakyat berurutan.', doc_type: 'style_skill', sort_order: 121 },
  { folder: 'gaya-kotak-cahaya-kertas', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 22: Kotak Cahaya Kertas', summary: 'Light box paper-cut dengan lapisan kertas disinari dari belakang dan bayangan berlapis. Cocok untuk cerita malam dan potret tokoh.', doc_type: 'style_skill', sort_order: 122 },
  { folder: 'gaya-lukisan-minyak-bergerak', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 23: Lukisan Minyak Bergerak', summary: 'Lukisan cat minyak impasto hidup dengan sapuan kuas terlihat dan gerak berdenyut. Cocok untuk cerita malam dan momen emosional.', doc_type: 'style_skill', sort_order: 123 },
  { folder: 'gaya-wayang-golek', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 24: Wayang Golek', summary: 'Boneka kayu 3D khas Sunda dengan kepala berukir, kain jarik, dan tongkat penggerak. Cocok untuk cerita rakyat, legenda, dan hari besar.', doc_type: 'style_skill', sort_order: 124 },
  { folder: 'gaya-wayang-kulit', pack_slug: 'gaya-animasi', packLabel: '25 Gaya Animasi', title: 'Gaya 25: Wayang Kulit', summary: 'Siluet wayang kulit di balik kelir dengan cahaya blencong dan gerak sendi tongkat. Cocok untuk cerita rakyat, sejarah, dan hari besar.', doc_type: 'style_skill', sort_order: 125 },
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
  console.log('1. Upserting studio_packs (preserving admin-edited lynk_url & youtube_shorts_url)...');
  const { data: existingPacks } = await supabase
    .from('studio_packs')
    .select('slug, lynk_url, youtube_shorts_url');
  const existingMap = new Map((existingPacks || []).map((p) => [p.slug, p]));

  const mergedPacks = STUDIO_PACKS.map((p) => {
    const prev = existingMap.get(p.slug);
    return {
      ...p,
      lynk_url:
        prev?.lynk_url && prev.lynk_url !== 'https://lynk.id/habib.creations'
          ? prev.lynk_url
          : p.lynk_url,
      youtube_shorts_url: prev?.youtube_shorts_url || p.youtube_shorts_url,
    };
  });

  const { error: packErr } = await supabase
    .from('studio_packs')
    .upsert(mergedPacks, { onConflict: 'slug' });
  if (packErr) throw new Error('studio_packs upsert failed: ' + packErr.message);

  console.log('2. Preparing core setup guides (4 docs) + 17 sanitized SKILL.md & reference files...');
  const allDocs = [...CORE_SETUP_GUIDES];
  const missingFiles = [];

  for (const item of SKILL_MAP) {
    const relFile = item.customFile || 'SKILL.md';
    const docSlug = item.customSlug || item.folder;
    const filePath = findSkillFile(SKILLS_SOURCE_DIR, item.folder, relFile);
    if (!filePath) {
      missingFiles.push(`${item.folder}/${relFile}`);
      continue;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const cleanMd = sanitizeSkillMarkdown(raw, {
      slug: docSlug,
      packLabel: item.packLabel,
    });
    allDocs.push({
      slug: docSlug,
      pack_slug: item.pack_slug,
      title: item.title,
      summary: item.summary,
      doc_type: item.doc_type,
      version: VERSION_TAG,
      markdown_content: cleanMd,
      changelog_note: `Sinkronisasi resmi _Publik versi ${VERSION_TAG}`,
      is_free_preview: false,
      sort_order: item.sort_order,
    });
  }

  // FAIL-CLOSED: never overwrite or delete live Supabase docs if any source file is missing
  if (missingFiles.length > 0) {
    throw new Error(
      `ABORTED sync: ${missingFiles.length} skill file(s) missing under ${SKILLS_SOURCE_DIR}:\n  - ${missingFiles.join('\n  - ')}`
    );
  }

  const { error: docErr } = await supabase
    .from('skill_documents')
    .upsert(allDocs, { onConflict: 'slug' });
  if (docErr) throw new Error('skill_documents upsert failed: ' + docErr.message);

  // Clean up deprecated old skill slugs from v1.0 so portal stays clean with zero duplicates
  const validSlugs = new Set(allDocs.map((d) => d.slug));
  const { data: allDbDocs } = await supabase.from('skill_documents').select('id, slug');
  const staleIds = (allDbDocs || []).filter((d) => !validSlugs.has(d.slug)).map((d) => d.id);
  if (staleIds.length > 0) {
    await supabase.from('skill_documents').delete().in('id', staleIds);
    console.log(`   Cleaned up ${staleIds.length} renamed legacy skill slugs.`);
  }
  console.log(`   Synced ${allDocs.length} skill documents.`);

  console.log(`3. Recording ${VERSION_TAG} changelog if not yet present...`);
  const { data: existingVer } = await supabase
    .from('skill_changelogs')
    .select('id')
    .eq('version', VERSION_TAG)
    .maybeSingle();
  if (!existingVer) {
    const { error: clErr } = await supabase.from('skill_changelogs').insert([
      {
        version: VERSION_TAG,
        pack_slug: 'all',
        title: `Pembaruan ${VERSION_TAG}: Rilis 25 SKILL.md Gaya Animasi + 23 Video Contoh Interaktif`,
        notes: 'Menambahkan seluruh 25 file SKILL.md dari paket-gaya-animasi lengkap dengan 23 video demo vertikal 9:16 yang langsung bisa diputar pada carousel studio dan portal member.',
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
