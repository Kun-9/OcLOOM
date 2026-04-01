import { describe, it, expect, beforeEach } from 'vitest'
import { useWorkflowStore } from '../store/workflowStore'

describe('workflowStore', () => {
  beforeEach(() => {
    useWorkflowStore.setState({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      workflowName: 'Untitled',
    })
  })

  it('adds a node', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 100, y: 200 })
    const { nodes } = useWorkflowStore.getState()
    expect(nodes).toHaveLength(1)
    expect(nodes[0].type).toBe('role')
    expect(nodes[0].position).toEqual({ x: 100, y: 200 })
  })

  it('role node gets title Orchestrator', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes } = useWorkflowStore.getState()
    expect(nodes[0].title).toBe('Orchestrator')
  })

  it('enforces single role node per workflow', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('role', { x: 100, y: 0 })
    const { nodes } = useWorkflowStore.getState()
    expect(nodes.filter((n) => n.type === 'role')).toHaveLength(1)
  })

  it('removes a node and its connected edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })
    const { nodes, addEdge } = useWorkflowStore.getState()
    addEdge(nodes[0].id, nodes[1].id)

    const { removeNode } = useWorkflowStore.getState()
    removeNode(nodes[0].id)

    const state = useWorkflowStore.getState()
    expect(state.nodes).toHaveLength(1)
    expect(state.edges).toHaveLength(0)
  })

  it('updates node properties', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes, updateNodeProperties } = useWorkflowStore.getState()
    updateNodeProperties(nodes[0].id, { persona: 'Tester', expertise: '', constraints: '' })
    const updated = useWorkflowStore.getState().nodes[0]
    expect((updated.properties as any).persona).toBe('Tester')
  })

  it('adds and removes edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })
    const { nodes, addEdge } = useWorkflowStore.getState()
    addEdge(nodes[0].id, nodes[1].id)

    expect(useWorkflowStore.getState().edges).toHaveLength(1)

    const { removeEdge } = useWorkflowStore.getState()
    removeEdge(useWorkflowStore.getState().edges[0].id)
    expect(useWorkflowStore.getState().edges).toHaveLength(0)
  })

  it('selects and deselects nodes', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    const { nodes, selectNode } = useWorkflowStore.getState()
    selectNode(nodes[0].id)
    expect(useWorkflowStore.getState().selectedNodeId).toBe(nodes[0].id)

    useWorkflowStore.getState().selectNode(null)
    expect(useWorkflowStore.getState().selectedNodeId).toBeNull()
  })

  it('clears all nodes and edges', () => {
    const { addNode } = useWorkflowStore.getState()
    addNode('role', { x: 0, y: 0 })
    addNode('step', { x: 100, y: 0 })

    useWorkflowStore.getState().clearWorkflow()
    const state = useWorkflowStore.getState()
    expect(state.nodes).toHaveLength(0)
    expect(state.edges).toHaveLength(0)
  })
})
