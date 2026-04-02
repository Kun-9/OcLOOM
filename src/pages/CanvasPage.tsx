import { useEffect, useState } from 'react'
import { Canvas } from '../components/canvas/Canvas'
import { NodePalette } from '../components/canvas/NodePalette'
import { PropertiesPanel } from '../components/canvas/PropertiesPanel'
import { PromptPreview } from '../components/canvas/PromptPreview'
import { SaveSkillModal } from '../components/ui/SaveSkillModal'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import type { Skill } from '../types'

function Toolbar() {
  const {
    nodes,
    edges,
    workflowName,
    setWorkflowName,
    clearWorkflow,
    loadWorkflow,
    requestLayout,
    layoutMode,
    executionMode,
    setExecutionMode,
    showOwnershipEdges,
    setShowOwnershipEdges,
  } = useWorkflowStore()

  const [showSaveSkillModal, setShowSaveSkillModal] = useState(false)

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

  const handleSaveSkillSubmit = async (name: string, category: string) => {
    const skill: Skill = {
      id: `skill-${Date.now()}`,
      name,
      description: '',
      category,
      executionMode,
      workflow: { id: `wf-${Date.now()}`, name, description: '', nodes, edges, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      createdAt: new Date().toISOString(),
    }
    await apiClient.skills.save(skill)
  }

  return (
    <div className="flex items-center gap-1.5 px-3 h-9 bg-[--color-surface-raised] border-b border-[--color-border-subtle]">
      <input
        value={workflowName}
        onChange={(e) => setWorkflowName(e.target.value)}
        className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2 py-1 text-xs text-[--color-text-primary] w-44 focus:outline-none focus:border-[--color-accent] font-sans transition-colors"
      />
      <button type="button" onClick={handleSave} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-accent] hover:opacity-90 text-white font-medium tracking-wide transition-opacity">
        Save
      </button>
      <button type="button" onClick={handleOpen} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Open
      </button>
      <div className="flex items-center gap-0.5 border border-[--color-border] rounded-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setExecutionMode('claude-team')}
          className={`px-2 py-1 text-[10px] font-medium tracking-wide transition-colors ${executionMode === 'claude-team' ? 'bg-[--color-accent] text-white' : 'bg-[--color-surface-overlay] text-[--color-text-muted] hover:bg-[--color-border]'}`}
        >
          team
        </button>
        <button
          type="button"
          onClick={() => setExecutionMode('sub-agent')}
          className={`px-2 py-1 text-[10px] font-medium tracking-wide transition-colors ${executionMode === 'sub-agent' ? 'bg-[--color-accent] text-white' : 'bg-[--color-surface-overlay] text-[--color-text-muted] hover:bg-[--color-border]'}`}
        >
          sub-agent
        </button>
      </div>
      <button type="button" onClick={() => setShowSaveSkillModal(true)} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Save as Skill
      </button>
      {showSaveSkillModal && (
        <SaveSkillModal
          onSave={handleSaveSkillSubmit}
          onClose={() => setShowSaveSkillModal(false)}
        />
      )}
      <button type="button" onClick={requestLayout} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        {layoutMode === 'bfs' ? 'Align · BFS' : 'Align · 순서'}
      </button>
      <button
        type="button"
        onClick={() => setShowOwnershipEdges(!showOwnershipEdges)}
        className={`px-2.5 py-1 text-[10px] rounded-sm font-medium tracking-wide transition-colors ${showOwnershipEdges ? 'bg-[--color-node-orchestrator]/15 text-[--color-node-orchestrator] hover:bg-[--color-node-orchestrator]/25' : 'bg-[--color-surface-overlay] text-[--color-text-muted] hover:bg-[--color-border] hover:text-[--color-text-secondary]'}`}
      >
        Ownership {showOwnershipEdges ? 'ON' : 'OFF'}
      </button>
      <div className="flex-1" />
      <button type="button" onClick={clearWorkflow} className="px-2.5 py-1 text-[10px] rounded-sm bg-transparent hover:bg-[--color-node-orchestrator]/10 text-[--color-text-muted] hover:text-[--color-node-orchestrator] font-medium tracking-wide transition-colors">
        Clear
      </button>
    </div>
  )
}

export function CanvasPage() {
  const [paletteOpen, setPaletteOpen] = useState(true)
  const [propertiesOpen, setPropertiesOpen] = useState(true)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="flex flex-col h-full">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        {paletteOpen ? (
          <NodePalette onCollapse={() => setPaletteOpen(false)} />
        ) : (
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title="Show nodes (⌘B)"
            className="w-8 bg-[--color-surface-raised] border-r border-[--color-border-subtle] flex items-center justify-center text-[--color-text-muted] hover:text-[--color-text-primary] hover:bg-[--color-surface-overlay] transition-colors text-base"
          >
            ›
          </button>
        )}
        <div className="flex-1 relative">
          <Canvas />
          <PromptPreview />
        </div>
        {propertiesOpen && <PropertiesPanel onClose={() => setPropertiesOpen(false)} />}
        {!propertiesOpen && (
          <button
            type="button"
            onClick={() => setPropertiesOpen(true)}
            title="Show properties"
            className="w-8 bg-[--color-surface-raised] border-l border-[--color-border-subtle] flex items-center justify-center text-[--color-text-muted] hover:text-[--color-text-primary] hover:bg-[--color-surface-overlay] transition-colors text-base"
          >
            ‹
          </button>
        )}
      </div>
    </div>
  )
}
