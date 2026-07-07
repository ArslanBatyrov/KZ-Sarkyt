import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { load as loadMapgl } from '@2gis/mapgl'
import { t } from '../i18n'
import { fmtMoney, fmtTime } from '../lib/util'
import { getPosition, haversineKm, travelTimes } from '../lib/geo'
import { destinationUrl, directionsUrl, fetchRoute } from '../lib/routing'
import { BagPhoto, FavButton } from './ui'

// Aktau city centre — fallback when there are no pins and no geolocation.
const AKTAU = [43.6511, 51.1608]

// With a 2GIS key the map renders through their MapGL API (detailed Kazakhstan
// buildings, same cartography as 2gis.kz); without one it falls back to
// Leaflet + OpenStreetMap, mirroring the Supabase demo-mode convention.
// Note: MapGL has no free dark style, so the 2GIS map stays light in dark mode.
const MAPGL_KEY = import.meta.env.VITE_2GIS_KEY

// Travel modes shown on the preview card, each with its own route-line colour.
// 'bus' has no line (transit routing isn't in the free endpoint) — it opens the
// external 2GIS directions, which list full public-transport options.
const MODES = [
  { id: 'walk', emoji: '🚶', color: '#00afca' },
  { id: 'bike', emoji: '🚲', color: '#16a34a' },
  { id: 'car', emoji: '🚗', color: '#6366f1' },
  { id: 'bus', emoji: '🚌', color: '#f59e0b' },
]
const ROUTE_WIDTH = 5

// One pin per restaurant; the pin shows the cheapest bag's price.
function groupByRestaurant(bags) {
  const groups = new Map()
  for (const bag of bags) {
    const r = bag.restaurant
    if (!r || typeof r.lat !== 'number' || typeof r.lng !== 'number') continue
    if (!groups.has(r.id)) groups.set(r.id, { restaurant: r, bags: [] })
    groups.get(r.id).bags.push(bag)
  }
  for (const g of groups.values()) g.bags.sort((a, b) => a.price - b.price)
  return [...groups.values()]
}

function pinHtml(price) {
  return `<div class="price-pin">${fmtMoney(price)} ₸</div>`
}

