import { Handle, Position, type NodeProps } from '@xyflow/react'

export function InputNode({ data }: NodeProps) {
  return (
    <div className="bg-blue-900/80 border border-blue-500 rounded-lg px-4 py-3 min-w-[160px] shadow-lg">
      <Handle type="source" position={Position.Bottom} className="!bg-blue-400" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-blue-400 text-sm font-mono">IN</span>
        <span className="text-white text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-400 text-xs truncate">{(data.role as string) || 'Role not set'}</p>
    </div>
  )
}
