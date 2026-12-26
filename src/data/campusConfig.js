// ============================================================================
// KONFIGURASI PETA ARAHIN — UNIVERSITAS IBN KHALDUN (UIKA) BOGOR
// ============================================================================
// Produksi 100% menggunakan koordinat GPS asli kawasan UIKA Bogor dengan 2 gaya
// peta gratis tanpa API Key:
// 1. Peta (OpenStreetMap lembut & modern — tanpa API Key)
// 2. Satelit (Google Satellite tajam zoom 17–20 + Esri World Imagery fallback)
// ============================================================================

export const DEFAULT_MAP_STYLE_ID = 'osm'

export const MAP_STYLES = [
  {
    id: 'osm',
    label: 'Peta',
    fullLabel: 'Peta Bersih',
    description: 'Peta jalan modern terang & lembut (OpenStreetMap)',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxNativeZoom: 19,
      maxZoom: 21,
      attribution: '© OpenStreetMap contributors',
      className: 'campus-clean-osm-tiles',
    },
  },
  {
    id: 'satellite',
    label: 'Satelit',
    fullLabel: 'Satelit UIKA',
    description: 'Citra satelit tajam kawasan UIKA Bogor (Google Satellite)',
    url: 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    options: {
      subdomains: ['0', '1', '2', '3'],
      maxNativeZoom: 20,
      maxZoom: 21,
      attribution: '© Google Satellite',
    },
    fallbackUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    fallbackOptions: {
      maxNativeZoom: 17,
      maxZoom: 21,
      attribution: 'Tiles © Esri',
    },
  },
]

// Sumber tile opsional tambahan khusus panel Developer Coordinate Picker
export const PICKER_EXTRA_TILE_SOURCES = [
  ...MAP_STYLES,
  {
    id: 'google-hybrid',
    label: 'Satelit + Label',
    fullLabel: 'Satelit + Label',
    description: 'Foto satelit dengan label gedung Google (khusus tagging)',
    url: 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    options: {
      subdomains: ['0', '1', '2', '3'],
      maxNativeZoom: 20,
      maxZoom: 21,
      attribution: '© Google Hybrid',
    },
  },
]

export function getMapStyleById(styleId) {
  return (
    PICKER_EXTRA_TILE_SOURCES.find((style) => style.id === styleId) ||
    MAP_STYLES[0]
  )
}

export const CAMPUS_CONFIG = {
  name: 'ARahin',
  subtitle: 'Navigasi AR Kampus UIKA Bogor',
  campusName: 'Universitas Ibn Khaldun (UIKA) Bogor',
  shortName: 'UIKA Bogor',

  realCampus: {
    // Pusat peta default mencakup seluruh 9 lokasi kampus UIKA Bogor
    center: [-6.56, 106.7928],
    defaultZoom: 17,
    focusBuildingZoom: 19,
    minZoom: 15,
    maxZoom: 21,
    defaultStyleId: DEFAULT_MAP_STYLE_ID,
    // Poligon batas area kampus UIKA Bogor untuk highlight zona halus pada peta
    campusZonePolygon: [
      [-6.56152, 106.7918],
      [-6.56152, 106.7929],
      [-6.56055, 106.79365],
      [-6.55945, 106.79395],
      [-6.5582, 106.79355],
      [-6.5582, 106.79205],
      [-6.55995, 106.79175],
      [-6.56095, 106.79175],
    ],
  },
}
