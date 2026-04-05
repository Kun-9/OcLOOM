import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SkillCard } from '../components/library/SkillCard'
import { useOverwriteGuard } from '../components/ui/useOverwriteGuard'
import { useWorkflowStore } from '../store/workflowStore'
import { apiClient } from '../api/client'
import { buildSkillWorkflowSnapshot } from '../workflowPersistence'
import type { Skill } from '../types'

const LIBRARY_OPEN_WARNING_MESSAGE = '저장되지 않은 변경사항이 있습니다. 라이브러리 워크플로를 불러오면 현재 작업이 사라집니다.'

export function LibraryPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [filter, setFilter] = useState('')
  const { replaceWorkflow, isDirty, executionMode } = useWorkflowStore()
  const navigate = useNavigate()
  const { requestOverwrite, confirmDialog } = useOverwriteGuard(isDirty)

  useEffect(() => {
    apiClient.skills.list().then(setSkills)
  }, [])

  const categories = [...new Set(skills.map((s) => s.category))]
  const filtered = filter ? skills.filter((s) => s.category === filter) : skills

  const handleLoad = (skill: Skill) => {
    requestOverwrite({
      message: LIBRARY_OPEN_WARNING_MESSAGE,
      action: () => {
        replaceWorkflow(buildSkillWorkflowSnapshot(skill, executionMode), { markDirty: false })
        navigate('/')
      },
    })
  }

  const handleDelete = async (id: string) => {
    await apiClient.skills.delete(id)
    setSkills((prev) => prev.filter((s) => s.id !== id))
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {confirmDialog}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-sm font-semibold text-[--color-text-primary] uppercase tracking-[0.15em]">Library</h2>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('')}
            className={`px-3 py-1 text-[10px] rounded-sm font-medium tracking-wide uppercase transition-colors ${!filter ? 'bg-[--color-accent] text-white' : 'bg-[--color-surface-overlay] text-[--color-text-muted] hover:text-[--color-text-secondary] border border-[--color-border]'}`}
          >
            All
          </button>
          {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1 text-[10px] rounded-sm font-medium tracking-wide uppercase transition-colors ${filter === cat ? 'bg-[--color-node-output] text-white' : 'bg-[--color-surface-overlay] text-[--color-text-muted] hover:text-[--color-text-secondary] border border-[--color-border]'}`}
              >
              {cat}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-[--color-text-muted] text-xs mb-2">No workflows in your Library yet</p>
          <p className="text-[--color-text-muted] text-[10px] opacity-60">Create a workflow on the Canvas page and save it to your Library</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((skill) => (
            <SkillCard key={skill.id} skill={skill} onLoad={handleLoad} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  )
}
