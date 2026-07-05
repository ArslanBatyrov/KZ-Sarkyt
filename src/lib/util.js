const pad = (n) => String(n).padStart(2, '0')

// Local (Aktau) date as YYYY-MM-DD — used as the `date` of a listing.
export function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function timeToIso(dateStr, hhmm) {
  return new Date(`${dateStr}T${hhmm}:00`).toISOString()
}

export function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

export function fmtDate(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  })
}

export function fmtMoney(n) {
  return Number(n).toLocaleString('ru-RU')
}

export function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random()}`
}

// Unambiguous alphabet: no 0/O, 1/I.
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function makeCode(len = 6) {
  let out = ''
  for (let i = 0; i < len; i++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return out
}

// Normalize KZ phone to +7XXXXXXXXXX.
export function normalizePhone(raw) {
  let s = String(raw || '').replace(/[\s()\-.]/g, '')
  if (/^8\d{10}$/.test(s)) s = `+7${s.slice(1)}`
  else if (/^7\d{10}$/.test(s)) s = `+${s}`
  return s
}

export function isValidPhone(raw) {
  return /^\+7\d{10}$/.test(normalizePhone(raw))
}

export function qrUrl(code) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(code)}`
}

export function mapUrl(lat, lng) {
  return `https://maps.google.com/?q=${lat},${lng}`
}
