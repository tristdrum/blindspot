import { HelpCircle } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip"
import { useState, useEffect, useRef } from "react"

interface HelpTooltipProps {
  children?: React.ReactNode
  content?: string
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  trigger?: "icon" | "text"
  triggerText?: string
}

export function HelpTooltip({ 
  children,
  content, 
  side = "top", 
  align = "center",
  trigger = "icon",
  triggerText
}: HelpTooltipProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Add click outside listener
  useEffect(() => {
    const handleClickOutside = () => {
      if (isOpen) {
        setIsOpen(false)
      }
    }

    document.addEventListener('click', handleClickOutside)
    document.addEventListener('touchend', handleClickOutside)

    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('touchend', handleClickOutside)
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current)
      }
    }
  }, [isOpen])

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
    }
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
    }
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false)
    }, 150)
  }

  const triggerContent = trigger === "icon" ? (
    <HelpCircle className="h-4 w-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors" />
  ) : (
    <span className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
      {triggerText}
    </span>
  )

  const triggerClassName = trigger === "icon" 
    ? "cursor-help focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    : "cursor-help focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"

  const tooltipContent = children || (content && <p>{content}</p>)

  return (
    <TooltipProvider>
      <Tooltip open={isOpen || isHovered}>
        <div 
          className="inline-flex items-center"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <TooltipTrigger asChild>
            <button
              type="button"
              className={triggerClassName}
              aria-label={trigger === "icon" ? content : triggerText}
              onClick={(e) => {
                e.stopPropagation()
                setIsOpen(!isOpen)
              }}
            >
              {triggerContent}
            </button>
          </TooltipTrigger>
          <TooltipContent 
            side={side} 
            align={align} 
            className="max-w-[320px]"
            sideOffset={8}
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <div className="p-1">
              {tooltipContent}
            </div>
          </TooltipContent>
        </div>
      </Tooltip>
    </TooltipProvider>
  )
}