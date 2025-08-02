import { Moon, Sun, Palette } from "lucide-react"
import { useTheme } from "./use-theme"

export function SimpleThemeToggle() {
  const { theme, setTheme, getSystemTheme } = useTheme()

  const getCurrentDisplay = () => {
    return theme === "system" ? getSystemTheme() : theme
  }

  const toggleTheme = () => {
    const currentDisplay = getCurrentDisplay()
    const systemTheme = getSystemTheme()
    
    if (currentDisplay === "dark") {
      // Currently showing dark → switch to light
      // Use "system" if system provides light
      setTheme(systemTheme === "light" ? "system" : "light")
    } else {
      // Currently showing light → switch to dark
      // Use "system" if system provides dark
      setTheme(systemTheme === "dark" ? "system" : "dark")
    }
  }

  const getIcon = () => {
    if (theme === "light") {
      return <Sun className="h-4 w-4" />
    } else if (theme === "dark") {
      return <Moon className="h-4 w-4" />
    } else {
      return <Palette className="h-4 w-4" />
    }
  }

  const getLabel = () => {
    if (theme === "light") {
      return "light"
    } else if (theme === "dark") {
      return "dark"
    } else {
      return "theme"
    }
  }

  const getTooltip = () => {
    const currentDisplay = getCurrentDisplay()
    // Always show the opposite of what's currently displayed
    return currentDisplay === "dark" ? "switch to light mode" : "switch to dark mode"
  }

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 link-interactive link-interactive-secondary"
      title={getTooltip()}
    >
      {getIcon()}
      <span className="hidden sm:inline">{getLabel()}</span>
    </button>
  )
}