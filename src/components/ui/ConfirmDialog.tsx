import { Modal } from './Modal'

interface ConfirmDialogProps {
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  message,
  confirmLabel = '계속하기',
  cancelLabel = '취소',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal onClose={onCancel} title="Confirm">
      <div className="p-4 flex flex-col gap-4">
        <p className="text-xs leading-relaxed text-[--color-text-secondary]">
          {message}
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-[10px] rounded-sm bg-[--color-surface-overlay] text-[--color-text-secondary] font-medium tracking-wide hover:bg-[--color-border] hover:text-[--color-text-primary] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3 py-1.5 text-[10px] rounded-sm bg-[--color-accent] text-white font-medium tracking-wide hover:opacity-90 transition-opacity"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
