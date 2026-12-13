import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

export type SupabaseInitializationStatus =
  'initialized' | 'not-configured' | 'initialization-failed'

let client: ReturnType<typeof createClient> | null = null
let status: SupabaseInitializationStatus = 'not-configured'

if (supabaseUrl && supabasePublishableKey) {
  try {
    client = createClient(supabaseUrl, supabasePublishableKey)
    status = 'initialized'
  } catch {
    status = 'initialization-failed'
  }
}

export const supabase = client
export const isSupabaseConfigured = supabase !== null
export const supabaseInitializationStatus = status

console.info(
  status === 'initialized'
    ? '[TRAMPIST] Supabase client initialized.'
    : status === 'initialization-failed'
      ? '[TRAMPIST] Supabase client initialization failed. Check the .env values.'
      : '[TRAMPIST] Supabase is not configured; demo mode remains active.',
)
