import React from 'react'

interface LogoProps {
  className?: string
}

export const Logo: React.FC<LogoProps> = ({ className }) => {
  return (
    <img 
      src="/blindspot-logo.svg" 
      alt="Blindspot Logo" 
      className={className}
    />
  )
} 