import React, { useState, useEffect } from 'react'
import { Lock, Eye, EyeOff } from 'lucide-react'
import { updatePassword } from '../lib/auth'
import { Header } from './Header'
import { getRandomPlaceholder, DEFAULT_PLACEHOLDERS } from '../lib/fun-placeholders'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export const PasswordResetForm: React.FC = () => {
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [placeholders, setPlaceholders] = useState(DEFAULT_PLACEHOLDERS)
  const navigate = useNavigate()
  const { user } = useAuth()

  // Load random fun placeholder on component mount
  useEffect(() => {
    try {
      const randomPlaceholder = getRandomPlaceholder()
      setPlaceholders(randomPlaceholder)
    } catch (error) {
      console.error('Failed to get random placeholder:', error)
      setPlaceholders(DEFAULT_PLACEHOLDERS)
    }
  }, [])

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (newPassword.length < 6) {
      toast.error('password must be at least 6 characters')
      return
    }
    
    setLoading(true)
    try {
      const { error } = await updatePassword(newPassword)
      if (error) throw error
      
      toast.success('password updated successfully')
      navigate('/truth')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'failed to update password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-app-gradient transition-colors">
      <Header user={user} />
      <div className="w-full max-w-md mx-4">
        <div className="text-center space-y-6">
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
              <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl text-gray-900 dark:text-white mb-2">
                reset password
              </h2>
            </div>
          </div>
          
          <form onSubmit={handlePasswordReset} className="space-y-6 text-left">
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
                password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-5 w-5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-base pl-10 pr-12"
                  placeholder={placeholders.password}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="btn-icon absolute right-3 top-1/2 transform -translate-y-1/2"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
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
      </div>
    </div>
  )
}