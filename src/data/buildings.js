// ============================================================================
// DATA 11 LOKASI GEDUNG & FASILITAS — UNIVERSITAS IBN KHALDUN (UIKA) BOGOR
// ============================================================================
// Seluruh koordinat `coords: [lat, lng]` adalah koordinat GPS asli UIKA Bogor.
// Foto gedung opsional dapat diletakkan di `public/assets/buildings/<id>.jpg`.
// ============================================================================

export const BUILDING_CATEGORIES = [
  { id: 'all', label: 'Semua' },
  { id: 'fakultas', label: 'Fakultas' },
  { id: 'administrasi', label: 'Administrasi' },
  { id: 'ibadah', label: 'Ibadah' },
  { id: 'fasilitas', label: 'Fasilitas' },
]

export const BUILDINGS = [
  {
    id: 'gerbang-utama',
    code: 'GATE',
    entryNodeId: 'n-gate',
    name: 'Gerbang Utama UIKA Bogor',
    category: 'Akses Utama',
    filterGroup: 'administrasi',
    iconType: 'gate',
    color: '#d97706',
    coords: [-6.561255, 106.792051],
    isPriorityStart: true,
    floors: 'Area Gerbang Utama',
    description:
      'Akses masuk dan keluar utama kawasan kampus Universitas Ibn Khaldun Bogor serta titik awal prioritas orientasi pengunjung dan navigasi kampus.',
    facilities: [
      'Pos Keamanan & Pusat Informasi',
      'Area Drop-Off Pengunjung',
      'Akses Jalur Pejalan Kaki Utama',
    ],
    imagePlaceholder: {
      label: 'Area Gerbang Utama UIKA',
      accentFrom: '#b45309',
      accentTo: '#f59e0b',
    },
  },
  {
    id: 'rektorat',
    code: 'REK',
    entryNodeId: 'n-rek',
    name: 'Gedung Rektorat UIKA',
    category: 'Administrasi',
    filterGroup: 'administrasi',
    iconType: 'admin',
    color: '#065f46',
    coords: [-6.561132, 106.792487],
    floors: '3–4 Lantai',
    description:
      'Pusat administrasi, pimpinan universitas, dan layanan kelembagaan terpadu bagi mahasiswa, dosen, serta tamu resmi UIKA Bogor.',
    facilities: [
      'Ruang Pimpinan & Biro Administrasi',
      'Layanan Akademik & Kemahasiswaan',
      'Lobi Resepsionis & Ruang Rapat',
    ],
    imagePlaceholder: {
      label: 'Gedung Rektorat UIKA',
      accentFrom: '#064e3b',
      accentTo: '#047857',
    },
  },
  {
    id: 'fakultas-teknik',
    code: 'FT',
    entryNodeId: 'n-ft',
    name: 'Fakultas Teknik',
    category: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#1d4ed8',
    coords: [-6.559709, 106.793597],
    floors: '3 Lantai',
    description:
      'Gedung perkuliahan, laboratorium, dan aktivitas akademik mahasiswa serta dosen di lingkungan Fakultas Teknik UIKA Bogor.',
    facilities: [
      'Ruang Kuliah & Studio Teknik',
      'Laboratorium Komputer & Rekayasa',
      'Ruang Dekanat & Tata Usaha FT',
    ],
    imagePlaceholder: {
      label: 'Gedung Fakultas Teknik',
      accentFrom: '#1e3a8a',
      accentTo: '#2563eb',
    },
  },
  {
    id: 'fkip',
    code: 'FKIP',
    entryNodeId: 'n-fkip',
    name: 'Fakultas Keguruan & Ilmu Pendidikan',
    category: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#047857',
    coords: [-6.560751, 106.792003],
    floors: '3 Lantai',
    description:
      'Pusat kegiatan belajar mengajar, pengembangan kompetensi pendidik, dan layanan akademik Fakultas Keguruan & Ilmu Pendidikan.',
    facilities: [
      'Ruang Kuliah & Microteaching',
      'Ruang Baca & Diskusi Mahasiswa',
      'Ruang Dekanat & Layanan Prodi',
    ],
    imagePlaceholder: {
      label: 'Gedung FKIP UIKA',
      accentFrom: '#065f46',
      accentTo: '#10b981',
    },
  },
  {
    id: 'feb',
    code: 'FEB',
    entryNodeId: 'n-feb',
    name: 'Fakultas Ekonomi & Bisnis',
    category: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#0369a1',
    coords: [-6.560135, 106.792566],
    floors: '3 Lantai',
    description:
      'Gedung perkuliahan dan pusat kegiatan akademik Fakultas Ekonomi & Bisnis untuk program studi manajemen, akuntansi, dan bisnis.',
    facilities: [
      'Ruang Kuliah & Seminar Bisnis',
      'Laboratorium Akuntansi & Galeri Investasi',
      'Ruang Administrasi & Dekanat FEB',
    ],
    imagePlaceholder: {
      label: 'Gedung Fakultas Ekonomi & Bisnis',
      accentFrom: '#0c4a6e',
      accentTo: '#0284c7',
    },
  },
  {
    id: 'fakultas-hukum',
    code: 'FH',
    entryNodeId: 'n-fh',
    name: 'Fakultas Hukum',
    category: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#9f1239',
    coords: [-6.560545, 106.792098],
    floors: '2–3 Lantai',
    description:
      'Gedung perkuliahan, ruang praktik peradilan semu, dan administrasi akademik bagi civitas akademika Fakultas Hukum UIKA Bogor.',
    facilities: [
      'Ruang Kuliah Fakultas Hukum',
      'Ruang Peradilan Semu / Moot Court',
      'Ruang Dekanat & Layanan Mahasiswa',
    ],
    imagePlaceholder: {
      label: 'Gedung Fakultas Hukum',
      accentFrom: '#881337',
      accentTo: '#e11d48',
    },
  },
  {
    id: 'fai',
    code: 'FAI',
    entryNodeId: 'n-fai',
    name: 'Fakultas Agama Islam',
    category: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#15803d',
    coords: [-6.558404, 106.79315],
    floors: '3 Lantai',
    description:
      'Pusat perkuliahan dan kajian keislaman di bawah naungan Fakultas Agama Islam Universitas Ibn Khaldun Bogor.',
    facilities: [
      'Ruang Kuliah & Diskusi Keislaman',
      'Ruang Baca & Perpustakaan Fakultas',
      'Kantor Dekanat & Tata Usaha FAI',
    ],
    imagePlaceholder: {
      label: 'Gedung Fakultas Agama Islam',
      accentFrom: '#14532d',
      accentTo: '#16a34a',
    },
  },
  {
    id: 'fikes',
    code: 'FIKES',
    entryNodeId: 'n-fikes',
    name: 'Fakultas Ilmu Kesehatan',
    category: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#0d9488',
    coords: [-6.558548, 106.792262],
    floors: '3 Lantai',
    description:
      'Gedung perkuliahan dan praktik laboratorium kesehatan bagi mahasiswa dan dosen Fakultas Ilmu Kesehatan UIKA Bogor.',
    facilities: [
      'Ruang Kuliah & Seminar Kesehatan',
      'Laboratorium Praktikum Kesehatan',
      'Ruang Dekanat & Administrasi FIKES',
    ],
    imagePlaceholder: {
      label: 'Gedung Fakultas Ilmu Kesehatan',
      accentFrom: '#115e59',
      accentTo: '#14b8a6',
    },
  },
  {
    id: 'masjid-al-hijri-2',
    code: 'MSJ',
    entryNodeId: 'n-msj',
    name: 'Masjid Raya Al-Hijri 2',
    category: 'Ibadah & Landmark',
    filterGroup: 'ibadah',
    iconType: 'mosque',
    color: '#0f766e',
    coords: [-6.561275, 106.792613],
    isLandmark: true,
    floors: '2 Lantai',
    description:
      'Masjid ikonik sekaligus landmark utama di lingkungan kampus UIKA Bogor sebagai pusat ibadah, kajian, dan kegiatan keagamaan civitas akademika.',
    facilities: [
      'Ruang Sholat Utama & Balkon',
      'Area Wudhu & Penitipan Alas Kaki',
      'Selasar Kegiatan & Kajian Kampus',
    ],
    imagePlaceholder: {
      label: 'Masjid Raya Al-Hijri 2',
      accentFrom: '#134e4a',
      accentTo: '#d97706',
    },
  },
  {
    id: 'kantin',
    code: 'KTN',
    entryNodeId: 'n-ktn',
    name: 'Kantin UIKA',
    category: 'Fasilitas',
    filterGroup: 'fasilitas',
    iconType: 'facility',
    color: '#7c3aed',
    coords: [-6.561206, 106.792869],
    floors: '1 Lantai',
    description:
      'Area kantin kampus tempat mahasiswa, dosen, dan pengunjung bersantai serta membeli makanan dan minuman.',
    facilities: [
      'Aneka Makanan & Minuman',
      'Area Duduk',
      'Tempat Istirahat',
    ],
    imagePlaceholder: {
      label: 'Kantin UIKA',
      accentFrom: '#5b21b6',
      accentTo: '#7c3aed',
    },
  },
  {
    id: 'perpustakaan-uika',
    code: 'PERPUS',
    entryNodeId: 'n-perpus',
    name: 'Perpustakaan UIKA',
    category: 'Fasilitas',
    filterGroup: 'fasilitas',
    iconType: 'facility',
    color: '#7c3aed',
    coords: [-6.560637, 106.792905],
    floors: '2 Lantai',
    description:
      'Perpustakaan kampus UIKA Bogor yang menyediakan koleksi buku referensi, jurnal, dan ruang baca mahasiswa.',
    facilities: [
      'Koleksi Buku & Jurnal',
      'Ruang Baca',
      'Akses Wi-Fi Kampus',
    ],
    imagePlaceholder: {
      label: 'Perpustakaan UIKA',
      accentFrom: '#4c1d95',
      accentTo: '#7c3aed',
    },
  },
]
