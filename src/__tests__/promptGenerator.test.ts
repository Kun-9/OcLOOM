import { describe, it, expect } from 'vitest'
import { generatePrompt } from '../engine/promptGenerator'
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

describe('generatePrompt', () => {
  it('generates role section from role node', () => {
    const nodes: WorkflowNode[] = [
      makeNode({
        id: '1', type: 'role', title: 'Orchestrator',
        properties: { persona: 'You are a senior backend developer', expertise: 'TypeScript, Node.js', constraints: 'Use TypeScript only' },
      }),
    ]
    const result = generatePrompt(nodes, [])
    expect(result).toContain('## Role')
    expect(result).toContain('You are a senior backend developer')
    expect(result).toContain('TypeScript, Node.js')
    expect(result).toContain('Use TypeScript only')
  })

  it('generates context section from context node', () => {
    const nodes: WorkflowNode[] = [
      makeNode({
        id: '1', type: 'context', title: 'Project Background',
        properties: { data: 'REST API codebase with 50+ endpoints', source: 'GitHub repo', description: 'Legacy system being modernized' },
      }),
    ]
    const result = generatePrompt(nodes, [])
    expect(result).toContain('## Context')
    expect(result).toContain('REST API codebase with 50+ endpoints')
    expect(result).toContain('GitHub repo')
    expect(result).toContain('Legacy system being modernized')
  })

  it('generates instructions from step nodes in order', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'step', title: 'Analyze', properties: { action: 'Analyze the code', details: 'Check for bugs', perspective: '' } }),
      makeNode({ id: '2', type: 'step', title: 'Refactor', properties: { action: 'Refactor the code', details: 'Improve readability', perspective: '' } }),
    ]
    const edges: WorkflowEdge[] = [{ id: 'e1', source: '1', target: '2' }]
    const result = generatePrompt(nodes, edges)
    expect(result).toContain('## Instructions')
    expect(result).toContain('1. **Analyze**')
    expect(result).toContain('2. **Refactor**')
    expect(result.indexOf('Analyze')).toBeLessThan(result.indexOf('Refactor'))
  })

  it('includes perspective in step node output', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'step', title: 'Security Review', properties: { action: 'Review authentication logic', details: 'Check for vulnerabilities', perspective: '보안 관점으로' } }),
    ]
    const result = generatePrompt(nodes, [])
    expect(result).toContain('[보안 관점으로]')
    expect(result).toContain('Review authentication logic')
  })

  it('generates conditional logic from decision node', () => {
    const nodes: WorkflowNode[] = [
      makeNode({
        id: '1', type: 'decision', title: 'Error Check',
        properties: { condition: 'If errors are found', trueBranch: 'Fix the errors', falseBranch: 'Proceed to next step' },
      }),
    ]
    const result = generatePrompt(nodes, [])
    expect(result).toContain('## Conditional Logic')
    expect(result).toContain('If errors are found')
    expect(result).toContain('Fix the errors')
    expect(result).toContain('Proceed to next step')
  })

  it('generates output requirements from output node', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'output', title: 'Response', properties: { format: 'Markdown', tone: 'Professional', length: 'Concise' } }),
    ]
    const result = generatePrompt(nodes, [])
    expect(result).toContain('## Output Requirements')
    expect(result).toContain('Markdown')
    expect(result).toContain('Professional')
    expect(result).toContain('Concise')
  })

  it('excludes note nodes from prompt', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'note', title: 'Internal note', properties: { content: 'This should not appear' } }),
    ]
    const result = generatePrompt(nodes, [])
    expect(result).not.toContain('This should not appear')
  })

  it('composes full prompt from mixed node types', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'role', title: 'Orchestrator', properties: { persona: 'Code reviewer', expertise: 'TypeScript', constraints: '' } }),
      makeNode({ id: '2', type: 'step', title: 'Review', properties: { action: 'Review the diff', details: '', perspective: '' } }),
      makeNode({ id: '3', type: 'output', title: 'Report', properties: { format: 'Bullet points', tone: 'Direct', length: 'Short' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: '1', target: '2' },
      { id: 'e2', source: '2', target: '3' },
    ]
    const result = generatePrompt(nodes, edges)
    expect(result).toContain('## Role')
    expect(result).toContain('## Instructions')
    expect(result).toContain('## Output Requirements')
    const roleIdx = result.indexOf('## Role')
    const instrIdx = result.indexOf('## Instructions')
    const outIdx = result.indexOf('## Output Requirements')
    expect(roleIdx).toBeLessThan(instrIdx)
    expect(instrIdx).toBeLessThan(outIdx)
  })

  it('returns warning for cyclic workflows', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: '1', type: 'step', title: 'A', properties: { action: 'A', details: '', perspective: '' } }),
      makeNode({ id: '2', type: 'step', title: 'B', properties: { action: 'B', details: '', perspective: '' } }),
    ]
    const edges: WorkflowEdge[] = [
      { id: 'e1', source: '1', target: '2' },
      { id: 'e2', source: '2', target: '1' },
    ]
    const result = generatePrompt(nodes, edges)
    expect(result).toContain('Error')
  })
})
