// ============================================================================
// MESIN PELACAK NAVIGASI PEJALAN KAKI — ARAHIN (TAHAP 3)
// ============================================================================
// Fungsi murni untuk melacak progres pengguna sepanjang rute Dijkstra:
// - Kemajuan waypoint otomatis (threshold <= 8 meter + skip-ahead)
// - Sisa jarak nyata mengikuti segmen rute (bukan garis lurus)
// - Estimasi waktu & petunjuk belokan langkah berikutnya
// - Deteksi tiba di tujuan (<= 12 meter) & deteksi melenceng (off-route)
// - Interpolasi posisi halus sepanjang polyline untuk Mode Simulasi Berjalan
// ============================================================================

import {
  calculateBearing,
  calculateDistanceMeters,
  estimateWalkingTime,
} from './geoMath.js'

const WAYPOINT_REACHED_THRESHOLD_METERS = 8
const ARRIVED_THRESHOLD_METERS = 12
const OFF_ROUTE_BUFFER_METERS = 25

/**
 * Menghitung jarak tegak lurus pendekatan (meter) dari titik P ke segmen A-B.
 */
function distancePointToSegmentMeters(point, segA, segB) {
  if (
    !Array.isArray(point) ||
    !Array.isArray(segA) ||
    !Array.isArray(segB) ||
    point.length < 2 ||
    segA.length < 2 ||
    segB.length < 2
  ) {
    return Infinity
  }

  const [pLat, pLng] = point
  const [aLat, aLng] = segA
  const [bLat, bLng] = segB

  const abLat = bLat - aLat
  const abLng = bLng - aLng
  const abLenSq = abLat * abLat + abLng * abLng

  if (!Number.isFinite(abLenSq) || abLenSq === 0) {
    return calculateDistanceMeters(point, segA)
  }

  const apLat = pLat - aLat
  const apLng = pLng - aLng
  const t = Math.max(0, Math.min(1, (apLat * abLat + apLng * abLng) / abLenSq))
  const closest = [aLat + t * abLat, aLng + t * abLng]

  return calculateDistanceMeters(point, closest)
}

/**
 * Mengklasifikasikan sudut belokan dari segmen aktif menuju segmen berikutnya.
 *
 * @param {number} incomingBearing - Bearing segmen saat ini (0-360)
 * @param {number} outgoingBearing - Bearing segmen berikutnya (0-360)
 * @returns {{ turnType: string, turnInstruction: string }}
 */
function classifyTurnInstruction(incomingBearing, outgoingBearing) {
  // Normalisasi selisih sudut ke rentang [-180, +180)
  // Positif = belok kanan, Negatif = belok kiri
  const delta = ((outgoingBearing - incomingBearing + 540) % 360) - 180
  const absDelta = Math.abs(delta)

  if (absDelta <= 20) {
    return { turnType: 'straight', turnInstruction: 'Lurus ke depan' }
  }
  if (delta > 20 && delta <= 60) {
    return { turnType: 'slight-right', turnInstruction: 'Serong kanan' }
  }
  if (delta > 60 && delta <= 135) {
    return { turnType: 'right', turnInstruction: 'Belok kanan' }
  }
  if (delta < -20 && delta >= -60) {
    return { turnType: 'slight-left', turnInstruction: 'Serong kiri' }
  }
  if (delta < -60 && delta >= -135) {
    return { turnType: 'left', turnInstruction: 'Belok kiri' }
  }
  return { turnType: 'u-turn', turnInstruction: 'Putar balik' }
}

/**
 * Mengevaluasi progres navigasi pengguna terhadap rute Dijkstra aktif.
 *
 * @param {[number, number] | null} userCoords
 * @param {{ coordinates: Array<[number, number]>, nodes?: Array<object> } | null} route
 * @param {number} [currentWaypointIndex=1]
 */
