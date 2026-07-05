// Supabase backend. Schema, RLS policies and RPC functions live in
// supabase/setup.sql — run it once in the Supabase SQL editor.
import { supabase } from './supabaseClient'
import { todayStr } from './util'

const BAG_WITH_RESTAURANT = '*, restaurant:restaurants(id, name, address, lat, lng)'

// --- Customer ---

export async function listAvailableBags() {
  const { data, error } = await supabase
    .from('bags')
    .select(BAG_WITH_RESTAURANT)
    .eq('date', todayStr())
    .gt('quantity_available', 0)
    .gt('pickup_window_end', new Date().toISOString())
    .order('pickup_window_start')
  if (error) throw error
  return data
}

export async function getBag(id) {
  const { data, error } = await supabase
    .from('bags')
    .select(BAG_WITH_RESTAURANT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function reserveBag(bagId, phone) {
  const { data, error } = await supabase.rpc('reserve_bag', { p_bag_id: bagId, p_phone: phone })
  if (error) {
    if (String(error.message).includes('SOLD_OUT')) throw new Error('SOLD_OUT')
    throw error
  }
  return data
}

export async function getMyReservations(phone) {
  const { data, error } = await supabase.rpc('reservations_by_phone', { p_phone: phone })
  if (error) throw error
  return data
}

// --- Partner ---

export async function partnerSignIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error('BAD_CREDENTIALS')
  return true
}

export async function partnerSignOut() {
  await supabase.auth.signOut()
}

export async function getPartnerSession() {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function getMyRestaurant() {
  const session = await getPartnerSession()
  if (!session) return null
  const { data, error } = await supabase
    .from('restaurants')
    .select('*')
    .eq('owner_id', session.user.id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function createBag({ price, quantity, pickupStart, pickupEnd, description, photoUrl }) {
  const restaurant = await getMyRestaurant()
  if (!restaurant) throw new Error('NOT_SIGNED_IN')
  const { data, error } = await supabase
    .from('bags')
    .insert({
      restaurant_id: restaurant.id,
      date: todayStr(),
      price,
      quantity_total: quantity,
      quantity_available: quantity,
      pickup_window_start: pickupStart,
      pickup_window_end: pickupEnd,
      description: description || '',
      photo_url: photoUrl || '',
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function listMyBags() {
  const restaurant = await getMyRestaurant()
  if (!restaurant) return []
  const { data, error } = await supabase
    .from('bags')
    .select('*, reservations(id, confirmation_code, customer_phone, status, created_at)')
    .eq('restaurant_id', restaurant.id)
    .order('date', { ascending: false })
    .order('pickup_window_start', { ascending: false })
  if (error) throw error
  return (data || []).map((b) => ({
    ...b,
    reservations: (b.reservations || []).sort((a, c) => c.created_at.localeCompare(a.created_at)),
  }))
}

export async function markPickedUp(code) {
  const { data, error } = await supabase.rpc('redeem_reservation', { p_code: code })
  if (error) {
    if (String(error.message).includes('NOT_FOUND')) throw new Error('NOT_FOUND')
    throw error
  }
  return data
}

export const DEMO_CREDENTIALS = null
