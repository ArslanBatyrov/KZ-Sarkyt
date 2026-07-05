import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtMoney, fmtTime, isValidPhone, mapUrl, normalizePhone, qrUrl } from '../lib/util'
import { BagPhoto, ErrorNote, Loading } from '../components/ui'

function SuccessCard({ reservation }) {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
      <p className="text-4xl">🎉</p>
      <h2 className="mt-2 text-xl font-bold text-slate-900">{t('detail.success.title')}</h2>
      <p className="mt-1 text-sm text-slate-500">{t('detail.success.text')}</p>
      <p className="mt-4 text-xs uppercase tracking-wide text-slate-400">
        {t('detail.success.code')}
      </p>
      <p className="font-mono text-4xl font-bold tracking-widest text-kz-600">
        {reservation.confirmation_code}
      </p>
      <img
        src={qrUrl(reservation.confirmation_code)}
        alt={reservation.confirmation_code}
        className="mx-auto mt-3 h-40 w-40 rounded-lg border border-slate-200"
      />
      <p className="mt-3 text-xs text-slate-500">{t('detail.payNote')}</p>
      <Link
        to="/orders"
        className="mt-4 block rounded-xl bg-kz-600 py-3 font-semibold text-white"
      >
        {t('detail.success.toOrders')}
      </Link>
    </div>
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

  if (bag === undefined) return <Loading />
  if (bag === null) {
    return (
      <main className="p-4">
        <p className="py-10 text-center text-sm text-slate-500">{t('detail.notFound')}</p>
      </main>
    )
  }

  const soldOut = bag.quantity_available <= 0
  const expired = new Date(bag.pickup_window_end) <= new Date()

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

  return (
    <main className="p-4">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 text-sm font-medium text-kz-700"
      >
        ← {t('detail.back')}
      </button>

      {reservation ? (
        <SuccessCard reservation={reservation} />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <BagPhoto bag={bag} className="h-44 w-full" />
            <div className="space-y-4 p-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{bag.restaurant?.name}</h1>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-kz-600">
                    {fmtMoney(bag.price)} ₸
                  </span>
                  <span className="text-sm text-slate-400 line-through">
                    {t('bag.value', { sum: fmtMoney(bag.price * 3) })}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t('detail.about')}
                </h3>
                <p className="mt-1 text-sm text-slate-700">
                  {bag.description || t('detail.defaultDescription')}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t('detail.pickup')}
                </h3>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {t('detail.today')}, {fmtTime(bag.pickup_window_start)}–
                  {fmtTime(bag.pickup_window_end)}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {t('home.left', { n: bag.quantity_available })}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t('detail.address')}
                </h3>
                <p className="mt-1 text-sm text-slate-700">{bag.restaurant?.address}</p>
                {bag.restaurant?.lat && (
                  <a
                    href={mapUrl(bag.restaurant.lat, bag.restaurant.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-kz-700 underline"
                  >
                    📍 {t('detail.map')}
                  </a>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={onReserve} className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
            {soldOut || expired ? (
              <p className="py-2 text-center font-semibold text-slate-500">
                {expired ? t('detail.expired') : t('detail.soldout')}
              </p>
            ) : (
              <>
                <label className="block text-sm font-medium text-slate-700">
                  {t('detail.phone.label')}
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+7 7XX XXX XX XX"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-kz-500"
                    required
                  />
                </label>
                <p className="mt-1 text-xs text-slate-400">{t('detail.phone.help')}</p>
                <ErrorNote>{error}</ErrorNote>
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-3 w-full rounded-xl bg-kz-600 py-3.5 font-semibold text-white disabled:opacity-60"
                >
                  {busy ? t('detail.reserving') : t('detail.reserve', { price: fmtMoney(bag.price) })}
                </button>
                <p className="mt-2 text-center text-xs text-slate-400">{t('detail.payNote')}</p>
              </>
            )}
          </form>
        </>
      )}
    </main>
  )
}
