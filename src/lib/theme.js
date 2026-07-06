// Light/dark theme, persisted in localStorage. The initial .dark class is set
// by an inline script in index.html before first paint; this module keeps the
// class and storage in sync when the user toggles.
import { useCallback, useState } from 'react'

const KEY = 'afs_theme'

export function getTheme() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* localStorage unavailable */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function useTheme() {
  const [theme, setTheme] = useState(getTheme)
  const toggle = useCallback(() => {
    setTheme((cur) => {
      const next = cur === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(KEY, next)
      } catch {
        /* fine, theme just won't persist */
      }
      applyTheme(next)
      return next
    })
  }, [])
  return [theme, toggle]
}
