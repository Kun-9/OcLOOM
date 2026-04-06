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
      history: [],
      selectedNodeId: null,
      selectedEdgeId: null,
      workflowName: 'Untitled',
      showOwnershipEdges: false,
      showNodeDetails: false,
      edgeStyle: 'smoothstep',
      nodeCounter: 0,
      fitViewTrigger: 0,
      layoutTrigger: 0,
      layoutMode: 'bfs',
      canUndo: false,
      isDirty: false,
      executionMode: 'claude-team',
    })
  })

  it('initial state has one orchestrator node', () => {
    const { nodes } = useWorkflowStore.getState()
    expect(nodes).toHaveLength(1)
    expect(nodes[0].type).toBe('orchestrator')
    expect(nodes[0].id).toBe('orchestrator')
    expect(useWorkflowStore.getState().showOwnershipEdges).toBe(false)
  })

  it('toggles ownership edge visibility state', () => {
    useWorkflowStore.getState().setShowOwnershipEdges(true)
    expect(useWorkflowStore.getState().showOwnershipEdges).toBe(true)

    useWorkflowStore.getState().setShowOwnershipEdges(false)
    expect(useWorkflowStore.getState().showOwnershipEdges).toBe(false)
  })

  it('adds a role node', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 100, y: 200 })
    const { nodes, edges, canUndo, isDirty } = useWorkflowStore.getState()
    const roleNodes = nodes.filter((n) => n.type === 'role')
    expect(roleNodes).toHaveLength(1)
    expect(roleNodes[0].position).toEqual({ x: 100, y: 200 })
    expect(edges.find((edge) => edge.source === 'orchestrator' && edge.target === roleNodes[0].id)?.kind).toBe('ownership')
    expect(canUndo).toBe(true)
    expect(isDirty).toBe(true)
  })

  it('allows multiple role nodes', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('role', { x: 100, y: 0 })
    addNode('role', { x: 200, y: 0 })
    const { nodes, edges } = useWorkflowStore.getState()
    expect(nodes.filter((n) => n.type === 'role')).toHaveLength(3)
    expect(edges.filter((edge) => edge.kind === 'ownership')).toHaveLength(3)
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
    expect((updated.properties as { persona: string }).persona).toBe('Tester')
  })

  it('adds and removes edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })
    const { nodes, addEdge } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')!
    const stepNode = nodes.find((n) => n.type === 'step')!
    addEdge(roleNode.id, stepNode.id)

    expect(useWorkflowStore.getState().edges).toHaveLength(2)
    expect(useWorkflowStore.getState().edges.find((edge) => edge.source === roleNode.id && edge.target === stepNode.id)?.kind).toBe('execution')

    const { removeEdge } = useWorkflowStore.getState()
    removeEdge(useWorkflowStore.getState().edges.find((edge) => edge.source === roleNode.id && edge.target === stepNode.id)!.id)
    expect(useWorkflowStore.getState().edges).toHaveLength(1)
  })

  it('creates orchestrator to role edges as ownership', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })

    const roleNode = useWorkflowStore.getState().nodes.find((n) => n.type === 'role')!
    useWorkflowStore.getState().addEdge('orchestrator', roleNode.id)

    expect(useWorkflowStore.getState().edges[0].kind).toBe('ownership')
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
    expect(state.canUndo).toBe(false)
    expect(state.history).toHaveLength(0)
    expect(state.isDirty).toBe(false)
  })

  it('replaceWorkflow restores nodeCounter and executionMode', () => {
    useWorkflowStore.getState().replaceWorkflow({
      nodes: [
        {
          id: 'orchestrator',
          type: 'orchestrator',
          title: 'Loaded Orchestrator',
          description: '',
          properties: { mission: '', goal: '' },
          position: { x: 300, y: 30 },
        },
        {
          id: 'node-7',
          type: 'role',
          title: 'Reviewer',
          description: '',
          properties: { persona: '', expertise: '', constraints: '' },
          position: { x: 0, y: 100 },
        },
      ],
      edges: [],
      workflowName: 'Restored',
      nodeCounter: 7,
      executionMode: 'sub-agent',
    }, { markDirty: false })

    const state = useWorkflowStore.getState()
    expect(state.workflowName).toBe('Restored')
    expect(state.nodeCounter).toBe(7)
    expect(state.executionMode).toBe('sub-agent')
    expect(state.isDirty).toBe(false)
    expect(state.edges.find((edge) => edge.source === 'orchestrator' && edge.target === 'node-7')?.kind).toBe('ownership')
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
    expect((state.nodes.find((n) => n.type === 'orchestrator')!.properties as { mission: string }).mission).toBe('Build API')
    expect(state.edges.find((edge) => edge.source === 'orchestrator' && edge.target === 'node-1')?.kind).toBe('ownership')
  })

  it('normalizes legacy orchestrator to role edges on load', () => {
    const externalNodes = [
      {
        id: 'orchestrator',
        type: 'orchestrator' as const,
        title: 'Orchestrator',
        description: '',
        properties: { mission: '', goal: '' },
        position: { x: 300, y: 30 },
      },
      {
        id: 'role-1',
        type: 'role' as const,
        title: 'Planner',
        description: '',
        properties: { persona: '', expertise: '', constraints: '' },
        position: { x: 0, y: 100 },
      },
      {
        id: 'step-1',
        type: 'step' as const,
        title: 'Plan',
        description: '',
        properties: { action: '', details: '', perspective: '', expectedOutput: '' },
        position: { x: 0, y: 200 },
      },
    ]

    useWorkflowStore.getState().loadWorkflow(
      externalNodes,
      [
        { id: 'edge-orchestrator-role-1', source: 'orchestrator', target: 'role-1' },
        { id: 'edge-role-1-step-1', source: 'role-1', target: 'step-1' },
      ],
      'Legacy',
    )

    const state = useWorkflowStore.getState()
    expect(state.edges.find((edge) => edge.target === 'role-1')?.kind).toBe('ownership')
    expect(state.edges.find((edge) => edge.target === 'step-1')?.kind).toBe('execution')
  })

  it('backfills missing ownership edges for loaded roles', () => {
    useWorkflowStore.getState().loadWorkflow(
      [
        {
          id: 'orchestrator',
          type: 'orchestrator' as const,
          title: 'Orchestrator',
          description: '',
          properties: { mission: '', goal: '' },
          position: { x: 300, y: 30 },
        },
        {
          id: 'role-2',
          type: 'role' as const,
          title: 'QA',
          description: '',
          properties: { persona: '', expertise: '', constraints: '' },
          position: { x: 0, y: 100 },
        },
      ],
      [],
      'Backfill',
    )

    expect(useWorkflowStore.getState().edges.find((edge) => edge.source === 'orchestrator' && edge.target === 'role-2')?.kind).toBe('ownership')
  })

  it('undoes graph mutations in reverse order', () => {
    const { addNode, addEdge, undo } = useWorkflowStore.getState()

    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })

    const { nodes } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')!
    const stepNode = nodes.find((n) => n.type === 'step')!

    addEdge(roleNode.id, stepNode.id)
    expect(useWorkflowStore.getState().canUndo).toBe(true)
    expect(useWorkflowStore.getState().edges).toHaveLength(2)

    undo()
    expect(useWorkflowStore.getState().edges).toHaveLength(1)
    expect(useWorkflowStore.getState().canUndo).toBe(true)

    undo()
    expect(useWorkflowStore.getState().nodes.find((n) => n.type === 'step')).toBeUndefined()
    expect(useWorkflowStore.getState().canUndo).toBe(true)

    undo()
    expect(useWorkflowStore.getState().nodes).toHaveLength(1)
    expect(useWorkflowStore.getState().canUndo).toBe(false)
  })

  it('resets undo history on loadWorkflow', () => {
    const { addNode, loadWorkflow } = useWorkflowStore.getState()

    addNode('role', { x: 0, y: 0 })
    expect(useWorkflowStore.getState().canUndo).toBe(true)

    loadWorkflow(
      [
        {
          id: 'orchestrator',
          type: 'orchestrator' as const,
          title: 'Loaded Orchestrator',
          description: '',
          properties: { mission: '', goal: '' },
          position: { x: 300, y: 30 },
        },
      ],
      [],
      'Loaded Workflow',
    )

    const state = useWorkflowStore.getState()
    expect(state.canUndo).toBe(false)
    expect(state.history).toHaveLength(0)
    expect(state.isDirty).toBe(false)
  })

  it('derives nodeCounter when loadWorkflow omits it', () => {
    useWorkflowStore.getState().loadWorkflow(
      [
        {
          id: 'orchestrator',
          type: 'orchestrator' as const,
          title: 'Loaded Orchestrator',
          description: '',
          properties: { mission: '', goal: '' },
          position: { x: 300, y: 30 },
        },
        {
          id: 'node-12',
          type: 'step' as const,
          title: 'Loaded Step',
          description: '',
          properties: { action: '', details: '', perspective: '', expectedOutput: '' },
          position: { x: 0, y: 100 },
        },
      ],
      [],
      'Loaded Workflow',
    )

    const state = useWorkflowStore.getState()
    expect(state.nodeCounter).toBe(12)
    expect(state.isDirty).toBe(false)
  })
})
