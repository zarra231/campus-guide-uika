import { CAMPUS_CONFIG } from './campusConfig'

export const PICKER_STORAGE_KEY = 'campusguide_uika_picker_v1'

export function createEmptyPickerData() {
  return {
    buildingsCoords: {},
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
        coords,
      }
    }
  })

  return JSON.stringify(
    {
      meta: {
        campus: CAMPUS_CONFIG.campusName,
        center: CAMPUS_CONFIG.realCampus.center,
        exportedAt: new Date().toISOString(),
      },
      buildingsCoords: buildingsExport,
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
