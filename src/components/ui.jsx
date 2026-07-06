import { t } from '../i18n'
import { DEMO_MODE } from '../lib/api'
import { useTheme } from '../lib/theme'
import { toggleFavorite, useFavorites } from '../lib/favorites'

export function DemoBadge() {
  if (!DEMO_MODE) return null
  return (
    <div className="mb-3 rounded-xl bg-amber-100 px-3 py-2 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
      {t('demo.badge')}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function BagCardSkeleton({ stagger = 0 }) {
  return (
    <div
      className="anim-fade-up overflow-hidden rounded-2xl bg-white shadow-card dark:bg-slate-900"
      style={{ '--stagger': stagger }}
    >
      <Skeleton className="h-36 w-full rounded-none" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-6 w-full" />
      </div>
    </div>
  )
}

export function ListSkeleton({ count = 3 }) {
  return (
    <div className="space-y-3" aria-label={t('common.loading')}>
      {Array.from({ length: count }, (_, i) => (
        <BagCardSkeleton key={i} stagger={i} />
      ))}
    </div>
  )
}

export function Loading() {
  return <ListSkeleton />
}

export function ErrorNote({ children }) {
  if (!children) return null
  return <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{children}</p>
}

const STATUS_STYLES = {
  reserved: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  picked_up: 'bg-kz-100 text-kz-800 dark:bg-kz-950 dark:text-kz-300',
  no_show: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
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

// sarqyt gift logo — the treat you carry home from a celebration.
export function GiftLogo({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="13" y="29" width="38" height="24" rx="4.5" fill="#e8443a" />
      <rect x="10" y="21" width="44" height="11" rx="3.5" fill="#f2594f" />
      <rect x="28.4" y="21" width="7.2" height="32" fill="#fec50c" />
      <path d="M31 20.5c-4.5-8-14.5-8.5-13-2.2.9 3.9 7.4 4.3 13 2.2z" fill="#fec50c" />
      <path d="M33 20.5c4.5-8 14.5-8.5 13-2.2-.9 3.9-7.4 4.3-13 2.2z" fill="#fec50c" />
      <circle cx="32" cy="20" r="3" fill="#e0a800" />
      <path d="M53 9l1.1 2.9L57 13l-2.9 1.1L53 17l-1.1-2.9L49 13l2.9-1.1z" fill="#fff7ed" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

// variant="hero" sits on the teal gradient header; "neutral" on plain pages.
export function ThemeToggle({ variant = 'hero', className = '' }) {
  const [theme, toggle] = useTheme()
  const dark = theme === 'dark'
  const look =
    variant === 'hero'
      ? 'bg-white/15 text-white hover:bg-white/25'
      : 'bg-slate-100 text-slate-500 hover:text-slate-800 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t(dark ? 'theme.light' : 'theme.dark')}
      title={t(dark ? 'theme.light' : 'theme.dark')}
      className={`rounded-full p-2 transition active:scale-90 ${look} ${className}`}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

// Heart button used inside card <Link>s — preventDefault keeps the tap from
// navigating, stopPropagation keeps it from selecting the map card.
export function FavButton({ restaurantId, className = '' }) {
  const favorites = useFavorites()
  if (!restaurantId) return null
  const active = favorites.has(restaurantId)
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={t(active ? 'fav.remove' : 'fav.add')}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleFavorite(restaurantId)
      }}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-card backdrop-blur transition active:scale-90 dark:bg-slate-900/80 ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`h-5 w-5 transition ${
          active ? 'fill-rose-500 stroke-rose-500' : 'fill-none stroke-slate-400 dark:stroke-slate-500'
        }`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 21C7 16.5 3 13.3 3 9.3 3 6.4 5.2 4 8 4c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.4 5 5.3 0 4-4 7.2-9 11.7z" />
      </svg>
    </button>
  )
}
