import { supabase } from './supabase'

export const signUp = async (email: string, password: string, metadata?: { nickname?: string }) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata || {}
    }
  })
  return { data, error }
}

export const signUpWithMagicLink = async (email: string, metadata?: { nickname?: string }) => {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      data: metadata || {}
    }
  })
  return { data, error }
}

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  return { error }
}

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  return { user, error }
}

export const getUserNickname = async (userId: string): Promise<string> => {
  try {
    // Use RPC function to get user nickname from auth metadata
    const { data, error } = await supabase.rpc('get_user_nickname', { user_id: userId })
    if (error) {
      console.error('Error fetching user nickname:', error)
      return 'someone'
    }
    return data || 'someone'
  } catch (error) {
    console.error('Error fetching user nickname:', error)
    return 'someone'
  }
}

export const checkEmailExists = async (email: string): Promise<boolean> => {
  try {
    // Use RPC function to check if email exists
    const { data, error } = await supabase.rpc('check_email_exists', { user_email: email })
    if (error) {
      console.error('Error checking email existence:', error)
      return false // Default to false (new user) on error for better UX
    }
    return data || false
  } catch (error) {
    console.error('Error checking email existence:', error)
    return false // Default to false (new user) on error for better UX
  }
}