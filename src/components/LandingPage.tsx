import React, { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatedEye } from './AnimatedEye'
import { Header } from './Header'
import { addNewPlaceholder } from '../lib/fun-placeholders'
import { useTouchDevice } from '../hooks/useTouchDevice'
import { User } from '@supabase/supabase-js'

interface LandingPageProps {
  user?: User | null
}

export const LandingPage: React.FC<LandingPageProps> = ({ user }) => {
  const isTouchDevice = useTouchDevice()
  const [isLookingLeft, setIsLookingLeft] = useState(false)
  const [showText, setShowText] = useState(false)
  const [mousePosition, setMousePosition] = useState(() => ({ x: 0, y: 0 }))
  const [isCursorOnScreen, setIsCursorOnScreen] = useState(false)
  const [isHoveringButton, setIsHoveringButton] = useState(false)
  const [hasFoundCTA, setHasFoundCTA] = useState(false)
  const [showMobileText, setShowMobileText] = useState(false)
  const [showMobileGlow, setShowMobileGlow] = useState(false)
  const [hasTouchedScreen, setHasTouchedScreen] = useState(false)

  const rafId = useRef<number>()
  const mobileTextTimerRef = useRef<NodeJS.Timeout>()
  const mobileGlowTimerRef = useRef<NodeJS.Timeout>()
  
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
      setIsCursorOnScreen(true)
      
      const shouldLookLeft = mouseX < leftThreshold
      setIsLookingLeft(shouldLookLeft)
      
      if (shouldLookLeft && !isTouchDevice) {
        setTimeout(() => {
          setShowText(true)
          setHasFoundCTA(true)
        }, 300)
      } else if (!isTouchDevice && !hasFoundCTA) {
        setShowText(false)
      }
    })
  }, [isTouchDevice, hasFoundCTA])

  const handleMouseLeave = useCallback(() => {
    setIsCursorOnScreen(false)
  }, [])

  // Generate fun placeholders on every page load
  useEffect(() => {
    const generateNewPlaceholder = async () => {
      // Always generate a new placeholder on page load
      // This runs in the background and doesn't block the UI
      await addNewPlaceholder()
    }
    
    generateNewPlaceholder()
  }, [])

  // Show text with delay for touch devices
  useEffect(() => {
    if (isTouchDevice) {
      // Desktop behavior still uses showText and hasFoundCTA
      setShowText(true)
      setHasFoundCTA(true)
      
      // Mobile-specific delayed animations - 10 seconds unless touched
      if (!hasTouchedScreen) {
        mobileTextTimerRef.current = setTimeout(() => {
          setShowMobileText(true)
        }, 10000) // 10 seconds
        
        mobileGlowTimerRef.current = setTimeout(() => {
          setShowMobileGlow(true)
        }, 13000) // 13 seconds
      }
      
      // Touch handler for immediate reveal
      const handleTouch = () => {
        if (!hasTouchedScreen) {
          setHasTouchedScreen(true)
          
          // Clear existing timers
          if (mobileTextTimerRef.current) clearTimeout(mobileTextTimerRef.current)
          if (mobileGlowTimerRef.current) clearTimeout(mobileGlowTimerRef.current)
          
          // Show text immediately
          setShowMobileText(true)
          
          // Show glow after 3 seconds
          mobileGlowTimerRef.current = setTimeout(() => {
            setShowMobileGlow(true)
          }, 3000)
        }
      }
      
      window.addEventListener('touchstart', handleTouch)
      
      return () => {
        window.removeEventListener('touchstart', handleTouch)
        if (mobileTextTimerRef.current) clearTimeout(mobileTextTimerRef.current)
        if (mobileGlowTimerRef.current) clearTimeout(mobileGlowTimerRef.current)
      }
    }
  }, [isTouchDevice])

  useEffect(() => {
    // Only add mouse listeners for non-touch devices
    if (!isTouchDevice) {
      window.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseleave', handleMouseLeave)
    }
    
    return () => {
      if (!isTouchDevice) {
        window.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseleave', handleMouseLeave)
      }
      if (rafId.current) {
        cancelAnimationFrame(rafId.current)
      }
    }
  }, [handleMouseMove, handleMouseLeave, isTouchDevice])

  return (
    <div className="min-h-screen bg-app-gradient transition-colors relative overflow-x-hidden">
      {/* Spotlight effect */}
      {!isTouchDevice && isCursorOnScreen && !isHoveringButton && (
        <div 
          className="spotlight-effect"
          style={{
            background: `radial-gradient(circle 250px at ${mousePosition.x}px ${mousePosition.y}px, var(--spotlight-color), var(--spotlight-transparent) 50%)`,
          }}
        />
      )}
      
      <Header user={user} showAbout={true} />

      {/* Container */}
      <div className="hidden md:flex h-screen bg-app-gradient">
        {/* Left side - Hidden text area */}
        <div className="w-1/3 relative flex items-center justify-center">
          {/* Content container with max width */}
          <div className="max-w-[750px] mx-auto w-full">
            {/* Text content */}
            <div className={`relative z-10 px-8 text-center transition-all duration-700 ${
              showText || hasFoundCTA ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}>
            <h1 className="text-3xl md:text-4xl lg:text-4xl xl:text-5xl mb-8 leading-loose pb-2 bg-gradient-to-r from-primary-600 via-accent-500 to-accent-600 dark:from-gold-light dark:via-gold dark:to-gold-dark bg-clip-text text-transparent">
              you cannot fix what you cannot see.
            </h1>
            
            <div className="space-y-4">
              <a
                href={user ? '/truth' : '/auth'}
                onMouseEnter={() => setIsHoveringButton(true)}
                onMouseLeave={() => setIsHoveringButton(false)}
                role="button"
                className="block w-full btn-primary dark:bg-gradient-to-r dark:from-gold dark:to-gold-dark dark:text-gray-900 px-8 py-4 relative transform hover:scale-105 transition-all duration-300 hover:[box-shadow:0_0_20px_rgba(37,99,235,0.3),0_0_40px_rgba(147,51,234,0.1)] hover:[filter:drop-shadow(0_0_15px_rgba(99,102,241,0.4))] dark:hover:[box-shadow:0_0_20px_rgba(245,158,11,0.3),0_0_40px_rgba(245,158,11,0.1)] dark:hover:[filter:drop-shadow(0_0_15px_rgba(245,158,11,0.4))]"
              >
                find your blindspots
              </a>
            </div>
          </div>
          </div>
        </div>

        {/* Right side - Eye */}
        <div className="w-2/3 flex items-center justify-center">
          <div className="w-4/5 max-w-2xl">
            <AnimatedEye isLookingLeft={isLookingLeft} isTouchDevice={isTouchDevice || !isCursorOnScreen} className="w-full h-auto" gradientId="irisGradient-desktop" />
          </div>
        </div>
      </div>

      {/* Mobile layout */}
      <div className="md:hidden absolute inset-0 flex flex-col items-center justify-center px-6 bg-app-gradient">
        <div className="w-full max-w-sm mb-12">
          <AnimatedEye isLookingLeft={false} isTouchDevice={isTouchDevice} className="w-full h-auto" gradientId="irisGradient-mobile" />
        </div>
        
        <div className={`text-center space-y-16 transition-all duration-700 ${
          showMobileText ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}>
          <h1 className="text-3xl leading-normal pb-2 bg-gradient-to-r from-primary-600 via-accent-500 to-accent-600 dark:from-gold-light dark:via-gold dark:to-gold-dark bg-clip-text text-transparent">
            you cannot fix what you cannot see.
          </h1>
          
          <div className="space-y-4">
            <a
              href={user ? '/truth' : '/auth'}
              onMouseEnter={() => setIsHoveringButton(true)}
              onMouseLeave={() => setIsHoveringButton(false)}
              role="button"
              className={`block w-full btn-primary dark:bg-gradient-to-r dark:from-gold dark:to-gold-dark dark:text-gray-900 px-6 py-3 relative transform hover:scale-105 transition-all duration-300 hover:[box-shadow:0_0_20px_rgba(37,99,235,0.3),0_0_40px_rgba(147,51,234,0.1)] hover:[filter:drop-shadow(0_0_15px_rgba(99,102,241,0.4))] dark:hover:[box-shadow:0_0_20px_rgba(245,158,11,0.3),0_0_40px_rgba(245,158,11,0.1)] dark:hover:[filter:drop-shadow(0_0_15px_rgba(245,158,11,0.4))] ${
                showMobileGlow ? '[box-shadow:0_0_20px_rgba(37,99,235,0.3),0_0_40px_rgba(147,51,234,0.1)] [filter:drop-shadow(0_0_15px_rgba(99,102,241,0.4))] dark:[box-shadow:0_0_20px_rgba(245,158,11,0.3),0_0_40px_rgba(245,158,11,0.1)] dark:[filter:drop-shadow(0_0_15px_rgba(245,158,11,0.4))]' : ''
              }`}
            >
              find your blindspots
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}