import React from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Eye } from 'lucide-react'
import { signOut } from '../lib/auth'
import { ModeToggle } from './mode-toggle'
import toast from 'react-hot-toast'

interface LayoutProps {
  children: React.ReactNode
  showHeader?: boolean
}

export const Layout: React.FC<LayoutProps> = ({ children, showHeader = true }) => {
  const navigate = useNavigate()

  const handleSignOut = async () => {
    const { error } = await signOut()
    if (error) {
      toast.error('Failed to sign out')
    } else {
      navigate('/')
      toast.success('Signed out successfully')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors">
      {showHeader && (
        <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Eye className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              <span className="text-xl font-semibold text-gray-900 dark:text-white">Blindspot</span>
            </div>
            <div className="flex items-center space-x-2">
              <ModeToggle />
              <button
                onClick={handleSignOut}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>
      )}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}