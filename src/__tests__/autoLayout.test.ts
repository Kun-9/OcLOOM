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
  it('uses execution edges for layering while keeping orchestrator as root', () => {
    const nodes: WorkflowNode[] = [
      makeNode({ id: 'orch', type: 'orchestrator', properties: { mission: '', goal: '' } }),
      makeNode({ id: 'planner', type: 'role', title: 'Planner', properties: { persona: '', expertise: '', constraints: '' } }),
      makeNode({ id: 'step-1', type: 'step', title: 'Plan', properties: { action: '', details: '', perspective: '', expectedOutput: '' } }),
    ]

    const edges: WorkflowEdge[] = [
      { id: 'e1', source: 'orch', target: 'planner', kind: 'ownership' },
      { id: 'e2', source: 'planner', target: 'step-1', kind: 'execution' },
    ]

    const laidOut = autoLayout(nodes, edges, 'bfs')
    const orchestrator = laidOut.find((node) => node.id === 'orch')!
    const planner = laidOut.find((node) => node.id === 'planner')!
    const step = laidOut.find((node) => node.id === 'step-1')!

    expect(orchestrator.position.y).toBeLessThan(planner.position.y)
    expect(planner.position.y).toBeLessThan(step.position.y)
  })
})
