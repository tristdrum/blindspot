import { useEffect } from 'react'
import { recordAction } from '../lib/activity'
import { NotificationPreferencesProvider } from '../contexts/NotificationPreferencesProvider'
import { Dashboard } from './Dashboard'

export default function DashboardRoute({ userId }: { userId: string }) {
  useEffect(() => recordAction('dashboard'), [])
  return (
    <NotificationPreferencesProvider key={userId} userId={userId}>
      <Dashboard userId={userId} />
    </NotificationPreferencesProvider>
  )
}
