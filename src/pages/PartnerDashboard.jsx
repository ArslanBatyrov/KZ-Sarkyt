import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '../i18n'
import { api } from '../lib/api'
import { fmtDate, fmtMoney, fmtTime, timeToIso, todayStr } from '../lib/util'
import { DemoBadge, ErrorNote, Skeleton, StatusChip, ThemeToggle } from '../components/ui'

const soldCount = (bag) => bag.quantity_total - bag.quantity_available

function AddBagForm({ onAdded }) {
  const [qty, setQty] = useState(3)
  const [price, setPrice] = useState(1500)
  const [start, setStart] = useState('20:00')
  const [end, setEnd] = useState('22:00')
  const [description, setDescription] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [error, setError] = useState(null)

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    setMsg(null)
    if (end <= start) {
      setError(t('form.timeInvalid'))
      return
    }
    setBusy(true)
    try {
      const today = todayStr()
      await api.createBag({
        quantity: Number(qty),
        price: Number(price),
        pickupStart: timeToIso(today, start),
        pickupEnd: timeToIso(today, end),
        description: description.trim(),
        photoUrl: photoUrl.trim(),
      })
      setMsg(t('dash.added'))
      setDescription('')
      onAdded()
    } catch {
      setError(t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const field =
    'mt-1 w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-kz-500 focus:ring-2 focus:ring-kz-500/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'

  return (
    <section className="rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900">
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('dash.addBag')}</h2>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t('dash.qty')}
            <input type="number" min="1" max="50" value={qty} onChange={(e) => setQty(e.target.value)} className={field} required />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t('dash.price')}
            <input type="number" min="100" step="50" value={price} onChange={(e) => setPrice(e.target.value)} className={field} required />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t('dash.windowStart')}
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={field} required />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t('dash.windowEnd')}
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={field} required />
          </label>
        </div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t('dash.description')}
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('dash.descriptionPlaceholder')}
            rows="2"
            className={field}
          />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t('dash.photo')}
          <input type="url" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://…" className={field} />
        </label>
        <ErrorNote>{error}</ErrorNote>
        {msg && <p className="text-sm font-medium text-kz-700 dark:text-kz-300">{msg}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-kz-600 py-2.5 font-semibold text-white transition hover:bg-kz-700 active:scale-[0.98] disabled:opacity-60 dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
        >
          {busy ? t('dash.submitting') : t('dash.submit')}
        </button>
      </form>
    </section>
  )
}

