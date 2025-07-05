import React from 'react'
import { Mail } from 'lucide-react'

interface EmailWaitingPageProps {
  email: string
  onBack: () => void
  title?: string
  subtitle?: string
  icon?: React.ComponentType<{ className?: string }>
}

export function EmailWaitingPage({ 
  email, 
  onBack, 
  title = 'magic link sent',
  subtitle,
  icon: Icon = Mail
}: EmailWaitingPageProps) {
  const isGmail = (email: string) => {
    return email.toLowerCase().includes('@gmail.com')
  }

  const handleOpenGmail = () => {
    window.open('https://mail.google.com/', '_blank')
  }

  return (
    <div className="text-center space-y-6">
      <div className="space-y-4">
        <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
          <Icon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h2 className="text-xl text-gray-900 dark:text-white mb-2">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      
      <div className="space-y-4">
        <button
          onClick={onBack}
          className="btn-ghost text-sm"
        >
          back
        </button>
        
        {isGmail(email) ? (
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
        {email}
      </p>
    </div>
  )
}