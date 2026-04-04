import { normalizeWorkflowEdges } from '../types'
import type { WorkflowNode, WorkflowEdge, OrchestratorProperties, RoleProperties, ContextProperties, StepProperties, DecisionProperties, OutputProperties } from '../types'
import { topologicalSort } from './topologicalSort'

/** Get display name for a role: prefer persona over default "Role" title */
function roleName(node: WorkflowNode): string {
  const props = node.properties as RoleProperties
  if (node.title && node.title !== 'Role') return node.title
  return props.persona || props.expertise || node.title
}

/** Assign unique display names when multiple roles share the same name */
function buildUniqueRoleNames(roleNodes: WorkflowNode[]): Map<string, string> {
  const nameCount = new Map<string, number>()
  const nameIndex = new Map<string, number>()
  const result = new Map<string, string>()

  // Count occurrences
  for (const role of roleNodes) {
    const name = roleName(role)
    nameCount.set(name, (nameCount.get(name) ?? 0) + 1)
  }

  // Assign unique names
  for (const role of roleNodes) {
    const name = roleName(role)
    if (nameCount.get(name)! > 1) {
      const idx = (nameIndex.get(name) ?? 0) + 1
      nameIndex.set(name, idx)
      result.set(role.id, `${name} #${idx}`)
    } else {
      result.set(role.id, name)
    }
  }

  return result
}

export interface GeneratedPrompt {
  id: string
  label: string
  type: 'orchestrator' | 'role'
  content: string
}

function cycleNodeLabel(node: WorkflowNode | undefined): string {
  if (!node) return 'Unknown node'
  if (node.type === 'role') return roleName(node) || node.id
  return node.title || node.id
}

function buildCycleErrorContent(cyclePath: string[], nodeMap: Map<string, WorkflowNode>): string {
  if (cyclePath.length === 0) {
    return '⚠️ Error: Workflow contains a cycle. Please remove circular connections.'
  }

  const cycleSummary = cyclePath
    .map((nodeId) => `${cycleNodeLabel(nodeMap.get(nodeId))} [${nodeId}]`)
    .join(' → ')
  const problemEdges = cyclePath
    .slice(0, -1)
    .map((nodeId, index) => {
      const nextId = cyclePath[index + 1]
      return `- ${cycleNodeLabel(nodeMap.get(nodeId))} [${nodeId}] -> ${cycleNodeLabel(nodeMap.get(nextId))} [${nextId}]`
    })

  return [
    '⚠️ Error: Workflow contains a cycle in execution flow.',
    '',
    'Problem path:',
    cycleSummary,
    '',
    'Problem connections:',
    ...problemEdges,
    '',
    'Remove or reroute one of the execution connections above.',
  ].join('\n')
}

