import type { WorkflowNode, WorkflowEdge, RoleProperties, ContextProperties, StepProperties, DecisionProperties, OutputProperties } from '../types'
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

  // Role section (single orchestrator)
  const roleNodes = sortedNodes.filter((n) => n.type === 'role')
  if (roleNodes.length > 0) {
    sections.push(buildRoleSection(roleNodes[0]))
  }

  // Context section
  const contextNodes = sortedNodes.filter((n) => n.type === 'context')
  if (contextNodes.length > 0) {
    sections.push(buildContextSection(contextNodes))
  }

  // Instructions from steps
  const stepNodes = sortedNodes.filter((n) => n.type === 'step')
  if (stepNodes.length > 0) {
    sections.push(buildStepSection(stepNodes))
  }

  // Conditional logic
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

function buildRoleSection(node: WorkflowNode): string {
  const props = node.properties as RoleProperties
  const lines = ['## Role', '']
  if (props.persona) lines.push(`**Persona:** ${props.persona}`)
  if (props.expertise) lines.push(`**Expertise:** ${props.expertise}`)
  if (props.constraints) lines.push(`**Constraints:** ${props.constraints}`)
  return lines.join('\n').trimEnd()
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
