import { Handle, Position, type NodeProps } from '@xyflow/react'

export function RoleNode({ data, selected }: NodeProps) {
  return (
    <div
      className="bg-[--color-surface-raised] border rounded-sm px-3 py-2.5 min-w-[150px] transition-colors"
      style={{ borderColor: selected ? 'var(--color-node-role)' : 'var(--color-border)', }}
    >
      <Handle type="target" position={Position.Top} className="!bg-[--color-node-role]" />
      <Handle type="source" position={Position.Bottom} className="!bg-[--color-node-role]" />
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-role] tracking-wider">ROLE</span>
        <span className="text-xs font-medium text-[--color-text-primary] truncate">{data.label as string}</span>
      </div>
      <p className="text-[10px] text-[--color-text-muted] truncate">{(data.persona as string) || 'Persona not set'}</p>
    </div>
  )
}
