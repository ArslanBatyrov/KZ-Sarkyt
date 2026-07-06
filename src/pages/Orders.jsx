import { useEffect, useState } from 'react'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtDate, fmtMoney, fmtTime, isValidPhone, normalizePhone, qrUrl } from '../lib/util'
import { ErrorNote, Skeleton, StatusChip } from '../components/ui'

function OrderCard({ res, index }) {
  const bag = res.bag
  const active =
    res.status === 'reserved' && bag && new Date(bag.pickup_window_end) > new Date()
  return (
    <div
      style={{ '--stagger': Math.min(index, 8) }}
      className="anim-fade-up rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            {bag?.restaurant?.name}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {bag && `${fmtDate(bag.date)}, ${fmtTime(bag.pickup_window_start)}–${fmtTime(bag.pickup_window_end)}`}
          </p>
        </div>
        <StatusChip status={res.status} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400 dark:text-slate-500">{t('detail.success.code')}</p>
          <p className="font-mono text-2xl font-bold tracking-widest text-kz-600 dark:text-kz-300">
            {res.confirmation_code}
          </p>
          {bag && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {fmtMoney(bag.price)} ₸
            </p>
          )}
        </div>
        {active && (
          <div className="rounded-xl bg-white p-1 ring-1 ring-slate-200 dark:ring-slate-700">
            <img src={qrUrl(res.confirmation_code)} alt="" className="h-24 w-24" />
          </div>
        )}
      </div>
    </div>
  )
}

function OrdersSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{ '--stagger': i }}
          className="anim-fade-up space-y-3 rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900"
        >
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-8 w-1/3" />
        </div>
      ))}
    </div>
  )
}

export default function Orders() {
  const [phone, setPhone] = useState(() => localStorage.getItem('afs_phone') || '')
  const [input, setInput] = useState('')
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!phone) return
    setOrders(null)
    api
      .getMyReservations(phone)
      .then(setOrders)
      .catch(() => setError(t('errors.generic')))
  }, [phone])

  function onSubmitPhone(e) {
    e.preventDefault()
    setError(null)
    if (!isValidPhone(input)) {
      setError(t('detail.phoneInvalid'))
      return
    }
    const normalized = normalizePhone(input)
    localStorage.setItem('afs_phone', normalized)
    setPhone(normalized)
  }

  return (
    <main className="p-4">
      <h1 className="mb-4 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
        {t('orders.title')}
      </h1>

      {!phone ? (
        <form
          onSubmit={onSubmitPhone}
          className="anim-fade-up rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900"
        >
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('orders.phone.label')}
            <input
              type="tel"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="+7 7XX XXX XX XX"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none transition focus:border-kz-500 focus:ring-2 focus:ring-kz-500/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              required
            />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button
            type="submit"
            className="mt-3 w-full rounded-xl bg-kz-600 py-3 font-semibold text-white transition hover:bg-kz-700 active:scale-[0.98] dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
          >
            {t('orders.phone.button')}
          </button>
        </form>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">{phone}</span>
            <button
              onClick={() => {
                localStorage.removeItem('afs_phone')
                setPhone('')
                setOrders(null)
                setInput('')
              }}
              className="font-medium text-kz-700 dark:text-kz-300"
            >
              {t('orders.changePhone')}
            </button>
          </div>
          <ErrorNote>{error}</ErrorNote>
          {!orders && !error && <OrdersSkeleton />}
          {orders && orders.length === 0 && (
            <p className="anim-fade-up rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow-card dark:bg-slate-900 dark:text-slate-400">
              {t('orders.empty')}
            </p>
          )}
          <div className="space-y-3">
            {orders?.map((res, i) => (
              <OrderCard key={res.id} res={res} index={i} />
            ))}
          </div>
        </>
      )}
    </main>
  )
}
