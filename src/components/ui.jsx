import { t } from '../i18n'
import { DEMO_MODE } from '../lib/api'

export function DemoBadge() {
  if (!DEMO_MODE) return null
  return (
    <div className="mb-3 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-800">
      {t('demo.badge')}
    </div>
  )
}

export function Loading() {
  return <p className="py-10 text-center text-sm text-slate-400">{t('common.loading')}</p>
}

export function ErrorNote({ children }) {
  if (!children) return null
  return <p className="mt-2 text-sm text-rose-600">{children}</p>
}

const STATUS_STYLES = {
  reserved: 'bg-amber-100 text-amber-800',
  picked_up: 'bg-kz-100 text-kz-800',
  no_show: 'bg-slate-200 text-slate-600',
}

export function StatusChip({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || STATUS_STYLES.no_show
      }`}
    >
      {t(`orders.status.${status}`)}
    </span>
  )
}

export function BagPhoto({ bag, className }) {
  if (bag.photo_url) {
    return (
      <img
        src={bag.photo_url}
        alt=""
        loading="lazy"
        className={`${className} object-cover`}
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
    )
  }
  return (
    <div
      className={`${className} flex items-center justify-center bg-gradient-to-br from-kz-500 to-kz-700 text-5xl`}
    >
      🥡
    </div>
  )
}
