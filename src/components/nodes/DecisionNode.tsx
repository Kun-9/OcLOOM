import { Handle, Position, type NodeProps } from '@xyflow/react'

export function DecisionNode({ data }: NodeProps) {
  return (
    <div className="bg-[--color-surface-raised] border border-[--color-border] border-l-2 border-l-[--color-node-decision] rounded-sm px-3 py-2.5 min-w-[150px]">
      <Handle type="target" position={Position.Top} className="!bg-[--color-node-decision] !w-2 !h-2 !border-0" />
      <Handle type="source" position={Position.Bottom} id="true" className="!bg-[--color-node-step] !w-2 !h-2 !border-0 !left-[30%]" />
      <Handle type="source" position={Position.Bottom} id="false" className="!bg-[--color-node-orchestrator] !w-2 !h-2 !border-0 !left-[70%]" />
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-[9px] font-mono font-semibold text-[--color-node-decision] tracking-wider">IF</span>
        <span className="text-xs font-medium text-[--color-text-primary] truncate">{data.label as string}</span>
      </div>
      <p className="text-[10px] text-[--color-text-muted] truncate">{(data.condition as string) || 'Condition not set'}</p>
    </div>
  )
}
