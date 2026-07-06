import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { t } from '../i18n'
import { api, DEMO_MODE } from '../lib/api'
import { ErrorNote, GiftLogo } from '../components/ui'

export default function PartnerLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.getPartnerSession().then((s) => {
      if (s) navigate('/partner', { replace: true })
    })
  }, [navigate])

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api.partnerSignIn(email, password)
      navigate('/partner', { replace: true })
    } catch {
      setError(t('login.error'))
    } finally {
      setBusy(false)
    }
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none transition focus:border-kz-500 focus:ring-2 focus:ring-kz-500/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
      <div className="w-full max-w-sm">
        <form
          onSubmit={onSubmit}
          className="anim-fade-up rounded-2xl bg-white p-6 shadow-card dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-extrabold lowercase tracking-wide text-kz-600 dark:text-kz-300">
                {t('app.name')}
              </p>
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {t('login.title')}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t('login.subtitle')}
              </p>
            </div>
            <GiftLogo className="h-11 w-11 shrink-0" />
          </div>

          <label className="mt-5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('login.email')}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              className={inputClass}
              required
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('login.password')}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className={inputClass}
              required
            />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full rounded-xl bg-kz-600 py-3 font-semibold text-white transition hover:bg-kz-700 active:scale-[0.98] disabled:opacity-60 dark:bg-kz-500 dark:text-kz-950 dark:hover:bg-kz-400"
          >
            {busy ? t('login.loading') : t('login.submit')}
          </button>
          {DEMO_MODE && api.DEMO_CREDENTIALS && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
              {t('login.demoHint', {
                email: api.DEMO_CREDENTIALS.email,
                password: api.DEMO_CREDENTIALS.password,
              })}
            </p>
          )}
        </form>
        <Link
          to="/"
          className="mt-4 block text-center text-sm text-slate-500 dark:text-slate-400"
        >
          {t('login.toCustomer')}
        </Link>
      </div>
    </div>
  )
}
