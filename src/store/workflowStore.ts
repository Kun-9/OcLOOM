import { create } from 'zustand'
import { createDefaultProperties } from '../types'
import { autoLayout } from '../engine/autoLayout'
import type { LayoutMode } from '../engine/autoLayout'
import type { WorkflowNode, WorkflowEdge, NodeType, NodeProperties } from '../types'

interface WorkflowState {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  selectedNodeId: string | null
  workflowName: string
  nodeCounter: number
  fitViewTrigger: number
  layoutMode: LayoutMode

  addNode: (type: NodeType, position: { x: number; y: number }) => void
  removeNode: (id: string) => void
  updateNodePosition: (id: string, position: { x: number; y: number }) => void
  updateNodeTitle: (id: string, title: string) => void
  updateNodeProperties: (id: string, properties: NodeProperties) => void
  addEdge: (source: string, target: string) => void
  removeEdge: (id: string) => void
  selectNode: (id: string | null) => void
  setWorkflowName: (name: string) => void
  clearWorkflow: () => void
  loadWorkflow: (nodes: WorkflowNode[], edges: WorkflowEdge[], name: string) => void
  layoutNodes: () => void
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
  nodeCounter: 0,
  fitViewTrigger: 0,
  layoutMode: 'bfs' as LayoutMode,

  addNode: (type, position) =>
    set((state) => {
      if (type === 'orchestrator') return state // Can't add manually
      const counter = state.nodeCounter + 1
      return {
        nodeCounter: counter,
        nodes: [
          ...state.nodes,
          {
            id: `node-${counter}`,
            type,
            title: type.charAt(0).toUpperCase() + type.slice(1),
            description: '',
            properties: createDefaultProperties(type),
            position,
          },
        ],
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
      return { edges: [...state.edges, { id, source, target }] }
    }),

  removeEdge: (id) =>
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== id),
    })),

  selectNode: (id) => set({ selectedNodeId: id }),

  setWorkflowName: (name) => set({ workflowName: name }),

  clearWorkflow: () =>
    set({ nodes: [{ ...ORCHESTRATOR_NODE }], edges: [], selectedNodeId: null, workflowName: 'Untitled', nodeCounter: 0 }),

  loadWorkflow: (nodes, edges, name) =>
    set({
      nodes: nodes.some((n) => n.type === 'orchestrator') ? nodes : [{ ...ORCHESTRATOR_NODE }, ...nodes],
      edges,
      selectedNodeId: null,
      workflowName: name,
    }),

  layoutNodes: () =>
    set((state) => ({
      nodes: autoLayout(state.nodes, state.edges, state.layoutMode),
      fitViewTrigger: state.fitViewTrigger + 1,
      layoutMode: state.layoutMode === 'bfs' ? 'longest-path' : 'bfs',
    })),
}))