export function generatePrompts(nodes: WorkflowNode[], edges: WorkflowEdge[]): GeneratedPrompt[] {
  if (nodes.length === 0) return []

  const activeNodes = nodes.filter((n) => n.type !== 'note')
  if (activeNodes.length === 0) return []

  const nodeMap = new Map(activeNodes.map((n) => [n.id, n]))
  const nodeIds = activeNodes.map((n) => n.id)
  const activeEdges = normalizeWorkflowEdges(
    edges.filter((e) => nodeIds.includes(e.source) && nodeIds.includes(e.target)),
    activeNodes,
  )
  const executionEdges = activeEdges.filter((edge) => edge.kind === 'execution')
  const ownershipEdges = activeEdges.filter((edge) => edge.kind === 'ownership')
  const feedbackEdges = activeEdges.filter((edge) => edge.kind === 'feedback')

  const { sorted, hasCycle, cyclePath } = topologicalSort(nodeIds, executionEdges)
  if (hasCycle) {
    return [{
      id: 'error',
      label: 'Error',
      type: 'orchestrator',
      content: buildCycleErrorContent(cyclePath, nodeMap),
    }]
  }

  const adjacency = buildAdjacency(executionEdges)
  const reverseAdj = buildReverseAdjacency(executionEdges)

  const results: GeneratedPrompt[] = []

  const orchestratorNode = activeNodes.find((n) => n.type === 'orchestrator')
  const sortedNodes = sorted
    .map((id) => nodeMap.get(id))
    .filter((node): node is WorkflowNode => !!node)
  const roleNodes = getOwnedRoleNodes(orchestratorNode, sortedNodes, ownershipEdges)
  const roleIds = new Set(roleNodes.map((r) => r.id))

  // Build unique names for roles with duplicate personas
  const uniqueNames = buildUniqueRoleNames(roleNodes)

  // Detect inter-role dependencies (using unique names)
  const roleFlow = detectRoleFlow(roleNodes, adjacency, nodeMap, roleIds, uniqueNames)

  // Generate orchestrator prompt
  if (orchestratorNode) {
    results.push(buildOrchestratorPrompt(orchestratorNode, roleNodes, roleFlow, adjacency, nodeMap, roleIds, uniqueNames))
  }

  // Generate per-role prompts
  for (const role of roleNodes) {
    const scopedNodes = getReachableNodes(role.id, adjacency, nodeMap, roleIds)
    results.push(buildRolePrompt(role, scopedNodes, roleFlow, adjacency, reverseAdj, nodeMap, roleIds, uniqueNames, feedbackEdges))
  }

  // Fallback: no roles
  if (roleNodes.length === 0) {
    const fallback = buildFallbackPrompt(sorted, nodeMap, adjacency, reverseAdj)
    if (fallback) results.push(fallback)
  }

  return results
}

// Backward-compatible single prompt
export function generatePrompt(nodes: WorkflowNode[], edges: WorkflowEdge[]): string {
  const prompts = generatePrompts(nodes, edges)
  return prompts.map((p) => `# ${p.label}\n\n${p.content}`).join('\n\n---\n\n')
}

// --- Inter-role flow detection ---

interface RoleFlowInfo {
  roleId: string
  roleTitle: string
  upstreamRoles: { id: string; title: string }[]
  downstreamRoles: { id: string; title: string }[]
}

function getOwnedRoleNodes(
  orchestratorNode: WorkflowNode | undefined,
  sortedNodes: WorkflowNode[],
  ownershipEdges: WorkflowEdge[],
): WorkflowNode[] {
  const sortedRoles = sortedNodes.filter((node) => node.type === 'role')

  if (!orchestratorNode) return sortedRoles

  const ownedRoleIds = new Set(
    ownershipEdges
      .filter((edge) => edge.source === orchestratorNode.id)
      .map((edge) => edge.target),
  )

  return ownedRoleIds.size > 0
    ? sortedRoles.filter((role) => ownedRoleIds.has(role.id))
    : sortedRoles
}

function detectRoleFlow(
  roleNodes: WorkflowNode[],
  adjacency: Map<string, string[]>,
  nodeMap: Map<string, WorkflowNode>,
  roleIds: Set<string>,
  unames: Map<string, string>
): Map<string, RoleFlowInfo> {
  const flowMap = new Map<string, RoleFlowInfo>()

  for (const role of roleNodes) {
    flowMap.set(role.id, {
      roleId: role.id,
      roleTitle: unames.get(role.id) ?? roleName(role),
      upstreamRoles: [],
      downstreamRoles: [],
    })
  }

  // For each role, check if any reachable node connects to another role
  for (const role of roleNodes) {
    const reachable = getReachableNodes(role.id, adjacency, nodeMap, roleIds)
    for (const node of reachable) {
      const neighbors = adjacency.get(node.id) ?? []
      for (const neighborId of neighbors) {
        if (roleIds.has(neighborId) && neighborId !== role.id) {
          const flow = flowMap.get(role.id)!
          if (!flow.downstreamRoles.some((r) => r.id === neighborId)) {
            flow.downstreamRoles.push({ id: neighborId, title: unames.get(neighborId)! })
          }
          const targetFlow = flowMap.get(neighborId)!
          if (!targetFlow.upstreamRoles.some((r) => r.id === role.id)) {
            targetFlow.upstreamRoles.push({ id: role.id, title: unames.get(role.id)! })
          }
        }
      }
    }

    // Also check direct orchestrator → role → role chains
    const directDownstream = adjacency.get(role.id) ?? []
    for (const downId of directDownstream) {
      if (roleIds.has(downId) && downId !== role.id) {
        const flow = flowMap.get(role.id)!
        if (!flow.downstreamRoles.some((r) => r.id === downId)) {
          flow.downstreamRoles.push({ id: downId, title: unames.get(downId)! })
        }
        const targetFlow = flowMap.get(downId)!
        if (!targetFlow.upstreamRoles.some((r) => r.id === role.id)) {
          targetFlow.upstreamRoles.push({ id: role.id, title: unames.get(role.id)! })
        }
      }
    }
  }

  return flowMap
}

