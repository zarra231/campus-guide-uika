import { useCallback, useEffect, useRef, useState } from 'react'
import { normalizeAngle } from '../engine/arMath'

const COMPASS_DETECT_TIMEOUT_MS = 1800

function detectNeedsIOSPermission() {
  return (
    typeof window !== 'undefined' &&
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    typeof window.DeviceOrientationEvent.requestPermission === 'function'
  )
}

function getScreenOrientationAngle() {
  if (typeof window === 'undefined') return 0
  if (typeof window.screen?.orientation?.angle === 'number') {
    return window.screen.orientation.angle
  }
  if (typeof window.orientation === 'number') {
    return window.orientation
  }
  return 0
}

export function useCompass() {
  const needsPermission = detectNeedsIOSPermission()

  const [status, setStatus] = useState('idle') // 'idle' | 'needs-permission' | 'listening' | 'active' | 'denied' | 'unsupported'
  const [heading, setHeading] = useState(null)
  const [isAbsolute, setIsAbsolute] = useState(false)

  const permissionGrantedRef = useRef(!needsPermission)
  const hasReadingRef = useRef(false)
  const receivedAbsoluteRef = useRef(false)
  const timeoutRef = useRef(null)
  const listenersAttachedRef = useRef(false)
  const absoluteHandlerRef = useRef(null)
  const standardHandlerRef = useRef(null)

  const detachListeners = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (listenersAttachedRef.current && typeof window !== 'undefined') {
      if (absoluteHandlerRef.current) {
        window.removeEventListener(
          'deviceorientationabsolute',
          absoluteHandlerRef.current,
          true
        )
          absoluteHandlerRef.current = null
      }
      if (standardHandlerRef.current) {
        window.removeEventListener(
          'deviceorientation',
          standardHandlerRef.current,
          true
        )
        standardHandlerRef.current = null
      }
      listenersAttachedRef.current = false
    }
  }, [])

  const attachOrientationListeners = useCallback(() => {
    if (typeof window === 'undefined') return

    detachListeners()
    hasReadingRef.current = false
    receivedAbsoluteRef.current = false
    setStatus('listening')

    const processEvent = (event, fromAbsoluteEvent) => {
      let nextHeading = null
      let eventIsAbsolute = false

      // Priority 1: iOS Safari webkitCompassHeading (0 = North, clockwise)
      if (
        typeof event.webkitCompassHeading === 'number' &&
        Number.isFinite(event.webkitCompassHeading)
      ) {
        nextHeading = normalizeAngle(event.webkitCompassHeading)
        eventIsAbsolute = true
      } else if (typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
        // Once true deviceorientationabsolute fires, ignore & detach standard listener to avoid double 60Hz callbacks
        if (!fromAbsoluteEvent && receivedAbsoluteRef.current && !event.absolute) {
          return
        }
        const screenAngle = getScreenOrientationAngle()
        nextHeading = normalizeAngle(360 - event.alpha + screenAngle)
        eventIsAbsolute = Boolean(fromAbsoluteEvent || event.absolute)

        if (fromAbsoluteEvent && !receivedAbsoluteRef.current) {
          receivedAbsoluteRef.current = true
          if (standardHandlerRef.current) {
            window.removeEventListener(
              'deviceorientation',
              standardHandlerRef.current,
              true
            )
            standardHandlerRef.current = null
          }
        } else if (eventIsAbsolute) {
          receivedAbsoluteRef.current = true
        }
      }

      if (nextHeading === null) return

      if (!hasReadingRef.current) {
        hasReadingRef.current = true
        if (timeoutRef.current) {
          window.clearTimeout(timeoutRef.current)
          timeoutRef.current = null
        }
      }

      setHeading(Math.round(nextHeading))
      setIsAbsolute(eventIsAbsolute)
      setStatus('active')
    }

    const handleAbsolute = (event) => processEvent(event, true)
    const handleStandard = (event) => processEvent(event, false)

    absoluteHandlerRef.current = handleAbsolute
    standardHandlerRef.current = handleStandard

    window.addEventListener('deviceorientationabsolute', handleAbsolute, true)
    window.addEventListener('deviceorientation', handleStandard, true)
    listenersAttachedRef.current = true

    // Auto-detect devices without magnetometer (e.g., laptops/desktops) after 1.8s
    timeoutRef.current = window.setTimeout(() => {
      if (!hasReadingRef.current) {
        detachListeners()
        setStatus('unsupported')
      }
    }, COMPASS_DETECT_TIMEOUT_MS)
  }, [detachListeners])

  const startCompass = useCallback(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.DeviceOrientationEvent === 'undefined'
    ) {
      setStatus('unsupported')
      return
    }

    if (needsPermission && !permissionGrantedRef.current) {
      setStatus('needs-permission')
      return
    }

    attachOrientationListeners()
  }, [needsPermission, attachOrientationListeners])

  // Must be triggered directly inside a user click event on iOS Safari
  const requestPermission = useCallback(async () => {
    if (!detectNeedsIOSPermission()) {
      permissionGrantedRef.current = true
      attachOrientationListeners()
      return 'granted'
    }

    try {
      const response = await window.DeviceOrientationEvent.requestPermission()
      if (response === 'granted') {
        permissionGrantedRef.current = true
        attachOrientationListeners()
        return 'granted'
      }
      setStatus('denied')
      return 'denied'
    } catch {
      setStatus('denied')
      return 'denied'
    }
  }, [attachOrientationListeners])

  const stopCompass = useCallback(() => {
    detachListeners()
    hasReadingRef.current = false
    receivedAbsoluteRef.current = false
    setHeading(null)
    setIsAbsolute(false)
    setStatus('idle')
  }, [detachListeners])

  useEffect(() => {
    return () => {
      detachListeners()
    }
  }, [detachListeners])

  return {
    status,
    heading,
    isAbsolute,
    needsPermission,
    requestPermission,
    startCompass,
    stopCompass,
  }
}
