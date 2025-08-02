import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { getUserPreferences, updateUserPreferences, UserPreferences, setUserTimezone } from '../lib/email-notifications'

interface NotificationPreferencesContextType {
  emailNotificationsEnabled: boolean
  notificationTime: string
  loading: boolean
  error: string | null
  updatePreferences: (preferences: Partial<UserPreferences>) => Promise<void>
  refreshPreferences: () => Promise<void>
}

const NotificationPreferencesContext = createContext<NotificationPreferencesContextType | undefined>(undefined)

interface NotificationPreferencesProviderProps {
  children: ReactNode
  userId: string
}

export const NotificationPreferencesProvider: React.FC<NotificationPreferencesProviderProps> = ({ children, userId }) => {
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(true)
  const [notificationTime, setNotificationTime] = useState('07:00')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshPreferences = useCallback(async () => {
    if (!userId) return

    try {
      setLoading(true)
      setError(null)
      const preferences = await getUserPreferences(userId)
      
      if (preferences) {
        setEmailNotificationsEnabled(preferences.email_notifications_enabled)
        setNotificationTime(preferences.notification_time.substring(0, 5)) // Remove seconds
      }
    } catch (err) {
      console.error('Error loading notification preferences:', err)
      setError('Failed to load notification preferences')
    } finally {
      setLoading(false)
    }
  }, [userId])

  const updatePreferences = useCallback(async (preferences: Partial<UserPreferences>) => {
    if (!userId) return

    try {
      setError(null)
      await updateUserPreferences(userId, preferences)
      
      // Update local state immediately for optimistic updates
      if (preferences.email_notifications_enabled !== undefined) {
        setEmailNotificationsEnabled(preferences.email_notifications_enabled)
      }
      if (preferences.notification_time !== undefined) {
        setNotificationTime(preferences.notification_time.substring(0, 5))
      }
    } catch (err) {
      console.error('Error updating notification preferences:', err)
      setError('Failed to update notification preferences')
      // Refresh from server on error to ensure consistency
      await refreshPreferences()
      throw err // Re-throw so calling component can handle it
    }
  }, [userId, refreshPreferences])

  // Load preferences on mount and when userId changes
  useEffect(() => {
    if (userId) {
      refreshPreferences()
    }
  }, [userId, refreshPreferences])

  // Auto-detect and set browser timezone if current is UTC
  useEffect(() => {
    const autoSetTimezone = async () => {
      if (!userId) return
      
      try {
        const preferences = await getUserPreferences(userId)
        
        // Only auto-set if timezone is UTC (default from trigger)
        if (preferences?.timezone === 'UTC') {
          const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone
          if (browserTimezone && browserTimezone !== 'UTC') {
            await setUserTimezone(userId, browserTimezone)
            // Refresh preferences to reflect the new timezone
            await refreshPreferences()
          }
        }
      } catch (error) {
        console.error('Error auto-setting timezone:', error)
        // Don't set error state for this background operation
      }
    }

    if (userId) {
      autoSetTimezone()
    }
  }, [userId, refreshPreferences])

  const value: NotificationPreferencesContextType = {
    emailNotificationsEnabled,
    notificationTime,
    loading,
    error,
    updatePreferences,
    refreshPreferences
  }

  return (
    <NotificationPreferencesContext.Provider value={value}>
      {children}
    </NotificationPreferencesContext.Provider>
  )
}

export const useNotificationPreferences = (): NotificationPreferencesContextType => {
  const context = useContext(NotificationPreferencesContext)
  if (context === undefined) {
    throw new Error('useNotificationPreferences must be used within a NotificationPreferencesProvider')
  }
  return context
}