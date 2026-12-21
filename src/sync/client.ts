import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { isSyncConfigured, supabaseDbSchema, syncEnv } from './config'

export { isSyncConfigured } from './config'

let client: SupabaseClient<any, string, string> | null = null

export function getSupabase(): SupabaseClient<any, string, string> | null {
  if (!isSyncConfigured()) return null
  if (!client) {
    const { url, anonKey } = syncEnv()
    const schema = supabaseDbSchema()
    client = createClient(url, anonKey, {
      db: { schema },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  }
  return client
}

export function syncRedirectTo(): string {
  if (typeof window === 'undefined') return 'https://tagesanker.de/app'
  return `${window.location.origin}/app`
}
