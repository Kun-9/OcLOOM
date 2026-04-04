import { useCallback, useMemo, useState } from 'react'
import { ConfirmDialog } from './ConfirmDialog'

interface OverwriteRequest {
  message: string
  action: () => void
  confirmLabel?: string
  cancelLabel?: string
  onCancel?: () => void
}

function runAction(action: () => void) {
  action()
}

export function useOverwriteGuard(isDirty: boolean) {
  const [request, setRequest] = useState<OverwriteRequest | null>(null)

  const openConfirm = useCallback((nextRequest: OverwriteRequest) => {
    setRequest(nextRequest)
  }, [])

  const requestOverwrite = useCallback((nextRequest: OverwriteRequest) => {
    if (!isDirty) {
      runAction(nextRequest.action)
      return
    }

    openConfirm(nextRequest)
  }, [isDirty, openConfirm])

  const handleCancel = useCallback(() => {
    setRequest((currentRequest) => {
      currentRequest?.onCancel?.()
      return null
    })
  }, [])

  const handleConfirm = useCallback(() => {
    setRequest((currentRequest) => {
      if (currentRequest) runAction(currentRequest.action)
      return null
    })
  }, [])

  const confirmDialog = useMemo(() => {
    if (!request) return null

    return (
      <ConfirmDialog
        message={request.message}
        confirmLabel={request.confirmLabel}
        cancelLabel={request.cancelLabel}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    )
  }, [handleCancel, handleConfirm, request])

  return {
    openConfirm,
    requestOverwrite,
    confirmDialog,
    isConfirmOpen: request !== null,
  }
}
