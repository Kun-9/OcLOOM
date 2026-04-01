import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SkillCard } from '../components/skills/SkillCard'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import type { Skill } from '../types'

export function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [filter, setFilter] = useState('')
  const { loadWorkflow } = useWorkflowStore()
  const navigate = useNavigate()

  useEffect(() => {
    apiClient.skills.list().then(setSkills)
  }, [])

  const categories = [...new Set(skills.map((s) => s.category))]
  const filtered = filter ? skills.filter((s) => s.category === filter) : skills

  const handleLoad = (skill: Skill) => {
    loadWorkflow(skill.workflow.nodes, skill.workflow.edges, skill.name)
    navigate('/')
  }

  const handleDelete = async (id: string) => {
    await apiClient.skills.delete(id)
    setSkills((prev) => prev.filter((s) => s.id !== id))
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Skills</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('')}
            className={`px-3 py-1 text-xs rounded-full ${!filter ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1 text-xs rounded-full ${filter === cat ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 mb-2">No skills saved yet</p>
          <p className="text-gray-600 text-sm">Create a workflow and save it as a skill from the Canvas page</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((skill) => (
            <SkillCard key={skill.id} skill={skill} onLoad={handleLoad} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  )
}
