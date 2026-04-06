import { describe, it, expect } from 'vitest'
import { generatePrompts, generatePrompt } from '../engine/promptGenerator'
import type { WorkflowNode, WorkflowEdge } from '../types'

function makeNode(overrides: Partial<WorkflowNode> & { id: string; type: WorkflowNode['type'] }): WorkflowNode {
  return {
    title: '',
    description: '',
    properties: { content: '' },
    position: { x: 0, y: 0 },
    ...overrides,
  } as WorkflowNode
}

describe('generatePrompts', () => {
  it('returns empty array for no nodes', () => {
    expect(generatePrompts([], [])).toEqual([])
  })

  it('generates orchestrator prompt with mission', () => {
    const nodes: WorkflowNode[] = [
      makeNode({
        id: 'orch', type: 'orchestrator', title: 'PM',
        properties: { mission: 'Coordinate code review', goal: 'Find all bugs' },
      }),
    ]
    const result = generatePrompts(nodes, [])
    expect(result).toHaveLength(1)
    expect(result[0].type).toBe('orchestrator')
    expect(result[0].content).toContain('Coordinate code review')
    expect(result[0].content).toContain('Find all bugs')
  })

  it('generates independent prompts per role with scoped steps', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: 'Review PR', goal: '' } }),
      makeNode({ id: 'r1', type: 'role', title: 'Security', properties: { persona: 'Security expert', expertise: 'OWASP', constraints: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Check vulns', properties: { action: 'Find vulnerabilities', details: '', perspective: '', expectedOutput: '' } }),
      makeNode({ id: 'r2', type: 'role', title: 'Performance', properties: { persona: 'Perf engineer', expertise: 'Profiling', constraints: '' } }),
      makeNode({ id: 's2', type: 'step', title: 'Check perf', properties: { action: 'Find bottlenecks', details: '', perspective: '', expectedOutput: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'r1' },
      { id: 'e2', source: 'r1', target: 's1' },
      { id: 'e3', source: 'orch', target: 'r2' },
      { id: 'e4', source: 'r2', target: 's2' },
    ]
    const result = generatePrompts(nodes, edges)

    // Should have 3 prompts: orchestrator + 2 roles
    expect(result).toHaveLength(3)

    const orchPrompt = result.find((p) => p.type === 'orchestrator')!
    expect(orchPrompt.content).toContain('Review PR')
    expect(orchPrompt.content).toContain('Security')
    expect(orchPrompt.content).toContain('Performance')

    const secPrompt = result.find((p) => p.label === 'Security')!
    expect(secPrompt.content).toContain('Security expert')
    expect(secPrompt.content).toContain('Find vulnerabilities')
    expect(secPrompt.content).not.toContain('Find bottlenecks')

    const perfPrompt = result.find((p) => p.label === 'Performance')!
    expect(perfPrompt.content).toContain('Perf engineer')
    expect(perfPrompt.content).toContain('Find bottlenecks')
    expect(perfPrompt.content).not.toContain('Find vulnerabilities')
  })

  it('scopes context nodes to their connected role', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: '', goal: '' } }),
      makeNode({ id: 'r1', type: 'role', title: 'Analyst', properties: { persona: 'Data analyst', expertise: '', constraints: '' } }),
      makeNode({ id: 'c1', type: 'context', title: 'Sales Data', properties: { data: 'Q4 revenue figures', source: 'DB', description: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Analyze', properties: { action: 'Analyze trends', details: '', perspective: '', expectedOutput: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'r1' },
      { id: 'e2', source: 'r1', target: 'c1' },
      { id: 'e3', source: 'c1', target: 's1' },
    ]
    const result = generatePrompts(nodes, edges)
    const analystPrompt = result.find((p) => p.label === 'Analyst')!
    expect(analystPrompt.content).toContain('Sales Data')
    expect(analystPrompt.content).toContain('Q4 revenue figures')
    expect(analystPrompt.content).toContain('Analyze trends')
  })

  it('handles cycle detection', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'step', title: 'A', properties: { action: 'A', details: '', perspective: '', expectedOutput: '' } }),
      makeNode({ id: '2', type: 'step', title: 'B', properties: { action: 'B', details: '', perspective: '', expectedOutput: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: '1', target: '2' },
      { id: 'e2', source: '2', target: '1' },
    ]
    const result = generatePrompts(nodes, edges)
    expect(result[0].content).toContain('Error')
    expect(result[0].content).toContain('Problem path:')
    expect(result[0].content).toContain('A [1] → B [2] → A [1]')
    expect(result[0].content).toContain('- A [1] -> B [2]')
    expect(result[0].content).toContain('- B [2] -> A [1]')
  })

  it('excludes note nodes', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'note', title: 'Internal', properties: { content: 'secret note' } }),
      makeNode({ id: '2', type: 'step', title: 'Do thing', properties: { action: 'Do it', details: '', perspective: '', expectedOutput: '' } }),
    ]
    const result = generatePrompts(nodes, [])
    const allContent = result.map((p) => p.content).join('')
    expect(allContent).not.toContain('secret note')
  })

  it('generates fallback prompt when no roles exist', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: 'Do stuff', goal: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Step 1', properties: { action: 'Do action', details: '', perspective: '', expectedOutput: '' } }),
      makeNode({ id: 'o1', type: 'output', title: 'Result', properties: { format: 'JSON', tone: '', length: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 's1' },
      { id: 'e2', source: 's1', target: 'o1' },
    ]
    const result = generatePrompts(nodes, edges)
    // Should have orchestrator + general fallback
    expect(result.length).toBeGreaterThanOrEqual(1)
    const orchPrompt = result.find((p) => p.type === 'orchestrator')!
    expect(orchPrompt.content).toContain('Do stuff')
  })

  it('backward-compatible generatePrompt returns combined string', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: 'Test mission', goal: '' } }),
      makeNode({ id: 'r1', type: 'role', title: 'Dev', properties: { persona: 'Developer', expertise: '', constraints: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Code', properties: { action: 'Write code', details: '', perspective: '', expectedOutput: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'r1' },
      { id: 'e2', source: 'r1', target: 's1' },
    ]
    const result = generatePrompt(nodes, edges)
    expect(typeof result).toBe('string')
    expect(result).toContain('Test mission')
    expect(result).toContain('Write code')
  })

  it('outputs include role with output node connected', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: '', goal: '' } }),
      makeNode({ id: 'r1', type: 'role', title: 'Writer', properties: { persona: 'Tech writer', expertise: '', constraints: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Write', properties: { action: 'Write docs', details: '', perspective: '', expectedOutput: '' } }),
      makeNode({ id: 'o1', type: 'output', title: 'Docs', properties: { format: 'Markdown', tone: 'Clear', length: 'Detailed' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'r1' },
      { id: 'e2', source: 'r1', target: 's1' },
      { id: 'e3', source: 's1', target: 'o1' },
    ]
    const result = generatePrompts(nodes, edges)
    const writerPrompt = result.find((p) => p.label === 'Writer')!
    expect(writerPrompt.content).toContain('Markdown')
    expect(writerPrompt.content).toContain('Clear')
  })

  it('separates ownership from execution flow', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: 'Ship feature', goal: '' } }),
      makeNode({ id: 'planner', type: 'role', title: 'Planner', properties: { persona: 'Planner', expertise: '', constraints: '' } }),
      makeNode({ id: 'writer', type: 'role', title: 'Writer', properties: { persona: 'Writer', expertise: '', constraints: '' } }),
      makeNode({ id: 'plan-step', type: 'step', title: 'Plan', properties: { action: 'Create plan', details: '', perspective: '', expectedOutput: 'Plan draft' } }),
      makeNode({ id: 'write-step', type: 'step', title: 'Write', properties: { action: 'Draft response', details: '', perspective: '', expectedOutput: 'Final draft' } }),
    ]

    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'planner', kind: 'ownership' },
      { id: 'e2', source: 'orch', target: 'writer', kind: 'ownership' },
      { id: 'e3', source: 'planner', target: 'plan-step', kind: 'execution' },
      { id: 'e4', source: 'plan-step', target: 'writer', kind: 'execution' },
      { id: 'e5', source: 'writer', target: 'write-step', kind: 'execution' },
    ]

    const result = generatePrompts(nodes, edges)
    const orchPrompt = result.find((p) => p.type === 'orchestrator')!
    const writerPrompt = result.find((p) => p.label === 'Writer')!

    expect(orchPrompt.content).toContain('<team>')
    expect(orchPrompt.content).toContain('<execution_flow>')
    expect(orchPrompt.content).toContain('<edge from="Planner" to="Writer" />')
    expect(orchPrompt.content).toContain('Team membership defines ownership only')
    expect(writerPrompt.content).toContain('<input_dependencies>')
    expect(writerPrompt.content).toContain("{{Paste Planner's output here}}")
  })

  it('normalizes legacy ownership edges without kind', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', title: 'PM', properties: { mission: 'Review', goal: '' } }),
      makeNode({ id: 'reviewer', type: 'role', title: 'Reviewer', properties: { persona: 'Reviewer', expertise: '', constraints: '' } }),
      makeNode({ id: 'step-1', type: 'step', title: 'Inspect', properties: { action: 'Inspect code', details: '', perspective: '', expectedOutput: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'reviewer' },
      { id: 'e2', source: 'reviewer', target: 'step-1' },
    ]

    const result = generatePrompts(nodes, edges)
    expect(result.find((p) => p.label === 'Reviewer')?.content).toContain('Inspect code')
  })
})
