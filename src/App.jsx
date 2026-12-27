import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Crosshair,
  GitBranch,
  Radio,
  Route,
  SatelliteDish,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import CampusMap from './components/map/CampusMap'
import BuildingDetailCard from './components/map/BuildingDetailCard'
import SearchBar from './components/map/SearchBar'
import NavigationPanel from './components/map/NavigationPanel'
import CoordinatePickerPanel from './components/map/CoordinatePickerPanel'
import ARNavigationView from './components/ar/ARNavigationView'
import SensorBadge from './components/common/SensorBadge'
import ArrivedOverlay from './components/common/ArrivedOverlay'
import SplashScreen from './components/common/SplashScreen'
import { useGeolocation } from './hooks/useGeolocation'
import {
  PICKER_STORAGE_KEY,
  createEmptyPickerData,
  loadPickerDataFromStorage,
} from './data/pickerStorage'
import { DEFAULT_MAP_STYLE_ID } from './data/campusConfig'
import { BUILDINGS } from './data/buildings'
import {
  CAMPUS_GRAPH,
  DEFAULT_START_NODE_ID,
  getGraphNodeById,
} from './data/campusGraph'
import { findNearestNode, findShortestPath } from './engine/dijkstra'
import {
  evaluateNavigationProgress,
  interpolatePositionAlongRoute,
} from './engine/navigationTracker'

const MAX_UNDO_HISTORY = 40
const WALK_BASE_SPEED_MPS = 1.3
const WALK_FAST_SPEED_MPS = 4.0
const SIMULATION_TICK_MS = 100

function getNextUnfilledBuildingId(buildings, buildingsCoords, afterId = null) {
  const startIndex = afterId
    ? buildings.findIndex((b) => b.id === afterId) + 1
    : 0

  for (let i = startIndex; i < buildings.length; i += 1) {
    if (!Array.isArray(buildingsCoords[buildings[i].id])) {
      return buildings[i].id
    }
  }
  for (let i = 0; i < startIndex && i < buildings.length; i += 1) {
    if (!Array.isArray(buildingsCoords[buildings[i].id])) {
      return buildings[i].id
    }
  }
  return null
}

function getNextJunctionId(junctionNodes) {
  const maxNum = junctionNodes.reduce((max, node) => {
    const match = /^J(\d+)$/i.exec(node.id)
    const num = match ? Number(match[1]) : 0
    return Math.max(max, num)
  }, 0)
  return `J${maxNum + 1}`
}

