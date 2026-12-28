import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, LocateFixed, MapPin } from 'lucide-react'

export default function StartPointDropdown({
  buildings,
  useGpsStart = false,
  selectedStartNodeId,
  gpsStatus = 'idle',
  gpsAccuracy = null,
  isOutsideCampus = false,
  onSelectGps,
  onSelectBuilding,
  compact = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('touchstart', handleClickOutside, {
      passive: true,
    })
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const selectedBuilding =
    buildings.find((b) => b.entryNodeId === selectedStartNodeId) || buildings[0]

  const isGpsActiveInsideCampus =
    useGpsStart && gpsStatus === 'active' && !isOutsideCampus

  const isGpsSelected = useGpsStart && !isOutsideCampus

  let gpsSubtext = 'Aktifkan GPS • Otomatis di area UIKA'
  if (gpsStatus === 'requesting') {
    gpsSubtext = 'Mencari sinyal GPS...'
  } else if (gpsStatus === 'active' && !isOutsideCampus) {
    gpsSubtext =
      gpsAccuracy !== null
        ? `Otomatis di area UIKA (±${gpsAccuracy} m)`
        : 'Otomatis di area UIKA'
  } else if (gpsStatus === 'active' && isOutsideCampus) {
    gpsSubtext = 'Posisi GPS di luar area kampus UIKA'
  } else if (gpsStatus === 'denied') {
    gpsSubtext = 'Izin GPS ditolak — izinkan di browser'
  }

  const triggerShortCode = isGpsActiveInsideCampus
    ? 'GPS'
    : selectedBuilding?.code || 'GATE'

  const triggerDesktopLabel = isGpsActiveInsideCampus
    ? 'Lokasi GPS Saya'
    : selectedBuilding?.name || 'Gerbang Utama UIKA Bogor'

  const handlePickGps = () => {
    setIsOpen(false)
    if (isGpsActiveInsideCampus) return
    onSelectGps?.()
  }

  const handlePickBuilding = (entryNodeId) => {
    setIsOpen(false)
    if (!isGpsSelected && selectedStartNodeId === entryNodeId) return
    onSelectBuilding?.(entryNodeId)
  }

  return (
    <div ref={containerRef} className="pointer-events-auto relative">
      {/* Custom Emerald Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Pilih titik awal rute"
        title={`Titik awal rute: ${triggerDesktopLabel}`}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border bg-white/95 font-medium text-slate-800 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
          compact ? 'h-11 px-2.5 text-xs' : 'h-10 max-w-[260px] px-3 text-xs'
        } ${
          isOpen
            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
            : 'border-emerald-200/90 hover:border-emerald-400'
        }`}
      >
        {isGpsActiveInsideCampus ? (
          <LocateFixed
            className="h-4 w-4 shrink-0 text-emerald-700"
            strokeWidth={2.2}
          />
        ) : (
          <MapPin
            className="h-4 w-4 shrink-0 text-emerald-700"
            strokeWidth={2.2}
          />
        )}

        {compact ? (
          <span className="whitespace-nowrap font-semibold text-slate-800">
            <span className="font-normal text-slate-500">Dari: </span>
            {triggerShortCode}
          </span>
        ) : (
          <span className="truncate font-medium text-slate-800">
            <span className="text-slate-500">Dari: </span>
            <span className="font-semibold text-slate-900">
              {triggerDesktopLabel}
            </span>
          </span>
        )}

        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-emerald-700/80 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          strokeWidth={2.4}
        />
      </button>

      {/* Custom Emerald Listbox Popover */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Pilih Titik Awal Rute"
          className="arahin-scrollbar absolute top-[calc(100%+8px)] right-0 z-[600] max-h-72 w-[min(300px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-emerald-100 bg-white/98 p-1.5 shadow-xl shadow-emerald-950/12 backdrop-blur-xl"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-emerald-700/80 uppercase">
            Pilih Titik Awal Rute
          </div>

          {/* Option 1: Lokasi GPS Saya */}
          <div className="mb-1.5 border-b border-emerald-100 pb-1.5">
            <button
              type="button"
              role="option"
              aria-selected={isGpsSelected}
              onClick={handlePickGps}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                isGpsSelected
                  ? 'border-emerald-200/80 bg-emerald-50 text-emerald-900'
                  : 'border-transparent text-slate-700 hover:bg-emerald-50/90 hover:text-emerald-950'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  isGpsActiveInsideCampus
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                <LocateFixed className="h-4 w-4" strokeWidth={2.2} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`truncate text-xs ${
                      isGpsSelected ? 'font-semibold text-emerald-950' : 'font-semibold text-slate-800'
                    }`}
                  >
                    Lokasi GPS Saya
                  </span>
                  {isGpsActiveInsideCampus && (
                    <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-slate-500">
                  {gpsSubtext}
                </p>
              </div>

              {isGpsSelected && (
                <Check
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  strokeWidth={2.5}
                />
              )}
            </button>
          </div>

          {/* Options 2–12: 11 Lokasi UIKA Bogor */}
          <div className="space-y-0.5">
            {buildings.map((building) => {
              const isSelected =
                !isGpsSelected && selectedStartNodeId === building.entryNodeId

              return (
                <button
                  key={building.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handlePickBuilding(building.entryNodeId)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                    isSelected
                      ? 'border-emerald-200/80 bg-emerald-50 font-semibold text-emerald-900'
                      : 'border-transparent font-medium text-slate-700 hover:bg-emerald-50/90 hover:text-emerald-950'
                  }`}
                >
                  <span
                    className={`inline-flex w-12 shrink-0 items-center justify-center rounded-lg py-1 text-[10px] font-bold tracking-wider transition-colors ${
                      isSelected
                        ? 'bg-emerald-700 text-white'
                        : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80'
                    }`}
                  >
                    {building.code}
                  </span>

                  <span className="min-w-0 flex-1 truncate text-xs">
                    {building.name}
                  </span>

                  {isSelected && (
                    <Check
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
