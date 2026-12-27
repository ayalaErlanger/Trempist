import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

function connect(): SupabaseClient | null {
  if (!supabaseUrl || !supabasePublishableKey) return null
  try {
    return createClient(supabaseUrl, supabasePublishableKey)
  } catch {
    return null
  }
}

export const supabase = connect()

/** False when the .env values are missing or malformed. */
export const isSupabaseConfigured = supabase !== null

export function getSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}
