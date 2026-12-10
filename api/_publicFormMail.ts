import type { VercelRequest } from '@vercel/node'
import { Resend } from 'resend'
import { consumeRateBucket } from './_chopWallet.js'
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

export type MailEnvMissing = 'RESEND_API_KEY' | 'CONTACT_FORM_TO'

export function contactFormRecipient(): string | null {
  const to =
    process.env.CONTACT_FORM_TO?.trim() ||
    process.env.IMPRESSUM_CONTACT_EMAIL?.trim() ||
    'info@tagesanker.de'
  return to || null
}

export function resendFromAddress(): string {
  return process.env.RESEND_FROM || 'Tagesanker <noreply@tagesanker.de>'
}

export function mailEnvReady(): { ok: true } | { ok: false; missing: MailEnvMissing[] } {
  const missing: MailEnvMissing[] = []
  if (!process.env.RESEND_API_KEY?.trim()) missing.push('RESEND_API_KEY')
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
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY' }
  }
  const resend = new Resend(apiKey)
  const { error } = await resend.emails.send({
    from: opts.from,
    to: opts.to,
    replyTo: opts.replyTo,
    subject: opts.subject,
    text: opts.text,
  })
  if (error) {
    console.error('public-form-mail', error.message)
    return { ok: false, error: 'send_failed' }
  }
  return { ok: true }
}