// --- Orchestrator prompt ---

function buildOrchestratorPrompt(
  orchestratorNode: WorkflowNode,
  roleNodes: WorkflowNode[],
  roleFlow: Map<string, RoleFlowInfo>,
  adjacency: Map<string, string[]>,
  nodeMap: Map<string, WorkflowNode>,
  roleIds: Set<string>,
  unames: Map<string, string>
): GeneratedPrompt {
  const orchProps = orchestratorNode.properties as OrchestratorProperties
  const L: string[] = []

  L.push('<mission>')
  if (orchProps.mission) L.push(orchProps.mission)
  if (orchProps.goal) L.push(`Goal: ${orchProps.goal}`)
  L.push('</mission>')

  if (roleNodes.length > 0) {
    L.push('')
    L.push('<team>')
    roleNodes.forEach((role, i) => {
      const rp = role.properties as RoleProperties
      const desc = rp.persona || rp.expertise || 'Team member'
      L.push(`  <agent id="${i + 1}" name="${unames.get(role.id) ?? roleName(role)}">${desc}</agent>`)
    })
    L.push('</team>')

    L.push('')
    L.push('<execution_flow>')
    L.push(buildFlowXml(roleNodes, roleFlow, unames))
    L.push('</execution_flow>')

    const handoffs = buildHandoffProtocol(roleNodes, roleFlow, adjacency, nodeMap, roleIds, unames)
    if (handoffs.length > 0) {
      L.push('')
      L.push('<handoff_protocol>')
      for (const h of handoffs) L.push(h)
      L.push('</handoff_protocol>')
    }

    L.push('')
    L.push('<rules>')
    L.push('- Team membership defines ownership only; it does not imply execution order.')
    L.push('- Execute agents in the flow order above.')
    L.push('- Each agent receives the previous agent\'s output as input context.')
    L.push('- Parallel branches execute concurrently; merge points wait for all inputs.')
    L.push('- Do not skip agents or reorder unless explicitly instructed.')
    L.push('</rules>')
  }

  return {
    id: orchestratorNode.id,
    label: orchestratorNode.title || 'Orchestrator',
    type: 'orchestrator',
    content: L.join('\n').trimEnd(),
  }
}

function buildFlowXml(roleNodes: WorkflowNode[], roleFlow: Map<string, RoleFlowInfo>, unames: Map<string, string>): string {
  const L: string[] = []

  // Classify each role
  for (const role of roleNodes) {
    const flow = roleFlow.get(role.id)!
    const fromAttr = flow.upstreamRoles.length > 0
      ? ` receives_from="${flow.upstreamRoles.map((u) => u.title).join(', ')}"`
      : ''
    const toAttr = flow.downstreamRoles.length > 0
      ? ` delivers_to="${flow.downstreamRoles.map((d) => d.title).join(', ')}"`
      : ''
    const typeAttr = flow.upstreamRoles.length === 0 ? ' entry="true"' : ''
    const sinkAttr = flow.downstreamRoles.length === 0 ? ' terminal="true"' : ''
    L.push(`  <node name="${unames.get(role.id) ?? roleName(role)}"${typeAttr}${sinkAttr}${fromAttr}${toAttr} />`)
  }

  // Explicit edges
  const edges: string[] = []
  for (const role of roleNodes) {
    const flow = roleFlow.get(role.id)!
    for (const ds of flow.downstreamRoles) {
      edges.push(`  <edge from="${unames.get(role.id) ?? roleName(role)}" to="${ds.title}" />`)
    }
  }
  if (edges.length > 0) {
    L.push('')
    for (const e of edges) L.push(e)
  }

  // If no edges detected, mark as independent parallel
  if (edges.length === 0 && roleNodes.length > 1) {
    L.push('')
    L.push('  <mode>parallel_independent</mode>')
  }

  return L.join('\n')
}

