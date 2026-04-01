import { Canvas } from '../components/canvas/Canvas'
import { NodePalette } from '../components/canvas/NodePalette'
import { PropertiesPanel } from '../components/canvas/PropertiesPanel'
import { PromptPreview } from '../components/canvas/PromptPreview'

export function CanvasPage() {
  return (
    <div className="flex h-full">
      <NodePalette />
      <div className="flex-1 relative">
        <Canvas />
        <PromptPreview />
      </div>
      <PropertiesPanel />
    </div>
  )
}
