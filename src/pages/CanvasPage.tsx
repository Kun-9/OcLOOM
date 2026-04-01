import { useState } from 'react'
import { Canvas } from '../components/canvas/Canvas'
import { NodePalette } from '../components/canvas/NodePalette'
import { PropertiesPanel } from '../components/canvas/PropertiesPanel'
import { PromptPreview } from '../components/canvas/PromptPreview'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import type { Workflow, Skill } from '../types'

function Toolbar() {
  const { nodes, edges, workflowName, setWorkflowName, clearWorkflow, loadWorkflow } = useWorkflowStore()
  const [saving, setSaving] = useState(false)
  const [showLoad, setShowLoad] = useState(false)
  const [workflows, setWorkflows] = useState<Workflow[]>([])

  const handleSave = async () => {
    setSaving(true)
    const workflow: Workflow = {
      id: `wf-${Date.now()}`,
      name: workflowName,
      description: '',
      nodes,
      edges,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    await apiClient.workflows.save(workflow)
    setSaving(false)
  }

  const handleLoad = async () => {
    const list = await apiClient.workflows.list()
    setWorkflows(list)
    setShowLoad(true)
  }

  const handleSelect = (wf: Workflow) => {
    loadWorkflow(wf.nodes, wf.edges, wf.name)
    setShowLoad(false)
  }

  const handleExport = () => {
    const data = { name: workflowName, nodes, edges, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workflowName.toLowerCase().replace(/\s+/g, '-') || 'workflow'}.ocloom.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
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
    <>
      <div className="flex items-center gap-1.5 px-3 h-9 bg-[--color-surface-raised] border-b border-[--color-border-subtle]">
        <input
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2 py-1 text-xs text-[--color-text-primary] w-44 focus:outline-none focus:border-[--color-accent] font-sans transition-colors"
        />
        <button onClick={handleSave} disabled={saving} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-accent] hover:opacity-90 text-white font-medium tracking-wide transition-opacity disabled:opacity-40">
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button onClick={handleLoad} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">Load</button>
        <button onClick={handleExport} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">Export</button>
        <button onClick={handleImport} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">Import</button>
        <button onClick={handleSaveSkill} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] text-[--color-text-secondary] font-medium tracking-wide transition-colors">Save as Skill</button>
        <div className="flex-1" />
        <button onClick={clearWorkflow} className="px-2.5 py-1 text-[10px] rounded-sm bg-transparent hover:bg-[--color-node-orchestrator]/10 text-[--color-text-muted] hover:text-[--color-node-orchestrator] font-medium tracking-wide transition-colors">Clear</button>
      </div>
      {showLoad && (
        <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm" onClick={() => setShowLoad(false)}>
          <div className="bg-[--color-surface-raised] border border-[--color-border] rounded-sm p-5 w-80 max-h-80 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xs font-semibold text-[--color-text-primary] mb-3 uppercase tracking-wider">Load Workflow</h3>
            {workflows.length === 0 ? (
              <p className="text-[--color-text-muted] text-xs">No saved workflows</p>
            ) : (
              <div className="flex flex-col gap-2">
                {workflows.map((wf) => (
                  <button key={wf.id} onClick={() => handleSelect(wf)} className="text-left px-3 py-2 border border-[--color-border] rounded-sm bg-[--color-surface] hover:bg-[--color-surface-overlay] text-[--color-text-secondary] text-xs transition-colors">
                    {wf.name} <span className="text-[--color-text-muted] text-[10px] ml-2">{new Date(wf.updatedAt).toLocaleDateString()}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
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
