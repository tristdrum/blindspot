import React, { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { User } from '@supabase/supabase-js'
import { hasStoredSession, sessionStorageKey } from '../lib/supabase-config'
import { AuthContext } from './AuthContext'

interface AuthProviderProps {
  children: ReactNode
}

/**
 * AuthProvider manages authentication state globally
 * Eliminates auth state duplication across components
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { pathname, search, hash } = useLocation()
  // Callback links and returning visitors must finish restoring auth before routing.
  const possibleCallback = Boolean(hash || (search && !/^\?via=[^&]*$/.test(search)))
  const [loading, setLoading] = useState(() => possibleCallback || hasStoredSession())
  const [started, setStarted] = useState(loading)
  const [user, setUser] = useState<User | null>(null)
  const [isFirstTime, setIsFirstTime] = useState(false)
  const needsClient = started || possibleCallback || !['/', '/about', '/auth'].includes(pathname)

  useEffect(() => {
    // Recheck storage after the first render in case another tab just signed in.
    if (!needsClient && !hasStoredSession()) {
      // A visitor on a public page can sign in from another tab.
      const onStorage = (event: StorageEvent) => {
        if (event.key === sessionStorageKey) setStarted(true)
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    }

    let disposed = false
    let unsubscribe: (() => void) | undefined
    import('../lib/supabase').then(({ supabase }) => {
      if (disposed) return
      // The subscription also delivers INITIAL_SESSION after callback processing.
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setStarted(true)
        setUser(session?.user ?? null)
        setIsFirstTime(session?.user?.user_metadata?.is_first_time ?? false)
        setLoading(false)
      })
      unsubscribe = () => data.subscription.unsubscribe()
    }).catch(() => {
      if (disposed) return
      console.error('Failed to initialise authentication')
      setLoading(false)
    })

    return () => {
      disposed = true
      unsubscribe?.()
    }
  }, [needsClient])

  const completeAbout = async () => {
    try {
      const { markAboutComplete } = await import('../lib/auth')
      await markAboutComplete()
      setIsFirstTime(false)
    } catch (error) {
      console.error('Failed to mark about as complete:', error)
    }
  }

  const value = {
    user,
    loading,
    isFirstTime,
    startAuth: () => setStarted(true),
    completeAbout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
