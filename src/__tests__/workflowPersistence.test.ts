import { describe, expect, it } from 'vitest'
import { isDefaultWorkflowSnapshot } from '../workflowPersistence'
import type { WorkflowSnapshotData } from '../types'

function createDefaultSnapshot(executionMode: WorkflowSnapshotData['executionMode']): WorkflowSnapshotData {
  return {
    workflowName: 'Untitled',
    nodeCounter: 0,
    executionMode,
    nodes: [
      {
        id: 'orchestrator',
        type: 'orchestrator',
        title: 'Orchestrator',
        description: '',
        properties: { mission: '', goal: '' },
        position: { x: 300, y: 30 },
      },
    ],
    edges: [],
  }
}

describe('workflowPersistence', () => {
  it('treats an empty canvas as default regardless of execution mode', () => {
    expect(isDefaultWorkflowSnapshot(createDefaultSnapshot('claude-team'))).toBe(true)
    expect(isDefaultWorkflowSnapshot(createDefaultSnapshot('sub-agent'))).toBe(true)
  })

  it('does not treat non-empty canvas as default', () => {
    const snapshot = createDefaultSnapshot('sub-agent')
    snapshot.nodes.push({
      id: 'node-1',
      type: 'step',
      title: 'Step',
      description: '',
      properties: { action: '', details: '', perspective: '', expectedOutput: '' },
      position: { x: 0, y: 100 },
    })
    snapshot.nodeCounter = 1

    expect(isDefaultWorkflowSnapshot(snapshot)).toBe(false)
  })
})
