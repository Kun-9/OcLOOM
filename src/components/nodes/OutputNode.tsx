import { Handle, Position, type NodeProps } from '@xyflow/react'

export function OutputNode({ data }: NodeProps) {
  return (
    <div className="bg-purple-900/80 border border-purple-500 rounded-lg px-4 py-3 min-w-[160px] shadow-lg">
      <Handle type="target" position={Position.Top} className="!bg-purple-400" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-purple-400 text-sm font-mono">OUT</span>
        <span className="text-white text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-400 text-xs truncate">{(data.format as string) || 'Format not set'}</p>
    </div>
  )
}
