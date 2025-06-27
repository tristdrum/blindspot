import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatedEye } from './AnimatedEye'
import { ModeToggle } from './mode-toggle'

export const LandingPage: React.FC = () => {
  const navigate = useNavigate()
  const [isLookingLeft, setIsLookingLeft] = useState(false)
  const [showText, setShowText] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const screenWidth = window.innerWidth
      const mouseX = e.clientX
      const mouseY = e.clientY
      const leftThreshold = screenWidth * 0.33
      
      setMousePosition({ x: mouseX, y: mouseY })
      
      const shouldLookLeft = mouseX < leftThreshold
      setIsLookingLeft(shouldLookLeft)
      
      if (shouldLookLeft) {
        setTimeout(() => setShowText(true), 300)
      } else {
        setShowText(false)
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  return (
    <div className="min-h-screen bg-gray-900 dark:bg-black relative overflow-hidden">
      {/* Spotlight effect */}
      <div 
        className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300 hidden md:block"
        style={{
          background: `radial-gradient(circle 200px at ${mousePosition.x}px ${mousePosition.y}px, rgba(255, 215, 0, 0.15), transparent 40%)`,
        }}
      />
      
      {/* Dark mode toggle */}
      <div className="absolute top-4 right-4 z-50">
        <ModeToggle />
      </div>

      {/* Container */}
      <div className="h-screen flex">
        {/* Left side - Hidden text area */}
        <div className="w-1/3 relative flex items-center justify-center bg-black dark:bg-gray-950">
          {/* Glittering background effect */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute inset-0 bg-gradient-to-r from-gold-sparkle via-gold to-gold-sparkle animate-shimmer bg-[length:200%_100%]" />
          </div>
          
          {/* Text content */}
          <div className={`relative z-10 px-8 text-center transition-all duration-700 ${
            showText ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}>
            <h1 className="text-4xl md:text-5xl font-bold mb-8 bg-gradient-to-r from-gold-light via-gold to-gold-dark bg-clip-text text-transparent">
              You cannot fix what you cannot see.
            </h1>
            
            <div className="space-y-4">
              <button
                onClick={() => navigate('/auth')}
                className="block w-full px-8 py-4 bg-gradient-to-r from-gold to-gold-dark text-gray-900 font-semibold rounded-lg shadow-lg hover:shadow-gold/50 hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                Claim your link
              </button>
              
              <button
                onClick={() => navigate('/auth')}
                className="text-gold-light hover:text-gold text-sm underline transition-colors"
              >
                Sign in
              </button>
            </div>
          </div>
        </div>

        {/* Right side - Eye */}
        <div className="w-2/3 flex items-center justify-center bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950">
          <div className="w-4/5 max-w-2xl">
            <AnimatedEye isLookingLeft={isLookingLeft} className="w-full h-auto" />
          </div>
        </div>
      </div>

      {/* Mobile layout */}
      <div className="md:hidden absolute inset-0 flex flex-col items-center justify-center px-6 bg-gradient-to-b from-gray-900 to-black">
        <div className="w-full max-w-sm mb-12">
          <AnimatedEye isLookingLeft={false} className="w-full h-auto" />
        </div>
        
        <div className="text-center space-y-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gold-light via-gold to-gold-dark bg-clip-text text-transparent">
            You cannot fix what you cannot see.
          </h1>
          
          <div className="space-y-4">
            <button
              onClick={() => navigate('/auth')}
              className="block w-full px-6 py-3 bg-gradient-to-r from-gold to-gold-dark text-gray-900 font-semibold rounded-lg shadow-lg"
            >
              Claim your link
            </button>
            
            <button
              onClick={() => navigate('/auth')}
              className="text-gold-light hover:text-gold text-sm underline"
            >
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}