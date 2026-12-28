import {
  AlertTriangle,
  Camera,
  Clock,
  Compass,
  Footprints,
  RefreshCw,
  Square,
} from 'lucide-react'
import DirectionArrowIcon from '../common/DirectionArrowIcon'

export default function NavigationPanel({
  destinationBuilding,
  activeRoute,
  navigationProgress,
  isLiveGpsActive = false,
  onRecalculateRoute,
  onOpenAR,
  onEndNavigation,
}) {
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

  return (
    <section
      aria-label="Panel Navigasi Pejalan Kaki"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[500] flex max-h-[58dvh] flex-col overflow-hidden rounded-t-3xl border border-emerald-800/20 bg-white/98 shadow-2xl shadow-emerald-950/20 backdrop-blur-md md:static md:max-h-full md:w-full md:rounded-2xl"
    >
      {/* Mobile drag bar */}
      <div className="flex shrink-0 justify-center pt-2 pb-1 md:hidden">
        <span className="h-1 w-10 rounded-full bg-slate-300" />
      </div>

      {/* Turn-by-Turn Header Banner */}
      <div className="shrink-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 px-4 py-3 text-white md:py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/30 md:h-12 md:w-12">
            <DirectionArrowIcon direction={progress.turnType} />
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

      {/* Body */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-2.5 md:space-y-3 md:py-3.5">
        {/* Desktop Destination & Remaining Distance Card */}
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

        {/* Off-Route Alert & Recalculate Button (Active Live GPS) */}
        {isLiveGpsActive && progress.isOffRoute && (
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
      </div>

      {/* Thumb-Zone Footer Actions */}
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
