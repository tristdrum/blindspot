import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'
import { sessionStorageKey, supabaseAnonKey, supabaseUrl } from './supabase-config'

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: { storageKey: sessionStorageKey },
})
