import { useCallback, useEffect, useRef, useState } from 'react'

const CAMERA_CONSTRAINTS = {
  video: {
    facingMode: { ideal: 'environment' },
    width: { ideal: 1280 },
    height: { ideal: 720 },
  },
  audio: false,
}

export function useCamera() {
  const [status, setStatus] = useState('idle') // 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error'
  const [stream, setStream] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  const streamRef = useRef(null)
  const requestTokenRef = useRef(0)

  const stopTracks = (mediaStream) => {
    if (!mediaStream) return
    mediaStream.getTracks().forEach((track) => {
      try {
        track.stop()
      } catch {
        // Ignore already-ended track errors
      }
    })
  }

  const stopCamera = useCallback(() => {
    // Invalidate any in-flight getUserMedia promise
    requestTokenRef.current += 1
    if (streamRef.current) {
      stopTracks(streamRef.current)
      streamRef.current = null
    }
    setStream(null)
    setStatus('idle')
    setErrorMessage(null)
  }, [])

  const startCamera = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setStatus('unavailable')
      setErrorMessage(
        'Kamera tidak tersedia pada browser/perangkat ini. Menampilkan latar simulasi AR.'
      )
      return
    }

    // Stop any previous stream before opening a new one
    if (streamRef.current) {
      stopTracks(streamRef.current)
      streamRef.current = null
      setStream(null)
    }

    const token = requestTokenRef.current + 1
    requestTokenRef.current = token
    setStatus('requesting')
    setErrorMessage(null)

    try {
      const mediaStream =
        await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS)

      // If stopCamera or unmount happened while waiting for permission, immediately kill the stream
      if (requestTokenRef.current !== token) {
        stopTracks(mediaStream)
        return
      }

      streamRef.current = mediaStream
      setStream(mediaStream)
      setStatus('active')
      setErrorMessage(null)
    } catch (err) {
      if (requestTokenRef.current !== token) return

      const errName = err?.name || ''
      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError'
      ) {
        setStatus('denied')
        setErrorMessage(
          'Izin kamera ditolak. Panah 3D AR & Mini Map tetap dapat digunakan pada mode latar simulasi.'
        )
      } else if (
        errName === 'NotFoundError' ||
        errName === 'DevicesNotFoundError' ||
        errName === 'OverconstrainedError'
      ) {
        setStatus('unavailable')
        setErrorMessage(
          'Perangkat kamera tidak ditemukan. Menampilkan mode latar simulasi AR.'
        )
      } else {
        setStatus('error')
        setErrorMessage(
          'Kamera tidak dapat diakses saat ini (pastikan akses melalui HTTPS).'
        )
      }
    }
  }, [])

  // Guaranteed cleanup on unmount & pagehide so camera LED & battery are never leaked
  useEffect(() => {
    const handlePageHide = () => {
      requestTokenRef.current += 1
      if (streamRef.current) {
        stopTracks(streamRef.current)
        streamRef.current = null
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', handlePageHide)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', handlePageHide)
      }
      handlePageHide()
    }
  }, [])

  return {
    status,
    stream,
    errorMessage,
    startCamera,
    stopCamera,
  }
}
