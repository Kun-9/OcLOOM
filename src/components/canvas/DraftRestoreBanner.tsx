interface DraftRestoreBannerProps {
  workflowName: string
  savedAt: string
  onRestore: () => void
  onDismiss: () => void
}

function formatRelativeSavedAt(savedAt: string): string {
  const diffMs = Date.now() - new Date(savedAt).getTime()
  if (!Number.isFinite(diffMs) || diffMs < 0) return '방금'

  const diffMinutes = Math.floor(diffMs / 60000)
  if (diffMinutes < 1) return '방금'
  if (diffMinutes < 60) return `${diffMinutes}분 전`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}시간 전`

  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}일 전`
}

export function DraftRestoreBanner({ workflowName, savedAt, onRestore, onDismiss }: DraftRestoreBannerProps) {
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-sm border border-[--color-border] bg-[--color-surface-raised]/95 backdrop-blur text-[10px] text-[--color-text-secondary] shadow-2xl">
      <span className="whitespace-nowrap">
        이전 작업 <span className="text-[--color-text-primary]">“{workflowName}”</span> 이 있습니다 ({formatRelativeSavedAt(savedAt)})
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onRestore}
          className="px-2.5 py-1 rounded-sm bg-[--color-accent] text-white font-medium tracking-wide hover:opacity-90 transition-opacity"
        >
          복원
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="px-2.5 py-1 rounded-sm bg-[--color-surface-overlay] text-[--color-text-secondary] font-medium tracking-wide hover:bg-[--color-border] hover:text-[--color-text-primary] transition-colors"
        >
          무시
        </button>
      </div>
    </div>
  )
}
