import type { NodeType } from '../../types'

const nodeOptions: { type: NodeType; label: string; color: string; icon: string }[] = [
  { type: 'role', label: 'Role', color: 'border-amber-500 text-amber-400', icon: 'ROLE' },
  { type: 'context', label: 'Context', color: 'border-cyan-500 text-cyan-400', icon: 'CTX' },
  { type: 'step', label: 'Step', color: 'border-green-500 text-green-400', icon: 'STEP' },
  { type: 'decision', label: 'Decision', color: 'border-yellow-500 text-yellow-400', icon: 'IF' },
  { type: 'output', label: 'Output', color: 'border-purple-500 text-purple-400', icon: 'OUT' },
  { type: 'note', label: 'Note', color: 'border-gray-500 text-gray-400', icon: 'NOTE' },
]

export function NodePalette() {
  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/promptflow-node', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div className="w-48 bg-gray-900 border-r border-gray-800 p-4 flex flex-col gap-2">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Nodes</h3>
      {nodeOptions.map(({ type, label, color, icon }) => (
        <div
          key={type}
          draggable
          onDragStart={(e) => onDragStart(e, type)}
          className={`flex items-center gap-2 px-3 py-2 rounded-md border bg-gray-800/50 cursor-grab active:cursor-grabbing hover:bg-gray-800 transition-colors ${color}`}
        >
          <span className="text-xs font-mono font-bold">{icon}</span>
          <span className="text-sm text-gray-200">{label}</span>
        </div>
      ))}
    </div>
  )
}
