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
  selected,
}: EdgeProps) {
  const maxIterations = (data?.maxIterations as number) ?? 3
  const edgeStyle = (data?.edgeStyle as EdgeStyle) ?? 'bezier'

  const pathArgs = { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }
  const [edgePath, labelX, labelY] =
    edgeStyle === 'smoothstep' ? getSmoothStepPath({ ...pathArgs, borderRadius: 8 }) :
    edgeStyle === 'step' ? getSmoothStepPath({ ...pathArgs, borderRadius: 0 }) :
    edgeStyle === 'straight' ? getStraightPath(pathArgs) :
    getBezierPath({ ...pathArgs, curvature: 0.6 })

  const strokeColor = selected ? '#d4b530' : '#a89320'
  const labelColor = selected ? '#fb923c' : '#f97316'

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
      {/* 가시 패스 — className 없이 인라인 스타일만 사용 */}
      <path
        id={id}
        d={edgePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={selected ? 2.5 : 2}
        strokeDasharray="6 3"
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
          <span
            style={{
              background: '#1c0a00',
              border: `1px solid ${labelColor}`,
              borderRadius: 3,
              padding: '1px 5px',
              fontSize: 9,
              color: labelColor,
              fontFamily: 'monospace',
              fontWeight: 600,
              letterSpacing: '0.05em',
              userSelect: 'none',
            }}
          >
            ×{maxIterations}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
