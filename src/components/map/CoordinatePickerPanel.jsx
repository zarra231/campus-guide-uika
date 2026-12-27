import { useState } from 'react'
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  Download,
  GitBranch,
  Link2,
  MapPin,
  Plus,
  PlusCircle,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { PICKER_EXTRA_TILE_SOURCES } from '../../data/campusConfig'
import {
  PICKER_LOCATION_CATEGORIES,
  buildCustomBuildingEntry,
  formatPickerExportJson,
  getPickerCategoryMeta,
  sanitizeLocationCode,
  slugifyLocationName,
} from '../../data/pickerStorage'

export default function CoordinatePickerPanel({
  buildings,
  pickerData,
  activeTab,
  onChangeTab,
  activeBuildingId,
  onSelectBuildingTarget,
  graphTool,
  onChangeGraphTool,
  edgeStartId,
  onCancelEdgeStart,
  canUndo,
  onUndo,
  onAddCustomBuilding,
  onDeleteCustomBuilding,
  onDeleteBuildingCoord,
  onDeleteJunction,
  onDeleteEdge,
  onResetAll,
  onPanToCoords,
  onClosePicker,
  satelliteSourceId,
  onChangeSatelliteSource,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [isAddFormOpen, setIsAddFormOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [newCategory, setNewCategory] = useState('Fasilitas')
  const [formError, setFormError] = useState('')

  const filledBuildingCount = buildings.filter((b) =>
    Array.isArray(pickerData.buildingsCoords[b.id])
  ).length
  const totalBuildings = buildings.length
  const progressPercent = Math.round(
    (filledBuildingCount / Math.max(1, totalBuildings)) * 100
  )

  const activeTargetBuilding =
    buildings.find((b) => b.id === activeBuildingId) || null

  const resolvePointLabel = (id) => {
    const bldg = buildings.find((b) => b.id === id)
    if (bldg) return `${bldg.code} (${bldg.name})`
    return id
  }

  const resolveShortLabel = (id) => {
    const bldg = buildings.find((b) => b.id === id)
    if (bldg) return bldg.code
    return id
  }

  const getNextJunctionPreview = () => {
    const maxNum = pickerData.junctionNodes.reduce((max, node) => {
      const match = /^J(\d+)$/i.exec(node.id)
      const num = match ? Number(match[1]) : 0
      return Math.max(max, num)
    }, 0)
    return `J${maxNum + 1}`
  }

  const handleCopyJson = async () => {
    const jsonText = formatPickerExportJson(pickerData, buildings)
    try {
      await navigator.clipboard.writeText(jsonText)
      setCopied(true)
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement('textarea')
      textarea.value = jsonText
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
    }

    window.setTimeout(() => {
      setCopied(false)
    }, 2200)
  }

  const handleDownloadJson = () => {
    const jsonText = formatPickerExportJson(pickerData, buildings)
    const blob = new Blob([jsonText], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'uika-coordinates.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleConfirmReset = () => {
    setConfirmReset(false)
    onResetAll?.()
  }

  const handleOpenAddForm = () => {
    setFormError('')
    setIsAddFormOpen(true)
  }

  const handleCancelAddForm = () => {
    setIsAddFormOpen(false)
    setNewName('')
    setNewCode('')
    setNewCategory('Fasilitas')
    setFormError('')
  }

  const handleSubmitNewLocation = (event) => {
    event.preventDefault()
    const trimmedName = newName.trim()
    const cleanCode = sanitizeLocationCode(newCode)

    if (!trimmedName) {
      setFormError('Nama lokasi wajib diisi.')
      return
    }
    if (!cleanCode) {
      setFormError('Kode singkat wajib diisi (1–6 huruf/angka).')
      return
    }

    const created = buildCustomBuildingEntry({
      name: trimmedName,
      code: cleanCode,
      category: newCategory,
      existingBuildings: buildings,
    })

    onAddCustomBuilding?.(created)
    handleCancelAddForm()
  }

  const previewCategoryMeta = getPickerCategoryMeta(newCategory)
  const previewSlug = newName.trim() ? slugifyLocationName(newName) : 'slug-otomatis'
  const previewCode = sanitizeLocationCode(newCode)
  const previewEntryNode = `n-${(previewCode || previewSlug).toLowerCase()}`

  const hasAnyData =
    filledBuildingCount > 0 ||
    (pickerData.customBuildings?.length || 0) > 0 ||
    pickerData.junctionNodes.length > 0 ||
    pickerData.edges.length > 0

  return (
    <section
      aria-label="Developer Coordinate Picker"
      className="pointer-events-auto flex max-h-[calc(100dvh-110px)] w-full flex-col overflow-hidden rounded-2xl border border-emerald-800/20 bg-white/97 shadow-2xl shadow-emerald-950/20 backdrop-blur-md"
    >
      {/* Header Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-emerald-950 to-emerald-800 px-3.5 py-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400/20 text-amber-300">
            <Crosshair className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-xs font-bold tracking-tight">
              Coordinate Picker
            </h2>
            <p className="truncate text-[10px] text-emerald-200">
              {filledBuildingCount}/{totalBuildings} lokasi •{' '}
              {pickerData.junctionNodes.length} simpang •{' '}
              {pickerData.edges.length} jalur
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Buka panel picker' : 'Lipat panel picker'}
            title={isCollapsed ? 'Buka panel' : 'Lipat panel'}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            {isCollapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onClosePicker}
            aria-label="Matikan Mode Ambil Koordinat"
            title="Matikan Mode Ambil Koordinat"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-rose-500/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>
          {/* Quick 1-Click Satellite Tile Source Switcher */}
          <div className="shrink-0 border-b border-slate-200/80 bg-slate-100/80 px-2.5 py-2">
            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              <span>Sumber Citra Peta</span>
              <span className="font-normal normal-case text-slate-400">
                1-klik ganti
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {PICKER_EXTRA_TILE_SOURCES.map((source) => {
                const isSelected = satelliteSourceId === source.id
                return (
                  <button
                    key={source.id}
                    type="button"
                    onClick={() => onChangeSatelliteSource?.(source.id)}
                    title={source.description}
                    className={`cursor-pointer truncate rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all ${
                      isSelected
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-emerald-50 hover:text-emerald-900'
                    }`}
                  >
                    {source.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-slate-200/80 bg-slate-50/90 p-1.5">
            <button
              type="button"
              onClick={() => onChangeTab('buildings')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all ${
                activeTab === 'buildings'
                  ? 'bg-white text-emerald-900 shadow-xs ring-1 ring-emerald-700/15'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>
                Lokasi ({filledBuildingCount}/{totalBuildings})
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('graph')}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all ${
                activeTab === 'graph'
                  ? 'bg-white text-emerald-900 shadow-xs ring-1 ring-emerald-700/15'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>Jalur Graph</span>
              <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                {pickerData.edges.length}
              </span>
            </button>
          </div>

          {/* ==================== TAB 1: LOKASI UIKA (DINAMIS) ==================== */}
          {activeTab === 'buildings' && (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Progress + Active Target Instruction + Add New Location */}
              <div className="shrink-0 space-y-2 border-b border-slate-100 px-3.5 py-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-600">
                    Progres Koordinat Lokasi
                  </span>
                  <span className="font-bold text-emerald-800">
                    {filledBuildingCount} / {totalBuildings} terisi
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {activeTargetBuilding ? (
                  <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/80 px-2.5 py-2 text-[11px] text-emerald-950">
                    <span className="font-semibold">Target aktif:</span>{' '}
                    <span className="font-bold">
                      {activeTargetBuilding.code} — {activeTargetBuilding.name}
                    </span>
                    <p className="mt-0.5 text-[10px] text-emerald-800/90">
                      Klik pintu masuk lokasi ini pada peta satelit (pin bisa
                      digeser untuk presisi).
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] font-medium text-emerald-900">
                    Semua {totalBuildings} lokasi sudah terisi! Klik salah satu
                    baris untuk memperbarui posisinya atau tambah lokasi baru.
                  </div>
                )}

                {/* Add Custom Location Trigger / Mini Form */}
                {!isAddFormOpen ? (
                  <button
                    type="button"
                    onClick={handleOpenAddForm}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-600/45 bg-emerald-50/50 px-3 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:border-emerald-700 hover:bg-emerald-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Lokasi Baru</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleSubmitNewLocation}
                    className="space-y-2 rounded-xl border border-emerald-300/80 bg-slate-50/95 p-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-950">
                        Tambah Lokasi Baru
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelAddForm}
                        aria-label="Tutup form tambah lokasi"
                        className="cursor-pointer rounded-md p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="picker-new-name"
                        className="mb-0.5 block text-[10px] font-semibold text-slate-600"
                      >
                        Nama Lokasi
                      </label>
                      <input
                        id="picker-new-name"
                        type="text"
                        value={newName}
                        onChange={(event) => {
                          setNewName(event.target.value)
                          if (formError) setFormError('')
                        }}
                        placeholder="cth. Perpustakaan Pusat UIKA"
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-base text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none md:text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="picker-new-code"
                          className="mb-0.5 block text-[10px] font-semibold text-slate-600"
                        >
                          Kode (maks 6)
                        </label>
                        <input
                          id="picker-new-code"
                          type="text"
                          maxLength={6}
                          value={newCode}
                          onChange={(event) => {
                            setNewCode(sanitizeLocationCode(event.target.value))
                            if (formError) setFormError('')
                          }}
                          placeholder="PERPUS"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-base font-bold tracking-wider uppercase text-slate-800 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none md:text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="picker-new-category"
                          className="mb-0.5 block text-[10px] font-semibold text-slate-600"
                        >
                          Kategori
                        </label>
                        <select
                          id="picker-new-category"
                          value={newCategory}
                          onChange={(event) => setNewCategory(event.target.value)}
                          className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-base font-medium text-slate-800 focus:border-emerald-600 focus:outline-none md:text-xs"
                        >
                          {PICKER_LOCATION_CATEGORIES.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1 text-[10px] text-slate-500 ring-1 ring-slate-200/80">
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: previewCategoryMeta.color }}
                        />
                        <span className="truncate">{previewSlug}</span>
                      </span>
                      <span className="shrink-0 font-mono text-emerald-700">
                        {previewEntryNode}
                      </span>
                    </div>

                    {formError && (
                      <p className="text-[11px] font-semibold text-rose-600">
                        {formError}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="submit"
                        className="flex-1 cursor-pointer rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
                      >
                        Simpan Lokasi
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelAddForm}
                        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Scrollable List of All Locations (Built-in + Custom) */}
              <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto p-1.5">
                {buildings.map((building) => {
                  const coords = pickerData.buildingsCoords[building.id]
                  const isFilled = Array.isArray(coords)
                  const isSelected = activeBuildingId === building.id
                  const isCustom = Boolean(building.isCustom)

                  return (
                    <li key={building.id} className="py-0.5">
                      <div
                        className={`flex items-center gap-2 rounded-xl px-2 py-2 transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 ring-1 ring-emerald-500/40'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBuildingTarget(building.id)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                        >
                          <span
                            className="inline-flex w-12 shrink-0 items-center justify-center rounded-lg py-1 text-[10px] font-bold tracking-wider text-white"
                            style={{ backgroundColor: building.color }}
                          >
                            {building.code}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-semibold text-slate-800">
                                {building.name}
                              </p>
                              {isCustom && (
                                <span className="shrink-0 rounded bg-violet-100 px-1 py-0.5 text-[9px] font-bold text-violet-700">
                                  Baru
                                </span>
                              )}
                            </div>
                            {isFilled ? (
                              <p className="truncate font-mono text-[10px] text-emerald-700">
                                {coords[0].toFixed(6)}, {coords[1].toFixed(6)}
                              </p>
                            ) : (
                              <p className="text-[10px] text-slate-400">
                                Belum diisi — klik lalu tandai di peta
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          {isFilled ? (
                            <button
                              type="button"
                              onClick={() => onPanToCoords?.(coords)}
                              title={`Fokus ke ${building.code}`}
                              aria-label={`Fokus ke ${building.name}`}
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isSelected
                                  ? 'animate-pulse bg-amber-500'
                                  : 'bg-slate-300'
                              }`}
                            />
                          )}

                          {isCustom ? (
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteCustomBuilding?.(building.id)
                              }
                              title={`Hapus lokasi baru ${building.code}`}
                              aria-label={`Hapus lokasi baru ${building.name}`}
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            isFilled && (
                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteBuildingCoord?.(building.id)
                                }
                                title={`Kosongkan koordinat ${building.code}`}
                                aria-label={`Kosongkan koordinat ${building.name}`}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {/* ==================== TAB 2: JALUR GRAPH (NODES & EDGES) ==================== */}
          {activeTab === 'graph' && (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Sub-Action Mode Selector */}
              <div className="shrink-0 space-y-2 border-b border-slate-100 px-3.5 py-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeGraphTool('junction')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-all ${
                      graphTool === 'junction'
                        ? 'border-cyan-600 bg-cyan-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <PlusCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Tambah Simpang</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeGraphTool('edge')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-all ${
                      graphTool === 'edge'
                        ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Hubungkan Jalur</span>
                  </button>
                </div>

                {graphTool === 'junction' ? (
                  <div className="rounded-xl border border-cyan-200 bg-cyan-50/80 px-2.5 py-2 text-[11px] text-cyan-950">
                    Klik area jalur jalan kaki pada citra satelit untuk menambah
                    persimpangan{' '}
                    <span className="font-bold">{getNextJunctionPreview()}</span>
                    . Marker simpang dapat digeser.
                  </div>
                ) : edgeStartId ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-950">
                    <div className="min-w-0">
                      <span className="font-semibold">Titik 1:</span>{' '}
                      <span className="font-bold">
                        {resolvePointLabel(edgeStartId)}
                      </span>
                      <p className="text-[10px] text-amber-800">
                        Klik titik ke-2 di peta untuk membuat jalur.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onCancelEdgeStart}
                      className="shrink-0 cursor-pointer rounded-lg bg-amber-200/80 px-2 py-1 text-[10px] font-bold text-amber-950 hover:bg-amber-300"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-[11px] text-emerald-950">
                    Klik 2 titik di peta (antar persimpangan atau antara
                    persimpangan &amp; gedung) untuk menghubungkan jalur.
                  </div>
                )}
              </div>

              {/* Scrollable Lists of Junctions & Edges */}
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-2.5">
                {/* Junctions List */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                      Persimpangan ({pickerData.junctionNodes.length})
                    </h3>
                  </div>
                  {pickerData.junctionNodes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-3 py-2.5 text-[11px] text-slate-400">
                      Belum ada titik persimpangan. Pilih &ldquo;Tambah
                      Simpang&rdquo; lalu klik jalur jalan di peta.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {pickerData.junctionNodes.map((node) => (
                        <li
                          key={node.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => onPanToCoords?.(node.coords)}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                          >
                            <span className="inline-flex h-5 min-w-7 items-center justify-center rounded-md bg-cyan-600 px-1.5 text-[10px] font-bold text-white">
                              {node.id}
                            </span>
                            <span className="truncate font-mono text-[10px] text-slate-600">
                              {node.coords[0].toFixed(6)},{' '}
                              {node.coords[1].toFixed(6)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteJunction?.(node.id)}
                            aria-label={`Hapus persimpangan ${node.id}`}
                            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Edges List */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                      Jalur Penghubung / Edges ({pickerData.edges.length})
                    </h3>
                  </div>
                  {pickerData.edges.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-3 py-2.5 text-[11px] text-slate-400">
                      Belum ada jalur penghubung. Gunakan &ldquo;Hubungkan
                      Jalur&rdquo; untuk menyambungkan titik di peta.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {pickerData.edges.map(([idA, idB], index) => (
                        <li
                          key={`${idA}--${idB}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-1.5"
                        >
                          <span className="truncate text-[11px] font-semibold text-slate-700">
                            <span className="text-emerald-800">
                              {resolveShortLabel(idA)}
                            </span>{' '}
                            <span className="text-slate-400">↔</span>{' '}
                            <span className="text-emerald-800">
                              {resolveShortLabel(idB)}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteEdge?.(index)}
                            aria-label={`Hapus jalur ${idA} ke ${idB}`}
                            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== FOOTER ACTIONS ==================== */}
          <div className="shrink-0 space-y-2 border-t border-slate-200/80 bg-slate-50/95 px-3.5 py-3">
            {/* Undo + Reset Row */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  canUndo
                    ? 'cursor-pointer border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Undo Terakhir</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  disabled={!hasAnyData}
                  onClick={() => setConfirmReset(true)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    hasAnyData
                      ? 'cursor-pointer border-rose-200 bg-white text-rose-600 hover:bg-rose-50'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="cursor-pointer rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                  >
                    Yakin Reset?
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cursor-pointer rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>

            {/* Copy JSON + Download JSON Row */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyJson}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all ${
                  copied
                    ? 'bg-emerald-600'
                    : 'bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Berhasil disalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin Data JSON</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadJson}
                title="Download file uika-coordinates.json"
                aria-label="Download JSON"
                className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">JSON</span>
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
