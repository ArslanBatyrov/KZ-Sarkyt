// Single entry point for data access. With Supabase keys in .env the app
// talks to Postgres; without them it falls back to the seeded local demo.
import { hasSupabase } from './supabaseClient'
import * as supabaseApi from './supabaseApi'
import * as mockApi from './mockApi'

export const DEMO_MODE = !hasSupabase
export const api = hasSupabase ? supabaseApi : mockApi
