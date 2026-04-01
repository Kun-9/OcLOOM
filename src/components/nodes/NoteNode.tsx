import { type NodeProps } from '@xyflow/react'

export function NoteNode({ data }: NodeProps) {
  return (
    <div className="bg-gray-800/80 border border-gray-600 border-dashed rounded-lg px-4 py-3 min-w-[140px] shadow-lg">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-gray-500 text-sm font-mono">NOTE</span>
        <span className="text-gray-300 text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-500 text-xs truncate">{(data.content as string) || 'Empty note'}</p>
    </div>
  )
}
