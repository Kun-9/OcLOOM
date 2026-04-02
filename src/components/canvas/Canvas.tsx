import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Connection,
  type Node,
  type Edge,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useWorkflowStore } from '../../store/workflowStore'
import { OrchestratorNode } from '../nodes/OrchestratorNode'
import { RoleNode } from '../nodes/RoleNode'
import { ContextNode } from '../nodes/ContextNode'
import { StepNode } from '../nodes/StepNode'
import { DecisionNode } from '../nodes/DecisionNode'
import { OutputNode } from '../nodes/OutputNode'
import { NoteNode } from '../nodes/NoteNode'
import type { WorkflowNode, NodeType } from '../../types'

const nodeTypes: NodeTypes = {
  orchestrator: OrchestratorNode,
  role: RoleNode,
  context: ContextNode,
  step: StepNode,
  decision: DecisionNode,
  output: OutputNode,
  note: NoteNode,
}

function toFlowNodes(wfNodes: WorkflowNode[]): Node[] {
  return wfNodes.map((n) => ({
    id: n.id,
    type: n.type,
    position: n.position,
    data: {
      label: n.title,
      ...(n.properties as unknown as Record<string, unknown>),
    },
  }))
}

function toFlowEdges(wfEdges: { id: string; source: string; target: string; label?: string }[]): Edge[] {
  return wfEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    animated: true,
    style: { stroke: '#505058', strokeWidth: 2 },
  }))
}

