import { supabase } from './supabase'

export interface UserPreferences {
  user_id: string
  timezone: string
  email_notifications_enabled: boolean
  notification_time: string
  created_at: string
  updated_at: string
}

export interface TimezoneOption {
  name: string
  abbrev: string
  utc_offset: string
  is_dst: boolean
}

export async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
    console.error('Error fetching user preferences:', error)
    throw error
  }

  return data
}

export async function updateUserPreferences(
  userId: string,
  preferences: Partial<Omit<UserPreferences, 'user_id' | 'created_at' | 'updated_at'>>
): Promise<UserPreferences> {
  const { data, error } = await supabase
    .from('user_preferences')
    .upsert({
      user_id: userId,
      ...preferences,
    })
    .select()
    .single()

  if (error) {
    console.error('Error updating user preferences:', error)
    throw error
  }

  return data
}

export async function setUserTimezone(userId: string, timezone: string): Promise<boolean> {
  const { data, error } = await supabase
    .rpc('set_user_timezone', {
      p_user_id: userId,
      p_timezone: timezone,
    })

  if (error) {
    console.error('Error setting user timezone:', error)
    throw error
  }

  return data
}

export async function getAvailableTimezones(): Promise<TimezoneOption[]> {
  const { data, error } = await supabase
    .rpc('get_available_timezones')

  if (error) {
    console.error('Error fetching timezones:', error)
    throw error
  }

  return data || []
}

export async function searchTimezones(searchTerm: string): Promise<TimezoneOption[]> {
  const { data, error } = await supabase
    .rpc('search_timezones', { search_term: searchTerm })

  if (error) {
    console.error('Error searching timezones:', error)
    throw error
  }

  return data || []
}

// Get user's browser timezone
export function getBrowserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

// Format time for display (e.g., "07:00" -> "7:00 AM")
export function formatNotificationTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
}

// Convert display time back to 24-hour format
export function parseNotificationTime(displayTime: string): string {
  const match = displayTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
  if (!match) return '07:00:00'

  let hours = parseInt(match[1])
  const minutes = match[2]
  const period = match[3].toUpperCase()

  if (period === 'PM' && hours !== 12) {
    hours += 12
  } else if (period === 'AM' && hours === 12) {
    hours = 0
  }

  return `${hours.toString().padStart(2, '0')}:${minutes}:00`
}