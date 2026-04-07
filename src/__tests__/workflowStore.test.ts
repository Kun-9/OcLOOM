import { describe, it, expect, beforeEach } from 'vitest'
import { useWorkflowStore } from '../store/workflowStore'

describe('workflowStore', () => {
  beforeEach(() => {
    useWorkflowStore.setState({
      nodes: [],
      edges: [],
      history: [],
      selectedNodeId: null,
      selectedEdgeId: null,
      workflowName: 'Untitled',
      mission: '',
      goal: '',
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

  it('initial state has no nodes and empty mission/goal', () => {
    const state = useWorkflowStore.getState()
    expect(state.nodes).toHaveLength(0)
    expect(state.mission).toBe('')
    expect(state.goal).toBe('')
  })

  it('setMission updates mission with undo support', () => {
    useWorkflowStore.getState().setMission('Build a chatbot')
    expect(useWorkflowStore.getState().mission).toBe('Build a chatbot')
    expect(useWorkflowStore.getState().canUndo).toBe(true)
    expect(useWorkflowStore.getState().isDirty).toBe(true)
  })

  it('setGoal updates goal with undo support', () => {
    useWorkflowStore.getState().setGoal('Launch by Q1')
    expect(useWorkflowStore.getState().goal).toBe('Launch by Q1')
    expect(useWorkflowStore.getState().canUndo).toBe(true)
  })

  it('adds a role node', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 100, y: 200 })
    const { nodes, edges, canUndo, isDirty } = useWorkflowStore.getState()
    const roleNodes = nodes.filter((n) => n.type === 'role')
    expect(roleNodes).toHaveLength(1)
    expect(roleNodes[0].position).toEqual({ x: 100, y: 200 })
    // ownership 엣지 없음
    expect(edges.filter((e) => e.kind === 'execution' || e.kind === undefined)).toHaveLength(0)
    expect(canUndo).toBe(true)
    expect(isDirty).toBe(true)
  })

  it('allows multiple role nodes without ownership edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('role', { x: 100, y: 0 })
    addNode('role', { x: 200, y: 0 })
    const { nodes, edges } = useWorkflowStore.getState()
    expect(nodes.filter((n) => n.type === 'role')).toHaveLength(3)
    expect(edges).toHaveLength(0)
  })

  it('role node gets title Role', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes } = useWorkflowStore.getState()
    const roleNode = nodes.find((n) => n.type === 'role')
    expect(roleNode?.title).toBe('Role')
  })

  it('removes a node and its connected edges', () => {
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

    expect(useWorkflowStore.getState().edges).toHaveLength(1)
    expect(useWorkflowStore.getState().edges.find((edge) => edge.source === roleNode.id && edge.target === stepNode.id)?.kind).toBe('execution')

    const { removeEdge } = useWorkflowStore.getState()
    removeEdge(useWorkflowStore.getState().edges.find((edge) => edge.source === roleNode.id && edge.target === stepNode.id)!.id)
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

  it('clearWorkflow resets to empty state with empty mission/goal', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })
    useWorkflowStore.getState().setMission('Test mission')

    useWorkflowStore.getState().clearWorkflow()
    const state = useWorkflowStore.getState()
    expect(state.nodes).toHaveLength(0)
    expect(state.edges).toHaveLength(0)
    expect(state.mission).toBe('')
    expect(state.goal).toBe('')
    expect(state.canUndo).toBe(false)
    expect(state.history).toHaveLength(0)
    expect(state.isDirty).toBe(false)
  })

  it('replaceWorkflow restores nodeCounter, executionMode, mission, goal', () => {
    useWorkflowStore.getState().replaceWorkflow({
      nodes: [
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
      mission: 'Build API',
      goal: 'Launch Q1',
    }, { markDirty: false })

    const state = useWorkflowStore.getState()
    expect(state.workflowName).toBe('Restored')
    expect(state.nodeCounter).toBe(7)
    expect(state.executionMode).toBe('sub-agent')
    expect(state.mission).toBe('Build API')
    expect(state.goal).toBe('Launch Q1')
    expect(state.isDirty).toBe(false)
    // ownership 엣지 없음
    expect(state.edges.filter((e) => e.kind === ('ownership' as never))).toHaveLength(0)
  })


  it('loadWorkflow preserves current mission/goal', () => {
    useWorkflowStore.getState().setMission('Existing mission')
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
    expect(state.nodes.find((n) => n.type === 'step')).toBeDefined()
    // loadWorkflow는 현재 mission/goal 상태 유지
    expect(state.mission).toBe('Existing mission')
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
    expect(useWorkflowStore.getState().edges).toHaveLength(1)

    undo()
    expect(useWorkflowStore.getState().edges).toHaveLength(0)
    expect(useWorkflowStore.getState().canUndo).toBe(true)

    undo()
    expect(useWorkflowStore.getState().nodes.find((n) => n.type === 'step')).toBeUndefined()
    expect(useWorkflowStore.getState().canUndo).toBe(true)

    undo()
    expect(useWorkflowStore.getState().nodes).toHaveLength(0)
    expect(useWorkflowStore.getState().canUndo).toBe(false)
  })

  it('resets undo history on loadWorkflow', () => {
    const { addNode, loadWorkflow } = useWorkflowStore.getState()

    addNode('role', { x: 0, y: 0 })
    expect(useWorkflowStore.getState().canUndo).toBe(true)

    loadWorkflow([], [], 'Loaded Workflow')

    const state = useWorkflowStore.getState()
    expect(state.canUndo).toBe(false)
    expect(state.history).toHaveLength(0)
    expect(state.isDirty).toBe(false)
  })

  it('derives nodeCounter when loadWorkflow omits it', () => {
    useWorkflowStore.getState().loadWorkflow(
      [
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
