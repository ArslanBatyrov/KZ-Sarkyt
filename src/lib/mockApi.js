// Local demo backend with the same interface as supabaseApi.js.
// Everything lives in localStorage. Seeded with real Aktau venues —
// names, coordinates and addresses come from OpenStreetMap (© OSM contributors, ODbL).
// Active whenever VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set.
import { uid, makeCode, todayStr } from './util'

const DB_KEY = 'afs_db_v6' // v6: Топ-Стоп matched to its 2GIS listing (магазин кулинарии, 7А мкр, 9/1)
const SESSION_KEY = 'afs_partner_session'

const SEED_RESTAURANTS = [
  { id: 'r-coffee-boom', name: 'Coffee BOOM', address: '14-й микрорайон, 58, Актау', lat: 43.65831, lng: 51.14432, kind: 'coffee' },
  { id: 'r-coffee-river', name: 'COFFEE RIVER', address: '16-й микрорайон, 14/1, Актау', lat: 43.66916, lng: 51.15639, kind: 'coffee' },
  { id: 'r-travelers-coffee', name: 'Traveler’s Coffee', address: 'Актау', lat: 43.65814, lng: 51.14444, kind: 'coffee' },
  { id: 'r-blur-specialty-coffee', name: 'Blur Specialty Coffee', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64235, lng: 51.1617, kind: 'coffee' },
  { id: 'r-top-stop', name: 'Топ-Стоп', address: 'микрорайон 7А, 9/1, Актау', lat: 43.643122, lng: 51.152279, kind: 'cafe' },
  { id: 'r-coffee-like', name: 'Coffee Like', address: 'Актау', lat: 43.67379, lng: 51.17763, kind: 'coffee' },
  { id: 'r-global-coffee', name: 'Global Coffee', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64033, lng: 51.16481, kind: 'coffee' },
  { id: 'r-zebra-coffee', name: 'Zebra Coffee', address: 'Приморский бульвар, Актау', lat: 43.6398, lng: 51.15483, kind: 'coffee' },
  { id: 'r-coffee-corner', name: 'Coffee Corner', address: 'улица Нефтянников, Актау', lat: 43.64037, lng: 51.15558, kind: 'coffee' },
  { id: 'r-bulka', name: 'Bulka', address: 'улица Нефтянников, Актау', lat: 43.64031, lng: 51.1557, kind: 'bakery' },
  { id: 'r-famous-bakery', name: 'Famous Bakery', address: 'Приморский бульвар, Актау', lat: 43.63664, lng: 51.15663, kind: 'bakery' },
  { id: 'r-тандырная-пекарня', name: 'Тандырная пекарня', address: 'Толкын микрорайон, Актау', lat: 43.6777, lng: 51.17203, kind: 'bakery' },
  { id: 'r-печка-лавочка-свежая-выпечка', name: 'Печка лавочка (свежая выпечка)', address: 'проспект президента Республики Казахстан, 12, Актау', lat: 43.64645, lng: 51.15763, kind: 'bakery' },
  { id: 'r-bahandi', name: 'Bahandi', address: '7-й микрорайон, Актау', lat: 43.64538, lng: 51.15864, kind: 'fastfood' },
  { id: 'r-salam-bro', name: 'Salam Bro', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64577, lng: 51.15825, kind: 'fastfood' },
  { id: 'r-dodo-pizza', name: 'Dodo Pizza', address: 'проспект президента Республики Казахстан, Актау', lat: 43.63772, lng: 51.16729, kind: 'fastfood' },
  { id: 'r-kfc', name: 'KFC', address: 'Актау', lat: 43.67348, lng: 51.17776, kind: 'fastfood' },
  { id: 'r-burger-king', name: 'Burger King', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64787, lng: 51.15624, kind: 'fastfood' },
  { id: 'r-qazaq-ramen', name: 'Qazaq Ramen', address: 'проспект президента Республики Казахстан, Актау', lat: 43.65103, lng: 51.15307, kind: 'fastfood' },
  { id: 'r-little-tokyo', name: 'Little Tokyo', address: '7-й микрорайон, Актау', lat: 43.64525, lng: 51.15367, kind: 'fastfood' },
  { id: 'r-doneretto', name: 'Doneretto', address: 'Приморский бульвар, Актау', lat: 43.64219, lng: 51.15324, kind: 'fastfood' },
  { id: 'r-nexxio-pizza', name: 'Nexxio Pizza', address: '9-й микрорайон, Актау', lat: 43.64755, lng: 51.15504, kind: 'fastfood' },
  { id: 'r-rodnoi-burger', name: 'Rodnoi Burger', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64586, lng: 51.15816, kind: 'fastfood' },
  { id: 'r-бархан', name: 'Бархан', address: '12-й микрорайон, Актау', lat: 43.65889, lng: 51.15376, kind: 'fastfood' },
  { id: 'r-almaty-лагман-no-1', name: 'Almaty Лагман No. 1', address: 'Приморский бульвар, Актау', lat: 43.64127, lng: 51.15366, kind: 'fastfood' },
  { id: 'r-24-food-house', name: '24 Food House', address: 'Приморский бульвар, Актау', lat: 43.64117, lng: 51.15378, kind: 'fastfood' },
  { id: 'r-shanyraq', name: 'Shanyraq', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64653, lng: 51.15753, kind: 'fastfood' },
  { id: 'r-tbiliso', name: 'Tbiliso', address: 'улица Нефтянников, Актау', lat: 43.6412, lng: 51.1587, kind: 'restaurant' },
  { id: 'r-merhaba', name: 'Merhaba', address: '16-й микрорайон, 6, Актау', lat: 43.66653, lng: 51.1556, kind: 'restaurant' },
  { id: 'r-чайхана-1', name: 'Чайхана №1', address: '19-й микрорайон, 43, Актау', lat: 43.67544, lng: 51.15301, kind: 'restaurant' },
  { id: 'r-актау-плов-центр', name: 'Актау Плов Центр', address: 'Приморский бульвар, Актау', lat: 43.63926, lng: 51.15617, kind: 'restaurant' },
  { id: 'r-zird', name: 'Zird', address: 'Актау', lat: 43.65334, lng: 51.15334, kind: 'restaurant' },
  { id: 'r-masari', name: 'Masari', address: 'Приморский бульвар, Актау', lat: 43.64184, lng: 51.15344, kind: 'restaurant' },
  { id: 'r-дареджани', name: 'Дареджани', address: 'Актау', lat: 43.66195, lng: 51.14629, kind: 'restaurant' },
  { id: 'r-morocco', name: 'Morocco', address: '16-й микрорайон, Актау', lat: 43.66927, lng: 51.1561, kind: 'restaurant' },
  { id: 'r-lanzhou', name: 'Lanzhou', address: 'проспект президента Республики Казахстан, Актау', lat: 43.63612, lng: 51.16892, kind: 'restaurant' },
  { id: 'r-ассорти', name: 'Ассорти', address: '5А микрорайон, Актау', lat: 43.63759, lng: 51.1547, kind: 'restaurant' },
  { id: 'r-теремок', name: 'Теремок', address: '15-й микрорайон, 62, Актау', lat: 43.6606, lng: 51.1407, kind: 'restaurant' },
  { id: 'r-адмирал', name: 'Адмирал', address: '14-й микрорайон, Актау', lat: 43.65163, lng: 51.14392, kind: 'restaurant' },
  { id: 'r-синоптик', name: 'Синоптик', address: 'Приморский бульвар, Актау', lat: 43.64642, lng: 51.14684, kind: 'restaurant' },
  { id: 'r-dolphins', name: 'Dolphins', address: 'Актау', lat: 43.64739, lng: 51.15088, kind: 'restaurant' },
  { id: 'r-маракеш', name: 'Маракеш', address: '1-й микрорайон, Актау', lat: 43.62862, lng: 51.18703, kind: 'restaurant' },
  { id: 'r-кишлак', name: 'Кишлак', address: '14-й микрорайон, Актау', lat: 43.65554, lng: 51.14578, kind: 'restaurant' },
  { id: 'r-космос', name: 'Космос', address: 'Строительная улица, Актау', lat: 43.63478, lng: 51.17653, kind: 'restaurant' },
  { id: 'r-жетысу', name: 'Жетысу', address: 'Строительная улица, Актау', lat: 43.62899, lng: 51.16571, kind: 'restaurant' },
  { id: 'r-tandir-house', name: 'Tandir House', address: 'проспект президента Республики Казахстан, Актау', lat: 43.64096, lng: 51.16416, kind: 'restaurant' },
  { id: 'r-istanbul', name: 'Istanbul', address: '7-й микрорайон, 1/3, Актау', lat: 43.6423, lng: 51.15392, kind: 'cafe' },
  { id: 'r-хива', name: 'Хива', address: 'микрорайон 6А, Актау', lat: 43.64331, lng: 51.17719, kind: 'cafe' },
  { id: 'r-saya-sushi', name: 'Saya sushi', address: '12-й микрорайон, Актау', lat: 43.66155, lng: 51.1473, kind: 'restaurant' },
  { id: 'r-tongal-house', name: 'Tongal house', address: '8-й микрорайон, 39А, Актау', lat: 43.64431, lng: 51.161, kind: 'restaurant' },
  { id: 'r-шашлык-маркет', name: 'Шашлык маркет', address: '5-й микрорайон, 38/2, Актау', lat: 43.63868, lng: 51.15929, kind: 'fastfood' },
  { id: 'r-махалля', name: 'Махалля', address: '7-й микрорайон, 50/1, Актау', lat: 43.64313, lng: 51.15445, kind: 'restaurant' },
  { id: 'r-керуен', name: 'Керуен', address: '29-й микрорайон, Актау', lat: 43.67271, lng: 51.17411, kind: 'restaurant' },
  { id: 'r-palazzo', name: 'Palazzo', address: 'Актау', lat: 43.66845, lng: 51.17157, kind: 'restaurant' },
  { id: 'r-чайхана-taryn', name: 'Чайхана Taryn', address: '19-й микрорайон, 8/4, Актау', lat: 43.67453, lng: 51.15794, kind: 'restaurant' },
]

