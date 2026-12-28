import { useEffect, useMemo, useRef, useState } from 'react'
import { MapPin, Search, X } from 'lucide-react'
import { BUILDING_CATEGORIES } from '../../data/buildings'
import BrandLogo from '../common/BrandLogo'

export default function SearchBar({
  buildings,
  selectedBuilding,
  onSelectBuilding,
  activeCategory = 'all',
  onChangeCategory,
  hideFilterChipsOnMobile = false,
  hideBrandLogo = false,
  rightSlot = null,
  placeholder = 'Cari lokasi UIKA...',
}) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const wrapperRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('touchstart', handleClickOutside, {
      passive: true,
    })
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [])

  const filteredBuildings = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return buildings

    return buildings.filter((building) => {
      const nameMatch = building.name.toLowerCase().includes(normalized)
      const codeMatch = building.code.toLowerCase().includes(normalized)
      const categoryMatch = building.category.toLowerCase().includes(normalized)
      return nameMatch || codeMatch || categoryMatch
    })
  }, [buildings, query])

  const handlePickBuilding = (building) => {
    setQuery(building.name)
    setIsOpen(false)
    inputRef.current?.blur()
    onSelectBuilding?.(building)
  }

  const handleClear = () => {
    setQuery('')
    setIsOpen(true)
    inputRef.current?.focus()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      inputRef.current?.blur()
    } else if (event.key === 'Enter' && filteredBuildings.length > 0) {
      event.preventDefault()
      handlePickBuilding(filteredBuildings[0])
    }
  }

  return (
    <div ref={wrapperRef} className="relative w-full space-y-2">
      {/* Row 1: Compact Search Input Pill (+ Mobile Right Slot Control Button) */}
      <div className="flex items-center gap-2">
        <div
          className={`flex h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl border bg-white/95 px-2.5 shadow-lg shadow-slate-900/10 backdrop-blur-md transition-all md:h-auto md:gap-2.5 md:py-2 ${
            isOpen
              ? 'border-emerald-600/50 ring-2 ring-emerald-500/20'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          {/* ARahin Brand Logo (shared-element landing anchor for SplashScreen) */}
          <div
            data-arahin-brand-logo="true"
            className={`h-8 w-8 shrink-0 md:h-9 md:w-9 ${
              hideBrandLogo ? 'opacity-0' : 'opacity-100'
            }`}
            title="ARahin — Navigasi AR Kampus UIKA Bogor"
          >
            <BrandLogo className="h-full w-full" />
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-1.5 md:gap-2">
            <Search className="hidden h-4 w-4 shrink-0 text-slate-400 md:block" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value)
                setIsOpen(true)
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label="Cari lokasi kampus UIKA Bogor"
              aria-expanded={isOpen}
              aria-autocomplete="list"
              className="w-full min-w-0 bg-transparent text-base font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none md:text-sm"
            />
          </div>

          {query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Kosongkan pencarian"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <span
              aria-label="ARahin"
              className="font-heading hidden shrink-0 rounded-lg bg-slate-100/90 px-2 py-1 text-[11px] leading-none md:inline-flex"
            >
              <span className="font-extrabold tracking-tight text-emerald-700">
                AR
              </span>
              <span className="font-bold text-slate-900">ahin</span>
            </span>
          )}
        </div>

        {/* Optional Right Slot (Mobile StartPointDropdown) */}
        {rightSlot && <div className="shrink-0 md:hidden">{rightSlot}</div>}
      </div>

      {/* Contextual Horizontal Category Filter Chips (Auto-hidden on mobile when sheet/nav active) */}
      {onChangeCategory && (
        <div
          role="tablist"
          aria-label="Filter kategori lokasi UIKA"
          className={`no-scrollbar flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 ${
            hideFilterChipsOnMobile ? 'hidden md:flex' : 'flex'
          }`}
        >
          {BUILDING_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeCategory(cat.id)}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-md transition-all ${
                  isActive
                    ? 'bg-emerald-800 text-white shadow-emerald-950/20'
                    : 'border border-white/60 bg-white/92 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Search Results Dropdown */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Hasil pencarian lokasi"
          className="absolute inset-x-0 top-[52px] z-[600] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/98 shadow-2xl shadow-slate-900/18 backdrop-blur-md md:top-[58px]"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              {query.trim()
                ? `Hasil (${filteredBuildings.length})`
                : `Lokasi Kampus UIKA (${buildings.length})`}
            </span>
            <span className="text-[10px] text-slate-400">Enter untuk pilih</span>
          </div>

          {filteredBuildings.length > 0 ? (
            <ul className="max-h-[45dvh] divide-y divide-slate-100 overflow-y-auto p-1.5">
              {filteredBuildings.map((building) => {
                const isSelected = selectedBuilding?.id === building.id
                return (
                  <li key={building.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => handlePickBuilding(building)}
                      className={`flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        isSelected
                          ? 'bg-emerald-50 text-emerald-950'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="inline-flex w-12 shrink-0 items-center justify-center rounded-lg py-1 text-[10px] font-bold tracking-wider text-white shadow-2xs"
                        style={{ backgroundColor: building.color }}
                      >
                        {building.code}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {building.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {building.category}
                        </p>
                      </div>
                      {isSelected && (
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="px-4 py-5 text-center">
              <p className="text-xs font-semibold text-slate-700">
                Lokasi tidak ditemukan
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Coba kata kunci seperti{' '}
                <span className="font-semibold">FT</span>,{' '}
                <span className="font-semibold">Kantin</span>,{' '}
                <span className="font-semibold">Perpus</span>, atau{' '}
                <span className="font-semibold">Masjid</span>.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
