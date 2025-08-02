import React, { useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'

interface AnimatedEyeProps {
  isLookingLeft: boolean
  isTouchDevice: boolean
  className?: string
  gradientId?: string
}

export const AnimatedEye: React.FC<AnimatedEyeProps> = ({ isLookingLeft, isTouchDevice, className = '', gradientId = 'irisGradient' }) => {
  const eyeRef = useRef<HTMLDivElement>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [randomPosition, setRandomPosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (!isTouchDevice && !isLookingLeft) {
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
  }, [isTouchDevice, isLookingLeft])

  useEffect(() => {
    if (isTouchDevice) {
      const interval = setInterval(() => {
        const x = (Math.random() - 0.5) * 40
        const y = (Math.random() - 0.5) * 20
        setRandomPosition({ x, y })
      }, 1500)

      return () => clearInterval(interval)
    }
  }, [isTouchDevice])

  const pupilPosition = isLookingLeft 
    ? { x: -20, y: 0 } 
    : isTouchDevice 
    ? randomPosition 
    : mousePosition

  return (
    <div ref={eyeRef} className={`relative ${className}`}>
      <svg
        viewBox="0 0 200 100"
        className="w-full h-full"
        style={{ filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.1))' }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgb(37 99 235)" />
            <stop offset="100%" stopColor="rgb(147 51 234)" />
          </linearGradient>
        </defs>
        
        {/* Eye outline */}
        <ellipse
          cx="100"
          cy="50"
          rx="90"
          ry="45"
          stroke="currentColor"
          strokeWidth="1"
          className="fill-gray-100 dark:fill-gray-800 text-gray-300 dark:text-gray-600"
        />
        
        {/* Iris */}
        <g
          className={`transition-transform ${isTouchDevice ? 'duration-[1400ms] ease-in-out' : 'duration-200 ease-out'}`}
          transform={`translate(${pupilPosition.x}, ${pupilPosition.y})`}
        >
          <circle
            cx="100"
            cy="50"
            r="25"
            fill={`url(#${gradientId})`}
          />
          
          {/* Pupil - Heart icon */}
          <foreignObject x="88" y="38" width="24" height="24">
            <Heart className="w-6 h-6 fill-gray-900 dark:fill-gray-950 text-gray-900 dark:text-gray-950" />
          </foreignObject>
          
          {/* Light reflection - Native SVG heart path */}
          <path
            d="M109 45c0-1.2-1-2.2-2.2-2.2-0.6 0-1.1 0.2-1.5 0.6-0.4-0.4-0.9-0.6-1.5-0.6-1.2 0-2.2 1-2.2 2.2 0 1.2 2.2 3.6 3.7 3.6s3.7-2.4 3.7-3.6z"
            fill="white"
            opacity="0.8"
            className="transition-all duration-200"
          />
        </g>
      </svg>
    </div>
  )
}