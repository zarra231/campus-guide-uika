// ============================================================================
// MODUL MATEMATIKA WEB AR — CAMPUSGUIDE (TAHAP 4)
// ============================================================================
// Menghitung sudut rotasi panah 3D relatif terhadap arah hadap perangkat,
// selisih sudut terpendek lintas batas 359° <-> 0°, low-pass filter smoothing,
// dan pemetaan instruksi arah AR real-time.
// ============================================================================

/**
 * Menormalisasi sembarang sudut derajat ke rentang [0, 360).
 */
export function normalizeAngle(deg) {
  if (!Number.isFinite(deg)) return 0
  return ((deg % 360) + 360) % 360
}

/**
 * Menghitung sudut panah AR relatif terhadap arah hadap perangkat:
 *   theta_panah = ((targetBearing - deviceHeading) % 360 + 360) % 360
 *
 * 0° = lurus ke depan, 90° = kanan, 180° = belakang, 270° = kiri.
 *
 * @param {number} targetBearing - Arah geografis ke waypoint berikutnya (0-360°)
 * @param {number} deviceHeading - Arah hadap kompas perangkat (0-360°)
 * @returns {number} Sudut relatif dalam rentang [0, 360)
 */
export function computeRelativeArrowAngle(targetBearing, deviceHeading) {
  if (!Number.isFinite(targetBearing) || !Number.isFinite(deviceHeading)) {
    return 0
  }
  return (((targetBearing - deviceHeading) % 360) + 360) % 360
}

/**
 * Menghitung selisih sudut terpendek dari `fromDeg` ke `toDeg`
 * dalam rentang [-180, +180) agar rotasi tidak melompat memutar jauh
 * saat melewati batas 359° <-> 0°.
 *
 * @param {number} fromDeg
 * @param {number} toDeg
 * @returns {number} Delta sudut dalam rentang [-180, +180)
 */
export function shortestAngleDelta(fromDeg, toDeg) {
  if (!Number.isFinite(fromDeg) || !Number.isFinite(toDeg)) return 0
  return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180
}

/**
 * Low-pass filter halus untuk meredam getaran sensor kompas menggunakan
 * `shortestAngleDelta`.
 *
 * @param {number} currentDeg - Sudut saat ini (0-360°)
 * @param {number} targetDeg - Sudut target (0-360°)
 * @param {number} [factor=0.14] - Faktor smoothing (0..1)
 * @returns {number} Sudut baru dalam rentang [0, 360)
 */
export function smoothAngle(currentDeg, targetDeg, factor = 0.14) {
  const safeCurrent = normalizeAngle(currentDeg)
  const safeTarget = normalizeAngle(targetDeg)
  const safeFactor = Math.max(0.01, Math.min(1, Number(factor) || 0.14))
  const delta = shortestAngleDelta(safeCurrent, safeTarget)
  return normalizeAngle(safeCurrent + delta * safeFactor)
}

/**
 * Mengembalikan panduan teks, kunci ikon, dan warna aksen berdasarkan
 * sudut relatif panah AR (0-360°).
 *
 * @param {number} relativeAngleDeg
 * @returns {{ key: string, label: string, shortLabel: string, accent: 'emerald' | 'teal' | 'amber' | 'rose' }}
 */
export function getARGuidance(relativeAngleDeg) {
  const angle = normalizeAngle(relativeAngleDeg)

  if (angle >= 340 || angle <= 20) {
    return {
      key: 'straight',
      label: 'Lurus ke depan',
      shortLabel: 'Lurus',
      accent: 'emerald',
    }
  }
  if (angle > 20 && angle <= 60) {
    return {
      key: 'slight-right',
      label: 'Serong kanan',
      shortLabel: 'Serong Kanan',
      accent: 'teal',
    }
  }
  if (angle > 60 && angle <= 135) {
    return {
      key: 'right',
      label: 'Belok kanan',
      shortLabel: 'Belok Kanan',
      accent: 'amber',
    }
  }
  if (angle > 135 && angle <= 224) {
    return {
      key: 'u-turn',
      label: 'Putar balik',
      shortLabel: 'Putar Balik',
      accent: 'rose',
    }
  }
  if (angle > 224 && angle <= 299) {
    return {
      key: 'left',
      label: 'Belok kiri',
      shortLabel: 'Belok Kiri',
      accent: 'amber',
    }
  }
  return {
    key: 'slight-left',
    label: 'Serong kiri',
    shortLabel: 'Serong Kiri',
    accent: 'teal',
  }
}
