import { useWorkflowStore } from '../../store/workflowStore'
import type { InputProperties, ProcessProperties, DecisionProperties, OutputProperties, NoteProperties, NodeProperties } from '../../types'

function PropertyField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-gray-500 uppercase tracking-wider">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-blue-500"
      />
    </div>
  )
}

export function PropertiesPanel() {
  const { nodes, selectedNodeId, updateNodeTitle, updateNodeProperties, removeNode } = useWorkflowStore()
  const node = nodes.find((n) => n.id === selectedNodeId)

  if (!node) {
    return (
      <div className="w-72 bg-gray-900 border-l border-gray-800 p-4 flex items-center justify-center">
        <p className="text-gray-600 text-sm">Select a node to edit</p>
      </div>
    )
  }

  const updateProp = (key: string, value: string) => {
    updateNodeProperties(node.id, { ...node.properties, [key]: value } as NodeProperties)
  }

  const renderFields = () => {
    switch (node.type) {
      case 'input': {
        const p = node.properties as InputProperties
        return (
          <>
            <PropertyField label="Role" value={p.role} onChange={(v) => updateProp('role', v)} />
            <PropertyField label="Context" value={p.context} onChange={(v) => updateProp('context', v)} />
            <PropertyField label="Constraints" value={p.constraints} onChange={(v) => updateProp('constraints', v)} />
          </>
        )
      }
      case 'process': {
        const p = node.properties as ProcessProperties
        return (
          <>
            <PropertyField label="Action" value={p.action} onChange={(v) => updateProp('action', v)} />
            <PropertyField label="Details" value={p.details} onChange={(v) => updateProp('details', v)} />
            <PropertyField label="Examples" value={p.examples} onChange={(v) => updateProp('examples', v)} />
          </>
        )
      }
      case 'decision': {
        const p = node.properties as DecisionProperties
        return (
          <>
            <PropertyField label="Condition" value={p.condition} onChange={(v) => updateProp('condition', v)} />
            <PropertyField label="True Branch" value={p.trueBranch} onChange={(v) => updateProp('trueBranch', v)} />
            <PropertyField label="False Branch" value={p.falseBranch} onChange={(v) => updateProp('falseBranch', v)} />
          </>
        )
      }
      case 'output': {
        const p = node.properties as OutputProperties
        return (
          <>
            <PropertyField label="Format" value={p.format} onChange={(v) => updateProp('format', v)} />
            <PropertyField label="Tone" value={p.tone} onChange={(v) => updateProp('tone', v)} />
            <PropertyField label="Length" value={p.length} onChange={(v) => updateProp('length', v)} />
          </>
        )
      }
      case 'note': {
        const p = node.properties as NoteProperties
        return <PropertyField label="Content" value={p.content} onChange={(v) => updateProp('content', v)} />
      }
    }
  }

  const typeColors: Record<string, string> = {
    input: 'text-blue-400', process: 'text-green-400', decision: 'text-yellow-400',
    output: 'text-purple-400', note: 'text-gray-400',
  }

  return (
    <div className="w-72 bg-gray-900 border-l border-gray-800 p-4 flex flex-col gap-4 overflow-y-auto">
      <div className="flex items-center justify-between">
        <span className={`text-xs font-mono font-bold uppercase ${typeColors[node.type]}`}>{node.type}</span>
        <button onClick={() => removeNode(node.id)} className="text-red-500 hover:text-red-400 text-xs">Delete</button>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-gray-500 uppercase tracking-wider">Title</label>
        <input
          value={node.title}
          onChange={(e) => updateNodeTitle(node.id, e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        />
      </div>
      {renderFields()}
    </div>
  )
}
