// Walking route via the 2GIS Routing API (demo key limits: 50/day), used to
// draw a polyline on the in-app map. Without a key — or if the request fails —
// callers fall back to directionsUrl(), an external 2GIS directions link.
const KEY = import.meta.env.VITE_2GIS_KEY

export function directionsUrl(from, to) {
  // 2GIS URLs want lng,lat order.
  return `https://2gis.kz/aktau/directions/points/${from[1]}%2C${from[0]}%3B${to[1]}%2C${to[0]}`
}

// Returns [[lat, lng], ...] for the route line, or null.
export async function fetchWalkingRoute(from, to) {
  if (!KEY) return null
  try {
    const res = await fetch(`https://routing.api.2gis.com/routing/7.0.0/global?key=${KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transport: 'walking',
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
