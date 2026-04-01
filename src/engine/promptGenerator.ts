import type { WorkflowNode, WorkflowEdge, OrchestratorProperties, RoleProperties, ContextProperties, StepProperties, DecisionProperties, OutputProperties } from '../types'
import { topologicalSort } from './topologicalSort'

export interface GeneratedPrompt {
  id: string
  label: string
  type: 'orchestrator' | 'role'
  content: string
}

export function generatePrompts(nodes: WorkflowNode[], edges: WorkflowEdge[]): GeneratedPrompt[] {
  if (nodes.length === 0) return []

  const activeNodes = nodes.filter((n) => n.type !== 'note')
  if (activeNodes.length === 0) return []

  const nodeIds = activeNodes.map((n) => n.id)
  const activeEdges = edges.filter((e) => nodeIds.includes(e.source) && nodeIds.includes(e.target))

  const { sorted, hasCycle } = topologicalSort(nodeIds, activeEdges)
  if (hasCycle) {
    return [{ id: 'error', label: 'Error', type: 'orchestrator', content: '⚠️ Error: Workflow contains a cycle. Please remove circular connections.' }]
  }

  const nodeMap = new Map(activeNodes.map((n) => [n.id, n]))
  const adjacency = buildAdjacency(activeEdges)

  const results: GeneratedPrompt[] = []

  // Find orchestrator
  const orchestratorNode = activeNodes.find((n) => n.type === 'orchestrator')

  // Find all role nodes
  const roleNodes = sorted.map((id) => nodeMap.get(id)!).filter((n) => n.type === 'role')

  // Build scopes: for each Role, find reachable Context/Step/Decision/Output nodes
  // without passing through another Role
  const roleIds = new Set(roleNodes.map((r) => r.id))

  // Generate orchestrator prompt
  if (orchestratorNode) {
    const orchProps = orchestratorNode.properties as OrchestratorProperties
    const lines: string[] = ['## Mission', '']
    if (orchProps.mission) lines.push(orchProps.mission)
    if (orchProps.goal) lines.push(`**Goal:** ${orchProps.goal}`)

    if (roleNodes.length > 0) {
      lines.push('')
      lines.push('## Team')
      lines.push('')
      roleNodes.forEach((role, i) => {
        const rp = role.properties as RoleProperties
        lines.push(`${i + 1}. **${role.title}** — ${rp.persona || rp.expertise || 'Team member'}`)
      })
      lines.push('')
      lines.push('## Workflow')
      lines.push('')
      lines.push('Execute each team member\'s tasks in the order defined above.')
      lines.push('Pass the output of each phase as context to the next.')
    }

    results.push({
      id: orchestratorNode.id,
      label: orchestratorNode.title || 'Orchestrator',
      type: 'orchestrator',
      content: lines.join('\n').trimEnd(),
    })
  }

  // Generate per-role prompts
  for (const role of roleNodes) {
    const scopedNodes = getReachableNodes(role.id, adjacency, nodeMap, roleIds)
    const roleProps = role.properties as RoleProperties

    const lines: string[] = []

    // Role section
    lines.push('## Role')
    lines.push('')
    if (roleProps.persona) lines.push(`**Persona:** ${roleProps.persona}`)
    if (roleProps.expertise) lines.push(`**Expertise:** ${roleProps.expertise}`)
    if (roleProps.constraints) lines.push(`**Constraints:** ${roleProps.constraints}`)

    // Context section
    const contexts = scopedNodes.filter((n) => n.type === 'context')
    if (contexts.length > 0) {
      lines.push('')
      lines.push('## Context')
      lines.push('')
      for (const ctx of contexts) {
        const cp = ctx.properties as ContextProperties
        if (ctx.title && ctx.title !== 'Context') lines.push(`### ${ctx.title}`)
        if (cp.data) lines.push(cp.data)
        if (cp.source) lines.push(`*Source: ${cp.source}*`)
        if (cp.description) lines.push(cp.description)
        lines.push('')
      }
    }

    // Instructions section
    const steps = scopedNodes.filter((n) => n.type === 'step')
    if (steps.length > 0) {
      lines.push('')
      lines.push('## Instructions')
      lines.push('')
      steps.forEach((step, i) => {
        const sp = step.properties as StepProperties
        const perspective = sp.perspective ? ` [${sp.perspective}]` : ''
        lines.push(`${i + 1}. **${step.title}**${perspective}`)
        if (sp.action) lines.push(`   ${sp.action}`)
        if (sp.details) lines.push(`   ${sp.details}`)
        lines.push('')
      })
    }

    // Decision section
    const decisions = scopedNodes.filter((n) => n.type === 'decision')
    if (decisions.length > 0) {
      lines.push('')
      lines.push('## Conditional Logic')
      lines.push('')
      for (const dec of decisions) {
        const dp = dec.properties as DecisionProperties
        lines.push(`### ${dec.title}`)
        lines.push(`- **If** ${dp.condition}: ${dp.trueBranch}`)
        lines.push(`- **Else:** ${dp.falseBranch}`)
        lines.push('')
      }
    }

    // Output section
    const outputs = scopedNodes.filter((n) => n.type === 'output')
    if (outputs.length > 0) {
      lines.push('')
      lines.push('## Output Requirements')
      lines.push('')
      for (const out of outputs) {
        const op = out.properties as OutputProperties
        if (op.format) lines.push(`- **Format:** ${op.format}`)
        if (op.tone) lines.push(`- **Tone:** ${op.tone}`)
        if (op.length) lines.push(`- **Length:** ${op.length}`)
        lines.push('')
      }
    }

    results.push({
      id: role.id,
      label: role.title || 'Role',
      type: 'role',
      content: lines.join('\n').trimEnd(),
    })
  }

  // If no roles exist, generate a single prompt from all nodes (fallback)
  if (roleNodes.length === 0) {
    const sortedNodes = sorted.map((id) => nodeMap.get(id)!).filter(Boolean)
    const fallbackLines: string[] = []

    const contexts = sortedNodes.filter((n) => n.type === 'context')
    if (contexts.length > 0) {
      fallbackLines.push('## Context')
      fallbackLines.push('')
      for (const ctx of contexts) {
        const cp = ctx.properties as ContextProperties
        if (ctx.title && ctx.title !== 'Context') fallbackLines.push(`### ${ctx.title}`)
        if (cp.data) fallbackLines.push(cp.data)
        if (cp.source) fallbackLines.push(`*Source: ${cp.source}*`)
        if (cp.description) fallbackLines.push(cp.description)
        fallbackLines.push('')
      }
    }

    const steps = sortedNodes.filter((n) => n.type === 'step')
    if (steps.length > 0) {
      fallbackLines.push('## Instructions')
      fallbackLines.push('')
      steps.forEach((step, i) => {
        const sp = step.properties as StepProperties
        const perspective = sp.perspective ? ` [${sp.perspective}]` : ''
        fallbackLines.push(`${i + 1}. **${step.title}**${perspective}`)
        if (sp.action) fallbackLines.push(`   ${sp.action}`)
        if (sp.details) fallbackLines.push(`   ${sp.details}`)
        fallbackLines.push('')
      })
    }

    const outputs = sortedNodes.filter((n) => n.type === 'output')
    if (outputs.length > 0) {
      fallbackLines.push('## Output Requirements')
      fallbackLines.push('')
      for (const out of outputs) {
        const op = out.properties as OutputProperties
        if (op.format) fallbackLines.push(`- **Format:** ${op.format}`)
        if (op.tone) fallbackLines.push(`- **Tone:** ${op.tone}`)
        if (op.length) fallbackLines.push(`- **Length:** ${op.length}`)
        fallbackLines.push('')
      }
    }

    if (fallbackLines.length > 0) {
      results.push({
        id: 'general',
        label: 'General',
        type: 'role',
        content: fallbackLines.join('\n').trimEnd(),
      })
    }
  }

  return results
}

