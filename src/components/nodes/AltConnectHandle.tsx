import { useCallback } from 'react'

interface Props {
  nodeId: string
  onAltDragStart: (nodeId: string, clientX: number, clientY: number) => void
}

/**
 * Alt 드래그 연결용 투명 오버레이.
 * 노드 전체 영역에서 포인터 다운을 감지해 커스텀 연결 드래그를 시작한다.
 */
export function AltConnectHandle({ nodeId, onAltDragStart }: Props) {
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    onAltDragStart(nodeId, e.clientX, e.clientY)
  }, [nodeId, onAltDragStart])

  return (
    <div
      data-alt-overlay=""
      style={{ position: 'absolute', inset: 0, zIndex: 10, cursor: 'crosshair' }}
      onPointerDown={onPointerDown}
    />
  )
}
