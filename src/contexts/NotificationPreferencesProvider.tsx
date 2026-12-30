import React, { useState, useEffect, useCallback, type ReactNode } from 'react'
import { getUserPreferences, updateUserPreferences, type UserPreferences, getBrowserTimezone, setUserTimezone } from '../lib/email-notifications'
import { NotificationPreferencesContext } from './NotificationPreferencesContext'

interface NotificationPreferencesProviderProps {
  children: ReactNode
  userId: string
}

export const NotificationPreferencesProvider: React.FC<NotificationPreferencesProviderProps> = ({ children, userId }) => {
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(true)
  const [notificationTime, setNotificationTime] = useState('07:00')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPreferences = useCallback(async () => {
    if (!userId) return

    try {
      setLoading(true)
      setError(null)
      const preferences = await getUserPreferences(userId)
      
      if (preferences) {
        setEmailNotificationsEnabled(preferences.email_notifications_enabled)
        setNotificationTime(preferences.notification_time.substring(0, 5)) // Remove seconds
      }
      return preferences
    } catch (err) {
      console.error('Error loading notification preferences:', err)
      setError('Failed to load notification preferences')
    } finally {
      setLoading(false)
    }
  }, [userId])

  const refreshPreferences = useCallback(async () => {
    await loadPreferences()
  }, [loadPreferences])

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

  useEffect(() => {
    let active = true

    const initialise = async () => {
      const preferences = await loadPreferences()
      if (!active || preferences?.timezone !== 'UTC') return

      // The timezone RPC only changes the timezone, not either displayed setting.
      try {
        const browserTimezone = getBrowserTimezone()
        if (browserTimezone && browserTimezone !== 'UTC') {
          await setUserTimezone(userId, browserTimezone)
        }
      } catch (error) {
        console.error('Error auto-setting timezone:', error)
      }
    }

    void initialise()
    return () => {
      active = false
    }
  }, [loadPreferences, userId])

  const value = {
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
