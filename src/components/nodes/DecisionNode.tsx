import { Handle, Position, type NodeProps } from '@xyflow/react'

export function DecisionNode({ data }: NodeProps) {
  return (
    <div className="bg-yellow-900/80 border border-yellow-500 rounded-lg px-4 py-3 min-w-[160px] shadow-lg">
      <Handle type="target" position={Position.Top} className="!bg-yellow-400" />
      <Handle type="source" position={Position.Bottom} id="true" className="!bg-green-400 !left-[30%]" />
      <Handle type="source" position={Position.Bottom} id="false" className="!bg-red-400 !left-[70%]" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-yellow-400 text-sm font-mono">IF</span>
        <span className="text-white text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-400 text-xs truncate">{(data.condition as string) || 'Condition not set'}</p>
    </div>
  )
}
