import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Route, X } from 'lucide-react'
import CampusMap from './components/map/CampusMap'
import BuildingDetailCard from './components/map/BuildingDetailCard'
import SearchBar from './components/map/SearchBar'
import NavigationPanel from './components/map/NavigationPanel'
import StartPointDropdown from './components/map/StartPointDropdown'
import ARNavigationView from './components/ar/ARNavigationView'
import SensorBadge from './components/common/SensorBadge'
import ArrivedOverlay from './components/common/ArrivedOverlay'
import SplashScreen from './components/common/SplashScreen'
import { useGeolocation } from './hooks/useGeolocation'
import { CAMPUS_CONFIG, DEFAULT_MAP_STYLE_ID } from './data/campusConfig'
import { BUILDINGS } from './data/buildings'
import {
  CAMPUS_GRAPH,
  DEFAULT_START_NODE_ID,
  getGraphNodeById,
} from './data/campusGraph'
import { findNearestNode, findShortestPath } from './engine/dijkstra'
import {
  calculateDistanceMeters,
  estimateWalkingTime,
} from './engine/geoMath'
import { evaluateNavigationProgress } from './engine/navigationTracker'

const CAMPUS_RADIUS_METERS = 500

export default function App() {
  // Brief opening motion splash (~1.65s) with shared-element morph to SearchBar
  const [showSplash, setShowSplash] = useState(true)
  const [tileError, setTileError] = useState(null)

  // Category filter chips ('all' | 'fakultas' | 'administrasi' | 'ibadah' | 'fasilitas')
  const [activeCategory, setActiveCategory] = useState('all')

  // Start point selection: real GPS when inside UIKA campus, or chosen campus start location
  const [useGpsStart, setUseGpsStart] = useState(false)
  const [hasManualStartOverride, setHasManualStartOverride] = useState(false)
  const [gpsRequestedExplicitly, setGpsRequestedExplicitly] = useState(false)
  const [manualStartNodeId, setManualStartNodeId] = useState(
    DEFAULT_START_NODE_ID
  )
  const [dismissedGpsNotice, setDismissedGpsNotice] = useState(false)

  // ARahin Navigation & Routing state
  const [selectedBuildingId, setSelectedBuildingId] = useState(null)
  const [activeRoute, setActiveRoute] = useState(null)
  const [viewMode, setViewMode] = useState('map') // 'map' | 'ar'
  const [isNavigating, setIsNavigating] = useState(false)
  const [followUser, setFollowUser] = useState(false)
  const [gpsWaypointIndex, setGpsWaypointIndex] = useState(1)

  const routeAnchoredToLiveGpsRef = useRef(false)

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false)
  }, [])

  // ==================== DIJKSTRA ROUTING HELPER ====================
  const computeRouteToBuilding = useCallback(
    (originNodeId, destinationBuilding, liveOriginCoords = null) => {
      if (!destinationBuilding?.entryNodeId) return null

      // Edge case: user's nearest node IS the destination building entry node during live GPS
      if (originNodeId === destinationBuilding.entryNodeId) {
        if (!Array.isArray(liveOriginCoords)) return null
        const directMeters = Math.round(
          calculateDistanceMeters(liveOriginCoords, destinationBuilding.coords)
        )
        const { minutes, text } = estimateWalkingTime(directMeters)
        const destNode = getGraphNodeById(originNodeId, CAMPUS_GRAPH)
        return {
          found: true,
          nodeIds: [originNodeId],
          nodes: destNode ? [destNode] : [],
          coordinates: [liveOriginCoords, destinationBuilding.coords],
          totalDistanceMeters: directMeters,
          estimatedMinutes: minutes,
          estimatedText: text,
          startNodeId: originNodeId,
          startLabel: 'Lokasi GPS Saya',
          destinationBuildingId: destinationBuilding.id,
          destinationLabel: destinationBuilding.name,
          destinationCode: destinationBuilding.code,
        }
      }

      const result = findShortestPath(
        originNodeId,
        destinationBuilding.entryNodeId,
        CAMPUS_GRAPH
      )
      if (!result.found) return null

      const originBuilding = BUILDINGS.find(
        (b) => b.entryNodeId === originNodeId
      )
      const originNode = getGraphNodeById(originNodeId, CAMPUS_GRAPH)

      return {
        ...result,
        startNodeId: originNodeId,
        startLabel: originBuilding?.name || originNode?.label || 'Titik Awal',
        destinationBuildingId: destinationBuilding.id,
        destinationLabel: destinationBuilding.name,
        destinationCode: destinationBuilding.code,
      }
    },
    []
  )

  const handleGpsPositionUpdate = useCallback(
    (nextCoords) => {
      const distFromCampus = calculateDistanceMeters(
        nextCoords,
        CAMPUS_CONFIG.realCampus.center
      )
      const insideCampus = distFromCampus <= CAMPUS_RADIUS_METERS

      // Auto-anchor active route to user's real nearest campus node on initial GPS lock inside UIKA
      if (
        useGpsStart &&
        insideCampus &&
        activeRoute?.destinationBuildingId &&
        !routeAnchoredToLiveGpsRef.current
      ) {
        const nearest = findNearestNode(nextCoords, CAMPUS_GRAPH)
        const destBuilding = BUILDINGS.find(
          (b) => b.id === activeRoute.destinationBuildingId
        )
        if (nearest?.node?.id && destBuilding) {
          routeAnchoredToLiveGpsRef.current = true
          const anchoredRoute = computeRouteToBuilding(
            nearest.node.id,
            destBuilding,
            nextCoords
          )
          if (anchoredRoute?.found) {
            setActiveRoute(anchoredRoute)
            setGpsWaypointIndex(1)
            return
          }
        }
      }

      if (!isNavigating || !activeRoute?.found) return
      setGpsWaypointIndex((prevIndex) => {
        const evalResult = evaluateNavigationProgress(
          nextCoords,
          activeRoute,
          prevIndex
        )
        if (!evalResult) return prevIndex
        return Math.max(prevIndex, evalResult.activeWaypointIndex)
      })
    },
    [useGpsStart, activeRoute, isNavigating, computeRouteToBuilding]
  )

  const geolocation = useGeolocation({ onPosition: handleGpsPositionUpdate })

  const visibleBuildings = useMemo(() => {
    if (activeCategory === 'all') return BUILDINGS
    return BUILDINGS.filter((b) => b.filterGroup === activeCategory)
  }, [activeCategory])

  const selectedBuilding = useMemo(
    () => BUILDINGS.find((b) => b.id === selectedBuildingId) || null,
    [selectedBuildingId]
  )

  const isLiveGpsInsideCampus = Boolean(
    useGpsStart &&
      geolocation.status === 'active' &&
      geolocation.coords &&
      !geolocation.isOutsideCampus
  )

  const nearestGpsNodeResult = useMemo(() => {
    if (!isLiveGpsInsideCampus || !geolocation.coords) return null
    return findNearestNode(geolocation.coords, CAMPUS_GRAPH)
  }, [isLiveGpsInsideCampus, geolocation.coords])

  const effectiveStartNodeId =
    isLiveGpsInsideCampus && nearestGpsNodeResult?.node?.id
      ? nearestGpsNodeResult.node.id
      : manualStartNodeId

  const startNode = useMemo(
    () => getGraphNodeById(effectiveStartNodeId, CAMPUS_GRAPH),
    [effectiveStartNodeId]
  )

  const startBuilding = useMemo(
    () => BUILDINGS.find((b) => b.entryNodeId === effectiveStartNodeId) || null,
    [effectiveStartNodeId]
  )

  const activeDestinationBuilding = useMemo(() => {
    if (!activeRoute?.destinationBuildingId) return null
    return (
      BUILDINGS.find((b) => b.id === activeRoute.destinationBuildingId) || null
    )
  }, [activeRoute])

  // Live user position (Real GPS inside UIKA campus OR chosen start point)
  const liveUserCoords = useMemo(() => {
    if (isLiveGpsInsideCampus && geolocation.coords) {
      return geolocation.coords
    }
    return startNode?.coords || null
  }, [isLiveGpsInsideCampus, geolocation.coords, startNode?.coords])

  // Live navigation progress against active Dijkstra route
  const navigationProgress = useMemo(() => {
    if (!isNavigating || !activeRoute?.found || !liveUserCoords) return null
    return evaluateNavigationProgress(
      liveUserCoords,
      activeRoute,
      gpsWaypointIndex
    )
  }, [isNavigating, activeRoute, liveUserCoords, gpsWaypointIndex])

  // Escape key closes active building detail card
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isNavigating && selectedBuildingId) {
        setSelectedBuildingId(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isNavigating, selectedBuildingId])

  // ==================== START POINT & NAVIGATION HANDLERS ====================
  const handleSelectGpsStart = useCallback(() => {
    routeAnchoredToLiveGpsRef.current = false
    setHasManualStartOverride(false)
    setGpsRequestedExplicitly(true)
    setUseGpsStart(true)
    setDismissedGpsNotice(false)
    setFollowUser(true)

    if (
      geolocation.status === 'active' &&
      geolocation.coords &&
      !geolocation.isOutsideCampus
    ) {
      const nearest = findNearestNode(geolocation.coords, CAMPUS_GRAPH)
      if (nearest?.node?.id) {
        routeAnchoredToLiveGpsRef.current = true
        setActiveRoute((currentRoute) => {
          if (!currentRoute?.destinationBuildingId) return null
          const destBuilding = BUILDINGS.find(
            (b) => b.id === currentRoute.destinationBuildingId
          )
          if (!destBuilding) return null
          return computeRouteToBuilding(
            nearest.node.id,
            destBuilding,
            geolocation.coords
          )
        })
        setGpsWaypointIndex(1)
      }
    } else {
      geolocation.startTracking()
    }
  }, [geolocation, computeRouteToBuilding])

  const handleSelectManualStart = useCallback(
    (nextStartNodeId) => {
      routeAnchoredToLiveGpsRef.current = false
      setHasManualStartOverride(true)
      setGpsRequestedExplicitly(false)
      setUseGpsStart(false)
      setDismissedGpsNotice(false)
      setManualStartNodeId(nextStartNodeId)
      setFollowUser(false)
      geolocation.stopTracking()

      setActiveRoute((currentRoute) => {
        if (!currentRoute?.destinationBuildingId) return null
        const destinationBuilding = BUILDINGS.find(
          (b) => b.id === currentRoute.destinationBuildingId
        )
        if (!destinationBuilding) return null
        return computeRouteToBuilding(nextStartNodeId, destinationBuilding)
      })
      setGpsWaypointIndex(1)
    },
    [geolocation, computeRouteToBuilding]
  )

  const handleSelectBuilding = useCallback(
    (building) => {
      if (isNavigating) return
      setSelectedBuildingId(building?.id ?? null)

      if (!building) return

      if (!isLiveGpsInsideCampus && effectiveStartNodeId === building.entryNodeId) {
        setActiveRoute(null)
        return
      }

      routeAnchoredToLiveGpsRef.current = isLiveGpsInsideCampus
      const route = computeRouteToBuilding(
        effectiveStartNodeId,
        building,
        isLiveGpsInsideCampus ? geolocation.coords : null
      )
      setActiveRoute(route)
      setGpsWaypointIndex(1)
    },
    [
      isNavigating,
      isLiveGpsInsideCampus,
      effectiveStartNodeId,
      geolocation.coords,
      computeRouteToBuilding,
    ]
  )

  const startNavigationSession = useCallback(
    (building, initialViewMode = 'map') => {
      const targetRoute =
        activeRoute?.found &&
        activeRoute.destinationBuildingId === building.id &&
        activeRoute.startNodeId === effectiveStartNodeId
          ? activeRoute
          : computeRouteToBuilding(
              effectiveStartNodeId,
              building,
              isLiveGpsInsideCampus ? geolocation.coords : null
            )

      if (!targetRoute?.found) return

      routeAnchoredToLiveGpsRef.current = isLiveGpsInsideCampus
      setActiveRoute(targetRoute)
      setSelectedBuildingId(null)
      setGpsWaypointIndex(1)
      setIsNavigating(true)
      setFollowUser(true)
      setViewMode(initialViewMode)

      // Auto-start GPS gently only if user has not explicitly overridden start location
      if (!hasManualStartOverride && geolocation.status === 'idle') {
        setUseGpsStart(true)
        geolocation.startTracking()
      }
    },
    [
      activeRoute,
      effectiveStartNodeId,
      isLiveGpsInsideCampus,
      hasManualStartOverride,
      computeRouteToBuilding,
      geolocation,
    ]
  )

  const handleStartNavigation = useCallback(
    (building) => startNavigationSession(building, 'map'),
    [startNavigationSession]
  )

  const handleStartARNavigation = useCallback(
    (building) => startNavigationSession(building, 'ar'),
    [startNavigationSession]
  )

  const handleOpenARFromNavigation = useCallback(() => {
    setViewMode('ar')
  }, [])

  const handleBackToFullMap = useCallback(() => {
    setViewMode('map')
  }, [])

  const handleEndNavigation = useCallback(() => {
    setIsNavigating(false)
    setViewMode('map')
    setGpsWaypointIndex(1)
    setActiveRoute(null)
    setFollowUser(false)
  }, [])

  const handleRecalculateGpsRoute = useCallback(() => {
    if (
      !isLiveGpsInsideCampus ||
      !geolocation.coords ||
      !activeDestinationBuilding
    ) {
      return
    }
    const nearest = findNearestNode(geolocation.coords, CAMPUS_GRAPH)
    if (!nearest?.node?.id) return

    const rerouted = computeRouteToBuilding(
      nearest.node.id,
      activeDestinationBuilding,
      geolocation.coords
    )
    if (rerouted?.found) {
      routeAnchoredToLiveGpsRef.current = true
      setActiveRoute(rerouted)
      setGpsWaypointIndex(1)
      setFollowUser(true)
    }
  }, [
    isLiveGpsInsideCampus,
    geolocation.coords,
    activeDestinationBuilding,
    computeRouteToBuilding,
  ])

  // ==================== CLEAN PRODUCTION UI ELEMENTS ====================
  const showGpsFallbackNotice =
    useGpsStart &&
    gpsRequestedExplicitly &&
    !dismissedGpsNotice &&
    (Boolean(geolocation.errorMessage) ||
      (geolocation.status === 'active' && geolocation.isOutsideCampus))

  const gpsNoticeBanner = showGpsFallbackNotice ? (
    <div
      role="status"
      className="pointer-events-auto flex items-start gap-2 rounded-2xl border border-emerald-200/90 bg-white/97 px-3 py-2.5 text-xs text-slate-800 shadow-lg backdrop-blur-md"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-slate-600">
        {geolocation.errorMessage ? (
          geolocation.errorMessage
        ) : (
          <>
            Posisi GPS berada di luar area kampus UIKA Bogor. Rute sementara
            menggunakan titik awal{' '}
            <span className="font-semibold text-emerald-900">
              {startNode?.label || 'Gerbang Utama UIKA Bogor'}
            </span>
            .
          </>
        )}
      </p>
      <button
        type="button"
        onClick={() => setDismissedGpsNotice(true)}
        aria-label="Tutup informasi GPS"
        className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  ) : null

  const desktopRoutePreviewBanner =
    !isNavigating && activeRoute?.found ? (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-emerald-700/20 bg-emerald-950/95 px-3.5 py-2.5 text-white shadow-xl shadow-emerald-950/20 backdrop-blur-md"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-700/60 text-amber-300">
          <Route className="h-4 w-4" />
        </div>

        <button
          type="button"
          onClick={() =>
            activeRoute?.destinationBuildingId &&
            setSelectedBuildingId(activeRoute.destinationBuildingId)
          }
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <div className="flex flex-wrap items-center gap-1 text-xs leading-tight font-bold text-white">
            <span className="max-w-[125px] truncate">
              {isLiveGpsInsideCampus
                ? 'Lokasi GPS Saya'
                : startBuilding?.name || activeRoute.startLabel}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span className="max-w-[140px] truncate">
              {activeRoute.destinationLabel}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium tabular-nums text-emerald-200">
            {activeRoute.totalDistanceMeters} m • {activeRoute.estimatedText}
          </p>
        </button>

        <button
          type="button"
          onClick={handleEndNavigation}
          aria-label="Tutup pratinjau rute"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-emerald-100 hover:bg-white/20 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    ) : null

  const isArrivedVisible =
    isNavigating && Boolean(navigationProgress?.isArrived)
  const hasMobileBottomSheet = Boolean(selectedBuilding) || isNavigating

  return (
    <div className="relative h-[100dvh] w-full max-w-full overflow-hidden bg-slate-900 select-none">
      {/* Full-Viewport Interactive UIKA Satellite Map */}
      <CampusMap
        buildings={visibleBuildings}
        allBuildings={BUILDINGS}
        selectedBuilding={selectedBuilding}
        onSelectBuilding={handleSelectBuilding}
        mapStyleId={DEFAULT_MAP_STYLE_ID}
        activeRoute={activeRoute}
        startNode={startNode}
        userCoords={liveUserCoords}
        userAccuracy={isLiveGpsInsideCampus ? geolocation.accuracy : null}
        isLiveGpsActive={isLiveGpsInsideCampus}
        isNavigating={isNavigating}
        navigationProgress={navigationProgress}
        followUser={followUser}
        onFollowUserChange={setFollowUser}
        hasBottomSheet={hasMobileBottomSheet}
        onTileError={setTileError}
        onTileLoad={() => setTileError(null)}
      />

      {/* ==================== LEFT FLOATING UNIFIED DOCK ==================== */}
      <div className="pointer-events-none fixed top-0 right-3 left-3 z-[450] flex flex-col gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] md:top-5 md:right-auto md:bottom-5 md:left-5 md:w-[388px] md:gap-2.5 md:pt-0">
        {/* Unified Search Dock + Contextual Filter Chips (+ Mobile inline Emerald StartPointDropdown) */}
        {!isNavigating && (
          <div className="pointer-events-auto">
            <SearchBar
              buildings={BUILDINGS}
              selectedBuilding={selectedBuilding}
              onSelectBuilding={handleSelectBuilding}
              activeCategory={activeCategory}
              onChangeCategory={setActiveCategory}
              hideFilterChipsOnMobile={Boolean(selectedBuilding) || isNavigating}
              hideBrandLogo={showSplash}
              rightSlot={
                <StartPointDropdown
                  buildings={BUILDINGS}
                  useGpsStart={useGpsStart}
                  selectedStartNodeId={effectiveStartNodeId}
                  gpsStatus={geolocation.status}
                  gpsAccuracy={geolocation.accuracy}
                  isOutsideCampus={geolocation.isOutsideCampus}
                  onSelectGps={handleSelectGpsStart}
                  onSelectBuilding={handleSelectManualStart}
                  compact
                />
              }
            />
          </div>
        )}

        {/* Mobile-only compact GPS status pill when actively navigating */}
        {isNavigating && (
          <div className="flex justify-end md:hidden">
            <div className="pointer-events-auto">
              <SensorBadge
                gpsStatus={geolocation.status}
                accuracy={geolocation.accuracy}
                isLowAccuracy={geolocation.isLowAccuracy}
                isOutsideCampus={geolocation.isOutsideCampus}
                onClick={handleSelectGpsStart}
              />
            </div>
          </div>
        )}

        {/* Calm GPS Fallback Notice (dismissible) */}
        {gpsNoticeBanner}

        {/* Mobile Compact Route Pill ONLY when detail card was closed while route stays on map */}
        {!isNavigating && !selectedBuilding && activeRoute?.found && (
          <div className="flex justify-center md:hidden">
            <div className="pointer-events-auto inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-700/30 bg-emerald-950/92 py-1.5 pr-1.5 pl-3 text-xs text-white shadow-lg backdrop-blur-md">
              <button
                type="button"
                onClick={() =>
                  activeRoute?.destinationBuildingId &&
                  setSelectedBuildingId(activeRoute.destinationBuildingId)
                }
                className="inline-flex min-w-0 cursor-pointer items-center gap-1.5"
              >
                <Route className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="max-w-[150px] truncate font-semibold">
                  {activeRoute.destinationLabel}
                </span>
                <span className="shrink-0 tabular-nums text-emerald-200">
                  • {activeRoute.totalDistanceMeters} m
                </span>
              </button>
              <button
                type="button"
                onClick={handleEndNavigation}
                aria-label="Reset rute aktif"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-emerald-100 hover:bg-white/25"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active Panel: NavigationPanel OR BuildingDetailCard */}
        {isNavigating ? (
          <NavigationPanel
            destinationBuilding={activeDestinationBuilding}
            activeRoute={activeRoute}
            navigationProgress={navigationProgress}
            isLiveGpsActive={isLiveGpsInsideCampus}
            onRecalculateRoute={handleRecalculateGpsRoute}
            onOpenAR={handleOpenARFromNavigation}
            onEndNavigation={handleEndNavigation}
          />
        ) : (
          <BuildingDetailCard
            building={selectedBuilding}
            onClose={() => setSelectedBuildingId(null)}
            startNode={startNode}
            activeRoute={activeRoute}
            onStartNavigation={handleStartNavigation}
            onStartARNavigation={handleStartARNavigation}
            onResetRoute={handleEndNavigation}
          />
        )}
      </div>

      {/* ==================== TOP-RIGHT MINIMALIST CONTROLS (DESKTOP) ==================== */}
      <div className="pointer-events-none fixed top-5 right-5 z-[450] hidden flex-col items-end gap-2 md:flex">
        <div className="flex items-center gap-2">
          <div className="pointer-events-auto">
            <SensorBadge
              gpsStatus={geolocation.status}
              accuracy={geolocation.accuracy}
              isLowAccuracy={geolocation.isLowAccuracy}
              isOutsideCampus={geolocation.isOutsideCampus}
              onClick={handleSelectGpsStart}
            />
          </div>

          <StartPointDropdown
            buildings={BUILDINGS}
            useGpsStart={useGpsStart}
            selectedStartNodeId={effectiveStartNodeId}
            gpsStatus={geolocation.status}
            gpsAccuracy={geolocation.accuracy}
            isOutsideCampus={geolocation.isOutsideCampus}
            onSelectGps={handleSelectGpsStart}
            onSelectBuilding={handleSelectManualStart}
          />
        </div>

        {/* Tile Error Warning (only appears if network fails) */}
        {tileError && (
          <div
            role="alert"
            className="pointer-events-auto flex max-w-[310px] items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50/97 px-3 py-2 text-xs text-amber-950 shadow-lg backdrop-blur-md"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1 leading-snug">
              <p className="font-bold">
                Citra satelit gagal dimuat ({tileError.sourceLabel})
              </p>
              <p className="mt-0.5 text-[11px] text-amber-900/90">
                Periksa koneksi internet Anda lalu muat ulang halaman.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTileError(null)}
              aria-label="Tutup peringatan tile"
              className="cursor-pointer rounded-md p-0.5 text-amber-700 hover:bg-amber-200/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Desktop Route Preview Banner */}
        {desktopRoutePreviewBanner}
      </div>

      {/* ==================== FULLSCREEN WEB AR LIVE VIEW ==================== */}
      {viewMode === 'ar' && isNavigating && activeRoute?.found && (
        <ARNavigationView
          destinationBuilding={activeDestinationBuilding}
          activeRoute={activeRoute}
          navigationProgress={navigationProgress}
          userCoords={liveUserCoords}
          mapStyleId={DEFAULT_MAP_STYLE_ID}
          isLiveGpsActive={isLiveGpsInsideCampus}
          gpsStatus={geolocation.status}
          gpsAccuracy={geolocation.accuracy}
          isLowAccuracy={geolocation.isLowAccuracy}
          onRecalculateRoute={handleRecalculateGpsRoute}
          onBackToFullMap={handleBackToFullMap}
          onEndNavigation={handleEndNavigation}
        />
      )}

      {/* ==================== ARRIVED OVERLAY (MAP MODE) ==================== */}
      <ArrivedOverlay
        isVisible={isArrivedVisible && viewMode === 'map'}
        destinationBuilding={activeDestinationBuilding}
        onFinish={handleEndNavigation}
      />

      {/* ==================== MOTION OPENING LOGO SPLASH SCREEN ==================== */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
    </div>
  )
}
