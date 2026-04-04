import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AltConnectHandle } from './AltConnectHandle'

export function DecisionNode({ id, data, selected }: NodeProps) {
  const isExpanded = data.showNodeDetails as boolean
  const isAltDown = data.isAltDown as boolean
  const onAltDragStart = data.onAltDragStart as (nodeId: string, x: number, y: number) => void
  return (
    <div
      className="relative bg-[--color-surface-raised] border rounded-sm px-3 py-2.5 min-w-[150px] transition-colors"
      style={{ borderColor: selected ? 'var(--color-node-decision)' : 'var(--color-border)', }}
    >
      <Handle type="target" position={Position.Top} className="!bg-[--color-node-decision]" />
      <Handle type="source" position={Position.Bottom} id="true" className="!bg-[--color-node-step] !left-[30%]" />
      <Handle type="source" position={Position.Bottom} id="false" className="!bg-[--color-node-orchestrator] !left-[70%]" />
      {isAltDown && <AltConnectHandle nodeId={id} onAltDragStart={onAltDragStart} />}
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-decision] tracking-wider">IF</span>
        <span className="text-xs font-medium text-[--color-text-primary] truncate">{data.label as string}</span>
      </div>
      {!isExpanded ? (
        <p className="text-[10px] text-[--color-text-muted] truncate">{(data.condition as string) || 'Condition not set'}</p>
      ) : (
        <div className="flex flex-col gap-1 mt-1 pt-1 border-t border-[--color-border-subtle]">
          {(['condition', 'trueBranch', 'falseBranch'] as const).map((key) => (data[key] as string) ? (
            <div key={key}>
              <span className="text-[8px] text-[--color-text-muted] uppercase tracking-wider font-medium">{key === 'trueBranch' ? 'true' : key === 'falseBranch' ? 'false' : key}</span>
              <p className="text-[10px] text-[--color-text-secondary] line-clamp-2">{data[key] as string}</p>
            </div>
          ) : null)}
        </div>
      )}
    </div>
  )
}
