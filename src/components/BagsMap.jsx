import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { load as loadMapgl } from '@2gis/mapgl'
import { t } from '../i18n'
import { fmtMoney, fmtTime } from '../lib/util'
import { BagPhoto } from './ui'

// Aktau city centre — fallback when there are no pins and no geolocation.
const AKTAU = [43.6511, 51.1608]

// With a 2GIS key the map renders through their MapGL API (detailed Kazakhstan
// buildings, same cartography as 2gis.kz); without one it falls back to
// Leaflet + OpenStreetMap, mirroring the Supabase demo-mode convention.
const MAPGL_KEY = import.meta.env.VITE_2GIS_KEY

function haversineKm([lat1, lng1], [lat2, lng2]) {
  const rad = (d) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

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
function SelectedCards({ selected, userPos }) {
  if (!selected) return null
  return (
    <div className="absolute inset-x-3 bottom-3 z-[1000] space-y-2">
      {selected.bags.map((bag) => (
        <Link
          key={bag.id}
          to={`/bag/${bag.id}`}
          className="flex gap-3 overflow-hidden rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-200 transition active:scale-[0.99]"
        >
          <BagPhoto bag={bag} className="h-20 w-20 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 py-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="truncate text-sm font-semibold text-slate-900">
                {selected.restaurant.name}
              </h3>
              <span className="shrink-0 text-base font-bold text-kz-600">
                {fmtMoney(bag.price)} ₸
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {selected.restaurant.address}
              {userPos &&
                ` · ${haversineKm(userPos, [selected.restaurant.lat, selected.restaurant.lng]).toFixed(1)} ${t('map.km')}`}
            </p>
            <div className="mt-1.5 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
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

function useGeolocation() {
  const [userPos, setUserPos] = useState(null)
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserPos([pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    )
  }, [])
  return userPos
}

// --- 2GIS MapGL engine ---

function MapglBagsMap({ bags, onCardToggle }) {
  const containerRef = useRef(null)
  const markersRef = useRef(new Map()) // restaurant id -> { marker, el }
  const [engine, setEngine] = useState(null) // { mapgl, map } once loaded
  const [selectedId, setSelectedId] = useState(null)
  const userPos = useGeolocation()

  const groups = useMemo(() => groupByRestaurant(bags || []), [bags])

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

  const fitToPins = (mapgl, map, extra) => {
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

    fitToPins(mapgl, map)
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
    if (groups.length > 0 && haversineKm(userPos, AKTAU) < 30) fitToPins(mapgl, map, userPos)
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
      <SelectedCards selected={selected} userPos={userPos} />
    </div>
  )
}

// --- Leaflet + OpenStreetMap engine (no-key fallback) ---

function LeafletBagsMap({ bags, onCardToggle }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(new Map()) // restaurant id -> L.marker
  const [selectedId, setSelectedId] = useState(null)
  const userPos = useGeolocation()

  const groups = useMemo(() => groupByRestaurant(bags || []), [bags])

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
      <SelectedCards selected={selected} userPos={userPos} />
    </div>
  )
}

export default function BagsMap(props) {
  return MAPGL_KEY ? <MapglBagsMap {...props} /> : <LeafletBagsMap {...props} />
}
