import { createContext, useContext } from 'react'
import type { UserPreferences } from '../lib/email-notifications'

interface NotificationPreferencesContextType {
  emailNotificationsEnabled: boolean
  notificationTime: string
  loading: boolean
  error: string | null
  updatePreferences: (preferences: Partial<UserPreferences>) => Promise<void>
  refreshPreferences: () => Promise<void>
}

export const NotificationPreferencesContext = createContext<NotificationPreferencesContextType | undefined>(undefined)

export const useNotificationPreferences = (): NotificationPreferencesContextType => {
  const context = useContext(NotificationPreferencesContext)
  if (context === undefined) {
    throw new Error('useNotificationPreferences must be used within a NotificationPreferencesProvider')
  }
  return context
}
