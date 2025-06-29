import { useState, useEffect } from 'react'

/**
 * Hook to detect if the current device is a touch device
 * Combines multiple detection methods for accuracy:
 * - Screen width (mobile/tablet sizes)
 * - User agent detection
 * - Touch capability detection
 */
export const useTouchDevice = () => {
  const [isTouchDevice, setIsTouchDevice] = useState(() => {
    if (typeof window === 'undefined') return false
    return detectTouchDevice()
  })

  useEffect(() => {
    const handleResize = () => {
      setIsTouchDevice(detectTouchDevice())
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return isTouchDevice
}

/**
 * Internal function to detect touch device capabilities
 */
function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false
  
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
  
  return isMobileOrTabletSize || isTabletUA || isMobileUA || hasTouchCapability
}