// Demo partner logins are attached to three of the real venues.
const SEED_ACCOUNTS = [
  { email: 'coffeeboom@demo.kz', password: 'demo123', restaurant_id: 'r-coffee-boom' },
  { email: 'bulka@demo.kz', password: 'demo123', restaurant_id: 'r-bulka' },
  { email: 'tbiliso@demo.kz', password: 'demo123', restaurant_id: 'r-tbiliso' },
]

// Deterministic per-venue variety (stable across reloads).
function hash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

const KIND_META = {
  coffee: {
    base: 900,
    description: 'Сюрприз-бокс кофейни: десерты, сэндвичи и выпечка с витрины.',
    photo: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=70',
  },
  bakery: {
    base: 600,
    description: 'Свежая выпечка вечерней смены: лепёшки, самса, булочки.',
    photo: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=70',
  },
  fastfood: {
    base: 900,
    description: 'Сюрприз-бокс: бургеры, донеры или комбо — что осталось к закрытию.',
    photo: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=70',
  },
  cafe: {
    base: 1100,
    description: 'Сюрприз-бокс из дневного меню кафе — горячее, салаты или десерты.',
    photo: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800&q=70',
  },
  restaurant: {
    base: 1500,
    description: 'Горячее и салаты из меню ресторана — состав зависит от остатков дня.',
    photo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=70',
  },
}

