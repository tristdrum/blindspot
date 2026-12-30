export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Keep this identical to the Supabase default so existing sessions survive upgrades.
const project = new URL(supabaseUrl).hostname.split('.')[0]
export const sessionStorageKey = `sb-${project}-auth-token`

export function hasStoredSession() {
  try {
    // This is a loading hint only. The auth client owns all session data.
    return sessionStorageKey in window.localStorage
  } catch {
    // Storage can be disabled. Let the SDK handle its own fallback.
    return true
  }
}
