import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Footprints,
  MoveUpLeft,
  MoveUpRight,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Square,
  Undo2,
} from 'lucide-react'

function TurnDirectionIcon({ turnType }) {
  const iconProps = { className: 'h-6 w-6 shrink-0', strokeWidth: 2.4 }

  switch (turnType) {
    case 'right':
      return <CornerUpRight {...iconProps} />
    case 'left':
      return <CornerUpLeft {...iconProps} />
    case 'slight-right':
      return <MoveUpRight {...iconProps} />
    case 'slight-left':
      return <MoveUpLeft {...iconProps} />
    case 'u-turn':
      return <Undo2 {...iconProps} />
    case 'arrive':
      return <Flag {...iconProps} />
    case 'straight':
    default:
      return <ArrowUp {...iconProps} />
  }
}

export default function NavigationPanel({
  destinationBuilding,
  activeRoute,
  navigationProgress,
  locationMode,
  isSimulationPlaying,
  simulationSpeed,
  simulationProgress,
  onToggleSimulationPlay,
  onChangeSimulationSpeed,
  onScrubSimulationProgress,
  onRecalculateRoute,
  onOpenAR,
  onEndNavigation,
}) {
  // On mobile, simulation controls stay folded behind a compact toggle to save screen height
  const [isMobileSimOpen, setIsMobileSimOpen] = useState(false)

  if (!destinationBuilding || !activeRoute?.found) return null

  const progress = navigationProgress || {
    activeWaypointIndex: 1,
    distanceToNextWaypoint: activeRoute.totalDistanceMeters,
    bearingToNextWaypoint: 0,
    remainingDistanceMeters: activeRoute.totalDistanceMeters,
    remainingTimeText: activeRoute.estimatedText,
    turnType: 'straight',
    turnInstruction: 'Ikuti jalur pejalan kaki',
    isArrived: false,
    isOffRoute: false,
  }

  const totalWaypoints = Math.max(1, (activeRoute.coordinates?.length || 2) - 1)
  const percentDisplay = Math.round(
    Math.max(0, Math.min(1, simulationProgress || 0)) * 100
  )

  return (
    <section
      aria-label="Panel Navigasi Pejalan Kaki"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[500] flex max-h-[58dvh] flex-col overflow-hidden rounded-t-3xl border border-emerald-800/20 bg-white/98 shadow-2xl shadow-emerald-950/20 backdrop-blur-md md:static md:max-h-full md:w-full md:rounded-2xl"
    >
      {/* Mobile drag bar */}
      <div className="flex shrink-0 justify-center pt-2 pb-1 md:hidden">
        <span className="h-1 w-10 rounded-full bg-slate-300" />
      </div>

      {/* Turn-by-Turn Header Banner (Row 1: Next Instruction + Remaining Distance/Time on Mobile) */}
      <div className="shrink-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 px-4 py-3 text-white md:py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/30 md:h-12 md:w-12">
            <TurnDirectionIcon turnType={progress.turnType} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wider text-emerald-200 uppercase tabular-nums">
              {progress.isArrived
                ? 'Tujuan Tercapai'
                : `Dalam ${progress.distanceToNextWaypoint} m`}
            </p>
            <h2 className="mt-0.5 truncate text-[15px] font-bold tracking-tight text-white md:text-base">
              {progress.turnInstruction}
            </h2>
            <p className="mt-0.5 hidden items-center gap-2 text-[11px] text-emerald-200/90 md:flex">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Compass className="h-3 w-3 text-amber-300" />
                Arah {String(progress.bearingToNextWaypoint).padStart(3, '0')}°
              </span>
              <span>•</span>
              <span className="tabular-nums">
                Titik {Math.min(progress.activeWaypointIndex, totalWaypoints)}/
                {totalWaypoints}
              </span>
            </p>
            {/* Mobile compact inline remaining distance + time */}
            <div className="mt-1 flex items-center gap-2.5 text-xs text-emerald-100 md:hidden">
              <span className="inline-flex items-center gap-1 font-bold tabular-nums text-amber-300">
                <Footprints className="h-3.5 w-3.5" />
                {progress.remainingDistanceMeters} m
              </span>
              <span className="text-emerald-300/60">•</span>
              <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                <Clock className="h-3 w-3" />
                {progress.remainingTimeText}
              </span>
              <span className="text-emerald-300/60">•</span>
              <span className="truncate text-[11px] font-semibold text-white/90">
                {destinationBuilding.code}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-2.5 md:space-y-3 md:py-3.5">
        {/* Desktop Destination & Remaining Distance Card (condensed into header on mobile) */}
        <div className="hidden items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-slate-50/85 px-3.5 py-2.5 md:flex">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white"
                style={{ backgroundColor: destinationBuilding.color }}
              >
                {destinationBuilding.code}
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                Tujuan
              </span>
            </div>
            <p className="mt-1 truncate text-xs font-bold text-slate-900">
              {destinationBuilding.name}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 border-l border-slate-200 pl-3">
            <div className="text-right">
              <p className="flex items-center justify-end gap-1 text-xs font-bold tabular-nums text-emerald-800">
                <Footprints className="h-3.5 w-3.5" />
                <span>{progress.remainingDistanceMeters} m</span>
              </p>
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[11px] font-medium tabular-nums text-slate-500">
                <Clock className="h-3 w-3" />
                <span>{progress.remainingTimeText}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Off-Route Alert & Recalculate Button (GPS Mode) */}
        {locationMode === 'gps' && progress.isOffRoute && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-amber-950 md:py-3"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold">
                  Anda keluar dari jalur pejalan kaki
                </p>
                <p className="mt-0.5 text-[11px] text-amber-900/85">
                  Hitung ulang rute dari posisi GPS terdekat saat ini.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRecalculateRoute}
              className="mt-2 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-amber-950 shadow-xs transition-colors hover:bg-amber-400 md:mt-2.5 md:min-h-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Hitung Ulang Rute</span>
            </button>
          </div>
        )}

        {/* Walk Simulation Controls (Foldable on Mobile, Open on Desktop) */}
        {locationMode === 'simulation' && (
          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-3 py-2 md:px-3.5 md:py-3">
            {/* Mobile Compact Toggle Bar */}
            <button
              type="button"
              onClick={() => setIsMobileSimOpen((prev) => !prev)}
              aria-expanded={isMobileSimOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-indigo-950 md:hidden"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
                <span>Kontrol Simulasi Berjalan</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tabular-nums text-indigo-700">
                <span>{percentDisplay}%</span>
                {isMobileSimOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            <div className={`${isMobileSimOpen ? 'mt-2.5 block' : 'hidden'} md:mt-0 md:block`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleSimulationPlay}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
                  >
                    {isSimulationPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>{percentDisplay >= 100 ? 'Ulangi' : 'Jalan'}</span>
                      </>
                    )}
                  </button>

                  <div
                    role="group"
                    aria-label="Kecepatan simulasi jalan kaki"
                    className="inline-flex items-center rounded-xl border border-indigo-200 bg-white p-0.5"
                  >
                    {[
                      {
                        value: 1,
                        label: '1x',
                        title: 'Kecepatan normal (1.3 m/s)',
                      },
                      { value: 3, label: '3x', title: 'Demo cepat (±4 m/s)' },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => onChangeSimulationSpeed?.(item.value)}
                        title={item.title}
                        className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                          simulationSpeed === item.value
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:bg-indigo-50'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <span className="font-mono text-xs font-bold tabular-nums text-indigo-900">
                  {percentDisplay}%
                </span>
              </div>

              <div className="mt-2.5">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={percentDisplay}
                  onChange={(event) =>
                    onScrubSimulationProgress?.(Number(event.target.value) / 100)
                  }
                  aria-label="Progres simulasi perjalanan sepanjang rute"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-indigo-200 accent-indigo-600"
                />
                <div className="mt-1 flex justify-between text-[10px] font-medium text-indigo-700/80">
                  <span>Titik Awal</span>
                  <span>Geser untuk lompat posisi</span>
                  <span>Tujuan</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Thumb-Zone Footer Actions: Large "Buka Kamera AR" + "Akhiri" */}
      <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/90 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAR}
            className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 px-3.5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-900/20 transition-all hover:from-emerald-900 hover:to-emerald-800 active:scale-[0.99] md:order-2 md:min-h-0 md:flex-[1.35] md:text-xs md:font-semibold"
          >
            <Camera className="h-4 w-4 md:h-3.5 md:w-3.5" />
            <span>Buka Kamera AR</span>
          </button>

          <button
            type="button"
            onClick={onEndNavigation}
            className="flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 shadow-2xs transition-colors hover:bg-rose-50 md:order-1 md:min-h-0 md:flex-1 md:px-3 md:font-semibold"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span className="md:hidden">Akhiri</span>
            <span className="hidden md:inline">Akhiri Navigasi</span>
          </button>
        </div>
      </div>
    </section>
  )
}
