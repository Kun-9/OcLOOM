import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  PanOnScrollMode,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ConnectionLineType,
  type Connection,
  type Node,
  type Edge,
  type NodeTypes,
  type EdgeTypes,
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
import { FeedbackEdge } from './FeedbackEdge'
import { topologicalSort } from '../../engine/topologicalSort'
import type { WorkflowNode, WorkflowEdge, NodeType, EdgeStyle } from '../../types'

const nodeTypes: NodeTypes = {
  orchestrator: OrchestratorNode,
  role: RoleNode,
  context: ContextNode,
  step: StepNode,
  decision: DecisionNode,
  output: OutputNode,
  note: NoteNode,
}

const edgeTypes: EdgeTypes = {
  feedback: FeedbackEdge,
}

type AltDragStartFn = (nodeId: string, clientX: number, clientY: number) => void

function toFlowNodes(wfNodes: WorkflowNode[], showNodeDetails: boolean, isAltDown: boolean, onAltDragStart: AltDragStartFn): Node[] {
  return wfNodes.map((n) => ({
    id: n.id,
    type: n.type,
    position: n.position,
    data: {
      label: n.title,
      showNodeDetails,
      isAltDown,
      onAltDragStart,
      ...(n.properties as unknown as Record<string, unknown>),
    },
  }))
}

function toFlowEdges(wfEdges: WorkflowEdge[], edgeStyle: EdgeStyle, selectedEdgeId: string | null): Edge[] {
  const flowType = edgeStyle === 'bezier' ? undefined : edgeStyle
  // smoothstep/step 라우팅에서 노드 경계 이격 거리
  const pathOptions = (edgeStyle === 'smoothstep' || edgeStyle === 'step')
    ? { offset: 40, borderRadius: edgeStyle === 'smoothstep' ? 8 : 0 }
    : undefined
  return wfEdges.map((e) => {
    const selected = e.id === selectedEdgeId
    if (e.kind === 'feedback') {
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'feedback',
        selected,
        label: `×${e.maxIterations ?? 3}`,
        data: { maxIterations: e.maxIterations ?? 3, edgeStyle },
        animated: false,
        style: {
          stroke: selected ? '#d4b530' : '#a89320',
          strokeWidth: selected ? 2.5 : 2,
          strokeDasharray: '6 3',
        },
      }
    }
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      type: flowType,
      selected,
      ...(pathOptions && { pathOptions }),
      label: e.label,
      animated: e.kind !== 'ownership',
      style: e.kind === 'ownership'
        ? {
            stroke: selected ? '#9090a0' : '#6a6a72',
            strokeWidth: selected ? 1.5 : 1,
            strokeOpacity: selected ? 0.6 : 0.3,
            strokeDasharray: '5 4',
          }
        : {
            stroke: selected ? '#8888cc' : '#505058',
            strokeWidth: selected ? 2.5 : 2,
          },
    }
  })
}

function getClientPosition(event: MouseEvent | TouchEvent | React.MouseEvent | null): { x: number; y: number } | null {
  if (!event) return null

  if ('touches' in event) {
    const touch = event.touches[0] ?? event.changedTouches[0]
    return touch ? { x: touch.clientX, y: touch.clientY } : null
  }

  return { x: event.clientX, y: event.clientY }
}

/** 엣지 추가 시 사이클 발생 여부를 확인하여 feedback kind 자동 결정 */
function resolveEdgeKind(source: string, target: string): 'feedback' | undefined {
  const { nodes: storeNodes, edges: storeEdges } = useWorkflowStore.getState()
  const dagEdges = storeEdges
    .filter((e) => e.kind !== 'feedback' && e.kind !== 'ownership')
    .map((e) => ({ source: e.source, target: e.target }))
  dagEdges.push({ source, target })
  const { hasCycle } = topologicalSort(storeNodes.map((n) => n.id), dagEdges)
  return hasCycle ? 'feedback' : undefined
}

