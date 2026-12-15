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
    cover: '/media/demos/nalarlab-drama-3d-standar-minimal.jpg',
    videoSrc: '/media/demos/nalarlab-drama-3d-standar-minimal.mp4',
    galleryFrames: [
      { src: '/media/demos/nalarlab-drama-3d-standar-minimal.jpg', videoSrc: '/media/demos/nalarlab-drama-3d-standar-minimal.mp4', label: 'Drama 3D Bersambung', skillSlug: 'nalarlab-drama-3d-standar-minimal' },
      { src: '/media/demos/nalarlab-cerita-nalar-sehari-hari.jpg', videoSrc: '/media/demos/nalarlab-cerita-nalar-sehari-hari.mp4', label: 'Cerita Nalar Sehari-Hari', skillSlug: 'nalarlab-cerita-nalar-sehari-hari' },
      { src: '/media/demos/lintas-absurd-micro-shorts.jpg', videoSrc: '/media/demos/lintas-absurd-micro-shorts.mp4', label: 'Micro-Shorts Absurd', skillSlug: 'lintas-absurd-micro-shorts' },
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
    cover: '/media/demos/nalarrasa-produksi-stickman-2d.jpg',
    videoSrc: '/media/demos/nalarrasa-produksi-stickman-2d.mp4',
    galleryFrames: [
      { src: '/media/demos/nalarrasa-produksi-stickman-2d.jpg', videoSrc: '/media/demos/nalarrasa-produksi-stickman-2d.mp4', label: 'Stickman 2D Sinematik', skillSlug: 'nalarrasa-produksi-stickman-2d' },
      { src: '/images/studio/real/nalar_rasa_main.jpg', videoSrc: '/videos/studio/nalar_rasa_main.mp4', label: 'Metafora Visual Hangat', skillSlug: 'nalarrasa-produksi-stickman-2d' },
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
    cover: '/media/demos/ruangtadabbur-produksi-kisah.jpg',
    videoSrc: '/media/demos/ruangtadabbur-produksi-kisah.mp4',
    galleryFrames: [
      { src: '/media/demos/ruangtadabbur-produksi-kisah.jpg', videoSrc: '/media/demos/ruangtadabbur-produksi-kisah.mp4', label: 'Kisah Iman Visual V5', skillSlug: 'ruangtadabbur-produksi-kisah' },
      { src: '/media/demos/lintas-mode-taktil-kaca-chibi.jpg', videoSrc: '/media/demos/lintas-mode-taktil-kaca-chibi.mp4', label: '3 Mode Visual (D/E/F)', skillSlug: 'lintas-mode-taktil-kaca-chibi' },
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
    cover: '/media/demos/nalarberita-editorial-3d.jpg',
    videoSrc: '/media/demos/nalarberita-editorial-3d.mp4',
    galleryFrames: [
      { src: '/media/demos/nalarberita-editorial-3d.jpg', videoSrc: '/media/demos/nalarberita-editorial-3d.mp4', label: 'Editorial 3D Isu RI', skillSlug: 'nalarberita-editorial-3d' },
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
    cover: '/media/demos/cobabikin-absurd-what-if-3d.jpg',
    videoSrc: '/media/demos/cobabikin-absurd-what-if-3d.mp4',
    galleryFrames: [
      { src: '/media/demos/cobabikin-absurd-what-if-3d.jpg', videoSrc: '/media/demos/cobabikin-absurd-what-if-3d.mp4', label: 'What-If & Cara Kerja 3D', skillSlug: 'cobabikin-absurd-what-if-3d' },
      { src: '/images/studio/real/coba_bikin_main.jpg', videoSrc: '/videos/studio/coba_bikin_main.mp4', label: 'Eskalasi Komedi Absurd', skillSlug: 'cobabikin-absurd-what-if-3d' },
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
    cover: '/media/demos/gangsenja-cerita-mistis.jpg',
    videoSrc: '/media/demos/gangsenja-cerita-mistis.mp4',
    galleryFrames: [
      { src: '/media/demos/gangsenja-cerita-mistis.jpg', videoSrc: '/media/demos/gangsenja-cerita-mistis.mp4', label: 'Horor-Mistis Kampung', skillSlug: 'gangsenja-cerita-mistis' },
      { src: '/images/studio/real/gang_senja_main.jpg', videoSrc: '/videos/studio/gang_senja_main.mp4', label: 'Atmosfer Bokeh 2.5D', skillSlug: 'gangsenja-cerita-mistis' },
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

export type Style25Category =
  | 'Komedi & Drama'
  | 'Dongeng & Keluarga'
  | 'Teknologi & Edukasi'
  | 'Budaya & Sejarah'
  | 'Cerita Malam & Potret';

export interface Style25Item {
  num: string;
  slug: string;
  name: string;
  category: Style25Category;
  bestFor: string;
  poster: string;
  videoSrc: string;
  status: 'ready' | 'ongoing';
}

export const ANIMATION_25_STYLES: Style25Item[] = [
  { num: '01', slug: 'gaya-anime-cel', name: 'Anime Cel', category: 'Komedi & Drama', bestFor: 'Garis tegas, bayangan 2-3 tingkat, mata ekspresif, efek kecepatan', poster: '/media/demos/gaya-anime-cel.jpg', videoSrc: '/media/demos/gaya-anime-cel.mp4', status: 'ready' },
  { num: '02', slug: 'gaya-kartun-3d-sinematik', name: 'Kartun 3D Sinematik', category: 'Komedi & Drama', bestFor: 'Proporsi chibi, material lembut, cahaya hangat 3 titik, DOF halus', poster: '/media/demos/gaya-kartun-3d-sinematik.jpg', videoSrc: '/media/demos/gaya-kartun-3d-sinematik.mp4', status: 'ready' },
  { num: '03', slug: 'gaya-sketsa-pensil', name: 'Sketsa Pensil', category: 'Komedi & Drama', bestFor: 'Garis pensil goyang, arsiran tangan, dan penghapus di atas kertas', poster: '/media/demos/gaya-sketsa-pensil.jpg', videoSrc: '/media/demos/gaya-sketsa-pensil.mp4', status: 'ready' },
  { num: '04', slug: 'gaya-kartun-jadul', name: 'Kartun Jadul 1930-an', category: 'Komedi & Drama', bestFor: 'Karet-selang klasik, mata piringan, grain film, komedi slapstick', poster: '/media/demos/gaya-kartun-jadul.jpg', videoSrc: '/media/demos/gaya-kartun-jadul.mp4', status: 'ready' },
  { num: '05', slug: 'gaya-flipbook', name: 'Flipbook Kertas', category: 'Komedi & Drama', bestFor: 'Halaman dibalik 10 fps oleh ibu jari, sketsa tangan & aksen warna', poster: '/media/demos/gaya-flipbook.jpg', videoSrc: '/media/demos/gaya-flipbook.mp4', status: 'ready' },
  { num: '06', slug: 'gaya-lukis-pedesaan', name: 'Lukis Pedesaan', category: 'Dongeng & Keluarga', bestFor: 'Cat air pemandangan desa, sawah, rumah panggung, langit hangat', poster: '/media/demos/gaya-lukis-pedesaan.jpg', videoSrc: '/media/demos/gaya-lukis-pedesaan.mp4', status: 'ready' },
  { num: '07', slug: 'gaya-clay-stop-motion', name: 'Clay Stop Motion', category: 'Dongeng & Keluarga', bestFor: 'Plastisin organik, tekstur tangan, gerak 8-12 fps untuk kuliner & dongeng', poster: '/media/demos/gaya-clay-stop-motion.jpg', videoSrc: '/media/demos/gaya-clay-stop-motion.mp4', status: 'ready' },
  { num: '08', slug: 'gaya-boneka-rajut', name: 'Boneka Rajut', category: 'Dongeng & Keluarga', bestFor: 'Tekstur benang wol rajut & felt lembut untuk dongeng anak dan keluarga', poster: '/media/demos/gaya-boneka-rajut.jpg', videoSrc: '/media/demos/gaya-boneka-rajut.mp4', status: 'ready' },
  { num: '09', slug: 'gaya-kertas-guntingan', name: 'Kertas Guntingan', category: 'Dongeng & Keluarga', bestFor: 'Papercraft berlapis dengan bayangan antarlapis ala teater boneka', poster: '/media/demos/gaya-kertas-guntingan.jpg', videoSrc: '/media/demos/gaya-kertas-guntingan.mp4', status: 'ready' },
  { num: '10', slug: 'gaya-origami', name: 'Origami Lipat', category: 'Dongeng & Keluarga', bestFor: 'Dunia kertas lipat bersudut tajam dengan animasi transformasi bentuk', poster: '/media/demos/gaya-origami.jpg', videoSrc: '/media/demos/gaya-origami.mp4', status: 'ready' },
  { num: '11', slug: 'gaya-kardus-bekas', name: 'Kardus Bekas DIY', category: 'Dongeng & Keluarga', bestFor: 'Kardus lakban, coretan spidol, dan gerak kikuk bernuansa DIY', poster: '/media/demos/gaya-kardus-bekas.jpg', videoSrc: '/media/demos/gaya-kardus-bekas.mp4', status: 'ready' },
  { num: '12', slug: 'gaya-kolase-daun-bunga', name: 'Kolase Daun & Bunga', category: 'Dongeng & Keluarga', bestFor: 'Susunan daun & bunga kering untuk dongeng alam dan kuliner lembut', poster: '/media/demos/gaya-kolase-daun-bunga.jpg', videoSrc: '/media/demos/gaya-kolase-daun-bunga.mp4', status: 'ready' },
  { num: '13', slug: 'gaya-dunia-blok', name: 'Dunia Blok Voxel', category: 'Teknologi & Edukasi', bestFor: 'Dunia kotak voxel untuk menjelaskan sistem dan alur materi padat', poster: '/media/demos/gaya-dunia-blok.jpg', videoSrc: '/media/demos/gaya-dunia-blok.mp4', status: 'ready' },
  { num: '14', slug: 'gaya-pixel-retro', name: 'Pixel Retro 16-Bit', category: 'Teknologi & Edukasi', bestFor: 'Pixel art ala game 16-bit untuk teknologi, game, dan nostalgia', poster: '/media/demos/gaya-pixel-retro.jpg', videoSrc: '/media/demos/gaya-pixel-retro.mp4', status: 'ready' },
  { num: '15', slug: 'gaya-low-poly', name: 'Low Poly Modern', category: 'Teknologi & Edukasi', bestFor: 'Faset datar, palet gradien bersih, ringan dirender untuk data & tech', poster: '/media/demos/gaya-low-poly.jpg', videoSrc: '/media/demos/gaya-low-poly.mp4', status: 'ready' },
  { num: '16', slug: 'gaya-papan-tulis-kapur', name: 'Papan Tulis Kapur', category: 'Teknologi & Edukasi', bestFor: 'Tangan menulis diagram & rumus dengan kapur berwarna plus debu kapur', poster: '/media/demos/gaya-papan-tulis-kapur.jpg', videoSrc: '/media/demos/gaya-papan-tulis-kapur.mp4', status: 'ready' },
  { num: '17', slug: 'gaya-terminal-ascii', name: 'Terminal ASCII', category: 'Teknologi & Edukasi', bestFor: 'Monitor CRT kaca cembung, scanline, dan konversi 3D ke seni ASCII', poster: '/media/demos/gaya-terminal-ascii.jpg', videoSrc: '/media/demos/gaya-terminal-ascii.mp4', status: 'ready' },
  { num: '18', slug: 'gaya-buku-pop-up', name: 'Buku Pop-Up', category: 'Budaya & Sejarah', bestFor: 'Halaman terbuka dengan adegan lipatan kertas tegak untuk dongeng & sejarah', poster: '/media/demos/gaya-buku-pop-up.jpg', videoSrc: '/media/demos/gaya-buku-pop-up.mp4', status: 'ready' },
  { num: '19', slug: 'gaya-batik-hidup', name: 'Batik Hidup', category: 'Budaya & Sejarah', bestFor: 'Motif batik bergerak membentuk tokoh dan latar bernuansa Nusantara', poster: '/media/demos/gaya-batik-hidup.jpg', videoSrc: '/media/demos/gaya-batik-hidup.mp4', status: 'ready' },
  { num: '20', slug: 'gaya-lukisan-gua-purba', name: 'Lukisan Gua Purba', category: 'Budaya & Sejarah', bestFor: 'Pigmen oker & arang dinding gua dengan cahaya obor untuk kisah prasejarah', poster: '/media/demos/gaya-lukisan-gua-purba.jpg', videoSrc: '/media/demos/gaya-lukisan-gua-purba.mp4', status: 'ready' },
  { num: '21', slug: 'gaya-wayang-beber', name: 'Wayang Beber', category: 'Budaya & Sejarah', bestFor: 'Gulungan lukisan tradisional dibeber per adegan untuk cerita rakyat', poster: '/media/demos/gaya-wayang-beber.jpg', videoSrc: '/media/demos/gaya-wayang-beber.mp4', status: 'ready' },
  { num: '22', slug: 'gaya-wayang-golek', name: 'Wayang Golek', category: 'Budaya & Sejarah', bestFor: 'Boneka kayu 3D khas Sunda, kain jarik, dan tongkat penggerak di panggung', poster: '/media/demos/gaya-wayang-golek.jpg', videoSrc: '/media/demos/gaya-wayang-golek.mp4', status: 'ready' },
  { num: '23', slug: 'gaya-wayang-kulit', name: 'Wayang Kulit', category: 'Budaya & Sejarah', bestFor: 'Siluet wayang berukir di balik kelir dengan cahaya hangat blencong', poster: '/media/demos/gaya-wayang-kulit.jpg', videoSrc: '/media/demos/gaya-wayang-kulit.mp4', status: 'ready' },
  { num: '24', slug: 'gaya-kotak-cahaya-kertas', name: 'Kotak Cahaya Kertas', category: 'Cerita Malam & Potret', bestFor: 'Shadowbox lapisan kertas disinari dari belakang untuk cerita tenang', poster: '/media/demos/gaya-kotak-cahaya-kertas.jpg', videoSrc: '/media/demos/gaya-kotak-cahaya-kertas.mp4', status: 'ready' },
  { num: '25', slug: 'gaya-lukisan-minyak-bergerak', name: 'Lukisan Minyak Bergerak', category: 'Cerita Malam & Potret', bestFor: 'Cat minyak impasto hidup dengan sapuan kuas terlihat untuk momen emosional', poster: '/media/demos/gaya-lukisan-minyak-bergerak.jpg', videoSrc: '/media/demos/gaya-lukisan-minyak-bergerak.mp4', status: 'ready' },
];

export const STYLE_25_CATEGORIES: Style25Category[] = [
  'Komedi & Drama',
  'Dongeng & Keluarga',
  'Teknologi & Edukasi',
  'Budaya & Sejarah',
  'Cerita Malam & Potret',
];

export const SKILL_PREVIEW_IMAGES: Record<
  string,
  { src: string; videoSrc?: string; caption: string; handle?: string; demoKind?: string }
> = {
  // 6 Skill Global (Sebelum vs Sesudah)
  'global-3d-bayangan-cahaya': {
    src: '/media/demos/global-3d-bayangan-cahaya.jpg',
    videoSrc: '/media/demos/global-3d-bayangan-cahaya.mp4',
    caption: 'Demo Sebelum vs Sesudah: Bayangan & Cahaya 3D',
    demoKind: 'Sebelum / Sesudah',
  },
  'global-3d-fisika-objek': {
    src: '/media/demos/global-3d-fisika-objek.jpg',
    videoSrc: '/media/demos/global-3d-fisika-objek.mp4',
    caption: 'Demo Sebelum vs Sesudah: Logika Fisik Objek 3D',
    demoKind: 'Sebelum / Sesudah',
  },
  'global-3d-gerak-kamera': {
    src: '/media/demos/global-3d-gerak-kamera.jpg',
    videoSrc: '/media/demos/global-3d-gerak-kamera.mp4',
    caption: 'Demo Sebelum vs Sesudah: Gerak Kamera Film 9:16',
    demoKind: 'Sebelum / Sesudah',
  },
  'global-3d-gerak-karakter': {
    src: '/media/demos/global-3d-gerak-karakter.jpg',
    videoSrc: '/media/demos/global-3d-gerak-karakter.mp4',
    caption: 'Demo Sebelum vs Sesudah: Gerak Karakter 3D Natural',
    demoKind: 'Sebelum / Sesudah',
  },
  'global-3d-qa-render': {
    src: '/media/demos/global-3d-qa-render.jpg',
    videoSrc: '/media/demos/global-3d-qa-render.mp4',
    caption: 'Demo Sebelum vs Sesudah: Render & Contact Sheet QA',
    demoKind: 'Sebelum / Sesudah',
  },
  'global-finishing-bayangan-dof-cta': {
    src: '/media/demos/global-finishing-bayangan-dof-cta.jpg',
    videoSrc: '/media/demos/global-finishing-bayangan-dof-cta.mp4',
    caption: 'Demo Sebelum vs Sesudah: Finishing Bayangan, DOF & Outro',
    demoKind: 'Sebelum / Sesudah',
  },
  // 3 Skill Lintas Konten
  'lintas-multiscene-sfx-hook': {
    src: '/media/demos/lintas-multiscene-sfx-hook.jpg',
    videoSrc: '/media/demos/lintas-multiscene-sfx-hook.mp4',
    caption: 'Demo Sebelum vs Sesudah: Multi-Scene & Hook Pembuka',
    demoKind: 'Sebelum / Sesudah',
  },
  'lintas-absurd-micro-shorts': {
    src: '/media/demos/lintas-absurd-micro-shorts.jpg',
    videoSrc: '/media/demos/lintas-absurd-micro-shorts.mp4',
    caption: 'Cuplikan Episode: Absurd Micro-Shorts @nalar.lab_',
    handle: '@nalar.lab_',
    demoKind: 'Cuplikan Episode',
  },
  'lintas-mode-taktil-kaca-chibi': {
    src: '/media/demos/lintas-mode-taktil-kaca-chibi.jpg',
    videoSrc: '/media/demos/lintas-mode-taktil-kaca-chibi.mp4',
    caption: 'Ilustrasi 3 Mode Visual (Taktil, Huruf Kaca, Chibi)',
    handle: '@ruang.tadabbur_',
    demoKind: '3 Mode Visual',
  },
  // 7 Skill Khusus 6 Akun + Guardrails
  'nalarlab-drama-3d-standar-minimal': {
    src: '/media/demos/nalarlab-drama-3d-standar-minimal.jpg',
    videoSrc: '/media/demos/nalarlab-drama-3d-standar-minimal.mp4',
    caption: 'Cuplikan Episode: Drama 3D @nalar.lab_',
    handle: '@nalar.lab_',
    demoKind: 'Cuplikan Episode',
  },
  'nalarlab-cerita-nalar-sehari-hari': {
    src: '/media/demos/nalarlab-cerita-nalar-sehari-hari.jpg',
    videoSrc: '/media/demos/nalarlab-cerita-nalar-sehari-hari.mp4',
    caption: 'Cuplikan Episode: Cerita Nalar Sehari-Hari @nalar.lab_',
    handle: '@nalar.lab_',
    demoKind: 'Cuplikan Episode',
  },
  'nalarlab-technical-guardrails': {
    src: '/media/demos/nalarlab-drama-3d-standar-minimal.jpg',
    videoSrc: '/media/demos/nalarlab-drama-3d-standar-minimal.mp4',
    caption: 'Referensi Guardrails Anti-Bug @nalar.lab_',
    handle: '@nalar.lab_',
    demoKind: 'Guardrails',
  },
  'nalarrasa-produksi-stickman-2d': {
    src: '/media/demos/nalarrasa-produksi-stickman-2d.jpg',
    videoSrc: '/media/demos/nalarrasa-produksi-stickman-2d.mp4',
    caption: 'Cuplikan Episode: Stickman 2D @nalar.rasa_',
    handle: '@nalar.rasa_',
    demoKind: 'Cuplikan Episode',
  },
  'ruangtadabbur-produksi-kisah': {
    src: '/media/demos/ruangtadabbur-produksi-kisah.jpg',
    videoSrc: '/media/demos/ruangtadabbur-produksi-kisah.mp4',
    caption: 'Cuplikan Episode: Kisah Iman Visual V5 @ruang.tadabbur_',
    handle: '@ruang.tadabbur_',
    demoKind: 'Cuplikan Episode',
  },
  'nalarberita-editorial-3d': {
    src: '/media/demos/nalarberita-editorial-3d.jpg',
    videoSrc: '/media/demos/nalarberita-editorial-3d.mp4',
    caption: 'Cuplikan Episode: Editorial 3D @nalar.berita_',
    handle: '@nalar.berita_',
    demoKind: 'Cuplikan Episode',
  },
  'cobabikin-absurd-what-if-3d': {
    src: '/media/demos/cobabikin-absurd-what-if-3d.jpg',
    videoSrc: '/media/demos/cobabikin-absurd-what-if-3d.mp4',
    caption: 'Cuplikan Episode: What-If Absurd 3D @cobabikin.id',
    handle: '@cobabikin.id',
    demoKind: 'Cuplikan Episode',
  },
  'gangsenja-cerita-mistis': {
    src: '/media/demos/gangsenja-cerita-mistis.jpg',
    videoSrc: '/media/demos/gangsenja-cerita-mistis.mp4',
    caption: 'Cuplikan Episode: Horor-Mistis Kampung @gangsenja.id',
    handle: '@gangsenja.id',
    demoKind: 'Cuplikan Episode',
  },
  // All 25 3D Animation Style Demos (1-to-1 exact slug match!)
  ...Object.fromEntries(
    ANIMATION_25_STYLES.map((st) => [
      st.slug,
      {
        src: st.poster,
        videoSrc: st.videoSrc,
        caption: `Demo 3D: ${st.name}`,
        demoKind: 'Demo 3D',
      },
    ])
  ),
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

// (ANIMATION_25_STYLES is defined above alongside SKILL_PREVIEW_IMAGES)
