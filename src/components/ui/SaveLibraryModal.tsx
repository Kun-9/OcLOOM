import { useEffect, useRef, useState } from 'react'
import { Modal } from './Modal'

interface SaveLibraryModalProps {
  onSave: (name: string, category: string) => Promise<void>
  onClose: () => void
}

export function SaveLibraryModal({ onSave, onClose }: SaveLibraryModalProps) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    nameInputRef.current?.focus()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setError('')
    setSaving(true)

    try {
      await onSave(name.trim(), category.trim() || 'general')
      setSaved(true)
      setTimeout(onClose, 1000)
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal onClose={onClose} title="Save to Library">
      {saved ? (
        <div className="px-4 py-8 text-center text-xs text-[--color-node-step] tracking-wide">
          Saved to Library
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="save-library-name" className="text-[10px] text-[--color-text-muted] tracking-widest uppercase">Name</label>
            <input
              id="save-library-name"
              ref={nameInputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-workflow"
              className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2 py-1.5 text-xs text-[--color-text-primary] focus:outline-none focus:border-[--color-accent] transition-colors font-sans"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="save-library-category" className="text-[10px] text-[--color-text-muted] tracking-widest uppercase">Category</label>
            <input
              id="save-library-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="general"
              className="bg-[--color-surface] border border-[--color-border] rounded-sm px-2 py-1.5 text-xs text-[--color-text-primary] focus:outline-none focus:border-[--color-accent] transition-colors font-sans"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={!name.trim() || saving}
              className="flex-1 px-3 py-1.5 text-[10px] rounded-sm bg-[--color-accent] text-white font-medium tracking-wide hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              {saving ? 'Saving…' : 'Save to Library'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-[10px] rounded-sm bg-[--color-surface-overlay] text-[--color-text-secondary] font-medium tracking-wide hover:bg-[--color-border] hover:text-[--color-text-primary] transition-colors"
            >
              Cancel
            </button>
          </div>
          {error && (
            <p className="text-[10px] text-[--color-node-orchestrator] tracking-wide">
              {error}
            </p>
          )}
        </form>
      )}
    </Modal>
  )
}
