export type ProductCategoryKey =
    | 'all'
    | 'animasi-ai'
    | 'source-code'
    | 'dataset-ai'
    | 'ecourse';

export interface ProductCategory {
    key: ProductCategoryKey;
    label: string;
    shortLabel: string;
    description: string;
    iconName: 'grid' | 'sparkles' | 'code' | 'database' | 'book';
}

export interface DigitalProduct {
    id: string;
    title: string;
    categoryKey: Exclude<ProductCategoryKey, 'all'>;
    category: string;
    subType: string;
    techBadge: string;
    description: string;
    price: string;
    priceNum: number;
    originalPrice?: string;
    discountPercent?: number;
    badge?: string;
    status: 'available' | 'coming_soon';
    deliveryLabel: string;
    image: string;
    link: string;
    features: string[];
    isFeatured?: boolean;
}

export const lynkStoreInfo = {
    username: "habib.creations",
    storeUrl: "https://lynk.id/habib.creations",
    tagline: "Koleksi aset source code, dataset AI/NLP, modul pembelajaran, dan paket workflow produksi animasi berbasis Gemini dan Claude.",
    memberLoginUrl: "https://member.lynk.id/habib.creations/login",
    studioStats: {
        skillPlaybooks: 9,
        videosProduced: 333,
        enginesBuilt: 5
    }
};

export const productCategories: ProductCategory[] = [
    {
        key: 'all',
        label: 'Semua Menu',
        shortLabel: 'Semua',
        description: 'Seluruh produk digital, source code, dataset, dan modul studio',
        iconName: 'grid'
    },
    {
        key: 'animasi-ai',
        label: 'Animasi AI & Skills',
        shortLabel: 'Animasi AI',
        description: 'Cara buat animasi 3D/2.5D dengan Gemini & Claude, Skill Pack, dan Engine Render',
        iconName: 'sparkles'
    },
    {
        key: 'source-code',
        label: 'Source Code & Web',
        shortLabel: 'Source Code',
        description: 'Aplikasi web full-stack, scraper API, template toko digital, dan game interaktif',
        iconName: 'code'
    },
    {
        key: 'dataset-ai',
        label: 'Dataset & Model AI',
        shortLabel: 'Dataset & NLP',
        description: 'Dataset berlabel siap training, pipeline IndoBERT/DeBERTa, dan model Computer Vision',
        iconName: 'database'
    },
    {
        key: 'ecourse',
        label: 'E-Course & Kuis',
        shortLabel: 'E-Course',
        description: 'Panduan terstruktur Python, Machine Learning, dan bank latihan koding',
        iconName: 'book'
    }
];

