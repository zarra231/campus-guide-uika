import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { Maximize2, Minimize2 } from 'lucide-react'
import {
  CAMPUS_CONFIG,
  DEFAULT_MAP_STYLE_ID,
  getMapStyleById,
} from '../../data/campusConfig'

function createHeadingUserIcon(headingDeg = 0) {
  const safeHeading = Number.isFinite(headingDeg) ? Math.round(headingDeg) : 0
  return L.divIcon({
    className: 'campus-start-wrapper',
    html: `
      <div class="ar-minimap-user" style="transform: translate(-50%, -50%);">
        <div class="ar-minimap-user__cone" style="transform: rotate(${safeHeading}deg);"></div>
        <div class="ar-minimap-user__dot"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function createDestinationMiniIcon(code = 'END', color = '#059669') {
  const safeCode = escapeHtml(code)
  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(String(color))
    ? color
    : '#059669'
  return L.divIcon({
    className: 'campus-pin-wrapper',
    html: `
      <div style="transform: translate(-50%, -50%); background:${safeColor}; color:#fff; border:2px solid #fff; border-radius:9999px; padding:2px 6px; font-size:9px; font-weight:800; letter-spacing:0.04em; box-shadow:0 3px 8px rgba(0,0,0,0.45); white-space:nowrap;">
        ${safeCode}
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

export default function MiniMap({
  userCoords,
  activeHeading = 0,
  activeRoute,
  navigationProgress,
  destinationBuilding,
  mapStyleId = DEFAULT_MAP_STYLE_ID,
  isExpanded: controlledExpanded,
  onToggleExpand,
}) {
  const [internalExpanded, setInternalExpanded] = useState(false)
  const isExpanded =
    typeof controlledExpanded === 'boolean'
      ? controlledExpanded
      : internalExpanded

  const handleToggleExpand = () => {
    if (onToggleExpand) {
      onToggleExpand()
    } else {
      setInternalExpanded((prev) => !prev)
    }
  }

  const [mapInstance, setMapInstance] = useState(null)
  const containerRef = useRef(null)
  const userMarkerRef = useRef(null)
  const latestUserCoordsRef = useRef(userCoords)

  useEffect(() => {
    latestUserCoordsRef.current = userCoords
  }, [userCoords])

  const initialCenterRef = useRef(
    userCoords ||
      activeRoute?.coordinates?.[0] ||
      CAMPUS_CONFIG.realCampus.center
  )

  // 1. Initialize Leaflet MiniMap once & publish via mapInstance state
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let isDestroyed = false

    const map = L.map(container, {
      crs: L.CRS.EPSG3857,
      center: initialCenterRef.current,
      zoom: 18,
      minZoom: 15,
      maxZoom: 21,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
    })

    const rafId = window.requestAnimationFrame(() => {
      if (!isDestroyed) {
        map.invalidateSize({ animate: false })
      }
    })

    setMapInstance(map)

    return () => {
      isDestroyed = true
      window.cancelAnimationFrame(rafId)
      userMarkerRef.current = null
      map.remove()
      setMapInstance(null)
    }
  }, [])

  // 2. Anti-blank ResizeObserver (also smoothly handles expand/collapse)
  useEffect(() => {
    const container = containerRef.current
    if (!mapInstance || !container) return

    const rafId = window.requestAnimationFrame(() => {
      mapInstance.invalidateSize({ animate: false })
    })

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        mapInstance.invalidateSize({ animate: false })
      })
      resizeObserver.observe(container)
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
    }
  }, [mapInstance])

  // 3. Base Tile Layer bound cleanly to [mapInstance, mapStyleId]
  useEffect(() => {
    if (!mapInstance) return

    const style = getMapStyleById(mapStyleId)
    let isCancelled = false
    let errorCount = 0
    let switchedToFallback = false
    let activeTileLayer = null

    const mountMiniTileLayer = (url, options, isFallbackLayer = false) => {
      if (activeTileLayer && mapInstance.hasLayer(activeTileLayer)) {
        mapInstance.removeLayer(activeTileLayer)
      }

      const { crossOrigin: _omitCrossOrigin, ...safeOptions } = options || {}
      const tileLayer = L.tileLayer(url, safeOptions)

      tileLayer.on('tileerror', (event) => {
        if (isCancelled) return
        const failedUrl = event?.tile?.src || url
        errorCount += 1

        if (
          !isFallbackLayer &&
          style.fallbackUrl &&
          !switchedToFallback &&
          errorCount > 3
        ) {
          switchedToFallback = true
          errorCount = 0
          console.warn(
            '[MiniMap] Tile satelit utama gagal > 3 kali, beralih ke Esri World Imagery.'
          )
          mountMiniTileLayer(style.fallbackUrl, style.fallbackOptions, true)
          return
        }

        console.warn('[MiniMap] Tile gagal dimuat:', failedUrl)
      })

      tileLayer.addTo(mapInstance)
      tileLayer.bringToBack()
      activeTileLayer = tileLayer
      mapInstance.invalidateSize({ animate: false })
    }

    mountMiniTileLayer(style.url, style.options, false)

    const rafId = window.requestAnimationFrame(() => {
      if (!isCancelled) {
        mapInstance.invalidateSize({ animate: false })
      }
    })

    return () => {
      isCancelled = true
      window.cancelAnimationFrame(rafId)
      if (activeTileLayer && mapInstance.hasLayer(activeTileLayer)) {
        mapInstance.removeLayer(activeTileLayer)
      }
      activeTileLayer = null
    }
  }, [mapInstance, mapStyleId])

  // 4. Re-center after expand/collapse CSS transition completes
  useEffect(() => {
    if (!mapInstance) return
    const timer = window.setTimeout(() => {
      mapInstance.invalidateSize({ animate: false })
      if (latestUserCoordsRef.current) {
        mapInstance.setView(latestUserCoordsRef.current, 18, { animate: false })
      }
    }, 220)
    return () => window.clearTimeout(timer)
  }, [mapInstance, isExpanded])

  // 5. User Heading Marker bound cleanly to mapInstance
  useEffect(() => {
    if (!mapInstance) return

    return () => {
      if (userMarkerRef.current && mapInstance.hasLayer(userMarkerRef.current)) {
        mapInstance.removeLayer(userMarkerRef.current)
      }
      userMarkerRef.current = null
    }
  }, [mapInstance])

  useEffect(() => {
    if (!mapInstance || !userCoords) return

    const icon = createHeadingUserIcon(activeHeading)
    if (
      !userMarkerRef.current ||
      !mapInstance.hasLayer(userMarkerRef.current)
    ) {
      userMarkerRef.current = L.marker(userCoords, {
        icon,
        interactive: false,
        zIndexOffset: 600,
      }).addTo(mapInstance)
    } else {
      userMarkerRef.current.setLatLng(userCoords)
      userMarkerRef.current.setIcon(icon)
    }

    mapInstance.panTo(userCoords, {
      animate: true,
      duration: 0.25,
      noMoveStart: true,
    })
  }, [mapInstance, userCoords, activeHeading])

  // 6. Remaining Route Polyline & Destination Marker bound to mapInstance
  useEffect(() => {
    if (!mapInstance) return

    const overlayGroup = L.layerGroup().addTo(mapInstance)

    const remainingCoords =
      navigationProgress?.remainingCoordinates?.length >= 2
        ? navigationProgress.remainingCoordinates
        : activeRoute?.coordinates

    if (Array.isArray(remainingCoords) && remainingCoords.length >= 2) {
      L.polyline(remainingCoords, {
        color: '#ffffff',
        weight: 6,
        opacity: 0.92,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(overlayGroup)

      L.polyline(remainingCoords, {
        color: '#059669',
        weight: 3.5,
        opacity: 0.98,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(overlayGroup)
    }

    const destCoord =
      destinationBuilding?.coords ||
      activeRoute?.coordinates?.[activeRoute.coordinates.length - 1]

    if (destCoord) {
      L.marker(destCoord, {
        icon: createDestinationMiniIcon(
          destinationBuilding?.code || 'TUJ',
          destinationBuilding?.color || '#059669'
        ),
        interactive: false,
        zIndexOffset: 500,
      }).addTo(overlayGroup)
    }

    return () => {
      if (mapInstance.hasLayer(overlayGroup)) {
        mapInstance.removeLayer(overlayGroup)
      }
    }
  }, [mapInstance, activeRoute, navigationProgress, destinationBuilding])

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleToggleExpand}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          handleToggleExpand()
        }
      }}
      aria-label={isExpanded ? 'Perkecil Mini Map' : 'Perbesar Mini Map'}
      title={isExpanded ? 'Klik untuk mengecilkan' : 'Klik untuk memperbesar'}
      className={`pointer-events-auto absolute top-[max(0.75rem,env(safe-area-inset-top))] left-3 cursor-pointer overflow-hidden rounded-2xl border border-white/25 bg-slate-900/60 shadow-2xl ring-1 ring-black/20 backdrop-blur-md transition-all duration-200 sm:top-4 sm:left-4 ${
        isExpanded
          ? 'z-30 h-52 w-52 sm:h-64 sm:w-64'
          : 'z-20 h-28 w-28 sm:h-44 sm:w-44'
      }`}
    >
      <div
        ref={containerRef}
        className="pointer-events-none h-full w-full"
        aria-hidden="true"
      />

      {/* Crisp North Badge */}
      <div className="pointer-events-none absolute top-1.5 left-1.5 z-[400] rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-300 ring-1 ring-white/15">
        U
      </div>

      {/* Expand / Collapse Corner Cue */}
      <div className="pointer-events-none absolute right-1.5 bottom-1.5 z-[400] flex h-6 w-6 items-center justify-center rounded-lg bg-slate-950/70 text-white/90 ring-1 ring-white/20">
        {isExpanded ? (
          <Minimize2 className="h-3 w-3" />
        ) : (
          <Maximize2 className="h-3 w-3" />
        )}
      </div>
    </div>
  )
}
