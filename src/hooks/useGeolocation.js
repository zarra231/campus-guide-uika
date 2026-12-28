import { useCallback, useEffect, useRef, useState } from 'react'
import { CAMPUS_CONFIG } from '../data/campusConfig'
import { calculateDistanceMeters } from '../engine/geoMath'

const OUTSIDE_CAMPUS_RADIUS_METERS = 500
const MAX_ACCEPTED_NOISE_ACCURACY_METERS = 60
const LOW_ACCURACY_THRESHOLD_METERS = 25

const GEOLOCATION_OPTIONS = {
  enableHighAccuracy: true,
  maximumAge: 2000,
  timeout: 10000,
}

export function useGeolocation({ onPosition } = {}) {
  const [status, setStatus] = useState('idle') // 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error'
  const [coords, setCoords] = useState(null)
  const [accuracy, setAccuracy] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  const watchIdRef = useRef(null)
  const hasFixRef = useRef(false)
  const onPositionRef = useRef(onPosition)

  useEffect(() => {
    onPositionRef.current = onPosition
  }, [onPosition])

  const stopTracking = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    hasFixRef.current = false
    setStatus('idle')
    setErrorMessage(null)
  }, [])

  const startTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable')
      setErrorMessage(
        'Browser Anda tidak mendukung layanan GPS. Anda tetap dapat memilih titik awal rute secara manual.'
      )
      return
    }

    // Clear any prior watch before starting a fresh one
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }

    setStatus('requesting')
    setErrorMessage(null)

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy: rawAccuracy } = position.coords
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          return
        }
        const nextAccuracy = Number.isFinite(rawAccuracy)
          ? Math.round(rawAccuracy)
          : null

        // Simple noise filter: once a fix exists, ignore wild GPS jumps (> 60m)
        if (
          hasFixRef.current &&
          nextAccuracy !== null &&
          nextAccuracy > MAX_ACCEPTED_NOISE_ACCURACY_METERS
        ) {
          return
        }

        hasFixRef.current = true
        const nextCoords = [
          Number(latitude.toFixed(6)),
          Number(longitude.toFixed(6)),
        ]
        setCoords(nextCoords)
        setAccuracy(nextAccuracy)
        setStatus('active')
        setErrorMessage(null)
        onPositionRef.current?.(nextCoords, nextAccuracy)
      },
      (geoError) => {
        if (geoError.code === 1) {
          setStatus('denied')
          setErrorMessage(
            'Izin akses lokasi ditolak. Aktifkan izin lokasi di browser Anda atau pilih titik awal rute secara manual.'
          )
        } else if (geoError.code === 2) {
          setStatus('error')
          setErrorMessage(
            'Sinyal GPS belum tersedia. Pastikan layanan lokasi/GPS perangkat aktif.'
          )
        } else if (geoError.code === 3) {
          setStatus('error')
          setErrorMessage(
            'Permintaan lokasi melebihi batas waktu. Coba lagi di ruang terbuka atau pilih titik awal secara manual.'
          )
        } else {
          setStatus('error')
          setErrorMessage(
            'Terjadi kendala saat membaca lokasi GPS perangkat Anda.'
          )
        }
      },
      GEOLOCATION_OPTIONS
    )
  }, [])

  // Always clear active geolocation watcher on unmount
  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
    }
  }, [])

  const distanceFromCampusMeters = coords
    ? Math.round(
        calculateDistanceMeters(coords, CAMPUS_CONFIG.realCampus.center)
      )
    : null

  const isOutsideCampus =
    distanceFromCampusMeters !== null &&
    distanceFromCampusMeters > OUTSIDE_CAMPUS_RADIUS_METERS

  const isLowAccuracy =
    accuracy !== null && accuracy > LOW_ACCURACY_THRESHOLD_METERS

  return {
    status,
    coords,
    accuracy,
    isLowAccuracy,
    errorMessage,
    isOutsideCampus,
    distanceFromCampusMeters,
    startTracking,
    stopTracking,
  }
}
