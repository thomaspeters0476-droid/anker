import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from './_cors.js'
import {
  contactFormRecipient,
  honeypotTripped,
  isValidPublicEmail,
  mailEnvReady,
  normalizePublicEmail,
  normalizePublicText,
  rateLimitPublicForm,
  resendFromAddress,
  sendPublicFormMail,
} from './_publicFormMail.js'

/**
 * Impressum-Kontaktformular (§ 5 DDG) — ohne Login.
 * Body: { name, email, message, website? (honeypot) }
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ ok: false, error: 'method_not_allowed' })
  }

  if (honeypotTripped(req.body as Record<string, unknown>)) {
    return res.status(200).json({ ok: true })
  }

  const env = mailEnvReady()
  if (!env.ok) {
    return res.status(503).json({
      ok: false,
      error: 'mail_not_configured',
      missing: env.missing,
    })
  }

  const allowed = await rateLimitPublicForm(req, 'contact-form')
  if (!allowed) {
    return res.status(429).json({ ok: false, error: 'rate_limited' })
  }

  const name = normalizePublicText(req.body?.name, 120)
  const email = normalizePublicEmail(req.body?.email)
  const message = normalizePublicText(req.body?.message, 4000)

  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: 'invalid_name' })
  }
  if (!isValidPublicEmail(email)) {
    return res.status(400).json({ ok: false, error: 'invalid_email' })
  }
  if (message.length < 10) {
    return res.status(400).json({ ok: false, error: 'invalid_message' })
  }

  const to = contactFormRecipient()!
  const text = [
    'Kontaktanfrage über tagesanker.de/kontakt',
    '',
    `Name: ${name}`,
    `E-Mail: ${email}`,
    '',
    message,
  ].join('\n')

  const sent = await sendPublicFormMail({
    to,
    from: resendFromAddress(),
    replyTo: email,
    subject: `Kontaktformular: ${name}`,
    text,
  })
  if (!sent.ok) {
    return res.status(502).json({ ok: false, error: sent.error })
  }

  return res.status(200).json({ ok: true })
}