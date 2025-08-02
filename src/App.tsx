import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { inject } from '@vercel/analytics'
import { injectSpeedInsights } from '@vercel/speed-insights'
import { AuthForm } from './components/AuthForm'
import { Dashboard } from './components/Dashboard'
import { FeedbackForm } from './components/FeedbackForm'
import { LandingPage } from './components/LandingPage'
import { PasswordResetForm } from './components/PasswordResetForm'
import { About } from './components/About'
import { ThemeProvider } from './components/theme-provider'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { NotificationPreferencesProvider } from './contexts/NotificationPreferencesContext'
import { SoliDeoGloria } from './components/SoliDeoGloria'

function AppContent() {
  const { user, loading, isFirstTime, completeAbout } = useAuth()

  useEffect(() => {
    // Initialize Vercel Analytics
    inject()
    // Initialize Vercel Speed Insights
    injectSpeedInsights()
  }, [])

  if (loading) {
    return (
      <ThemeProvider defaultTheme="system" storageKey="blindspot-ui-theme">
        <div className="min-h-screen bg-app-gradient transition-colors flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">loading...</p>
          </div>
        </div>
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider defaultTheme="system" storageKey="blindspot-ui-theme">
      <Router>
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
          <Routes>
            <Route 
              path="/" 
              element={<LandingPage user={user} />} 
            />
            <Route 
              path="/truth" 
              element={
                user ? (
                  isFirstTime ? (
                    <Navigate to="/about" replace />
                  ) : (
                    <NotificationPreferencesProvider userId={user.id}>
                      <Dashboard userId={user.id} />
                    </NotificationPreferencesProvider>
                  )
                ) : (
                  <Navigate to="/auth" replace />
                )
              } 
            />
            <Route 
              path="/auth" 
              element={
                user ? (
                  <Navigate to="/truth" replace />
                ) : (
                  <AuthForm onSuccess={() => {}} />
                )
              }
            />
            <Route 
              path="/reset-password" 
              element={<PasswordResetForm />}
            />
            <Route 
              path="/about" 
              element={
                <About 
                  isFirstTime={user ? isFirstTime : false}
                  onComplete={completeAbout}
                />
              } 
            />
            <Route 
              path="/love/:userId" 
              element={<FeedbackForm />} 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App