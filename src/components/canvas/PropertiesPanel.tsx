import { useWorkflowStore } from '../../store/workflowStore'
import type { OrchestratorProperties, RoleProperties, ContextProperties, StepProperties, DecisionProperties, OutputProperties, NoteProperties, NodeProperties } from '../../types'

function FeedbackEdgePanel({ onClose }: { onClose?: () => void }) {
  const { edges, selectedEdgeId, updateEdgeProperties, removeEdge, selectEdge } = useWorkflowStore()
  const edge = edges.find((e) => e.id === selectedEdgeId)

  if (!edge || edge.kind !== 'feedback') return null

  const maxIterations = edge.maxIterations ?? 3

  return (
    <div className="w-64 bg-[--color-surface-raised] border-l border-[--color-border-subtle] flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[--color-border-subtle]">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#a89320]">LOOP</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { removeEdge(edge.id); selectEdge(null) }}
            className="text-[--color-text-muted] hover:text-[--color-node-orchestrator] text-[10px] uppercase tracking-wider transition-colors"
          >
            Del
          </button>
          {onClose && (
            <button onClick={onClose} className="text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors leading-none text-lg w-6 h-6 flex items-center justify-center rounded-sm hover:bg-[--color-surface-overlay]">×</button>
          )}
        </div>
      </div>
      <div className="p-3 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.1em]">Max Iterations</label>
          <input
            type="number"
            min={1}
            max={20}
            value={maxIterations}
            onChange={(e) => {
              const v = Math.max(1, parseInt(e.target.value) || 1)
              updateEdgeProperties(edge.id, { maxIterations: v })
            }}
            className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2.5 py-1.5 text-xs text-[--color-text-primary] focus:outline-none focus:border-[#a89320] font-mono transition-colors w-20"
          />
          <p className="text-[9px] text-[--color-text-muted] leading-relaxed">
            반복 조건을 만족하지 못할 경우 최대 이 횟수만큼 피드백 루프를 실행합니다.
          </p>
        </div>
        <div className="flex flex-col gap-1 pt-1 border-t border-[--color-border-subtle]">
          <span className="text-[9px] font-mono text-[--color-text-muted]">
            {edge.source} → {edge.target}
          </span>
        </div>
      </div>
    </div>
  )
}

function PropertyField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.1em]">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2.5 py-1.5 text-xs text-[--color-text-primary] resize-none focus:outline-none focus:border-[--color-accent] font-sans transition-colors placeholder:text-[--color-text-muted]"
        placeholder={`Enter ${label.toLowerCase()}...`}
      />
    </div>
  )
}

interface PropertiesPanelProps {
  onClose?: () => void
}

