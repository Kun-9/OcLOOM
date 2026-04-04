import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AltConnectHandle } from './AltConnectHandle'

export function RoleNode({ id, data, selected }: NodeProps) {
  const isExpanded = data.showNodeDetails as boolean
  const isAltDown = data.isAltDown as boolean
  const onAltDragStart = data.onAltDragStart as (nodeId: string, x: number, y: number) => void
  return (
    <div
      className="relative bg-[--color-surface-raised] border rounded-sm px-3 py-2.5 min-w-[150px] transition-colors"
      style={{ borderColor: selected ? 'var(--color-node-role)' : 'var(--color-border)', }}
    >
      <Handle type="target" position={Position.Top} className="!bg-[--color-node-role]" />
      <Handle type="source" position={Position.Bottom} className="!bg-[--color-node-role]" />
      {isAltDown && <AltConnectHandle nodeId={id} onAltDragStart={onAltDragStart} />}
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-role] tracking-wider">ROLE</span>
        <span className="text-xs font-medium text-[--color-text-primary] truncate">{data.label as string}</span>
      </div>
      {!isExpanded ? (
        <p className="text-[10px] text-[--color-text-muted] truncate">{(data.persona as string) || 'Persona not set'}</p>
      ) : (
        <div className="flex flex-col gap-1 mt-1 pt-1 border-t border-[--color-border-subtle]">
          {(['persona', 'expertise', 'constraints'] as const).map((key) => (data[key] as string) ? (
            <div key={key}>
              <span className="text-[8px] text-[--color-text-muted] uppercase tracking-wider font-medium">{key}</span>
              <p className="text-[10px] text-[--color-text-secondary] line-clamp-2">{data[key] as string}</p>
            </div>
          ) : null)}
        </div>
      )}
    </div>
  )
}
