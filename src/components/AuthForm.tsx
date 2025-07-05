import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Eye, Mail, Lock, EyeOff, User } from 'lucide-react'
import { signIn, signUp, signUpWithMagicLink, checkEmailExists, sendPasswordResetEmail, updatePassword } from '../lib/auth'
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
  
  // Password reset state
  const [passwordResetSent, setPasswordResetSent] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [isPasswordReset, setIsPasswordReset] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  
  // Nickname caps message state
  const [showCapsMessage, setShowCapsMessage] = useState(false)
  
  // Dynamic form width state
  const [dynamicWidth, setDynamicWidth] = useState(448) // Default to max-w-md (448px)

  // Email validation function
  const isEmailValid = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  // Text width measurement utility
  const measureTextWidth = useCallback((text: string): number => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return 0
    
    // Match the font from input-base class (default system font, font-weight: 100 from html)
    context.font = '100 16px system-ui, -apple-system, sans-serif'
    return Math.ceil(context.measureText(text).width)
  }, [])

  // Calculate required form width
  const calculateRequiredWidth = useCallback((): number => {
    const minWidth = 448 // max-w-md baseline
    const maxWidth = typeof window !== 'undefined' ? window.innerWidth - 32 : 1200 // Account for mx-4 (32px total)
    
    // Email field width
    const emailTextWidth = Math.max(
      measureTextWidth(email || ''),
      measureTextWidth(placeholders.email || '')
    )
    
    // Nickname field width (when visible)
    const nicknameTextWidth = showNicknameField ? Math.max(
      measureTextWidth(nickname || ''),
      measureTextWidth('enter your nickname')
    ) : 0
    
    // Password field width (when visible, respecting hidden/visible state)
    const passwordTextWidth = showPasswordField ? (() => {
      const passwordValue = password || ''
      const placeholderText = placeholders.password || ''
      
      if (showPassword) {
        // Visible password - use actual text width and placeholder
        return Math.max(
          measureTextWidth(passwordValue),
          measureTextWidth(placeholderText)
        )
      } else if (passwordValue.length > 0) {
        // Hidden password with content - only use dots width (no placeholder consideration)
        const dotsForValue = '.'.repeat(passwordValue.length)
        return measureTextWidth(dotsForValue)
      } else {
        // Empty hidden password - use placeholder width
        return measureTextWidth(placeholderText)
      }
    })() : 0
    
    const maxTextWidth = Math.max(emailTextWidth, nicknameTextWidth, passwordTextWidth)
    
    // Account for padding and icons:
    // Email/Nickname: pl-10 (40px) + pr-4 (16px) = 56px
    // Password: pl-10 (40px) + pr-12 (48px) = 88px (includes eye icon space)
    // Add buffer for safety
    const totalPadding = 88 + 32 // Use password padding (largest) + buffer
    const requiredWidth = maxTextWidth + totalPadding
    
    return Math.min(Math.max(requiredWidth, minWidth), maxWidth)
  }, [email, nickname, password, placeholders.email, placeholders.password, showPasswordField, showNicknameField, showPassword, measureTextWidth])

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

  // Check for password reset URL on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const accessToken = urlParams.get('access_token')
    const refreshToken = urlParams.get('refresh_token')
    const type = urlParams.get('type')
    
    if (type === 'recovery' && accessToken && refreshToken) {
      setIsPasswordReset(true)
      // Clean up URL parameters
      window.history.replaceState({}, document.title, window.location.pathname)
    }
  }, [])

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

  // Update dynamic width when content changes
  useEffect(() => {
    const newWidth = calculateRequiredWidth()
    setDynamicWidth(newWidth)
  }, [calculateRequiredWidth])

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

  const handleForgotPassword = async () => {
    if (!email || !isEmailValid(email)) {
      toast.error('please enter a valid email address')
      return
    }
    
    setLoading(true)
    try {
      const { error } = await sendPasswordResetEmail(email)
      if (error) throw error
      
      setResetEmail(email)
      setPasswordResetSent(true)
      toast.success('password reset email sent')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'failed to send reset email')
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (newPassword !== confirmPassword) {
      toast.error('passwords do not match')
      return
    }
    
    if (newPassword.length < 6) {
      toast.error('password must be at least 6 characters')
      return
    }
    
    setLoading(true)
    try {
      const { error } = await updatePassword(newPassword)
      if (error) throw error
      
      toast.success('password updated successfully')
      onSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'failed to update password')
    } finally {
      setLoading(false)
    }
  }

  const handleGoBackFromReset = () => {
    setPasswordResetSent(false)
    setResetEmail('')
  }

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
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'authentication failed')
    } finally {
      setLoading(false)
    }
  }



  const handleGoBackToEmail = () => {
    setMagicLinkSent(false)
    setSentEmail('')
  }

  // Check if email is Gmail (including googlemail.com)
  const isGmail = (email: string): boolean => {
    const lowerEmail = email.toLowerCase()
    return lowerEmail.includes('@gmail.com') || lowerEmail.includes('@googlemail.com')
  }

  // open gmail web app
  const handleOpenGmail = () => {
    window.open('https://mail.google.com/', '_blank')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-app-gradient transition-colors">
      <Header />
      <div 
        className="w-full mx-4"
        style={{ maxWidth: `${dynamicWidth}px` }}
      >
        {/* Content */}
          {isPasswordReset ? (
            // Password Reset Form
            <div className="text-center space-y-6">
              <div className="space-y-4">
                <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                  <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl text-gray-900 dark:text-white mb-2">
                    reset your password
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    enter your new password below
                  </p>
                </div>
              </div>
              
              <form onSubmit={handlePasswordReset} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
                    new password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-base pl-10 pr-4"
                      placeholder="enter new password"
                      autoFocus
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
                    confirm password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input-base pl-10 pr-4"
                      placeholder="confirm new password"
                    />
                  </div>
                </div>
                
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full"
                >
                  {loading ? 'updating...' : 'update password'}
                </button>
              </form>
            </div>
          ) : passwordResetSent ? (
            // Password Reset Email Sent
            <div className="text-center space-y-6">
              <div className="space-y-4">
                <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                  <Mail className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl text-gray-900 dark:text-white mb-2">
                    check your email
                  </h2>
                </div>
              </div>
              
              <div className="space-y-4">
                <button
                  onClick={handleGoBackFromReset}
                  className="btn-ghost text-sm"
                >
                  back
                </button>
                
                {isGmail(resetEmail) ? (
                  <button
                    onClick={handleOpenGmail}
                    className="btn-primary"
                  >
                    open gmail
                  </button>
                ) : (
                  <button
                    onClick={handleOpenGmail}
                    className="btn-ghost text-sm"
                  >
                    open google workspace
                  </button>
                )}
              </div>
              
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-6">
                {resetEmail}
              </p>
            </div>
          ) : magicLinkSent ? (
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
                </div>
              </div>
              
              <div className="space-y-4">
                {/* Back to change email */}
                <button
                  onClick={handleGoBackToEmail}
                  className="btn-ghost text-sm"
                >
                  back
                </button>
                
                {isGmail(sentEmail) ? (
                  /* Gmail detected - show major button */
                  <button
                    onClick={handleOpenGmail}
                    className="btn-primary"
                  >
                    open gmail
                  </button>
                ) : (
                  /* Non-Gmail - show Google Workspace option */
                  <button
                    onClick={handleOpenGmail}
                    className="btn-ghost text-sm"
                  >
                    open google workspace
                  </button>
                )}
              </div>
              
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-6">
                {sentEmail}
              </p>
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
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && showSubmitButton) {
                          e.preventDefault()
                          handleSubmit(e as unknown as React.FormEvent)
                        }
                      }}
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
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && showSubmitButton) {
                            e.preventDefault()
                            handleSubmit(e as unknown as React.FormEvent)
                          }
                        }}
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
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && showSubmitButton) {
                            e.preventDefault()
                            handleSubmit(e as unknown as React.FormEvent)
                          }
                        }}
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
                    <div className="flex justify-between items-center mt-2">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        leave blank to receive a magic link instead
                      </p>
                      {userExists && (
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          disabled={loading}
                          className="btn-ghost text-xs"
                        >
                          forgot password?
                        </button>
                      )}
                    </div>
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