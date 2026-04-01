import { Handle, Position, type NodeProps } from '@xyflow/react'

export function OrchestratorNode({ data }: NodeProps) {
  return (
    <div className="bg-[--color-surface-raised] border border-[--color-border] border-l-2 border-l-[--color-node-orchestrator] rounded-sm px-3 py-2.5 min-w-[180px]">
      <Handle type="source" position={Position.Bottom} className="!bg-[--color-node-orchestrator] !w-2 !h-2 !border-0" />
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-orchestrator] tracking-wider">ORCH</span>
        <span className="text-xs font-medium text-[--color-text-primary] truncate">{data.label as string}</span>
      </div>
      <p className="text-[10px] text-[--color-text-muted] truncate">{(data.mission as string) || 'Set mission...'}</p>
    </div>
  )
}
