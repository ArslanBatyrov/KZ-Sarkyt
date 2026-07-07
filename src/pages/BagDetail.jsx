import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtMoney, fmtTime, isValidPhone, mapUrl, normalizePhone, qrUrl } from '../lib/util'
import { haversineKm, travelTimes, useLazyGeolocation } from '../lib/geo'
import { destinationUrl, directionsUrl } from '../lib/routing'
import { BagPhoto, ErrorNote, FavButton, Skeleton } from '../components/ui'

function SuccessCard({ reservation }) {
  return (
    <div className="anim-fade-up rounded-2xl bg-white p-6 text-center shadow-card dark:bg-slate-900">
      <p className="text-4xl">🎉</p>
      <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-slate-100">
        {t('detail.success.title')}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('detail.success.text')}</p>
      <p className="mt-4 text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
        {t('detail.success.code')}
      </p>
      <p className="font-mono text-4xl font-bold tracking-widest text-kz-600 dark:text-kz-300">
        {reservation.confirmation_code}
      </p>
      {/* White backing keeps the QR scannable in dark mode */}
      <div className="mx-auto mt-3 w-fit rounded-xl bg-white p-2 ring-1 ring-slate-200 dark:ring-slate-700">
        <img
          src={qrUrl(reservation.confirmation_code)}
          alt={reservation.confirmation_code}
          className="h-40 w-40"
        />
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('detail.payNote')}</p>
      <Link
        to="/orders"
        className="mt-4 block rounded-xl bg-kz-600 py-3 font-semibold text-white transition hover:bg-kz-700 active:scale-[0.98] dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
      >
        {t('detail.success.toOrders')}
      </Link>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-card dark:bg-slate-900">
      <Skeleton className="h-44 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  )
}

// 🚶🚲🚗🚌 chips. Tapping opens the 2GIS route for that trip — the detail page
// has no map of its own to draw on. Times appear once the location is known;
// without it (denied or insecure origin) the chips still route via 2GIS.
function GetThere({ restaurant }) {
  const { pos, status, request } = useLazyGeolocation()
  if (typeof restaurant?.lat !== 'number') return null

  const dest = [restaurant.lat, restaurant.lng]
  const times = pos ? travelTimes(haversineKm(pos, dest)) : null
  const href = pos ? directionsUrl(pos, dest) : destinationUrl(dest)
  const modes = [
    ['walk', '🚶'],
    ['bike', '🚲'],
    ['car', '🚗'],
    ['bus', '🚌'],
  ]
  return (
    <>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {modes.map(([id, emoji]) => (
          <a
            key={id}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center gap-0.5 rounded-xl bg-slate-100 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span className="text-lg leading-none">{emoji}</span>
            <span className="leading-none">
              {times ? t('route.min', { n: times[id] }) : t(`mode.${id}`)}
            </span>
          </a>
        ))}
      </div>
      {!pos && status !== 'denied' && (
        <button
          type="button"
          onClick={request}
          className="mt-2 text-xs font-medium text-kz-700 underline dark:text-kz-300"
        >
          {status === 'pending' ? '…' : `📍 ${t('route.showTimes')}`}
        </button>
      )}
    </>
  )
}

