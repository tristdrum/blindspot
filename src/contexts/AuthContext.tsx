import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { markAboutComplete } from '../lib/auth'

interface AuthContextType {
  user: User | null
  loading: boolean
  isFirstTime: boolean
  completeAbout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

/**
 * AuthProvider manages authentication state globally
 * Eliminates auth state duplication across components
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isFirstTime, setIsFirstTime] = useState(false)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setIsFirstTime(session?.user?.user_metadata?.is_first_time ?? false)
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        setIsFirstTime(session?.user?.user_metadata?.is_first_time ?? false)
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const completeAbout = async () => {
    try {
      await markAboutComplete()
      setIsFirstTime(false)
    } catch (error) {
      console.error('Failed to mark about as complete:', error)
    }
  }

  const value: AuthContextType = {
    user,
    loading,
    isFirstTime,
    completeAbout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Hook to access auth context
 * Throws error if used outside AuthProvider
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}