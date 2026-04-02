import { useEffect } from 'react'
import { createPortal } from 'react-dom'

interface ModalProps {
  onClose: () => void
  title?: string
  children: React.ReactNode
}

export function Modal({ onClose, title, children }: ModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-80 bg-[--color-surface-raised] border border-[--color-border] rounded shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between px-4 py-3 border-b border-[--color-border-subtle]">
            <span className="text-xs font-medium text-[--color-text-primary] tracking-wide">{title}</span>
            <button
              type="button"
              onClick={onClose}
              className="text-[--color-text-muted] hover:text-[--color-text-primary] transition-colors text-base leading-none"
            >
              ×
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}
