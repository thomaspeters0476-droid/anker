/**
 * Anzeige des transaktionalen Mail-Anbieters in UI/Rechtstexten.
 * Auf Vercel `VITE_EMAIL_PROVIDER` parallel zu `EMAIL_PROVIDER` setzen
 * (gleicher Wert: leer/resend → Resend, lettermint → Lettermint).
 */
export type PublicMailProvider = 'resend' | 'lettermint'

/** @internal testbar ohne Vite-Build */
export function resolvePublicMailProvider(raw?: string | null): PublicMailProvider {
  const fromVite = import.meta.env?.VITE_EMAIL_PROVIDER
  const v = (raw !== undefined ? raw : fromVite)?.trim().toLowerCase()
  if (v === 'lettermint') return 'lettermint'
  return 'resend'
}

export function publicMailProvider(): PublicMailProvider {
  return resolvePublicMailProvider()
}

export function isLettermintMailPublic(): boolean {
  return publicMailProvider() === 'lettermint'
}

/** Kurzname für Hinweise in der App (z. B. Sync-Code). */
export function transactionalMailProviderShortLabel(): string {
  return isLettermintMailPublic() ? 'Lettermint' : 'Resend'
}