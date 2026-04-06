import { create } from 'zustand'
import { createDefaultProperties, inferWorkflowEdgeKind, normalizeWorkflowEdges } from '../types'
import { autoLayout } from '../engine/autoLayout'
import { deriveNodeCounter } from '../workflowPersistence'
import type { LayoutMode } from '../engine/autoLayout'
import type { WorkflowNode, WorkflowEdge, WorkflowEdgeKind, NodeType, NodeProperties, ExecutionMode, EdgeStyle, WorkflowSnapshotData } from '../types'

interface WorkflowSnapshot {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  selectedNodeId: string | null
  workflowName: string
  nodeCounter: number
  executionMode: ExecutionMode
}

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
  history: WorkflowSnapshot[]
  selectedNodeId: string | null
  selectedEdgeId: string | null
  workflowName: string
  showOwnershipEdges: boolean
  showNodeDetails: boolean
  edgeStyle: EdgeStyle
  nodeCounter: number
  fitViewTrigger: number
  layoutTrigger: number
  layoutMode: LayoutMode
  canUndo: boolean
  isDirty: boolean

  addNode: (type: NodeType, position: { x: number; y: number }) => void
  removeNode: (id: string) => void
  updateNodePosition: (id: string, position: { x: number; y: number }) => void
  updateNodePositions: (positions: Array<{ id: string; position: { x: number; y: number } }>) => void
  updateNodeTitle: (id: string, title: string) => void
  updateNodeProperties: (id: string, properties: NodeProperties) => void
  addEdge: (source: string, target: string, kind?: WorkflowEdgeKind) => void
  removeEdge: (id: string) => void
  updateEdgeProperties: (id: string, props: Partial<Pick<WorkflowEdge, 'maxIterations' | 'label'>>) => void
  selectNode: (id: string | null) => void
  selectEdge: (id: string | null) => void
  setWorkflowName: (name: string) => void
  setShowOwnershipEdges: (show: boolean) => void
  setShowNodeDetails: (show: boolean) => void
  setEdgeStyle: (style: EdgeStyle) => void
  clearWorkflow: () => void
  markClean: () => void
  replaceWorkflow: (snapshot: WorkflowSnapshotData, options?: { markDirty?: boolean }) => void
  loadWorkflow: (nodes: WorkflowNode[], edges: WorkflowEdge[], name: string) => void
  executionMode: ExecutionMode
  setExecutionMode: (mode: ExecutionMode) => void
  requestLayout: () => void
  layoutNodes: (nodeSizes?: Map<string, { width: number; height: number }>) => void
  undo: () => void
}

const ORCHESTRATOR_NODE: WorkflowNode = {
  id: 'orchestrator',
  type: 'orchestrator',
  title: 'Orchestrator',
  description: '',
  properties: { mission: '', goal: '' },
  position: { x: 300, y: 30 },
}

function createSnapshot(state: WorkflowState): WorkflowSnapshot {
  return {
    nodes: state.nodes.map((node) => ({
      ...node,
      position: { ...node.position },
      properties: { ...node.properties },
    })),
    edges: state.edges.map((edge) => ({ ...edge })),
    selectedNodeId: state.selectedNodeId,
    workflowName: state.workflowName,
    nodeCounter: state.nodeCounter,
    executionMode: state.executionMode,
  }
}

function normalizeSnapshot(snapshot: WorkflowSnapshotData): WorkflowSnapshotData {
  const normalizedNodes = snapshot.nodes.some((node) => node.type === 'orchestrator')
    ? snapshot.nodes.map((node) => ({
        ...node,
        position: { ...node.position },
        properties: { ...node.properties },
      }))
    : [{ ...ORCHESTRATOR_NODE }, ...snapshot.nodes.map((node) => ({
        ...node,
        position: { ...node.position },
        properties: { ...node.properties },
      }))]

  const normalizedEdges = ensureRoleOwnershipEdges(
    normalizedNodes,
    normalizeWorkflowEdges(snapshot.edges.map((edge) => ({ ...edge })), normalizedNodes),
  )

  return {
    nodes: normalizedNodes,
    edges: normalizedEdges,
    workflowName: snapshot.workflowName,
    nodeCounter: snapshot.nodeCounter,
    executionMode: snapshot.executionMode,
  }
}

function createReplacementState(
  snapshot: WorkflowSnapshotData,
  options?: { markDirty?: boolean },
): Partial<WorkflowState> {
  const normalizedSnapshot = normalizeSnapshot(snapshot)

  return {
    nodes: normalizedSnapshot.nodes,
    edges: normalizedSnapshot.edges,
    history: [],
    selectedNodeId: null,
    selectedEdgeId: null,
    workflowName: normalizedSnapshot.workflowName,
    nodeCounter: normalizedSnapshot.nodeCounter,
    executionMode: normalizedSnapshot.executionMode,
    canUndo: false,
    isDirty: options?.markDirty !== false,
  }
}

