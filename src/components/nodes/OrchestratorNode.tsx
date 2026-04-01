import { Handle, Position, type NodeProps } from '@xyflow/react'

export function OrchestratorNode({ data }: NodeProps) {
  return (
    <div className="bg-rose-900/90 border-2 border-rose-400 rounded-xl px-5 py-4 min-w-[200px] shadow-xl">
      <Handle type="source" position={Position.Bottom} className="!bg-rose-400 !w-3 !h-3" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-rose-400 text-sm font-mono font-bold">ORCH</span>
        <span className="text-white text-sm font-semibold truncate">{data.label as string}</span>
      </div>
      <p className="text-gray-300 text-xs truncate">{(data.mission as string) || 'Set mission...'}</p>
    </div>
  )
}
