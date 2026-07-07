// Favorite venues, stored as restaurant ids in localStorage. Components stay
// in sync through useSyncExternalStore: an in-page custom event covers this
// tab, the native 'storage' event covers other tabs.
import { useSyncExternalStore } from 'react'

const KEY = 'afs_favorites'
const EVT = 'afs:favorites'

// getSnapshot must return the same reference until something changes,
// otherwise React would re-render forever — so the parsed Set is cached.
let cache = null

function read() {
  if (cache) return cache
  try {
    cache = new Set(JSON.parse(localStorage.getItem(KEY)) || [])
  } catch {
    cache = new Set()
  }
  return cache
}

export function toggleFavorite(restaurantId) {
  const next = new Set(read())
  if (next.has(restaurantId)) next.delete(restaurantId)
  else next.add(restaurantId)
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]))
  } catch {
    /* fine, favorites just won't persist */
  }
  window.dispatchEvent(new Event(EVT))
}

function subscribe(onChange) {
  const onStorage = (e) => {
    if (e.key === KEY) {
      cache = null
      onChange()
    }
  }
  window.addEventListener(EVT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export function useFavorites() {
  return useSyncExternalStore(subscribe, read)
}
