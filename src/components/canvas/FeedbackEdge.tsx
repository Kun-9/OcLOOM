import { EdgeLabelRenderer, getBezierPath, getSmoothStepPath, getStraightPath } from '@xyflow/react'
import type { EdgeProps } from '@xyflow/react'
import type { EdgeStyle } from '../../types'

export function FeedbackEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const maxIterations = (data?.maxIterations as number) ?? 3
  const edgeStyle = (data?.edgeStyle as EdgeStyle) ?? 'bezier'

  const pathArgs = { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }
  const [edgePath, labelX, labelY] =
    edgeStyle === 'smoothstep' ? getSmoothStepPath({ ...pathArgs, borderRadius: 8 }) :
    edgeStyle === 'step' ? getSmoothStepPath({ ...pathArgs, borderRadius: 0 }) :
    edgeStyle === 'straight' ? getStraightPath(pathArgs) :
    getBezierPath({ ...pathArgs, curvature: 0.6 })

  return (
    <>
      {/* 인터랙션용 투명 패스 (클릭 영역) */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={20}
        className="react-flow__edge-interaction"
      />
      <path
        id={id}
        d={edgePath}
        fill="none"
        className="react-flow__edge-path workflow-feedback-edge__path"
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          <span className="workflow-feedback-edge__label">
            ×{maxIterations}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
