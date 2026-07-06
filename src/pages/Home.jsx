import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtMoney, fmtTime } from '../lib/util'
import { haversineKm, travelTimes, useLazyGeolocation } from '../lib/geo'
import { useFavorites } from '../lib/favorites'
import {
  BagPhoto,
  DemoBadge,
  ErrorNote,
  FavButton,
  GiftLogo,
  ListSkeleton,
  ThemeToggle,
} from '../components/ui'
import BagsMap from '../components/BagsMap.jsx'

const KIND_FILTERS = [
  { id: 'all', emoji: '✨' },
  { id: 'fav', emoji: '❤️' },
  { id: 'coffee', emoji: '☕' },
  { id: 'bakery', emoji: '🥐' },
  { id: 'fastfood', emoji: '🍔' },
  { id: 'cafe', emoji: '🍲' },
  { id: 'restaurant', emoji: '🍽️' },
]

const SORTS = ['time', 'price', 'distance']

function chipClass(active) {
  return `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
    active
      ? 'bg-kz-950 text-white dark:bg-kz-400 dark:text-kz-950'
      : 'bg-white text-slate-600 shadow-card dark:bg-slate-900 dark:text-slate-300'
  }`
}

function FilterChips({ value, onChange, className = '' }) {
  return (
    <div
      className={`flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {KIND_FILTERS.map(({ id, emoji }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={chipClass(value === id)}
        >
          {emoji} {t(`filter.${id}`)}
        </button>
      ))}
    </div>
  )
}

function BagCard({ bag, index, userPos }) {
  const value = bag.price * 3
  const pct = Math.round((1 - bag.price / value) * 100)
  const walkMin =
    userPos && typeof bag.restaurant?.lat === 'number'
      ? travelTimes(haversineKm(userPos, [bag.restaurant.lat, bag.restaurant.lng])).walk
      : null
  return (
    <Link
      to={`/bag/${bag.id}`}
      style={{ '--stagger': Math.min(index, 8) }}
      className="anim-fade-up block overflow-hidden rounded-2xl bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-float active:scale-[0.99] dark:bg-slate-900"
    >
      <div className="relative">
        <BagPhoto bag={bag} className="h-36 w-full" />
        <FavButton restaurantId={bag.restaurant?.id} className="absolute left-2 top-2" />
        <span className="absolute right-2 top-2 rounded-full bg-sun-400/95 px-2.5 py-1 text-xs font-semibold text-kz-950 shadow-card">
          {t('home.left', { n: bag.quantity_available })}
        </span>
      </div>
      <div className="space-y-1 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="truncate font-semibold text-slate-900 dark:text-slate-100">
            {bag.restaurant?.name}
          </h2>
          <span className="flex shrink-0 items-baseline gap-1.5">
            <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-900/40 dark:text-rose-300">
              {t('bag.save', { pct })}
            </span>
            <span className="text-lg font-bold text-kz-600 dark:text-kz-300">
              {fmtMoney(bag.price)} ₸
            </span>
          </span>
        </div>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {bag.restaurant?.address}
          {walkMin != null && ` · 🚶 ${t('route.min', { n: walkMin })}`}
        </p>
        <div className="flex items-center justify-between pt-1 text-xs">
          <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            🕐 {t('bag.pickup', {
              start: fmtTime(bag.pickup_window_start),
              end: fmtTime(bag.pickup_window_end),
            })}
          </span>
          <span className="text-slate-400 line-through dark:text-slate-500">
            {t('bag.value', { sum: fmtMoney(value) })}
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function Home() {
  const [bags, setBags] = useState(null)
  const [error, setError] = useState(null)
  // View lives in the URL (?view=map) so opening a venue and pressing Back
  // returns to the map instead of resetting to the list.
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view') === 'map' ? 'map' : 'list'
  const setView = (v) => setSearchParams(v === 'map' ? { view: 'map' } : {})
  const [mapCardOpen, setMapCardOpen] = useState(false)
  const [kindFilter, setKindFilter] = useState('all')
  const [sort, setSort] = useState('time')
  const favorites = useFavorites()
  const { pos: userPos, status: geoStatus, request: requestGeo } = useLazyGeolocation()

  useEffect(() => {
    api
      .listAvailableBags()
      .then(setBags)
      .catch(() => setError(t('errors.generic')))
  }, [])

  // Distance sort needs a position; if permission is denied, fall back.
  useEffect(() => {
    if (sort === 'distance' && geoStatus === 'denied') setSort('time')
  }, [sort, geoStatus])

  const shownBags = useMemo(() => {
    let list = bags || []
    if (kindFilter === 'fav') list = list.filter((b) => favorites.has(b.restaurant?.id))
    else if (kindFilter !== 'all') list = list.filter((b) => b.restaurant?.kind === kindFilter)
    const hasCoords = (b) => typeof b.restaurant?.lat === 'number'
    return [...list].sort((a, b) => {
      if (sort === 'price') return a.price - b.price
      if (sort === 'distance' && userPos) {
        if (!hasCoords(a)) return 1
        if (!hasCoords(b)) return -1
        return (
          haversineKm(userPos, [a.restaurant.lat, a.restaurant.lng]) -
          haversineKm(userPos, [b.restaurant.lat, b.restaurant.lng])
        )
      }
      return a.pickup_window_start.localeCompare(b.pickup_window_start)
    })
  }, [bags, kindFilter, sort, favorites, userPos])

  return (
    <>
      {view === 'list' && (
        <main className="p-4">
          <header className="mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-kz-700 via-kz-600 to-kz-500 p-4 text-white shadow-card dark:from-kz-900 dark:via-kz-800 dark:to-kz-700">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold lowercase tracking-wide text-sun-400">
                  {t('app.name')}
                </p>
                <h1 className="mt-0.5 text-2xl font-extrabold">{t('home.title')}</h1>
                <p className="mt-1 text-sm text-kz-100">{t('home.subtitle')}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <ThemeToggle />
                <GiftLogo className="h-12 w-12" />
              </div>
            </div>
          </header>

          <FilterChips value={kindFilter} onChange={setKindFilter} className="mb-2 -mx-4 px-4" />
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4">
            {SORTS.map((id) => {
              if (id === 'distance' && geoStatus === 'denied') return null
              const active = sort === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSort(id)
                    if (id === 'distance' && !userPos) requestGeo()
                  }}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition active:scale-95 ${
                    active
                      ? 'bg-kz-600 text-white dark:bg-kz-500 dark:text-kz-950'
                      : 'bg-white text-slate-500 shadow-card dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {id === 'distance' && geoStatus === 'pending' ? '…' : t(`sort.${id}`)}
                </button>
              )
            })}
          </div>

          <DemoBadge />
          <ErrorNote>{error}</ErrorNote>
          {!bags && !error && <ListSkeleton />}
          {bags && bags.length === 0 && (
            <div className="anim-fade-up rounded-2xl bg-white p-6 text-center shadow-card dark:bg-slate-900">
              <p className="text-3xl">🌙</p>
              <h2 className="mt-2 font-semibold text-slate-800 dark:text-slate-200">
                {t('home.empty.title')}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t('home.empty.text')}
              </p>
            </div>
          )}
          {bags && bags.length > 0 && shownBags.length === 0 && (
            <div className="anim-fade-up rounded-2xl bg-white p-6 text-center shadow-card dark:bg-slate-900">
              <p className="text-3xl">🔍</p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {t('home.filterEmpty')}
              </p>
            </div>
          )}
          <div key={`${kindFilter}-${sort}`} className="space-y-3">
            {shownBags.map((bag, i) => (
              <BagCard key={bag.id} bag={bag} index={i} userPos={userPos} />
            ))}
          </div>
        </main>
      )}

      {view === 'map' && (
        <div className="fixed inset-x-0 top-0 z-0 mx-auto max-w-md bottom-[calc(3.5rem+env(safe-area-inset-bottom))]">
          <BagsMap bags={shownBags} onCardToggle={setMapCardOpen} />
          <div className="absolute inset-x-0 top-3 z-[1000] px-3">
            <FilterChips value={kindFilter} onChange={setKindFilter} />
          </div>
        </div>
      )}

      {bags && bags.length > 0 && !(view === 'map' && mapCardOpen) && (
        <button
          type="button"
          onClick={() => setView(view === 'list' ? 'map' : 'list')}
          className="fixed left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-kz-950 px-5 py-2.5 text-sm font-semibold text-white shadow-float transition active:scale-95 dark:bg-kz-400 dark:text-kz-950 bottom-[calc(4.5rem+env(safe-area-inset-bottom))]"
        >
          {view === 'list' ? <>🗺️ {t('home.map')}</> : <>📋 {t('home.list')}</>}
        </button>
      )}
    </>
  )
}
