# ARahin — Peta & Navigasi AR Kampus UIKA Bogor

**ARahin** (`arahin-uika.vercel.app`) adalah aplikasi web *mobile-first* berbasis **Single Page Application (SPA)** untuk peta satelit interaktif dan navigasi pejalan kaki **Web AR real-time** di lingkungan **Universitas Ibn Khaldun (UIKA) Bogor**.

## Fitur Utama
- **Peta Satelit Interaktif UIKA Bogor:** Citra satelit resolusi tinggi (Google Satellite dengan fallback otomatis Esri World Imagery) mencakup 11 lokasi gedung & fasilitas serta jaringan 49 titik dan 50 jalur pejalan kaki.
- **Pencarian Cepat & Filter Kategori:** Cari gedung berdasarkan nama, kode (`GATE`, `REK`, `FT`, `FKIP`, `FEB`, `FH`, `FAI`, `FIKES`, `MSJ`, `KTN`, `PERPUS`), atau filter kategori (`Fakultas`, `Administrasi`, `Ibadah`, `Fasilitas`).
- **Routing Pejalan Kaki Dijkstra:** Perhitungan rute jalan kaki terpendek, jarak meter Haversine, estimasi waktu tempuh, dan deteksi keluar jalur (*off-route*).
- **Real-Time Hybrid Web AR:** Kamera belakang fullscreen (`MediaDevices API`), panah navigasi 3D dual-chevron (`Three.js`), normalisasi sensor kompas lintas iOS Safari & Android Chrome (`DeviceOrientation API`), serta `MiniMap` satelit real-time.

## Menjalankan Proyek Secara Lokal
```bash
npm install
npm run dev
```

## Build & Verifikasi Produksi
```bash
npm run lint
npm run build
```
