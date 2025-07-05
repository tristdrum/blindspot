import React, { useState } from 'react'
import { Lock } from 'lucide-react'
import { updatePassword } from '../lib/auth'
import { Header } from './Header'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

export const PasswordResetForm: React.FC = () => {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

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
      navigate('/truth')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'failed to update password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-app-gradient transition-colors">
      <Header />
      <div className="w-full max-w-md mx-4">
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
      </div>
    </div>
  )
}