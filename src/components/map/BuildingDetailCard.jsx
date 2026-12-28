import { useMemo, useState } from 'react'
import {
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Footprints,
  Info,
  Layers,
  Navigation,
  RotateCcw,
  X,
} from 'lucide-react'
import { CAMPUS_GRAPH } from '../../data/campusGraph'
import { findShortestPath } from '../../engine/dijkstra'

export default function BuildingDetailCard({
  building,
  onClose,
  startNode,
  activeRoute,
  onStartNavigation,
  onStartARNavigation,
  onResetRoute,
}) {
  const [failedPhotoIds, setFailedPhotoIds] = useState(() => new Set())
  // Default compact on mobile whenever a new building is selected (zero useEffect needed)
  const [expandedBuildingId, setExpandedBuildingId] = useState(null)

  const buildingId = building?.id ?? null
  const buildingEntryNodeId = building?.entryNodeId ?? null
  const startNodeId = startNode?.id ?? null

  const activeRouteMatches = Boolean(
    activeRoute?.found &&
      buildingId &&
      activeRoute.destinationBuildingId === buildingId &&
      activeRoute.startNodeId === startNodeId
  )
  const activeRouteDistance = activeRouteMatches
    ? activeRoute.totalDistanceMeters
    : null
  const activeRouteEstimatedText = activeRouteMatches
    ? activeRoute.estimatedText
    : null

  const previewMetrics = useMemo(() => {
    if (!buildingEntryNodeId || !startNodeId) return null
    if (startNodeId === buildingEntryNodeId) return null

    // Reuse precomputed activeRoute metrics when already matching (eliminates double Dijkstra run)
    if (
      activeRouteDistance !== null &&
      typeof activeRouteEstimatedText === 'string'
    ) {
      return {
        distanceMeters: activeRouteDistance,
        estimatedText: activeRouteEstimatedText,
      }
    }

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
  }, [
    buildingEntryNodeId,
    startNodeId,
    activeRouteDistance,
    activeRouteEstimatedText,
  ])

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

  const isExpanded = expandedBuildingId === id
  const toggleExpanded = () =>
    setExpandedBuildingId((prev) => (prev === id ? null : id))

  const photoUrl = `/assets/buildings/${id}.jpg`
  const showPhoto = !failedPhotoIds.has(id)

  const handlePhotoError = () => {
    setFailedPhotoIds((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  const bannerFrom = imagePlaceholder?.accentFrom || color || '#064e3b'
  const bannerTo = imagePlaceholder?.accentTo || '#047857'

  const isSameAsStart = Boolean(
    startNode && (startNode.id === entryNodeId || startNode.buildingId === id)
  )

  const isRouteDisabled = isSameAsStart

  const isRouteActiveForThisBuilding = Boolean(
    activeRoute?.found && activeRoute.destinationBuildingId === id
  )

  const originShortName = startNode?.label
    ? startNode.label.replace(/\s*UIKA(\s+Bogor)?$/i, '')
    : 'Titik Awal'

  const shortTimeText = previewMetrics
    ? previewMetrics.estimatedText.replace('menit', 'mnt')
    : 'Di lokasi'

  const footerHint = isSameAsStart
    ? 'Anda sedang berada di titik awal ini. Pilih lokasi lain sebagai tujuan atau ubah titik awal di kanan atas.'
    : null

  return (
    <aside
      aria-label={`Detail ${name}`}
      className={`pointer-events-auto fixed inset-x-0 bottom-0 z-[500] flex flex-col overflow-hidden rounded-t-3xl border-t border-slate-200/90 bg-white shadow-2xl shadow-slate-950/25 transition-all duration-200 md:static md:max-h-full md:min-h-0 md:w-full md:rounded-2xl md:border ${
        isExpanded ? 'max-h-[72dvh]' : 'max-h-[44dvh]'
      }`}
    >
      {/* ==================== MOBILE INTERACTIVE TOP HANDLE BAR ==================== */}
      <button
        type="button"
        onClick={toggleExpanded}
        aria-expanded={isExpanded}
        aria-label={isExpanded ? 'Ringkas detail lokasi' : 'Perluas detail lokasi'}
        className="relative flex w-full shrink-0 cursor-pointer items-center justify-center px-4 pt-2.5 pb-1.5 md:hidden"
      >
        <span className="h-1 w-10 rounded-full bg-slate-300" />
        <span className="absolute right-4 inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700">
          <span>{isExpanded ? 'Tutup Detail' : 'Detail'}</span>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {/* ==================== DESKTOP HERO HEADER (md+) ==================== */}
      <div
        className="relative hidden h-36 shrink-0 overflow-hidden text-white md:block"
        style={{
          background: `linear-gradient(135deg, ${bannerFrom} 0%, ${bannerTo} 100%)`,
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 88% 18%, rgba(255,255,255,0.85) 0%, transparent 42%), linear-gradient(120deg, rgba(255,255,255,0.12) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.12) 75%, transparent 75%)',
            backgroundSize: 'auto, 28px 28px',
          }}
        />

        {showPhoto && (
          <img
            src={photoUrl}
            alt={name}
            onError={handlePhotoError}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-slate-950/20" />

        <div className="relative flex items-start justify-between gap-2 px-4 pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-md">
              {code}
            </span>
            <span className="inline-flex items-center rounded-lg bg-black/30 px-2.5 py-1 text-[11px] font-medium text-white/95 backdrop-blur-md">
              {category}
            </span>
            {isPriorityStart && (
              <span className="inline-flex items-center rounded-lg bg-amber-400 px-2 py-1 text-[10px] font-bold text-amber-950">
                Titik Awal
              </span>
            )}
            {isLandmark && (
              <span className="inline-flex items-center rounded-lg bg-amber-300 px-2 py-1 text-[10px] font-bold text-amber-950">
                Landmark
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail lokasi"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="absolute inset-x-4 bottom-3">
          <h2 className="font-heading text-[17px] leading-snug font-bold tracking-tight text-white drop-shadow-xs">
            {name}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/85">
            <Building2 className="h-3 w-3 shrink-0" />
            <span>Universitas Ibn Khaldun Bogor</span>
          </p>
        </div>
      </div>

      {/* ==================== MOBILE MINIMALIST WHITE HEADER (< md) ==================== */}
      <div className="shrink-0 px-4 pt-1 pb-2 md:hidden">
        {showPhoto && isExpanded && (
          <div className="mb-2.5 h-24 w-full overflow-hidden rounded-2xl bg-slate-100">
            <img
              src={photoUrl}
              alt={name}
              onError={handlePhotoError}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="flex items-start gap-2.5">
          {showPhoto && !isExpanded && (
            <img
              src={photoUrl}
              alt={name}
              onError={handlePhotoError}
              className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: color || '#047857' }}
              />
              <span className="font-bold tracking-wide text-slate-900">
                {code}
              </span>
              <span className="text-slate-300">•</span>
              <span className="truncate">{category}</span>
            </div>

            <h2
              className={`font-heading mt-1 text-lg leading-tight font-bold tracking-tight text-slate-900 ${
                isExpanded ? '' : 'truncate'
              }`}
            >
              {name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail lokasi"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ==================== MOBILE SINGLE-ROW COMPACT METRIC STRIP (< md) ==================== */}
      <div className="shrink-0 px-4 pb-2.5 md:hidden">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-1.5">
            <Footprints className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span className="shrink-0 font-bold tabular-nums text-emerald-800">
              {previewMetrics
                ? `${previewMetrics.distanceMeters} m • ${shortTimeText}`
                : '0 m • Di sini'}
            </span>
            {previewMetrics && (
              <>
                <span className="text-slate-300">•</span>
                <span className="truncate text-[11px] text-slate-500">
                  Dari {originShortName}
                </span>
              </>
            )}
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-slate-500">
            {floors}
          </span>
        </div>
      </div>

      {/* ==================== SCROLLABLE BODY (EXPANDED ON MOBILE, ALWAYS ON DESKTOP) ==================== */}
      <div
        className={`min-h-0 flex-1 overflow-y-auto px-4 md:block md:space-y-4 md:px-5 md:py-4 ${
          isExpanded ? 'block space-y-3 pb-3' : 'hidden'
        }`}
      >
        {/* Desktop 3-Column Metrics Grid */}
        <div className="hidden grid-cols-3 gap-2 md:grid">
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
          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
            {description}
          </p>
        </div>

        {/* Facilities — Crisp Chips on Mobile, Clean List on Desktop */}
        <div>
          <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Fasilitas Utama
          </h3>

          <div className="mt-1.5 flex flex-wrap gap-1.5 md:hidden">
            {facilities.map((facility) => (
              <span
                key={facility}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
              >
                <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                <span>{facility}</span>
              </span>
            ))}
          </div>

          <ul className="mt-2 hidden space-y-1.5 md:block">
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

      {/* ==================== COMPACT THUMB-ZONE CTA FOOTER ==================== */}
      <div className="shrink-0 space-y-2 border-t border-slate-100 bg-white px-4 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:border-slate-200/80 md:px-5 md:py-3.5">
        {/* Primary Full-Width Emerald CTA: Mulai Navigasi AR */}
        <button
          type="button"
          disabled={isRouteDisabled}
          onClick={() => onStartARNavigation?.(building)}
          className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all md:min-h-0 md:rounded-xl md:py-3 md:font-bold ${
            isRouteDisabled
              ? 'cursor-not-allowed bg-slate-200 text-slate-500'
              : 'cursor-pointer bg-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-800 active:scale-[0.99]'
          }`}
        >
          <Camera className="h-4 w-4" />
          <span>Mulai Navigasi AR</span>
        </button>

        {/* Secondary Slim Row: Navigasi Peta + Reset (only when route active) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isRouteDisabled}
            onClick={() => onStartNavigation?.(building)}
            className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              isRouteDisabled
                ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                : 'cursor-pointer border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Navigasi Peta</span>
          </button>

          {isRouteActiveForThisBuilding && (
            <button
              type="button"
              onClick={onResetRoute}
              aria-label="Reset rute aktif"
              className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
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
