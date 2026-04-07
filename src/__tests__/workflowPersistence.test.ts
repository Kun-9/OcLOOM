import { describe, expect, it } from 'vitest'
import { isDefaultWorkflowSnapshot, buildImportedWorkflowSnapshot } from '../workflowPersistence'
import type { WorkflowSnapshotData } from '../types'

function createDefaultSnapshot(executionMode: WorkflowSnapshotData['executionMode']): WorkflowSnapshotData {
  return {
    workflowName: 'Untitled',
    nodeCounter: 0,
    executionMode,
    nodes: [],
    edges: [],
    mission: '',
    goal: '',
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

  it('does not treat snapshot with non-empty mission as default', () => {
    const snapshot = createDefaultSnapshot('claude-team')
    snapshot.mission = 'Build something'
    expect(isDefaultWorkflowSnapshot(snapshot)).toBe(false)
  })

  it('does not treat snapshot with non-empty goal as default', () => {
    const snapshot = createDefaultSnapshot('claude-team')
    snapshot.goal = 'Launch Q1'
    expect(isDefaultWorkflowSnapshot(snapshot)).toBe(false)
  })


  it('buildImportedWorkflowSnapshot preserves mission/goal from new format', () => {
    const newData = {
      workflowName: 'New Workflow',
      nodeCounter: 1,
      executionMode: 'claude-team',
      mission: 'New mission',
      goal: 'New goal',
      nodes: [
        {
          id: 'node-1',
          type: 'role',
          title: 'Dev',
          description: '',
          properties: { persona: '', expertise: '', constraints: '' },
          position: { x: 0, y: 100 },
        },
      ],
      edges: [],
    }

    const result = buildImportedWorkflowSnapshot(newData, 'new.ocloom.json', 'claude-team')
    expect(result).not.toBeNull()
    expect(result!.mission).toBe('New mission')
    expect(result!.goal).toBe('New goal')
  })

  it('buildImportedWorkflowSnapshot returns null for invalid data', () => {
    expect(buildImportedWorkflowSnapshot(null, 'test.json', 'claude-team')).toBeNull()
    expect(buildImportedWorkflowSnapshot('string', 'test.json', 'claude-team')).toBeNull()
  })
})
