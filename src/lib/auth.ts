import { supabase } from './supabase'

export const signUp = async (email: string, password: string, metadata?: { nickname?: string }) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata || {},
      emailRedirectTo: `${window.location.origin}/auth`
    }
  })
  return { data, error }
}

export const signUpWithMagicLink = async (email: string, metadata?: { nickname?: string }) => {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      data: metadata || {},
      emailRedirectTo: `${window.location.origin}/auth`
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

export const getUserNickname = async (userId: string): Promise<string | null> => {
  try {
    // Use RPC function to get user nickname from auth metadata
    // Returns NULL if user doesn't exist, nickname or 'someone' if user exists
    const { data, error } = await supabase.rpc('get_user_nickname', { user_id: userId })
    if (error) {
      console.error('Error fetching user nickname:', error)
      return null // Return null on error to trigger user existence check failure
    }
    return data // Will be null if user doesn't exist, string if user exists
  } catch (error) {
    console.error('Error fetching user nickname:', error)
    return null // Return null on error to trigger user existence check failure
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

export const resendVerificationEmail = async () => {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: (await supabase.auth.getUser()).data.user?.email || ''
  })
  return { error }
}


export const sendPasswordResetEmail = async (email: string) => {
  const currentOrigin = window.location.origin
  console.log('Password reset origin:', currentOrigin)
  
  // Force local development URL for testing
  const redirectUrl = currentOrigin.includes('localhost') || currentOrigin.includes('192.168') 
    ? 'http://192.168.68.147:5173/auth'
    : `${currentOrigin}/auth`
  
  console.log('Using redirect URL:', redirectUrl)
  
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectUrl,
    emailRedirectTo: redirectUrl  // Try both parameter names
  })
  return { data, error }
}

export const updatePassword = async (newPassword: string) => {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  })
  return { data, error }
}

export const deleteAccount = async () => {
  const { data, error } = await supabase.rpc('delete_user')
  
  // Check if the function returned an error in the data
  if (data && data.error) {
    return { error: { message: data.error } }
  }
  
  return { error }
}