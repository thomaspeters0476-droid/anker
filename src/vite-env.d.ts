/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** PostgREST schema (default public). Set to e.g. tagesanker when migrating projects. */
  readonly VITE_SUPABASE_DB_SCHEMA?: string
  /** Capacitor-Build: anker | schublade — steuert Startroute */
  readonly VITE_NATIVE_PRODUCT?: 'anker' | 'schublade'
  /** Spiegelt EMAIL_PROVIDER für Rechtstexte und UI (resend | lettermint). */
  readonly VITE_EMAIL_PROVIDER?: 'resend' | 'lettermint'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.svg' {
  const src: string
  export default src
}
