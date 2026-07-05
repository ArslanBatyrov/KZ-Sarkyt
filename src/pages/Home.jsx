import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtMoney, fmtTime } from '../lib/util'
import { BagPhoto, DemoBadge, ErrorNote, Loading } from '../components/ui'
import BagsMap from '../components/BagsMap.jsx'

// Minimal golden sun in the Kazakh palette — matches the app icon.
function FlagSun({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="11" fill="#fec50c" />
      <g stroke="#fec50c" strokeWidth="5" strokeLinecap="round">
        <line x1="32" y1="7.75" x2="32" y2="14.25" />
        <line x1="32" y1="49.75" x2="32" y2="56.25" />
        <line x1="7.75" y1="32" x2="14.25" y2="32" />
        <line x1="49.75" y1="32" x2="56.25" y2="32" />
        <line x1="14.85" y1="14.85" x2="19.45" y2="19.45" />
        <line x1="44.55" y1="44.55" x2="49.15" y2="49.15" />
        <line x1="44.55" y1="19.45" x2="49.15" y2="14.85" />
        <line x1="14.85" y1="49.15" x2="19.45" y2="44.55" />
      </g>
    </svg>
  )
}

function BagCard({ bag }) {
  return (
    <Link
      to={`/bag/${bag.id}`}
      className="block overflow-hidden rounded-2xl bg-white shadow-sm transition active:scale-[0.99]"
    >
      <div className="relative">
        <BagPhoto bag={bag} className="h-36 w-full" />
        <span className="absolute right-2 top-2 rounded-full bg-sun-400/95 px-2.5 py-1 text-xs font-semibold text-kz-950 shadow">
          {t('home.left', { n: bag.quantity_available })}
        </span>
      </div>
      <div className="space-y-1 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="truncate font-semibold text-slate-900">{bag.restaurant?.name}</h2>
          <span className="shrink-0 text-lg font-bold text-kz-600">
            {fmtMoney(bag.price)} ₸
          </span>
        </div>
        <p className="truncate text-xs text-slate-500">{bag.restaurant?.address}</p>
        <div className="flex items-center justify-between pt-1 text-xs">
          <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">
            🕐 {t('bag.pickup', {
              start: fmtTime(bag.pickup_window_start),
              end: fmtTime(bag.pickup_window_end),
            })}
          </span>
          <span className="text-slate-400 line-through">
            {t('bag.value', { sum: fmtMoney(bag.price * 3) })}
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function Home() {
  const [bags, setBags] = useState(null)
  const [error, setError] = useState(null)
  const [view, setView] = useState('list') // 'list' | 'map'
  const [mapCardOpen, setMapCardOpen] = useState(false)

  useEffect(() => {
    api
      .listAvailableBags()
      .then(setBags)
      .catch(() => setError(t('errors.generic')))
  }, [])

  return (
    <>
      {view === 'list' && (
        <main className="p-4">
          <header className="mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-kz-700 via-kz-600 to-kz-500 p-4 text-white shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-sun-400">
                  {t('app.name')}
                </p>
                <h1 className="mt-0.5 text-2xl font-bold">{t('home.title')}</h1>
                <p className="mt-1 text-sm text-kz-100">{t('home.subtitle')}</p>
              </div>
              <FlagSun className="h-14 w-14 shrink-0" />
            </div>
          </header>
          <DemoBadge />
          <ErrorNote>{error}</ErrorNote>
          {!bags && !error && <Loading />}
          {bags && bags.length === 0 && (
            <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
              <p className="text-3xl">🌙</p>
              <h2 className="mt-2 font-semibold text-slate-800">{t('home.empty.title')}</h2>
              <p className="mt-1 text-sm text-slate-500">{t('home.empty.text')}</p>
            </div>
          )}
          <div className="space-y-3">
            {bags?.map((bag) => (
              <BagCard key={bag.id} bag={bag} />
            ))}
          </div>
        </main>
      )}

      {view === 'map' && (
        <div className="fixed inset-x-0 top-0 bottom-14 z-0 mx-auto max-w-md">
          <BagsMap bags={bags || []} onCardToggle={setMapCardOpen} />
        </div>
      )}

      {bags && bags.length > 0 && !(view === 'map' && mapCardOpen) && (
        <button
          type="button"
          onClick={() => setView(view === 'list' ? 'map' : 'list')}
          className="fixed bottom-[72px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-kz-950 px-5 py-2.5 text-sm font-semibold text-white shadow-xl transition active:scale-95"
        >
          {view === 'list' ? <>🗺️ {t('home.map')}</> : <>📋 {t('home.list')}</>}
        </button>
      )}
    </>
  )
}
