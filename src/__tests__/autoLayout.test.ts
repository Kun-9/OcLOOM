import { describe, it, expect } from 'vitest'
import { autoLayout } from '../engine/autoLayout'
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

describe('autoLayout', () => {
  it('places root nodes at layer 0 and downstream nodes at deeper layers', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'planner', type: 'role', title: 'Planner', properties: { persona: '', expertise: '', constraints: '' } }),
      makeNode({ id: 'step-1', type: 'step', title: 'Plan', properties: { action: '', details: '', perspective: '', expectedOutput: '' } }),
    ]

    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'planner', target: 'step-1', kind: 'execution' },
    ]

    const laidOut = autoLayout(nodes, edges, 'bfs')
    const planner = laidOut.find((node) => node.id === 'planner')!
    const step = laidOut.find((node) => node.id === 'step-1')!

    expect(planner.position.y).toBeLessThan(step.position.y)
  })

  it('handles multiple root nodes (all at layer 0)', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'r1', type: 'role', title: 'Role1', properties: { persona: '', expertise: '', constraints: '' } }),
      makeNode({ id: 'r2', type: 'role', title: 'Role2', properties: { persona: '', expertise: '', constraints: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Step', properties: { action: '', details: '', perspective: '', expectedOutput: '' } }),
    ]

    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'r1', target: 's1', kind: 'execution' },
      { id: 'e2', source: 'r2', target: 's1', kind: 'execution' },
    ]

    const laidOut = autoLayout(nodes, edges, 'bfs')
    const role1 = laidOut.find((n) => n.id === 'r1')!
    const role2 = laidOut.find((n) => n.id === 'r2')!
    const step = laidOut.find((n) => n.id === 's1')!

    // Both roots at same layer
    expect(role1.position.y).toBe(role2.position.y)
    // Step below roots
    expect(role1.position.y).toBeLessThan(step.position.y)
  })

  it('longest-path mode places nodes at deepest required layer', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'r1', type: 'role', title: 'Planner', properties: { persona: '', expertise: '', constraints: '' } }),
      makeNode({ id: 's1', type: 'step', title: 'Plan', properties: { action: '', details: '', perspective: '', expectedOutput: '' } }),
      makeNode({ id: 's2', type: 'step', title: 'Execute', properties: { action: '', details: '', perspective: '', expectedOutput: '' } }),
    ]

    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'r1', target: 's1', kind: 'execution' },
      { id: 'e2', source: 's1', target: 's2', kind: 'execution' },
    ]

    const laidOut = autoLayout(nodes, edges, 'longest-path')
    const role = laidOut.find((n) => n.id === 'r1')!
    const step1 = laidOut.find((n) => n.id === 's1')!
    const step2 = laidOut.find((n) => n.id === 's2')!

    expect(role.position.y).toBeLessThan(step1.position.y)
    expect(step1.position.y).toBeLessThan(step2.position.y)
  })
})
