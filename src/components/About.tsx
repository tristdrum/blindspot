import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from './Header'
import { useAuth } from '../contexts/AuthContext'

interface AboutProps {
  isFirstTime?: boolean
  onComplete?: () => void
}

export const About: React.FC<AboutProps> = ({ isFirstTime = false, onComplete }) => {
  const navigate = useNavigate()
  const { user } = useAuth()

  const handleContinue = async () => {
    if (onComplete) {
      try {
        await onComplete()
      } catch (error) {
        console.error('Failed to complete about:', error)
        // Still navigate even if completion fails
      }
    }
    navigate('/truth')
  }

  return (
    <div className="min-h-screen bg-app-gradient transition-colors">
      <Header user={user} />
      
      <div className="max-w-4xl mx-auto px-6 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl lg:text-6xl mb-6 leading-tight pb-2 bg-gradient-to-r from-primary-600 via-accent-500 to-accent-600 bg-clip-text text-transparent dark:bg-none dark:text-primary-400">
            about blindspot
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed">
            understanding the heart behind anonymous feedback
          </p>
        </div>

        {/* Philosophy Section */}
        <div className="mb-16">
          <div className="card-base p-8 md:p-12">
            <h2 className="text-3xl md:text-4xl mb-8 text-center bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent dark:bg-none dark:text-primary-400">
              the philosophy
            </h2>
            
            <div className="space-y-6 text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
              <p>
                i've experienced firsthand the transformative power of receiving hard truths. 
                when people care enough to share difficult feedback with me, it has consistently 
                led to breakthrough moments of growth and self-awareness.
              </p>
              
              <p>
                these conversations are actually a form of love. it takes courage to tell someone 
                something they might not want to hear, especially when it could make things awkward 
                or uncomfortable. but this kind of honest feedback is often exactly what we need 
                to see our blindspots.
              </p>
              
              <p>
                blindspot exists because i believe this gift of honest feedback can help make 
                the world a better place. when we can see ourselves more clearly, we can grow, 
                improve, and contribute more meaningfully to the lives of others.
              </p>
              
              <p>
                this is my gift to the world—creating a safe space where people can share and 
                receive the kind of honest thoughts that catalyze real growth.
              </p>
              
              <div className="text-center mt-8">
                <p className="text-gray-500 dark:text-gray-400">
                  find me at{' '}
                  <a 
                    href="https://x.com/tristdrum" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    x.com/tristdrum
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* How It Works Section */}
        <div className="mb-16">
          <div className="card-base p-8 md:p-12">
            <h2 className="text-3xl md:text-4xl mb-8 text-center bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent dark:bg-none dark:text-primary-400">
              how it works
            </h2>
            
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl mb-3 text-gray-900 dark:text-gray-100">your dashboard</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    manage your unique feedback link, view submitted thoughts, and 
                    share your link with others. everything is organized in one simple interface.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-xl mb-3 text-gray-900 dark:text-gray-100">sharing your link</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    share your personal link wherever you want feedback—social media, 
                    email, or direct messages. make it easy for people to share their thoughts.
                  </p>
                </div>
              </div>
              
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl mb-3 text-gray-900 dark:text-gray-100">anonymous feedback</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    people can submit thoughts completely anonymously. no accounts needed, 
                    no tracking—just honest feedback delivered safely.
                  </p>
                </div>
                
                <div>
                  <h3 className="text-xl mb-3 text-gray-900 dark:text-gray-100">ai moderation</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    all feedback is reviewed by ai to filter out spam and harmful content, 
                    ensuring you receive thoughtful, constructive input.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Call to Action for First-Time Users */}
        {isFirstTime && user && (
          <div className="text-center">
            <button
              onClick={handleContinue}
              className="btn-primary px-8 py-4 text-lg"
            >
              continue to dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  )
}