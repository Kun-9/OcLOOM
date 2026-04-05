import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { Canvas } from '../components/canvas/Canvas'
import { DraftRestoreBanner } from '../components/canvas/DraftRestoreBanner'
import { NodePalette } from '../components/canvas/NodePalette'
import { PropertiesPanel } from '../components/canvas/PropertiesPanel'
import { PromptPreview } from '../components/canvas/PromptPreview'
import { SaveLibraryModal } from '../components/ui/SaveLibraryModal'
import { TemplateModal } from '../components/ui/TemplateModal'
import { useOverwriteGuard } from '../components/ui/useOverwriteGuard'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import { generatePrompts } from '../engine/promptGenerator'
import { TEMPLATES } from '../engine/templates'
import { buildImportedWorkflowSnapshot, clearDraftSnapshot, isDefaultWorkflowSnapshot, readDraftSnapshot, writeDraftSnapshot } from '../workflowPersistence'
import type { DraftWorkflowSnapshot, Skill, WorkflowSnapshotData } from '../types'
import type { WorkflowTemplate } from '../engine/templates'

const CLEAR_WARNING_MESSAGE = '저장되지 않은 변경사항이 있습니다. 초기화하면 작업이 사라집니다.'
const IMPORT_WARNING_MESSAGE = '저장되지 않은 변경사항이 있습니다. 파일을 불러오면 현재 작업이 사라집니다.'
const ROUTE_WARNING_MESSAGE = '저장되지 않은 변경사항이 있습니다. 페이지를 벗어나면 현재 작업이 사라질 수 있습니다.'

function createWorkflowSnapshotData(
  workflowName: string,
  nodes: WorkflowSnapshotData['nodes'],
  edges: WorkflowSnapshotData['edges'],
  nodeCounter: number,
  executionMode: WorkflowSnapshotData['executionMode'],
): WorkflowSnapshotData {
  return {
    workflowName,
    nodes,
    edges,
    nodeCounter,
    executionMode,
  }
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(url)
}

function createWorkflowSlug(workflowName: string, fallback: string) {
  return workflowName.toLowerCase().replace(/\s+/g, '-') || fallback
}

