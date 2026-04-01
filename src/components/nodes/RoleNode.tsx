import { Handle, Position, type NodeProps } from '@xyflow/react'

export function RoleNode({ data }: NodeProps) {
  return (
    <div className="bg-amber-900/80 border border-amber-500 rounded-lg px-4 py-3 min-w-[160px] shadow-lg">
      <Handle type="target" position={Position.Top} className="!bg-amber-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-amber-400" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-amber-400 text-sm font-mono font-bold">ROLE</span>
        <span className="text-white text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-400 text-xs truncate">{(data.persona as string) || 'Persona not set'}</p>
    </div>
  )
}
