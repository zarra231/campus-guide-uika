import { CAMPUS_CONFIG } from './campusConfig'

export const PICKER_STORAGE_KEY = 'campusguide_uika_picker_v1'

export const PICKER_LOCATION_CATEGORIES = [
  {
    value: 'Fakultas',
    label: 'Fakultas',
    filterGroup: 'fakultas',
    iconType: 'faculty',
    color: '#1d4ed8',
  },
  {
    value: 'Administrasi',
    label: 'Administrasi',
    filterGroup: 'administrasi',
    iconType: 'admin',
    color: '#065f46',
  },
  {
    value: 'Ibadah',
    label: 'Ibadah',
    filterGroup: 'ibadah',
    iconType: 'mosque',
    color: '#0f766e',
  },
  {
    value: 'Fasilitas',
    label: 'Fasilitas',
    filterGroup: 'fasilitas',
    iconType: 'facility',
    color: '#7c3aed',
  },
  {
    value: 'Titik Awal',
    label: 'Titik Awal',
    filterGroup: 'administrasi',
    iconType: 'gate',
    color: '#d97706',
  },
]

export function getPickerCategoryMeta(categoryValue) {
  return (
    PICKER_LOCATION_CATEGORIES.find((item) => item.value === categoryValue) ||
    PICKER_LOCATION_CATEGORIES[3]
  )
}

export function slugifyLocationName(name) {
  const cleaned = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'lokasi-baru'
}

export function sanitizeLocationCode(code) {
  return String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

export function buildCustomBuildingEntry({
  name,
  code,
  category,
  existingBuildings = [],
}) {
  const trimmedName = String(name || '').trim()
  const cleanCode = sanitizeLocationCode(code)
  const categoryMeta = getPickerCategoryMeta(category)

  const existingIds = new Set(existingBuildings.map((b) => b.id))
  const existingEntryNodeIds = new Set(
    existingBuildings.map((b) => b.entryNodeId).filter(Boolean)
  )

  const baseSlug = slugifyLocationName(trimmedName)
  let uniqueId = baseSlug
  let suffix = 2
  while (existingIds.has(uniqueId)) {
    uniqueId = `${baseSlug}-${suffix}`
    suffix += 1
  }

  const baseEntryNodeId = `n-${(cleanCode || uniqueId).toLowerCase()}`
  let uniqueEntryNodeId = baseEntryNodeId
  if (existingEntryNodeIds.has(uniqueEntryNodeId)) {
    uniqueEntryNodeId = `n-${uniqueId}`
    let nodeSuffix = 2
    while (existingEntryNodeIds.has(uniqueEntryNodeId)) {
      uniqueEntryNodeId = `n-${uniqueId}-${nodeSuffix}`
      nodeSuffix += 1
    }
  }

  return {
    id: uniqueId,
    code: cleanCode,
    entryNodeId: uniqueEntryNodeId,
    name: trimmedName,
    category: categoryMeta.value,
    filterGroup: categoryMeta.filterGroup,
    iconType: categoryMeta.iconType,
    color: categoryMeta.color,
    isCustom: true,
  }
}

export function createEmptyPickerData() {
  return {
    buildingsCoords: {},
    customBuildings: [],
    junctionNodes: [],
    edges: [],
  }
}

export function loadPickerDataFromStorage() {
  try {
    const raw = window.localStorage.getItem(PICKER_STORAGE_KEY)
    if (!raw) return createEmptyPickerData()
    const parsed = JSON.parse(raw)
    return {
      buildingsCoords:
        parsed?.buildingsCoords && typeof parsed.buildingsCoords === 'object'
          ? parsed.buildingsCoords
          : {},
      customBuildings: Array.isArray(parsed?.customBuildings)
        ? parsed.customBuildings.map((item) => ({
            ...item,
            isCustom: true,
          }))
        : [],
      junctionNodes: Array.isArray(parsed?.junctionNodes)
        ? parsed.junctionNodes
        : [],
      edges: Array.isArray(parsed?.edges) ? parsed.edges : [],
    }
  } catch {
    return createEmptyPickerData()
  }
}

export function formatPickerExportJson(pickerData, buildings) {
  const buildingsExport = {}

  buildings.forEach((building) => {
    const coords = pickerData.buildingsCoords[building.id]
    if (Array.isArray(coords) && coords.length === 2) {
      buildingsExport[building.id] = {
        code: building.code,
        entryNodeId: building.entryNodeId,
        name: building.name,
        category: building.category,
        color: building.color,
        ...(building.isCustom ? { isCustom: true } : {}),
        coords,
      }
    }
  })

  const customBuildingsExport = (pickerData.customBuildings || []).map(
    (building) => {
      const coords = pickerData.buildingsCoords[building.id]
      return {
        id: building.id,
        code: building.code,
        name: building.name,
        category: building.category,
        filterGroup: building.filterGroup,
        color: building.color,
        entryNodeId: building.entryNodeId,
        coords: Array.isArray(coords) && coords.length === 2 ? coords : null,
      }
    }
  )

  return JSON.stringify(
    {
      meta: {
        campus: CAMPUS_CONFIG.campusName,
        center: CAMPUS_CONFIG.realCampus.center,
        exportedAt: new Date().toISOString(),
        totalLocations: buildings.length,
        customLocationsCount: customBuildingsExport.length,
      },
      buildingsCoords: buildingsExport,
      customBuildings: customBuildingsExport,
      junctionNodes: pickerData.junctionNodes.map((node) => ({
        id: node.id,
        coords: node.coords,
      })),
      edges: pickerData.edges,
    },
    null,
    2
  )
}