function withHistory(
  state: WorkflowState,
  update: Partial<WorkflowState> | WorkflowState,
): Partial<WorkflowState> | WorkflowState {
  if (update === state) {
    return state
  }

  return {
    ...update,
    history: [...state.history, createSnapshot(state)],
    canUndo: true,
    isDirty: true,
  }
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  nodes: [{ ...ORCHESTRATOR_NODE }],
  edges: [],
  history: [],
  selectedNodeId: null,
  selectedEdgeId: null,
  workflowName: 'Untitled',
  showOwnershipEdges: false,
  showNodeDetails: false,
  edgeStyle: 'smoothstep' as EdgeStyle,
  nodeCounter: 0,
  fitViewTrigger: 0,
  layoutTrigger: 0,
  layoutMode: 'bfs' as LayoutMode,
  canUndo: false,
  isDirty: false,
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

      return withHistory(state, {
        nodeCounter: counter,
        nodes: [...state.nodes, newNode],
        edges: type === 'role'
          ? ensureRoleOwnershipEdges([...state.nodes, newNode], state.edges)
          : state.edges,
      })
    }),

  removeNode: (id) =>
    set((state) => {
      if (state.nodes.find((n) => n.id === id)?.type === 'orchestrator') return state
      return withHistory(state, {
        nodes: state.nodes.filter((n) => n.id !== id),
        edges: state.edges.filter((e) => e.source !== id && e.target !== id),
        selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
      })
    }),

  updateNodePosition: (id, position) =>
    set((state) => withHistory(state, {
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, position } : n)),
    })),

  updateNodePositions: (positions) =>
    set((state) => {
      const positionMap = new Map(positions.map((item) => [item.id, item.position]))
      return withHistory(state, {
        nodes: state.nodes.map((node) => {
          const nextPosition = positionMap.get(node.id)
          return nextPosition ? { ...node, position: nextPosition } : node
        }),
      })
    }),

  updateNodeTitle: (id, title) =>
    set((state) => withHistory(state, {
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, title } : n)),
    })),

  updateNodeProperties: (id, properties) =>
    set((state) => withHistory(state, {
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, properties } : n)),
    })),

  addEdge: (source, target, kindOverride) =>
    set((state) => {
      const id = `edge-${source}-${target}`
      if (state.edges.some((e) => e.id === id)) return state
      const kind = kindOverride ?? inferWorkflowEdgeKind({ source, target }, state.nodes)
      const newEdge: WorkflowEdge = { id, source, target, kind }
      if (kind === 'feedback') newEdge.maxIterations = 3
      return withHistory(state, {
        edges: [...state.edges, newEdge],
      })
    }),

  removeEdge: (id) =>
    set((state) => withHistory(state, {
      edges: state.edges.filter((e) => e.id !== id),
      selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
    })),

  updateEdgeProperties: (id, props) =>
    set((state) => withHistory(state, {
      edges: state.edges.map((e) => (e.id === id ? { ...e, ...props } : e)),
    })),

  selectNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),

  selectEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),

  setWorkflowName: (name) =>
    set((state) => withHistory(state, { workflowName: name })),

  setShowOwnershipEdges: (show) => set({ showOwnershipEdges: show }),

  setShowNodeDetails: (show) => set({ showNodeDetails: show }),

  setEdgeStyle: (style) => set({ edgeStyle: style }),

  clearWorkflow: () =>
    set({
      nodes: [{ ...ORCHESTRATOR_NODE }],
      edges: [],
      history: [],
      selectedNodeId: null,
      selectedEdgeId: null,
      workflowName: 'Untitled',
      showOwnershipEdges: false,
      nodeCounter: 0,
      canUndo: false,
      isDirty: false,
    }),

  markClean: () => set({ isDirty: false }),

  replaceWorkflow: (snapshot, options) =>
    set(() => createReplacementState(snapshot, options)),

  loadWorkflow: (nodes, edges, name) =>
    set((state) => createReplacementState({
      nodes,
      edges,
      workflowName: name,
      nodeCounter: deriveNodeCounter(nodes, state.nodeCounter),
      executionMode: state.executionMode,
    }, { markDirty: false })),

  setExecutionMode: (mode) =>
    set((state) => {
      if (state.executionMode === mode) return state
      return withHistory(state, { executionMode: mode })
    }),

  requestLayout: () =>
    set((state) => ({
      layoutTrigger: state.layoutTrigger + 1,
      layoutMode: state.layoutMode === 'bfs' ? 'longest-path' : 'bfs',
    })),

  layoutNodes: (nodeSizes) =>
    set((state) => withHistory(state, {
      nodes: autoLayout(state.nodes, state.edges, state.layoutMode, nodeSizes),
      fitViewTrigger: state.fitViewTrigger + 1,
    })),

  undo: () =>
    set((state) => {
      const previous = state.history[state.history.length - 1]

      if (!previous) {
        return state
      }

      const nextHistory = state.history.slice(0, -1)

      return {
        ...previous,
        selectedEdgeId: null,
        history: nextHistory,
        canUndo: nextHistory.length > 0,
        isDirty: state.isDirty,
      }
    }),
}))
