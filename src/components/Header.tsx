import React from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, Info } from 'lucide-react'
import { SimpleThemeToggle } from './SimpleThemeToggle'
import { Logo } from './Logo'
import SettingsDropdown from './SettingsDropdown'
import { User } from '@supabase/supabase-js'

interface HeaderProps {
  showSignOut?: boolean
  user?: User | null
  showAbout?: boolean
}

export const Header: React.FC<HeaderProps> = ({ showSignOut = false, user = null, showAbout = false }) => {

  return (
    <>
      {/* Logo and name - top left */}
      <Link 
        to="/"
        className="absolute top-6 left-6 z-50 flex items-center space-x-2 text-gray-900 dark:text-gray-200 link-interactive link-interactive-opacity"
      >
        <Logo className="h-6 w-6" />
        <h1 className="text-lg">blindspot</h1>
      </Link>

      {/* Controls - top right */}
      <div className="absolute top-6 right-6 z-50 flex items-center space-x-4">
        <SimpleThemeToggle />
        {showAbout && (
          <Link
            to="/about"
            className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 link-interactive link-interactive-primary"
          >
            <Info className="h-4 w-4" />
            <span className="hidden sm:inline">about</span>
          </Link>
        )}
        {user && !showSignOut && (
          <Link
            to="/truth"
            className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 link-interactive link-interactive-primary"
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