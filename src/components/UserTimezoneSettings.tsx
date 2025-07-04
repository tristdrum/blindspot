import { useState, useEffect } from 'react'
import { ChevronDown, Globe, Check } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { 
  getUserPreferences, 
  setUserTimezone, 
  searchTimezones,
  getBrowserTimezone,
  type TimezoneOption 
} from '../lib/email-notifications'
import { toast } from 'react-hot-toast'

export function UserTimezoneSettings() {
  const { user } = useAuth()
  const [timezone, setTimezone] = useState<string>('')
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [timezones, setTimezones] = useState<TimezoneOption[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      loadUserPreferences()
    }
  }, [user])

  useEffect(() => {
    if (searchTerm) {
      searchForTimezones()
    } else {
      setTimezones([])
    }
  }, [searchTerm])

  const loadUserPreferences = async () => {
    if (!user) return
    
    try {
      const prefs = await getUserPreferences(user.id)
      if (prefs) {
        setTimezone(prefs.timezone)
      } else {
        // Set browser timezone as default
        const browserTz = getBrowserTimezone()
        setTimezone(browserTz)
        // Automatically save browser timezone
        await setUserTimezone(user.id, browserTz)
      }
    } catch (error) {
      console.error('Error loading preferences:', error)
      // Fallback to browser timezone
      setTimezone(getBrowserTimezone())
    }
  }

  const searchForTimezones = async () => {
    setLoading(true)
    try {
      const results = await searchTimezones(searchTerm)
      setTimezones(results)
    } catch (error) {
      console.error('Error searching timezones:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTimezoneSelect = async (selectedTimezone: string) => {
    if (!user) return
    
    setSaving(true)
    try {
      await setUserTimezone(user.id, selectedTimezone)
      setTimezone(selectedTimezone)
      setIsOpen(false)
      setSearchTerm('')
      toast.success('Timezone updated successfully')
    } catch (error) {
      console.error('Error updating timezone:', error)
      toast.error('Failed to update timezone')
    } finally {
      setSaving(false)
    }
  }

  const formatOffset = (offset: string) => {
    // Convert interval to hours format (e.g., "05:30:00" -> "+05:30")
    const match = offset.match(/(-?)(\d{2}):(\d{2})/)
    if (!match) return offset
    const sign = match[1] || '+'
    const hours = match[2]
    const minutes = match[3]
    return `${sign}${hours}:${minutes}`
  }

  return (
    <div className="space-y-2">
      <label className="text-body-secondary flex items-center gap-2">
        <Globe className="w-4 h-4" />
        Timezone
      </label>
      
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="input-base w-full text-left flex items-center justify-between"
          disabled={saving}
        >
          <span>{timezone || 'Select timezone'}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute top-full mt-1 w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50 max-h-80 overflow-hidden flex flex-col">
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search timezones..."
                className="input-base w-full"
                autoFocus
              />
            </div>

            <div className="overflow-y-auto flex-1">
              {loading ? (
                <div className="p-4 text-center text-body-secondary">
                  Loading...
                </div>
              ) : searchTerm && timezones.length === 0 ? (
                <div className="p-4 text-center text-body-secondary">
                  No timezones found
                </div>
              ) : searchTerm ? (
                timezones.map((tz) => (
                  <button
                    key={tz.name}
                    onClick={() => handleTimezoneSelect(tz.name)}
                    className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-body">{tz.name}</div>
                      <div className="text-caption text-muted">
                        {tz.abbrev} • UTC{formatOffset(tz.utc_offset)}
                      </div>
                    </div>
                    {timezone === tz.name && (
                      <Check className="w-4 h-4 text-primary-600" />
                    )}
                  </button>
                ))
              ) : (
                <div className="p-4 text-center text-body-secondary">
                  Start typing to search timezones
                </div>
              )}
            </div>

            {!searchTerm && timezone && (
              <div className="p-2 border-t border-gray-200 dark:border-gray-700">
                <div className="px-2 py-1 text-caption text-muted">
                  Current: {timezone}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}