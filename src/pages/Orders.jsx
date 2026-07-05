import { useEffect, useState } from 'react'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtDate, fmtMoney, fmtTime, isValidPhone, normalizePhone, qrUrl } from '../lib/util'
import { ErrorNote, Loading, StatusChip } from '../components/ui'

function OrderCard({ res }) {
  const bag = res.bag
  const active =
    res.status === 'reserved' && bag && new Date(bag.pickup_window_end) > new Date()
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">{bag?.restaurant?.name}</h3>
          <p className="text-xs text-slate-500">
            {bag && `${fmtDate(bag.date)}, ${fmtTime(bag.pickup_window_start)}–${fmtTime(bag.pickup_window_end)}`}
          </p>
        </div>
        <StatusChip status={res.status} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">{t('detail.success.code')}</p>
          <p className="font-mono text-2xl font-bold tracking-widest text-kz-600">
            {res.confirmation_code}
          </p>
          {bag && <p className="mt-1 text-sm text-slate-600">{fmtMoney(bag.price)} ₸</p>}
        </div>
        {active && (
          <img
            src={qrUrl(res.confirmation_code)}
            alt=""
            className="h-24 w-24 rounded-lg border border-slate-200"
          />
        )}
      </div>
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
      <h1 className="mb-4 text-2xl font-bold text-slate-900">{t('orders.title')}</h1>

      {!phone ? (
        <form onSubmit={onSubmitPhone} className="rounded-2xl bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium text-slate-700">
            {t('orders.phone.label')}
            <input
              type="tel"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="+7 7XX XXX XX XX"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-kz-500"
              required
            />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button
            type="submit"
            className="mt-3 w-full rounded-xl bg-kz-600 py-3 font-semibold text-white"
          >
            {t('orders.phone.button')}
          </button>
        </form>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="text-slate-500">{phone}</span>
            <button
              onClick={() => {
                localStorage.removeItem('afs_phone')
                setPhone('')
                setOrders(null)
                setInput('')
              }}
              className="font-medium text-kz-700"
            >
              {t('orders.changePhone')}
            </button>
          </div>
          <ErrorNote>{error}</ErrorNote>
          {!orders && !error && <Loading />}
          {orders && orders.length === 0 && (
            <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
              {t('orders.empty')}
            </p>
          )}
          <div className="space-y-3">
            {orders?.map((res) => (
              <OrderCard key={res.id} res={res} />
            ))}
          </div>
        </>
      )}
    </main>
  )
}
