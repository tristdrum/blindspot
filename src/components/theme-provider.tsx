import { createContext, useEffect, useState } from "react"
 
type Theme = "dark" | "light" | "system"
 
type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}
 
type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
  getSystemTheme: () => "light" | "dark"
}
 
const initialState: ThemeProviderState = {
  theme: "system",
  setTheme: () => null,
  getSystemTheme: () => "dark",
}
 
export const ThemeProviderContext = createContext<ThemeProviderState>(initialState)
 
export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "blindspot-ui-theme",
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(storageKey) as Theme
    if (stored) return stored
    
    // If no stored preference and system prefers dark, use system
    // Otherwise use the provided defaultTheme
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
    return systemPrefersDark ? "system" : defaultTheme
  })
 
  useEffect(() => {
    const root = window.document.documentElement
 
    root.classList.remove("light", "dark")
 
    if (theme === "system") {
      // Check if system preference is available
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
        .matches
        ? "dark"
        : window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark" // Default to dark if no system preference detected
 
      root.classList.add(systemTheme)
      return
    }
 
    root.classList.add(theme)
  }, [theme])

  // Listen for system theme changes
  useEffect(() => {
    if (theme !== "system") return

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    
    const handleChange = (e: MediaQueryListEvent) => {
      const root = window.document.documentElement
      root.classList.remove("light", "dark")
      root.classList.add(e.matches ? "dark" : "light")
    }

    // Add event listener
    mediaQuery.addEventListener("change", handleChange)

    // Cleanup
    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [theme])
 
  const getSystemTheme = (): "light" | "dark" => {
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark"
    } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
      return "light"
    } else {
      return "dark" // Default to dark if no system preference detected
    }
  }

  const value = {
    theme,
    setTheme: (theme: Theme) => {
      localStorage.setItem(storageKey, theme)
      setTheme(theme)
    },
    getSystemTheme,
  }
 
  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}
