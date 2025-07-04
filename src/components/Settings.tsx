import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Header } from './Header'
import { UserTimezoneSettings } from './UserTimezoneSettings'
import { EmailNotificationSettings } from './EmailNotificationSettings'
import { useAuth } from '../contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export function Settings() {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/auth" replace />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:via-black dark:to-gray-950">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <Link 
            to="/truth" 
            className="btn-ghost inline-flex items-center gap-2 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to dashboard
          </Link>
          
          <h1 className="text-heading-1 mb-2">Settings</h1>
          <p className="text-body-secondary">
            Manage your account preferences and notifications
          </p>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="text-heading-3 mb-4">Timezone</h2>
            <div className="card-base p-6">
              <UserTimezoneSettings />
            </div>
          </section>

          <section>
            <h2 className="text-heading-3 mb-4">Notifications</h2>
            <EmailNotificationSettings />
          </section>
        </div>
      </main>
    </div>
  )
}