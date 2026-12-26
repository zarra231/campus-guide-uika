// ============================================================================
// GRAPH JALUR PEJALAN KAKI ASLI — UNIVERSITAS IBN KHALDUN (UIKA) BOGOR
// ============================================================================
// 49 nodes (11 pintu masuk lokasi + 38 persimpangan J1–J38) dan 50 bidirectional
// edges jalur pejalan kaki kawasan kampus Universitas Ibn Khaldun Bogor.
// ============================================================================

export const DEFAULT_START_NODE_ID = 'n-gate'

export const CAMPUS_GRAPH = {
  nodes: [
    // ==================== 11 BUILDING ENTRY NODES ====================
    {
      id: 'n-gate',
      label: 'Gerbang Utama UIKA Bogor',
      type: 'gate',
      coords: [-6.561255, 106.792051],
      buildingId: 'gerbang-utama',
    },
    {
      id: 'n-rek',
      label: 'Gedung Rektorat UIKA',
      type: 'building',
      coords: [-6.561132, 106.792487],
      buildingId: 'rektorat',
    },
    {
      id: 'n-ft',
      label: 'Fakultas Teknik',
      type: 'building',
      coords: [-6.559709, 106.793597],
      buildingId: 'fakultas-teknik',
    },
    {
      id: 'n-fkip',
      label: 'Fakultas Keguruan & Ilmu Pendidikan',
      type: 'building',
      coords: [-6.560751, 106.792003],
      buildingId: 'fkip',
    },
    {
      id: 'n-feb',
      label: 'Fakultas Ekonomi & Bisnis',
      type: 'building',
      coords: [-6.560135, 106.792566],
      buildingId: 'feb',
    },
    {
      id: 'n-fh',
      label: 'Fakultas Hukum',
      type: 'building',
      coords: [-6.560545, 106.792098],
      buildingId: 'fakultas-hukum',
    },
    {
      id: 'n-fai',
      label: 'Fakultas Agama Islam',
      type: 'building',
      coords: [-6.558404, 106.79315],
      buildingId: 'fai',
    },
    {
      id: 'n-fikes',
      label: 'Fakultas Ilmu Kesehatan',
      type: 'building',
      coords: [-6.558548, 106.792262],
      buildingId: 'fikes',
    },
    {
      id: 'n-msj',
      label: 'Masjid Raya Al-Hijri 2',
      type: 'building',
      coords: [-6.561275, 106.792613],
      buildingId: 'masjid-al-hijri-2',
    },
    {
      id: 'n-ktn',
      label: 'Kantin UIKA',
      type: 'building',
      coords: [-6.561206, 106.792869],
      buildingId: 'kantin',
    },
    {
      id: 'n-perpus',
      label: 'Perpustakaan UIKA',
      type: 'building',
      coords: [-6.560637, 106.792905],
      buildingId: 'perpustakaan-uika',
    },

    // ==================== 38 JUNCTION NODES (J1–J38) ====================
    { id: 'J1', label: 'Persimpangan J1', type: 'junction', coords: [-6.561246, 106.792055] },
    { id: 'J2', label: 'Persimpangan J2', type: 'junction', coords: [-6.56105, 106.792122] },
    { id: 'J3', label: 'Persimpangan J3', type: 'junction', coords: [-6.560837, 106.792191] },
    { id: 'J4', label: 'Persimpangan J4', type: 'junction', coords: [-6.560787, 106.791999] },
    { id: 'J5', label: 'Persimpangan J5', type: 'junction', coords: [-6.560545, 106.792069] },
    { id: 'J6', label: 'Persimpangan J6', type: 'junction', coords: [-6.560556, 106.792291] },
    { id: 'J7', label: 'Persimpangan J7', type: 'junction', coords: [-6.560151, 106.792431] },
    { id: 'J8', label: 'Persimpangan J8', type: 'junction', coords: [-6.560175, 106.792559] },
    { id: 'J9', label: 'Persimpangan J9', type: 'junction', coords: [-6.561002, 106.792385] },
    { id: 'J10', label: 'Persimpangan J10', type: 'junction', coords: [-6.561109, 106.792379] },
    { id: 'J11', label: 'Persimpangan J11', type: 'junction', coords: [-6.56115, 106.792468] },
    { id: 'J12', label: 'Persimpangan J12', type: 'junction', coords: [-6.56126, 106.792562] },
    { id: 'J13', label: 'Persimpangan J13', type: 'junction', coords: [-6.560715, 106.79255] },
    { id: 'J14', label: 'Persimpangan J14', type: 'junction', coords: [-6.560635, 106.792692] },
    { id: 'J15', label: 'Persimpangan J15', type: 'junction', coords: [-6.560575, 106.792831] },
    { id: 'J16', label: 'Persimpangan J16', type: 'junction', coords: [-6.560464, 106.79292] },
    { id: 'J17', label: 'Persimpangan J17', type: 'junction', coords: [-6.560449, 106.793206] },
    { id: 'J18', label: 'Persimpangan J18', type: 'junction', coords: [-6.559978, 106.793364] },
    { id: 'J19', label: 'Persimpangan J19', type: 'junction', coords: [-6.559974, 106.793561] },
    { id: 'J20', label: 'Persimpangan J20', type: 'junction', coords: [-6.55975, 106.793661] },
    { id: 'J21', label: 'Persimpangan J21', type: 'junction', coords: [-6.559737, 106.793607] },
    { id: 'J22', label: 'Persimpangan J22', type: 'junction', coords: [-6.559542, 106.793722] },
    { id: 'J23', label: 'Persimpangan J23', type: 'junction', coords: [-6.55941, 106.793722] },
    { id: 'J24', label: 'Persimpangan J24', type: 'junction', coords: [-6.559276, 106.793308] },
    { id: 'J25', label: 'Persimpangan J25', type: 'junction', coords: [-6.558587, 106.793385] },
    { id: 'J26', label: 'Persimpangan J26', type: 'junction', coords: [-6.558548, 106.793119] },
    { id: 'J27', label: 'Persimpangan J27', type: 'junction', coords: [-6.558451, 106.793132] },
    { id: 'J28', label: 'Persimpangan J28', type: 'junction', coords: [-6.559184, 106.793233] },
    { id: 'J29', label: 'Persimpangan J29', type: 'junction', coords: [-6.559124, 106.792879] },
    { id: 'J30', label: 'Persimpangan J30', type: 'junction', coords: [-6.5587, 106.792875] },
    { id: 'J31', label: 'Persimpangan J31', type: 'junction', coords: [-6.558653, 106.792565] },
    { id: 'J32', label: 'Persimpangan J32', type: 'junction', coords: [-6.558605, 106.792231] },
    { id: 'J33', label: 'Persimpangan J33', type: 'junction', coords: [-6.558556, 106.792238] },
    { id: 'J34', label: 'Persimpangan J34', type: 'junction', coords: [-6.558537, 106.793036] },
    { id: 'J35', label: 'Persimpangan J35', type: 'junction', coords: [-6.558673, 106.79302] },
    { id: 'J36', label: 'Persimpangan J36', type: 'junction', coords: [-6.561361, 106.792757] },
    { id: 'J37', label: 'Persimpangan J37', type: 'junction', coords: [-6.561233, 106.792845] },
    { id: 'J38', label: 'Persimpangan J38', type: 'junction', coords: [-6.56062, 106.792909] },
  ],

  // 50 Bidirectional Edges
  edges: [
    ['n-gate', 'J1'],
    ['n-rek', 'J11'],
    ['n-ft', 'J21'],
    ['n-fkip', 'J4'],
    ['n-feb', 'J8'],
    ['n-fh', 'J5'],
    ['n-fai', 'J27'],
    ['n-fikes', 'J33'],
    ['n-msj', 'J12'],
    ['n-ktn', 'J37'],
    ['n-perpus', 'J38'],
    ['J1', 'J2'],
    ['J2', 'J3'],
    ['J3', 'J4'],
    ['J4', 'J5'],
    ['J5', 'J6'],
    ['J6', 'J7'],
    ['J7', 'J8'],
    ['J6', 'J3'],
    ['J3', 'J9'],
    ['J9', 'J10'],
    ['J10', 'J11'],
    ['J11', 'J12'],
    ['J9', 'J13'],
    ['J13', 'J14'],
    ['J14', 'J15'],
    ['J15', 'J16'],
    ['J16', 'J17'],
    ['J17', 'J18'],
    ['J18', 'J19'],
    ['J19', 'J20'],
    ['J20', 'J21'],
    ['J20', 'J22'],
    ['J22', 'J23'],
    ['J23', 'J24'],
    ['J24', 'J25'],
    ['J25', 'J26'],
    ['J26', 'J27'],
    ['J27', 'J34'],
    ['J34', 'J35'],
    ['J35', 'J30'],
    ['J30', 'J31'],
    ['J31', 'J32'],
    ['J32', 'J33'],
    ['J30', 'J29'],
    ['J29', 'J28'],
    ['J28', 'J24'],
    ['J12', 'J36'],
    ['J36', 'J37'],
    ['J15', 'J38'],
  ],
}

export const BUILDING_NODE_MAP = CAMPUS_GRAPH.nodes.reduce((acc, node) => {
  if (node.buildingId) {
    acc[node.buildingId] = node.id
  }
  return acc
}, {})

export function getGraphNodeById(nodeId, graph = CAMPUS_GRAPH) {
  return graph.nodes.find((node) => node.id === nodeId) || null
}

export function getEntryNodeIdForBuilding(buildingId) {
  return BUILDING_NODE_MAP[buildingId] || null
}
