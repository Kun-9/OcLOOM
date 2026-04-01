import { Canvas } from '../components/canvas/Canvas'
import { NodePalette } from '../components/canvas/NodePalette'

export function CanvasPage() {
  return (
    <div className="flex h-full">
      <NodePalette />
      <div className="flex-1 relative">
        <Canvas />
      </div>
    </div>
  )
}
