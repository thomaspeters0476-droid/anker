/** PostgREST schema for table/RPC queries (default `public`). */
export function supabaseDbSchema(): string {
  return process.env.SUPABASE_DB_SCHEMA?.trim() || 'public'
}