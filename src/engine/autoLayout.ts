import { normalizeWorkflowEdges } from '../types'
import type { WorkflowNode, WorkflowEdge } from '../types'

const DEFAULT_NODE_WIDTH = 200
const DEFAULT_NODE_HEIGHT = 60
const GAP_X = 60   // 노드 간 가로 여백
const GAP_Y = 80   // 노드 간 세로 여백
const START_X = 80
const START_Y = 50

export type LayoutMode = 'bfs' | 'longest-path'

/**
 * BFS: 첫 방문 기준 계층 — 짧은 경로로 계층 결정
 */
function layersByBfs(nodes: WorkflowNode[], edges: WorkflowEdge[]): Map<string, number> {
  const executionEdges = normalizeWorkflowEdges(edges, nodes).filter((edge) => edge.kind === 'execution')
  const adjacency = new Map<string, string[]>()
  const indegree = new Map<string, number>()

  for (const node of nodes) {
    adjacency.set(node.id, [])
    indegree.set(node.id, 0)
  }

  for (const edge of executionEdges) {
    adjacency.get(edge.source)?.push(edge.target)
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1)
  }

  const layers = new Map<string, number>()
  const queue: { id: string; layer: number }[] = []
  const orchestratorId = nodes.find((n) => n.type === 'orchestrator')?.id

  if (orchestratorId) {
    queue.push({ id: orchestratorId, layer: 0 })
    layers.set(orchestratorId, 0)
  }

  for (const node of nodes) {
    if (node.id === orchestratorId) continue
    if ((indegree.get(node.id) ?? 0) === 0) {
      queue.push({ id: node.id, layer: 1 })
      layers.set(node.id, 1)
    }
  }

  while (queue.length > 0) {
    const { id, layer } = queue.shift()!
    for (const childId of adjacency.get(id) ?? []) {
      if (!layers.has(childId)) {
        layers.set(childId, layer + 1)
        queue.push({ id: childId, layer: layer + 1 })
      }
    }
  }

  return layers
}

/**
 * Longest Path (토폴로지 정렬): 모든 선행 노드 중 가장 깊은 계층 + 1
 * A → B, Orchestrator → B 인 경우 B는 A 아래 계층에 배치됨
 */
function layersByLongestPath(nodes: WorkflowNode[], edges: WorkflowEdge[]): Map<string, number> {
  const executionEdges = normalizeWorkflowEdges(edges, nodes).filter((edge) => edge.kind === 'execution')
  const adjacency = new Map<string, string[]>()
  const indegree = new Map<string, number>()

  for (const node of nodes) {
    adjacency.set(node.id, [])
    indegree.set(node.id, 0)
  }

  for (const edge of executionEdges) {
    adjacency.get(edge.source)?.push(edge.target)
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1)
  }

  // Kahn's algorithm for topological sort
  const queue: string[] = []
  const orchestratorId = nodes.find((node) => node.type === 'orchestrator')?.id
  for (const [id, deg] of indegree) {
    if (deg === 0) queue.push(id)
  }

  const layers = new Map<string, number>()
  for (const id of queue) {
    layers.set(id, id === orchestratorId ? 0 : 1)
  }

  while (queue.length > 0) {
    const id = queue.shift()!
    const currentLayer = layers.get(id) ?? 0

    for (const childId of adjacency.get(id) ?? []) {
      const newLayer = currentLayer + 1
      layers.set(childId, Math.max(layers.get(childId) ?? 0, newLayer))
      indegree.set(childId, (indegree.get(childId) ?? 1) - 1)
      if (indegree.get(childId) === 0) queue.push(childId)
    }
  }

  return layers
}

/**
 * 계층 맵을 기반으로 노드 위치를 계산하여 반환.
 * nodeSizes가 제공되면 실제 측정 크기를 사용하고, 없으면 기본값 사용.
 */
function positionNodes(
  nodes: WorkflowNode[],
  layers: Map<string, number>,
  nodeSizes?: Map<string, { width: number; height: number }>,
): WorkflowNode[] {
  const getSize = (id: string) => ({
    width: nodeSizes?.get(id)?.width ?? DEFAULT_NODE_WIDTH,
    height: nodeSizes?.get(id)?.height ?? DEFAULT_NODE_HEIGHT,
  })

  // 연결되지 않은 노드는 맨 아래 배치
  const maxLayer = Math.max(0, ...layers.values())
  for (const node of nodes) {
    if (!layers.has(node.id)) layers.set(node.id, maxLayer + 1)
  }

  const layerGroups = new Map<number, WorkflowNode[]>()
  for (const node of nodes) {
    const layer = layers.get(node.id) ?? 0
    if (!layerGroups.has(layer)) layerGroups.set(layer, [])
    layerGroups.get(layer)!.push(node)
  }

  // 각 레이어의 총 너비 계산 (노드 너비 합 + 간격)
  const layerTotalWidths = new Map<number, number>()
  for (const [layer, group] of layerGroups) {
    const total = group.reduce((sum, n) => sum + getSize(n.id).width, 0) + (group.length - 1) * GAP_X
    layerTotalWidths.set(layer, total)
  }
  const maxTotalWidth = Math.max(...layerTotalWidths.values())

  // 레이어별 Y 시작 위치 계산 (이전 레이어 최대 높이 + 세로 여백)
  const layerYStart = new Map<number, number>()
  let currentY = START_Y
  const sortedLayers = [...layerGroups.keys()].sort((a, b) => a - b)
  for (const layer of sortedLayers) {
    layerYStart.set(layer, currentY)
    const group = layerGroups.get(layer)!
    const maxH = Math.max(...group.map((n) => getSize(n.id).height))
    currentY += maxH + GAP_Y
  }

  return nodes.map((node) => {
    const layer = layers.get(node.id) ?? 0
    const group = layerGroups.get(layer)!
    const indexInLayer = group.indexOf(node)
    const layerWidth = layerTotalWidths.get(layer) ?? getSize(node.id).width
    const offsetX = START_X + (maxTotalWidth - layerWidth) / 2
    const xBeforeMe = group.slice(0, indexInLayer).reduce((sum, n) => sum + getSize(n.id).width + GAP_X, 0)

    return {
      ...node,
      position: {
        x: offsetX + xBeforeMe,
        y: layerYStart.get(layer) ?? START_Y,
      },
    }
  })
}

export function autoLayout(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  mode: LayoutMode = 'bfs',
  nodeSizes?: Map<string, { width: number; height: number }>,
): WorkflowNode[] {
  if (nodes.length === 0) return nodes
  const layers = mode === 'longest-path' ? layersByLongestPath(nodes, edges) : layersByBfs(nodes, edges)
  return positionNodes(nodes, layers, nodeSizes)
}
