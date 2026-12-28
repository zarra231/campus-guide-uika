import { useState } from 'react'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Footprints,
  Info,
  Map as MapIcon,
  RefreshCw,
  Square,
  X,
} from 'lucide-react'
import DirectionArrowIcon from '../common/DirectionArrowIcon'
import { normalizeAngle } from '../../engine/arMath'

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
  isMiniMapExpanded = false,
  isLiveGpsActive = false,
  gpsStatus,
  gpsAccuracy,
  isLowAccuracy,
  cameraStatus,
  compassStatus,
  isCompassActive = false,
  onRecalculateRoute,
  onBackToFullMap,
  onEndNavigation,
}) {
  const [showSensorDetails, setShowSensorDetails] = useState(false)

  const accent = guidance?.accent || 'emerald'
  const iconStyle = ACCENT_ICON_STYLE[accent] || ACCENT_ICON_STYLE.emerald

  const normalizedAngle = normalizeAngle(relativeAngleDeg)
  const showRightCue =
    isCompassActive && normalizedAngle >= 45 && normalizedAngle <= 180
  const showLeftCue =
    isCompassActive && normalizedAngle > 180 && normalizedAngle <= 315

  const showNoCompassBanner = compassStatus === 'unsupported'

  // Compact 3-dot sensor status colors
  const gpsDotColor =
    isLiveGpsActive && gpsStatus === 'active'
      ? isLowAccuracy
        ? 'bg-amber-400'
        : 'bg-emerald-400'
      : gpsStatus === 'requesting'
        ? 'bg-sky-400 animate-pulse'
        : 'bg-slate-400'

  const camDotColor =
    cameraStatus === 'active'
      ? 'bg-emerald-400'
      : cameraStatus === 'requesting'
        ? 'bg-sky-400 animate-pulse'
        : 'bg-amber-400'

  const kmpDotColor = isCompassActive
    ? 'bg-emerald-400'
    : compassStatus === 'needs-permission'
      ? 'bg-amber-400 animate-pulse'
      : 'bg-slate-400'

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

        {/* Row 2 (Mobile-only compact Direction Card aligned right of MiniMap) */}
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
              <DirectionArrowIcon
                direction={guidance?.key}
                className="h-5 w-5 shrink-0"
                strokeWidth={2.5}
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
                  {isLiveGpsActive && gpsStatus === 'active'
                    ? gpsAccuracy !== null
                      ? `Aktif (±${gpsAccuracy} m)`
                      : 'Aktif'
                    : gpsStatus === 'requesting'
                      ? 'Mencari...'
                      : 'Titik Awal Manual'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kamera (CAM)</span>
                <span className="font-semibold text-white">
                  {cameraStatus === 'active' ? 'Aktif' : 'Tidak Tersedia'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kompas (KMP)</span>
                <span className="font-semibold text-white">
                  {isCompassActive
                    ? 'Sensor Aktif'
                    : compassStatus === 'needs-permission'
                      ? 'Menunggu Izin'
                      : 'Tidak Terdeteksi'}
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-300">
              <strong className="text-amber-300">Kalibrasi Kompas:</strong>{' '}
              Gerakkan HP membentuk pola{' '}
              <strong className="text-white">angka 8 (∞)</strong> jauh dari
              benda logam jika arah panah terasa melenceng.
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
            <DirectionArrowIcon direction={guidance?.key} strokeWidth={2.5} />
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

      {/* ==================== BOTTOM THUMB-ZONE ACTION DOCK ==================== */}
      <div className="pointer-events-auto mx-auto mt-auto flex w-full max-w-[460px] flex-col gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-5">
        {/* Clean Info Banner on Devices Without Compass (e.g. Desktop/Laptop) */}
        {showNoCompassBanner && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/82 px-3.5 py-2.5 text-xs text-slate-200 shadow-xl backdrop-blur-xl"
          >
            <Compass className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="leading-snug">
              Sensor kompas tidak terdeteksi di perangkat ini. Buka di
              smartphone untuk navigasi AR penuh.
            </span>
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
          {isLiveGpsActive && navigationProgress?.isOffRoute && (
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
