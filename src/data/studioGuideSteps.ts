export interface GuidePromptBox {
  label: string;
  targetTool: string;
  text: string;
}

export interface SevenStepItem {
  num: number;
  title: string;
  shortDesc: string;
  summary: string;
  tip: string;
  mistake?: string;
  prompts: GuidePromptBox[];
  checklist: string[];
}

export interface AccountGalleryFrame {
  src: string;
  videoSrc?: string;
  label: string;
  skillSlug?: string;
}

export interface AccountStyleGuideMeta {
  slug: string;
  name: string;
  handle: string;
  shortTag: string;
  engine: string;
  renderLoad: 'Ringan' | 'Sedang' | 'Padat';
  bestFor: string;
  cover: string;
  videoSrc: string;
  galleryFrames: AccountGalleryFrame[];
  accent: string;
  accountSkillSlugs: string[];
  lintasSkillSlugs: string[];
  globalScope: 'all6' | 'finishingOnly';
  starterPrompt: string;
}

export const SEVEN_STEPS: SevenStepItem[] = [
  {
    num: 1,
    title: 'Tentukan Gaya Video & Kunci gaya.md',
    shortDesc: 'Pilih salah satu dari 6 Style BEACODE atau bongkar pola video referensi jadi angka terukur.',
    summary:
      'Gaya visual menentukan bentuk karakter, palet warna, gerak kamera, kecepatan narasi, sampai lama render. Patokan penting: jika ingin upload rutin tiap hari, pilih gaya yang ringan dirender (2D atau low-poly 3D), dan satu akun sebaiknya konsisten memakai satu gaya utama.',
    tip: 'Jangan langsung menyuruh AI "bikinkan video seperti ini". Minta AI membongkar durasi, rasio 9:16, fps, kecepatan kata per menit, dan rata-rata detik per shot terlebih dahulu, lalu simpan sebagai gaya.md agar dibaca ulang di setiap video.',
    mistake: 'Langsung meminta render tanpa menyimpan gaya.md membuat setiap episode berubah warna, tempo, dan ukuran subtitle.',
    prompts: [
      {
        label: 'Opsi A · Bongkar Video Referensi',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Ini video referensi gaya yang ingin saya pelajari polanya (file saya taruh di referensi/).
Bongkar dulu sebelum membuat apa pun:
- durasi, rasio, fps, dan kecepatan narasi (kata per menit)
- rata-rata detik per shot dan pola pergantian kamera
- gaya visual, warna dominan, gaya subtitle, dan pola naskah awal-akhir
Tampilkan contact sheet frame-nya agar terlihat jelas, lalu simpan ringkasannya ke gaya.md.`,
      },
      {
        label: 'Opsi B · Pakai Salah Satu Style BEACODE',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Baca skill [NAMA_SKILL_AKUN, misal: nalarlab-cerita-nalar-sehari-hari] dan skill global yang relevan di folder .agents/skills/.
Saya ingin membuat video animasi vertikal 9:16 durasi 45-60 detik tentang [TOPIK ANDA].
Rangkum aturan gaya, palet warna, tempo shot, dan pola naskah ke file gaya.md di folder proyek. Tampilkan dulu sebelum lanjut.`,
      },
    ],
    checklist: [
      'Sudah menentukan 1 gaya utama (dari 6 Style BEACODE atau hasil bongkar referensi).',
      'Angka teknis jelas: rasio 9:16, fps (24/30fps), dan tempo shot.',
      'Ringkasan sudah tersimpan di file gaya.md pada folder proyek.',
    ],
  },
  {
    num: 2,
    title: 'Buat Karakter & Kunci Warna HEX',
    shortDesc: 'Desain karakter dibuat satu kali di ChatGPT / Gemini, lalu dipakai berulang di semua episode.',
    summary:
      'Karakter yang mudah diingat punya 5 syarat: peran & sifat jelas (menentukan ekspresi), siluet berbeda jauh satu sama lain, satu ciri khas yang terlihat walau kecil di layar HP, turnaround sheet bersih (4 pose + 4 ekspresi, tanpa teks/logo), dan daftar kode warna HEX per bagian badan.',
    tip: 'Kerjakan karakter ke-1 dan ke-2 di satu chat yang sama agar pencahayaan, proporsi, dan gaya gambarnya benar-benar satu dunia.',
    mistake: 'Membiarkan ada teks atau watermark di sheet, atau kode warna HEX bentrok antar bagian badan.',
    prompts: [
      {
        label: '2.1 · Konsep 2 Karakter Original',
        targetTool: 'ChatGPT / Gemini',
        text: `Saya ingin membuat seri video animasi pendek tentang [TOPIK ANDA].
Butuh 2 karakter maskot original yang mudah dikenali:
1) [PERAN KARAKTER 1], sifatnya [SIFAT]
2) [PERAN KARAKTER 2], sifatnya [SIFAT]
Untuk masing-masing berikan:
- nama panggilan singkat
- bentuk badan dengan siluet berbeda jauh satu sama lain
- 3 warna utama dalam kode HEX
- 1 ciri khas visual yang tetap terlihat walau kecil di layar HP
- 4 ekspresi wajah yang paling sering dipakai
Gaya: [3D low-poly mulus chibi / 2D datar garis tegas].`,
      },
      {
        label: '2.2 · Turnaround Sheet Bersih (Simpan ke assets/)',
        targetTool: 'ChatGPT / Gemini',
        text: `Buat CHARACTER TURNAROUND SHEET untuk karakter "[NAMA]":
[deskripsi bentuk badan, kepala, wajah, aksesori, tangan, kaki].
Warna: [daftar warna + kode HEX].
Layout: baris atas 4 pose (depan, 3/4, samping, belakang), baris bawah 4 ekspresi ([EKSPRESI 1], [EKSPRESI 2], [EKSPRESI 3], [EKSPRESI 4]).
Background polos. Tanpa teks, tanpa angka, tanpa logo.`,
      },
    ],
    checklist: [
      'Turnaround sheet bersih (4 pose + 4 ekspresi, bebas teks & logo) tersimpan di assets/.',
      'Daftar warna final dalam kode HEX sudah dicek dan tidak ada kode bertentangan.',
    ],
  },
  {
    num: 3,
    title: 'Ubah Karakter Jadi 3D / 2D Lewat Kode (karakter.md)',
    shortDesc: 'Bangun 1 file karakter terpusat agar wajah dan warna tidak pernah berubah-ubah antar adegan.',
    summary:
      'Rahasia animasi AI yang konsisten adalah mendefinisikan karakter sekali di file khusus (misal karakter/karakter.js untuk Three.js 3D atau SVG/Canvas untuk 2D), lengkap dengan fungsi ganti ekspresi dan pose. Semua adegan memanggil file yang sama, tidak menggambar ulang dari nol.',
    tip: 'Selalu akhiri prompt dengan kalimat "Kalau ada yang kurang jelas dari gambar, tanya dulu" agar AI tidak menebak proporsi atau warna.',
    mistake: 'Membuat ulang bentuk karakter langsung di dalam tiap file adegan, sehingga wajah dan warna berubah di setiap shot.',
    prompts: [
      {
        label: 'Bangun Karakter 3D (Three.js) + Viewer',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Saya lampirkan turnaround sheet di assets/[nama_sheet.png].
Bangun ulang menjadi karakter 3D low-poly mulus (Three.js) di folder karakter/ dengan proporsi dan warna HEX persis:
[TEMPEL DAFTAR HEX]
- ekspresi bisa diganti lewat fungsi setExpression(...)
- ada gerak idle halus dan kedip mata acak
Tampilkan di viewer HTML bersebelahan dengan sheet asli agar bisa saya putar dan cek.
Setelah oke, simpan aturannya ke karakter.md. Kalau ada yang kurang jelas, tanya dulu.`,
      },
      {
        label: 'Revisi Karakter dengan Bahasa Sehari-hari',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `[NAMA] matanya kurang besar dan badannya terlalu kaku.
Buat sedikit lebih bulat dan ekspresif, lalu tampilkan gambar before dan after-nya.`,
      },
    ],
    checklist: [
      'File karakter terpusat sudah jadi di folder karakter/ dan dicek lewat contact sheet pose/ekspresi.',
      'Aturan nama fungsi ekspresi & warna HEX sudah tercatat di karakter.md.',
    ],
  },
  {
    num: 4,
    title: 'Tulis Naskah 40-60 Detik, Hook & Cek Fakta',
    shortDesc: 'Visual menahan scroll; naskah yang rapat dan akurat menahan penonton sampai detik terakhir.',
    summary:
      'Gunakan pola yang terbukti menahan retensi: Hook 5 detik pertama (situasi nyata + pemicu rasa penasaran) -> kalimat jembatan singkat -> 3-4 langkah penjelasan dengan analogi sehari-hari -> penutup yang membalik anggapan. Pilih 1 dari 6 format cerita: Bahasa Bayi, Kita Bongkar, Eskalasi Absurd, Waspada Modus, Mitos vs Fakta, atau Sejarah Singkat.',
    tip: 'Kunci naskah dan cek ulang seluruh angka/fakta SEBELUM membuat suara. Satu angka salah berarti harus generate ulang audio dan membuang kuota kredit.',
    mistake: 'Langsung membuat audio dari draf pertama tanpa verifikasi klaim fakta dan tanpa menghitung durasi kata (target 100-110 kata untuk 40 detik, atau 150-170 kata untuk 60 detik).',
    prompts: [
      {
        label: 'Tulis Naskah + 5 Alternatif Hook',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Baca gaya.md dan skill akun yang aktif.
Tulis naskah narasi [40 / 60] detik tentang [TOPIK ANDA] dengan format [Kita Bongkar / Mitos vs Fakta / Eskalasi Absurd / Sejarah Singkat].
Sertakan 5 alternatif hook pembuka (maksimal 12 kata per hook, tanpa salam pembuka).
Sertakan cek fakta untuk setiap klaim angka atau mekanisme.
Tampilkan naskahnya dulu, jangan lanjut sebelum saya setujui.`,
      },
    ],
    checklist: [
      'Hook langsung masuk di 2-3 detik pertama tanpa basa-basi salam pembuka.',
      'Seluruh klaim angka dan fakta sudah diperiksa ulang dan disetujui.',
      'Naskah final tersimpan rapi di folder naskah/.',
    ],
  },
  {
    num: 5,
    title: 'Buat Suara Narasi & Timing Kata',
    shortDesc: 'Gunakan ElevenLabs untuk monetisasi komersial, atau edge-tts / suara sendiri untuk latihan gratis.',
    summary:
      'Suara menentukan setengah kualitas video. Untuk latihan gratis, pakai edge-tts + Whisper lokal (0 kredit). Untuk konten monetisasi komersial, gunakan ElevenLabs minimal paket Starter atau rekaman suara sendiri. Setelah audio jadi, ekstrak timestamp per kata agar pergantian adegan terkunci presisi ke kalimat.',
    tip: 'Simpan API key ElevenLabs HANYA di file .env (dan masukkan .env ke .gitignore). Jangan pernah menempel API key di kotak chat AI.',
    mistake: 'Kena Error 402 pada ElevenLabs gratis saat memanggil Voice Library via API. Solusinya: generate langsung di web ElevenLabs, unduh MP3 ke audio/vo.mp3, lalu suruh AI membaca file MP3 tersebut.',
    prompts: [
      {
        label: 'Opsi Gratis (edge-tts + Whisper Timing)',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Baca naskah final di naskah/naskah.md.
Buat audio narasi pakai edge-tts suara Indonesia yang natural, simpan ke audio/vo.mp3.
Sesuaikan tempo bicara dengan gaya.md, lalu ekstrak timing per kata memakai faster-whisper agar siap dikunci ke storyboard.`,
      },
      {
        label: 'Pakai File MP3 Sendiri / Unduhan ElevenLabs',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `File narasi final sudah saya simpan di audio/vo.mp3.
Ekstrak timing tiap kata dan kalimatnya, lalu cek apakah total durasinya sesuai target [40 / 60] detik.`,
      },
    ],
    checklist: [
      'File audio/vo.mp3 jelas, durasi sesuai target, dan tidak ada kata salah ucap.',
      'Timing per kalimat/kata sudah terekstrak untuk mengunci durasi tiap shot.',
      'API key aman di .env (tidak pernah ditempel di chat).',
    ],
  },
  {
    num: 6,
    title: 'Storyboard 1 Frame per Shot (Cek Sebelum Render)',
    shortDesc: 'Kunci setiap shot ke satu kalimat narasi dan periksa tampilan contact sheet sebelum full render.',
    summary:
      'Satu gambar storyboard dirender dalam hitungan detik, sedangkan render video penuh memakan beberapa menit. Seluruh koreksi posisi kamera, ukuran label, ekspresi karakter, dan ruang aman subtitle wajib diselesaikan pada tahap ini.',
    tip: 'Pastikan bagian bawah 20% layar (zona tombol TikTok/Reels/Shorts) bersih dari teks penting dan objek utama.',
    mistake: 'Langsung render 1.200+ frame tanpa melihat contact sheet storyboard terlebih dahulu.',
    prompts: [
      {
        label: 'Bangun Storyboard & Contact Sheet QA',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Baca gaya.md, karakter.md, naskah/naskah.md, dan timing audio/vo.mp3.
Bangun seluruh adegan mengikuti aturan skill yang aktif. Kunci setiap shot tepat ke kalimat narasi.
Sebelum render penuh, tampilkan contact sheet 1 frame per shot dan cek 4 hal:
1. Ada objek menutupi area subtitle?
2. Kamera terlalu dekat/jauh atau menembus dinding?
3. Label teks terbaca jelas di layar HP?
4. Ekspresi karakter sesuai emosi kalimat?`,
      },
    ],
    checklist: [
      'Contact sheet seluruh shot sudah diperiksa secara visual.',
      'Tidak ada teks terpotong, karakter melayang, atau kamera menembus objek.',
    ],
  },
  {
    num: 7,
    title: 'Render Full 2 Versi (Dengan Musik & Tanpa Musik)',
    shortDesc: 'Gabungkan visual 30fps, VO, subtitle, SFX per objek, dan BGM yang otomatis mengecil saat narasi.',
    summary:
      'Setelah storyboard disetujui, jalankan render paralel ke MP4 1080x1920 (9:16). Biasakan mengekspor 2 versi sekaligus: versi lengkap dengan musik latar yang lembut (ducking saat narasi bicara) dan versi _tanpa_musik (VO + SFX saja) agar fleksibel dipasang trending sound di TikTok/Reels atau aman klaim musik di YouTube.',
    tip: 'Minta AI mengambil 6 frame acak dari video MP4 final (awal, tengah, akhir, 3 momen kunci) untuk validasi akhir sebelum Anda tonton penuh.',
    prompts: [
      {
        label: 'Render Final 2 Versi + QA 6 Frame',
        targetTool: 'Claude Code / Antigravity / Codex',
        text: `Storyboard sudah disetujui. Render penuh 1080x1920 mengikuti skill global-3d-qa-render dan global-finishing-bayangan-dof-cta.
Gabungkan dengan audio/vo.mp3, subtitle rapi dengan kata kunci ditebalkan, SFX per aksi objek, dan musik pelan yang mengecil saat narasi.
Ekspor 2 file di folder hasil/:
1) video_final.mp4 (lengkap dengan musik)
2) video_final_tanpa_musik.mp4 (VO + SFX saja)
Ambil 6 frame pemeriksaan akhir dan laporkan jika ada yang janggal.`,
      },
    ],
    checklist: [
      'Dua versi file (video_final.mp4 & video_final_tanpa_musik.mp4) tersimpan di hasil/.',
      'Sudah ditonton dari detik 0 sampai akhir: suara jelas, subtitle terbaca, dan karakter konsisten.',
    ],
  },
];