function CanvasInner() {
  const storeNodes = useWorkflowStore((s) => s.nodes)
  const storeEdges = useWorkflowStore((s) => s.edges)
  const showOwnershipEdges = useWorkflowStore((s) => s.showOwnershipEdges)
  const showNodeDetails = useWorkflowStore((s) => s.showNodeDetails)
  const edgeStyle = useWorkflowStore((s) => s.edgeStyle)
  const selectedEdgeId = useWorkflowStore((s) => s.selectedEdgeId)
  const fitViewTrigger = useWorkflowStore((s) => s.fitViewTrigger)
  const layoutTrigger = useWorkflowStore((s) => s.layoutTrigger)
  const { screenToFlowPosition, fitView, getNodes } = useReactFlow()
  const [isAltDown, setIsAltDown] = useState(false)
  const altDragRef = useRef<{ sourceId: string; startX: number; startY: number } | null>(null)
  const altHoverTargetRef = useRef<string | null>(null)
  const [altDragLine, setAltDragLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
  const [edgeEditState, setEdgeEditState] = useState<{
    edgeId: string
    x: number
    y: number
    value: string
  } | null>(null)

  const handleAltDragStart = useCallback((nodeId: string, clientX: number, clientY: number) => {
    const nodeEl = document.querySelector(`.react-flow__node[data-id="${nodeId}"]`)
    const handleEl = nodeEl?.querySelector('.react-flow__handle.source')
    const rect = handleEl?.getBoundingClientRect()
    const startX = rect ? rect.left + rect.width / 2 : clientX
    const startY = rect ? rect.top + rect.height / 2 : clientY

    altDragRef.current = { sourceId: nodeId, startX, startY }
    setAltDragLine({ x1: startX, y1: startY, x2: clientX, y2: clientY })

    const clearHover = () => {
      if (altHoverTargetRef.current) {
        document.querySelector(`.react-flow__node[data-id="${altHoverTargetRef.current}"]`)
          ?.classList.remove('alt-drag-target')
        altHoverTargetRef.current = null
      }
    }

    const onMove = (e: PointerEvent) => {
      setAltDragLine((prev) => prev ? { ...prev, x2: e.clientX, y2: e.clientY } : null)

      clearHover()
      const el = document.elementFromPoint(e.clientX, e.clientY) as Element | null
      const nodeWrapper = el?.closest('.react-flow__node[data-id]')
      const targetId = nodeWrapper?.getAttribute('data-id')
      if (targetId && targetId !== altDragRef.current?.sourceId) {
        nodeWrapper?.classList.add('alt-drag-target')
        altHoverTargetRef.current = targetId
      }
    }

    const onUp = (e: PointerEvent) => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerup', onUp)
      clearHover()

      const drag = altDragRef.current
      altDragRef.current = null
      setAltDragLine(null)
      if (!drag) return

      const el = document.elementFromPoint(e.clientX, e.clientY) as Element | null
      const nodeWrapper = el?.closest('.react-flow__node[data-id]')
      const targetId = nodeWrapper?.getAttribute('data-id')
      if (targetId && targetId !== drag.sourceId) {
        const kind = resolveEdgeKind(drag.sourceId, targetId)
        useWorkflowStore.getState().addEdge(drag.sourceId, targetId, kind)
      }
    }

    document.addEventListener('pointermove', onMove)
    document.addEventListener('pointerup', onUp)
  }, [])

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(toFlowNodes(storeNodes, showNodeDetails, false, () => {}))
  const [edges, setEdges, onEdgesChangeBase] = useEdgesState<Edge>(toFlowEdges(storeEdges.filter((edge) => showOwnershipEdges || edge.kind !== 'ownership'), edgeStyle, selectedEdgeId))

  const onEdgesChange = useCallback(
    (changes: Parameters<typeof onEdgesChangeBase>[0]) => {
      onEdgesChangeBase(changes)
      for (const change of changes) {
        if (change.type === 'select') {
          // ReactFlow 내부 선택 상태 → store selectedEdgeId 동기화
          // 이 경로가 Delete 키 선택과 동일한 경로이므로 신뢰할 수 있음
          const newId = change.selected ? change.id : null
          const current = useWorkflowStore.getState().selectedEdgeId
          if (newId !== current) {
            useWorkflowStore.getState().selectEdge(newId)
          }
        } else if (change.type === 'remove') {
          useWorkflowStore.getState().removeEdge(change.id)
        }
      }
    },
    [onEdgesChangeBase],
  )

  // Sync store -> React Flow via React lifecycle
  useEffect(() => {
    setNodes((currentNodes) => {
      const selectedIds = new Set(currentNodes.filter((node) => node.selected).map((node) => node.id))
      return toFlowNodes(storeNodes, showNodeDetails, isAltDown, handleAltDragStart).map((node) => ({
        ...node,
        selected: selectedIds.has(node.id),
      }))
    })
  }, [storeNodes, showNodeDetails, isAltDown, handleAltDragStart, setNodes])

  useEffect(() => {
    setEdges(toFlowEdges(storeEdges.filter((edge) => showOwnershipEdges || edge.kind !== 'ownership'), edgeStyle, selectedEdgeId))
  }, [storeEdges, showOwnershipEdges, edgeStyle, selectedEdgeId, setEdges])

  // 레이아웃 트리거: 실제 측정된 노드 크기를 가져와 layoutNodes 호출
  useEffect(() => {
    if (layoutTrigger === 0) return
    const rfNodes = getNodes()
    const sizesMap = new Map<string, { width: number; height: number }>()
    for (const n of rfNodes) {
      if (n.measured?.width && n.measured?.height) {
        sizesMap.set(n.id, { width: n.measured.width, height: n.measured.height })
      }
    }
    useWorkflowStore.getState().layoutNodes(sizesMap.size > 0 ? sizesMap : undefined)
  }, [layoutTrigger, getNodes])

  // Fit view after layout (skip initial render: fitViewTrigger === 0)
  useEffect(() => {
    if (fitViewTrigger === 0) return
    setTimeout(() => fitView({ padding: 0.15, duration: 300 }), 50)
  }, [fitViewTrigger, fitView])

  // Use getState() for actions — no full-store subscription
  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        const kind = resolveEdgeKind(params.source, params.target)
        useWorkflowStore.getState().addEdge(params.source, params.target, kind)
      }
    },
    []
  )

  const onEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      useWorkflowStore.getState().selectEdge(edge.id)
    },
    []
  )

  const commitEdgeLabel = useCallback(() => {
    if (!edgeEditState) return
    const trimmed = edgeEditState.value.trim()
    useWorkflowStore.getState().updateEdgeProperties(edgeEditState.edgeId, {
      label: trimmed || undefined,
    })
    setEdgeEditState(null)
  }, [edgeEditState])

  const onEdgeDoubleClick = useCallback(
    (event: React.MouseEvent, edge: Edge) => {
      event.preventDefault()
      const wfEdge = useWorkflowStore.getState().edges.find((e) => e.id === edge.id)
      // ownership 엣지는 레이블 편집 불가
      if (!wfEdge || wfEdge.kind === 'ownership') return
      setEdgeEditState({
        edgeId: edge.id,
        x: event.clientX,
        y: event.clientY,
        value: wfEdge.label ?? '',
      })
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
      const selectedNodes = getNodes().filter((currentNode) => currentNode.selected)

      if (selectedNodes.length > 1) {
        useWorkflowStore.getState().updateNodePositions(
          selectedNodes.map((selectedNode) => ({
            id: selectedNode.id,
            position: selectedNode.position,
          })),
        )
        return
      }

      useWorkflowStore.getState().updateNodePosition(node.id, node.position)
    },
    [getNodes]
  )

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
  const GHOST_OFFSET_X = 75
  const GHOST_OFFSET_Y = 20

  const containerRef = useRef<HTMLDivElement>(null)
  const [pendingNodeType, setPendingNodeType] = useState<NodeType | null>(null)
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const syncGhostPos = useCallback((nextPos: { x: number; y: number }) => {
    lastPointerPosRef.current = nextPos
    setGhostPos((currentPos) => (
      currentPos.x === nextPos.x && currentPos.y === nextPos.y ? currentPos : nextPos
    ))
  }, [])

  const updateGhostPosFromEvent = useCallback((event: MouseEvent | TouchEvent | React.MouseEvent | null) => {
    const nextPos = getClientPosition(event)
    if (!nextPos) return
    syncGhostPos(nextPos)
  }, [syncGhostPos])

  useEffect(() => {
    // Map both English and Korean (한글) keyboard layouts
    const keyMap: Record<string, NodeType> = {
      r: 'role', c: 'context', s: 'step', d: 'decision', o: 'output', n: 'note',
      ㄱ: 'role', ㅊ: 'context', ㄴ: 'step', ㅇ: 'decision', ㅐ: 'output', ㅜ: 'note',
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.target instanceof HTMLElement && e.target.closest('[role="dialog"]')) return
      if (e.key === 'Alt') {
        setIsAltDown(true)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        const { canUndo, undo } = useWorkflowStore.getState()
        if (canUndo) {
          e.preventDefault()
          undo()
        }
        return
      }
      if (e.key === 'Escape' || e.key === 'ㅂ') {
        setPendingNodeType(null)
        return
      }
      const type = keyMap[e.key.toLowerCase()] || keyMap[e.key]
      if (type) setPendingNodeType(type)
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setIsAltDown(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => updateGhostPosFromEvent(e)
    window.addEventListener('mousemove', handler)
    return () => window.removeEventListener('mousemove', handler)
  }, [updateGhostPosFromEvent])

  const onPaneMouseMove = useCallback((event: React.MouseEvent) => {
    updateGhostPosFromEvent(event)
  }, [updateGhostPosFromEvent])

  const onMove = useCallback((event: MouseEvent | TouchEvent | null) => {
    const nextPos = getClientPosition(event) ?? lastPointerPosRef.current
    syncGhostPos(nextPos)
  }, [syncGhostPos])

  const onNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      for (const node of deletedNodes) {
        useWorkflowStore.getState().removeNode(node.id)
      }
    },
    []
  )

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (pendingNodeType) return
      useWorkflowStore.getState().selectNode(node.id)
    },
    [pendingNodeType]
  )

  const onPaneClick = useCallback((event: React.MouseEvent) => {
    if (pendingNodeType) {
      const position = screenToFlowPosition({
        x: event.clientX - GHOST_OFFSET_X,
        y: event.clientY - GHOST_OFFSET_Y,
      })
      useWorkflowStore.getState().addNode(pendingNodeType, position)
      setPendingNodeType(null)
      return
    }

    useWorkflowStore.getState().selectNode(null)
    useWorkflowStore.getState().selectEdge(null)
    setNodes((currentNodes) => currentNodes.map((node) => ({ ...node, selected: false })))
  }, [pendingNodeType, screenToFlowPosition, setNodes])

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
      role="application"
      aria-label="Workflow canvas"
      className="h-full w-full relative"
      style={{ cursor: pendingNodeType || isAltDown ? 'crosshair' : undefined }}
    >
      {/* Alt 드래그 연결선 오버레이 */}
      {altDragLine && (
        <svg
          style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 9999 }}
        >
          <line
            x1={altDragLine.x1} y1={altDragLine.y1}
            x2={altDragLine.x2} y2={altDragLine.y2}
            stroke="#505058"
            strokeWidth={2}
            strokeDasharray="6 3"
          />
          <circle cx={altDragLine.x1} cy={altDragLine.y1} r={4} fill="#505058" />
        </svg>
      )}
      {/* 엣지 레이블 인라인 편집 입력 */}
      {edgeEditState && (
        <div
          style={{
            position: 'fixed',
            left: edgeEditState.x,
            top: edgeEditState.y,
            zIndex: 10000,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <input
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            value={edgeEditState.value}
            placeholder="Label..."
            onChange={(e) => setEdgeEditState((prev) => prev ? { ...prev, value: e.target.value } : null)}
            onBlur={commitEdgeLabel}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') setEdgeEditState(null)
            }}
            className="bg-[--color-surface-raised] border border-[--color-accent] rounded-sm px-2 py-1 text-xs text-[--color-text-primary] focus:outline-none shadow-lg w-36"
          />
        </div>
      )}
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
        onNodesDelete={onNodesDelete}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onEdgeDoubleClick={onEdgeDoubleClick}
        onMove={onMove}
        onPaneClick={onPaneClick}
        onPaneMouseMove={onPaneMouseMove}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        connectionLineType={
          edgeStyle === 'smoothstep' ? ConnectionLineType.SmoothStep :
          edgeStyle === 'step' ? ConnectionLineType.Step :
          edgeStyle === 'straight' ? ConnectionLineType.Straight :
          ConnectionLineType.Bezier
        }
        nodesDraggable={!isAltDown}
        panOnDrag={!isAltDown}
        panOnScroll
        panOnScrollMode={PanOnScrollMode.Free}
        selectionOnDrag={!isAltDown}
        selectionKeyCode={['Shift']}
        multiSelectionKeyCode={['Meta', 'Control']}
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
      <style>{`
        .react-flow__nodesselection-rect { border-color: transparent !important; background: transparent !important; }
        .react-flow__node.alt-drag-target > div { outline: 2px solid #6a9fff !important; outline-offset: 2px; }
      `}</style>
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
