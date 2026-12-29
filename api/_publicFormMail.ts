import type { VercelRequest } from '@vercel/node'
import { consumeRateBucket } from './_chopWallet.js'
import {
  emailFromAddress,
  isTransactionalMailConfigured,
  sendTransactionalEmail,
  transactionalMailCredentialsMissing,
} from './_emailProvider.js'
import { clientIp } from './_syncOtp.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizePublicEmail(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 200)
}

export function normalizePublicText(
  raw: unknown,
  maxLen: number,
): string {
  return String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen)
}

export function isValidPublicEmail(email: string): boolean {
  return EMAIL_RE.test(email)
}

/** Honeypot field must stay empty (bots). */
export function honeypotTripped(body: Record<string, unknown> | undefined): boolean {
  const trap = String(body?.website ?? body?.company ?? '').trim()
  return trap.length > 0
}

export type MailEnvMissing = 'RESEND_API_KEY' | 'LETTERMINT_API_KEY' | 'CONTACT_FORM_TO'

export function contactFormRecipient(): string | null {
  const to =
    process.env.CONTACT_FORM_TO?.trim() ||
    process.env.IMPRESSUM_CONTACT_EMAIL?.trim() ||
    'info@tagesanker.de'
  return to || null
}

/** @deprecated Use emailFromAddress from ./_emailProvider.js */
export function resendFromAddress(): string {
  return emailFromAddress()
}

export function mailEnvReady(): { ok: true } | { ok: false; missing: MailEnvMissing[] } {
  const missing: MailEnvMissing[] = [...transactionalMailCredentialsMissing()]
  if (!contactFormRecipient()) missing.push('CONTACT_FORM_TO')
  if (missing.length) return { ok: false, missing }
  return { ok: true }
}

export async function rateLimitPublicForm(
  req: VercelRequest,
  keyPrefix: string,
): Promise<boolean> {
  const ip = clientIp(req)
  return consumeRateBucket({
    key: `${keyPrefix}:ip:${ip}`,
    windowMs: 60 * 60 * 1000,
    max: 8,
  })
}

export async function sendPublicFormMail(opts: {
  to: string
  from: string
  subject: string
  text: string
  replyTo?: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isTransactionalMailConfigured()) {
    const missing = transactionalMailCredentialsMissing()
    return { ok: false, error: missing[0] ?? 'mail_not_configured' }
  }
  const sent = await sendTransactionalEmail({
    from: opts.from,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    replyTo: opts.replyTo,
  })
  if (!sent.ok) {
    if (sent.detail) console.error('public-form-mail', sent.detail)
    return { ok: false, error: sent.error === 'send_failed' ? 'send_failed' : sent.error }
  }
  return { ok: true }
}