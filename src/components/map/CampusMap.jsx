import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { LocateFixed, Maximize2, Minus, Plus } from 'lucide-react'
import {
  CAMPUS_CONFIG,
  DEFAULT_MAP_STYLE_ID,
  getMapStyleById,
} from '../../data/campusConfig'

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function getCategoryIconSvg(iconType) {
  switch (iconType) {
    case 'mosque':
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 2.2 4 4.2 4 7H8c0-2.8 2-4.8 4-7Z"/><path d="M5 10h14v10H5z"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/></svg>'
    case 'admin':
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 9h1M14 9h1M9 13h1M14 13h1"/></svg>'
    case 'gate':
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"/><path d="M9 21v-8a3 3 0 0 1 6 0v8"/></svg>'
    case 'facility':
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'
    case 'faculty':
    default:
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
  }
}

function createBuildingMarkerIcon(building, isSelected, isDestination) {
  const accentColor = building.color || '#047857'
  const safeCode = escapeHtml(building.code)
  const safeName = escapeHtml(building.name)
  const iconSvg = getCategoryIconSvg(building.iconType)
  const isActive = isSelected || isDestination

  const classes = [
    'uika-pin',
    isActive ? 'uika-pin--active' : '',
    building.isPriorityStart ? 'uika-pin--gate' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return L.divIcon({
    className: 'campus-pin-wrapper',
    html: `
      <div class="${classes}" style="--pin-accent: ${accentColor};" role="button" aria-label="${safeName}">
        ${isActive ? '<span class="uika-pin__pulse" aria-hidden="true"></span>' : ''}
        <div class="uika-pin__capsule">
          <span class="uika-pin__icon" aria-hidden="true">${iconSvg}</span>
          <span class="uika-pin__code">${safeCode}</span>
        </div>
        <span class="uika-pin__tail" aria-hidden="true"></span>
        <span class="uika-pin__label">${safeName}</span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function createUserLocationIcon(label) {
  const safeLabel = escapeHtml(label || 'Lokasi Anda')
  return L.divIcon({
    className: 'campus-start-wrapper',
    html: `
      <div class="campus-start-dot" title="${safeLabel}" aria-label="${safeLabel}">
        <span class="campus-start-dot__pulse" aria-hidden="true"></span>
        <span class="campus-start-dot__core" aria-hidden="true"></span>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

export default function CampusMap({
  buildings,
  allBuildings = buildings,
  selectedBuilding,
  onSelectBuilding,
  mapStyleId = DEFAULT_MAP_STYLE_ID,
  activeRoute = null,
  startNode = null,
  userCoords = null,
  userAccuracy = null,
  isLiveGpsActive = false,
  isNavigating = false,
  navigationProgress = null,
  followUser = false,
  onFollowUserChange = null,
  hasBottomSheet = false,
  onTileError = null,
  onTileLoad = null,
}) {
  const containerRef = useRef(null)
  // State mapInstance menjamin seluruh effect dependen selalu terpasang ulang
  // pada instance Leaflet aktif (aman untuk React StrictMode & hard refresh)
  const [mapInstance, setMapInstance] = useState(null)
  const [fallbackAttribution, setFallbackAttribution] = useState(null)

  const buildingMarkersRef = useRef(new Map())
  const userMarkerRef = useRef(null)
  const accuracyCircleRef = useRef(null)
  const lastFittedRouteKeyRef = useRef(null)

  const onSelectBuildingRef = useRef(onSelectBuilding)
  const onFollowUserChangeRef = useRef(onFollowUserChange)
  const onTileErrorRef = useRef(onTileError)
  const onTileLoadRef = useRef(onTileLoad)

  useEffect(() => {
    onSelectBuildingRef.current = onSelectBuilding
  }, [onSelectBuilding])

  useEffect(() => {
    onFollowUserChangeRef.current = onFollowUserChange
  }, [onFollowUserChange])

  useEffect(() => {
    onTileErrorRef.current = onTileError
  }, [onTileError])

  useEffect(() => {
    onTileLoadRef.current = onTileLoad
  }, [onTileLoad])

  const effectiveUserCoords = userCoords || startNode?.coords || null

  // 1. Initialize Leaflet Map instance cleanly & publish via mapInstance state
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const { center, defaultZoom, minZoom, maxZoom } = CAMPUS_CONFIG.realCampus
    let isDestroyed = false

    const map = L.map(container, {
      crs: L.CRS.EPSG3857,
      center,
      zoom: Math.min(defaultZoom, 18),
      minZoom,
      maxZoom,
      zoomSnap: 1,
      zoomDelta: 1,
      zoomControl: false,
      attributionControl: false,
      inertia: true,
      inertiaDeceleration: 2800,
    })

    map.setView(center, Math.min(defaultZoom, 18), { animate: false })

    map.on('click', () => {
      onSelectBuildingRef.current?.(null)
    })

    map.on('dragstart', () => {
      onFollowUserChangeRef.current?.(false)
    })

    const rafId = window.requestAnimationFrame(() => {
      if (!isDestroyed) {
        map.invalidateSize({ animate: false })
      }
    })

    const buildingMarkers = buildingMarkersRef.current
    setMapInstance(map)

    return () => {
      isDestroyed = true
      window.cancelAnimationFrame(rafId)
      buildingMarkers.clear()
      userMarkerRef.current = null
      accuracyCircleRef.current = null
      lastFittedRouteKeyRef.current = null
      map.remove()
      setMapInstance(null)
    }
  }, [])

  // 2. Anti-blank ResizeObserver + window resize sync whenever mapInstance is active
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

    const handleResize = () => {
      mapInstance.invalidateSize({ animate: false })
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [mapInstance])

  // 3. Satellite Base Tile Layer (Google Satellite primary + automatic Esri fallback)
  useEffect(() => {
    if (!mapInstance) return

    const style = getMapStyleById(mapStyleId)
    let isCancelled = false
    let errorCount = 0
    let switchedToFallback = false
    let reportedError = false
    let activeTileLayer = null

    const mountTileLayer = (url, options, isFallbackLayer = false) => {
      if (activeTileLayer && mapInstance.hasLayer(activeTileLayer)) {
        mapInstance.removeLayer(activeTileLayer)
      }

      const { crossOrigin: _omitCrossOrigin, ...safeOptions } = options || {}
      const tileLayer = L.tileLayer(url, safeOptions)

      tileLayer.on('tileload', () => {
        if (isCancelled) return
        if (reportedError) reportedError = false
        onTileLoadRef.current?.()
      })

      tileLayer.on('tileerror', (event) => {
        if (isCancelled) return
        const failedUrl = event?.tile?.src || url
        errorCount += 1

        if (!isFallbackLayer && style.fallbackUrl && !switchedToFallback) {
          console.warn(
            `[CampusMap] Tile utama gagal (${errorCount}):`,
            failedUrl,
            event?.error || ''
          )

          if (errorCount > 3) {
            switchedToFallback = true
            errorCount = 0
            console.warn(
              '[CampusMap] Tile satelit utama gagal > 3 kali, beralih otomatis ke Esri World Imagery.'
            )
            mountTileLayer(style.fallbackUrl, style.fallbackOptions, true)
            setFallbackAttribution({
              styleId: mapStyleId,
              attribution: style.fallbackOptions?.attribution || 'Tiles © Esri',
            })
            return
          }
        } else {
          console.warn(
            '[CampusMap] Tile gagal dimuat:',
            failedUrl,
            event?.error || ''
          )
          if (!reportedError) {
            reportedError = true
            onTileErrorRef.current?.({
              sourceId: style.id,
              sourceLabel: isFallbackLayer
                ? 'Esri World Imagery (Cadangan)'
                : style.fullLabel || style.label,
              url: failedUrl,
            })
          }
        }
      })

      tileLayer.addTo(mapInstance)
      tileLayer.bringToBack()
      activeTileLayer = tileLayer
      mapInstance.invalidateSize({ animate: false })
    }

    mountTileLayer(style.url, style.options, false)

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

  // 4. Subtle UIKA Campus Boundary Highlight Polygon
  useEffect(() => {
    if (!mapInstance) return

    const polyCoords = CAMPUS_CONFIG.realCampus.campusZonePolygon
    if (!Array.isArray(polyCoords) || polyCoords.length < 3) return

    const zonePolygon = L.polygon(polyCoords, {
      color: '#34d399',
      weight: 1.5,
      opacity: 0.55,
      dashArray: '6 6',
      fillColor: '#10b981',
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(mapInstance)

    return () => {
      if (mapInstance.hasLayer(zonePolygon)) {
        mapInstance.removeLayer(zonePolygon)
      }
    }
  }, [mapInstance])

  // 5. Filtered Building Pin Markers
  useEffect(() => {
    if (!mapInstance) return

    const markers = buildingMarkersRef.current
    markers.forEach((marker) => {
      if (mapInstance.hasLayer(marker)) {
        mapInstance.removeLayer(marker)
      }
    })
    markers.clear()

    const createdMarkers = []
    buildings.forEach((building) => {
      const marker = L.marker(building.coords, {
        icon: createBuildingMarkerIcon(building, false, false),
        keyboard: true,
        riseOnHover: true,
        title: building.name,
      })

      marker.on('click', (event) => {
        L.DomEvent.stopPropagation(event)
        onSelectBuildingRef.current?.(building)
      })

      marker.addTo(mapInstance)
      markers.set(building.id, marker)
      createdMarkers.push(marker)
    })

    return () => {
      createdMarkers.forEach((marker) => {
        if (mapInstance.hasLayer(marker)) {
          mapInstance.removeLayer(marker)
        }
      })
      markers.clear()
    }
  }, [mapInstance, buildings])

  // 6. Sync active marker styling + smooth flyTo on building selection
  useEffect(() => {
    if (!mapInstance) return

    const selectedId = selectedBuilding?.id ?? null
    const destinationId = activeRoute?.destinationBuildingId ?? null

    buildings.forEach((building) => {
      const marker = buildingMarkersRef.current.get(building.id)
      if (!marker) return
      const isSelected = building.id === selectedId
      const isDestination = building.id === destinationId
      marker.setIcon(createBuildingMarkerIcon(building, isSelected, isDestination))
      marker.setZIndexOffset(
        isSelected || isDestination ? 600 : building.isPriorityStart ? 150 : 0
      )
    })

    if (!isNavigating && selectedBuilding && selectedBuilding.id !== destinationId) {
      const targetZoom = Math.max(
        mapInstance.getZoom(),
        CAMPUS_CONFIG.realCampus.focusBuildingZoom
      )
      const projected = mapInstance.project(selectedBuilding.coords, targetZoom)

      const viewportWidth = window.innerWidth
      let offsetX = 0
      let offsetY = 0

      if (viewportWidth >= 1024) {
        offsetX = -175
      } else if (viewportWidth >= 768) {
        offsetX = -135
      } else {
        offsetY = 115
      }

      const shiftedCenter = mapInstance.unproject(
        L.point(projected.x + offsetX, projected.y + offsetY),
        targetZoom
      )

      mapInstance.flyTo(shiftedCenter, targetZoom, {
        duration: 0.72,
        easeLinearity: 0.25,
      })
    }
  }, [
    mapInstance,
    buildings,
    selectedBuilding,
    activeRoute?.destinationBuildingId,
    isNavigating,
  ])

  // 7. Live Blue User / Start Point Dot + Semi-Transparent GPS Accuracy Circle
  useEffect(() => {
    if (!mapInstance) return

    return () => {
      if (userMarkerRef.current && mapInstance.hasLayer(userMarkerRef.current)) {
        mapInstance.removeLayer(userMarkerRef.current)
      }
      userMarkerRef.current = null
      if (
        accuracyCircleRef.current &&
        mapInstance.hasLayer(accuracyCircleRef.current)
      ) {
        mapInstance.removeLayer(accuracyCircleRef.current)
      }
      accuracyCircleRef.current = null
    }
  }, [mapInstance])

  useEffect(() => {
    if (!mapInstance) return

    if (!effectiveUserCoords) {
      if (userMarkerRef.current && mapInstance.hasLayer(userMarkerRef.current)) {
        mapInstance.removeLayer(userMarkerRef.current)
      }
      userMarkerRef.current = null
      if (
        accuracyCircleRef.current &&
        mapInstance.hasLayer(accuracyCircleRef.current)
      ) {
        mapInstance.removeLayer(accuracyCircleRef.current)
      }
      accuracyCircleRef.current = null
      return
    }

    const tooltipLabel = isLiveGpsActive
      ? userAccuracy !== null
        ? `Lokasi GPS Anda (±${userAccuracy}m)`
        : 'Lokasi GPS Anda'
      : `Titik Awal: ${startNode?.label || 'Kampus UIKA'}`

    if (
      !userMarkerRef.current ||
      !mapInstance.hasLayer(userMarkerRef.current)
    ) {
      const marker = L.marker(effectiveUserCoords, {
        icon: createUserLocationIcon(tooltipLabel),
        interactive: true,
        zIndexOffset: 700,
      })

      marker.bindTooltip(tooltipLabel, {
        direction: 'top',
        offset: [0, -14],
        className: 'campus-tooltip',
      })

      marker.addTo(mapInstance)
      userMarkerRef.current = marker
    } else {
      userMarkerRef.current.setLatLng(effectiveUserCoords)
      userMarkerRef.current.setTooltipContent(tooltipLabel)
    }

    const showAccuracyRing =
      isLiveGpsActive && Number.isFinite(userAccuracy) && userAccuracy > 0

    if (showAccuracyRing) {
      if (
        !accuracyCircleRef.current ||
        !mapInstance.hasLayer(accuracyCircleRef.current)
      ) {
        const circle = L.circle(effectiveUserCoords, {
          radius: userAccuracy,
          color: '#3b82f6',
          weight: 1.5,
          opacity: 0.55,
          fillColor: '#60a5fa',
          fillOpacity: 0.16,
          interactive: false,
        })
        circle.addTo(mapInstance)
        accuracyCircleRef.current = circle
      } else {
        accuracyCircleRef.current.setLatLng(effectiveUserCoords)
        accuracyCircleRef.current.setRadius(userAccuracy)
      }
    } else if (
      accuracyCircleRef.current &&
      mapInstance.hasLayer(accuracyCircleRef.current)
    ) {
      mapInstance.removeLayer(accuracyCircleRef.current)
      accuracyCircleRef.current = null
    }
  }, [
    mapInstance,
    effectiveUserCoords,
    userAccuracy,
    isLiveGpsActive,
    startNode?.label,
  ])

  // 8. Smooth Follow-User Camera Tracking
  useEffect(() => {
    if (!mapInstance || !followUser || !effectiveUserCoords) return

    const zoom = mapInstance.getZoom()
    const projected = mapInstance.project(effectiveUserCoords, zoom)
    const viewportWidth = window.innerWidth

    let offsetX = 0
    let offsetY = 0
    if (viewportWidth >= 1024) {
      offsetX = -150
    } else if (viewportWidth >= 768) {
      offsetX = -115
    } else if (isNavigating) {
      offsetY = 95
    }

    const targetCenter = mapInstance.unproject(
      L.point(projected.x + offsetX, projected.y + offsetY),
      zoom
    )

    mapInstance.panTo(targetCenter, {
      animate: true,
      duration: 0.35,
      noMoveStart: true,
    })
  }, [mapInstance, effectiveUserCoords, followUser, isNavigating])

  // 9. Clean Modern Route Polyline (Split Passed vs Remaining during Navigation)
  useEffect(() => {
    if (!mapInstance) return

    if (!activeRoute?.found || !activeRoute.coordinates?.length) {
      lastFittedRouteKeyRef.current = null
      return
    }

    const coords = activeRoute.coordinates
    if (coords.length < 2) return

    const routeGroup = L.layerGroup().addTo(mapInstance)

    if (isNavigating && navigationProgress) {
      const { passedCoordinates, remainingCoordinates, activeWaypointCoord } =
        navigationProgress

      if (Array.isArray(passedCoordinates) && passedCoordinates.length >= 2) {
        L.polyline(passedCoordinates, {
          color: '#94a3b8',
          weight: 5,
          opacity: 0.55,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(routeGroup)
      }

      if (
        Array.isArray(remainingCoordinates) &&
        remainingCoordinates.length >= 2
      ) {
        L.polyline(remainingCoordinates, {
          color: '#ffffff',
          weight: 9,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(routeGroup)

        L.polyline(remainingCoordinates, {
          color: '#059669',
          weight: 5.5,
          opacity: 0.98,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(routeGroup)

        L.polyline(remainingCoordinates, {
          color: '#a7f3d0',
          weight: 2,
          opacity: 0.95,
          dashArray: '2 12',
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
          className: 'campus-route-line',
        }).addTo(routeGroup)
      }

      if (Array.isArray(activeWaypointCoord) && !navigationProgress.isArrived) {
        L.circleMarker(activeWaypointCoord, {
          radius: 6.5,
          color: '#ffffff',
          weight: 2.5,
          fillColor: '#f59e0b',
          fillOpacity: 1,
          interactive: false,
        }).addTo(routeGroup)
      }

      const endCoord = coords[coords.length - 1]
      L.circleMarker(endCoord, {
        radius: 7,
        color: '#ffffff',
        weight: 2.5,
        fillColor: '#059669',
        fillOpacity: 1,
        interactive: false,
      }).addTo(routeGroup)
    } else {
      L.polyline(coords, {
        color: '#ffffff',
        weight: 9,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(routeGroup)

      L.polyline(coords, {
        color: '#059669',
        weight: 5.5,
        opacity: 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(routeGroup)

      L.polyline(coords, {
        color: '#d1fae5',
        weight: 2,
        opacity: 0.95,
        dashArray: '2 12',
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        className: 'campus-route-line',
      }).addTo(routeGroup)

      const endCoord = coords[coords.length - 1]
      L.circleMarker(endCoord, {
        radius: 7,
        color: '#ffffff',
        weight: 2.5,
        fillColor: '#059669',
        fillOpacity: 1,
        interactive: false,
      }).addTo(routeGroup)

      const routeKey = `${activeRoute.startNodeId}->${activeRoute.destinationBuildingId}:${coords.length}`
      if (lastFittedRouteKeyRef.current !== routeKey) {
        lastFittedRouteKeyRef.current = routeKey
        const routeBounds = L.latLngBounds(coords)
        const isDesktop = window.innerWidth >= 768

        mapInstance.fitBounds(routeBounds, {
          paddingTopLeft: isDesktop ? [425, 90] : [20, 90],
          paddingBottomRight: isDesktop ? [88, 72] : [20, 260],
          maxZoom: 18,
          animate: true,
          duration: 0.72,
        })
      }
    }

    return () => {
      if (mapInstance.hasLayer(routeGroup)) {
        mapInstance.removeLayer(routeGroup)
      }
    }
  }, [mapInstance, activeRoute, isNavigating, navigationProgress])

  const handleZoomIn = () => {
    mapInstance?.zoomIn(1)
  }

  const handleZoomOut = () => {
    mapInstance?.zoomOut(1)
  }

  const handleLocateUser = () => {
    if (!mapInstance || !effectiveUserCoords) return

    onFollowUserChange?.(true)
    const targetZoom = Math.max(mapInstance.getZoom(), 18)
    mapInstance.flyTo(effectiveUserCoords, targetZoom, { duration: 0.65 })
  }

  const handleResetView = () => {
    if (!mapInstance) return

    onFollowUserChange?.(false)

    const validCoords = allBuildings
      .map((b) => b.coords)
      .filter((c) => Array.isArray(c) && c.length === 2)

    if (validCoords.length >= 2) {
      const isDesktop = window.innerWidth >= 768
      mapInstance.flyToBounds(L.latLngBounds(validCoords), {
        paddingTopLeft: isDesktop ? [420, 72] : [32, 130],
        paddingBottomRight: isDesktop ? [80, 64] : [32, 72],
        maxZoom: 18,
        duration: 0.65,
      })
      return
    }

    mapInstance.flyTo(
      CAMPUS_CONFIG.realCampus.center,
      Math.min(CAMPUS_CONFIG.realCampus.defaultZoom, 18),
      { duration: 0.65 }
    )
  }

  const activeStyle = getMapStyleById(mapStyleId)
  const displayedAttribution =
    fallbackAttribution?.styleId === mapStyleId
      ? fallbackAttribution.attribution
      : activeStyle.options.attribution
  const mobileBottomSheetActive =
    hasBottomSheet || Boolean(selectedBuilding) || isNavigating

  return (
    <div className="campus-map--satellite relative h-full w-full overflow-hidden bg-slate-900">
      {/* Leaflet Canvas Container — className statis agar React tidak menimpa class leaflet-container */}
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 h-full w-full outline-none"
        aria-label="Peta Satelit Interaktif Kampus Universitas Ibn Khaldun Bogor"
      />

      {/* Mobile-only Safe Locate Button when Bottom Sheet is Open */}
      {mobileBottomSheetActive && effectiveUserCoords && (
        <div className="pointer-events-auto absolute top-[calc(env(safe-area-inset-top)+4.5rem)] right-3 z-[400] md:hidden">
          <button
            type="button"
            onClick={handleLocateUser}
            aria-label="Fokus ke lokasi saya"
            title={
              followUser
                ? 'Mengikuti lokasi aktif'
                : 'Kembali fokus ke lokasi saya'
            }
            className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border shadow-lg backdrop-blur-md transition-all ${
              followUser
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-emerald-950/20 hover:bg-emerald-800'
                : 'border-emerald-200/80 bg-white/95 text-emerald-700 shadow-slate-900/12 hover:bg-emerald-50'
            }`}
          >
            <LocateFixed className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>
      )}

      {/* Custom Map Controls (Bottom-Right Thumb Zone on Mobile; Always Visible on Desktop) */}
      <div
        className={`pointer-events-auto absolute right-3 bottom-[max(1.5rem,calc(0.75rem+env(safe-area-inset-bottom)))] z-[400] flex-col items-end gap-2 md:right-6 md:bottom-6 ${
          mobileBottomSheetActive ? 'hidden md:flex' : 'flex'
        }`}
      >
        {effectiveUserCoords && (
          <button
            type="button"
            onClick={handleLocateUser}
            aria-label="Fokus ke lokasi saya"
            title={
              followUser
                ? 'Mengikuti lokasi aktif'
                : 'Kembali fokus ke lokasi saya'
            }
            className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border shadow-lg backdrop-blur-md transition-all md:h-10 md:w-10 ${
              followUser
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-emerald-950/20 hover:bg-emerald-800'
                : 'border-emerald-200/80 bg-white/95 text-emerald-700 shadow-slate-900/10 hover:bg-emerald-50'
            }`}
          >
            <LocateFixed className="h-5 w-5 md:h-4.5 md:w-4.5" strokeWidth={2.2} />
          </button>
        )}

        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-lg shadow-slate-900/10 backdrop-blur-md">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Perbesar peta"
            title="Perbesar peta (+)"
            className="flex h-11 w-11 cursor-pointer items-center justify-center text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 active:bg-emerald-100 md:h-10 md:w-10"
          >
            <Plus className="h-5 w-5 md:h-4.5 md:w-4.5" strokeWidth={2.2} />
          </button>
          <div className="h-px w-full bg-slate-200/80" />
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Perkecil peta"
            title="Perkecil peta (-)"
            className="flex h-11 w-11 cursor-pointer items-center justify-center text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 active:bg-emerald-100 md:h-10 md:w-10"
          >
            <Minus className="h-5 w-5 md:h-4.5 md:w-4.5" strokeWidth={2.2} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetView}
          aria-label="Tampilkan seluruh kawasan kampus UIKA"
          title="Tampilkan seluruh 11 lokasi UIKA Bogor"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-slate-200/80 bg-white/95 text-slate-700 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-colors hover:bg-emerald-50 hover:text-emerald-800 active:bg-emerald-100 md:h-10 md:w-10"
        >
          <Maximize2 className="h-4.5 w-4.5 md:h-4 md:w-4" strokeWidth={2.2} />
        </button>

        <div className="rounded-lg bg-slate-900/70 px-2 py-0.5 text-[10px] font-medium text-slate-100 backdrop-blur-xs">
          {displayedAttribution}
        </div>
      </div>
    </div>
  )
}