export function PropertiesPanel({ onClose }: PropertiesPanelProps) {
  const { nodes, selectedNodeId, selectedEdgeId, updateNodeTitle, updateNodeProperties, removeNode } = useWorkflowStore()
  const node = nodes.find((n) => n.id === selectedNodeId)

  // Feedback 엣지가 선택된 경우
  if (!node && selectedEdgeId) {
    return <FeedbackEdgePanel onClose={onClose} />
  }

  if (!node) {
    return (
      <div className="w-64 bg-[--color-surface-raised] border-l border-[--color-border-subtle] flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 border-b border-[--color-border-subtle]">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[--color-text-muted]">Properties</span>
          {onClose && (
            <button onClick={onClose} className="text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors leading-none text-lg w-6 h-6 flex items-center justify-center rounded-sm hover:bg-[--color-surface-overlay]">×</button>
          )}
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-[--color-text-muted] text-xs">Select a node</p>
        </div>
      </div>
    )
  }

  const updateProp = (key: string, value: string) => {
    updateNodeProperties(node.id, { ...node.properties, [key]: value } as NodeProperties)
  }

  const typeConfig: Record<string, { color: string; label: string }> = {
    orchestrator: { color: 'text-[--color-node-orchestrator]', label: 'ORCH' },
    role: { color: 'text-[--color-node-role]', label: 'ROLE' },
    context: { color: 'text-[--color-node-context]', label: 'CTX' },
    step: { color: 'text-[--color-node-step]', label: 'STEP' },
    decision: { color: 'text-[--color-node-decision]', label: 'IF' },
    output: { color: 'text-[--color-node-output]', label: 'OUT' },
    note: { color: 'text-[--color-node-note]', label: 'NOTE' },
  }

  const cfg = typeConfig[node.type] ?? { color: 'text-[--color-text-muted]', label: node.type }

  const renderFields = () => {
    switch (node.type) {
      case 'orchestrator': {
        const p = node.properties as OrchestratorProperties
        return (
          <>
            <PropertyField label="Mission" value={p.mission} onChange={(v) => updateProp('mission', v)} />
            <PropertyField label="Goal" value={p.goal} onChange={(v) => updateProp('goal', v)} />
          </>
        )
      }
      case 'role': {
        const p = node.properties as RoleProperties
        return (
          <>
            <PropertyField label="Persona" value={p.persona} onChange={(v) => updateProp('persona', v)} />
            <PropertyField label="Expertise" value={p.expertise} onChange={(v) => updateProp('expertise', v)} />
            <PropertyField label="Constraints" value={p.constraints} onChange={(v) => updateProp('constraints', v)} />
          </>
        )
      }
      case 'context': {
        const p = node.properties as ContextProperties
        return (
          <>
            <PropertyField label="Data" value={p.data} onChange={(v) => updateProp('data', v)} />
            <PropertyField label="Source" value={p.source} onChange={(v) => updateProp('source', v)} />
            <PropertyField label="Description" value={p.description} onChange={(v) => updateProp('description', v)} />
          </>
        )
      }
      case 'step': {
        const p = node.properties as StepProperties
        return (
          <>
            <PropertyField label="Action" value={p.action} onChange={(v) => updateProp('action', v)} />
            <PropertyField label="Details" value={p.details} onChange={(v) => updateProp('details', v)} />
            <PropertyField label="Perspective" value={p.perspective} onChange={(v) => updateProp('perspective', v)} />
            <PropertyField label="Expected Output" value={p.expectedOutput} onChange={(v) => updateProp('expectedOutput', v)} />
          </>
        )
      }
      case 'decision': {
        const p = node.properties as DecisionProperties
        return (
          <>
            <PropertyField label="Condition" value={p.condition} onChange={(v) => updateProp('condition', v)} />
            <PropertyField label="True Branch" value={p.trueBranch} onChange={(v) => updateProp('trueBranch', v)} />
            <PropertyField label="False Branch" value={p.falseBranch} onChange={(v) => updateProp('falseBranch', v)} />
          </>
        )
      }
      case 'output': {
        const p = node.properties as OutputProperties
        return (
          <>
            <PropertyField label="Format" value={p.format} onChange={(v) => updateProp('format', v)} />
            <PropertyField label="Tone" value={p.tone} onChange={(v) => updateProp('tone', v)} />
            <PropertyField label="Length" value={p.length} onChange={(v) => updateProp('length', v)} />
          </>
        )
      }
      case 'note': {
        const p = node.properties as NoteProperties
        return <PropertyField label="Content" value={p.content} onChange={(v) => updateProp('content', v)} />
      }
    }
  }

  return (
    <div className="w-64 bg-[--color-surface-raised] border-l border-[--color-border-subtle] flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[--color-border-subtle]">
        <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${cfg.color}`}>{cfg.label}</span>
        <div className="flex items-center gap-2">
          {node.type !== 'orchestrator' && (
            <button onClick={() => removeNode(node.id)} className="text-[--color-text-muted] hover:text-[--color-node-orchestrator] text-[10px] uppercase tracking-wider transition-colors">Del</button>
          )}
          {onClose && (
            <button onClick={onClose} className="text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors leading-none text-lg w-6 h-6 flex items-center justify-center rounded-sm hover:bg-[--color-surface-overlay]">×</button>
          )}
        </div>
      </div>
      <div className="p-3 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.1em]">Title</label>
          <input
            value={node.title}
            onChange={(e) => updateNodeTitle(node.id, e.target.value)}
            className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2.5 py-1.5 text-xs text-[--color-text-primary] focus:outline-none focus:border-[--color-accent] font-sans transition-colors"
          />
        </div>
        {renderFields()}
      </div>
    </div>
  )
}