export const ACCOUNT_STYLE_GUIDES: AccountStyleGuideMeta[] = [
  {
    slug: 'nalar-lab',
    name: 'Nalar Lab',
    handle: '@nalar.lab_',
    shortTag: 'Drama 3D & Sains Harian',
    engine: 'Three.js 3D + Comic-Ink Stroke',
    renderLoad: 'Sedang',
    bestFor: 'Drama 3D bersambung, cerita logika sehari-hari, edukasi teknologi & fenomena sains',
    cover: '/images/studio/real/nalar_lab_drama.jpg',
    videoSrc: '/videos/studio/nalar_lab_drama.mp4',
    galleryFrames: [
      { src: '/images/studio/real/nalar_lab_drama.jpg', videoSrc: '/videos/studio/nalar_lab_drama.mp4', label: 'Drama 3D Bersambung', skillSlug: 'nalarlab-drama-3d-standar-minimal' },
      { src: '/images/studio/real/nalar_lab_cerita.jpg', videoSrc: '/videos/studio/nalar_lab_cerita.mp4', label: 'Cerita Nalar Sehari-Hari', skillSlug: 'nalarlab-cerita-nalar-sehari-hari' },
      { src: '/images/studio/real/nalar_lab_absurd.jpg', videoSrc: '/videos/studio/nalar_lab_absurd.mp4', label: 'Micro-Shorts Absurd', skillSlug: 'lintas-absurd-micro-shorts' },
    ],
    accent: '#E65B1B',
    accountSkillSlugs: [
      'nalarlab-drama-3d-standar-minimal',
      'nalarlab-cerita-nalar-sehari-hari',
      'nalarlab-technical-guardrails',
    ],
    lintasSkillSlugs: ['lintas-multiscene-sfx-hook', 'lintas-absurd-micro-shorts'],
    globalScope: 'all6',
    starterPrompt: `Aktifkan skill nalarlab-cerita-nalar-sehari-hari (atau nalarlab-drama-3d-standar-minimal), lintas-multiscene-sfx-hook, dan 6 skill global-3d di .agents/skills/.
Buat konsep & naskah 60 detik bergaya @nalar.lab_ (3D Comic-Stroke) tentang [TOPIK ANDA].
Tampilkan hook, naskah, dan rencana shot dulu sebelum masuk tahap audio dan storyboard.`,
  },
  {
    slug: 'nalar-rasa',
    name: 'Nalar Rasa',
    handle: '@nalar.rasa_',
    shortTag: 'Stickman 2D Emosi',
    engine: 'HTML5 Canvas 2D Letterbox (Tanpa Three.js)',
    renderLoad: 'Ringan',
    bestFor: 'Slice-of-life keluarga, refleksi diri, mindset tenang, & micro-metaphor hemat render',
    cover: '/images/studio/real/nalar_rasa_main.jpg',
    videoSrc: '/videos/studio/nalar_rasa_main.mp4',
    galleryFrames: [
      { src: '/images/studio/real/nalar_rasa_main.jpg', videoSrc: '/videos/studio/nalar_rasa_main.mp4', label: 'Metafora 2D Hangat', skillSlug: 'nalarrasa-produksi-stickman-2d' },
      { src: '/images/studio/real/nalar_rasa_scene.jpg', videoSrc: '/videos/studio/nalar_rasa_main.mp4', label: 'Storytelling Letterbox', skillSlug: 'nalarrasa-produksi-stickman-2d' },
    ],
    accent: '#2563EB',
    accountSkillSlugs: ['nalarrasa-produksi-stickman-2d'],
    lintasSkillSlugs: ['lintas-multiscene-sfx-hook', 'lintas-mode-taktil-kaca-chibi'],
    globalScope: 'finishingOnly',
    starterPrompt: `Aktifkan skill nalarrasa-produksi-stickman-2d, lintas-mode-taktil-kaca-chibi, dan global-finishing-bayangan-dof-cta di .agents/skills/.
Buat konsep & naskah 45 detik bergaya @nalar.rasa_ (2D hangat & metafora visual) tentang [TOPIK ANDA].
Tampilkan naskah dan rencana 3-4 adegan dulu sebelum lanjut.`,
  },
  {
    slug: 'ruang-tadabbur',
    name: 'Ruang Tadabbur',
    handle: '@ruang.tadabbur_',
    shortTag: 'Kisah Hikmah & X-Ray',
    engine: 'Three.js 3D + 3 Mode Variasi (Taktil/Kaca/Chibi)',
    renderLoad: 'Sedang',
    bestFor: 'Kisah hikmah, kontemplasi visual tenang tanpa teks berlebihan, dan variasi 3 mode kreatif',
    cover: '/images/studio/real/ruang_tadabbur_main.jpg',
    videoSrc: '/videos/studio/ruang_tadabbur_main.mp4',
    galleryFrames: [
      { src: '/images/studio/real/ruang_tadabbur_main.jpg', videoSrc: '/videos/studio/ruang_tadabbur_main.mp4', label: 'Kisah Visual Hangat', skillSlug: 'ruangtadabbur-produksi-kisah' },
      { src: '/images/studio/real/ruang_tadabbur_xray.jpg', videoSrc: '/videos/studio/ruang_tadabbur_xray.mp4', label: 'Metafora Akar X-Ray', skillSlug: 'lintas-mode-taktil-kaca-chibi' },
    ],
    accent: '#10B981',
    accountSkillSlugs: ['ruangtadabbur-produksi-kisah'],
    lintasSkillSlugs: [
      'lintas-multiscene-sfx-hook',
      'lintas-absurd-micro-shorts',
      'lintas-mode-taktil-kaca-chibi',
    ],
    globalScope: 'all6',
    starterPrompt: `Aktifkan skill ruangtadabbur-produksi-kisah, lintas-mode-taktil-kaca-chibi, dan 6 skill global-3d di .agents/skills/.
Buat konsep kisah hikmah 50 detik bergaya @ruang.tadabbur_ (Pure Visual Storyteller, minim teks di layar) tentang [TOPIK ANDA].
Tampilkan naskah dan pilihan mode visualnya dulu sebelum lanjut.`,
  },
  {
    slug: 'nalar-berita',
    name: 'Nalar Berita',
    handle: '@nalar.berita_',
    shortTag: 'Editorial Berita 3D',
    engine: 'Three.js 3D Editorial Semi-Meme',
    renderLoad: 'Sedang',
    bestFor: 'Berita viral, kebijakan ekonomi/dompet warga, dan geopolitik tech yang dicerna santai',
    cover: '/images/studio/real/nalar_berita_main.jpg',
    videoSrc: '/videos/studio/nalar_berita_main.mp4',
    galleryFrames: [
      { src: '/images/studio/real/nalar_berita_main.jpg', videoSrc: '/videos/studio/nalar_berita_main.mp4', label: 'Editorial 3D Isu RI', skillSlug: 'nalarberita-editorial-3d' },
      { src: '/images/studio/real/nalar_berita_fire.jpg', videoSrc: '/videos/studio/nalar_berita_fire.mp4', label: 'Simulasi Fenomena Viral', skillSlug: 'nalarberita-editorial-3d' },
    ],
    accent: '#7C3AED',
    accountSkillSlugs: ['nalarberita-editorial-3d'],
    lintasSkillSlugs: ['lintas-multiscene-sfx-hook', 'lintas-absurd-micro-shorts'],
    globalScope: 'all6',
    starterPrompt: `Aktifkan skill nalarberita-editorial-3d, lintas-multiscene-sfx-hook, dan 6 skill global-3d di .agents/skills/.
Bongkar isu/berita berikut menjadi naskah 60 detik bergaya @nalar.berita_ (3D santai, tajam, terverifikasi lintas sumber): [TOPIK BERITA].
Tampilkan cek fakta dan draf naskah dulu sebelum lanjut.`,
  },
  {
    slug: 'coba-bikin',
    name: 'Coba Bikin',
    handle: '@cobabikin.id',
    shortTag: 'What-If Absurd 3D',
    engine: 'Three.js 3D X-Ray Cutaway & Chibi',
    renderLoad: 'Padat',
    bestFor: 'Eksperimen "Bagaimana Jika (What-If)" absurd, bedah cara kerja mesin/benda, & sains ringan',
    cover: '/images/studio/real/coba_bikin_main.jpg',
    videoSrc: '/videos/studio/coba_bikin_main.mp4',
    galleryFrames: [
      { src: '/images/studio/real/coba_bikin_main.jpg', videoSrc: '/videos/studio/coba_bikin_main.mp4', label: 'Eskalasi What-If Absurd', skillSlug: 'cobabikin-absurd-what-if-3d' },
      { src: '/images/studio/real/coba_bikin_hero.jpg', videoSrc: '/videos/studio/coba_bikin_main.mp4', label: 'Aksi Karakter Anime 3D', skillSlug: 'cobabikin-absurd-what-if-3d' },
    ],
    accent: '#0891B2',
    accountSkillSlugs: ['cobabikin-absurd-what-if-3d'],
    lintasSkillSlugs: ['lintas-absurd-micro-shorts'],
    globalScope: 'all6',
    starterPrompt: `Aktifkan skill cobabikin-absurd-what-if-3d dan 6 skill global-3d di .agents/skills/.
Buat konsep & naskah 50 detik bergaya @cobabikin.id (Hook What-If + 5 tangga sebab-akibat + visual belahan 3D X-Ray Cutaway) tentang [TOPIK BENDA/SAINS].
Tampilkan naskah dan rencana visual cutaway dulu sebelum lanjut.`,
  },
  {
    slug: 'gang-senja',
    name: 'Gang Senja',
    handle: '@gangsenja.id',
    shortTag: 'Horor-Mistis 2.5D',
    engine: 'Canvas 2.5D Atmosfer Malam & Double-Exposure',
    renderLoad: 'Ringan',
    bestFor: 'Cerita mistis kampung yang hangat, horor-komedi deadpan, & serial karakter tetap',
    cover: '/images/studio/real/gang_senja_main.jpg',
    videoSrc: '/videos/studio/gang_senja_main.mp4',
    galleryFrames: [
      { src: '/images/studio/real/gang_senja_main.jpg', videoSrc: '/videos/studio/gang_senja_main.mp4', label: 'Atmosfer Bokeh 2.5D', skillSlug: 'gangsenja-cerita-mistis' },
      { src: '/images/studio/real/gang_senja_night.jpg', videoSrc: '/videos/studio/gang_senja_main.mp4', label: 'Adegan Malam Kampung', skillSlug: 'gangsenja-cerita-mistis' },
    ],
    accent: '#DC2626',
    accountSkillSlugs: ['gangsenja-cerita-mistis'],
    lintasSkillSlugs: ['lintas-absurd-micro-shorts'],
    globalScope: 'finishingOnly',
    starterPrompt: `Aktifkan skill gangsenja-cerita-mistis, lintas-absurd-micro-shorts, dan global-finishing-bayangan-dof-cta di .agents/skills/.
Buat konsep & naskah 55 detik bergaya @gangsenja.id (2.5D: pilih mistis-haru / horor koplak deadpan / tongkrongan warung) tentang [TOPIK CERITA].
Tampilkan draf naskah dan rencana efek atmosfer malam dulu sebelum lanjut.`,
  },
];

