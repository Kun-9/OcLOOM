export interface TopologicalSortResult {
  sorted: string[]
  hasCycle: boolean
  cyclePath: string[]
}

function buildAdjacency(nodeIds: string[], edges: { source: string; target: string }[]): Map<string, string[]> {
  const adjacency = new Map<string, string[]>()
  for (const id of nodeIds) adjacency.set(id, [])
  for (const edge of edges) adjacency.get(edge.source)?.push(edge.target)
  return adjacency
}

function findCyclePath(nodeIds: string[], adjacency: Map<string, string[]>): string[] {
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const stack: string[] = []

  function visit(nodeId: string): string[] {
    visiting.add(nodeId)
    stack.push(nodeId)

    for (const nextId of adjacency.get(nodeId) ?? []) {
      if (visiting.has(nextId)) {
        const cycleStart = stack.indexOf(nextId)
        return [...stack.slice(cycleStart), nextId]
      }
      if (visited.has(nextId)) continue

      const nestedCycle = visit(nextId)
      if (nestedCycle.length > 0) return nestedCycle
    }

    stack.pop()
    visiting.delete(nodeId)
    visited.add(nodeId)
    return []
  }

  for (const nodeId of nodeIds) {
    if (visited.has(nodeId)) continue
    const cyclePath = visit(nodeId)
    if (cyclePath.length > 0) return cyclePath
  }

  return []
}

export function topologicalSort(
  nodeIds: string[],
  edges: { source: string; target: string }[]
): TopologicalSortResult {
  if (nodeIds.length === 0) return { sorted: [], hasCycle: false, cyclePath: [] }

  const inDegree = new Map<string, number>()
  const adjacency = buildAdjacency(nodeIds, edges)

  for (const id of nodeIds) {
    inDegree.set(id, 0)
  }

  for (const edge of edges) {
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1)
  }

  const queue: string[] = []
  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id)
  }

  const sorted: string[] = []
  while (queue.length > 0) {
    const node = queue.shift()!
    sorted.push(node)
    for (const neighbor of adjacency.get(node) ?? []) {
      const newDegree = (inDegree.get(neighbor) ?? 1) - 1
      inDegree.set(neighbor, newDegree)
      if (newDegree === 0) queue.push(neighbor)
    }
  }

  if (sorted.length !== nodeIds.length) {
    return { sorted: [], hasCycle: true, cyclePath: findCyclePath(nodeIds, adjacency) }
  }

  return { sorted, hasCycle: false, cyclePath: [] }
}
