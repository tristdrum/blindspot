import React, { useEffect, useState } from 'react'

interface DeleteAccountModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  onConfirm,
  onCancel
}) => {
  const [confirmText, setConfirmText] = useState('')

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onCancel])

  // Reset confirmation text when modal closes
  useEffect(() => {
    if (!isOpen) {
      setConfirmText('')
    }
  }, [isOpen])

  if (!isOpen) return null

  const isConfirmValid = confirmText === 'DELETE'

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        className="card-base max-w-md w-full p-6 transform transition-all shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title */}
        <h3 className="text-heading-3 text-center mb-4">
          delete account
        </h3>

        {/* Warning */}
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
          <p className="text-red-800 dark:text-red-200 text-sm">
            this action cannot be undone. your account and all feedback will be permanently deleted.
          </p>
        </div>

        {/* Confirmation Input */}
        <div className="mb-6">
          <label className="block text-caption text-gray-600 dark:text-gray-400 mb-2">
            type DELETE to confirm:
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="input-base w-full"
            placeholder="DELETE"
            autoFocus
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-center">
          <button
            onClick={onCancel}
            className="btn-ghost"
          >
            cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!isConfirmValid}
            className="btn-danger disabled:opacity-50 disabled:cursor-not-allowed"
          >
            delete account
          </button>
        </div>
      </div>
    </div>
  )
}