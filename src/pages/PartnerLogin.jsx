import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { t } from '../i18n'
import { api, DEMO_MODE } from '../lib/api'
import { ErrorNote } from '../components/ui'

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

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm">
        <form onSubmit={onSubmit} className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-kz-600">
            {t('app.name')}
          </p>
          <h1 className="text-xl font-bold text-slate-900">{t('login.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('login.subtitle')}</p>

          <label className="mt-5 block text-sm font-medium text-slate-700">
            {t('login.email')}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-kz-500"
              required
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-slate-700">
            {t('login.password')}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-kz-500"
              required
            />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full rounded-xl bg-kz-600 py-3 font-semibold text-white disabled:opacity-60"
          >
            {busy ? t('login.loading') : t('login.submit')}
          </button>
          {DEMO_MODE && api.DEMO_CREDENTIALS && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {t('login.demoHint', {
                email: api.DEMO_CREDENTIALS.email,
                password: api.DEMO_CREDENTIALS.password,
              })}
            </p>
          )}
        </form>
        <Link to="/" className="mt-4 block text-center text-sm text-slate-500">
          {t('login.toCustomer')}
        </Link>
      </div>
    </div>
  )
}
