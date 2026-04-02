import { Canvas } from '../components/canvas/Canvas'
import { NodePalette } from '../components/canvas/NodePalette'
import { PropertiesPanel } from '../components/canvas/PropertiesPanel'
import { PromptPreview } from '../components/canvas/PromptPreview'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import type { Skill } from '../types'

function Toolbar() {
  const { nodes, edges, workflowName, setWorkflowName, clearWorkflow, loadWorkflow, layoutNodes, layoutMode } = useWorkflowStore()

  const handleSave = () => {
    const data = { name: workflowName, nodes, edges, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workflowName.toLowerCase().replace(/\s+/g, '-') || 'workflow'}.ocloom.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleOpen = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const text = await file.text()
      const data = JSON.parse(text)
      if (data.nodes && data.edges) {
        loadWorkflow(data.nodes, data.edges, data.name || file.name.replace(/\.ocloom\.json$|\.json$/, ''))
      }
    }
    input.click()
  }

  const handleSaveSkill = async () => {
    const name = prompt('Skill name:')
    if (!name) return
    const category = prompt('Category (e.g., code-review, writing, analysis):') || 'general'
    const skill: Skill = {
      id: `skill-${Date.now()}`,
      name,
      description: '',
      category,
      workflow: { id: `wf-${Date.now()}`, name, description: '', nodes, edges, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      createdAt: new Date().toISOString(),
    }
    await apiClient.skills.save(skill)
    alert('Skill saved!')
  }

  return (
    <div className="flex items-center gap-1.5 px-3 h-9 bg-[--color-surface-raised] border-b border-[--color-border-subtle]">
      <input
        value={workflowName}
        onChange={(e) => setWorkflowName(e.target.value)}
        className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2 py-1 text-xs text-[--color-text-primary] w-44 focus:outline-none focus:border-[--color-accent] font-sans transition-colors"
      />
      <button onClick={handleSave} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-accent] hover:opacity-90 text-white font-medium tracking-wide transition-opacity">
        Save
      </button>
      <button onClick={handleOpen} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Open
      </button>
      <button onClick={handleSaveSkill} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Save as Skill
      </button>
      <button onClick={layoutNodes} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        {layoutMode === 'bfs' ? 'Align · BFS' : 'Align · 순서'}
      </button>
      <div className="flex-1" />
      <button onClick={clearWorkflow} className="px-2.5 py-1 text-[10px] rounded-sm bg-transparent hover:bg-[--color-node-orchestrator]/10 text-[--color-text-muted] hover:text-[--color-node-orchestrator] font-medium tracking-wide transition-colors">
        Clear
      </button>
    </div>
  )
}

export function CanvasPage() {
  return (
    <div className="flex flex-col h-full">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        <NodePalette />
        <div className="flex-1 relative">
          <Canvas />
          <PromptPreview />
        </div>
        <PropertiesPanel />
      </div>
    </div>
  )
}
