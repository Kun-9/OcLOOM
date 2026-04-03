import { normalizeWorkflowEdges } from '../types'
import type { WorkflowNode, WorkflowEdge } from '../types'

const DEFAULT_NODE_WIDTH = 200
const DEFAULT_NODE_HEIGHT = 60
const GAP_X = 160  // 노드 간 가로 여백 (엣지 라우팅 공간 포함)
const GAP_Y = 90   // 노드 간 세로 여백
const START_X = 80
const START_Y = 60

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

/** 정렬된 노드들을 anchorX 중심으로 균등 GAP_X 간격으로 배치 */
function packLayer(
  sorted: WorkflowNode[],
  anchorX: number,
  nodeCenterX: Map<string, number>,
  getSize: (id: string) => { width: number; height: number },
) {
  const totalWidth = sorted.reduce((s, n) => s + getSize(n.id).width, 0) + (sorted.length - 1) * GAP_X
  let x = anchorX - totalWidth / 2
  for (const n of sorted) {
    nodeCenterX.set(n.id, x + getSize(n.id).width / 2)
    x += getSize(n.id).width + GAP_X
  }
}

/**
 * 계층 맵과 엣지를 기반으로 노드 위치를 계산하여 반환.
 * top-down(부모 기준) + bottom-up(자식 기준) 3회 반복으로 수렴.
 * nodeSizes가 제공되면 실제 측정 크기를 사용하고, 없으면 기본값 사용.
 */
function positionNodes(
  nodes: WorkflowNode[],
  layers: Map<string, number>,
  edges: WorkflowEdge[],
  nodeSizes?: Map<string, { width: number; height: number }>,
): WorkflowNode[] {
  const getSize = (id: string) => ({
    width: nodeSizes?.get(id)?.width ?? DEFAULT_NODE_WIDTH,
    height: nodeSizes?.get(id)?.height ?? DEFAULT_NODE_HEIGHT,
  })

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
  const sortedLayers = [...layerGroups.keys()].sort((a, b) => a - b)

  // 레이어별 Y 시작 위치
  const layerYStart = new Map<number, number>()
  let currentY = START_Y
  for (const layer of sortedLayers) {
    layerYStart.set(layer, currentY)
    const maxH = Math.max(...layerGroups.get(layer)!.map((n) => getSize(n.id).height))
    currentY += maxH + GAP_Y
  }

  // 부모/자식 맵 (execution 엣지 기준)
  const executionEdges = normalizeWorkflowEdges(edges, nodes).filter((e) => e.kind === 'execution')
  const parentMap = new Map<string, string[]>()
  const childMap = new Map<string, string[]>()
  for (const node of nodes) { parentMap.set(node.id, []); childMap.set(node.id, []) }
  for (const edge of executionEdges) {
    parentMap.get(edge.target)?.push(edge.source)
    childMap.get(edge.source)?.push(edge.target)
  }

  const meanOf = (ids: string[], cx: Map<string, number>): number | null => {
    const xs = ids.map((id) => cx.get(id)).filter((x): x is number => x !== undefined)
    return xs.length > 0 ? xs.reduce((s, x) => s + x, 0) / xs.length : null
  }

  const nodeCenterX = new Map<string, number>()

  // top-down 한 레이어 업데이트: 부모 barycenter 기준 정렬 + 배치
  const applyTopDown = (layer: number) => {
    const group = layerGroups.get(layer)!
    const sorted = [...group].sort((a, b) => {
      const ba = meanOf(parentMap.get(a.id) ?? [], nodeCenterX) ?? (nodeCenterX.get(a.id) ?? 0)
      const bb = meanOf(parentMap.get(b.id) ?? [], nodeCenterX) ?? (nodeCenterX.get(b.id) ?? 0)
      return ba - bb
    })
    layerGroups.set(layer, sorted)
    const validBcs = sorted.map((n) => meanOf(parentMap.get(n.id) ?? [], nodeCenterX)).filter((b): b is number => b !== null)
    const anchor = validBcs.length > 0 ? validBcs.reduce((s, x) => s + x, 0) / validBcs.length
      : (nodeCenterX.size > 0 ? meanOf([...nodeCenterX.keys()], nodeCenterX) ?? 0 : 0)
    packLayer(sorted, anchor, nodeCenterX, getSize)
  }

  // bottom-up 한 레이어 업데이트: 자식 평균 기준 정렬 + 배치
  const applyBottomUp = (layer: number) => {
    const group = layerGroups.get(layer)!
    const ideals = group.map((n) => meanOf(childMap.get(n.id) ?? [], nodeCenterX))
    if (ideals.every((b) => b === null)) return  // 자식 없으면 skip
    const sorted = [...group].sort((a, b) => {
      const ia = meanOf(childMap.get(a.id) ?? [], nodeCenterX) ?? (nodeCenterX.get(a.id) ?? 0)
      const ib = meanOf(childMap.get(b.id) ?? [], nodeCenterX) ?? (nodeCenterX.get(b.id) ?? 0)
      return ia - ib
    })
    layerGroups.set(layer, sorted)
    const validIdeals = ideals.filter((b): b is number => b !== null)
    const anchor = validIdeals.reduce((s, x) => s + x, 0) / validIdeals.length
    packLayer(sorted, anchor, nodeCenterX, getSize)
  }

  // 초기 top-down
  for (const layer of sortedLayers) applyTopDown(layer)

  // 3회 반복 수렴
  for (let i = 0; i < 3; i++) {
    for (const layer of [...sortedLayers].reverse()) applyBottomUp(layer)
    for (const layer of sortedLayers) applyTopDown(layer)
  }

  // 전체 shift: 가장 왼쪽 노드의 좌측 끝 = START_X
  const minLeft = Math.min(...nodes.map((n) => (nodeCenterX.get(n.id) ?? 0) - getSize(n.id).width / 2))
  const shift = START_X - minLeft
  for (const [id, cx] of nodeCenterX) nodeCenterX.set(id, cx + shift)

  return nodes.map((node) => ({
    ...node,
    position: {
      x: (nodeCenterX.get(node.id) ?? START_X) - getSize(node.id).width / 2,
      y: layerYStart.get(layers.get(node.id) ?? 0) ?? START_Y,
    },
  }))
}

export function autoLayout(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  mode: LayoutMode = 'bfs',
  nodeSizes?: Map<string, { width: number; height: number }>,
): WorkflowNode[] {
  if (nodes.length === 0) return nodes
  const layers = mode === 'longest-path' ? layersByLongestPath(nodes, edges) : layersByBfs(nodes, edges)
  return positionNodes(nodes, layers, edges, nodeSizes)
}
