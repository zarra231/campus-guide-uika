// ============================================================================
// MODUL MATEMATIKA GEOGRAFIS — ARAHIN
// ============================================================================
// Menyediakan perhitungan jarak Haversine (meter), arah geografis (Forward
// Azimuth / Bearing 0-360 derajat), dan estimasi waktu tempuh pejalan kaki.
// Kompatibel untuk koordinat DATA DUMMY Tahap 1-2 maupun koordinat GPS asli.
// ============================================================================

const EARTH_RADIUS_METERS = 6371000

function toRadians(degrees) {
  return (degrees * Math.PI) / 180
}

function toDegrees(radians) {
  return (radians * 180) / Math.PI
}

/**
 * Menghitung jarak antara dua koordinat [lat, lng] dalam satuan meter
 * menggunakan rumus Haversine.
 *
 * @param {[number, number]} coordA - Titik asal [lat, lng]
 * @param {[number, number]} coordB - Titik tujuan [lat, lng]
 * @returns {number} Jarak dalam meter
 */
export function calculateDistanceMeters(coordA, coordB) {
  if (
    !Array.isArray(coordA) ||
    !Array.isArray(coordB) ||
    coordA.length < 2 ||
    coordB.length < 2
  ) {
    return 0
  }

  const [lat1, lng1] = coordA
  const [lat2, lng2] = coordB

  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return 0
  }

  if (lat1 === lat2 && lng1 === lng2) return 0

  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)
  const radLat1 = toRadians(lat1)
  const radLat2 = toRadians(lat2)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(radLat1) *
      Math.cos(radLat2) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)

  const clampedA = Math.max(0, Math.min(1, a))
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA))
  return EARTH_RADIUS_METERS * c
}

/**
 * Menghitung sudut arah geografis (Forward Azimuth / Bearing) dari titik A
 * menuju titik B dalam rentang 0–360 derajat (0° = Utara, 90° = Timur).
 * Disiapkan untuk perhitungan rotasi panah Web AR pada tahap berikutnya.
 *
 * @param {[number, number]} coordA - Titik asal [lat, lng]
 * @param {[number, number]} coordB - Titik tujuan [lat, lng]
 * @returns {number} Sudut bearing dalam derajat [0, 360)
 */
export function calculateBearing(coordA, coordB) {
  if (
    !Array.isArray(coordA) ||
    !Array.isArray(coordB) ||
    coordA.length < 2 ||
    coordB.length < 2
  ) {
    return 0
  }

  const [lat1, lng1] = coordA
  const [lat2, lng2] = coordB

  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return 0
  }

  if (lat1 === lat2 && lng1 === lng2) return 0

  const radLat1 = toRadians(lat1)
  const radLat2 = toRadians(lat2)
  const dLng = toRadians(lng2 - lng1)

  const y = Math.sin(dLng) * Math.cos(radLat2)
  const x =
    Math.cos(radLat1) * Math.sin(radLat2) -
    Math.sin(radLat1) * Math.cos(radLat2) * Math.cos(dLng)

  const rawDegrees = toDegrees(Math.atan2(y, x))
  return (rawDegrees + 360) % 360
}

/**
 * Menghitung estimasi waktu jalan kaki berdasarkan jarak (meter) dan
 * kecepatan rata-rata pejalan kaki (default 1.3 m/detik).
 *
 * @param {number} distanceMeters - Jarak tempuh dalam meter
 * @param {number} [speedMps=1.3] - Kecepatan berjalan dalam m/detik
 * @returns {{ minutes: number, text: string }}
 */
export function estimateWalkingTime(distanceMeters, speedMps = 1.3) {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) {
    return {
      minutes: 0,
      text: 'Sudah di lokasi',
    }
  }

  const safeSpeed = speedMps > 0 ? speedMps : 1.3
  const rawMinutes = distanceMeters / safeSpeed / 60
  const minutes = Math.max(1, Math.round(rawMinutes))

  return {
    minutes,
    text: `± ${minutes} menit`,
  }
}
