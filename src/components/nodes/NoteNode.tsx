import { type NodeProps } from '@xyflow/react'

export function NoteNode({ data, selected }: NodeProps) {
  return (
    <div
      className="bg-[--color-surface-raised] border rounded-sm px-3 py-2.5 min-w-[130px] opacity-70 transition-colors"
      style={{ borderColor: selected ? 'var(--color-node-note)' : 'var(--color-border)', borderStyle: selected ? 'solid' : 'dashed' }}
    >
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-note] tracking-wider">NOTE</span>
        <span className="text-xs font-medium text-[--color-text-secondary] truncate">{data.label as string}</span>
      </div>
      <p className="text-[10px] text-[--color-text-muted] truncate">{(data.content as string) || 'Empty note'}</p>
    </div>
  )
}
