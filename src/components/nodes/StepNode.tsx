import { Handle, Position, type NodeProps } from '@xyflow/react'

export function StepNode({ data }: NodeProps) {
  return (
    <div className="bg-green-900/80 border border-green-500 rounded-lg px-4 py-3 min-w-[160px] shadow-lg">
      <Handle type="target" position={Position.Top} className="!bg-green-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-green-400" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-green-400 text-sm font-mono">STEP</span>
        <span className="text-white text-sm font-medium truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-400 text-xs truncate">
        {(data.perspective as string) ? `[${data.perspective}] ` : ''}{(data.action as string) || 'Action not set'}
      </p>
    </div>
  )
}
