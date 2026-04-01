import { describe, it, expect, beforeEach } from 'vitest'
import { useWorkflowStore } from '../store/workflowStore'

describe('workflowStore', () => {
  beforeEach(() => {
    useWorkflowStore.setState({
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
      selectedNodeId: null,
      workflowName: 'Untitled',
      nodeCounter: 0,
    })
  })

  it('initial state has one orchestrator node', () => {
    const { nodes } = useWorkflowStore.getState()
    expect(nodes).toHaveLength(1)
    expect(nodes[0].type).toBe('orchestrator')
    expect(nodes[0].id).toBe('orchestrator')
  })

  it('adds a role node', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 100, y: 200 })
    const { nodes } = useWorkflowStore.getState()
    const roleNodes = nodes.filter((n) => n.type === 'role')
    expect(roleNodes).toHaveLength(1)
    expect(roleNodes[0].position).toEqual({ x: 100, y: 200 })
  })

  it('allows multiple role nodes', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('role', { x: 100, y: 0 })
    addNode('role', { x: 200, y: 0 })
    const { nodes } = useWorkflowStore.getState()
    expect(nodes.filter((n) => n.type === 'role')).toHaveLength(3)
  })

  it('role node gets title Role', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')
    expect(roleNode?.title).toBe('Role')
  })

  it('cannot add orchestrator node manually', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('orchestrator', { x: 0, y: 0 })
    const { nodes } = useWorkflowStore.getState()
    expect(nodes.filter((n) => n.type === 'orchestrator')).toHaveLength(1)
  })

  it('prevents orchestrator deletion', () => {
    const { removeNode, nodes } = useWorkflowStore.getState()
    const orchestratorId = nodes.find((n) => n.type === 'orchestrator')!.id
    removeNode(orchestratorId)
    const state = useWorkflowStore.getState()
    expect(state.nodes.find((n) => n.type === 'orchestrator')).toBeDefined()
  })

  it('removes a non-orchestrator node and its connected edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })
    const { nodes, addEdge } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')!
    const stepNode = nodes.find((n) => n.type === 'step')!
    addEdge(roleNode.id, stepNode.id)

    const { removeNode } = useWorkflowStore.getState()
    removeNode(roleNode.id)

    const state = useWorkflowStore.getState()
    expect(state.nodes.find((n) => n.type === 'role')).toBeUndefined()
    expect(state.edges).toHaveLength(0)
  })

  it('updates node properties', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes, updateNodeProperties } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')!
    updateNodeProperties(roleNode.id, { persona: 'Tester', expertise: '', constraints: '' })
    const updated = useWorkflowStore.getState().nodes.find((n) => n.type === 'role')!
    expect((updated.properties as any).persona).toBe('Tester')
  })

  it('adds and removes edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })
    const { nodes, addEdge } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')!
    const stepNode = nodes.find((n) => n.type === 'step')!
    addEdge(roleNode.id, stepNode.id)

    expect(useWorkflowStore.getState().edges).toHaveLength(1)

    const { removeEdge } = useWorkflowStore.getState()
    removeEdge(useWorkflowStore.getState().edges[0].id)
    expect(useWorkflowStore.getState().edges).toHaveLength(0)
  })

  it('selects and deselects nodes', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes, selectNode } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')!
    selectNode(roleNode.id)
    expect(useWorkflowStore.getState().selectedNodeId).toBe(roleNode.id)

    useWorkflowStore.getState().selectNode(null)
    expect(useWorkflowStore.getState().selectedNodeId).toBeNull()
  })

  it('clearWorkflow keeps orchestrator node', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })

    useWorkflowStore.getState().clearWorkflow()
    const state = useWorkflowStore.getState()
    expect(state.nodes).toHaveLength(1)
    expect(state.nodes[0].type).toBe('orchestrator')
    expect(state.edges).toHaveLength(0)
  })

  it('loadWorkflow adds orchestrator if missing', () => {
    const externalNodes = [
      {
        id: 'node-1',
        type: 'step' as const,
        title: 'Step',
        description: '',
        properties: { action: '', details: '', perspective: '', expectedOutput: '' },
        position: { x: 0, y: 0 },
      },
    ]
    useWorkflowStore.getState().loadWorkflow(externalNodes, [], 'Loaded')
    const state = useWorkflowStore.getState()
    expect(state.nodes.find((n) => n.type === 'orchestrator')).toBeDefined()
    expect(state.nodes.find((n) => n.type === 'step')).toBeDefined()
  })

  it('loadWorkflow keeps existing orchestrator', () => {
    const externalNodes = [
      {
        id: 'orchestrator',
        type: 'orchestrator' as const,
        title: 'My Mission',
        description: '',
        properties: { mission: 'Build API', goal: 'Launch Q1' },
        position: { x: 300, y: 30 },
      },
      {
        id: 'node-1',
        type: 'role' as const,
        title: 'Dev',
        description: '',
        properties: { persona: '', expertise: '', constraints: '' },
        position: { x: 0, y: 100 },
      },
    ]
    useWorkflowStore.getState().loadWorkflow(externalNodes, [], 'Loaded')
    const state = useWorkflowStore.getState()
    expect(state.nodes.filter((n) => n.type === 'orchestrator')).toHaveLength(1)
    expect((state.nodes.find((n) => n.type === 'orchestrator')!.properties as any).mission).toBe('Build API')
  })
})
