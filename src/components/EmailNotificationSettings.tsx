import { useState, useEffect } from 'react'
import { Mail, Clock, Bell, BellOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { 
  getUserPreferences, 
  updateUserPreferences,
  formatNotificationTime,
  type UserPreferences
} from '../lib/email-notifications'
import { toast } from 'react-hot-toast'

export function EmailNotificationSettings() {
  const { user } = useAuth()
  const [, setPreferences] = useState<UserPreferences | null>(null)
  const [enabled, setEnabled] = useState(true)
  const [notificationTime, setNotificationTime] = useState('07:00')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      loadPreferences()
    }
  }, [user])

  const loadPreferences = async () => {
    if (!user) return

    try {
      const prefs = await getUserPreferences(user.id)
      if (prefs) {
        setPreferences(prefs)
        setEnabled(prefs.email_notifications_enabled)
        setNotificationTime(prefs.notification_time.substring(0, 5)) // Remove seconds
      }
    } catch (error) {
      console.error('Error loading preferences:', error)
    }
  }

  const handleToggleNotifications = async () => {
    if (!user) return

    setSaving(true)
    try {
      const newEnabled = !enabled
      await updateUserPreferences(user.id, {
        email_notifications_enabled: newEnabled,
      })
      setEnabled(newEnabled)
      toast.success(
        newEnabled 
          ? 'Email notifications enabled' 
          : 'Email notifications disabled'
      )
    } catch (error) {
      console.error('Error updating notifications:', error)
      toast.error('Failed to update notification settings')
    } finally {
      setSaving(false)
    }
  }

  const handleTimeChange = async (newTime: string) => {
    if (!user) return

    setSaving(true)
    try {
      const time24h = `${newTime}:00` // Add seconds
      await updateUserPreferences(user.id, {
        notification_time: time24h,
      })
      setNotificationTime(newTime)
      toast.success('Notification time updated')
    } catch (error) {
      console.error('Error updating notification time:', error)
      toast.error('Failed to update notification time')
    } finally {
      setSaving(false)
    }
  }

  const generateTimeOptions = () => {
    const options = []
    for (let hour = 0; hour < 24; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`
      const displayTime = formatNotificationTime(`${time}:00`)
      options.push({ value: time, label: displayTime })
    }
    return options
  }

  return (
    <div className="space-y-6">
      <div className="card-base p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/20 rounded-lg">
              <Mail className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h3 className="text-heading-4 mb-1">Email Notifications</h3>
              <p className="text-body-secondary">
                Receive daily digests of your unread feedback
              </p>
            </div>
          </div>
          
          <button
            onClick={handleToggleNotifications}
            disabled={saving}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full transition-colors
              ${enabled ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'}
              ${saving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                ${enabled ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        </div>

        {enabled && (
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-3">
              <Clock className="w-4 h-4 text-muted" />
              <label className="text-body-secondary">
                Daily notification time
              </label>
            </div>
            
            <select
              value={notificationTime}
              onChange={(e) => handleTimeChange(e.target.value)}
              disabled={saving}
              className="input-base w-full sm:w-auto"
            >
              {generateTimeOptions().map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            
            <p className="mt-2 text-caption text-muted">
              You'll receive emails at this time in your local timezone
            </p>
          </div>
        )}
      </div>

      <div className="card-base p-6">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
            {enabled ? (
              <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            ) : (
              <BellOff className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            )}
          </div>
          <div>
            <h4 className="text-body mb-1">
              {enabled ? 'Notifications are enabled' : 'Notifications are disabled'}
            </h4>
            <p className="text-body-secondary">
              {enabled 
                ? `You'll receive a daily email at ${formatNotificationTime(notificationTime + ':00')} with any unread feedback`
                : 'You won\'t receive email notifications for new feedback'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}