function buildHandoffProtocol(
  roleNodes: WorkflowNode[],
  roleFlow: Map<string, RoleFlowInfo>,
  adjacency: Map<string, string[]>,
  nodeMap: Map<string, WorkflowNode>,
  roleIds: Set<string>,
  unames: Map<string, string>
): string[] {
  const handoffs: string[] = []
  for (const role of roleNodes) {
    const flow = roleFlow.get(role.id)!
    if (flow.downstreamRoles.length === 0) continue

    // Collect expected outputs from this role's steps
    const scopedNodes = getReachableNodes(role.id, adjacency, nodeMap, roleIds)
    const outputs = scopedNodes
      .filter((n) => n.type === 'step')
      .map((n) => (n.properties as StepProperties).expectedOutput)
      .filter(Boolean)

    for (const downstream of flow.downstreamRoles) {
      const deliverable = outputs.length > 0
        ? outputs.join(', ')
        : `${unames.get(role.id)}'s analysis results`
      handoffs.push(`  <handoff from="${unames.get(role.id)}" to="${downstream.title}">${deliverable}</handoff>`)
    }
  }
  return handoffs
}

// --- Per-role prompt ---

function buildRolePrompt(
  role: WorkflowNode,
  scopedNodes: WorkflowNode[],
  roleFlow: Map<string, RoleFlowInfo>,
  _adjacency: Map<string, string[]>,
  reverseAdj: Map<string, string[]>,
  nodeMap: Map<string, WorkflowNode>,
  _roleIds: Set<string>,
  unames: Map<string, string>,
  feedbackEdges: WorkflowEdge[] = [],
): GeneratedPrompt {
  const roleProps = role.properties as RoleProperties
  const flow = roleFlow.get(role.id)!
  const L: string[] = []

  // System: Role definition
  L.push('<system>')
  if (roleProps.persona) L.push(`You are ${roleProps.persona}.`)
  if (roleProps.expertise) L.push(`Expertise: ${roleProps.expertise}`)
  if (roleProps.constraints) L.push(`Constraints: ${roleProps.constraints}`)
  L.push('</system>')

  // Input dependencies from upstream roles
  if (flow.upstreamRoles.length > 0) {
    L.push('')
    L.push('<input_dependencies>')
    for (const upstream of flow.upstreamRoles) {
      L.push(`  <upstream_output from="${upstream.title}">`)
      L.push(`    {{Paste ${upstream.title}'s output here}}`)
      L.push(`  </upstream_output>`)
    }
    L.push('</input_dependencies>')
  }

  // Context section
  const contexts = scopedNodes.filter((n) => n.type === 'context')
  if (contexts.length > 0) {
    L.push('')
    L.push('<context>')
    for (const ctx of contexts) {
      const cp = ctx.properties as ContextProperties
      const srcAttr = cp.source ? ` source="${cp.source}"` : ''
      L.push(`  <input name="${ctx.title || 'Data'}"${srcAttr}>`)
      if (cp.data) L.push(`    ${cp.data}`)
      if (cp.description) L.push(`    ${cp.description}`)
      L.push(`  </input>`)
    }
    L.push('</context>')
  }

  // Task with steps
  const steps = scopedNodes.filter((n) => n.type === 'step')
  const decisions = scopedNodes.filter((n) => n.type === 'decision')
  const outputs = scopedNodes.filter((n) => n.type === 'output')

  L.push('')
  L.push('<task>')

  if (steps.length > 0) {
    L.push('  <steps>')
    steps.forEach((step, i) => {
      const sp = step.properties as StepProperties
      const perspAttr = sp.perspective ? ` perspective="${sp.perspective}"` : ''

      // Find predecessors
      const preds = (reverseAdj.get(step.id) ?? [])
        .map((pid) => nodeMap.get(pid))
        .filter((n): n is WorkflowNode => !!n && n.type === 'step' && scopedNodes.some((s) => s.id === n.id))
      const depAttr = preds.length > 0 ? ` depends_on="${preds.map((p) => p.title).join(', ')}"` : ''

      L.push(`    <step id="${i + 1}" name="${step.title}"${perspAttr}${depAttr}>`)
      if (sp.action) L.push(`      <action>${sp.action}</action>`)
      if (sp.details) L.push(`      <details>${sp.details}</details>`)
      if (preds.length > 0) L.push(`      <input>Step ${preds.map((_, j) => steps.indexOf(preds[j]) + 1).join(', ')} output</input>`)
      if (sp.expectedOutput) L.push(`      <expected_output>${sp.expectedOutput}</expected_output>`)
      L.push(`    </step>`)
    })
    L.push('  </steps>')
  }

  if (decisions.length > 0) {
    L.push('')
    L.push('  <conditions>')
    for (const dec of decisions) {
      const dp = dec.properties as DecisionProperties
      L.push(`    <decision name="${dec.title}">`)
      L.push(`      <if condition="${dp.condition}">${dp.trueBranch}</if>`)
      L.push(`      <else>${dp.falseBranch}</else>`)
      L.push(`    </decision>`)
    }
    L.push('  </conditions>')
  }

  if (outputs.length > 0) {
    L.push('')
    L.push('  <output_format>')
    for (const out of outputs) {
      const op = out.properties as OutputProperties
      if (op.format) L.push(`    <format>${op.format}</format>`)
      if (op.tone) L.push(`    <tone>${op.tone}</tone>`)
      if (op.length) L.push(`    <length>${op.length}</length>`)
    }
    L.push('  </output_format>')
  }

  // Success criteria derived from expected outputs
  const criteria = steps
    .map((s) => (s.properties as StepProperties).expectedOutput)
    .filter(Boolean)
  if (criteria.length > 0) {
    L.push('')
    L.push('  <success_criteria>')
    for (const c of criteria) {
      L.push(`    <criterion>${c}</criterion>`)
    }
    L.push('  </success_criteria>')
  }

  if (flow.downstreamRoles.length > 0) {
    L.push('')
    L.push(`  <deliver_to>${flow.downstreamRoles.map((d) => d.title).join(', ')}</deliver_to>`)
  }

  // Feedback loop instructions
  const scopedIds = new Set([role.id, ...scopedNodes.map((n) => n.id)])
  const relevantFeedback = feedbackEdges.filter(
    (e) => scopedIds.has(e.source) || scopedIds.has(e.target),
  )
  if (relevantFeedback.length > 0) {
    L.push('')
    L.push('  <feedback_loops>')
    for (const fe of relevantFeedback) {
      const fromNode = nodeMap.get(fe.source)
      const toNode = nodeMap.get(fe.target)
      const fromName = fromNode?.title ?? fe.source
      const toName = toNode?.title ?? fe.target
      const maxIter = fe.maxIterations ?? 3
      L.push(`    <loop from="${fromName}" to="${toName}" max_iterations="${maxIter}">`)
      L.push(`      If the output of "${fromName}" does not meet the required criteria,`)
      L.push(`      loop back to "${toName}" and retry. Maximum ${maxIter} iteration${maxIter !== 1 ? 's' : ''}.`)
      L.push(`      After ${maxIter} iteration${maxIter !== 1 ? 's' : ''}, proceed with the best available result.`)
      L.push(`    </loop>`)
    }
    L.push('  </feedback_loops>')
  }

  L.push('</task>')

  return {
    id: role.id,
    label: unames.get(role.id) ?? roleName(role),
    type: 'role',
    content: L.join('\n').trimEnd(),
  }
}