function CanvasInner() {
  const storeNodes = useWorkflowStore((s) => s.nodes)
  const storeEdges = useWorkflowStore((s) => s.edges)
  const fitViewTrigger = useWorkflowStore((s) => s.fitViewTrigger)
  const { screenToFlowPosition, fitView } = useReactFlow()
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(toFlowNodes(storeNodes))
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toFlowEdges(storeEdges))

  // Sync store -> React Flow via React lifecycle
  useEffect(() => {
    setNodes(toFlowNodes(storeNodes))
  }, [storeNodes, setNodes])

  useEffect(() => {
    setEdges(toFlowEdges(storeEdges))
  }, [storeEdges, setEdges])

  // Fit view after layout (skip initial render: fitViewTrigger === 0)
  useEffect(() => {
    if (fitViewTrigger === 0) return
    setTimeout(() => fitView({ padding: 0.15, duration: 300 }), 50)
  }, [fitViewTrigger, fitView])

  // Use getState() for actions — no full-store subscription
  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        useWorkflowStore.getState().addEdge(params.source, params.target)
      }
    },
    []
  )

  const isValidConnection = useCallback((connection: Connection | Edge) => {
    if (connection.source === connection.target) return false
    const targetNode = useWorkflowStore.getState().nodes.find((n) => n.id === connection.target)
    if (targetNode?.type === 'orchestrator') return false
    return true
  }, [])

  const onNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      useWorkflowStore.getState().updateNodePosition(node.id, node.position)
    },
    []
  )

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => {
      useWorkflowStore.getState().selectNode(node.id)
    },
    []
  )

  const onPaneClick = useCallback(() => {
    useWorkflowStore.getState().selectNode(null)
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const type = event.dataTransfer.getData('application/promptflow-node') as NodeType
      if (!type) return

      const nodeWidth = 160
      const nodeHeight = 60

      const position = screenToFlowPosition({
        x: event.clientX - nodeWidth / 2,
        y: event.clientY - nodeHeight / 2,
      })

      useWorkflowStore.getState().addNode(type, position)
    },
    [screenToFlowPosition]
  )

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  // Keyboard shortcuts: R=Role, C=Context, S=Step, D=Decision, O=Output, N=Note
  // Press key → ghost follows mouse → click to place, Escape to cancel
  const containerRef = useRef<HTMLDivElement>(null)
  const [pendingNodeType, setPendingNodeType] = useState<NodeType | null>(null)
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  useEffect(() => {
    // Map both English and Korean (한글) keyboard layouts
    const keyMap: Record<string, NodeType> = {
      r: 'role', c: 'context', s: 'step', d: 'decision', o: 'output', n: 'note',
      ㄱ: 'role', ㅊ: 'context', ㄴ: 'step', ㅇ: 'decision', ㅐ: 'output', ㅜ: 'note',
    }
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape' || e.key === 'ㅂ') { setPendingNodeType(null); return }
      const type = keyMap[e.key.toLowerCase()] || keyMap[e.key]
      if (type) setPendingNodeType(type)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (pendingNodeType) setGhostPos({ x: e.clientX, y: e.clientY })
  }, [pendingNodeType])

  const GHOST_OFFSET_X = 75
  const GHOST_OFFSET_Y = 20

  const onCanvasClick = useCallback((e: React.MouseEvent) => {
    if (!pendingNodeType) return
    const position = screenToFlowPosition({
      x: e.clientX - GHOST_OFFSET_X,
      y: e.clientY - GHOST_OFFSET_Y,
    })
    useWorkflowStore.getState().addNode(pendingNodeType, position)
    setPendingNodeType(null)
  }, [pendingNodeType, screenToFlowPosition])

  const ghostConfig: Record<string, { tag: string; label: string; border: string; text: string; bg: string }> = {
    role: { tag: 'ROLE', label: 'Role', border: 'border-l-[--color-node-role]', text: 'text-[--color-node-role]', bg: '#1a1508' },
    context: { tag: 'CTX', label: 'Context', border: 'border-l-[--color-node-context]', text: 'text-[--color-node-context]', bg: '#0c1518' },
    step: { tag: 'STEP', label: 'Step', border: 'border-l-[--color-node-step]', text: 'text-[--color-node-step]', bg: '#0c1610' },
    decision: { tag: 'IF', label: 'Decision', border: 'border-l-[--color-node-decision]', text: 'text-[--color-node-decision]', bg: '#18160a' },
    output: { tag: 'OUT', label: 'Output', border: 'border-l-[--color-node-output]', text: 'text-[--color-node-output]', bg: '#14101a' },
    note: { tag: 'NOTE', label: 'Note', border: 'border-l-[--color-node-note]', text: 'text-[--color-node-note]', bg: '#141416' },
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full relative"
      onDrop={onDrop}
      onDragOver={onDragOver}
      onMouseMove={onMouseMove}
      onClick={onCanvasClick}
      style={{ cursor: pendingNodeType ? 'crosshair' : undefined }}
    >
      {/* Ghost node - mimics actual node appearance */}
      {pendingNodeType && (() => {
        const cfg = ghostConfig[pendingNodeType]
        return (
          <div
            className={`fixed pointer-events-none z-50 opacity-50 border border-[--color-border] border-l-2 ${cfg.border} rounded-sm px-3 py-2.5 min-w-[150px]`}
            style={{ left: ghostPos.x - GHOST_OFFSET_X, top: ghostPos.y - GHOST_OFFSET_Y, background: cfg.bg }}
          >
            <div className="flex items-center gap-2 mb-0.5">
              <span className={`text-[9px] font-mono font-semibold tracking-wider ${cfg.text}`}>{cfg.tag}</span>
              <span className="text-xs font-medium text-[--color-text-primary]">{cfg.label}</span>
            </div>
            <p className="text-[10px] text-[--color-text-muted]">Click to place · Esc cancel</p>
          </div>
        )
      })()}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        className="bg-[--color-surface]"
      >
        <Background color="#1e1e22" gap={20} />
        <Controls position="top-right" className="!bg-[--color-surface-raised] !border-[--color-border] !rounded-sm [&>button]:!bg-[--color-surface-raised] [&>button]:!border-[--color-border-subtle] [&>button]:!fill-[--color-text-muted] [&>button:hover]:!bg-[--color-surface-overlay]" />
        <MiniMap
          pannable
          zoomable
          position="bottom-right"
          maskColor="rgba(12, 12, 14, 0.85)"
          bgColor="#0c0c0e"
          nodeColor={(n) => {
            const colors: Record<string, string> = {
              orchestrator: '#e8364e', role: '#d4912a', context: '#2a9dba', step: '#3aa656', decision: '#c4a520', output: '#8a5ec4', note: '#555558',
            }
            return colors[n.type ?? ''] ?? '#555558'
          }}
          nodeStrokeWidth={0}
          style={{ bottom: 270, zIndex: 5 }}
          className="!bg-[#0c0c0e] !border-[--color-border-subtle] !rounded-sm"
        />
      </ReactFlow>
    </div>
  )
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
