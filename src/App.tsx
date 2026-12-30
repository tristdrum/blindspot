import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { recordPage, startInsights } from './lib/activity'
import { LandingPage } from './components/LandingPage'
import { ThemeProvider } from './components/theme-provider'
import { AuthProvider } from './contexts/AuthProvider'
import { useAuth } from './contexts/AuthContext'
import { SoliDeoGloria } from './components/SoliDeoGloria'

const DashboardRoute = lazy(() => import('./components/DashboardRoute'))
const AuthForm = lazy(() => import('./components/AuthForm').then(({ AuthForm }) => ({ default: AuthForm })))
const FeedbackForm = lazy(() => import('./components/FeedbackForm').then(({ FeedbackForm }) => ({ default: FeedbackForm })))
const PasswordResetForm = lazy(() => import('./components/PasswordResetForm').then(({ PasswordResetForm }) => ({ default: PasswordResetForm })))
const About = lazy(() => import('./components/About').then(({ About }) => ({ default: About })))

function Loading() {
  return (
    <div className="min-h-screen bg-app-gradient transition-colors flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">loading...</p>
      </div>
    </div>
  )
}

function AppContent() {
  const { user, loading, isFirstTime, completeAbout } = useAuth()
  const location = useLocation()

  useEffect(startInsights, [])
  useEffect(() => {
    recordPage(location.pathname, location.search)
  }, [location])

  if (loading) return <Loading />

  return (
    <div className="App">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
            borderRadius: '10px',
          },
        }}
      />
      <SoliDeoGloria />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<LandingPage user={user} />} />
          <Route
            path="/truth"
            element={
              !user ? (
                <Navigate to="/auth" replace />
              ) : isFirstTime ? (
                <Navigate to="/about" replace />
              ) : (
                <DashboardRoute userId={user.id} />
              )
            }
          />
          <Route
            path="/auth"
            element={user ? <Navigate to="/truth" replace /> : <AuthForm />}
          />
          <Route path="/reset-password" element={<PasswordResetForm />} />
          <Route
            path="/about"
            element={<About isFirstTime={user ? isFirstTime : false} onComplete={completeAbout} />}
          />
          <Route path="/love/:userId" element={<FeedbackForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  )
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="blindspot-ui-theme">
      <Router>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </Router>
    </ThemeProvider>
  )
}

export default App