export default function BagDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [bag, setBag] = useState(undefined) // undefined = loading, null = not found
  const [phone, setPhone] = useState(() => localStorage.getItem('afs_phone') || '')
  const [reservation, setReservation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const loadBag = () => api.getBag(id).then(setBag).catch(() => setBag(null))
  useEffect(() => {
    loadBag()
  }, [id])

  if (bag === undefined) {
    return (
      <main className="p-4">
        <DetailSkeleton />
      </main>
    )
  }
  if (bag === null) {
    return (
      <main className="p-4">
        <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('detail.notFound')}
        </p>
      </main>
    )
  }

  const soldOut = bag.quantity_available <= 0
  const expired = new Date(bag.pickup_window_end) <= new Date()
  const value = bag.price * 3
  const pct = Math.round((1 - bag.price / value) * 100)

  async function onReserve(e) {
    e.preventDefault()
    setError(null)
    if (!isValidPhone(phone)) {
      setError(t('detail.phoneInvalid'))
      return
    }
    const normalized = normalizePhone(phone)
    setBusy(true)
    try {
      const res = await api.reserveBag(bag.id, normalized)
      localStorage.setItem('afs_phone', normalized)
      setReservation(res)
    } catch (err) {
      setError(err.message === 'SOLD_OUT' ? t('detail.error.soldout') : t('errors.generic'))
      loadBag()
    } finally {
      setBusy(false)
    }
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none transition focus:border-kz-500 focus:ring-2 focus:ring-kz-500/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'

  return (
    <main className="p-4">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 text-sm font-medium text-kz-700 dark:text-kz-300"
      >
        ← {t('detail.back')}
      </button>

      {reservation ? (
        <SuccessCard reservation={reservation} />
      ) : (
        <>
          <div className="anim-fade-up overflow-hidden rounded-2xl bg-white shadow-card dark:bg-slate-900">
            <div className="relative">
              <BagPhoto bag={bag} className="h-44 w-full" />
              <FavButton restaurantId={bag.restaurant?.id} className="absolute right-3 top-3" />
            </div>
            <div className="space-y-4 p-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {bag.restaurant?.name}
                </h1>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-kz-600 dark:text-kz-300">
                    {fmtMoney(bag.price)} ₸
                  </span>
                  <span className="text-sm text-slate-400 line-through dark:text-slate-500">
                    {t('bag.value', { sum: fmtMoney(value) })}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-600 dark:bg-rose-900/40 dark:text-rose-300">
                    {t('bag.save', { pct })}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {t('detail.about')}
                </h3>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {bag.description || t('detail.defaultDescription')}
                </p>
                <p className="mt-2 rounded-xl bg-sun-50 px-3 py-2 text-xs text-sun-800 dark:bg-sun-800/20 dark:text-sun-300">
                  {t('detail.surpriseNote')}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {t('detail.pickup')}
                </h3>
                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {t('detail.today')}, {fmtTime(bag.pickup_window_start)}–
                  {fmtTime(bag.pickup_window_end)}
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {t('home.left', { n: bag.quantity_available })}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {t('detail.address')}
                </h3>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {bag.restaurant?.address}
                </p>
                {bag.restaurant?.lat && (
                  <a
                    href={mapUrl(bag.restaurant.lat, bag.restaurant.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-kz-700 underline dark:text-kz-300"
                  >
                    📍 {t('detail.map')}
                  </a>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {t('detail.getThere')}
                </h3>
                <GetThere restaurant={bag.restaurant} />
              </div>
            </div>
          </div>

          <form
            onSubmit={onReserve}
            style={{ '--stagger': 1 }}
            className="anim-fade-up mt-4 rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900"
          >
            {soldOut || expired ? (
              <p className="py-2 text-center font-semibold text-slate-500 dark:text-slate-400">
                {expired ? t('detail.expired') : t('detail.soldout')}
              </p>
            ) : (
              <>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('detail.phone.label')}
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+7 7XX XXX XX XX"
                    className={inputClass}
                    required
                  />
                </label>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  {t('detail.phone.help')}
                </p>
                <ErrorNote>{error}</ErrorNote>
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-3 w-full rounded-xl bg-kz-600 py-3.5 font-semibold text-white transition hover:bg-kz-700 active:scale-[0.98] disabled:opacity-60 dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
                >
                  {busy ? t('detail.reserving') : t('detail.reserve', { price: fmtMoney(bag.price) })}
                </button>
                <p className="mt-2 text-center text-xs text-slate-400 dark:text-slate-500">
                  {t('detail.payNote')}
                </p>
              </>
            )}
          </form>
        </>
      )}
    </main>
  )
}
