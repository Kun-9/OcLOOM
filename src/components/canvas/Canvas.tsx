import { useCallback, useEffect, useRef } from 'react'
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
  const { screenToFlowPosition } = useReactFlow()
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(toFlowNodes(storeNodes))
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toFlowEdges(storeEdges))

  // Sync store -> React Flow via React lifecycle
  useEffect(() => {
    setNodes(toFlowNodes(storeNodes))
  }, [storeNodes, setNodes])

  useEffect(() => {
    setEdges(toFlowEdges(storeEdges))
  }, [storeEdges, setEdges])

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
  const containerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const keyMap: Record<string, NodeType> = {
      r: 'role', c: 'context', s: 'step', d: 'decision', o: 'output', n: 'note',
    }
    const handler = (e: KeyboardEvent) => {
      // Skip if typing in an input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const type = keyMap[e.key.toLowerCase()]
      if (!type) return

      // Place at viewport center
      const container = containerRef.current
      if (!container) return
      const rect = container.getBoundingClientRect()
      const position = screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      })
      useWorkflowStore.getState().addNode(type, position)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [screenToFlowPosition])

  return (
    <div ref={containerRef} className="h-full w-full" onDrop={onDrop} onDragOver={onDragOver}>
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
