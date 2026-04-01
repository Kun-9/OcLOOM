import { useState, useMemo, useEffect } from 'react'
import { useWorkflowStore } from '../../store/workflowStore'
import { generatePrompts } from '../../engine/promptGenerator'

export function PromptPreview() {
  const { nodes, edges } = useWorkflowStore()
  const [isExpanded, setIsExpanded] = useState(true)
  const [activeTab, setActiveTab] = useState(0)
  const [copiedSource, setCopiedSource] = useState<string | null>(null)

  const prompts = useMemo(() => generatePrompts(nodes, edges), [nodes, edges])

  const currentPrompt = prompts[activeTab] ?? null

  useEffect(() => {
    if (activeTab >= prompts.length && prompts.length > 0) {
      setActiveTab(0)
    }
  }, [activeTab, prompts.length])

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

  const handleDownload = () => {
    if (!currentPrompt) return
    const blob = new Blob([currentPrompt.content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${currentPrompt.label.toLowerCase().replace(/\s+/g, '-')}-prompt.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadAll = () => {
    const all = prompts.map((p) => `# ${p.label}\n\n${p.content}`).join('\n\n---\n\n')
    const blob = new Blob([all], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'all-prompts.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-800 border border-gray-700 rounded-full px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 z-10"
      >
        Show Prompt Preview ({prompts.length} prompts)
      </button>
    )
  }

  const tabColors: Record<string, string> = {
    orchestrator: 'border-rose-400 text-rose-400',
    role: 'border-amber-400 text-amber-400',
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 h-72 bg-gray-900 border-t border-gray-700 flex flex-col z-10">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-medium text-gray-300">Prompts</h3>
          <span className="text-xs text-gray-600">{prompts.length} generated</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleCopy} className="px-3 py-1 text-xs rounded bg-blue-600 hover:bg-blue-500 text-white">
            {copiedSource === 'single' ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={handleCopyAll} className="px-3 py-1 text-xs rounded bg-blue-800 hover:bg-blue-700 text-blue-200">
            {copiedSource === 'all' ? 'Copied!' : 'Copy All'}
          </button>
          <button onClick={handleDownload} className="px-3 py-1 text-xs rounded bg-gray-700 hover:bg-gray-600 text-gray-300">
            Download
          </button>
          <button onClick={handleDownloadAll} className="px-3 py-1 text-xs rounded bg-gray-700 hover:bg-gray-600 text-gray-300">
            Download All
          </button>
          <button onClick={() => setIsExpanded(false)} className="text-gray-500 hover:text-gray-300 text-lg leading-none ml-2">
            &times;
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 px-4 border-b border-gray-800 overflow-x-auto">
        {prompts.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setActiveTab(i)}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              i === activeTab
                ? tabColors[p.type] || 'border-blue-400 text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {p.type === 'orchestrator' ? '⬡ ' : '● '}{p.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <pre className="flex-1 overflow-auto p-4 text-sm text-gray-300 font-mono whitespace-pre-wrap">
        {currentPrompt?.content || 'Add Role nodes and connect Steps to generate prompts.'}
      </pre>
    </div>
  )
}