export const ACCOUNT_HANDLE_MAP: Record<string, string> = Object.fromEntries(
  ACCOUNT_STYLE_GUIDES.map((st) => [st.slug, st.handle])
);

export const SKILL_PREVIEW_IMAGES: Record<
  string,
  { src: string; videoSrc?: string; caption: string; handle?: string }
> = {
  'nalarlab-drama-3d-standar-minimal': {
    src: '/images/studio/real/nalar_lab_drama.jpg',
    videoSrc: '/videos/studio/nalar_lab_drama.mp4',
    caption: 'Cuplikan Drama 3D @nalar.lab_',
    handle: '@nalar.lab_',
  },
  'nalarlab-cerita-nalar-sehari-hari': {
    src: '/images/studio/real/nalar_lab_cerita.jpg',
    videoSrc: '/videos/studio/nalar_lab_cerita.mp4',
    caption: 'Cuplikan Sains Harian @nalar.lab_',
    handle: '@nalar.lab_',
  },
  'nalarlab-technical-guardrails': {
    src: '/images/studio/real/nalar_lab_drama.jpg',
    videoSrc: '/videos/studio/nalar_lab_drama.mp4',
    caption: 'Guardrails Anti-Bug @nalar.lab_',
    handle: '@nalar.lab_',
  },
  'nalarrasa-produksi-stickman-2d': {
    src: '/images/studio/real/nalar_rasa_main.jpg',
    videoSrc: '/videos/studio/nalar_rasa_main.mp4',
    caption: 'Cuplikan Stickman 2D @nalar.rasa_',
    handle: '@nalar.rasa_',
  },
  'ruangtadabbur-produksi-kisah': {
    src: '/images/studio/real/ruang_tadabbur_main.jpg',
    videoSrc: '/videos/studio/ruang_tadabbur_main.mp4',
    caption: 'Cuplikan Kisah Visual @ruang.tadabbur_',
    handle: '@ruang.tadabbur_',
  },
  'nalarberita-editorial-3d': {
    src: '/images/studio/real/nalar_berita_main.jpg',
    videoSrc: '/videos/studio/nalar_berita_main.mp4',
    caption: 'Cuplikan Editorial 3D @nalar.berita_',
    handle: '@nalar.berita_',
  },
  'cobabikin-absurd-what-if-3d': {
    src: '/images/studio/real/coba_bikin_main.jpg',
    videoSrc: '/videos/studio/coba_bikin_main.mp4',
    caption: 'Cuplikan What-If 3D @cobabikin.id',
    handle: '@cobabikin.id',
  },
  'gangsenja-cerita-mistis': {
    src: '/images/studio/real/gang_senja_main.jpg',
    videoSrc: '/videos/studio/gang_senja_main.mp4',
    caption: 'Cuplikan Horor-Mistis 2.5D @gangsenja.id',
    handle: '@gangsenja.id',
  },
  'lintas-absurd-micro-shorts': {
    src: '/images/studio/real/nalar_lab_absurd.jpg',
    videoSrc: '/videos/studio/nalar_lab_absurd.mp4',
    caption: 'Cuplikan Micro-Shorts Absurd @nalar.lab_',
    handle: '@nalar.lab_',
  },
  'lintas-mode-taktil-kaca-chibi': {
    src: '/images/studio/real/ruang_tadabbur_xray.jpg',
    videoSrc: '/videos/studio/ruang_tadabbur_xray.mp4',
    caption: 'Cuplikan Mode Variasi @ruang.tadabbur_',
    handle: '@ruang.tadabbur_',
  },
  'lintas-multiscene-sfx-hook': {
    src: '/images/studio/real/nalar_berita_fire.jpg',
    videoSrc: '/videos/studio/nalar_berita_fire.mp4',
    caption: 'Cuplikan Multi-Scene Cepat @nalar.berita_',
    handle: '@nalar.berita_',
  },
};

