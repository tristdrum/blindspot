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
        className="bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 max-w-xs w-full p-5 transform transition-all text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Message */}
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          you sure?
        </p>

        {/* Action */}
        <button
          onClick={onConfirm}
          className="px-6 py-2 text-white bg-red-600 hover:bg-red-500 dark:bg-red-450 dark:hover:bg-red-600 rounded-lg transition-colors"
        >
          delete
        </button>
      </div>
    </div>
  )
}