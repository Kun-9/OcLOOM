import { useState, useMemo } from 'react'
import { useWorkflowStore } from '../../store/workflowStore'
import { generatePrompt } from '../../engine/promptGenerator'

export function PromptPreview() {
  const { nodes, edges } = useWorkflowStore()
  const [isExpanded, setIsExpanded] = useState(true)
  const [copied, setCopied] = useState(false)

  const prompt = useMemo(() => generatePrompt(nodes, edges), [nodes, edges])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(prompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([prompt], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'prompt.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-800 border border-gray-700 rounded-full px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 z-10"
      >
        Show Prompt Preview
      </button>
    )
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 h-64 bg-gray-900 border-t border-gray-700 flex flex-col z-10">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <h3 className="text-sm font-medium text-gray-300">Generated Prompt</h3>
        <div className="flex items-center gap-2">
          <button onClick={handleCopy} className="px-3 py-1 text-xs rounded bg-blue-600 hover:bg-blue-500 text-white">
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={handleDownload} className="px-3 py-1 text-xs rounded bg-gray-700 hover:bg-gray-600 text-gray-300">
            Download
          </button>
          <button onClick={() => setIsExpanded(false)} className="text-gray-500 hover:text-gray-300 text-lg leading-none">
            &times;
          </button>
        </div>
      </div>
      <pre className="flex-1 overflow-auto p-4 text-sm text-gray-300 font-mono whitespace-pre-wrap">
        {prompt || 'Add nodes and connect them to generate a prompt.'}
      </pre>
    </div>
  )
}
