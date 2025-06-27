import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatedEye } from './AnimatedEye'
import { SimpleThemeToggle } from './SimpleThemeToggle'
import { Logo } from './Logo'

export const LandingPage: React.FC = () => {
  const navigate = useNavigate()
  const [isLookingLeft, setIsLookingLeft] = useState(false)
  const [showText, setShowText] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [isTouchDevice, setIsTouchDevice] = useState(false)

  const rafId = useRef<number>()
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current)
    }
    
    rafId.current = requestAnimationFrame(() => {
      const screenWidth = window.innerWidth
      const mouseX = e.clientX
      const mouseY = e.clientY
      const leftThreshold = screenWidth * 0.33
      
      setMousePosition({ x: mouseX, y: mouseY })
      
      const shouldLookLeft = mouseX < leftThreshold
      setIsLookingLeft(shouldLookLeft)
      
      if (shouldLookLeft && !isTouchDevice) {
        setTimeout(() => setShowText(true), 300)
      } else if (!isTouchDevice) {
        setShowText(false)
      }
    })
  }, [isTouchDevice])

  useEffect(() => {
    const checkTouchDevice = () => {
      const screenWidth = window.innerWidth
      const userAgent = navigator.userAgent.toLowerCase()
      
      // Screen width detection for tablets and mobile
      const isMobileOrTabletSize = screenWidth <= 1024
      
      // User agent detection for known touch devices
      const isTabletUA = /ipad|android(?!.*mobile)|tablet|kindle|silk|playbook|bb10/i.test(userAgent)
      const isMobileUA = /android|webos|iphone|ipod|blackberry|iemobile|opera mini/i.test(userAgent)
      
      // Traditional touch capability detection
      const hasTouchCapability = window.matchMedia('(pointer: coarse)').matches ||
                                 'ontouchstart' in window ||
                                 navigator.maxTouchPoints > 0
      
      const isTouchSupported = isMobileOrTabletSize || isTabletUA || isMobileUA || hasTouchCapability
      
      setIsTouchDevice(isTouchSupported)
      if (isTouchSupported) {
        setShowText(true)
        // Set fixed spotlight position for touch devices at absolute top left
        setMousePosition({ x: 0, y: 0 })
      }
    }
    
    checkTouchDevice()
    
    // Only add mousemove listener for non-touch devices
    if (!isTouchDevice) {
      window.addEventListener('mousemove', handleMouseMove)
    }
    
    return () => {
      if (!isTouchDevice) {
        window.removeEventListener('mousemove', handleMouseMove)
      }
      if (rafId.current) {
        cancelAnimationFrame(rafId.current)
      }
    }
  }, [handleMouseMove, isTouchDevice])

  return (
    <div className="min-h-screen bg-gray-900 dark:bg-black relative overflow-x-hidden">
      {/* Spotlight effect */}
      <div 
        className="spotlight-effect"
        style={{
          background: `radial-gradient(circle 200px at ${mousePosition.x}px ${mousePosition.y}px, var(--spotlight-color), var(--spotlight-transparent) 40%)`,
        }}
      />
      
      {/* Logo and name - top left */}
      <div className="absolute top-6 left-6 z-50 flex items-center space-x-2">
        <Logo className="h-6 w-6" />
        <h1 className="text-lg text-gray-200 dark:text-gray-200">blindspot</h1>
      </div>

      {/* Dark mode toggle */}
      <div className="absolute top-6 right-6 z-50">
        <SimpleThemeToggle />
      </div>

      {/* Container */}
      <div className="h-screen flex bg-gradient-to-br from-gray-800 via-gray-900 to-black dark:from-gray-900 dark:via-black dark:to-gray-950">
        {/* Left side - Hidden text area */}
        <div className="w-1/3 relative flex items-start justify-center pt-[40vh]">
          {/* Text content */}
          <div className={`relative z-10 px-8 text-center transition-all duration-700 ${
            showText ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}>
            <h1 className="text-4xl md:text-5xl mb-8 leading-loose pb-2 bg-gradient-to-r from-gold-light via-gold to-gold-dark bg-clip-text text-transparent">
              you cannot fix what you cannot see.
            </h1>
            
            <div className="space-y-4">
              <button
                onClick={() => navigate('/auth')}
                className="block w-full px-8 py-4 bg-gradient-to-r from-gold to-gold-dark text-gray-900 rounded-lg shadow-lg hover:shadow-gold/50 hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                find your blindspots
              </button>
              
              <button
                onClick={() => navigate('/auth')}
                className="text-gold-light hover:text-gold text-sm transition-colors"
              >
                sign in
              </button>
            </div>
          </div>
        </div>

        {/* Right side - Eye */}
        <div className="w-2/3 flex items-center justify-center">
          <div className="w-4/5 max-w-2xl">
            <AnimatedEye isLookingLeft={isLookingLeft} isTouchDevice={isTouchDevice} className="w-full h-auto" />
          </div>
        </div>
      </div>

      {/* Mobile layout */}
      <div className="md:hidden absolute inset-0 flex flex-col items-center justify-center px-6 bg-gradient-to-b from-gray-900 to-black">
        <div className="w-full max-w-sm mb-12">
          <AnimatedEye isLookingLeft={false} isTouchDevice={isTouchDevice} className="w-full h-auto" />
        </div>
        
        <div className="text-center space-y-6">
          <h1 className="text-3xl leading-loose pb-2 bg-gradient-to-r from-gold-light via-gold to-gold-dark bg-clip-text text-transparent">
            you cannot fix what you cannot see.
          </h1>
          
          <div className="space-y-4">
            <button
              onClick={() => navigate('/auth')}
              className="block w-full px-6 py-3 bg-gradient-to-r from-gold to-gold-dark text-gray-900 rounded-lg shadow-lg"
            >
              find your blindspots
            </button>
            
            <button
              onClick={() => navigate('/auth')}
              className="text-gold-light hover:text-gold text-sm underline"
            >
              sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}