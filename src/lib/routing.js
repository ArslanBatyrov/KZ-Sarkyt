// Routes via the 2GIS Routing API (demo key limits: 50/day), used to draw a
// polyline on the in-app map. Without a key — or if the request fails, or for
// modes the endpoint can't route (bus) — callers fall back to directionsUrl(),
// an external 2GIS directions link that opens full transit options.
const KEY = import.meta.env.VITE_2GIS_KEY

// Our UI mode → 2GIS `transport` value. Public transport isn't in this
// endpoint, so 'bus' has no mapping and is handled via the external link.
const TRANSPORT = { walk: 'walking', bike: 'bicycle', car: 'driving' }

export function directionsUrl(from, to) {
  // 2GIS URLs want lng,lat order.
  return `https://2gis.kz/aktau/directions/points/${from[1]}%2C${from[0]}%3B${to[1]}%2C${to[0]}`
}

// Directions with only the destination — used when we can't get the user's
// position (geolocation denied, or the app is opened over an insecure origin
// such as a phone on the local network). 2GIS then routes from the device's
// own location.
export function destinationUrl(to) {
  return `https://2gis.kz/aktau/directions/points/${to[1]}%2C${to[0]}`
}

// Returns [[lat, lng], ...] for the route line, or null if unavailable.
export async function fetchRoute(from, to, mode) {
  const transport = TRANSPORT[mode]
  if (!KEY || !transport) return null
  try {
    const res = await fetch(`https://routing.api.2gis.com/routing/7.0.0/global?key=${KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transport,
        points: [
          { type: 'stop', lat: from[0], lon: from[1] },
          { type: 'stop', lat: to[0], lon: to[1] },
        ],
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const coords = []
    for (const maneuver of data?.result?.[0]?.maneuvers || []) {
      for (const geom of maneuver?.outcoming_path?.geometry || []) {
        // Geometry arrives as WKT: "LINESTRING(lng lat, lng lat, ...)"
        const inner = /LINESTRING\((.+)\)/.exec(geom?.selection || '')?.[1]
        if (!inner) continue
        for (const pair of inner.split(',')) {
          const [lng, lat] = pair.trim().split(' ').map(Number)
          if (Number.isFinite(lat) && Number.isFinite(lng)) coords.push([lat, lng])
        }
      }
    }
    return coords.length > 1 ? coords : null
  } catch {
    return null
  }
}