// Keep backward-compatible single prompt function
export function generatePrompt(nodes: WorkflowNode[], edges: WorkflowEdge[]): string {
  const prompts = generatePrompts(nodes, edges)
  return prompts.map((p) => `# ${p.label}\n\n${p.content}`).join('\n\n---\n\n')
}

function buildAdjacency(edges: { source: string; target: string }[]): Map<string, string[]> {
  const adj = new Map<string, string[]>()
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, [])
    adj.get(edge.source)!.push(edge.target)
  }
  return adj
}

function getReachableNodes(
  startId: string,
  adjacency: Map<string, string[]>,
  nodeMap: Map<string, WorkflowNode>,
  roleIds: Set<string>
): WorkflowNode[] {
  const visited = new Set<string>()
  const result: WorkflowNode[] = []
  const queue = adjacency.get(startId) ?? []

  const toVisit = [...queue]
  while (toVisit.length > 0) {
    const id = toVisit.shift()!
    if (visited.has(id)) continue
    visited.add(id)

    const node = nodeMap.get(id)
    if (!node) continue

    // Stop at other Role nodes (don't include them or their children)
    if (roleIds.has(id)) continue

    // Skip orchestrator
    if (node.type === 'orchestrator') continue

    result.push(node)

    // Continue traversal
    const neighbors = adjacency.get(id) ?? []
    toVisit.push(...neighbors)
  }

  return result
}
