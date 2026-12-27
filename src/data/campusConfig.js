// ============================================================================
// KONFIGURASI PETA ARAHIN — UNIVERSITAS IBN KHALDUN (UIKA) BOGOR
// ============================================================================
// Produksi 100% menggunakan Citra Satelit GPS asli kawasan UIKA Bogor:
// - Utama: Google Satellite multi-subdomain (tajam di zoom 17–20)
// - Fallback otomatis: Esri World Imagery (bila tileerror > 3)
// - Khusus Dev Coordinate Picker: tersedia opsi tambahan "Satelit + Label"
// ============================================================================

export const DEFAULT_MAP_STYLE_ID = 'satellite'

export const SATELLITE_STYLE = {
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
}

export const MAP_STYLES = [SATELLITE_STYLE]

// Sumber tile khusus panel Developer Coordinate Picker
export const PICKER_EXTRA_TILE_SOURCES = [
  SATELLITE_STYLE,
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
    fallbackUrl: SATELLITE_STYLE.fallbackUrl,
    fallbackOptions: SATELLITE_STYLE.fallbackOptions,
  },
]

export function getMapStyleById(styleId) {
  return (
    PICKER_EXTRA_TILE_SOURCES.find((style) => style.id === styleId) ||
    SATELLITE_STYLE
  )
}

export const CAMPUS_CONFIG = {
  name: 'ARahin',
  subtitle: 'Navigasi AR Kampus UIKA Bogor',
  campusName: 'Universitas Ibn Khaldun (UIKA) Bogor',
  shortName: 'UIKA Bogor',

  realCampus: {
    // Pusat peta default mencakup seluruh 11 lokasi kampus UIKA Bogor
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
