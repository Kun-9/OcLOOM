import type { Skill } from '../../types'

interface SkillCardProps {
  skill: Skill
  onLoad: (skill: Skill) => void
  onDelete: (id: string) => void
}

export function SkillCard({ skill, onLoad, onDelete }: SkillCardProps) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 flex flex-col gap-3 hover:border-gray-600 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-white font-medium">{skill.name}</h3>
          <span className="text-xs text-purple-400 bg-purple-900/30 px-2 py-0.5 rounded-full">{skill.category}</span>
        </div>
        <span className="text-xs text-gray-600">{new Date(skill.createdAt).toLocaleDateString()}</span>
      </div>
      <p className="text-gray-400 text-sm">
        {skill.workflow.nodes.length} nodes &middot; {skill.workflow.edges.length} connections
      </p>
      <div className="flex gap-2 mt-auto">
        <button onClick={() => onLoad(skill)} className="flex-1 px-3 py-1.5 text-xs rounded bg-blue-600 hover:bg-blue-500 text-white">
          Open in Canvas
        </button>
        <button onClick={() => onDelete(skill.id)} className="px-3 py-1.5 text-xs rounded bg-gray-700 hover:bg-red-900 text-gray-400 hover:text-red-300">
          Delete
        </button>
      </div>
    </div>
  )
}