// The bottom preview card(s) for the selected venue — shared by both engines.
// onRoute(restaurant, mode) draws/clears that mode's route; `route` marks which
// venue+mode is currently shown, `routeBusy` the mode being fetched.
function SelectedCards({ selected, userPos, onRoute, route, routeBusy }) {
  if (!selected) return null
  const r = selected.restaurant
  const hasCoords = typeof r.lat === 'number'
  const times = userPos && hasCoords ? travelTimes(haversineKm(userPos, [r.lat, r.lng])) : null
  return (
    <div className="absolute inset-x-3 bottom-3 z-[1000] space-y-2">
      {hasCoords && (
        <div className="anim-fade-up grid grid-cols-4 gap-1 rounded-2xl bg-white p-1.5 shadow-float dark:bg-slate-900">
          {MODES.map(({ id, emoji }) => {
            const active = route.id === r.id && route.mode === id
            const loading = routeBusy === id
            return (
              <button
                key={id}
                type="button"
                disabled={Boolean(routeBusy)}
                onClick={() => onRoute(r, id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-xs font-semibold transition active:scale-95 disabled:opacity-60 ${
                  active
                    ? 'bg-kz-950 text-white dark:bg-kz-400 dark:text-kz-950'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span className="text-lg leading-none">{active ? '✕' : emoji}</span>
                <span className="leading-none">
                  {loading ? '…' : times ? t('route.min', { n: times[id] }) : t(`mode.${id}`)}
                </span>
              </button>
            )
          })}
        </div>
      )}
      {selected.bags.map((bag) => (
        <Link
          key={bag.id}
          to={`/bag/${bag.id}`}
          className="anim-fade-up flex gap-3 overflow-hidden rounded-2xl bg-white p-2 shadow-float ring-1 ring-slate-200 transition active:scale-[0.99] dark:bg-slate-900 dark:ring-slate-700"
        >
          <div className="relative shrink-0">
            <BagPhoto bag={bag} className="h-20 w-20 rounded-xl" />
            <FavButton
              restaurantId={r.id}
              className="absolute -right-1.5 -top-1.5 !h-7 !w-7"
            />
          </div>
          <div className="min-w-0 flex-1 py-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {r.name}
              </h3>
              <span className="shrink-0 text-base font-bold text-kz-600 dark:text-kz-300">
                {fmtMoney(bag.price)} ₸
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
              {r.address}
              {userPos &&
                ` · ${haversineKm(userPos, [r.lat, r.lng]).toFixed(1)} ${t('map.km')}`}
              {times && ` · 🚶 ${t('route.min', { n: times.walk })}`}
            </p>
            <div className="mt-1.5 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                🕐 {fmtTime(bag.pickup_window_start)}–{fmtTime(bag.pickup_window_end)}
              </span>
              <span className="rounded-full bg-sun-400 px-2 py-0.5 font-semibold text-kz-950">
                {t('home.left', { n: bag.quantity_available })}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}

// Route state shared by both engines: keeps at most one line on the map.
// ensurePos() returns the user's position, requesting geolocation if needed;
// drawLine(coords, color) must return an object with a remove() method.
function useRoute(ensurePos, drawLine) {
  const [route, setRoute] = useState({ id: null, mode: null }) // what's drawn
  const [busy, setBusy] = useState(null) // mode id currently being fetched
  const lineRef = useRef(null)

  const clear = () => {
    lineRef.current?.remove()
    lineRef.current = null
    setRoute({ id: null, mode: null })
  }

  const toggle = async (restaurant, mode) => {
    // Tapping the active mode again clears it.
    if (route.id === restaurant.id && route.mode === mode) {
      clear()
      return
    }
    clear()
    setBusy(mode)
    const dest = [restaurant.lat, restaurant.lng]
    const pos = await ensurePos()
    if (!pos) {
      // Geolocation denied/unavailable (e.g. insecure origin on a phone) —
      // let 2GIS route from the device's own location instead of doing nothing.
      setBusy(null)
      window.open(destinationUrl(dest), '_blank', 'noopener')
      return
    }
    const coords = mode === 'bus' ? null : await fetchRoute(pos, dest, mode)
    setBusy(null)
    if (!coords) {
      // Bus (no transit line here) or a failed request — hand off to 2GIS,
      // which shows the full route with times for that mode.
      window.open(directionsUrl(pos, dest), '_blank', 'noopener')
      return
    }
    lineRef.current = drawLine(coords, MODES.find((m) => m.id === mode)?.color)
    setRoute({ id: restaurant.id, mode })
  }

  // Drop the line when the component unmounts.
  useEffect(() => () => lineRef.current?.remove(), [])

  return { route, busy, toggle, clear }
}

// Shared geolocation for a map engine: auto-requests once on mount (for the
// "you are here" dot and distances) and exposes ensurePos() so the route
// button can (re)request it on tap when we don't have it yet.
function useMapPosition() {
  const [pos, setPos] = useState(null)
  const posRef = useRef(null)
  useEffect(() => {
    getPosition()
      .then((p) => {
        posRef.current = p
        setPos(p)
      })
      .catch(() => {})
  }, [])
  const ensurePos = async () => {
    if (posRef.current) return posRef.current
    try {
      const p = await getPosition()
      posRef.current = p
      setPos(p)
      return p
    } catch {
      return null
    }
  }
  return { pos, ensurePos }
}

// --- 2GIS MapGL engine ---

function MapglBagsMap({ bags, onCardToggle }) {
  const containerRef = useRef(null)
  const markersRef = useRef(new Map()) // restaurant id -> { marker, el }
  const [engine, setEngine] = useState(null) // { mapgl, map } once loaded
  const [selectedId, setSelectedId] = useState(null)
  const { pos: userPos, ensurePos } = useMapPosition()

  const groups = useMemo(() => groupByRestaurant(bags || []), [bags])

  const route = useRoute(ensurePos, (coords, color) => {
    const { mapgl, map } = engine
    const line = new mapgl.Polyline(map, {
      coordinates: coords.map(([lat, lng]) => [lng, lat]),
      width: ROUTE_WIDTH,
      color,
    })
    return { remove: () => line.destroy() }
  })

  // Init map once (the API script loads asynchronously)
  useEffect(() => {
    let cancelled = false
    let map
    loadMapgl().then((mapgl) => {
      if (cancelled) return
      map = new mapgl.Map(containerRef.current, {
        key: MAPGL_KEY,
        center: [AKTAU[1], AKTAU[0]], // MapGL uses [lng, lat]
        zoom: 13,
        zoomControl: 'topRight',
      })
      map.on('click', () => setSelectedId(null))
      setEngine({ mapgl, map })
    })
    return () => {
      cancelled = true
      map?.destroy()
      markersRef.current.clear()
      setEngine(null)
    }
  }, [])

  const fitToPins = (map, extra) => {
    const lats = groups.map((g) => g.restaurant.lat)
    const lngs = groups.map((g) => g.restaurant.lng)
    if (extra) {
      lats.push(extra[0])
      lngs.push(extra[1])
    }
    if (lats.length === 0) return
    map.fitBounds(
      {
        southWest: [Math.min(...lngs), Math.min(...lats)],
        northEast: [Math.max(...lngs), Math.max(...lats)],
      },
      { padding: { top: 60, bottom: 60, left: 60, right: 60 } }
    )
  }

  // Price pins
  useEffect(() => {
    if (!engine) return
    const { mapgl, map } = engine
    for (const { marker } of markersRef.current.values()) marker.destroy()
    markersRef.current.clear()

    for (const { restaurant, bags: rBags } of groups) {
      const el = document.createElement('div')
      el.className = 'price-pin-wrap'
      el.innerHTML = pinHtml(rBags[0].price)
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        setSelectedId(restaurant.id)
      })
      const marker = new mapgl.HtmlMarker(map, {
        coordinates: [restaurant.lng, restaurant.lat],
        html: el,
      })
      markersRef.current.set(restaurant.id, { marker, el })
    }

    fitToPins(map)
  }, [engine, groups])

  // "You are here" dot; include it in view only when the user is near Aktau.
  useEffect(() => {
    if (!engine || !userPos) return
    const { mapgl, map } = engine
    const el = document.createElement('div')
    el.className = 'you-dot-wrap'
    el.style.pointerEvents = 'none'
    el.innerHTML = '<div class="you-dot"></div>'
    const marker = new mapgl.HtmlMarker(map, {
      coordinates: [userPos[1], userPos[0]],
      html: el,
    })
    if (groups.length > 0 && haversineKm(userPos, AKTAU) < 30) fitToPins(map, userPos)
    return () => marker.destroy()
  }, [engine, userPos, groups])

  // Highlight the selected pin
  useEffect(() => {
    for (const [id, { el }] of markersRef.current) {
      const pin = el.querySelector('.price-pin')
      if (!pin) continue
      pin.classList.toggle('is-selected', id === selectedId)
      el.style.zIndex = id === selectedId ? 1000 : ''
    }
  }, [selectedId, groups])

  const selected = groups.find((g) => g.restaurant.id === selectedId)

  // Let the parent hide its floating controls while the preview card is open.
  useEffect(() => {
    onCardToggle?.(Boolean(selected))
  }, [selected, onCardToggle])

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <SelectedCards
        selected={selected}
        userPos={userPos}
        onRoute={route.toggle}
        route={route.route}
        routeBusy={route.busy}
      />
    </div>
  )
}

// --- Leaflet + OpenStreetMap engine (no-key fallback) ---

function LeafletBagsMap({ bags, onCardToggle }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(new Map()) // restaurant id -> L.marker
  const [selectedId, setSelectedId] = useState(null)
  const { pos: userPos, ensurePos } = useMapPosition()

  const groups = useMemo(() => groupByRestaurant(bags || []), [bags])

  const route = useRoute(ensurePos, (coords, color) => {
    const line = L.polyline(coords, { color, weight: ROUTE_WIDTH }).addTo(mapRef.current)
    return { remove: () => line.remove() }
  })

  // Init map once
  useEffect(() => {
    const map = L.map(containerRef.current, { zoomControl: false, attributionControl: true })
    L.control.zoom({ position: 'topright' }).addTo(map)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)
    map.setView(AKTAU, 13)
    map.on('click', () => setSelectedId(null))
    mapRef.current = map
    // The container is mounted inside a fixed-position layout — make sure
    // Leaflet measures it after first paint.
    requestAnimationFrame(() => map.invalidateSize())

    return () => {
      map.remove()
      mapRef.current = null
      markersRef.current.clear()
    }
  }, [])

  // Price pins
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    for (const m of markersRef.current.values()) m.remove()
    markersRef.current.clear()

    for (const { restaurant, bags: rBags } of groups) {
      const icon = L.divIcon({
        className: 'price-pin-wrap',
        iconSize: [0, 0],
        html: pinHtml(rBags[0].price),
      })
      const marker = L.marker([restaurant.lat, restaurant.lng], { icon, riseOnHover: true })
        .addTo(map)
        .on('click', () => setSelectedId(restaurant.id))
      markersRef.current.set(restaurant.id, marker)
    }

    if (groups.length > 0) {
      const bounds = L.latLngBounds(groups.map((g) => [g.restaurant.lat, g.restaurant.lng]))
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 })
    }
  }, [groups])

  // "You are here" dot; include it in view only when the user is near Aktau,
  // so testing from another city doesn't zoom the map out to 1000 km.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !userPos) return
    const icon = L.divIcon({ className: 'you-dot-wrap', iconSize: [0, 0], html: '<div class="you-dot"></div>' })
    const marker = L.marker(userPos, { icon, interactive: false, keyboard: false }).addTo(map)
    if (groups.length > 0 && haversineKm(userPos, AKTAU) < 30) {
      const bounds = L.latLngBounds(groups.map((g) => [g.restaurant.lat, g.restaurant.lng]))
      bounds.extend(userPos)
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 })
    }
    return () => marker.remove()
  }, [userPos, groups])

  // Highlight the selected pin
  useEffect(() => {
    for (const [id, marker] of markersRef.current) {
      const pin = marker.getElement()?.querySelector('.price-pin')
      if (!pin) continue
      pin.classList.toggle('is-selected', id === selectedId)
      marker.setZIndexOffset(id === selectedId ? 1000 : 0)
    }
  }, [selectedId, groups])

  const selected = groups.find((g) => g.restaurant.id === selectedId)

  // Let the parent hide its floating controls while the preview card is open.
  useEffect(() => {
    onCardToggle?.(Boolean(selected))
  }, [selected, onCardToggle])

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <SelectedCards
        selected={selected}
        userPos={userPos}
        onRoute={route.toggle}
        route={route.route}
        routeBusy={route.busy}
      />
    </div>
  )
}

export default function BagsMap(props) {
  return MAPGL_KEY ? <MapglBagsMap {...props} /> : <LeafletBagsMap {...props} />
}
