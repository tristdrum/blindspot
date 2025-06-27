import React from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { signOut } from '../lib/auth'
import { SimpleThemeToggle } from './SimpleThemeToggle'
import { Logo } from './Logo'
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
      toast.error('failed to sign out')
    } else {
      navigate('/')
      toast.success('signed out successfully')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950 transition-colors">
      {showHeader && (
        <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Logo className="h-6 w-6" />
              <span className="text-xl text-gray-900 dark:text-white">blindspot</span>
            </div>
            <div className="flex items-center space-x-4">
              <SimpleThemeToggle />
              <button
                onClick={handleSignOut}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">exit</span>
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