import { createClient, type SupabaseClient } from '@supabase/supabase-js'

type DatabaseTable = {
  Row: Record<string, unknown>
  Insert: Record<string, unknown>
  Update: Record<string, unknown>
  Relationships: []
}

type DatabaseFunction = {
  Args: Record<string, unknown>
  Returns: unknown
}

export type Database = {
  public: {
    Tables: Record<string, DatabaseTable>
    Views: Record<string, DatabaseTable>
    Functions: Record<string, DatabaseFunction>
    Enums: Record<string, string>
    CompositeTypes: Record<string, unknown>
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

export type SupabaseInitializationStatus =
  'initialized' | 'not-configured' | 'initialization-failed'

let client: SupabaseClient<Database> | null = null
let status: SupabaseInitializationStatus = 'not-configured'

if (supabaseUrl && supabasePublishableKey) {
  try {
    client = createClient<Database>(supabaseUrl, supabasePublishableKey)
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