// --- Fallback (no roles) ---

function buildFallbackPrompt(
  sorted: string[],
  nodeMap: Map<string, WorkflowNode>,
  _adjacency: Map<string, string[]>,
  reverseAdj: Map<string, string[]>
): GeneratedPrompt | null {
  const sortedNodes = sorted.map((id) => nodeMap.get(id)!).filter((n) => n && n.type !== 'orchestrator')
  if (sortedNodes.length === 0) return null

  const L: string[] = []

  const contexts = sortedNodes.filter((n) => n.type === 'context')
  if (contexts.length > 0) {
    L.push('<context>')
    for (const ctx of contexts) {
      const cp = ctx.properties as ContextProperties
      const srcAttr = cp.source ? ` source="${cp.source}"` : ''
      L.push(`  <input name="${ctx.title || 'Data'}"${srcAttr}>`)
      if (cp.data) L.push(`    ${cp.data}`)
      if (cp.description) L.push(`    ${cp.description}`)
      L.push(`  </input>`)
    }
    L.push('</context>')
    L.push('')
  }

  const steps = sortedNodes.filter((n) => n.type === 'step')
  if (steps.length > 0) {
    L.push('<task>')
    L.push('  <steps>')
    steps.forEach((step, i) => {
      const sp = step.properties as StepProperties
      const perspAttr = sp.perspective ? ` perspective="${sp.perspective}"` : ''
      const preds = (reverseAdj.get(step.id) ?? [])
        .map((pid) => nodeMap.get(pid))
        .filter((n): n is WorkflowNode => !!n && n.type === 'step')
      const depAttr = preds.length > 0 ? ` depends_on="${preds.map((p) => p.title).join(', ')}"` : ''

      L.push(`    <step id="${i + 1}" name="${step.title}"${perspAttr}${depAttr}>`)
      if (sp.action) L.push(`      <action>${sp.action}</action>`)
      if (sp.details) L.push(`      <details>${sp.details}</details>`)
      if (sp.expectedOutput) L.push(`      <expected_output>${sp.expectedOutput}</expected_output>`)
      L.push(`    </step>`)
    })
    L.push('  </steps>')
  }

  const outputs = sortedNodes.filter((n) => n.type === 'output')
  if (outputs.length > 0) {
    L.push('')
    L.push('  <output_format>')
    for (const out of outputs) {
      const op = out.properties as OutputProperties
      if (op.format) L.push(`    <format>${op.format}</format>`)
      if (op.tone) L.push(`    <tone>${op.tone}</tone>`)
      if (op.length) L.push(`    <length>${op.length}</length>`)
    }
    L.push('  </output_format>')
  }

  if (steps.length > 0) {
    L.push('</task>')
  }

  if (L.length === 0) return null
  return {
    id: 'general',
    label: 'General',
    type: 'role',
    content: L.join('\n').trimEnd(),
  }
}

