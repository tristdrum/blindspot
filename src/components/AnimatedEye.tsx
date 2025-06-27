import React, { useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'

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
          stroke="currentColor"
          strokeWidth="2"
          className="fill-gray-100 dark:fill-gray-800 text-gray-300 dark:text-gray-600"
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
          
          {/* Pupil - Heart icon */}
          <foreignObject x="88" y="38" width="24" height="24">
            <Heart className="w-6 h-6 fill-gray-900 dark:fill-gray-950 text-gray-900 dark:text-gray-950" />
          </foreignObject>
          
          {/* Light reflection - Heart icon */}
          <foreignObject x="103" y="42" width="8" height="8">
            <Heart className="w-2 h-2 fill-white text-white opacity-70" />
          </foreignObject>
        </g>
      </svg>
    </div>
  )
}