export function evaluateNavigationProgress(
  userCoords,
  route,
  currentWaypointIndex = 1
) {
  const coordinates = route?.coordinates
  if (
    !Array.isArray(userCoords) ||
    userCoords.length < 2 ||
    !Number.isFinite(userCoords[0]) ||
    !Number.isFinite(userCoords[1]) ||
    !Array.isArray(coordinates) ||
    coordinates.length < 2
  ) {
    return null
  }

  const lastIndex = coordinates.length - 1
  const safeWaypointIndex = Number.isFinite(currentWaypointIndex)
    ? currentWaypointIndex
    : 1
  let wpIndex = Math.max(1, Math.min(lastIndex, safeWaypointIndex))

  // 1. Jika pengguna berada sangat dekat di atas segmen yang lebih maju
  //    (misal saat slider simulasi digeser atau berjalan cepat), majukan wpIndex
  let bestSegIndex = wpIndex
  let bestSegDist = distancePointToSegmentMeters(
    userCoords,
    coordinates[wpIndex - 1],
    coordinates[wpIndex]
  )

  for (let i = wpIndex + 1; i <= lastIndex; i += 1) {
    const segDist = distancePointToSegmentMeters(
      userCoords,
      coordinates[i - 1],
      coordinates[i]
    )
    if (segDist <= 12 && segDist + 2 < bestSegDist) {
      bestSegDist = segDist
      bestSegIndex = i
    }
  }
  wpIndex = bestSegIndex

  // 2. Majukan waypoint otomatis jika jarak ke waypoint aktif <= 8 meter
  //    atau jika pengguna sudah lebih dekat ke waypoint berikutnya
  while (wpIndex < lastIndex) {
    const distToActive = calculateDistanceMeters(userCoords, coordinates[wpIndex])
    if (distToActive <= WAYPOINT_REACHED_THRESHOLD_METERS) {
      wpIndex += 1
      continue
    }

    const distToNext = calculateDistanceMeters(
      userCoords,
      coordinates[wpIndex + 1]
    )
    const segLenNext = calculateDistanceMeters(
      coordinates[wpIndex],
      coordinates[wpIndex + 1]
    )

    if (distToNext < distToActive && distToNext < segLenNext) {
      wpIndex += 1
      continue
    }

    break
  }

  const activeWaypointCoord = coordinates[wpIndex]
  const prevWaypointCoord = coordinates[wpIndex - 1]
  const destinationCoord = coordinates[lastIndex]

  const distanceToNextWaypointRaw = calculateDistanceMeters(
    userCoords,
    activeWaypointCoord
  )
  const distanceToDestinationRaw = calculateDistanceMeters(
    userCoords,
    destinationCoord
  )

  const isArrived = distanceToDestinationRaw <= ARRIVED_THRESHOLD_METERS

  // Hitung sisa jarak nyata mengikuti segmen rute (bukan garis lurus)
  let remainingDistanceRaw = distanceToNextWaypointRaw
  for (let i = wpIndex; i < lastIndex; i += 1) {
    remainingDistanceRaw += calculateDistanceMeters(
      coordinates[i],
      coordinates[i + 1]
    )
  }

  const remainingDistanceMeters = isArrived
    ? 0
    : Math.max(0, Math.round(remainingDistanceRaw))
  const distanceToNextWaypoint = isArrived
    ? 0
    : Math.max(0, Math.round(distanceToNextWaypointRaw))

  const { minutes: remainingMinutes, text: remainingTimeText } =
    estimateWalkingTime(remainingDistanceMeters)

  // Bearing dari posisi pengguna menuju waypoint aktif berikutnya (0-360°, siap untuk Tahap 4 AR)
  const bearingToNextWaypoint = Math.round(
    calculateBearing(userCoords, activeWaypointCoord)
  )

  // Petunjuk arah langkah berikutnya
  let turnType = 'arrive'
  let turnInstruction = 'Menuju pintu masuk tujuan'

  if (isArrived) {
    turnType = 'arrive'
    turnInstruction = 'Anda telah sampai di tujuan'
  } else if (wpIndex < lastIndex) {
    const incomingBearing = calculateBearing(
      prevWaypointCoord,
      activeWaypointCoord
    )
    const outgoingBearing = calculateBearing(
      activeWaypointCoord,
      coordinates[wpIndex + 1]
    )
    const turn = classifyTurnInstruction(incomingBearing, outgoingBearing)
    turnType = turn.turnType
    turnInstruction = turn.turnInstruction
  }

  // Deteksi off-route: jarak ke waypoint aktif DAN sebelumnya sama-sama > panjang segmen + 25m
  const distToPrevRaw = calculateDistanceMeters(userCoords, prevWaypointCoord)
  const activeSegmentLength = calculateDistanceMeters(
    prevWaypointCoord,
    activeWaypointCoord
  )
  const offRouteLimit = activeSegmentLength + OFF_ROUTE_BUFFER_METERS
  const isOffRoute =
    !isArrived &&
    distanceToNextWaypointRaw > offRouteLimit &&
    distToPrevRaw > offRouteLimit

  // Siapkan split polyline untuk visualisasi dua warna di peta
  const passedCoordinates = [...coordinates.slice(0, wpIndex), userCoords]
  const remainingCoordinates = [userCoords, ...coordinates.slice(wpIndex)]

  return {
    activeWaypointIndex: wpIndex,
    activeWaypointCoord,
    activeWaypointNode: route.nodes?.[wpIndex] || null,
    distanceToNextWaypoint,
    bearingToNextWaypoint,
    remainingDistanceMeters,
    remainingMinutes,
    remainingTimeText,
    turnType,
    turnInstruction,
    isArrived,
    isOffRoute,
    passedCoordinates,
    remainingCoordinates,
  }
}

