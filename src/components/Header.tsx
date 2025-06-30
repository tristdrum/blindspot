import React from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard } from 'lucide-react'
import { SimpleThemeToggle } from './SimpleThemeToggle'
import { Logo } from './Logo'
import SettingsDropdown from './SettingsDropdown'
import { User } from '@supabase/supabase-js'

interface HeaderProps {
  showSignOut?: boolean
  user?: User | null
}

export const Header: React.FC<HeaderProps> = ({ showSignOut = false, user = null }) => {

  return (
    <>
      {/* Logo and name - top left */}
      <Link 
        to="/"
        className="absolute top-6 left-6 z-50 flex items-center space-x-2 hover:opacity-80 transition-opacity text-gray-900 dark:text-gray-200"
      >
        <Logo className="h-6 w-6" />
        <h1 className="text-lg">blindspot</h1>
      </Link>

      {/* Controls - top right */}
      <div className="absolute top-6 right-6 z-50 flex items-center space-x-4">
        <SimpleThemeToggle />
        {user && !showSignOut && (
          <Link
            to="/truth"
            className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">dashboard</span>
          </Link>
        )}
        {showSignOut && <SettingsDropdown user={user} />}
      </div>
    </>
  )
}