// --- Graph utilities ---

function buildAdjacency(edges: { source: string; target: string }[]): Map<string, string[]> {
  const adj = new Map<string, string[]>()
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, [])
    adj.get(edge.source)!.push(edge.target)
  }
  return adj
}

function buildReverseAdjacency(edges: { source: string; target: string }[]): Map<string, string[]> {
  const rev = new Map<string, string[]>()
  for (const edge of edges) {
    if (!rev.has(edge.target)) rev.set(edge.target, [])
    rev.get(edge.target)!.push(edge.source)
  }
  return rev
}

function getReachableNodes(
  startId: string,
  adjacency: Map<string, string[]>,
  nodeMap: Map<string, WorkflowNode>,
  roleIds: Set<string>
): WorkflowNode[] {
  const visited = new Set<string>()
  const result: WorkflowNode[] = []
  const toVisit = [...(adjacency.get(startId) ?? [])]

  while (toVisit.length > 0) {
    const id = toVisit.shift()!
    if (visited.has(id)) continue
    visited.add(id)

    const node = nodeMap.get(id)
    if (!node) continue
    if (roleIds.has(id)) continue
    if (node.type === 'orchestrator') continue

    result.push(node)
    toVisit.push(...(adjacency.get(id) ?? []))
  }

  return result
}
