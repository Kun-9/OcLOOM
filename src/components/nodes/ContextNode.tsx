import { Handle, Position, type NodeProps } from '@xyflow/react'

export function ContextNode({ data }: NodeProps) {
  return (
    <div className="bg-cyan-900/80 border border-cyan-500 rounded-lg px-4 py-3 min-w-[160px] shadow-lg">
      <Handle type="target" position={Position.Top} className="!bg-cyan-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-cyan-400" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-cyan-400 text-sm font-mono">CTX</span>
        <span className="text-white text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-400 text-xs truncate">{(data.source as string) || (data.data as string) || 'No data'}</p>
    </div>
  )
}
