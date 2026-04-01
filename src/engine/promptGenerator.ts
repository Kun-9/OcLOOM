import type { WorkflowNode, WorkflowEdge, OrchestratorProperties, RoleProperties, ContextProperties, StepProperties, DecisionProperties, OutputProperties } from '../types'
import { topologicalSort } from './topologicalSort'

export function generatePrompt(nodes: WorkflowNode[], edges: WorkflowEdge[]): string {
  if (nodes.length === 0) return ''

  const activeNodes = nodes.filter((n) => n.type !== 'note')
  if (activeNodes.length === 0) return ''

  const nodeIds = activeNodes.map((n) => n.id)
  const activeEdges = edges.filter((e) => nodeIds.includes(e.source) && nodeIds.includes(e.target))

  const { sorted, hasCycle } = topologicalSort(nodeIds, activeEdges)
  if (hasCycle) {
    return '⚠️ Error: Workflow contains a cycle. Please remove circular connections.'
  }

  const nodeMap = new Map(activeNodes.map((n) => [n.id, n]))
  const sortedNodes = sorted.map((id) => nodeMap.get(id)!).filter(Boolean)

  const sections: string[] = []

  // Orchestrator → Mission section
  const orchestratorNode = sortedNodes.find((n) => n.type === 'orchestrator')
  if (orchestratorNode) {
    const props = orchestratorNode.properties as OrchestratorProperties
    if (props.mission || props.goal) {
      const lines = ['## Mission', '']
      if (props.mission) lines.push(props.mission)
      if (props.goal) lines.push(`**Goal:** ${props.goal}`)
      sections.push(lines.join('\n').trimEnd())
    }
  }

  // Context section (global)
  const contextNodes = sortedNodes.filter((n) => n.type === 'context')
  if (contextNodes.length > 0) {
    sections.push(buildContextSection(contextNodes))
  }

  // Build role-scoped phases
  const rolePhases = buildRolePhases(sortedNodes)

  if (rolePhases.length > 0) {
    const lines = ['## Team Instructions', '']
    rolePhases.forEach((phase, i) => {
      const roleProps = phase.role.properties as RoleProperties
      lines.push(`### Phase ${i + 1}: ${phase.role.title}`)
      if (roleProps.persona) lines.push(`**Persona:** ${roleProps.persona}`)
      if (roleProps.expertise) lines.push(`**Expertise:** ${roleProps.expertise}`)
      if (roleProps.constraints) lines.push(`**Constraints:** ${roleProps.constraints}`)
      lines.push('')
      phase.steps.forEach((step, j) => {
        const stepProps = step.properties as StepProperties
        const perspective = stepProps.perspective ? ` [${stepProps.perspective}]` : ''
        lines.push(`${j + 1}. **${step.title}**${perspective}`)
        if (stepProps.action) lines.push(`   ${stepProps.action}`)
        if (stepProps.details) lines.push(`   ${stepProps.details}`)
        lines.push('')
      })
    })
    sections.push(lines.join('\n').trimEnd())
  }

  // Unscoped steps (not belonging to any role)
  const scopedStepIds = new Set(rolePhases.flatMap((p) => p.steps.map((s) => s.id)))
  const unscopedSteps = sortedNodes.filter((n) => n.type === 'step' && !scopedStepIds.has(n.id))
  if (unscopedSteps.length > 0) {
    sections.push(buildStepSection(unscopedSteps))
  }

  // Decision nodes
  const decisionNodes = sortedNodes.filter((n) => n.type === 'decision')
  if (decisionNodes.length > 0) {
    sections.push(buildDecisionSection(decisionNodes))
  }

  // Output requirements
  const outputNodes = sortedNodes.filter((n) => n.type === 'output')
  if (outputNodes.length > 0) {
    sections.push(buildOutputSection(outputNodes))
  }

  return sections.join('\n\n')
}

interface RolePhase {
  role: WorkflowNode
  steps: WorkflowNode[]
}

function buildRolePhases(sortedNodes: WorkflowNode[]): RolePhase[] {
  const phases: RolePhase[] = []
  let currentPhase: RolePhase | null = null

  for (const node of sortedNodes) {
    if (node.type === 'role') {
      currentPhase = { role: node, steps: [] }
      phases.push(currentPhase)
    } else if (node.type === 'step' && currentPhase) {
      currentPhase.steps.push(node)
    }
  }

  return phases
}

function buildContextSection(nodes: WorkflowNode[]): string {
  const lines = ['## Context', '']
  for (const node of nodes) {
    const props = node.properties as ContextProperties
    if (node.title && node.title !== 'Context') lines.push(`### ${node.title}`)
    if (props.data) lines.push(props.data)
    if (props.source) lines.push(`*Source: ${props.source}*`)
    if (props.description) lines.push(props.description)
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

function buildStepSection(nodes: WorkflowNode[]): string {
  const lines = ['## Instructions', '']
  nodes.forEach((node, i) => {
    const props = node.properties as StepProperties
    const perspective = props.perspective ? ` [${props.perspective}]` : ''
    lines.push(`${i + 1}. **${node.title}**${perspective}`)
    if (props.action) lines.push(`   ${props.action}`)
    if (props.details) lines.push(`   ${props.details}`)
    lines.push('')
  })
  return lines.join('\n').trimEnd()
}

function buildDecisionSection(nodes: WorkflowNode[]): string {
  const lines = ['## Conditional Logic', '']
  for (const node of nodes) {
    const props = node.properties as DecisionProperties
    lines.push(`### ${node.title}`)
    lines.push(`- **If** ${props.condition}: ${props.trueBranch}`)
    lines.push(`- **Else:** ${props.falseBranch}`)
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

function buildOutputSection(nodes: WorkflowNode[]): string {
  const lines = ['## Output Requirements', '']
  for (const node of nodes) {
    const props = node.properties as OutputProperties
    if (props.format) lines.push(`- **Format:** ${props.format}`)
    if (props.tone) lines.push(`- **Tone:** ${props.tone}`)
    if (props.length) lines.push(`- **Length:** ${props.length}`)
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}
