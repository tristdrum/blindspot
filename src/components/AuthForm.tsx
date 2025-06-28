import React, { useState, useEffect } from 'react'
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
  const [isValidEmail, setIsValidEmail] = useState(false)
  const [userExists, setUserExists] = useState<boolean | null>(null)
  const [isCheckingEmail, setIsCheckingEmail] = useState(false)
  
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

  // Check if user exists using the database function
  const checkUserExists = async (email: string) => {
    setIsCheckingEmail(true)
    try {
      const exists = await checkEmailExists(email)
      setUserExists(exists)
    } catch (error) {
      console.error('Error checking user existence:', error)
      setUserExists(false) // Default to new user on error
    } finally {
      setIsCheckingEmail(false)
    }
  }

  // Handle email changes
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEmail = e.target.value
    setEmail(newEmail)
    
    const valid = isEmailValid(newEmail)
    setIsValidEmail(valid)
    
    if (valid && newEmail !== email) {
      // Reset states when email changes
      setUserExists(null)
      setNickname('')
      // Don't reset password - let user keep it across email changes
      // Check if user exists
      checkUserExists(newEmail)
    } else if (!valid) {
      setUserExists(null)
    }
  }

  // Handle nickname changes with lowercase enforcement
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors">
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
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 text-sm hover:underline disabled:opacity-50"
                    >
                      {loading ? 'sending...' : 'resend magic link'}
                    </button>
                  )}
                </div>
                
                {/* Back to change email */}
                <button
                  onClick={handleGoBackToEmail}
                  className="text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 text-sm hover:underline"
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
                    email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={handleEmailChange}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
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

                {/* Nickname field - show for new users only */}
                {userExists === false && (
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
                        className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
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

                {/* Password field - show after valid email */}
                {isValidEmail && (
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
                        className="w-full pl-10 pr-12 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder={placeholders.password}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-400"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      leave blank to receive a magic link
                    </p>
                  </div>
                )}

                {/* Submit button - show when requirements are met */}
                {isValidEmail && userExists !== null && (userExists || nickname.trim().length > 0) && (
                  <button
                    type="submit"
                    disabled={loading || isCheckingEmail}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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