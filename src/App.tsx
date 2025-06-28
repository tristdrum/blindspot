import React, { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { inject } from '@vercel/analytics'
import { injectSpeedInsights } from '@vercel/speed-insights'
import { supabase } from './lib/supabase'
import { AuthForm } from './components/AuthForm'
import { Dashboard } from './components/Dashboard'
import { FeedbackForm } from './components/FeedbackForm'
import { LandingPage } from './components/LandingPage'
import { ThemeProvider } from './components/theme-provider'
import { User } from '@supabase/supabase-js'
import { SoliDeoGloria } from './components/SoliDeoGloria'

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Initialize Vercel Analytics
    inject()
    // Initialize Vercel Speed Insights
    injectSpeedInsights()
    
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <ThemeProvider defaultTheme="system" storageKey="blindspot-ui-theme">
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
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
                  <Dashboard userId={user.id} />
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

export default App