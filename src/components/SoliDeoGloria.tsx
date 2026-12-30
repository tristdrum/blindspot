import React, { useState, useEffect, useRef, useCallback } from 'react'

export const SoliDeoGloria: React.FC = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [isShimmering, setIsShimmering] = useState(false)
  const isTouchDevice = (() => {
    if (typeof window === 'undefined') return false
    
    const screenWidth = window.innerWidth
    const userAgent = navigator.userAgent.toLowerCase()
    const isMobileOrTabletSize = screenWidth <= 1024
    const isTabletUA = /ipad|android(?!.*mobile)|tablet|kindle|silk|playbook|bb10/i.test(userAgent)
    const isMobileUA = /android|webos|iphone|ipod|blackberry|iemobile|opera mini/i.test(userAgent)
    const hasTouchCapability = window.matchMedia('(pointer: coarse)').matches ||
                               'ontouchstart' in window ||
                               navigator.maxTouchPoints > 0
    
    return isMobileOrTabletSize || isTabletUA || isMobileUA || hasTouchCapability
  })()
  
  const rafId = useRef<number | undefined>(undefined)
  const textRef = useRef<HTMLDivElement>(null)
  const shimmerIntervalRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const shimmerTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current)
    }
    
    rafId.current = requestAnimationFrame(() => {
      if (!textRef.current) return
      
      const rect = textRef.current.getBoundingClientRect()
      const mouseX = e.clientX
      const mouseY = e.clientY
      
      // Always set relative position for the gradient effect
      const relativeX = mouseX - rect.left
      const relativeY = mouseY - rect.top
      setMousePosition({ x: relativeX, y: relativeY })
    })
  }, [])

  useEffect(() => {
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

  // Shimmer effect for touch devices
  useEffect(() => {
    if (isTouchDevice) {
      shimmerIntervalRef.current = setInterval(() => {
        setIsShimmering(true)
        shimmerTimeoutRef.current = setTimeout(() => {
          setIsShimmering(false)
        }, 2000)
      }, 49000)
    }
    
    return () => {
      if (shimmerIntervalRef.current) {
        clearInterval(shimmerIntervalRef.current)
      }
      if (shimmerTimeoutRef.current) {
        clearTimeout(shimmerTimeoutRef.current)
      }
    }
  }, [isTouchDevice])

  return (
    <div 
      ref={textRef}
      className={`fixed bottom-4 left-4 z-50 select-none cursor-default ${
        isTouchDevice && !isShimmering ? 'opacity-0' : ''
      }`}
    >
      {/* Light mode version */}
      <span 
        className={`text-xs mouse-follow-text-light dark:hidden ${
          isTouchDevice && isShimmering ? 'shimmer-light' : ''
        }`}
        style={{
          '--mouse-x': `${mousePosition.x}px`,
          '--mouse-y': `${mousePosition.y}px`
        } as React.CSSProperties}
      >
        soli deo gloria
      </span>
      
      {/* Dark mode version */}
      <span 
        className={`text-xs mouse-follow-text-dark hidden dark:block ${
          isTouchDevice && isShimmering ? 'shimmer-dark' : ''
        }`}
        style={{
          '--mouse-x': `${mousePosition.x}px`,
          '--mouse-y': `${mousePosition.y}px`
        } as React.CSSProperties}
      >
        soli deo gloria
      </span>
    </div>
  )
}