function formatDistanceHuman(meters) {
  if (!Number.isFinite(meters)) return '-'
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`
  }
  return `${Math.round(meters)} m`
}

export default function App() {
  // Brief opening motion splash (~1.6s) while satellite map preloads underneath
  const [showSplash, setShowSplash] = useState(true)

  // Satellite-only map style ('satellite' default; picker may switch to 'google-hybrid' internally)
  const [mapStyleId, setMapStyleId] = useState(DEFAULT_MAP_STYLE_ID)
  const [tileError, setTileError] = useState(null)

  // Category filter chips ('all' | 'fakultas' | 'administrasi' | 'ibadah')
  const [activeCategory, setActiveCategory] = useState('all')

  // Discreet Dev / Simulasi popover menu (separate refs for mobile & desktop slots)
  const [isDevMenuOpen, setIsDevMenuOpen] = useState(false)
  const mobileDevMenuRef = useRef(null)
  const desktopDevMenuRef = useRef(null)

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false)
  }, [])

  // Location Mode ('simulation' | 'gps')
  const [locationMode, setLocationMode] = useState('simulation')

  // ARahin Navigation & Routing state
  const [selectedBuildingId, setSelectedBuildingId] = useState(null)
  const [manualStartNodeId, setManualStartNodeId] = useState(
    DEFAULT_START_NODE_ID
  )
  const [activeRoute, setActiveRoute] = useState(null)
  const [showGraphDebug, setShowGraphDebug] = useState(false)

  // Active Navigation Session, View Mode ('map' | 'ar'), & Walk Simulation state
  const [viewMode, setViewMode] = useState('map')
  const [isNavigating, setIsNavigating] = useState(false)
  const [followUser, setFollowUser] = useState(false)
  const [gpsWaypointIndex, setGpsWaypointIndex] = useState(1)
  const [simulationProgress, setSimulationProgress] = useState(0)
  const [isSimulationPlaying, setIsSimulationPlaying] = useState(false)
  const [simulationSpeed, setSimulationSpeed] = useState(1)

  // Optional Developer Coordinate Picker state (accessible from Dev / Simulasi menu)
  const [isPickerEnabled, setIsPickerEnabled] = useState(false)
  const [pickerData, setPickerData] = useState(() => loadPickerDataFromStorage())
  const [pickerHistory, setPickerHistory] = useState([])
  const [pickerTab, setPickerTab] = useState('buildings')
  const [pickerActiveBuildingId, setPickerActiveBuildingId] = useState(() => {
    const initial = loadPickerDataFromStorage()
    const builtInIds = new Set(BUILDINGS.map((b) => b.id))
    const uniqueCustom = (initial.customBuildings || []).filter(
      (b) => !builtInIds.has(b.id)
    )
    const combinedInitial = [...BUILDINGS, ...uniqueCustom]
    return (
      getNextUnfilledBuildingId(combinedInitial, initial.buildingsCoords) ||
      combinedInitial[0]?.id ||
      null
    )
  })
  const [pickerGraphTool, setPickerGraphTool] = useState('junction')
  const [pickerEdgeStartId, setPickerEdgeStartId] = useState(null)
  const [cursorCoords, setCursorCoords] = useState(null)
  const [pickerFocusRequest, setPickerFocusRequest] = useState(null)

  const simulationIntervalRef = useRef(null)
  const simulationProgressRef = useRef(0)

  useEffect(() => {
    simulationProgressRef.current = simulationProgress
  }, [simulationProgress])

  const handleGpsPositionUpdate = useCallback(
    (nextCoords) => {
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
    [isNavigating, activeRoute]
  )

  const geolocation = useGeolocation({ onPosition: handleGpsPositionUpdate })

  // Combined picker locations: built-in UIKA buildings + unique user-added custom locations
  const pickerBuildings = useMemo(() => {
    const builtInIds = new Set(BUILDINGS.map((b) => b.id))
    const uniqueCustom = (pickerData.customBuildings || []).filter(
      (b) => !builtInIds.has(b.id)
    )
    return [...BUILDINGS, ...uniqueCustom]
  }, [pickerData.customBuildings])

  // Filtered buildings based on horizontal category chips
  const visibleBuildings = useMemo(() => {
    if (activeCategory === 'all') return BUILDINGS
    return BUILDINGS.filter((b) => b.filterGroup === activeCategory)
  }, [activeCategory])

  const selectedBuilding = useMemo(
    () => BUILDINGS.find((b) => b.id === selectedBuildingId) || null,
    [selectedBuildingId]
  )

  // Nearest campus node when using real GPS inside UIKA campus
  const nearestGpsNodeResult = useMemo(() => {
    if (
      locationMode !== 'gps' ||
      !geolocation.coords ||
      geolocation.isOutsideCampus
    ) {
      return null
    }
    return findNearestNode(geolocation.coords, CAMPUS_GRAPH)
  }, [locationMode, geolocation.coords, geolocation.isOutsideCampus])

  const effectiveStartNodeId =
    locationMode === 'gps' && nearestGpsNodeResult?.node?.id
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

  // Live user position (Real GPS OR Walk Simulation OR chosen start node)
  const liveUserCoords = useMemo(() => {
    if (locationMode === 'gps') {
      return geolocation.coords
    }
    if (isNavigating && activeRoute?.found && activeRoute.coordinates?.length) {
      return interpolatePositionAlongRoute(
        activeRoute.coordinates,
        simulationProgress
      )
    }
    return startNode?.coords || null
  }, [
    locationMode,
    geolocation.coords,
    isNavigating,
    activeRoute,
    simulationProgress,
    startNode?.coords,
  ])

  // Live navigation progress against active Dijkstra route
  const navigationProgress = useMemo(() => {
    if (!isNavigating || !activeRoute?.found || !liveUserCoords) return null
    const baseWaypointIndex = locationMode === 'gps' ? gpsWaypointIndex : 1
    return evaluateNavigationProgress(
      liveUserCoords,
      activeRoute,
      baseWaypointIndex
    )
  }, [
    isNavigating,
    activeRoute,
    liveUserCoords,
    locationMode,
    gpsWaypointIndex,
  ])

  // Close Dev/Simulasi popover when clicking outside both mobile & desktop triggers
  useEffect(() => {
    if (!isDevMenuOpen) return undefined
    const handleOutside = (event) => {
      const inMobile = mobileDevMenuRef.current?.contains(event.target)
      const inDesktop = desktopDevMenuRef.current?.contains(event.target)
      if (!inMobile && !inDesktop) {
        setIsDevMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [isDevMenuOpen])

  // Walk Simulation interval runner (1x = 1.3 m/s, 3x = 4.0 m/s)
  useEffect(() => {
    if (simulationIntervalRef.current) {
      window.clearInterval(simulationIntervalRef.current)
      simulationIntervalRef.current = null
    }

    if (
      !isNavigating ||
      locationMode !== 'simulation' ||
      !isSimulationPlaying ||
      !activeRoute?.found
    ) {
      return undefined
    }

    const totalDistance = Math.max(1, activeRoute.totalDistanceMeters || 1)
    const speedMps =
      simulationSpeed === 3 ? WALK_FAST_SPEED_MPS : WALK_BASE_SPEED_MPS
    const deltaRatioPerTick =
      (speedMps * (SIMULATION_TICK_MS / 1000)) / totalDistance

    simulationIntervalRef.current = window.setInterval(() => {
      const next = Math.min(1, simulationProgressRef.current + deltaRatioPerTick)
      simulationProgressRef.current = next
      setSimulationProgress(next)

      const nextCoords = interpolatePositionAlongRoute(
        activeRoute.coordinates,
        next
      )
      const evalNext = evaluateNavigationProgress(nextCoords, activeRoute, 1)

      if (next >= 1 || evalNext?.isArrived) {
        setIsSimulationPlaying(false)
      }
    }, SIMULATION_TICK_MS)

    return () => {
      if (simulationIntervalRef.current) {
        window.clearInterval(simulationIntervalRef.current)
        simulationIntervalRef.current = null
      }
    }
  }, [
    isNavigating,
    locationMode,
    isSimulationPlaying,
    simulationSpeed,
    activeRoute,
  ])

  // Persist optional developer picker data
  useEffect(() => {
    try {
      window.localStorage.setItem(
        PICKER_STORAGE_KEY,
        JSON.stringify(pickerData)
      )
    } catch {
      // Ignore storage errors
    }
  }, [pickerData])

  // Keyboard Escape handler
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (isDevMenuOpen) {
        setIsDevMenuOpen(false)
      } else if (isPickerEnabled && pickerEdgeStartId) {
        setPickerEdgeStartId(null)
      } else if (!isPickerEnabled && !isNavigating && selectedBuildingId) {
        setSelectedBuildingId(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    isDevMenuOpen,
    isPickerEnabled,
    pickerEdgeStartId,
    isNavigating,
    selectedBuildingId,
  ])

  const commitPickerChange = useCallback((updater) => {
    setPickerData((prev) => {
      const next = updater(prev)
      if (!next || next === prev) return prev
      setPickerHistory((hist) => [...hist.slice(-(MAX_UNDO_HISTORY - 1)), prev])
      return next
    })
  }, [])

  // ==================== LOCATION MODE HANDLERS ====================
  const handleSelectLocationMode = useCallback(
    (nextMode) => {
      if (nextMode === locationMode) return

      if (simulationIntervalRef.current) {
        window.clearInterval(simulationIntervalRef.current)
        simulationIntervalRef.current = null
      }
      simulationProgressRef.current = 0
      setLocationMode(nextMode)
      setIsSimulationPlaying(false)
      setSimulationProgress(0)
      setGpsWaypointIndex(1)
      setActiveRoute(null)
      setIsNavigating(false)
      setViewMode('map')

      if (nextMode === 'gps') {
        setFollowUser(true)
        geolocation.startTracking()
      } else {
        geolocation.stopTracking()
        setFollowUser(false)
      }
    },
    [locationMode, geolocation]
  )

  // ==================== DIJKSTRA ROUTING & NAVIGATION HANDLERS ====================
  const computeRouteToBuilding = useCallback(
    (originNodeId, destinationBuilding) => {
      if (!destinationBuilding?.entryNodeId) return null
      if (originNodeId === destinationBuilding.entryNodeId) return null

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

  const handleSelectBuilding = useCallback(
    (building) => {
      if (isNavigating) return
      setSelectedBuildingId(building?.id ?? null)

      if (!building) return

      const isGpsBlocked =
        locationMode === 'gps' &&
        (geolocation.status !== 'active' || geolocation.isOutsideCampus)

      if (isGpsBlocked || effectiveStartNodeId === building.entryNodeId) {
        setActiveRoute(null)
        return
      }

      const route = computeRouteToBuilding(effectiveStartNodeId, building)
      setActiveRoute(route)
      setGpsWaypointIndex(1)
      setSimulationProgress(0)
    },
    [
      isNavigating,
      locationMode,
      geolocation.status,
      geolocation.isOutsideCampus,
      effectiveStartNodeId,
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
          : computeRouteToBuilding(effectiveStartNodeId, building)

      if (!targetRoute?.found) return

      setActiveRoute(targetRoute)
      setSelectedBuildingId(null)
      setIsDevMenuOpen(false)
      setGpsWaypointIndex(1)
      setSimulationProgress(0)
      setIsNavigating(true)
      setFollowUser(true)
      setIsSimulationPlaying(locationMode === 'simulation')
      setViewMode(initialViewMode)
    },
    [activeRoute, effectiveStartNodeId, computeRouteToBuilding, locationMode]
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
    setIsDevMenuOpen(false)
    setViewMode('ar')
  }, [])

  const handleBackToFullMap = useCallback(() => {
    setViewMode('map')
  }, [])

  const handleEndNavigation = useCallback(() => {
    if (simulationIntervalRef.current) {
      window.clearInterval(simulationIntervalRef.current)
      simulationIntervalRef.current = null
    }
    setIsSimulationPlaying(false)
    setIsNavigating(false)
    setViewMode('map')
    setSimulationProgress(0)
    setGpsWaypointIndex(1)
    setActiveRoute(null)
    setFollowUser(false)
  }, [])

  const handleRecalculateGpsRoute = useCallback(() => {
    if (
      locationMode !== 'gps' ||
      !geolocation.coords ||
      !activeDestinationBuilding
    ) {
      return
    }
    const nearest = findNearestNode(geolocation.coords, CAMPUS_GRAPH)
    if (!nearest?.node?.id) return

    const rerouted = computeRouteToBuilding(
      nearest.node.id,
      activeDestinationBuilding
    )
    if (rerouted?.found) {
      setActiveRoute(rerouted)
      setGpsWaypointIndex(1)
      setFollowUser(true)
    }
  }, [
    locationMode,
    geolocation.coords,
    activeDestinationBuilding,
    computeRouteToBuilding,
  ])

  const handleToggleSimulationPlay = useCallback(() => {
    setIsSimulationPlaying((prev) => {
      if (!prev && simulationProgress >= 1) {
        setSimulationProgress(0)
      }
      return !prev
    })
    setFollowUser(true)
  }, [simulationProgress])

  const handleScrubSimulationProgress = useCallback((nextRatio) => {
    setIsSimulationPlaying(false)
    setSimulationProgress(Math.max(0, Math.min(1, nextRatio)))
    setFollowUser(true)
  }, [])

  const handleChangeStartNode = useCallback(
    (nextStartNodeId) => {
      setManualStartNodeId(nextStartNodeId)
      setActiveRoute((currentRoute) => {
        if (!currentRoute?.destinationBuildingId) return null
        const destinationBuilding = BUILDINGS.find(
          (b) => b.id === currentRoute.destinationBuildingId
        )
        if (!destinationBuilding) return null
        return computeRouteToBuilding(nextStartNodeId, destinationBuilding)
      })
    },
    [computeRouteToBuilding]
  )

  const handleChangeMapStyle = useCallback((nextStyleId) => {
    setTileError(null)
    setMapStyleId(nextStyleId)
  }, [])

  const handleTogglePicker = () => {
    setIsPickerEnabled((prev) => {
      const next = !prev
      if (next) {
        handleEndNavigation()
        setSelectedBuildingId(null)
        setIsDevMenuOpen(false)
      } else {
        setCursorCoords(null)
        setPickerEdgeStartId(null)
        if (mapStyleId === 'google-hybrid') {
          setMapStyleId('satellite')
        }
      }
      return next
    })
  }

  // ==================== OPTIONAL DEVELOPER PICKER HANDLERS ====================
  const handlePickerMapClick = useCallback(
    (coords) => {
      if (!isPickerEnabled) return

      if (pickerTab === 'buildings') {
        if (!pickerActiveBuildingId) return
        commitPickerChange((prev) => {
          const nextBuildingsCoords = {
            ...prev.buildingsCoords,
            [pickerActiveBuildingId]: coords,
          }
          const builtInIds = new Set(BUILDINGS.map((b) => b.id))
          const uniqueCustom = (prev.customBuildings || []).filter(
            (b) => !builtInIds.has(b.id)
          )
          const combined = [...BUILDINGS, ...uniqueCustom]
          const nextTarget = getNextUnfilledBuildingId(
            combined,
            nextBuildingsCoords,
            pickerActiveBuildingId
          )
          if (nextTarget) setPickerActiveBuildingId(nextTarget)
          return { ...prev, buildingsCoords: nextBuildingsCoords }
        })
        return
      }

      if (pickerTab === 'graph' && pickerGraphTool === 'junction') {
        commitPickerChange((prev) => {
          const newId = getNextJunctionId(prev.junctionNodes)
          return {
            ...prev,
            junctionNodes: [
              ...prev.junctionNodes,
              { id: newId, label: `Persimpangan ${newId}`, coords },
            ],
          }
        })
      }
    },
    [
      isPickerEnabled,
      pickerTab,
      pickerActiveBuildingId,
      pickerGraphTool,
      commitPickerChange,
    ]
  )

  const handlePickerNodeClick = useCallback(
    (nodeId) => {
      if (!isPickerEnabled) return

      if (pickerTab === 'buildings') {
        if (pickerBuildings.some((b) => b.id === nodeId)) {
          setPickerActiveBuildingId(nodeId)
        }
        return
      }

      if (pickerTab === 'graph' && pickerGraphTool === 'edge') {
        if (!pickerEdgeStartId) {
          setPickerEdgeStartId(nodeId)
          return
        }
        if (pickerEdgeStartId === nodeId) {
          setPickerEdgeStartId(null)
          return
        }
        const startId = pickerEdgeStartId
        commitPickerChange((prev) => {
          const exists = prev.edges.some(
            ([a, b]) =>
              (a === startId && b === nodeId) || (a === nodeId && b === startId)
          )
          if (exists) return prev
          return { ...prev, edges: [...prev.edges, [startId, nodeId]] }
        })
        setPickerEdgeStartId(null)
      }
    },
    [
      isPickerEnabled,
      pickerTab,
      pickerBuildings,
      pickerGraphTool,
      pickerEdgeStartId,
      commitPickerChange,
    ]
  )

  const handleAddCustomBuilding = useCallback(
    (newBuilding) => {
      commitPickerChange((prev) => ({
        ...prev,
        customBuildings: [...(prev.customBuildings || []), newBuilding],
      }))
      setPickerTab('buildings')
      setPickerActiveBuildingId(newBuilding.id)
    },
    [commitPickerChange]
  )

  const handleDeleteCustomBuilding = useCallback(
    (buildingId) => {
      commitPickerChange((prev) => {
        const nextBuildingsCoords = { ...prev.buildingsCoords }
        delete nextBuildingsCoords[buildingId]
        const nextCustomBuildings = (prev.customBuildings || []).filter(
          (item) => item.id !== buildingId
        )
        return {
          ...prev,
          customBuildings: nextCustomBuildings,
          buildingsCoords: nextBuildingsCoords,
          edges: prev.edges.filter(
            ([a, b]) => a !== buildingId && b !== buildingId
          ),
        }
      })
      if (pickerEdgeStartId === buildingId) setPickerEdgeStartId(null)
      if (pickerActiveBuildingId === buildingId) {
        setPickerActiveBuildingId(BUILDINGS[0]?.id || null)
      }
    },
    [commitPickerChange, pickerEdgeStartId, pickerActiveBuildingId]
  )

  const handlePickerBuildingDrag = useCallback(
    (buildingId, coords) => {
      commitPickerChange((prev) => ({
        ...prev,
        buildingsCoords: { ...prev.buildingsCoords, [buildingId]: coords },
      }))
    },
    [commitPickerChange]
  )

  const handlePickerJunctionDrag = useCallback(
    (junctionId, coords) => {
      commitPickerChange((prev) => ({
        ...prev,
        junctionNodes: prev.junctionNodes.map((node) =>
          node.id === junctionId ? { ...node, coords } : node
        ),
      }))
    },
    [commitPickerChange]
  )

  const handleDeleteBuildingCoord = useCallback(
    (buildingId) => {
      commitPickerChange((prev) => {
        const nextBuildingsCoords = { ...prev.buildingsCoords }
        delete nextBuildingsCoords[buildingId]
        return {
          ...prev,
          buildingsCoords: nextBuildingsCoords,
          edges: prev.edges.filter(
            ([a, b]) => a !== buildingId && b !== buildingId
          ),
        }
      })
      if (pickerEdgeStartId === buildingId) setPickerEdgeStartId(null)
      setPickerActiveBuildingId(buildingId)
    },
    [commitPickerChange, pickerEdgeStartId]
  )

  const handleDeleteJunction = useCallback(
    (junctionId) => {
      commitPickerChange((prev) => ({
        ...prev,
        junctionNodes: prev.junctionNodes.filter((n) => n.id !== junctionId),
        edges: prev.edges.filter(
          ([a, b]) => a !== junctionId && b !== junctionId
        ),
      }))
      if (pickerEdgeStartId === junctionId) setPickerEdgeStartId(null)
    },
    [commitPickerChange, pickerEdgeStartId]
  )

  const handleDeleteEdge = useCallback(
    (edgeIndex) => {
      commitPickerChange((prev) => ({
        ...prev,
        edges: prev.edges.filter((_, idx) => idx !== edgeIndex),
      }))
    },
    [commitPickerChange]
  )

  const handleUndoPicker = useCallback(() => {
    setPickerHistory((hist) => {
      if (hist.length === 0) return hist
      const previous = hist[hist.length - 1]
      setPickerData(previous)
      setPickerEdgeStartId(null)
      return hist.slice(0, -1)
    })
  }, [])

  const handleResetAllPicker = useCallback(() => {
    commitPickerChange(() => createEmptyPickerData())
    setPickerEdgeStartId(null)
    setPickerActiveBuildingId(BUILDINGS[0]?.id || null)
  }, [commitPickerChange])

  // ==================== CLEAN PRODUCTION UI ELEMENTS ====================

  // Status dot color for compact mobile settings trigger button
  const locationDotClass =
    locationMode === 'simulation'
      ? 'bg-indigo-500'
      : geolocation.status === 'active'
        ? geolocation.isLowAccuracy || geolocation.isOutsideCampus
          ? 'bg-amber-500'
          : 'bg-emerald-500'
        : geolocation.status === 'requesting'
          ? 'bg-sky-500 animate-pulse'
          : 'bg-rose-500'

  const devPopoverPanel = isDevMenuOpen && (
    <div className="absolute top-[calc(100%+8px)] right-0 z-[600] w-[min(290px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/98 p-3.5 shadow-2xl shadow-slate-900/18 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <span className="font-heading text-xs font-bold text-slate-800">
          <span className="font-extrabold tracking-tight text-emerald-700">
            AR
          </span>
          <span className="font-bold text-slate-900">ahin</span>
          <span className="mx-1.5 text-slate-300">•</span>
          <span className="font-semibold text-slate-600">Kontrol</span>
        </span>
        <button
          type="button"
          onClick={() => setIsDevMenuOpen(false)}
          aria-label="Tutup menu pengaturan"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Live Location Status Pill neatly inside the popover on mobile */}
      <div className="mt-2.5 flex items-center justify-between md:hidden">
        <span className="text-[11px] font-semibold text-slate-500">
          Status Aktif
        </span>
        <SensorBadge
          locationMode={locationMode}
          gpsStatus={geolocation.status}
          accuracy={geolocation.accuracy}
          isLowAccuracy={geolocation.isLowAccuracy}
        />
      </div>

      <div className="mt-3 space-y-3">
        {/* Location Mode: Simulasi vs GPS Asli */}
        <div>
          <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
            Sumber Lokasi Pengguna
          </p>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleSelectLocationMode('simulation')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                locationMode === 'simulation'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>Simulasi</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectLocationMode('gps')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                locationMode === 'gps'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SatelliteDish className="h-3.5 w-3.5" />
              <span>GPS Asli</span>
            </button>
          </div>
        </div>

        {/* Simulated Start Location Selector */}
        {locationMode === 'simulation' && (
          <div>
            <label
              htmlFor="dev-start-node-select"
              className="mb-1 block text-[11px] font-semibold text-slate-500"
            >
              Titik Awal Simulasi
            </label>
            <select
              id="dev-start-node-select"
              value={manualStartNodeId}
              onChange={(event) => handleChangeStartNode(event.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-base font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none md:text-xs"
            >
              {BUILDINGS.map((building) => (
                <option key={building.id} value={building.entryNodeId}>
                  {building.code} — {building.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Developer Tools: Graph Debug + Coordinate Picker */}
        <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
          <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Alat Developer
          </p>

          <button
            type="button"
            onClick={() => setShowGraphDebug((prev) => !prev)}
            className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              showGraphDebug
                ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <GitBranch className="h-3.5 w-3.5 text-emerald-700" />
              <span>Tampilkan Graph Jalur</span>
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                showGraphDebug
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {showGraphDebug ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleTogglePicker}
            className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              isPickerEnabled
                ? 'border-amber-400 bg-amber-50 text-amber-950'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Crosshair className="h-3.5 w-3.5 text-amber-600" />
              <span>Coordinate Picker</span>
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                isPickerEnabled
                  ? 'bg-amber-500 text-amber-950'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isPickerEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )

  // Compact mobile icon trigger button (sits inline right of SearchBar with subtle status dot)
  const mobileControlButton = (
    <div ref={mobileDevMenuRef} className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => setIsDevMenuOpen((prev) => !prev)}
        aria-expanded={isDevMenuOpen}
        aria-label="Kontrol Lokasi dan Simulasi"
        title="Kontrol Lokasi & Simulasi"
        className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all ${
          isDevMenuOpen || showGraphDebug || isPickerEnabled
            ? 'border-emerald-700 bg-emerald-800 text-white'
            : 'border-slate-200/80 bg-white/95 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
        }`}
      >
        <SlidersHorizontal className="h-4.5 w-4.5" />
        <span
          aria-hidden="true"
          className={`absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${locationDotClass}`}
        />
      </button>

      {devPopoverPanel}
    </div>
  )

  // Desktop discreet Dev / Simulasi popover menu
  const desktopDevMenu = (
    <div ref={desktopDevMenuRef} className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => setIsDevMenuOpen((prev) => !prev)}
        aria-expanded={isDevMenuOpen}
        aria-label="Pengaturan Simulasi dan Alat Developer"
        title="Pengaturan Simulasi & Alat Developer"
        className={`relative inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all ${
          isDevMenuOpen || showGraphDebug || isPickerEnabled
            ? 'border-emerald-700 bg-emerald-800 text-white'
            : 'border-slate-200/80 bg-white/95 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span>{locationMode === 'simulation' ? 'Simulasi' : 'Kontrol'}</span>
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${locationDotClass}`}
        />
      </button>

      {devPopoverPanel}
    </div>
  )

  const gpsNoticeBanner =
    locationMode === 'gps' && !isPickerEnabled ? (
      geolocation.errorMessage ? (
        <div
          role="alert"
          className="pointer-events-auto rounded-2xl border border-rose-200 bg-white/97 p-3 text-xs text-slate-800 shadow-lg backdrop-blur-md"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="min-w-0 flex-1 leading-relaxed">
              <p className="font-bold text-rose-900">Kendala GPS Perangkat</p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                {geolocation.errorMessage}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => geolocation.startTracking()}
              className="flex-1 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={() => handleSelectLocationMode('simulation')}
              className="flex-1 cursor-pointer rounded-xl bg-emerald-800 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-900"
            >
              Gunakan Simulasi
            </button>
          </div>
        </div>
      ) : geolocation.status === 'active' && geolocation.isOutsideCampus ? (
        <div
          role="status"
          className="pointer-events-auto rounded-2xl border border-amber-300 bg-amber-50/97 p-3 text-xs text-amber-950 shadow-lg backdrop-blur-md"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1 leading-relaxed">
              <p className="font-bold">Di Luar Kawasan Kampus UIKA</p>
              <p className="mt-0.5 text-[11px] text-amber-900/90">
                Lokasi GPS Anda berada ±
                {formatDistanceHuman(geolocation.distanceFromCampusMeters)} dari
                UIKA Bogor. Beralih ke Mode Simulasi?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSelectLocationMode('simulation')}
            className="mt-2.5 w-full cursor-pointer rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition-colors hover:bg-amber-400"
          >
            Gunakan Simulasi
          </button>
        </div>
      ) : null
    ) : null

  const routePreviewBannerElement =
    !isPickerEnabled && !isNavigating && activeRoute?.found ? (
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
              {startBuilding?.name || activeRoute.startLabel}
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
  const hasMobileBottomSheet =
    (Boolean(selectedBuilding) || isNavigating) && !isPickerEnabled

  return (
    <div className="relative h-[100dvh] w-full max-w-full overflow-hidden bg-slate-100 select-none">
      {/* Full-Viewport Interactive Campus Map */}
      <CampusMap
        buildings={visibleBuildings}
        allBuildings={BUILDINGS}
        selectedBuilding={selectedBuilding}
        onSelectBuilding={handleSelectBuilding}
        mapStyleId={mapStyleId}
        activeRoute={activeRoute}
        startNode={startNode}
        showGraphDebug={showGraphDebug}
        graph={CAMPUS_GRAPH}
        userCoords={liveUserCoords}
        userAccuracy={locationMode === 'gps' ? geolocation.accuracy : null}
        locationMode={locationMode}
        isNavigating={isNavigating}
        navigationProgress={navigationProgress}
        followUser={followUser}
        onFollowUserChange={setFollowUser}
        hasBottomSheet={hasMobileBottomSheet}
        isPickerEnabled={isPickerEnabled}
        pickerBuildings={pickerBuildings}
        pickerData={pickerData}
        pickerActiveBuildingId={pickerActiveBuildingId}
        pickerEdgeStartId={pickerEdgeStartId}
        pickerFocusRequest={pickerFocusRequest}
        onPickerMapClick={handlePickerMapClick}
        onPickerNodeClick={handlePickerNodeClick}
        onPickerBuildingDrag={handlePickerBuildingDrag}
        onPickerJunctionDrag={handlePickerJunctionDrag}
        onCursorCoordsChange={setCursorCoords}
        onTileError={setTileError}
        onTileLoad={() => setTileError(null)}
      />

      {/* ==================== LEFT FLOATING UNIFIED DOCK ==================== */}
      <div className="pointer-events-none fixed top-0 right-3 left-3 z-[450] flex flex-col gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] md:top-5 md:right-auto md:bottom-5 md:left-5 md:w-[388px] md:gap-2.5 md:pt-0">
        {/* Unified Search Dock + Contextual Filter Chips (+ Mobile inline Control button) */}
        {!isPickerEnabled && !isNavigating && (
          <div className="pointer-events-auto">
            <SearchBar
              buildings={BUILDINGS}
              selectedBuilding={selectedBuilding}
              onSelectBuilding={handleSelectBuilding}
              activeCategory={activeCategory}
              onChangeCategory={setActiveCategory}
              hideFilterChipsOnMobile={Boolean(selectedBuilding) || isNavigating}
              hideBrandLogo={showSplash}
              rightSlot={mobileControlButton}
            />
          </div>
        )}

        {/* Mobile-only compact Control button when SearchBar is hidden during active navigation */}
        {!isPickerEnabled && isNavigating && (
          <div className="flex justify-end md:hidden">{mobileControlButton}</div>
        )}

        {/* GPS Alert / Out-of-Campus Notice */}
        {gpsNoticeBanner}

        {/* Mobile Compact Route Pill ONLY when detail card was closed while route stays on map */}
        {!isPickerEnabled &&
          !isNavigating &&
          !selectedBuilding &&
          activeRoute?.found && (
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

        {/* Active Panel: Dev Picker OR NavigationPanel OR BuildingDetailCard */}
        {isPickerEnabled ? (
          <CoordinatePickerPanel
            buildings={pickerBuildings}
            pickerData={pickerData}
            activeTab={pickerTab}
            onChangeTab={(tab) => {
              setPickerTab(tab)
              setPickerEdgeStartId(null)
            }}
            activeBuildingId={pickerActiveBuildingId}
            onSelectBuildingTarget={setPickerActiveBuildingId}
            graphTool={pickerGraphTool}
            onChangeGraphTool={(tool) => {
              setPickerGraphTool(tool)
              setPickerEdgeStartId(null)
            }}
            edgeStartId={pickerEdgeStartId}
            onCancelEdgeStart={() => setPickerEdgeStartId(null)}
            canUndo={pickerHistory.length > 0}
            onUndo={handleUndoPicker}
            onAddCustomBuilding={handleAddCustomBuilding}
            onDeleteCustomBuilding={handleDeleteCustomBuilding}
            onDeleteBuildingCoord={handleDeleteBuildingCoord}
            onDeleteJunction={handleDeleteJunction}
            onDeleteEdge={handleDeleteEdge}
            onResetAll={handleResetAllPicker}
            onPanToCoords={(coords) =>
              setPickerFocusRequest({ coords, seq: Date.now() })
            }
            onClosePicker={handleTogglePicker}
            satelliteSourceId={mapStyleId}
            onChangeSatelliteSource={handleChangeMapStyle}
          />
        ) : isNavigating ? (
          <NavigationPanel
            destinationBuilding={activeDestinationBuilding}
            activeRoute={activeRoute}
            navigationProgress={navigationProgress}
            locationMode={locationMode}
            isSimulationPlaying={isSimulationPlaying}
            simulationSpeed={simulationSpeed}
            simulationProgress={simulationProgress}
            onToggleSimulationPlay={handleToggleSimulationPlay}
            onChangeSimulationSpeed={setSimulationSpeed}
            onScrubSimulationProgress={handleScrubSimulationProgress}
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
            locationMode={locationMode}
            gpsStatus={geolocation.status}
            isOutsideCampus={geolocation.isOutsideCampus}
          />
        )}
      </div>

      {/* ==================== TOP-RIGHT MINIMALIST CONTROLS (DESKTOP) ==================== */}
      <div className="pointer-events-none fixed top-5 right-5 z-[450] hidden flex-col items-end gap-2 md:flex">
        <div className="flex items-center gap-2">
          <div className="pointer-events-auto">
            <SensorBadge
              locationMode={locationMode}
              gpsStatus={geolocation.status}
              accuracy={geolocation.accuracy}
              isLowAccuracy={geolocation.isLowAccuracy}
            />
          </div>
          {desktopDevMenu}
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
        {routePreviewBannerElement}
      </div>

      {/* Live Cursor Coords Pill (ONLY when Dev Coordinate Picker is active) */}
      {isPickerEnabled && (
        <div className="pointer-events-none fixed bottom-5 left-4 z-[460] md:bottom-6 md:left-[420px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/88 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-300 shadow-lg backdrop-blur-md">
            <Crosshair className="h-3.5 w-3.5 text-amber-300" />
            <span>
              {cursorCoords
                ? `[${cursorCoords[0].toFixed(6)}, ${cursorCoords[1].toFixed(6)}]`
                : 'Arahkan kursor ke peta...'}
            </span>
          </div>
        </div>
      )}

      {/* ==================== FULLSCREEN WEB AR LIVE VIEW ==================== */}
      {viewMode === 'ar' && isNavigating && activeRoute?.found && (
        <ARNavigationView
          destinationBuilding={activeDestinationBuilding}
          activeRoute={activeRoute}
          navigationProgress={navigationProgress}
          userCoords={liveUserCoords}
          mapStyleId={mapStyleId}
          locationMode={locationMode}
          gpsStatus={geolocation.status}
          gpsAccuracy={geolocation.accuracy}
          isLowAccuracy={geolocation.isLowAccuracy}
          isSimulationPlaying={isSimulationPlaying}
          simulationSpeed={simulationSpeed}
          simulationProgress={simulationProgress}
          onToggleSimulationPlay={handleToggleSimulationPlay}
          onChangeSimulationSpeed={setSimulationSpeed}
          onScrubSimulationProgress={handleScrubSimulationProgress}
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

      {/* ==================== MOTION OPENING LOGO SPLASH SCREEN (~1.6s) ==================== */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
    </div>
  )
}
