import { useCallback, useEffect, useRef } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Connection,
  type Node,
  type Edge,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useWorkflowStore } from '../../store/workflowStore'
import { InputNode } from '../nodes/InputNode'
import { ProcessNode } from '../nodes/ProcessNode'
import { DecisionNode } from '../nodes/DecisionNode'
import { OutputNode } from '../nodes/OutputNode'
import { NoteNode } from '../nodes/NoteNode'
import type { WorkflowNode, NodeType } from '../../types'

const nodeTypes: NodeTypes = {
  input: InputNode,
  process: ProcessNode,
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
    style: { stroke: '#6b7280' },
  }))
}

export function Canvas() {
  const store = useWorkflowStore()
  const [nodes, setNodes, onNodesChange] = useNodesState(toFlowNodes(store.nodes))
  const [edges, setEdges, onEdgesChange] = useEdgesState(toFlowEdges(store.edges))

  // Sync store -> React Flow
  const storeRef = useRef(store)
  storeRef.current = store

  useEffect(() => {
    const unsub = useWorkflowStore.subscribe((state) => {
      setNodes(toFlowNodes(state.nodes))
      setEdges(toFlowEdges(state.edges))
    })
    return unsub
  }, [setNodes, setEdges])

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        storeRef.current.addEdge(params.source, params.target)
      }
    },
    []
  )

  const onNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      storeRef.current.updateNodePosition(node.id, node.position)
    },
    []
  )

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => {
      storeRef.current.selectNode(node.id)
    },
    []
  )

  const onPaneClick = useCallback(() => {
    storeRef.current.selectNode(null)
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const type = event.dataTransfer.getData('application/promptflow-node') as NodeType
      if (!type) return

      const reactFlowBounds = (event.target as HTMLElement).closest('.react-flow')?.getBoundingClientRect()
      if (!reactFlowBounds) return

      const position = {
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      }

      storeRef.current.addNode(type, position)
    },
    []
  )

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  return (
    <div className="h-full w-full" onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        className="bg-gray-950"
      >
        <Background color="#374151" gap={20} />
        <Controls className="!bg-gray-800 !border-gray-700 [&>button]:!bg-gray-800 [&>button]:!border-gray-700 [&>button]:!fill-gray-300 [&>button:hover]:!bg-gray-700" />
        <MiniMap
          nodeColor={(n) => {
            const colors: Record<string, string> = {
              input: '#3b82f6', process: '#22c55e', decision: '#eab308', output: '#a855f7', note: '#6b7280',
            }
            return colors[n.type ?? ''] ?? '#6b7280'
          }}
          className="!bg-gray-900 !border-gray-700"
        />
      </ReactFlow>
    </div>
  )
}
