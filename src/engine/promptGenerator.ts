import type { WorkflowNode, WorkflowEdge, InputProperties, ProcessProperties, DecisionProperties, OutputProperties } from '../types'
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

  const inputNodes = sortedNodes.filter((n) => n.type === 'input')
  if (inputNodes.length > 0) sections.push(buildInputSection(inputNodes))

  const processNodes = sortedNodes.filter((n) => n.type === 'process')
  if (processNodes.length > 0) sections.push(buildProcessSection(processNodes))

  const decisionNodes = sortedNodes.filter((n) => n.type === 'decision')
  if (decisionNodes.length > 0) sections.push(buildDecisionSection(decisionNodes))

  const outputNodes = sortedNodes.filter((n) => n.type === 'output')
  if (outputNodes.length > 0) sections.push(buildOutputSection(outputNodes))

  return sections.join('\n\n')
}

function buildInputSection(nodes: WorkflowNode[]): string {
  const lines = ['## Role & Context', '']
  for (const node of nodes) {
    const props = node.properties as InputProperties
    if (props.role) lines.push(`**Role:** ${props.role}`)
    if (props.context) lines.push(`**Context:** ${props.context}`)
    if (props.constraints) lines.push(`**Constraints:** ${props.constraints}`)
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

function buildProcessSection(nodes: WorkflowNode[]): string {
  const lines = ['## Instructions', '']
  nodes.forEach((node, i) => {
    const props = node.properties as ProcessProperties
    lines.push(`${i + 1}. **${node.title}**`)
    if (props.action) lines.push(`   ${props.action}`)
    if (props.details) lines.push(`   ${props.details}`)
    if (props.examples) lines.push(`   Example: ${props.examples}`)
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
