import { useCallback, useMemo } from 'react'
import toast from 'react-hot-toast'
import { X, Check, AlertCircle, Info, Package, Undo2, Trash2, Heart } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'archive' | 'unarchive' | 'delete' | 'favorite'

interface ToastOptions {
  duration?: number
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
}

/**
 * Custom toast hook with consistent styling and icons
 * Provides standardized toast notifications across the app
 */
export const useToast = () => {
  const showToast = useCallback((message: string, type: ToastType = 'info', options: ToastOptions = {}) => {
    const { duration = 4000, position } = options

    const toastConfig = getToastConfig(type)
    
    return toast(message, {
      icon: toastConfig.icon,
      style: toastConfig.style,
      duration,
      position,
    })
  }, [])

  // Convenience methods for common toast types
  const success = useCallback((message: string, options?: ToastOptions) => 
    showToast(message, 'success', options), [showToast])

  const error = useCallback((message: string, options?: ToastOptions) => 
    showToast(message, 'error', options), [showToast])

  const warning = useCallback((message: string, options?: ToastOptions) => 
    showToast(message, 'warning', options), [showToast])

  const info = useCallback((message: string, options?: ToastOptions) => 
    showToast(message, 'info', options), [showToast])

  // Action-specific methods for common app operations
  const archived = useCallback((options?: ToastOptions) => 
    showToast('archived', 'archive', options), [showToast])

  const unarchived = useCallback((options?: ToastOptions) => 
    showToast('unarchived', 'unarchive', options), [showToast])

  const deleted = useCallback((options?: ToastOptions) => 
    showToast('deleted', 'delete', options), [showToast])

  const favorited = useCallback((options?: ToastOptions) => 
    showToast('favorited', 'favorite', { duration: 1500, ...options }), [showToast])

  const unfavorited = useCallback((options?: ToastOptions) => 
    showToast('unfavorited', 'favorite', { duration: 1500, ...options }), [showToast])

  const failed = useCallback((options?: ToastOptions) => 
    showToast('failed', 'error', options), [showToast])

  const shared = useCallback((options?: ToastOptions) => 
    showToast('shared', 'success', options), [showToast])

  const copied = useCallback((message: string = 'copied!', options?: ToastOptions) => 
    showToast(message, 'success', { duration: 2000, ...options }), [showToast])

  return useMemo(() => ({
    // Generic method
    showToast,
    
    // Common types
    success,
    error,
    warning,
    info,
    
    // App-specific actions
    archived,
    unarchived,
    deleted,
    favorited,
    unfavorited,
    failed,
    shared,
    copied,
  }), [showToast, success, error, warning, info, archived, unarchived, deleted, favorited, unfavorited, failed, shared, copied])
}

/**
 * Get standardized toast configuration for each type
 */
function getToastConfig(type: ToastType) {
  const configs = {
    success: {
      icon: <Check size={16} />,
      style: { background: '#16a34a', color: 'white' }
    },
    error: {
      icon: <X size={16} />,
      style: { background: '#991b1b', color: 'white' }
    },
    warning: {
      icon: <AlertCircle size={16} />,
      style: { background: '#ea580c', color: 'white' }
    },
    info: {
      icon: <Info size={16} />,
      style: { background: '#2563eb', color: 'white' }
    },
    archive: {
      icon: <Package size={16} />,
      style: { background: '#92400e', color: 'white' }
    },
    unarchive: {
      icon: <Undo2 size={16} />,
      style: { background: '#ea580c', color: 'white' }
    },
    delete: {
      icon: <Trash2 size={16} />,
      style: { background: '#dc2626', color: 'white' }
    },
    favorite: {
      icon: <Heart size={16} />,
      style: { background: '#be185d', color: 'white' }
    }
  }

  return configs[type] || configs.info
}