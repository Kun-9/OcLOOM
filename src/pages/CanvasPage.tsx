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

  const handleImportMd = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.md,.txt'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const text = await file.text()
      const { parseMarkdownToWorkflow } = await import('../engine/markdownParser')
      const { nodes: parsedNodes, edges: parsedEdges } = parseMarkdownToWorkflow(text)
      if (parsedNodes.length > 0) {
        loadWorkflow(parsedNodes, parsedEdges, file.name.replace(/\.(md|txt)$/, ''))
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
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-900 border-b border-gray-800">
        <input
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-gray-200 w-48 focus:outline-none focus:border-blue-500"
        />
        <button onClick={handleSave} disabled={saving} className="px-3 py-1 text-xs rounded bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button onClick={handleLoad} className="px-3 py-1 text-xs rounded bg-gray-700 hover:bg-gray-600 text-gray-300">Load</button>
        <button onClick={handleImportMd} className="px-3 py-1 text-xs rounded bg-cyan-700 hover:bg-cyan-600 text-white">Import MD</button>
        <button onClick={handleSaveSkill} className="px-3 py-1 text-xs rounded bg-purple-700 hover:bg-purple-600 text-white">Save as Skill</button>
        <div className="flex-1" />
        <button onClick={clearWorkflow} className="px-3 py-1 text-xs rounded bg-red-900 hover:bg-red-800 text-red-300">Clear</button>
      </div>
      {showLoad && (
        <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setShowLoad(false)}>
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-96 max-h-96 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-white font-medium mb-4">Load Workflow</h3>
            {workflows.length === 0 ? (
              <p className="text-gray-500 text-sm">No saved workflows</p>
            ) : (
              <div className="flex flex-col gap-2">
                {workflows.map((wf) => (
                  <button key={wf.id} onClick={() => handleSelect(wf)} className="text-left px-3 py-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm">
                    {wf.name} <span className="text-gray-600 text-xs ml-2">{new Date(wf.updatedAt).toLocaleDateString()}</span>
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
