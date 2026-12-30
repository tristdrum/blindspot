import React, { useState, useEffect, useRef } from 'react'
import { AnimatedEye } from './AnimatedEye'
import { Header } from './Header'
import { useTouchDevice } from '../hooks/useTouchDevice'
import type { User } from '@supabase/supabase-js'

interface LandingPageProps {
  user?: User | null
}

export const LandingPage: React.FC<LandingPageProps> = ({ user }) => {
  const isTouchDevice = useTouchDevice()
  const [isLookingLeft, setIsLookingLeft] = useState(false)
  const [mousePosition, setMousePosition] = useState(() => ({ x: 0, y: 0 }))
  const [isCursorOnScreen, setIsCursorOnScreen] = useState(false)
  const [isHoveringButton, setIsHoveringButton] = useState(false)
  const [hasFoundCTA, setHasFoundCTA] = useState(false)
  const [showMobileText, setShowMobileText] = useState(false)
  const [showMobileGlow, setShowMobileGlow] = useState(false)
  const hasTouchedScreen = useRef(false)

  useEffect(() => {
    if (!isTouchDevice) return

    if (hasTouchedScreen.current) return

    const revealFrame = requestAnimationFrame(() => setHasFoundCTA(true))
    const textTimer = window.setTimeout(() => setShowMobileText(true), 10000)
    let glowTimer = window.setTimeout(() => setShowMobileGlow(true), 13000)

    const handleTouch = () => {
      hasTouchedScreen.current = true
      window.clearTimeout(textTimer)
      window.clearTimeout(glowTimer)
      setShowMobileText(true)
      glowTimer = window.setTimeout(() => setShowMobileGlow(true), 3000)
    }

    window.addEventListener('touchstart', handleTouch, { passive: true })
    return () => {
      window.removeEventListener('touchstart', handleTouch)
      cancelAnimationFrame(revealFrame)
      window.clearTimeout(textTimer)
      window.clearTimeout(glowTimer)
    }
  }, [isTouchDevice])

  useEffect(() => {
    if (isTouchDevice) return

    let frame: number
    let revealTimer: number | undefined
    const handleMouseMove = (event: MouseEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const lookingLeft = event.clientX < window.innerWidth * 0.33
        setMousePosition({ x: event.clientX, y: event.clientY })
        setIsCursorOnScreen(true)
        setIsLookingLeft(lookingLeft)

        // The first move into the left third starts one reveal, even if the cursor moves away.
        if (lookingLeft && !hasFoundCTA && revealTimer === undefined) {
          revealTimer = window.setTimeout(() => setHasFoundCTA(true), 300)
        }
      })
    }
    const handleMouseLeave = () => setIsCursorOnScreen(false)

    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
      cancelAnimationFrame(frame)
      window.clearTimeout(revealTimer)
    }
  }, [isTouchDevice, hasFoundCTA])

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
              hasFoundCTA ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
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
