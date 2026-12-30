import { NotificationPreferencesProvider } from '../contexts/NotificationPreferencesProvider'
import { Dashboard } from './Dashboard'

export default function DashboardRoute({ userId }: { userId: string }) {
  return (
    <NotificationPreferencesProvider key={userId} userId={userId}>
      <Dashboard userId={userId} />
    </NotificationPreferencesProvider>
  )
}
