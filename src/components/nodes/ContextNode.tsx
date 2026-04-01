import { Handle, Position, type NodeProps } from '@xyflow/react'

export function ContextNode({ data }: NodeProps) {
  return (
    <div className="bg-[--color-surface-raised] border border-[--color-border] border-l-2 border-l-[--color-node-context] rounded-sm px-3 py-2.5 min-w-[150px]">
      <Handle type="target" position={Position.Top} className="!bg-[--color-node-context] !w-2 !h-2 !border-0" />
      <Handle type="source" position={Position.Bottom} className="!bg-[--color-node-context] !w-2 !h-2 !border-0" />
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-context] tracking-wider">CTX</span>
        <span className="text-xs font-medium text-[--color-text-primary] truncate">{data.label as string}</span>
      </div>
      <p className="text-[10px] text-[--color-text-muted] truncate">{(data.source as string) || (data.data as string) || 'No data'}</p>
    </div>
  )
}