export const COMMON_ERRORS = [
  {
    error: 'Akses internet / API ditolak di agent cloud',
    cause: 'Mode cloud membatasi domain eksternal yang boleh dihubungi.',
    fix: 'Tambahkan domain tujuan (mis. api.elevenlabs.io) di pengaturan Network Access atau jalankan langsung di terminal lokal.',
  },
  {
    error: 'Error 402 saat memanggil ElevenLabs API',
    cause: 'Paket gratis ElevenLabs tidak mengizinkan akses Voice Library lewat API.',
    fix: 'Generate suara langsung di website ElevenLabs, unduh file MP3 ke folder audio/vo.mp3, lalu arahkan AI memakai file lokal tersebut.',
  },
  {
    error: 'Render macet atau berhenti di tengah jalan',
    cause: 'Terlalu banyak frame/efek berat dirender dalam satu proses sekaligus.',
    fix: 'Minta AI merender per bagian (chunk) atau uji dulu pada durasi 5 detik sebelum merender video utuh.',
  },
  {
    error: 'Wajah / warna karakter berubah antar adegan',
    cause: 'AI menggambar ulang bentuk karakter di file adegan terpisah.',
    fix: 'Pastikan seluruh adegan mengimpor 1 file karakter yang sama dari folder karakter/ dan merujuk kode HEX di karakter.md.',
  },
  {
    error: 'Gambar tidak sinkron dengan suara narasi',
    cause: 'Durasi shot ditebak manual, tidak dikunci ke timestamp kalimat.',
    fix: 'Jalankan ekstraksi timestamp per kata (Whisper), lalu ikat start/end tiap shot ke detik kalimat yang sesuai.',
  },
  {
    error: 'AI mulai lupa aturan gaya di tengah jalan',
    cause: 'Riwayat chat dalam 1 sesi sudah terlalu panjang.',
    fix: 'Buka sesi baru, lalu suruh AI membaca ulang gaya.md, karakter.md, dan file SKILL.md di folder proyek.',
  },
];

