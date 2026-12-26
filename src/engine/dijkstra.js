// ============================================================================
// MESIN ROUTING PEJALAN KAKI — ALGORITMA DIJKSTRA MURNI
// ============================================================================
// Menghitung rute terpendek berbasis graph jalur pejalan kaki kampus dengan
// bobot jarak Haversine (meter) dari `src/engine/geoMath.js`.
// ============================================================================

import { CAMPUS_GRAPH } from '../data/campusGraph.js'
import { calculateDistanceMeters, estimateWalkingTime } from './geoMath.js'

/**
 * Membangun adjacency list berbobot (dua arah) dari graph kampus.
 * Bobot setiap edge adalah jarak Haversine dalam satuan meter.
 *
 * @param {typeof CAMPUS_GRAPH} [graph=CAMPUS_GRAPH]
 * @returns {Map<string, Array<{ to: string, weight: number }>>}
 */
export function buildAdjacencyList(graph = CAMPUS_GRAPH) {
  const nodeMap = new Map(graph.nodes.map((node) => [node.id, node]))
  const adjacency = new Map()

  graph.nodes.forEach((node) => {
    adjacency.set(node.id, [])
  })

  graph.edges.forEach(([nodeIdA, nodeIdB]) => {
    const nodeA = nodeMap.get(nodeIdA)
    const nodeB = nodeMap.get(nodeIdB)
    if (!nodeA || !nodeB) return

    const weight = calculateDistanceMeters(nodeA.coords, nodeB.coords)
    adjacency.get(nodeIdA).push({ to: nodeIdB, weight })
    adjacency.get(nodeIdB).push({ to: nodeIdA, weight })
  })

  return adjacency
}

/**
 * Mencari node graph terdekat dari sembarang titik koordinat [lat, lng].
 * Siap digunakan untuk menempelkan titik posisi GPS pengguna ke jalur kampus
 * pada Tahap 3.
 *
 * @param {[number, number]} coords
 * @param {typeof CAMPUS_GRAPH} [graph=CAMPUS_GRAPH]
 * @returns {{ node: object, distanceMeters: number } | null}
 */
export function findNearestNode(coords, graph = CAMPUS_GRAPH) {
  if (
    !Array.isArray(coords) ||
    coords.length < 2 ||
    !Number.isFinite(coords[0]) ||
    !Number.isFinite(coords[1]) ||
    !graph?.nodes?.length
  ) {
    return null
  }

  let nearestNode = null
  let minDistance = Infinity

  for (const node of graph.nodes) {
    const distance = calculateDistanceMeters(coords, node.coords)
    if (distance < minDistance) {
      minDistance = distance
      nearestNode = node
    }
  }

  if (!nearestNode) return null

  return {
    node: nearestNode,
    distanceMeters: Math.round(minDistance),
  }
}

/**
 * Mencari jalur pejalan kaki terpendek menggunakan algoritma Dijkstra murni.
 *
 * @param {string} startNodeId
 * @param {string} endNodeId
 * @param {typeof CAMPUS_GRAPH} [graph=CAMPUS_GRAPH]
 * @returns {{
 *   found: boolean,
 *   nodeIds: string[],
 *   nodes: Array<object>,
 *   coordinates: Array<[number, number]>,
 *   totalDistanceMeters: number,
 *   estimatedMinutes: number,
 *   estimatedText: string
 * }}
 */
export function findShortestPath(
  startNodeId,
  endNodeId,
  graph = CAMPUS_GRAPH
) {
  const emptyResult = {
    found: false,
    nodeIds: [],
    nodes: [],
    coordinates: [],
    totalDistanceMeters: 0,
    estimatedMinutes: 0,
    estimatedText: '-',
  }

  if (!startNodeId || !endNodeId || !graph?.nodes?.length) {
    return emptyResult
  }

  const nodeMap = new Map(graph.nodes.map((node) => [node.id, node]))
  if (!nodeMap.has(startNodeId) || !nodeMap.has(endNodeId)) {
    return emptyResult
  }

  // Kasus khusus: titik awal dan tujuan berada pada node yang sama
  if (startNodeId === endNodeId) {
    const sameNode = nodeMap.get(startNodeId)
    const time = estimateWalkingTime(0)
    return {
      found: true,
      nodeIds: [startNodeId],
      nodes: [sameNode],
      coordinates: [sameNode.coords],
      totalDistanceMeters: 0,
      estimatedMinutes: time.minutes,
      estimatedText: time.text,
    }
  }

  const adjacency = buildAdjacencyList(graph)
  const distances = new Map()
  const previous = new Map()
  const unvisited = new Set()

  graph.nodes.forEach((node) => {
    distances.set(node.id, Infinity)
    previous.set(node.id, null)
    unvisited.add(node.id)
  })

  distances.set(startNodeId, 0)

  while (unvisited.size > 0) {
    // Pilih node yang belum dikunjungi dengan jarak kumulatif terkecil
    let currentId = null
    let smallestDistance = Infinity

    for (const candidateId of unvisited) {
      const candidateDistance = distances.get(candidateId)
      if (candidateDistance < smallestDistance) {
        smallestDistance = candidateDistance
        currentId = candidateId
      }
    }

    if (currentId === null || smallestDistance === Infinity) {
      break
    }

    if (currentId === endNodeId) {
      break
    }

    unvisited.delete(currentId)

    const neighbors = adjacency.get(currentId) || []
    for (const { to, weight } of neighbors) {
      if (!unvisited.has(to)) continue

      const candidateDistance = smallestDistance + weight
      if (candidateDistance < distances.get(to)) {
        distances.set(to, candidateDistance)
        previous.set(to, currentId)
      }
    }
  }

  const finalDistance = distances.get(endNodeId)
  if (!Number.isFinite(finalDistance)) {
    return emptyResult
  }

  // Rekonstruksi urutan node dari tujuan mundur ke titik awal
  const nodeIds = []
  let cursor = endNodeId
  while (cursor !== null) {
    nodeIds.unshift(cursor)
    cursor = previous.get(cursor)
  }

  if (nodeIds[0] !== startNodeId) {
    return emptyResult
  }

  const nodes = nodeIds.map((id) => nodeMap.get(id))
  const coordinates = nodes.map((node) => node.coords)
  const totalDistanceMeters = Math.round(finalDistance)
  const { minutes, text } = estimateWalkingTime(totalDistanceMeters)

  return {
    found: true,
    nodeIds,
    nodes,
    coordinates,
    totalDistanceMeters,
    estimatedMinutes: minutes,
    estimatedText: text,
  }
}
