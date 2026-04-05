import type { Skill } from '../../types'

interface SkillCardProps {
  skill: Skill
  onLoad: (skill: Skill) => void
  onDelete: (id: string) => void
}

const CATEGORY_COLORS: Record<string, string> = {
  'code-review': '--color-node-step',
  writing: '--color-node-role',
  analysis: '--color-node-context',
  general: '--color-node-note',
}

function categoryColor(cat: string): string {
  return CATEGORY_COLORS[cat] ?? '--color-node-output'
}

export function SkillCard({ skill, onLoad, onDelete }: SkillCardProps) {
  const color = categoryColor(skill.category)
  const nodeCount = skill.workflow.nodes.filter((n) => n.type !== 'note').length
  const roleCount = skill.workflow.nodes.filter((n) => n.type === 'role').length

  return (
    <div className="bg-[--color-surface-raised] border border-[--color-border] rounded-sm flex flex-col hover:border-[--color-border-subtle] transition-colors group">
      {/* Top accent bar */}
      <div className="h-0.5 rounded-t-sm" style={{ background: `var(${color})` }} />

      <div className="px-3 pt-3 pb-2.5 flex flex-col gap-2 flex-1">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <h3 className="text-xs font-semibold text-[--color-text-primary] truncate leading-tight">
              {skill.name}
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-[9px] font-mono font-semibold tracking-wider px-1.5 py-0.5 rounded-sm"
                style={{ color: `var(${color})`, background: `color-mix(in srgb, var(${color}) 12%, transparent)` }}
              >
                {skill.category}
              </span>
              {skill.executionMode === 'claude-team' && (
                <span className="text-[9px] font-mono font-semibold tracking-wider px-1.5 py-0.5 rounded-sm border border-[--color-accent]/30 bg-[--color-accent]/10 text-[--color-accent]">
                  TEAM
                </span>
              )}
            </div>
          </div>
          <span className="text-[9px] text-[--color-text-muted] font-mono shrink-0 mt-0.5">
            {new Date(skill.createdAt).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}
          </span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[--color-text-muted]">{nodeCount} nodes</span>
          {roleCount > 0 && (
            <>
              <span className="text-[--color-border-subtle]">·</span>
              <span className="text-[10px] text-[--color-text-muted]">{roleCount} roles</span>
            </>
          )}
          <span className="text-[--color-border-subtle]">·</span>
          <span className="text-[10px] text-[--color-text-muted]">{skill.workflow.edges.length} edges</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex border-t border-[--color-border-subtle]">
        <button
          type="button"
          onClick={() => onLoad(skill)}
          className="flex-1 px-3 py-1.5 text-[10px] font-medium tracking-wide text-[--color-text-secondary] hover:text-[--color-text-primary] hover:bg-[--color-surface-overlay] transition-colors"
        >
          Open
        </button>
        <div className="w-px bg-[--color-border-subtle]" />
        <button
          type="button"
          onClick={() => onDelete(skill.id)}
          className="px-3 py-1.5 text-[10px] font-medium tracking-wide text-[--color-text-muted] hover:text-[--color-node-orchestrator] hover:bg-[--color-node-orchestrator]/5 transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  )
}