export const LINTAS_ACCOUNTS_MAP: Record<string, string[]> = {
  'lintas-multiscene-sfx-hook': ['@nalar.lab_', '@nalar.rasa_', '@ruang.tadabbur_', '@nalar.berita_'],
  'lintas-absurd-micro-shorts': ['@nalar.lab_', '@nalar.berita_', '@ruang.tadabbur_', '@cobabikin.id', '@gangsenja.id'],
  'lintas-mode-taktil-kaca-chibi': ['@ruang.tadabbur_', '@nalar.rasa_'],
};

export interface Style25Item {
  num: string;
  name: string;
  category: '3D & Miniatur' | '2D & Ilustrasi' | 'Retro & Unik' | 'Edukasi & Teknis';
  bestFor: string;
  gradient: string;
  status: 'ongoing' | 'ready';
  skillSlug?: string;
  youtubeId?: string;
}

export const ANIMATION_25_STYLES: Style25Item[] = [
  { num: '01', name: 'Anime Garis Tegas', category: '2D & Ilustrasi', bestFor: 'Aksi cepat, komedi ekspresif, cerita anak muda', gradient: 'from-amber-500 via-orange-500 to-rose-600', status: 'ongoing' },
  { num: '02', name: 'Kartun 3D Sinematik', category: '3D & Miniatur', bestFor: 'Serial karakter, drama sehari-hari, edukasi populer', gradient: 'from-orange-500 via-amber-600 to-stone-900', status: 'ongoing' },
  { num: '03', name: 'Lukis Pedesaan Hangat', category: '2D & Ilustrasi', bestFor: 'Cerita tenang, kisah hikmah, nostalgia kampung', gradient: 'from-sky-400 via-emerald-500 to-lime-700', status: 'ongoing' },
  { num: '04', name: 'Dunia Blok Voxel', category: '3D & Miniatur', bestFor: 'Eksperimen gaming, simulasi dunia, storytelling unik', gradient: 'from-emerald-500 via-green-600 to-teal-900', status: 'ongoing' },
  { num: '05', name: 'Stop-Motion Clay', category: '3D & Miniatur', bestFor: 'Fakta unik, tutorial santai, nuansa kerajinan tangan', gradient: 'from-amber-400 via-orange-500 to-amber-900', status: 'ongoing' },
  { num: '06', name: 'Komik Pop-Art 2D', category: '2D & Ilustrasi', bestFor: 'Berita viral, sindiran ringan, punchline cepat', gradient: 'from-yellow-400 via-red-500 to-pink-700', status: 'ongoing' },
  { num: '07', name: 'Pixel Art Retro', category: 'Retro & Unik', bestFor: 'Sejarah teknologi, trivia game, konten nostalgia', gradient: 'from-indigo-500 via-blue-600 to-slate-900', status: 'ongoing' },
  { num: '08', name: 'Diorama Miniatur', category: '3D & Miniatur', bestFor: 'Simulasi ekonomi, kota kecil, penjelasan sistem', gradient: 'from-teal-500 via-cyan-600 to-slate-900', status: 'ongoing' },
  { num: '09', name: 'Kertas Lipat Origami', category: '2D & Ilustrasi', bestFor: 'Cerita anak, dongeng modern, filosofi sederhana', gradient: 'from-rose-400 via-orange-400 to-amber-700', status: 'ongoing' },
  { num: '10', name: 'Sketsa Papan Tulis', category: 'Edukasi & Teknis', bestFor: 'Penjelasan materi cepat, ringkasan buku, bisnis', gradient: 'from-slate-600 via-slate-700 to-slate-950', status: 'ongoing' },
  { num: '11', name: 'Neon Cyberpunk', category: 'Retro & Unik', bestFor: 'Masa depan AI, isu keamanan siber, sci-fi singkat', gradient: 'from-fuchsia-600 via-purple-700 to-slate-950', status: 'ongoing' },
  { num: '12', name: 'Siluet Wayang Modern', category: '2D & Ilustrasi', bestFor: 'Cerita rakyat, sejarah Nusantara, kisah reflektif', gradient: 'from-amber-600 via-yellow-800 to-stone-950', status: 'ongoing' },
  { num: '13', name: 'Cat Air Lembut', category: '2D & Ilustrasi', bestFor: 'Refleksi perasaan, puisi visual, cerita keluarga', gradient: 'from-sky-400 via-indigo-400 to-rose-400', status: 'ongoing' },
  { num: '14', name: 'Low-Poly Minimalis', category: '3D & Miniatur', bestFor: 'Upload rutin harian, render sangat cepat di laptop', gradient: 'from-blue-500 via-indigo-600 to-slate-900', status: 'ongoing' },
  { num: '15', name: 'Motion Graphic Datar', category: 'Edukasi & Teknis', bestFor: 'Data statistik, tips finansial, perbandingan fakta', gradient: 'from-blue-600 via-sky-500 to-cyan-700', status: 'ongoing' },
  { num: '16', name: 'Stickman Ekspresif', category: '2D & Ilustrasi', bestFor: 'Curhat harian, mindset tenang, produksi super ringan', gradient: 'from-slate-700 via-zinc-800 to-neutral-950', status: 'ongoing' },
  { num: '17', name: 'Tipografi Huruf Kaca', category: 'Edukasi & Teknis', bestFor: 'Kutipan berkelas, tadabbur, visual modern bersih', gradient: 'from-cyan-500 via-blue-700 to-slate-950', status: 'ongoing' },
  { num: '18', name: 'Chibi 3D Menggemaskan', category: '3D & Miniatur', bestFor: 'Drama ringan, parodi keseharian, edukasi santai', gradient: 'from-pink-500 via-rose-500 to-purple-800', status: 'ongoing' },
  { num: '19', name: 'Noir Hitam Putih', category: 'Retro & Unik', bestFor: 'Misteri detektif, kronologi kasus, cerita tegang', gradient: 'from-zinc-600 via-neutral-800 to-black', status: 'ongoing' },
  { num: '20', name: 'Retro TV VHS 90-an', category: 'Retro & Unik', bestFor: 'Arsip sejarah, kisah lama, misteri urban legend', gradient: 'from-violet-600 via-indigo-800 to-slate-950', status: 'ongoing' },
  { num: '21', name: 'X-Ray Belah Benda 3D', category: 'Edukasi & Teknis', bestFor: 'Cara kerja mesin, sains kasat mata, what-if absurd', gradient: 'from-cyan-400 via-teal-600 to-slate-950', status: 'ongoing' },
  { num: '22', name: 'Isometrik Kota Mini', category: '3D & Miniatur', bestFor: 'Alur bisnis, logistik, simulasi kehidupan kota', gradient: 'from-indigo-500 via-sky-600 to-emerald-700', status: 'ongoing' },
  { num: '23', name: 'Buku Pop-Up 3D', category: '3D & Miniatur', bestFor: 'Dongeng interaktif, sejarah dunia, profil tokoh', gradient: 'from-amber-500 via-orange-600 to-red-800', status: 'ongoing' },
  { num: '24', name: 'Atmosfer Malam 2.5D', category: '2D & Ilustrasi', bestFor: 'Cerita mistis kampung, horor hangat, cerita senja', gradient: 'from-red-700 via-rose-900 to-slate-950', status: 'ongoing' },
  { num: '25', name: 'Terminal Kode ASCII', category: 'Retro & Unik', bestFor: 'Konten pemrograman, teknologi developer, gaya hacker', gradient: 'from-emerald-600 via-green-900 to-black', status: 'ongoing' },
];
