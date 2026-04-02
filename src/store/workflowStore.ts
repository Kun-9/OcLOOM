import { create } from 'zustand'
import { createDefaultProperties, inferWorkflowEdgeKind, normalizeWorkflowEdges } from '../types'
import { autoLayout } from '../engine/autoLayout'
import type { LayoutMode } from '../engine/autoLayout'
import type { WorkflowNode, WorkflowEdge, NodeType, NodeProperties, ExecutionMode } from '../types'

function createOwnershipEdge(roleId: string): WorkflowEdge {
  return {
    id: `edge-orchestrator-${roleId}`,
    source: 'orchestrator',
    target: roleId,
    kind: 'ownership',
  }
}

function ensureRoleOwnershipEdges(nodes: WorkflowNode[], edges: WorkflowEdge[]): WorkflowEdge[] {
  const roleIds = nodes.filter((node) => node.type === 'role').map((node) => node.id)
  const existingOwnershipTargets = new Set(
    edges
      .filter((edge) => edge.kind === 'ownership' && edge.source === 'orchestrator')
      .map((edge) => edge.target),
  )

  const missingOwnershipEdges = roleIds
    .filter((roleId) => !existingOwnershipTargets.has(roleId))
    .map((roleId) => createOwnershipEdge(roleId))

  return [...edges, ...missingOwnershipEdges]
}

interface WorkflowState {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  selectedNodeId: string | null
  workflowName: string
  showOwnershipEdges: boolean
  nodeCounter: number
  fitViewTrigger: number
  layoutTrigger: number
  layoutMode: LayoutMode

  addNode: (type: NodeType, position: { x: number; y: number }) => void
  removeNode: (id: string) => void
  updateNodePosition: (id: string, position: { x: number; y: number }) => void
  updateNodePositions: (positions: Array<{ id: string; position: { x: number; y: number } }>) => void
  updateNodeTitle: (id: string, title: string) => void
  updateNodeProperties: (id: string, properties: NodeProperties) => void
  addEdge: (source: string, target: string) => void
  removeEdge: (id: string) => void
  selectNode: (id: string | null) => void
  setWorkflowName: (name: string) => void
  setShowOwnershipEdges: (show: boolean) => void
  clearWorkflow: () => void
  loadWorkflow: (nodes: WorkflowNode[], edges: WorkflowEdge[], name: string) => void
  executionMode: ExecutionMode
  setExecutionMode: (mode: ExecutionMode) => void
  requestLayout: () => void
  layoutNodes: (nodeSizes?: Map<string, { width: number; height: number }>) => void
}

const ORCHESTRATOR_NODE: WorkflowNode = {
  id: 'orchestrator',
  type: 'orchestrator',
  title: 'Orchestrator',
  description: '',
  properties: { mission: '', goal: '' },
  position: { x: 300, y: 30 },
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  nodes: [{ ...ORCHESTRATOR_NODE }],
  edges: [],
  selectedNodeId: null,
  workflowName: 'Untitled',
  showOwnershipEdges: false,
  nodeCounter: 0,
  fitViewTrigger: 0,
  layoutTrigger: 0,
  layoutMode: 'bfs' as LayoutMode,
  executionMode: 'claude-team' as ExecutionMode,

  addNode: (type, position) =>
    set((state) => {
      if (type === 'orchestrator') return state // Can't add manually
      const counter = state.nodeCounter + 1
      const newNode: WorkflowNode = {
        id: `node-${counter}`,
        type,
        title: type.charAt(0).toUpperCase() + type.slice(1),
        description: '',
        properties: createDefaultProperties(type),
        position,
      }

      return {
        nodeCounter: counter,
        nodes: [...state.nodes, newNode],
        edges: type === 'role'
          ? ensureRoleOwnershipEdges([...state.nodes, newNode], state.edges)
          : state.edges,
      }
    }),

  removeNode: (id) =>
    set((state) => {
      if (state.nodes.find((n) => n.id === id)?.type === 'orchestrator') return state
      return {
        nodes: state.nodes.filter((n) => n.id !== id),
        edges: state.edges.filter((e) => e.source !== id && e.target !== id),
        selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
      }
    }),

  updateNodePosition: (id, position) =>
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, position } : n)),
    })),

  updateNodePositions: (positions) =>
    set((state) => {
      const positionMap = new Map(positions.map((item) => [item.id, item.position]))
      return {
        nodes: state.nodes.map((node) => {
          const nextPosition = positionMap.get(node.id)
          return nextPosition ? { ...node, position: nextPosition } : node
        }),
      }
    }),

  updateNodeTitle: (id, title) =>
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, title } : n)),
    })),

  updateNodeProperties: (id, properties) =>
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, properties } : n)),
    })),

  addEdge: (source, target) =>
    set((state) => {
      const id = `edge-${source}-${target}`
      if (state.edges.some((e) => e.id === id)) return state
      return {
        edges: [
          ...state.edges,
          {
            id,
            source,
            target,
            kind: inferWorkflowEdgeKind({ source, target }, state.nodes),
          },
        ],
      }
    }),

  removeEdge: (id) =>
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== id),
    })),

  selectNode: (id) => set({ selectedNodeId: id }),

  setWorkflowName: (name) => set({ workflowName: name }),

  setShowOwnershipEdges: (show) => set({ showOwnershipEdges: show }),

  clearWorkflow: () =>
    set({
      nodes: [{ ...ORCHESTRATOR_NODE }],
      edges: [],
      selectedNodeId: null,
      workflowName: 'Untitled',
      showOwnershipEdges: false,
      nodeCounter: 0,
    }),

  loadWorkflow: (nodes, edges, name) =>
    set(() => {
      const normalizedNodes = nodes.some((n) => n.type === 'orchestrator') ? nodes : [{ ...ORCHESTRATOR_NODE }, ...nodes]
      const normalizedEdges = ensureRoleOwnershipEdges(normalizedNodes, normalizeWorkflowEdges(edges, normalizedNodes))

      return {
        nodes: normalizedNodes,
        edges: normalizedEdges,
        selectedNodeId: null,
        workflowName: name,
      }
    }),

  setExecutionMode: (mode) => set({ executionMode: mode }),

  requestLayout: () =>
    set((state) => ({
      layoutTrigger: state.layoutTrigger + 1,
      layoutMode: state.layoutMode === 'bfs' ? 'longest-path' : 'bfs',
    })),

  layoutNodes: (nodeSizes) =>
    set((state) => ({
      nodes: autoLayout(state.nodes, state.edges, state.layoutMode, nodeSizes),
      fitViewTrigger: state.fitViewTrigger + 1,
    })),
}))
