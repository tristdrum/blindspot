import React, { useEffect } from 'react'

interface DeleteConfirmationModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  onConfirm,
  onCancel
}) => {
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

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        className="card-base max-w-xs w-full p-5 transform transition-all text-center shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Message */}
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          you sure?
        </p>

        {/* Action */}
        <button
          onClick={onConfirm}
          className="btn-danger"
        >
          delete
        </button>
      </div>
    </div>
  )
}