import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Eye, Mail, Lock, EyeOff, User } from 'lucide-react'
import { signIn, signUp, signUpWithMagicLink, checkEmailExists } from '../lib/auth'
import { Header } from './Header'
import { getRandomPlaceholder, DEFAULT_PLACEHOLDERS, addNewPlaceholder } from '../lib/fun-placeholders'
import toast from 'react-hot-toast'

interface AuthFormProps {
  onSuccess: () => void
}

export const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  
  // Email validation and user detection
  const [userExists, setUserExists] = useState<boolean | null>(null)
  const [isCheckingEmail, setIsCheckingEmail] = useState(false)
  
  // Debounce timers
  const emailTimeoutRef = useRef<NodeJS.Timeout>()
  const nicknameTimeoutRef = useRef<NodeJS.Timeout>()
  
  // Field visibility state
  const [showNicknameField, setShowNicknameField] = useState(false)
  const [showPasswordField, setShowPasswordField] = useState(false)
  const [showSubmitButton, setShowSubmitButton] = useState(false)
  
  // Fun placeholders
  const [placeholders, setPlaceholders] = useState(DEFAULT_PLACEHOLDERS)
  
  // Magic link sent state
  const [magicLinkSent, setMagicLinkSent] = useState(false)
  const [sentEmail, setSentEmail] = useState('')
  const [countdown, setCountdown] = useState(30)
  const [canResend, setCanResend] = useState(false)
  
  // Nickname caps message state
  const [showCapsMessage, setShowCapsMessage] = useState(false)

  // Email validation function
  const isEmailValid = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  // Debounced email checking function
  const debouncedCheckEmail = useCallback(async (email: string) => {
    setIsCheckingEmail(true)
    try {
      const exists = await checkEmailExists(email)
      setUserExists(exists)
      
      // Show appropriate fields based on user status
      if (exists) {
        // Existing user - show password field and submit button
        setShowPasswordField(true)
        setShowSubmitButton(true)
        setShowNicknameField(false)
      } else {
        // New user - show nickname field only
        setShowNicknameField(true)
        setShowPasswordField(false)
        setShowSubmitButton(false)
      }
    } catch (error) {
      console.error('Error checking user existence:', error)
      setUserExists(false)
      // Default to new user flow on error
      setShowNicknameField(true)
      setShowPasswordField(false)
      setShowSubmitButton(false)
    } finally {
      setIsCheckingEmail(false)
    }
  }, [])

  // Handle email changes with debouncing
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEmail = e.target.value
    setEmail(newEmail)
    
    const valid = isEmailValid(newEmail)
    
    // Reset all states when email changes
    setUserExists(null)
    setShowNicknameField(false)
    setShowPasswordField(false)
    setShowSubmitButton(false)
    setNickname('')
    
    // Clear existing timeout
    if (emailTimeoutRef.current) {
      clearTimeout(emailTimeoutRef.current)
    }
    
    if (valid) {
      // Set debounced timeout for email checking
      emailTimeoutRef.current = setTimeout(() => {
        debouncedCheckEmail(newEmail)
      }, 500)
    }
  }

  // Handle nickname changes with debouncing and lowercase enforcement
  const handleNicknameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value
    const lowercased = input.toLowerCase()
    
    // Check if user tried to enter uppercase
    if (input !== lowercased) {
      setShowCapsMessage(true)
      // Auto-hide message after 3 seconds (50% longer than original 2 seconds)
      setTimeout(() => setShowCapsMessage(false), 3000)
    }
    
    // Always set the lowercase version
    setNickname(lowercased)
    
    // Clear existing timeout
    if (nicknameTimeoutRef.current) {
      clearTimeout(nicknameTimeoutRef.current)
    }
    
    // Only set timeout if there's content
    if (lowercased.trim().length > 0) {
      nicknameTimeoutRef.current = setTimeout(() => {
        // For new users, show password field and submit button after nickname is complete
        if (userExists === false) {
          setShowPasswordField(true)
          setShowSubmitButton(true)
        }
      }, 500)
    } else {
      // Hide password and submit if nickname is empty
      if (userExists === false) {
        setShowPasswordField(false)
        setShowSubmitButton(false)
      }
    }
  }

  // Load random fun placeholder and generate new one on component mount
  useEffect(() => {
    try {
      const randomPlaceholder = getRandomPlaceholder()
      setPlaceholders(randomPlaceholder)
    } catch (error) {
      console.error('Failed to get random placeholder:', error)
      setPlaceholders(DEFAULT_PLACEHOLDERS)
    }
  }, [])

  // Generate new placeholder on every component mount (like LandingPage)
  useEffect(() => {
    const generateNewPlaceholder = async () => {
      // Always generate a new placeholder when AuthForm loads
      // This runs in the background and doesn't block the UI
      await addNewPlaceholder()
    }
    
    generateNewPlaceholder()
  }, [])

  // Countdown timer for resend functionality
  useEffect(() => {
    if (magicLinkSent && countdown > 0) {
      const timer = setInterval(() => {
        setCountdown(prev => prev - 1)
      }, 1000)
      return () => clearInterval(timer)
    } else if (countdown === 0) {
      setCanResend(true)
    }
  }, [magicLinkSent, countdown])

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (emailTimeoutRef.current) {
        clearTimeout(emailTimeoutRef.current)
      }
      if (nicknameTimeoutRef.current) {
        clearTimeout(nicknameTimeoutRef.current)
      }
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (userExists) {
        // Existing user - sign in flow
        if (password.trim()) {
          // Sign in with password
          const { error } = await signIn(email, password)
          if (error) throw error
          onSuccess()
        } else {
          // Sign in with magic link
          const { error } = await signUpWithMagicLink(email, {})
          if (error) throw error
          setSentEmail(email)
          setMagicLinkSent(true)
          setCountdown(30)
          setCanResend(false)
        }
      } else {
        // New user - sign up flow
        if (password.trim()) {
          // Sign up with password
          const { error } = await signUp(email, password, { nickname })
          if (error) throw error
          onSuccess()
        } else {
          // Sign up with magic link
          const { error } = await signUpWithMagicLink(email, { nickname })
          if (error) throw error
          setSentEmail(email)
          setMagicLinkSent(true)
          setCountdown(30)
          setCanResend(false)
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'authentication failed')
    } finally {
      setLoading(false)
    }
  }


  const handleResendMagicLink = async () => {
    if (!canResend) return
    
    setLoading(true)
    try {
      const { error } = await signUpWithMagicLink(sentEmail, { nickname })
      if (error) throw error
      toast.success('magic link sent again!')
      setCountdown(30)
      setCanResend(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'failed to resend')
    } finally {
      setLoading(false)
    }
  }

  const handleGoBackToEmail = () => {
    setMagicLinkSent(false)
    setSentEmail('')
    setCountdown(30)
    setCanResend(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors">
      <Header />
      <div className="max-w-md w-full mx-4">
        {/* Content */}
          {magicLinkSent ? (
            // Magic Link Sent Page
            <div className="text-center space-y-6">
              <div className="space-y-4">
                <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                  <Mail className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl text-gray-900 dark:text-white mb-2">
                    check your email
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    we sent a magic link to
                  </p>
                  <p className="text-gray-900 dark:text-white">
                    {sentEmail}
                  </p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  click the link in your email to sign in
                </div>
                
                {/* Resend section */}
                <div className="space-y-3">
                  {!canResend ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      resend available in {countdown} seconds
                    </p>
                  ) : (
                    <button
                      onClick={handleResendMagicLink}
                      disabled={loading}
                      className="btn-ghost text-sm disabled:opacity-50"
                    >
                      {loading ? 'sending...' : 'resend magic link'}
                    </button>
                  )}
                </div>
                
                {/* Back to change email */}
                <button
                  onClick={handleGoBackToEmail}
                  className="btn-ghost text-sm"
                >
                  wrong email address?
                </button>
              </div>
            </div>
          ) : (
            // Regular Form
            <div>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Email field - always shown first */}
                <div>
                  <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
                    email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={handleEmailChange}
                      className="input-base pl-10 pr-4"
                      placeholder={placeholders.email}
                      autoFocus
                    />
                    {isCheckingEmail && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Nickname field - show for new users only after email is verified */}
                {showNicknameField && (
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
                      what should we call you?
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                      <input
                        type="text"
                        required
                        value={nickname}
                        onChange={handleNicknameChange}
                        className="input-base pl-10 pr-4"
                        placeholder="enter your nickname"
                      />
                    </div>
                    {showCapsMessage && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 transition-opacity duration-300">
                        we don't do caps around here ;)
                      </p>
                    )}
                  </div>
                )}

                {/* Password field - show after email check and conditions are met */}
                {showPasswordField && (
                  <div>
                    <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
                      password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="input-base pl-10 pr-12"
                        placeholder={placeholders.password}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="btn-icon absolute right-3 top-1/2 transform -translate-y-1/2"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      leave blank to receive a magic link
                    </p>
                  </div>
                )}

                {/* Submit button - show when conditions are met */}
                {showSubmitButton && (
                  <button
                    type="submit"
                    disabled={loading || isCheckingEmail}
                    className="btn-primary w-full"
                  >
                    {loading ? 'please wait...' : (
                      userExists ? (
                        password.trim() ? 'sign in' : 'send magic link'
                      ) : (
                        password.trim() ? 'create account' : 'send magic link'
                      )
                    )}
                  </button>
                )}
              </form>
            </div>
          )}
      </div>
    </div>
  )
}