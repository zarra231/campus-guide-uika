import { useMemo, useState } from 'react'
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Footprints,
  Info,
  Layers,
  Navigation,
  RotateCcw,
  Route,
  X,
} from 'lucide-react'
import { CAMPUS_GRAPH } from '../../data/campusGraph'
import { findShortestPath } from '../../engine/dijkstra'

export default function BuildingDetailCard({
  building,
  onClose,
  startNode,
  activeRoute,
  onShowRoute,
  onStartNavigation,
  onStartARNavigation,
  onResetRoute,
  locationMode = 'simulation',
  gpsStatus = 'idle',
  isOutsideCampus = false,
}) {
  const [failedPhotoIds, setFailedPhotoIds] = useState(() => new Set())

  const buildingEntryNodeId = building?.entryNodeId ?? null
  const startNodeId = startNode?.id ?? null

  const previewMetrics = useMemo(() => {
    if (!buildingEntryNodeId || !startNodeId) return null
    if (startNodeId === buildingEntryNodeId) return null
    const result = findShortestPath(
      startNodeId,
      buildingEntryNodeId,
      CAMPUS_GRAPH
    )
    if (!result.found) return null
    return {
      distanceMeters: result.totalDistanceMeters,
      estimatedText: result.estimatedText,
    }
  }, [buildingEntryNodeId, startNodeId])

  if (!building) return null

  const {
    id,
    code,
    name,
    category,
    color,
    floors,
    description,
    facilities = [],
    imagePlaceholder,
    isPriorityStart,
    isLandmark,
    entryNodeId,
  } = building

  const photoUrl = `/assets/buildings/${id}.jpg`
  const showPhoto = !failedPhotoIds.has(id)

  const bannerFrom = imagePlaceholder?.accentFrom || color || '#064e3b'
  const bannerTo = imagePlaceholder?.accentTo || '#047857'

  const isSameAsStart = Boolean(
    startNode && (startNode.id === entryNodeId || startNode.buildingId === id)
  )

  const isGpsBlocked =
    locationMode === 'gps' && (gpsStatus !== 'active' || isOutsideCampus)

  const isRouteDisabled = isSameAsStart || isGpsBlocked

  const isRouteActiveForThisBuilding = Boolean(
    activeRoute?.found && activeRoute.destinationBuildingId === id
  )

  let footerHint = null
  if (isGpsBlocked) {
    footerHint = isOutsideCampus
      ? 'Lokasi GPS Anda di luar kawasan UIKA. Aktifkan Mode Simulasi melalui menu pengaturan untuk menguji rute.'
      : 'Menunggu sinyal GPS aktif untuk menghitung rute dari posisi Anda.'
  } else if (isSameAsStart) {
    footerHint =
      'Anda sedang berada di titik awal ini. Pilih gedung lain sebagai tujuan.'
  }

  return (
    <aside
      aria-label={`Detail ${name}`}
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[500] flex max-h-[60dvh] flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white/98 shadow-2xl shadow-slate-900/20 backdrop-blur-md transition-all md:static md:max-h-full md:min-h-0 md:w-full md:rounded-2xl"
    >
      {/* Mobile drag bar */}
      <div className="flex shrink-0 justify-center pt-2 pb-1 md:hidden">
        <span className="h-1 w-10 rounded-full bg-slate-300" />
      </div>

      {/* Hero Header (Compact h-24 on Mobile, Full h-36 on Desktop) */}
      <div
        className="relative h-24 shrink-0 overflow-hidden text-white md:h-36"
        style={{
          background: `linear-gradient(135deg, ${bannerFrom} 0%, ${bannerTo} 100%)`,
        }}
      >
        {/* Architectural Fallback Geometric Pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 88% 18%, rgba(255,255,255,0.85) 0%, transparent 42%), linear-gradient(120deg, rgba(255,255,255,0.12) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.12) 75%, transparent 75%)',
            backgroundSize: 'auto, 28px 28px',
          }}
        />

        {/* Real Building Photo (gracefully hidden onError if file doesn't exist yet) */}
        {showPhoto && (
          <img
            src={photoUrl}
            alt={name}
            onError={() =>
              setFailedPhotoIds((prev) => {
                if (prev.has(id)) return prev
                const next = new Set(prev)
                next.add(id)
                return next
              })
            }
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* Crisp bottom dark gradient overlay for readable typography */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-slate-950/20" />

        {/* Top badges & Close button */}
        <div className="relative flex items-start justify-between gap-2 px-4 pt-2 md:pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase backdrop-blur-md md:px-2.5 md:py-1 md:text-[11px]">
              {code}
            </span>
            <span className="inline-flex items-center rounded-lg bg-black/30 px-2 py-0.5 text-[10px] font-medium text-white/95 backdrop-blur-md md:px-2.5 md:py-1 md:text-[11px]">
              {category}
            </span>
            {isPriorityStart && (
              <span className="hidden items-center rounded-lg bg-amber-400 px-2 py-1 text-[10px] font-bold text-amber-950 md:inline-flex">
                Titik Awal
              </span>
            )}
            {isLandmark && (
              <span className="hidden items-center rounded-lg bg-amber-300 px-2 py-1 text-[10px] font-bold text-amber-950 md:inline-flex">
                Landmark
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail gedung"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom Hero Title */}
        <div className="absolute inset-x-4 bottom-2 md:bottom-3">
          <h2 className="font-heading truncate text-[15px] leading-snug font-bold tracking-tight text-white drop-shadow-xs md:text-[17px] md:whitespace-normal">
            {name}
          </h2>
          <p className="mt-0.5 hidden items-center gap-1.5 text-[11px] text-white/85 md:flex">
            <Building2 className="h-3 w-3 shrink-0" />
            <span>Universitas Ibn Khaldun Bogor</span>
          </p>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3 md:space-y-4 md:px-5 md:py-4">
        {/* Live Automatic Distance & Walking Time Preview Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-2.5 text-center">
            <Footprints className="mx-auto h-3.5 w-3.5 text-emerald-700" />
            <p className="mt-1 text-xs font-bold tabular-nums text-emerald-950">
              {previewMetrics ? `${previewMetrics.distanceMeters} m` : '0 m'}
            </p>
            <p className="text-[10px] font-medium text-emerald-800/80">
              Jarak Rute
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 px-2.5 py-2.5 text-center">
            <Clock className="mx-auto h-3.5 w-3.5 text-slate-600" />
            <p className="mt-1 text-xs font-bold tabular-nums text-slate-900">
              {previewMetrics ? previewMetrics.estimatedText : 'Di sini'}
            </p>
            <p className="text-[10px] font-medium text-slate-500">Jalan Kaki</p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 px-2.5 py-2.5 text-center">
            <Layers className="mx-auto h-3.5 w-3.5 text-slate-600" />
            <p className="mt-1 truncate text-xs font-bold text-slate-900">
              {floors}
            </p>
            <p className="text-[10px] font-medium text-slate-500">Struktur</p>
          </div>
        </div>

        {/* Description */}
        <div>
          <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Tentang Lokasi
          </h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
            {description}
          </p>
        </div>

        {/* Facilities */}
        <div>
          <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Fasilitas Utama
          </h3>
          <ul className="mt-2 space-y-1.5">
            {facilities.map((facility) => (
              <li
                key={facility}
                className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="leading-snug">{facility}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Sticky Thumb-Zone CTA Footer */}
      <div className="shrink-0 space-y-2 border-t border-slate-200/80 bg-white px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:px-5 md:py-3.5">
        {/* Primary Full-Width Emerald CTA: Mulai Navigasi AR */}
        <button
          type="button"
          disabled={isRouteDisabled}
          onClick={() => onStartARNavigation?.(building)}
          className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all md:min-h-0 ${
            isRouteDisabled
              ? 'cursor-not-allowed bg-slate-200 text-slate-500'
              : 'cursor-pointer bg-gradient-to-r from-emerald-800 to-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:from-emerald-900 hover:to-emerald-800 active:scale-[0.99]'
          }`}
        >
          <Camera className="h-4 w-4" />
          <span>Mulai Navigasi AR</span>
        </button>

        {/* Secondary Outline Row: Lihat Rute Peta (+ Navigasi Peta / Reset) */}
        <div className="flex items-center gap-2">
          {isRouteActiveForThisBuilding ? (
            <>
              <button
                type="button"
                onClick={onResetRoute}
                className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 md:min-h-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Rute</span>
              </button>
              <button
                type="button"
                disabled={isRouteDisabled}
                onClick={() => onStartNavigation?.(building)}
                className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-700/25 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 md:min-h-0"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Navigasi Peta</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isRouteDisabled}
              onClick={() => onShowRoute?.(building)}
              className={`flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors md:min-h-0 ${
                isRouteDisabled
                  ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                  : 'cursor-pointer border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              <Route className="h-3.5 w-3.5" />
              <span>Lihat Rute Peta</span>
            </button>
          )}
        </div>

        {footerHint && (
          <p className="flex items-start gap-1.5 pt-0.5 text-[11px] leading-relaxed text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>{footerHint}</span>
          </p>
        )}
      </div>
    </aside>
  )
}