function RedeemBox({ onDone }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState(null) // { ok, text }
  const [busy, setBusy] = useState(false)

  async function redeem(e) {
    e.preventDefault()
    const clean = code.trim().toUpperCase()
    if (!clean) return
    setBusy(true)
    setResult(null)
    try {
      await api.markPickedUp(clean)
      setResult({ ok: true, text: t('dash.redeem.ok', { code: clean }) })
      setCode('')
      onDone()
    } catch (err) {
      setResult({
        ok: false,
        text: err.message === 'NOT_FOUND' ? t('dash.redeem.notFound') : t('errors.generic'),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900">
      <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t('dash.redeem.title')}</h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('dash.redeem.hint')}</p>
      <form onSubmit={redeem} className="mt-3 flex flex-wrap gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t('dash.redeem.placeholder')}
          className="w-full min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase tracking-widest outline-none transition focus:border-kz-500 focus:ring-2 focus:ring-kz-500/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={busy || !code.trim()}
          className="shrink-0 rounded-xl bg-kz-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-kz-700 active:scale-[0.98] disabled:opacity-50 dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
        >
          {t('dash.redeem.submit')}
        </button>
      </form>
      {result && (
        <p
          className={`mt-2 text-sm font-medium ${
            result.ok ? 'text-kz-700 dark:text-kz-300' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {result.text}
        </p>
      )}
    </section>
  )
}

export default function PartnerDashboard() {
  const navigate = useNavigate()
  const [restaurant, setRestaurant] = useState(null)
  const [bags, setBags] = useState(null)
  const [error, setError] = useState(null)
  const alive = useRef(true)

  const refresh = useCallback(() => {
    api
      .listMyBags()
      .then((data) => {
        if (alive.current) setBags(data)
      })
      .catch(() => {
        if (alive.current) setError(t('errors.generic'))
      })
  }, [])

  useEffect(() => {
    alive.current = true
    api.getPartnerSession().then(async (session) => {
      if (!session) {
        navigate('/partner/login', { replace: true })
        return
      }
      const r = await api.getMyRestaurant()
      if (!alive.current) return
      setRestaurant(r)
      refresh()
    })
    const timer = setInterval(refresh, 20000)
    return () => {
      alive.current = false
      clearInterval(timer)
    }
  }, [navigate, refresh])

  const today = todayStr()
  const todayBags = useMemo(() => (bags || []).filter((b) => b.date === today), [bags, today])
  const pastBags = useMemo(() => (bags || []).filter((b) => b.date !== today), [bags, today])
  const todayReservations = useMemo(
    () =>
      todayBags
        .flatMap((b) => (b.reservations || []).map((r) => ({ ...r, bag: b })))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [todayBags]
  )
  const stats = useMemo(() => {
    const all = bags || []
    const sold = all.reduce((s, b) => s + soldCount(b), 0)
    const pickedUp = all.reduce(
      (s, b) => s + (b.reservations || []).filter((r) => r.status === 'picked_up').length,
      0
    )
    const revenue = all.reduce((s, b) => s + soldCount(b) * b.price, 0)
    return { sold, pickedUp, revenue }
  }, [bags])

  async function logout() {
    await api.partnerSignOut()
    navigate('/partner/login', { replace: true })
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-100 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-kz-600 dark:text-kz-300">
              {t('dash.title')}
            </p>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {restaurant?.name || '…'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle variant="neutral" />
            <button
              onClick={logout}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
            >
              {t('dash.logout')} →
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <DemoBadge />
        <ErrorNote>{error}</ErrorNote>
        {!bags ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 space-y-4">
                <AddBagForm onAdded={refresh} />
                <RedeemBox onDone={refresh} />
              </div>

              <div className="min-w-0 space-y-4">
                <section className="rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900">
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    {t('dash.today')}
                  </h2>
                  {todayBags.length === 0 && (
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {t('dash.noneToday')}
                    </p>
                  )}
                  <div className="mt-2 space-y-2">
                    {todayBags.map((bag) => (
                      <div
                        key={bag.id}
                        className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {fmtMoney(bag.price)} ₸ · {fmtTime(bag.pickup_window_start)}–
                            {fmtTime(bag.pickup_window_end)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              bag.quantity_available > 0
                                ? 'bg-kz-100 text-kz-700 dark:bg-kz-950 dark:text-kz-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                            }`}
                          >
                            {t('dash.reservedOf', {
                              reserved: soldCount(bag),
                              total: bag.quantity_total,
                            })}
                          </span>
                        </div>
                        {bag.description && (
                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {bag.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900">
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    {t('dash.reservations')}
                  </h2>
                  {todayReservations.length === 0 && (
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {t('dash.noReservations')}
                    </p>
                  )}
                  <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                    {todayReservations.map((res) => (
                      <li key={res.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-bold tracking-widest text-slate-900 dark:text-slate-100">
                            {res.confirmation_code}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {fmtTime(res.created_at)} · {res.customer_phone} ·{' '}
                            {fmtMoney(res.bag.price)} ₸
                          </p>
                        </div>
                        {res.status === 'reserved' ? (
                          <button
                            onClick={() =>
                              api.markPickedUp(res.confirmation_code).then(refresh, refresh)
                            }
                            className="shrink-0 rounded-xl bg-kz-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-kz-700 active:scale-95 dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
                          >
                            {t('dash.markPickedUp')}
                          </button>
                        ) : (
                          <StatusChip status={res.status} />
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>

            <section className="rounded-2xl bg-white p-4 shadow-card dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                {t('dash.history')}
              </h2>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[
                  [t('dash.stat.sold'), stats.sold],
                  [t('dash.stat.pickedUp'), stats.pickedUp],
                  [t('dash.stat.revenue'), fmtMoney(stats.revenue)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800"
                  >
                    <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
              {pastBags.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  {t('dash.past.empty')}
                </p>
              ) : (
                <div className="mt-3 -mx-1 overflow-x-auto px-1">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      <th className="py-1 font-medium">{t('dash.past.date')}</th>
                      <th className="py-1 font-medium">{t('dash.past.price')}</th>
                      <th className="py-1 font-medium">{t('dash.past.sold')}</th>
                      <th className="py-1 font-medium">{t('dash.past.pickedUp')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pastBags.map((bag) => (
                      <tr
                        key={bag.id}
                        className="border-t border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                      >
                        <td className="py-1.5">{fmtDate(bag.date)}</td>
                        <td className="py-1.5">{fmtMoney(bag.price)}</td>
                        <td className="py-1.5">
                          {soldCount(bag)} / {bag.quantity_total}
                        </td>
                        <td className="py-1.5">
                          {(bag.reservations || []).filter((r) => r.status === 'picked_up').length}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
