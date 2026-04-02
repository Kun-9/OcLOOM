import type { NodeType } from '../../types'

const nodeOptions: { type: NodeType; label: string; color: string; tag: string }[] = [
  { type: 'role', label: 'Role', color: 'border-l-[--color-node-role] text-[--color-node-role]', tag: 'R' },
  { type: 'context', label: 'Context', color: 'border-l-[--color-node-context] text-[--color-node-context]', tag: 'C' },
  { type: 'step', label: 'Step', color: 'border-l-[--color-node-step] text-[--color-node-step]', tag: 'S' },
  { type: 'decision', label: 'Decision', color: 'border-l-[--color-node-decision] text-[--color-node-decision]', tag: '?' },
  { type: 'output', label: 'Output', color: 'border-l-[--color-node-output] text-[--color-node-output]', tag: 'O' },
  { type: 'note', label: 'Note', color: 'border-l-[--color-node-note] text-[--color-node-note]', tag: 'N' },
]

interface NodePaletteProps {
  onCollapse?: () => void
}

export function NodePalette({ onCollapse }: NodePaletteProps) {
  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/promptflow-node', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div className="w-40 bg-[--color-surface-raised] border-r border-[--color-border-subtle] py-3 px-2 flex flex-col gap-1">
      <div className="flex items-center justify-between px-2 mb-1">
        <span className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.15em]">Nodes</span>
        {onCollapse && (
          <button onClick={onCollapse} title="Hide (⌘B)" className="text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors text-base leading-none">‹</button>
        )}
      </div>
      {nodeOptions.map(({ type, label, color, tag }) => (
        <div
          key={type}
          draggable
          onDragStart={(e) => onDragStart(e, type)}
          className={`flex items-center gap-2.5 px-2 py-1.5 border-l-2 bg-transparent cursor-grab active:cursor-grabbing hover:bg-[--color-surface-overlay] group transition-colors ${color}`}
        >
          <span className="text-[10px] font-mono font-semibold w-4 text-center opacity-60 group-hover:opacity-100 transition-opacity">{tag}</span>
          <span className="text-xs text-[--color-text-secondary] group-hover:text-[--color-text-primary] transition-colors">{label}</span>
        </div>
      ))}
    </div>
  )
}
