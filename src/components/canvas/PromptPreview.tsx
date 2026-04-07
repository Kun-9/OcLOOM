import { useState, useMemo, useEffect, useRef } from 'react'
import { useWorkflowStore } from '../../store/workflowStore'
import { generatePrompts } from '../../engine/promptGenerator'

export function PromptPreview() {
  const { nodes, edges, mission, goal } = useWorkflowStore()
  const [isExpanded, setIsExpanded] = useState(true)
  const [activeTab, setActiveTab] = useState(0)
  const [copiedSource, setCopiedSource] = useState<string | null>(null)
  const [openDropdown, setOpenDropdown] = useState<'copy' | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openDropdown) return
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [openDropdown])

  const prompts = useMemo(() => generatePrompts(nodes, edges, mission, goal), [nodes, edges, mission, goal])
  const safeActiveTab = activeTab < prompts.length ? activeTab : 0
  const currentPrompt = prompts[safeActiveTab] ?? null

  const handleCopy = async () => {
    if (!currentPrompt) return
    try {
      await navigator.clipboard.writeText(currentPrompt.content)
      setCopiedSource('single')
      setTimeout(() => setCopiedSource(null), 2000)
    } catch { /* clipboard not available */ }
  }

  const handleCopyAll = async () => {
    const all = prompts.map((p) => `# ${p.label}\n\n${p.content}`).join('\n\n---\n\n')
    try {
      await navigator.clipboard.writeText(all)
      setCopiedSource('all')
      setTimeout(() => setCopiedSource(null), 2000)
    } catch { /* clipboard not available */ }
  }


  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[--color-surface-raised] border border-[--color-border] rounded-sm px-4 py-1.5 text-[11px] text-[--color-text-secondary] hover:bg-[--color-surface-overlay] z-10 font-medium tracking-wide transition-colors"
      >
        PROMPTS ({prompts.length})
      </button>
    )
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 h-64 bg-[#0c0c0e] border-t border-[--color-border] flex flex-col z-10">
      {/* Header */}
      <div className="flex items-center justify-between px-3 h-8 border-b border-[--color-border-subtle] shrink-0 relative z-[1]">
        <span className="text-[10px] font-medium text-[--color-text-muted] uppercase tracking-[0.15em]">
          Prompts <span className="text-[--color-text-muted] opacity-50">{prompts.length}</span>
        </span>
        <div ref={dropdownRef} className="flex items-center gap-1">
          {/* COPY 드롭다운 */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === 'copy' ? null : 'copy')}
              className="flex items-center gap-0.5 px-2 py-0.5 text-[10px] rounded-sm bg-[--color-accent] text-white font-medium tracking-wide hover:opacity-90 transition-opacity"
            >
              {copiedSource ? 'COPIED' : 'COPY'}
              <span className="opacity-70">▾</span>
            </button>
            {openDropdown === 'copy' && (
              <div className="absolute top-full mt-1 right-0 bg-[#1e1e22] border border-[--color-border] rounded-sm overflow-hidden z-20 min-w-[90px]">
                <button
                  type="button"
                  onClick={() => { handleCopy(); setOpenDropdown(null) }}
                  className="w-full px-3 py-1.5 text-[10px] text-left text-[--color-text-secondary] hover:bg-[--color-surface-overlay] transition-colors font-medium tracking-wide"
                >
                  Current
                </button>
                <button
                  type="button"
                  onClick={() => { handleCopyAll(); setOpenDropdown(null) }}
                  className="w-full px-3 py-1.5 text-[10px] text-left text-[--color-text-secondary] hover:bg-[--color-surface-overlay] transition-colors font-medium tracking-wide"
                >
                  All
                </button>
              </div>
            )}
          </div>

          <button type="button" onClick={() => setIsExpanded(false)} className="ml-1 text-[--color-text-muted] hover:text-[--color-text-secondary] text-sm leading-none transition-colors">
            &times;
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 px-3 border-b border-[--color-border-subtle] overflow-x-auto shrink-0">
        {prompts.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActiveTab(i)}
            className={`px-3 py-1.5 text-[10px] font-medium tracking-wide uppercase border-b transition-colors whitespace-nowrap ${
                i === safeActiveTab
                ? p.type === 'team'
                  ? 'border-[--color-node-orchestrator] text-[--color-node-orchestrator]'
                  : 'border-[--color-node-role] text-[--color-node-role]'
                : 'border-transparent text-[--color-text-muted] hover:text-[--color-text-secondary]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <pre className="flex-1 overflow-auto p-3 text-[11px] text-[--color-text-secondary] font-mono whitespace-pre-wrap leading-relaxed">
        {currentPrompt?.content || 'Add Role nodes and connect Steps to generate prompts.'}
      </pre>
    </div>
  )
}
