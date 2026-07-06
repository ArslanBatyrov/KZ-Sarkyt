import { useCallback, useEffect, useState } from 'react'

export function haversineKm([lat1, lng1], [lat2, lng2]) {
  const rad = (d) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

const GEO_OPTS = { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }

// One-shot position as a promise: resolves [lat, lng] or rejects. Used where
// we want to await the location (e.g. drawing a route on demand).
export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('unavailable'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      reject,
      GEO_OPTS
    )
  })
}

// Asks for the position as soon as the component mounts (used by the map).
export function useGeolocation() {
  const [pos, setPos] = useState(null)
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setPos([p.coords.latitude, p.coords.longitude]),
      () => {},
      GEO_OPTS
    )
  }, [])
  return pos
}

// Asks only when request() is called — so the permission prompt appears when
// the user taps something geo-related, not on page load.
export function useLazyGeolocation() {
  const [pos, setPos] = useState(null)
  const [status, setStatus] = useState('idle') // idle | pending | ok | denied
  const request = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('denied')
      return
    }
    setStatus('pending')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos([p.coords.latitude, p.coords.longitude])
        setStatus('ok')
      },
      () => setStatus('denied'),
      GEO_OPTS
    )
  }, [])
  return { pos, status, request }
}

// Door-to-door estimates from the straight-line distance: ×1.3 road factor,
// city speeds, fixed overhead for parking / waiting for the bus.
export function travelTimes(km) {
  const road = km * 1.3
  const mins = (speedKmh, overheadMin = 0) =>
    Math.max(1, Math.round((road / speedKmh) * 60 + overheadMin))
  return {
    walk: mins(4.8),
    bike: mins(15),
    car: mins(25, 2),
    bus: mins(18, 5),
  }
}
