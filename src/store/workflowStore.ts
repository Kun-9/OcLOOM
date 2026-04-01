import { create } from 'zustand'
import { createDefaultProperties } from '../types'
import type { WorkflowNode, WorkflowEdge, NodeType, NodeProperties } from '../types'

interface WorkflowState {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  selectedNodeId: string | null
  workflowName: string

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
}

let nodeCounter = 0

export const useWorkflowStore = create<WorkflowState>((set) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  workflowName: 'Untitled',

  addNode: (type, position) =>
    set((state) => {
      // Enforce single Role node per workflow
      if (type === 'role' && state.nodes.some((n) => n.type === 'role')) {
        return state // Don't add another role node
      }
      return {
        nodes: [
          ...state.nodes,
          {
            id: `node-${++nodeCounter}`,
            type,
            title: type === 'role' ? 'Orchestrator' : type.charAt(0).toUpperCase() + type.slice(1),
            description: '',
            properties: createDefaultProperties(type),
            position,
          },
        ],
      }
    }),

  removeNode: (id) =>
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      edges: state.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    })),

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
    set((state) => ({
      edges: [
        ...state.edges,
        { id: `edge-${source}-${target}`, source, target },
      ],
    })),

  removeEdge: (id) =>
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== id),
    })),

  selectNode: (id) => set({ selectedNodeId: id }),

  setWorkflowName: (name) => set({ workflowName: name }),

  clearWorkflow: () =>
    set({ nodes: [], edges: [], selectedNodeId: null, workflowName: 'Untitled' }),

  loadWorkflow: (nodes, edges, name) =>
    set({ nodes, edges, selectedNodeId: null, workflowName: name }),
}))
