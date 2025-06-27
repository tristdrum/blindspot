import { Moon, Sun, Palette } from "lucide-react"
import { useTheme } from "./theme-provider"

export function SimpleThemeToggle() {
  const { theme, setTheme, getSystemTheme } = useTheme()

  const toggleTheme = () => {
    if (theme === "system") {
      // If currently on system, switch to opposite of system preference
      const systemTheme = getSystemTheme()
      setTheme(systemTheme === "dark" ? "light" : "dark")
    } else {
      // If currently on light or dark, switch back to system
      setTheme("system")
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
    if (theme === "system") {
      const systemTheme = getSystemTheme()
      return `Switch to ${systemTheme === "dark" ? "light" : "dark"} mode`
    } else {
      return "Switch to system preference"
    }
  }

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center space-x-2 p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
      title={getTooltip()}
    >
      {getIcon()}
      <span className="hidden sm:inline">{getLabel()}</span>
    </button>
  )
}