export const digitalProducts: DigitalProduct[] = [
    // === KATEGORI BARU: ANIMASI AI GEMINI & AGENT SKILLS (FROM KONTEN CLAUDE) ===
    {
        id: "gemini-animation-skill-pack",
        title: "Bundle 9 Agentic Skills: Workflow Produksi Animasi AI Gemini & Claude",
        categoryKey: "animasi-ai",
        category: "Animasi AI & Skills",
        subType: "SKILL.md Playbooks",
        techBadge: "Gemini & Claude • 9 Skill Packs",
        description: "Kumpulan 9 instruksi SKILL.md teruji (multi-scene quick cuts 1,2-2,8 dtk, Show-Every-Noun, Object-Level Micro-SFX, storytelling 3D & 2.5D) yang sudah dipakai menghasilkan 333+ video vertikal otomatis.",
        price: "Segera Rilis",
        priceNum: 0,
        badge: "Segera Rilis",
        status: "coming_soon",
        deliveryLabel: "Rilis Berikutnya • Waitlist",
        image: "/images/products/skill_pack_gemini.webp",
        link: "https://lynk.id/habib.creations",
        isFeatured: true,
        features: [
            "9 file SKILL.md modular siap pasang di Gemini CLI, Claude Code, & Antigravity",
            "Standar pacing anti-kaku: multi-scene cinema, Cold-Open Hook, & camera motion",
            "Mencakup gaya 3D Comic-Stroke, 2.5D Diorama, Storyteller Berita, & Horor Kampung",
            "Panduan lengkap cara memaksa AI menulis adegan terstruktur tanpa bug spasial"
        ]
    },
    {
        id: "engine-3d-threejs-cinema",
        title: "Starter Kit & Engine Animasi 3D Three.js + Headless Auto-Render",
        categoryKey: "animasi-ai",
        category: "Animasi AI & Skills",
        subType: "Source Code Engine",
        techBadge: "Three.js • Puppeteer • FFmpeg",
        description: "Engine produksi video 3D vertikal (9:16) dan lanskap (16:9) berbasis kode menggunakan Three.js WebGL, rig karakter prosedural Nala & Arga, kamera film otomatis, dan generator Contact Sheet QA.",
        price: "Segera Rilis",
        priceNum: 0,
        badge: "Segera Rilis",
        status: "coming_soon",
        deliveryLabel: "Rilis Berikutnya • Source Code",
        image: "/images/products/engine_3d_cinema.webp",
        link: "https://lynk.id/habib.creations",
        isFeatured: true,
        features: [
            "Sistem rig karakter 3D artikulasi lengkap dengan swap ekspresi wajah & lipsync",
            "Modul kamera sinematik otomatis (dolly, OTS, crane, orbital hero prop)",
            "Renderer multi-worker headless browser ke MP4 30fps tanpa software 3D berat",
            "Termasuk script inspeksi Contact Sheet 16-frame sebelum render final"
        ]
    },
    {
        id: "cutaway-3d-bima-pack",
        title: "Modul Animasi 3D X-Ray Cutaway & Modular Prop Pop-Assembly",
        categoryKey: "animasi-ai",
        category: "Animasi AI & Skills",
        subType: "Engine + Karakter 3D",
        techBadge: "Three.js • Chibi Vinyl-Clay Rig",
        description: "Template animasi edukasi sains dan teknik berbasis objek taktil 3D (belahan penampang X-Ray, gaya panah fisika, perakitan objek bertahap, serta rig karakter chibi bengkel original).",
        price: "Segera Rilis",
        priceNum: 0,
        badge: "Segera Rilis",
        status: "coming_soon",
        deliveryLabel: "Rilis Berikutnya • Template",
        image: "/images/products/cutaway_3d_bima.webp",
        link: "https://lynk.id/habib.creations",
        isFeatured: true,
        features: [
            "Fungsi penampang X-Ray cutaway & force arrow 3D untuk menjelaskan mekanisme objek",
            "Kurva animasi easeOutBack pop-assembly agar properti muncul sinkron dengan narasi",
            "Rig karakter Bima multi-kostum dengan kacamata interaktif & ekspresi 2D-on-3D",
            "Cocok untuk konten edukasi sains, teknologi, dan showcase produk"
        ]
    },
    {
        id: "engine-25d-storytelling-canvas",
        title: "Kit Animasi 2.5D Diorama, Match-Cut Meja Malam & Bold-Ink Story",
        categoryKey: "animasi-ai",
        category: "Animasi AI & Skills",
        subType: "Canvas 2D / 2.5D Kit",
        techBadge: "HTML5 Canvas • 2.5D Hybrid",
        description: "Paket template animasi 2D & 2.5D tanpa perlu menggambar frame manual: POV tangan & meja malam dengan efek garis cahaya neon-emas, kaca glassmorphic, dan transisi match-cut sinematik.",
        price: "Segera Rilis",
        priceNum: 0,
        badge: "Segera Rilis",
        status: "coming_soon",
        deliveryLabel: "Rilis Berikutnya • Canvas Kit",
        image: "/images/products/diorama_25d_story.webp",
        link: "https://lynk.id/habib.creations",
        isFeatured: false,
        features: [
            "3 variasi gaya visual non-monoton (Diorama 2.5D, POV Meja Taktil, Motion Canvas)",
            "Efek post-processing built-in: double-exposure, vignette, kabut, & chromatic glow",
            "Sistem karakter modular berbusana dan efek partikel atmosferik",
            "Panduan prompt Gemini untuk menghasilkan naskah visual adegan per beat"
        ]
    },
    {
        id: "pipeline-vo-whisper-sfx-sync",
        title: "Pipeline Otomatis VO Emosi, Faster-Whisper Sync & Mixing SFX",
        categoryKey: "animasi-ai",
        category: "Animasi AI & Skills",
        subType: "Automation Script",
        techBadge: "Python • Faster-Whisper • FFmpeg",
        description: "Skrip otomasi audio-visual untuk menyinkronkan waktu ucap per kata secara offline (faster-whisper), memadatkan jeda napas tanpa potong kata, serta muxing lapis SFX per aksi objek.",
        price: "Segera Rilis",
        priceNum: 0,
        badge: "Segera Rilis",
        status: "coming_soon",
        deliveryLabel: "Rilis Berikutnya • Automation",
        image: "/images/products/audio_sfx_pipeline.webp",
        link: "https://lynk.id/habib.creations",
        isFeatured: false,
        features: [
            "Sinkronisasi timestamp per kata presisi tinggi secara lokal (hemat kuota API)",
            "Pemadat jeda hening otomatis dan filter loudness broadcast -16 dB",
            "Arsitektur cue SFX otomatis sinkron dengan pergantian kamera dan animasi",
            "Ekspor ganda otomatis: Versi Musik Lengkap & Versi Tanpa Musik"
        ]
    },

    // === PRODUK UNGGULAN TERATAS LYNK.ID ===
    {
        id: "dataset-kemensos",
        title: "Dataset 24K++ Analisis Sentimen Kemensos (Cleaned & Labeled)",
        categoryKey: "dataset-ai",
        category: "Dataset & AI / NLP",
        subType: "Curated Dataset",
        techBadge: "CSV • 24.000+ Records",
        description: "Dataset 24.000+ opini dan komentar publik Bahasa Indonesia yang sudah melewati tahap pembersihan dan pelabelan sistematis untuk eksperimen Machine Learning.",
        price: "Rp 15.000",
        priceNum: 15000,
        originalPrice: "Rp 150.000",
        discountPercent: 90,
        badge: "Diskon 90%",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/draft-products/24-01-2026/1769250279364_9616195.webp",
        link: "https://lynk.id/habib.creations/ygmjo4yeqwl0",
        isFeatured: true,
        features: [
            "Lebih dari 24.000 baris data teks opini publik berbahasa Indonesia",
            "Sudah melalui preprocessing & multi-class sentiment labeling",
            "Format CSV terstruktur siap langsung dimuat ke Pandas atau PyTorch",
            "Mempercepat tahap pengumpulan data untuk eksperimen & riset"
        ]
    },

    // === KATEGORI AKTIF LYNK.ID: SOURCE CODE WEB & GAME ===
    {
        id: "focus-pet",
        title: "[Source Code] Focus Pet: Gamified Pomodoro Timer",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "Web Application",
        techBadge: "Next.js 15 • Shadcn UI",
        description: "Aplikasi Pomodoro Timer berbasis web dengan gamifikasi virtual pet interaktif, sistem XP/level, pelacakan tugas, dan suara ambient lo-fi untuk membuat sesi belajar dan coding lebih fokus.",
        price: "Rp 25.000",
        priceNum: 25000,
        badge: "Terlaris",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/11-12-2025/1765466137467_4634359.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/57mkl2g215r5",
        isFeatured: true,
        features: [
            "Next.js 15 App Router, TypeScript & Tailwind CSS",
            "Komponen Modern Shadcn UI + Mode Terang/Gelap",
            "Sistem Level, XP, & Virtual Pet dengan Zustand State",
            "Full Source Code siap dikustomisasi & deploy ke Vercel"
        ]
    },
    {
        id: "syntax-racers",
        title: "[Source Code] SyntaxRacers: Game Typing Speed Khusus Programmer",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "Web Game",
        techBadge: "Next.js 14 • Tailwind CSS",
        description: "Game adu kecepatan mengetik syntax kode pemrograman real-time khusus developer untuk melatih akurasi dan kecepatan mengetik baris kode multi-bahasa.",
        price: "Rp 25.000",
        priceNum: 25000,
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/10-12-2025/1765375122751_6970068.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/w7212k7l3gd8",
        isFeatured: true,
        features: [
            "Kalkulator kecepatan mengetik WPM & akurasi karakter real-time",
            "Snippet kode asli multi-bahasa (JavaScript, Python, TypeScript)",
            "Antarmuka responsif dan ringan berbasis Tailwind CSS",
            "Full Source Code bersih siap dijadikan proyek portofolio"
        ]
    },
    {
        id: "math-battle-arena",
        title: "[Game] Math Battle Arena: Duel Matematika Interaktif",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "Web Game",
        techBadge: "HTML5 • JS • Synthesized SFX",
        description: "Game edukasi matematika dua mode seru (Tug of War melawan CPU & Time Attack) dengan sistem combo multiplier, Fever Mode, dan efek suara sintetis tanpa dependensi berat.",
        price: "Rp 20.000",
        priceNum: 20000,
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/09-12-2025/1765273721086_3385369.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/w3qp18yknnz5",
        features: [
            "2 Mode Permainan: Tug of War (vs CPU) & Time Attack 90 detik",
            "Sistem Combo hingga 3x Multiplier dan visual Fever Mode",
            "3 Tingkat kesulitan AI dengan timer visual progresif",
            "Kode ringan murni HTML5/CSS3/JS, langsung jalan di browser"
        ]
    },
    {
        id: "tiktok-intelligence",
        title: "[Source Code] TikTok Intelligence Dashboard: Scrape Komentar",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "Scraper Dashboard",
        techBadge: "React Vite • TypeScript • Apify",
        description: "Dashboard analitik untuk scraping ribuan komentar TikTok berdasarkan kata kunci atau URL video secara otomatis, lengkap dengan filter tanggal dan ekspor CSV.",
        price: "Rp 35.000",
        priceNum: 35000,
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/13-12-2025/1765621209715_5321368.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/6w31og8jmmvr",
        isFeatured: true,
        features: [
            "Mode Monthly Discovery: cari & scrape video otomatis dari rentang tanggal",
            "Dukung multi-URL analisis komentar & penghitung engagement unik",
            "Ekspor hasil data komentar bersih ke CSV siap olah riset",
            "API Key tersimpan aman di Local Storage browser"
        ]
    },
    {
        id: "youtube-comment-scraper",
        title: "Commentary: Website Scraping Komentar YouTube + Export CSV",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "Scraper Web App",
        techBadge: "Next.js 14 • YouTube Data API",
        description: "Aplikasi web modern berbasis Next.js 14 untuk menarik hingga ribuan komentar video YouTube resmi melalui Data API v3 lalu mengekspornya rapi ke CSV untuk riset/sentimen.",
        price: "Rp 35.000",
        priceNum: 35000,
        badge: "Promo",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/09-12-2025/1765273603706_2133133.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/6k6o88jn5j48",
        features: [
            "Menggunakan YouTube Data API v3 yang cepat dan resmi",
            "Stateless tanpa database tambahan, API Key aman di browser pengguna",
            "Ekspor komentar, penulis, likes, dan tanggal langsung ke CSV Excel",
            "UI Shadcn + Framer Motion responsif mendukung Dark Mode"
        ]
    },
    {
        id: "topup-game-template",
        title: "Website TopUp Game Online Template (Source Code + SQL)",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "Full-Stack Template",
        techBadge: "Source Code • Database SQL",
        description: "Template website toko top up game digital siap kustomisasi lengkap dengan struktur database SQL, katalog layanan game, dan alur transaksi pesanan.",
        price: "Rp 55.000",
        priceNum: 55000,
        originalPrice: "Rp 256.000",
        discountPercent: 78,
        badge: "Diskon 78%",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/draft-products/26-03-2025/1742975256420_7996595",
        link: "https://lynk.id/habib.creations/zroq5xmyqz9e",
        features: [
            "Full Source Code storefront top up digital siap modifikasi",
            "Termasuk skema dan file dump database SQL",
            "Tata letak katalog game & panel checkout terstruktur",
            "Hemat waktu build dari nol untuk bisnis maupun tugas akhir"
        ]
    },
    {
        id: "custom-sentiment-web",
        title: "Source Code Website Analisis Sentimen Custom + UI Interaktif",
        categoryKey: "source-code",
        category: "Source Code & Web",
        subType: "AI Web Platform",
        techBadge: "Web App • Sentiment Pipeline",
        description: "Paket aplikasi website analisis sentimen kustom untuk mendemonstrasikan klasifikasi opini pengguna secara real-time lengkap dengan dashboard visualisasi.",
        price: "Rp 350.000",
        priceNum: 350000,
        originalPrice: "Rp 650.000",
        discountPercent: 46,
        badge: "Diskon 46%",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/draft-products/23-01-2026/1769169875360_7368143.webp",
        link: "https://lynk.id/habib.creations/qnj5z32xeqkw",
        features: [
            "Interface web interaktif siap pakai untuk demo model analisis sentimen",
            "Dukungan visualisasi distribusi label positif, netral, dan negatif",
            "Dokumentasi struktur aplikasi untuk kustomisasi dataset baru",
            "Cocok untuk showcase portofolio dan presentasi proyek"
        ]
    },

    // === KATEGORI AKTIF LYNK.ID: DATASET & AI / NLP ===
    {
        id: "nlp-asbc",
        title: "Source Code & Dataset NLP Lengkap: ASBC, Sentimen & Sarkasme",
        categoryKey: "dataset-ai",
        category: "Dataset & AI / NLP",
        subType: "NLP Model + Dataset",
        techBadge: "IndoBERT • DeBERTa • Python",
        description: "Pipeline NLP end-to-end untuk Aspect-Based Sentiment Classification (ASBC), analisis sentimen, dan deteksi sarkasme komentar menggunakan model transformer modern.",
        price: "Rp 35.000",
        priceNum: 35000,
        badge: "Riset Favorit",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/29-12-2025/1766998960121_5844018.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/j85enk287nke",
        isFeatured: true,
        features: [
            "Model Pretrained: IndoBERT, DeBERTa, dan XLM-RoBERTa",
            "Dataset komentar Bahasa Indonesia teranotasi siap pakai",
            "Jupyter Notebook training & evaluasi metrik lengkap siap run",
            "Sangat relevan untuk referensi skripsi & eksperimen NLP"
        ]
    },
    {
        id: "deteksi-daun-padi",
        title: "Source Code & Model Deteksi Penyakit Pada Daun Padi",
        categoryKey: "dataset-ai",
        category: "Dataset & AI / NLP",
        subType: "Computer Vision",
        techBadge: "Python • Deep Learning CNN",
        description: "Proyek klasifikasi citra berbasis Deep Learning untuk mendeteksi kategori penyakit pada daun padi dari gambar lapangan, siap dipelajari untuk studi Computer Vision.",
        price: "Rp 25.000",
        priceNum: 25000,
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/12-01-2026/1768204049422_4279805.webp?width=800&quality=95",
        link: "https://lynk.id/habib.creations/53ejdmooy1n7",
        features: [
            "Implementasi pipeline klasifikasi citra Computer Vision lengkap",
            "Notebook pelatihan, validasi akurasi, dan inferensi gambar baru",
            "Struktur folder rapi mudah dijalankan ulang di Google Colab",
            "Relevan untuk studi agritech & portofolio Deep Learning"
        ]
    },
    {
        id: "kaggle-house-price-gbr",
        title: "Kaggle Competition House Price with GBR Model (Source Code + CSV)",
        categoryKey: "dataset-ai",
        category: "Dataset & AI / NLP",
        subType: "Tabular ML",
        techBadge: "Scikit-Learn • Gradient Boosting",
        description: "Notebook penyelesaian kompetisi Kaggle regresi harga rumah menggunakan algoritma Gradient Boosting Regressor (GBR), lengkap dengan feature engineering & file submission.",
        price: "Rp 1.500",
        priceNum: 1500,
        badge: "Hemat",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/draft-products/01-04-2025/1743489517112_7603231",
        link: "https://lynk.id/habib.creations/d1q9px2jjv7d",
        features: [
            "Implementasi regresi Gradient Boosting Regressor (GBR)",
            "Tahapan lengkap EDA, pembersihan missing value & encoding",
            "Termasuk contoh file CSV hasil prediksi siap submit ke Kaggle",
            "Referensi ringkas untuk latihan data tabular pemula"
        ]
    },

    // === KATEGORI AKTIF LYNK.ID: E-COURSE & MODUL BELAJAR ===
    {
        id: "course-ml",
        title: "FULL COURSE MACHINE LEARNING: Beginner to Pro AI/ML Engineer",
        categoryKey: "ecourse",
        category: "E-Course & Modul",
        subType: "Video & Notebook",
        techBadge: "Python • Scikit-Learn • AI",
        description: "Panduan lengkap teori dan praktik Machine Learning dari nol hingga membangun model prediksi terstruktur untuk portofolio karier AI dan Data Science.",
        price: "Rp 5.000",
        priceNum: 5000,
        originalPrice: "Rp 15.000",
        discountPercent: 67,
        badge: "Best Value",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/products/26-03-2025/1743007381159_6364327",
        link: "https://lynk.id/habib.creations/qwlxp5y280wo",
        isFeatured: true,
        features: [
            "Materi terstruktur mulai dari konsep regresi, klasifikasi, hingga evaluasi",
            "Disertai notebook kode Python lengkap & contoh kasus nyata",
            "Cocok untuk persiapan materi sebelum masuk jalur AI Camp atau Pijak",
            "Akses selamanya ke seluruh file materi yang diunduh"
        ]
    },
    {
        id: "100-days-python",
        title: "100 Days of Learning Python: Belajar Step by Step untuk Pemula",
        categoryKey: "ecourse",
        category: "E-Course & Modul",
        subType: "Modul Belajar",
        techBadge: "Python • Notebook Terstruktur",
        description: "Panduan belajar Python bertahap untuk pemula dari sintaks dasar, perulangan, struktur data, hingga manipulasi fungsi dalam format latihan terstruktur.",
        price: "Rp 7.500",
        priceNum: 7500,
        originalPrice: "Rp 35.000",
        discountPercent: 79,
        badge: "Diskon 79%",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/draft-products/01-05-2025/1746067389823_4966096.webp",
        link: "https://lynk.id/habib.creations/znkn5ykkmxwp",
        features: [
            "Materi fundamental Python terurut dari tingkat paling dasar",
            "Membahas logika control flow, loop, list, tuple, set, dan dictionary",
            "Cocok sebagai bekal persiapan tes seleksi teknis beasiswa IT",
            "Format ringkas dan langsung berorientasi praktik"
        ]
    },
    {
        id: "100-python-quizzes",
        title: "100 Python Quizzes with Answer + Explanation",
        categoryKey: "ecourse",
        category: "E-Course & Modul",
        subType: "Bank Latihan",
        techBadge: "Python • 100 Soal + Bahasan",
        description: "Koleksi 100 kuis logika dan sintaks Python dilengkapi kunci jawaban serta penjelasan teknis detail untuk menguji kesiapan coding dan interview teknis.",
        price: "Rp 5.000",
        priceNum: 5000,
        originalPrice: "Rp 26.500",
        discountPercent: 81,
        badge: "Diskon 81%",
        status: "available",
        deliveryLabel: "Instan via Lynk.id",
        image: "https://cdn.lynkid.my.id/draft-products/22-04-2025/1745316967805_3141397.webp",
        link: "https://lynk.id/habib.creations/wjxn74qgkpe1",
        features: [
            "100 soal latihan teruji mencakup tipe data, fungsi, dan logika",
            "Setiap soal dilengkapi kunci jawaban dan penjelasan alasan teknisnya",
            "Ideal untuk melatih ketelitian sebelum tes penilaian coding",
            "Langsung dapat dipelajari di laptop maupun ponsel"
        ]
    }
];

export const featuredProducts = digitalProducts.filter((p) => p.isFeatured);
