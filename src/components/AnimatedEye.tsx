import React, { useEffect, useRef, useState } from 'react'

interface AnimatedEyeProps {
  isLookingLeft: boolean
  className?: string
}

export const AnimatedEye: React.FC<AnimatedEyeProps> = ({ isLookingLeft, className = '' }) => {
  const eyeRef = useRef<HTMLDivElement>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [isMobile, setIsMobile] = useState(false)
  const [randomPosition, setRandomPosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    if (!isMobile && !isLookingLeft) {
      const handleMouseMove = (e: MouseEvent) => {
        if (eyeRef.current) {
          const rect = eyeRef.current.getBoundingClientRect()
          const eyeCenterX = rect.left + rect.width / 2
          const eyeCenterY = rect.top + rect.height / 2
          
          const angle = Math.atan2(e.clientY - eyeCenterY, e.clientX - eyeCenterX)
          const distance = Math.min(15, Math.hypot(e.clientX - eyeCenterX, e.clientY - eyeCenterY) / 20)
          
          const x = Math.cos(angle) * distance
          const y = Math.sin(angle) * distance
          
          setMousePosition({ x, y })
        }
      }

      window.addEventListener('mousemove', handleMouseMove)
      return () => window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [isMobile, isLookingLeft])

  useEffect(() => {
    if (isMobile) {
      const interval = setInterval(() => {
        const x = (Math.random() - 0.5) * 20
        const y = (Math.random() - 0.5) * 10
        setRandomPosition({ x, y })
      }, 2000)

      return () => clearInterval(interval)
    }
  }, [isMobile])

  const pupilPosition = isLookingLeft 
    ? { x: -20, y: 0 } 
    : isMobile 
    ? randomPosition 
    : mousePosition

  return (
    <div ref={eyeRef} className={`relative ${className}`}>
      <svg
        viewBox="0 0 200 100"
        className="w-full h-full"
        style={{ filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))' }}
      >
        {/* Eye outline */}
        <ellipse
          cx="100"
          cy="50"
          rx="90"
          ry="45"
          fill="white"
          stroke="currentColor"
          strokeWidth="2"
          className="text-gray-300 dark:text-gray-600"
        />
        
        {/* Iris */}
        <g
          className="transition-transform duration-200 ease-out"
          transform={`translate(${pupilPosition.x}, ${pupilPosition.y})`}
        >
          <circle
            cx="100"
            cy="50"
            r="25"
            className="fill-blue-500 dark:fill-blue-400"
          />
          
          {/* Pupil - Heart shape */}
          <path
            d="M 100 48 C 100 44, 96 42, 92 42 C 88 42, 84 44, 84 48 C 84 52, 100 60, 100 60 C 100 60, 116 52, 116 48 C 116 44, 112 42, 108 42 C 104 42, 100 44, 100 48 Z"
            className="fill-gray-900 dark:fill-gray-950"
            transform="scale(0.8) translate(25, 15)"
          />
          
          {/* Light reflection */}
          <circle
            cx="105"
            cy="45"
            r="4"
            className="fill-white opacity-70"
          />
        </g>
      </svg>
    </div>
  )
}