/**
 * Menghitung posisi interpolasi halus [lat, lng] di sepanjang polyline rute
 * berdasarkan rasio progres (0 sampai 1) proporsional terhadap jarak nyata (meter).
 *
 * @param {Array<[number, number]>} routeCoordinates
 * @param {number} progressRatio - Nilai dalam rentang [0, 1]
 * @returns {[number, number] | null}
 */
export function interpolatePositionAlongRoute(routeCoordinates, progressRatio) {
  if (!Array.isArray(routeCoordinates) || routeCoordinates.length === 0) {
    return null
  }
  if (routeCoordinates.length === 1) {
    return routeCoordinates[0]
  }

  const ratio = Math.max(0, Math.min(1, Number(progressRatio) || 0))
  if (ratio === 0) return routeCoordinates[0]
  if (ratio === 1) return routeCoordinates[routeCoordinates.length - 1]

  const segmentLengths = []
  let totalLength = 0

  for (let i = 0; i < routeCoordinates.length - 1; i += 1) {
    const len = calculateDistanceMeters(
      routeCoordinates[i],
      routeCoordinates[i + 1]
    )
    segmentLengths.push(len)
    totalLength += len
  }

  if (totalLength <= 0) {
    return routeCoordinates[0]
  }

  const targetDistance = totalLength * ratio
  let accumulated = 0

  for (let i = 0; i < segmentLengths.length; i += 1) {
    const segLen = segmentLengths[i]
    if (accumulated + segLen >= targetDistance || i === segmentLengths.length - 1) {
      const localRatio =
        segLen > 0 ? Math.max(0, Math.min(1, (targetDistance - accumulated) / segLen)) : 0
      const [latA, lngA] = routeCoordinates[i]
      const [latB, lngB] = routeCoordinates[i + 1]

      return [
        Number((latA + (latB - latA) * localRatio).toFixed(6)),
        Number((lngA + (lngB - lngA) * localRatio).toFixed(6)),
      ]
    }
    accumulated += segLen
  }

  return routeCoordinates[routeCoordinates.length - 1]
}