const PHOTO_BY_NAME = [
  [/pizza|пицц/i, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=70'],
  [/sushi|tokyo|masari/i, 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800&q=70'],
]

function bagMetaFor(r) {
  const meta = KIND_META[r.kind] || KIND_META.restaurant
  let photo = meta.photo
  for (const [re, url] of PHOTO_BY_NAME) if (re.test(r.name)) photo = url
  return {
    price: meta.base + (hash(r.id) % 4) * 100,
    description: meta.description,
    photo_url: photo,
    quantity: 2 + (hash(r.id) % 4),
  }
}

function load() {
  let db
  try {
    db = JSON.parse(localStorage.getItem(DB_KEY))
  } catch {
    db = null
  }
  if (!db || !Array.isArray(db.restaurants)) {
    db = { restaurants: SEED_RESTAURANTS, accounts: SEED_ACCOUNTS, bags: [], reservations: [] }
  }
  ensureTodayBags(db)
  save(db)
  return db
}

function save(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

// Venues that must be on the map every day, regardless of the day-off lottery.
const ALWAYS_LISTED = new Set(['r-top-stop'])

// Keep the demo alive on any day: most venues get a bag "today" with an open
// pickup window. About a quarter take the day off (varies by date) so the map
// changes day to day; venues with demo partner logins always list.
function ensureTodayBags(db) {
  const today = todayStr()
  const now = new Date()
  const partnerIds = new Set(db.accounts.map((a) => a.restaurant_id))
  for (const id of ALWAYS_LISTED) partnerIds.add(id)
  for (const r of db.restaurants) {
    if (db.bags.some((b) => b.restaurant_id === r.id && b.date === today)) continue
    const h = hash(r.id + today)
    if (!partnerIds.has(r.id) && h % 4 === 0) continue
    const meta = bagMetaFor(r)
    const start = new Date(now.getTime() + (30 + (h % 4) * 15) * 60 * 1000)
    const end = new Date(now.getTime() + (3 + (h % 3)) * 60 * 60 * 1000)
    db.bags.push({
      id: uid(),
      restaurant_id: r.id,
      date: today,
      price: meta.price,
      quantity_total: meta.quantity,
      quantity_available: meta.quantity,
      pickup_window_start: start.toISOString(),
      pickup_window_end: end.toISOString(),
      description: meta.description,
      photo_url: meta.photo_url,
      created_at: now.toISOString(),
    })
  }
}

const withRestaurant = (db, bag) => ({
  ...bag,
  restaurant: db.restaurants.find((r) => r.id === bag.restaurant_id) || null,
})

// --- Customer ---

export async function listAvailableBags() {
  const db = load()
  const today = todayStr()
  const now = new Date().toISOString()
  return db.bags
    .filter((b) => b.date === today && b.quantity_available > 0 && b.pickup_window_end > now)
    .sort((a, b) => a.pickup_window_start.localeCompare(b.pickup_window_start))
    .map((b) => withRestaurant(db, b))
}

export async function getBag(id) {
  const db = load()
  const bag = db.bags.find((b) => b.id === id)
  return bag ? withRestaurant(db, bag) : null
}

export async function reserveBag(bagId, phone) {
  const db = load()
  const bag = db.bags.find((b) => b.id === bagId)
  if (!bag || bag.quantity_available <= 0 || bag.pickup_window_end <= new Date().toISOString()) {
    throw new Error('SOLD_OUT')
  }
  bag.quantity_available -= 1
  const reservation = {
    id: uid(),
    bag_id: bagId,
    customer_phone: phone,
    confirmation_code: makeCode(),
    status: 'reserved',
    created_at: new Date().toISOString(),
  }
  db.reservations.push(reservation)
  save(db)
  return reservation
}

export async function getMyReservations(phone) {
  const db = load()
  return db.reservations
    .filter((r) => r.customer_phone === phone)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => {
      const bag = db.bags.find((b) => b.id === r.bag_id)
      return { ...r, bag: bag ? withRestaurant(db, bag) : null }
    })
}

// --- Partner ---

export async function partnerSignIn(email, password) {
  const db = load()
  const acc = db.accounts.find(
    (a) => a.email.toLowerCase() === String(email).trim().toLowerCase() && a.password === password
  )
  if (!acc) throw new Error('BAD_CREDENTIALS')
  localStorage.setItem(SESSION_KEY, JSON.stringify({ restaurant_id: acc.restaurant_id, email: acc.email }))
  return true
}

export async function partnerSignOut() {
  localStorage.removeItem(SESSION_KEY)
}

export async function getPartnerSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

export async function getMyRestaurant() {
  const session = await getPartnerSession()
  if (!session) return null
  const db = load()
  return db.restaurants.find((r) => r.id === session.restaurant_id) || null
}

export async function createBag({ price, quantity, pickupStart, pickupEnd, description, photoUrl }) {
  const session = await getPartnerSession()
  if (!session) throw new Error('NOT_SIGNED_IN')
  const db = load()
  const bag = {
    id: uid(),
    restaurant_id: session.restaurant_id,
    date: todayStr(),
    price,
    quantity_total: quantity,
    quantity_available: quantity,
    pickup_window_start: pickupStart,
    pickup_window_end: pickupEnd,
    description: description || '',
    photo_url: photoUrl || '',
    created_at: new Date().toISOString(),
  }
  db.bags.push(bag)
  save(db)
  return bag
}

export async function listMyBags() {
  const session = await getPartnerSession()
  if (!session) return []
  const db = load()
  return db.bags
    .filter((b) => b.restaurant_id === session.restaurant_id)
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.pickup_window_start.localeCompare(a.pickup_window_start)
    )
    .map((b) => ({
      ...b,
      reservations: db.reservations
        .filter((r) => r.bag_id === b.id)
        .sort((a, c) => c.created_at.localeCompare(a.created_at)),
    }))
}

export async function markPickedUp(code) {
  const session = await getPartnerSession()
  if (!session) throw new Error('NOT_SIGNED_IN')
  const db = load()
  const clean = String(code).trim().toUpperCase()
  const myBagIds = new Set(
    db.bags.filter((b) => b.restaurant_id === session.restaurant_id).map((b) => b.id)
  )
  const res = db.reservations.find(
    (r) => r.confirmation_code === clean && r.status === 'reserved' && myBagIds.has(r.bag_id)
  )
  if (!res) throw new Error('NOT_FOUND')
  res.status = 'picked_up'
  save(db)
  return res
}

export const DEMO_CREDENTIALS = SEED_ACCOUNTS[0]
