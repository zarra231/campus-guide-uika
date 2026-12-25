import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Footprints,
  Info,
  Map as MapIcon,
  MoveUpLeft,
  MoveUpRight,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Square,
  Target,
  Undo2,
  X,
} from 'lucide-react'

function GuidanceIcon({ guidanceKey, className = 'h-6 w-6 shrink-0' }) {
  const props = { className, strokeWidth: 2.5 }

  switch (guidanceKey) {
    case 'right':
      return <CornerUpRight {...props} />
    case 'left':
      return <CornerUpLeft {...props} />
    case 'slight-right':
      return <MoveUpRight {...props} />
    case 'slight-left':
      return <MoveUpLeft {...props} />
    case 'u-turn':
      return <Undo2 {...props} />
    case 'straight':
    default:
      return <ArrowUp {...props} />
  }
}

const ACCENT_ICON_STYLE = {
  emerald: 'bg-emerald-500/25 text-emerald-300 ring-emerald-400/35',
  teal: 'bg-teal-500/25 text-teal-300 ring-teal-400/35',
  amber: 'bg-amber-500/25 text-amber-300 ring-amber-400/40',
  rose: 'bg-rose-500/25 text-rose-300 ring-rose-400/40',
}

export default function NavigationHUD({
  destinationBuilding,
  navigationProgress,
  guidance,
  relativeAngleDeg = 0,
  targetBearing,
  effectiveHeading,
  isMiniMapExpanded = false,
  locationMode,
  gpsStatus,
  gpsAccuracy,
  isLowAccuracy,
  cameraStatus,
  compassStatus,
  isCompassSimulated,
  simulatedHeading,
  onChangeSimulatedHeading,
  onToggleCompassSimulationMode,
  canUseHardwareCompass,
  isSimulationPlaying,
  simulationSpeed,
  simulationProgress,
  onToggleSimulationPlay,
  onChangeSimulationSpeed,
  onScrubSimulationProgress,
  onRecalculateRoute,
  onBackToFullMap,
  onEndNavigation,
}) {
  const [showSensorDetails, setShowSensorDetails] = useState(false)
  // Simulation drawer is COLLAPSED by default for a clean Live View camera experience
  const [isSimDrawerOpen, setIsSimDrawerOpen] = useState(false)

  const showSimulationToggle =
    locationMode === 'simulation' || isCompassSimulated

  const accent = guidance?.accent || 'emerald'
  const iconStyle = ACCENT_ICON_STYLE[accent] || ACCENT_ICON_STYLE.emerald

  const normalizedAngle = ((relativeAngleDeg % 360) + 360) % 360
  const showRightCue = normalizedAngle >= 45 && normalizedAngle <= 180
  const showLeftCue = normalizedAngle > 180 && normalizedAngle <= 315

  const percentDisplay = Math.round(
    Math.max(0, Math.min(1, simulationProgress || 0)) * 100
  )

  const handleAdjustHeading = (deltaDeg) => {
    const next = (((simulatedHeading + deltaDeg) % 360) + 360) % 360
    onChangeSimulatedHeading?.(Math.round(next))
  }

  // Compact 3-dot sensor status colors
  const gpsDotColor =
    locationMode === 'simulation'
      ? 'bg-indigo-400'
      : gpsStatus === 'active'
        ? isLowAccuracy
          ? 'bg-amber-400'
          : 'bg-emerald-400'
        : gpsStatus === 'requesting'
          ? 'bg-sky-400 animate-pulse'
          : 'bg-rose-400'

  const camDotColor =
    cameraStatus === 'active'
      ? 'bg-emerald-400'
      : cameraStatus === 'requesting'
        ? 'bg-sky-400 animate-pulse'
        : 'bg-amber-400'

  const kmpDotColor =
    !isCompassSimulated && compassStatus === 'active'
      ? 'bg-emerald-400'
      : compassStatus === 'needs-permission'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-cyan-400'

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* ==================== TOP HUD: BALANCED FOR 360px–430px (BESIDE MINIMAP) ==================== */}
      <div className="pointer-events-none absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 left-[132px] z-20 flex flex-col items-end gap-1.5 sm:top-4 sm:right-4 sm:left-auto sm:gap-2">
        {/* Row 1: Ultra-compact 3 sensor dots + Compass Calibration Info button */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSensorDetails((prev) => !prev)}
            aria-expanded={showSensorDetails}
            title="Status sensor & panduan kalibrasi kompas"
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-slate-950/78 px-2.5 text-[10px] font-bold tracking-wider text-slate-200 shadow-lg backdrop-blur-xl transition-colors hover:bg-slate-900/95 sm:px-3"
          >
            <span className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${gpsDotColor}`} />
              <span>GPS</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${camDotColor}`} />
              <span>CAM</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${kmpDotColor}`} />
              <span>KMP</span>
            </span>
            <Info className="ml-0.5 h-3 w-3 text-slate-400" />
          </button>
        </div>

        {/* Row 2 (Mobile-only compact Direction Card aligned right of MiniMap, <= 112px total column height) */}
        <div
          className={`w-full max-w-[260px] transition-all duration-200 sm:hidden ${
            isMiniMapExpanded
              ? 'pointer-events-none translate-y-1 opacity-20'
              : 'pointer-events-auto opacity-100'
          }`}
        >
          <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-950/78 px-2.5 py-2 text-white shadow-2xl backdrop-blur-xl">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${iconStyle}`}
            >
              <GuidanceIcon
                guidanceKey={guidance?.key}
                className="h-5 w-5 shrink-0"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg leading-none font-extrabold tracking-tight tabular-nums text-white">
                {navigationProgress?.distanceToNextWaypoint ?? 0} m
              </p>
              <p className="mt-1 truncate text-[11px] leading-tight font-semibold text-emerald-300">
                {guidance?.label || 'Lurus ke depan'}
              </p>
            </div>
          </div>
        </div>

        {/* Sensor Detail & Compass Calibration Popover */}
        {showSensorDetails && (
          <div className="pointer-events-auto w-[min(265px,calc(100vw-24px))] rounded-2xl border border-white/15 bg-slate-950/94 p-3.5 text-xs text-slate-200 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                <Compass className="h-3.5 w-3.5 text-emerald-400" />
                Status Sensor &amp; Kalibrasi
              </span>
              <button
                type="button"
                onClick={() => setShowSensorDetails(false)}
                aria-label="Tutup detail sensor"
                className="cursor-pointer rounded-md p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 space-y-1.5 rounded-xl bg-white/[0.05] p-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Lokasi (GPS)</span>
                <span className="font-semibold text-white">
                  {locationMode === 'simulation'
                    ? 'Mode Simulasi'
                    : gpsStatus === 'active'
                      ? gpsAccuracy !== null
                        ? `Aktif (±${gpsAccuracy} m)`
                        : 'Aktif'
                      : gpsStatus}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kamera (CAM)</span>
                <span className="font-semibold text-white">
                  {cameraStatus === 'active' ? 'Aktif' : 'Latar Simulasi'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kompas (KMP)</span>
                <span className="font-semibold text-white">
                  {!isCompassSimulated && compassStatus === 'active'
                    ? 'Sensor HP Aktif'
                    : 'Simulasi Manual'}
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-300">
              <strong className="text-amber-300">Kalibrasi Kompas:</strong>{' '}
              Gerakkan HP membentuk pola <strong className="text-white">angka 8 (∞)</strong>{' '}
              jauh dari benda logam jika arah panah terasa melenceng.
            </p>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP TOP-CENTER FROSTED-GLASS INSTRUCTION PILL ==================== */}
      <div className="pointer-events-none hidden justify-center px-3 pt-4 sm:flex">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-2.5 text-white shadow-2xl backdrop-blur-xl">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${iconStyle}`}
          >
            <GuidanceIcon guidanceKey={guidance?.key} />
          </div>

          <div className="min-w-0 pr-1">
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-2xl leading-none font-extrabold tracking-tight tabular-nums text-white">
                {navigationProgress?.distanceToNextWaypoint ?? 0} m
              </span>
              <span className="text-xs font-semibold text-emerald-300">
                {guidance?.label || 'Lurus ke depan'}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-300">
              Menuju{' '}
              <span className="font-semibold text-white">
                {destinationBuilding?.name || 'Gedung Tujuan'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* ==================== OFF-SCREEN TURN CUES (COMPACT LEFT / RIGHT EDGES) ==================== */}
      {showLeftCue && (
        <div className="pointer-events-none fixed top-1/2 left-2.5 z-20 -translate-y-1/2 sm:left-5">
          <div className="flex items-center gap-0.5 rounded-full border border-amber-400/45 bg-slate-950/82 py-1.5 pr-2.5 pl-1.5 text-[11px] font-bold text-amber-200 shadow-2xl backdrop-blur-xl animate-pulse sm:gap-1 sm:py-2 sm:pr-3.5 sm:pl-2 sm:text-xs">
            <ChevronLeft
              className="h-4 w-4 text-amber-300 sm:h-4.5 sm:w-4.5"
              strokeWidth={2.8}
            />
            <span>Putar kiri</span>
          </div>
        </div>
      )}

      {showRightCue && (
        <div className="pointer-events-none fixed top-1/2 right-2.5 z-20 -translate-y-1/2 sm:right-5">
          <div className="flex items-center gap-0.5 rounded-full border border-amber-400/45 bg-slate-950/82 py-1.5 pr-1.5 pl-2.5 text-[11px] font-bold text-amber-200 shadow-2xl backdrop-blur-xl animate-pulse sm:gap-1 sm:py-2 sm:pr-2 sm:pl-3.5 sm:text-xs">
            <span>Putar kanan</span>
            <ChevronRight
              className="h-4 w-4 text-amber-300 sm:h-4.5 sm:w-4.5"
              strokeWidth={2.8}
            />
          </div>
        </div>
      )}

      {/* ==================== BOTTOM THUMB-ZONE ACTION DOCK + COLLAPSIBLE SIMULATION DRAWER ==================== */}
      <div className="pointer-events-auto mx-auto mt-auto flex w-full max-w-[460px] flex-col gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-5">
        {/* Collapsible Simulation Drawer (Slides open directly above the bottom dock) */}
        {showSimulationToggle && isSimDrawerOpen && (
          <div className="w-full space-y-3 rounded-2xl border border-white/15 bg-slate-950/88 p-3.5 text-white shadow-2xl backdrop-blur-xl">
            {/* Compass Simulation */}
            {isCompassSimulated && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-cyan-200 tabular-nums">
                    Kompas {String(Math.round(effectiveHeading || 0)).padStart(3, '0')}°
                    <span className="ml-1.5 text-slate-400">
                      (Target {String(Math.round(targetBearing || 0)).padStart(3, '0')}°)
                    </span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleAdjustHeading(-45)}
                      className="min-h-[30px] cursor-pointer rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/20"
                    >
                      -45°
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSimulatedHeading?.(Math.round(targetBearing || 0))
                      }
                      className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/40"
                    >
                      <Target className="h-2.5 w-2.5" />
                      <span>Ikuti Rute</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustHeading(45)}
                      className="min-h-[30px] cursor-pointer rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/20"
                    >
                      +45°
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={359}
                  step={1}
                  value={Math.round(simulatedHeading)}
                  onChange={(event) =>
                    onChangeSimulatedHeading?.(Number(event.target.value))
                  }
                  aria-label="Simulasi arah hadap kompas 0 sampai 360 derajat"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-cyan-400"
                />
              </div>
            )}

            {canUseHardwareCompass && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onToggleCompassSimulationMode}
                  className="cursor-pointer text-[10px] font-semibold text-cyan-300 underline hover:text-cyan-200"
                >
                  {isCompassSimulated
                    ? 'Gunakan Sensor Kompas HP'
                    : 'Beralih ke Simulasi Kompas'}
                </button>
              </div>
            )}

            {/* Walk Simulation */}
            {locationMode === 'simulation' && (
              <div className="space-y-2 border-t border-white/10 pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleSimulationPlay}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl bg-indigo-500 px-3 py-1 text-[11px] font-bold text-white hover:bg-indigo-400"
                    >
                      {isSimulationPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>
                            {percentDisplay >= 100 ? 'Ulangi' : 'Jalan'}
                          </span>
                        </>
                      )}
                    </button>

                    <div className="inline-flex rounded-xl bg-white/10 p-0.5">
                      {[1, 3].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => onChangeSimulationSpeed?.(spd)}
                          className={`min-h-[30px] cursor-pointer rounded-lg px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                            simulationSpeed === spd
                              ? 'bg-white text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <span className="font-mono text-[11px] font-bold tabular-nums text-indigo-200">
                    {percentDisplay}%
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={percentDisplay}
                  onChange={(event) =>
                    onScrubSimulationProgress?.(Number(event.target.value) / 100)
                  }
                  aria-label="Slider progres simulasi perjalanan"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-indigo-400"
                />
              </div>
            )}
          </div>
        )}

        {/* Unified Dark Glass Bottom Action Dock */}
        <div className="w-full overflow-hidden rounded-3xl border border-white/15 bg-slate-950/80 p-3 text-white shadow-2xl backdrop-blur-xl">
          {/* Compact Info Row: Destination + Remaining Distance & Time */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <span
                className="inline-flex shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white"
                style={{
                  backgroundColor: destinationBuilding?.color || '#059669',
                }}
              >
                {destinationBuilding?.code || 'UIKA'}
              </span>
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                {destinationBuilding?.name || 'Gedung Tujuan'}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1 font-bold tabular-nums text-emerald-300">
                <Footprints className="h-3.5 w-3.5" />
                {navigationProgress?.remainingDistanceMeters ?? 0} m
              </span>
              <span className="inline-flex items-center gap-1 font-medium tabular-nums text-slate-300">
                <Clock className="h-3.5 w-3.5" />
                {navigationProgress?.remainingTimeText || '-'}
              </span>
            </div>
          </div>

          {/* Slim Off-Route Alert Banner directly above Action Row */}
          {locationMode === 'gps' && navigationProgress?.isOffRoute && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/20 px-3 py-1.5">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[11px] font-semibold text-amber-200">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="truncate">Keluar jalur</span>
              </span>
              <button
                type="button"
                onClick={onRecalculateRoute}
                className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-300"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Hitung Ulang</span>
              </button>
            </div>
          )}

          {/* Thumb-Friendly Action Row (all buttons min-h-[46px]) */}
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToFullMap}
              className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-emerald-700/80 active:scale-[0.98]"
            >
              <MapIcon className="h-4 w-4 shrink-0" />
              <span>Peta</span>
            </button>

            {showSimulationToggle && (
              <button
                type="button"
                onClick={() => setIsSimDrawerOpen((prev) => !prev)}
                aria-expanded={isSimDrawerOpen}
                className={`flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-bold transition-colors active:scale-[0.98] ${
                  isSimDrawerOpen
                    ? 'border-cyan-400/50 bg-cyan-500/25 text-cyan-100'
                    : 'border-white/15 bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-cyan-300" />
                <span>Simulasi</span>
              </button>
            )}

            <button
              type="button"
              onClick={onEndNavigation}
              className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-rose-400/40 bg-rose-500/28 px-3 text-xs font-bold text-rose-100 transition-colors hover:bg-rose-500/45 hover:text-white active:scale-[0.98]"
            >
              <Square className="h-3 w-3 shrink-0 fill-current" />
              <span>Akhiri</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
