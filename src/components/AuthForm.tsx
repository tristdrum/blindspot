import React, { useState } from 'react'
import { Eye, Mail, Lock, EyeOff, User, ArrowLeft, ArrowRight } from 'lucide-react'
import { signIn, signUp, signUpWithMagicLink } from '../lib/auth'
import { SimpleThemeToggle } from './SimpleThemeToggle'
import { Logo } from './Logo'
import toast from 'react-hot-toast'

interface AuthFormProps {
  onSuccess: () => void
}

type SignUpStep = 'nickname' | 'email' | 'password'

export const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false)
  const [signUpStep, setSignUpStep] = useState<SignUpStep>('nickname')
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (isSignUp) {
        if (signUpStep === 'nickname') {
          if (!nickname.trim()) {
            toast.error('please enter a nickname')
            return
          }
          setSignUpStep('email')
        } else if (signUpStep === 'email') {
          if (!email.trim()) {
            toast.error('please enter an email')
            return
          }
          setSignUpStep('password')
        } else if (signUpStep === 'password') {
          if (password.trim()) {
            const { error } = await signUp(email, password, { nickname })
            if (error) throw error
            toast.success('account created successfully!')
          } else {
            const { error } = await signUpWithMagicLink(email, { nickname })
            if (error) throw error
            toast.success('check your email for a magic link!')
          }
          onSuccess()
        }
      } else {
        const { error } = await signIn(email, password)
        if (error) throw error
        toast.success('signed in successfully!')
        onSuccess()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const handleBack = () => {
    if (signUpStep === 'email') {
      setSignUpStep('nickname')
    } else if (signUpStep === 'password') {
      setSignUpStep('email')
    }
  }

  const handleSkipPassword = async () => {
    setLoading(true)
    try {
      const { error } = await signUpWithMagicLink(email, { nickname })
      if (error) throw error
      toast.success('check your email for a magic link!')
      onSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors">
      <div className="absolute top-4 right-4">
        <SimpleThemeToggle />
      </div>
      <div className="max-w-md w-full mx-4">
        <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Logo className="h-8 w-8" />
            </div>
            <h1 className="text-3xl text-gray-900 dark:text-white mb-2">
              blindspot
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {isSignUp ? 'create your account' : 'welcome back'}
            </p>
            {isSignUp && (
              <div className="flex justify-center mt-4">
                <div className="flex space-x-2">
                  <div className={`w-2 h-2 rounded-full ${signUpStep === 'nickname' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                  <div className={`w-2 h-2 rounded-full ${signUpStep === 'email' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                  <div className={`w-2 h-2 rounded-full ${signUpStep === 'password' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                </div>
              </div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {isSignUp ? (
              <>
                {signUpStep === 'nickname' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      what should we call you?
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                      <input
                        type="text"
                        required
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="enter your nickname"
                        autoFocus
                      />
                    </div>
                  </div>
                )}

                {signUpStep === 'email' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="enter your email"
                        autoFocus
                      />
                    </div>
                  </div>
                )}

                {signUpStep === 'password' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      password (optional)
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-12 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="create a password (or leave blank for magic link)"
                        autoFocus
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
                      leave blank to receive a magic link instead
                    </p>
                  </div>
                )}

                <div className="flex space-x-3">
                  {signUpStep !== 'nickname' && (
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={loading}
                      className="flex-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 py-3 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-500 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      back
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className={`${signUpStep === 'nickname' ? 'w-full' : 'flex-1'} bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center`}
                  >
                    {loading ? 'please wait...' : (
                      signUpStep === 'password' ? (
                        password.trim() ? 'create account' : 'send magic link'
                      ) : (
                        <>
                          next
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )
                    )}
                  </button>
                </div>

                {signUpStep === 'password' && !password.trim() && (
                  <button
                    type="button"
                    onClick={handleSkipPassword}
                    disabled={loading}
                    className="w-full text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium py-2"
                  >
                    skip password - send magic link instead
                  </button>
                )}
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="enter your email"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-400"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {loading ? 'please wait...' : 'sign in'}
                </button>
              </>
            )}
          </form>

          {/* Toggle */}
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsSignUp(!isSignUp)
                setSignUpStep('nickname')
                setNickname('')
                // Keep email and password fields preserved for later steps
              }}
              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
            >
              {isSignUp ? 'already have an account? sign in' : "don't have an account? sign up"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}