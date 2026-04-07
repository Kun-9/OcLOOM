import type {
  WorkflowNode,
  WorkflowEdge,
  RoleProperties,
  ContextProperties,
  StepProperties,
  DecisionProperties,
  OutputProperties,
} from '../types'

interface ParseResult {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  mission: string
  goal: string
}

export function parseMarkdownToWorkflow(markdown: string): ParseResult {
  const nodes: WorkflowNode[] = []
  const edges: WorkflowEdge[] = []
  let nodeId = 0
  const nextId = () => `imported-${++nodeId}`

  // Split by "---" to find multiple prompt sections
  const sections = markdown.split(/\n---\n/).map((s) => s.trim()).filter(Boolean)

  // Track positions for layout
  let col = 0
  const colWidth = 300
  const rowHeight = 120
  let parsedMission = ''
  let parsedGoal = ''

  for (const section of sections) {
    const lines = section.split('\n')

    // Check if this section starts with "# Title" (combined format)
    const titleMatch = lines[0]?.match(/^# (.+)$/)
    const sectionTitle = titleMatch ? titleMatch[1].trim() : null
    const sectionBody = titleMatch ? lines.slice(1).join('\n').trim() : section

    // Detect mission section (has ## Mission) → 전역 mission/goal으로 저장
    if (sectionBody.includes('## Mission')) {
      const missionSection = extractSection(sectionBody, 'Mission')
      const goalMatch = missionSection.match(/\*\*Goal:\*\*\s*(.+)/)
      parsedMission = missionSection.replace(/\*\*Goal:\*\*\s*.+/, '').trim()
      parsedGoal = goalMatch ? goalMatch[1].trim() : ''
      continue
    }

    // Detect role section (has ## Role)
    if (sectionBody.includes('## Role')) {
      const roleId = nextId()
      const roleSection = extractSection(sectionBody, 'Role')
      const persona = extractField(roleSection, 'Persona')
      const expertise = extractField(roleSection, 'Expertise')
      const constraints = extractField(roleSection, 'Constraints')

      const roleX = 100 + col * colWidth
      nodes.push({
        id: roleId,
        type: 'role',
        title: sectionTitle || 'Role',
        description: '',
        properties: { persona, expertise, constraints } as RoleProperties,
        position: { x: roleX, y: 180 },
      })

      let lastNodeId = roleId
      let row = 1

      // Parse Context sections
      const contextSection = extractSection(sectionBody, 'Context')
      if (contextSection) {
        const contextBlocks = contextSection.split(/### /).filter(Boolean)
        for (const block of contextBlocks) {
          const ctxLines = block.trim().split('\n')
          const ctxTitle = ctxLines[0]?.trim() || 'Context'
          const ctxBody = ctxLines.slice(1).join('\n').trim()
          const sourceMatch = ctxBody.match(/\*Source:\s*(.+?)\*/)
          const data = ctxBody.replace(/\*Source:\s*.+?\*/, '').trim()

          const ctxId = nextId()
          nodes.push({
            id: ctxId,
            type: 'context',
            title: ctxTitle,
            description: '',
            properties: {
              data,
              source: sourceMatch ? sourceMatch[1].trim() : '',
              description: '',
            } as ContextProperties,
            position: { x: roleX, y: 180 + row * rowHeight },
          })
          edges.push({ id: `edge-${lastNodeId}-${ctxId}`, source: lastNodeId, target: ctxId, kind: 'execution' })
          lastNodeId = ctxId
          row++
        }
      }

      // Parse Instructions (Steps)
      const instrSection = extractSection(sectionBody, 'Instructions')
      if (instrSection) {
        const stepMatches = instrSection.matchAll(/\d+\.\s+\*\*(.+?)\*\*\s*(\[.+?\])?\s*\n?([\s\S]*?)(?=\n\d+\.\s+\*\*|\n##|$)/g)
        for (const match of stepMatches) {
          const stepTitle = match[1].trim()
          const perspective = match[2] ? match[2].replace(/[[\]]/g, '').trim() : ''
          const bodyLines = (match[3] || '').trim().split('\n').map((l: string) => l.trim()).filter(Boolean)
          const action = bodyLines[0] || ''
          const details = bodyLines.slice(1).join('\n')

          const stepId = nextId()
          nodes.push({
            id: stepId,
            type: 'step',
            title: stepTitle,
            description: '',
            properties: { action, details, perspective, expectedOutput: '' } as StepProperties,
            position: { x: roleX, y: 180 + row * rowHeight },
          })
          edges.push({ id: `edge-${lastNodeId}-${stepId}`, source: lastNodeId, target: stepId, kind: 'execution' })
          lastNodeId = stepId
          row++
        }
      }

      // Parse Conditional Logic (Decision)
      const decisionSection = extractSection(sectionBody, 'Conditional Logic')
      if (decisionSection) {
        const decBlocks = decisionSection.split(/### /).filter(Boolean)
        for (const block of decBlocks) {
          const decLines = block.trim().split('\n')
          const decTitle = decLines[0]?.trim() || 'Decision'
          const ifMatch = block.match(/\*\*If\*\*\s*(.+?):\s*(.+)/)
          const elseMatch = block.match(/\*\*Else:\*\*\s*(.+)/)

          const decId = nextId()
          nodes.push({
            id: decId,
            type: 'decision',
            title: decTitle,
            description: '',
            properties: {
              condition: ifMatch ? ifMatch[1].trim() : '',
              trueBranch: ifMatch ? ifMatch[2].trim() : '',
              falseBranch: elseMatch ? elseMatch[1].trim() : '',
            } as DecisionProperties,
            position: { x: roleX, y: 180 + row * rowHeight },
          })
          edges.push({ id: `edge-${lastNodeId}-${decId}`, source: lastNodeId, target: decId, kind: 'execution' })
          lastNodeId = decId
          row++
        }
      }

      // Parse Output Requirements
      const outputSection = extractSection(sectionBody, 'Output Requirements')
      if (outputSection) {
        const format = extractField(outputSection, 'Format')
        const tone = extractField(outputSection, 'Tone')
        const length = extractField(outputSection, 'Length')

        if (format || tone || length) {
          const outId = nextId()
          nodes.push({
            id: outId,
            type: 'output',
            title: 'Output',
            description: '',
            properties: { format, tone, length } as OutputProperties,
            position: { x: roleX, y: 180 + row * rowHeight },
          })
          edges.push({ id: `edge-${lastNodeId}-${outId}`, source: lastNodeId, target: outId, kind: 'execution' })
          row++
        }
      }

      col++
    }
  }

  return { nodes, edges, mission: parsedMission, goal: parsedGoal }
}

function extractSection(md: string, heading: string): string {
  const regex = new RegExp(`## ${heading}\\s*\\n([\\s\\S]*?)(?=\\n## |$)`)
  const match = md.match(regex)
  return match ? match[1].trim() : ''
}

function extractField(text: string, field: string): string {
  const regex = new RegExp(`\\*\\*${field}:\\*\\*\\s*(.+)`)
  const match = text.match(regex)
  return match ? match[1].trim() : ''
}