function Toolbar() {
  const {
    nodes,
    edges,
    workflowName,
    setWorkflowName,
    clearWorkflow,
    replaceWorkflow,
    requestLayout,
    layoutMode,
    executionMode,
    nodeCounter,
    markClean,
    isDirty,
  } = useWorkflowStore()

  const [showSaveLibraryModal, setShowSaveLibraryModal] = useState(false)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)
  const { requestOverwrite, confirmDialog } = useOverwriteGuard(isDirty)

  const handleLoadTemplate = (template: WorkflowTemplate) => {
    setShowTemplateModal(false)
    requestOverwrite({
      message: '저장되지 않은 변경사항이 있습니다. 템플릿을 불러오면 현재 작업이 사라집니다.',
      action: () => {
        replaceWorkflow({
          nodes: template.nodes,
          edges: template.edges,
          workflowName: template.name,
          nodeCounter: template.nodes.length + 5,
          executionMode,
        }, { markDirty: false })
        clearDraftSnapshot()
      },
    })
  }

  const createCurrentSnapshot = () => createWorkflowSnapshotData(
    workflowName,
    nodes,
    edges,
    nodeCounter,
    executionMode,
  )

  const finalizeExplicitSave = (snapshot: WorkflowSnapshotData) => {
    markClean()
    writeDraftSnapshot(snapshot)
  }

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
    const snapshot = createCurrentSnapshot()
    const data = { ...snapshot, name: workflowName, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    triggerDownload(blob, `${createWorkflowSlug(workflowName, 'workflow')}.ocloom.json`)
    finalizeExplicitSave(snapshot)
  }

  const handleExportPrompts = () => {
    const prompts = generatePrompts(nodes, edges)
    if (!prompts.length) return
    const slug = createWorkflowSlug(workflowName, 'prompts')
    const content = prompts.map((p) => `# ${p.label}\n\n${p.content}`).join('\n\n---\n\n')
    triggerDownload(new Blob([content], { type: 'text/markdown' }), `${slug}-prompts.md`)
  }

  const handleOpen = () => {
    requestOverwrite({
      message: IMPORT_WARNING_MESSAGE,
      action: () => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json'
        input.onchange = async (event) => {
          const file = (event.target as HTMLInputElement).files?.[0]
          if (!file) return

          try {
            const text = await file.text()
            const data = JSON.parse(text) as unknown
            const snapshot = buildImportedWorkflowSnapshot(data, file.name, executionMode)

            if (!snapshot) {
              alert('워크플로 파일 형식을 확인해 주세요.')
              return
            }

            replaceWorkflow(snapshot, { markDirty: false })
          } catch {
            alert('파일을 불러오지 못했습니다. JSON 형식을 확인해 주세요.')
          }
        }
        input.click()
      },
    })
  }

  const handleSaveSkillSubmit = async (name: string, category: string) => {
    const snapshot = createCurrentSnapshot()
    const skill: Skill = {
      id: `skill-${Date.now()}`,
      name,
      description: '',
      category,
      executionMode,
      workflow: {
        id: `wf-${Date.now()}`,
        name,
        description: '',
        nodes,
        edges,
        nodeCounter,
        executionMode,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
    }

    await apiClient.skills.save(skill)
    finalizeExplicitSave(snapshot)
  }

  const handleClear = () => {
    requestOverwrite({
      message: CLEAR_WARNING_MESSAGE,
      action: () => {
        clearWorkflow()
        clearDraftSnapshot()
      },
    })
  }

  return (
    <div className="flex items-center gap-1.5 px-3 h-9 bg-[--color-surface-raised] border-b border-[--color-border-subtle]">
      {confirmDialog}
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
      <button type="button" onClick={() => setShowTemplateModal(true)} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Templates
      </button>
      <button type="button" onClick={() => setShowSaveLibraryModal(true)} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        Save to Library
      </button>
      {showSaveLibraryModal && (
        <SaveLibraryModal
          onSave={handleSaveSkillSubmit}
          onClose={() => setShowSaveLibraryModal(false)}
        />
      )}
      {showTemplateModal && (
        <TemplateModal
          templates={TEMPLATES}
          onSelect={handleLoadTemplate}
          onClose={() => setShowTemplateModal(false)}
        />
      )}
      <button type="button" onClick={requestLayout} className="px-2.5 py-1 text-[10px] rounded-sm bg-[--color-surface-overlay] hover:bg-[--color-border] hover:text-[--color-text-primary] text-[--color-text-secondary] font-medium tracking-wide transition-colors">
        {layoutMode === 'bfs' ? 'Align · BFS' : 'Align · 순서'}
      </button>
      <div className="flex-1" />
      <button type="button" onClick={handleClear} className="px-2.5 py-1 text-[10px] rounded-sm bg-transparent hover:bg-[--color-node-orchestrator]/10 text-[--color-text-muted] hover:text-[--color-node-orchestrator] font-medium tracking-wide transition-colors">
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
  const [draftSnapshot, setDraftSnapshot] = useState<DraftWorkflowSnapshot | null>(null)
  const {
    nodes,
    edges,
    workflowName,
    nodeCounter,
    executionMode,
    isDirty,
    replaceWorkflow,
  } = useWorkflowStore()
  const blocker = useBlocker(isDirty)
  const {
    openConfirm,
    confirmDialog,
    isConfirmOpen,
  } = useOverwriteGuard(isDirty)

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

  useEffect(() => {
    const currentState = useWorkflowStore.getState()
    const snapshot = createWorkflowSnapshotData(
      currentState.workflowName,
      currentState.nodes,
      currentState.edges,
      currentState.nodeCounter,
      currentState.executionMode,
    )

    if (!isDefaultWorkflowSnapshot(snapshot)) return
    setDraftSnapshot(readDraftSnapshot())
  }, [])

  useEffect(() => {
    const snapshot = createWorkflowSnapshotData(
      workflowName,
      nodes,
      edges,
      nodeCounter,
      executionMode,
    )

    if (isDefaultWorkflowSnapshot(snapshot)) return

    const timeoutId = window.setTimeout(() => {
      writeDraftSnapshot(snapshot)
    }, 1000)

    return () => window.clearTimeout(timeoutId)
  }, [edges, executionMode, nodeCounter, nodes, workflowName])

  useEffect(() => {
    if (!isDirty) return

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  useEffect(() => {
    if (blocker.state !== 'blocked' || isConfirmOpen) return

    openConfirm({
      message: ROUTE_WARNING_MESSAGE,
      action: () => blocker.proceed(),
      onCancel: () => blocker.reset(),
    })
  }, [blocker, isConfirmOpen, openConfirm])

  const handleRestoreDraft = () => {
    if (!draftSnapshot) return
    replaceWorkflow(draftSnapshot, { markDirty: true })
    setDraftSnapshot(null)
  }

  const handleDismissDraft = () => {
    clearDraftSnapshot()
    setDraftSnapshot(null)
  }

  return (
    <div className="flex flex-col h-full">
      {confirmDialog}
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
          {draftSnapshot && (
            <DraftRestoreBanner
              workflowName={draftSnapshot.workflowName}
              savedAt={draftSnapshot.savedAt}
              onRestore={handleRestoreDraft}
              onDismiss={handleDismissDraft}
            />
          )}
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
