import type { WorkflowTemplate } from '../../engine/templates'

const NODE_TYPE_COLORS: Record<string, string> = {
  orchestrator: '#e8364e',
  role: '#d4912a',
  context: '#2a9dba',
  step: '#3aa656',
  decision: '#c4a520',
  output: '#8a5ec4',
  note: '#555558',
}

interface TemplateCardProps {
  template: WorkflowTemplate
  onSelect: (template: WorkflowTemplate) => void
}

function TemplateCard({ template, onSelect }: TemplateCardProps) {
  const nodeTypeCounts = template.nodes.reduce<Record<string, number>>((acc, node) => {
    acc[node.type] = (acc[node.type] ?? 0) + 1
    return acc
  }, {})

  const displayTypes = Object.entries(nodeTypeCounts).filter(([type]) => type !== 'orchestrator')

  return (
    <button
      type="button"
      onClick={() => onSelect(template)}
      className="text-left p-4 rounded-sm border border-[--color-border] bg-[--color-surface] hover:border-[--color-accent] hover:bg-[--color-surface-overlay] transition-all group"
    >
      <div className="flex items-start justify-between mb-2 gap-2">
        <span className="text-xs font-semibold text-[--color-text-primary] group-hover:text-[--color-accent] transition-colors leading-tight">
          {template.name}
        </span>
        {/* 노드 타입 도트 미리보기 */}
        <div className="flex items-center gap-1 shrink-0 pt-0.5">
          <span
            title="Orchestrator"
            style={{ background: NODE_TYPE_COLORS.orchestrator }}
            className="w-2 h-2 rounded-full"
          />
          {displayTypes.map(([type, count]) => (
            Array.from({ length: Math.min(count, 3) }).map((_, i) => (
              <span
                key={`${type}-${i}`}
                title={type}
                style={{ background: NODE_TYPE_COLORS[type] ?? '#555558' }}
                className="w-2 h-2 rounded-full"
              />
            ))
          ))}
        </div>
      </div>
      <p className="text-[10px] text-[--color-text-muted] leading-relaxed">
        {template.description}
      </p>
      <div className="mt-3 flex items-center gap-1 flex-wrap">
        {displayTypes.map(([type, count]) => (
          <span
            key={type}
            className="text-[9px] px-1.5 py-0.5 rounded-sm font-mono"
            style={{
              color: NODE_TYPE_COLORS[type] ?? '#555558',
              background: `${NODE_TYPE_COLORS[type] ?? '#555558'}18`,
              border: `1px solid ${NODE_TYPE_COLORS[type] ?? '#555558'}30`,
            }}
          >
            {count} {type}
          </span>
        ))}
      </div>
    </button>
  )
}

interface TemplateModalProps {
  templates: WorkflowTemplate[]
  onSelect: (template: WorkflowTemplate) => void
  onClose: () => void
}

export function TemplateModal({ templates, onSelect, onClose }: TemplateModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select a template"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Modal */}
      <div className="relative z-10 w-full max-w-2xl mx-4 bg-[#16161a] border border-[--color-border] rounded-sm shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[--color-border-subtle]">
          <div>
            <h2 className="text-xs font-semibold text-[--color-text-primary] uppercase tracking-[0.15em]">
              Templates
            </h2>
            <p className="text-[10px] text-[--color-text-muted] mt-0.5">
              검증된 에이전트 패턴으로 빠르게 시작하세요
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors text-base leading-none px-1"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {templates.map((template) => (
            <TemplateCard key={template.id} template={template} onSelect={onSelect} />
          ))}
        </div>
        <div className="px-5 py-3 border-t border-[--color-border-subtle]">
          <p className="text-[9px] text-[--color-text-muted] opacity-60">
            템플릿을 불러오면 현재 캔버스가 교체됩니다. 저장되지 않은 작업은 미리 Export하세요.
          </p>
        </div>
      </div>
    </div>
  )
}
