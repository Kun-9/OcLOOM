import { useEffect, useRef, useState } from 'react'
import { Canvas } from '../components/canvas/Canvas'
import { NodePalette } from '../components/canvas/NodePalette'
import { PropertiesPanel } from '../components/canvas/PropertiesPanel'
import { PromptPreview } from '../components/canvas/PromptPreview'
import { SaveSkillModal } from '../components/ui/SaveSkillModal'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import { generatePrompts } from '../engine/promptGenerator'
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
  } = useWorkflowStore()

  const [showSaveSkillModal, setShowSaveSkillModal] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!exportOpen) return
    const handler = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [exportOpen])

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

  const handleExportPrompts = () => {
    const prompts = generatePrompts(nodes, edges)
    if (!prompts.length) return
    const slug = workflowName.toLowerCase().replace(/\s+/g, '-') || 'prompts'
    const content = prompts.map((p) => `# ${p.label}\n\n${p.content}`).join('\n\n---\n\n')
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${slug}-prompts.md`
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
      <div ref={exportRef} className="relative">
        <button
          type="button"
          onClick={() => setExportOpen((v) => !v)}
          className="flex items-center gap-0.5 px-2.5 py-1 text-[10px] rounded-sm bg-[--color-accent] hover:opacity-90 text-white font-medium tracking-wide transition-opacity"
        >
          Export <span className="opacity-70">▾</span>
        </button>
        {exportOpen && (
          <div className="absolute top-full mt-1 left-0 bg-[#1e1e22] border border-[--color-border] rounded-sm overflow-hidden z-50 min-w-[120px]">
            <button
              type="button"
              onClick={() => { handleSave(); setExportOpen(false) }}
              className="w-full px-3 py-1.5 text-[10px] text-left text-[--color-text-secondary] hover:bg-[--color-surface-overlay] transition-colors font-medium tracking-wide"
            >
              .ocloom
            </button>
            <div className="border-t border-[--color-border-subtle]" />
            <button
              type="button"
              onClick={() => { handleExportPrompts(); setExportOpen(false) }}
              className="w-full px-3 py-1.5 text-[10px] text-left text-[--color-text-secondary] hover:bg-[--color-surface-overlay] transition-colors font-medium tracking-wide"
            >
              Prompts .md
            </button>
          </div>
        )}
      </div>
      <button type="button" onClick={handleOpen} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Import
      </button>
      <button type="button" onClick={() => setShowSaveSkillModal(true)} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Save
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
      <div className="flex-1" />
      <button type="button" onClick={clearWorkflow} className="px-2.5 py-1 text-[10px] rounded-sm bg-transparent hover:bg-[--color-node-orchestrator]/10 text-[--color-text-muted] hover:text-[--color-node-orchestrator] font-medium tracking-wide transition-colors">
        Clear
      </button>
    </div>
  )
}

function StatusBar() {
  const {
    nodes,
    edges,
    canUndo,
    executionMode,
    setExecutionMode,
    showOwnershipEdges,
    setShowOwnershipEdges,
    showNodeDetails,
    setShowNodeDetails,
    edgeStyle,
    setEdgeStyle,
  } = useWorkflowStore()

  const isTeamMode = executionMode === 'claude-team'

  return (
    <div className="flex items-center justify-between px-3 h-7 bg-[--color-surface-raised] border-t border-[--color-border-subtle] shrink-0">
      {/* 좌측: 읽기 전용 상태 */}
      <div className="flex items-center gap-2 text-[9px] font-mono text-[--color-text-muted] tracking-wide select-none">
        <span>{nodes.length} nodes</span>
        <span className="opacity-30">·</span>
        <span>{edges.length} edges</span>
        <span className="opacity-30">·</span>
        <span className={canUndo ? 'text-[--color-text-secondary]' : 'opacity-30'}>
          undo {canUndo ? '↩' : '—'}
        </span>
      </div>

      {/* 우측: 설정 상태 토글 */}
      <div className="flex items-center gap-3 text-[9px] font-mono tracking-wide select-none">
        {/* Edge style: 세그먼트 버튼 */}
        <div className="flex items-center gap-px">
          {(['bezier', 'smoothstep', 'step', 'straight'] as const).map((style) => {
            const labels: Record<string, string> = { bezier: '~', smoothstep: '⌐', step: '┐', straight: '—' }
            const active = edgeStyle === style
            return (
              <button
                key={style}
                type="button"
                title={style}
                onClick={() => setEdgeStyle(style)}
                className="px-1.5 py-0.5 rounded-sm transition-colors"
                style={{
                  color: active ? 'var(--color-accent)' : 'var(--color-text-muted)',
                  background: active ? 'var(--color-surface-overlay)' : 'transparent',
                }}
              >
                {labels[style]}
              </button>
            )
          })}
        </div>

        <span className="opacity-20">|</span>

        {/* Ownership: 색상 점 + 텍스트 */}
        <button
          type="button"
          onClick={() => setShowOwnershipEdges(!showOwnershipEdges)}
          className="flex items-center gap-1 transition-colors"
        >
          <span className={`w-1.5 h-1.5 rounded-full transition-colors ${showOwnershipEdges ? 'bg-[--color-node-orchestrator]' : 'bg-[--color-border]'}`} />
          <span className={`transition-colors ${showOwnershipEdges ? 'text-[--color-node-orchestrator]' : 'text-[--color-text-muted]'}`}>
            ownership
          </span>
        </button>

        <span className="opacity-20">|</span>

        {/* Detail: 텍스트 + 스위치 */}
        <div className="flex items-center gap-1.5">
          <span
            className="transition-colors"
            style={{ color: showNodeDetails ? 'var(--color-accent)' : 'var(--color-text-muted)' }}
          >
            detail
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showNodeDetails}
            aria-label="Show node details"
            onClick={() => setShowNodeDetails(!showNodeDetails)}
            className="relative inline-flex h-3 w-6 items-center rounded-full border transition-all"
            style={showNodeDetails
              ? { borderColor: 'var(--color-accent)', backgroundColor: 'var(--color-accent)' }
              : { borderColor: 'var(--color-text-secondary)', backgroundColor: 'var(--color-surface-overlay)' }}
          >
            <span
              className={`inline-block h-2 w-2 rounded-full transition-transform ${showNodeDetails ? 'translate-x-3.5' : 'translate-x-0.5'}`}
              style={{ backgroundColor: showNodeDetails ? 'white' : 'var(--color-text-secondary)' }}
            />
          </button>
        </div>

        <span className="opacity-20">|</span>

        {/* Team: 텍스트 + 스위치 (배지 없음, 색상으로만 구분) */}
        <div className="flex items-center gap-1.5">
          <span
            className="transition-colors"
            style={{ color: isTeamMode ? 'var(--color-node-step)' : 'var(--color-text-muted)' }}
          >
            team
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isTeamMode}
            aria-label="Team mode"
            onClick={() => setExecutionMode(isTeamMode ? 'sub-agent' : 'claude-team')}
            className="relative inline-flex h-3 w-6 items-center rounded-full border transition-all"
            style={isTeamMode
              ? { borderColor: 'var(--color-node-step)', backgroundColor: 'var(--color-node-step)' }
              : { borderColor: 'var(--color-text-secondary)', backgroundColor: 'var(--color-surface-overlay)' }}
          >
            <span
              className={`inline-block h-2 w-2 rounded-full transition-transform ${isTeamMode ? 'translate-x-3.5' : 'translate-x-0.5'}`}
              style={{ backgroundColor: isTeamMode ? 'white' : 'var(--color-text-secondary)' }}
            />
          </button>
        </div>
      </div>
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
      <StatusBar />
    </div>
  )
}
