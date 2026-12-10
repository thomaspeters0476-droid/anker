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

const PRODUCTS = new Set([
  'tagesanker',
  'schublade',
  'bundle',
  'ki-paket',
  'sonstiges',
])

/**
 * Öffentliche Vertragskündigung (§ 312k BGB) — ohne Login, mit Bestätigung.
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

  const allowed = await rateLimitPublicForm(req, 'contract-cancel')
  if (!allowed) {
    return res.status(429).json({ ok: false, error: 'rate_limited' })
  }

  const name = normalizePublicText(req.body?.name, 120)
  const email = normalizePublicEmail(req.body?.email)
  const product = String(req.body?.product ?? '').toLowerCase()
  const syncEmail = normalizePublicEmail(req.body?.syncEmail)
  const note = normalizePublicText(req.body?.note, 2000)
  const confirmed = req.body?.confirm === true || req.body?.confirm === 'true'

  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: 'invalid_name' })
  }
  if (!isValidPublicEmail(email)) {
    return res.status(400).json({ ok: false, error: 'invalid_email' })
  }
  if (!PRODUCTS.has(product)) {
    return res.status(400).json({ ok: false, error: 'invalid_product' })
  }
  if (!confirmed) {
    return res.status(400).json({ ok: false, error: 'confirm_required' })
  }

  const to = contactFormRecipient()!
  const lines = [
    'Vertragskündigung über tagesanker.de/vertraege-kuendigen',
    '',
    `Name: ${name}`,
    `E-Mail (Kontakt): ${email}`,
    `Vertrag/Produkt: ${product}`,
  ]
  if (syncEmail && syncEmail !== email) {
    lines.push(`Sync-/Konto-E-Mail: ${syncEmail}`)
  }
  if (note) {
    lines.push('', 'Hinweis:', note)
  }
  lines.push(
    '',
    'Bestätigung: Nutzer/in hat die Kündigung im Formular ausdrücklich bestätigt.',
  )

  const sent = await sendPublicFormMail({
    to,
    from: resendFromAddress(),
    replyTo: email,
    subject: `Vertragskündigung: ${product} — ${name}`,
    text: lines.join('\n'),
  })
  if (!sent.ok) {
    return res.status(502).json({ ok: false, error: sent.error })
  }

  return res.status(200).json({ ok: true })
}