import { Resend } from 'resend'

const BREVO_SMTP_URL = 'https://api.brevo.com/v3/smtp/email'

export type EmailProviderId = 'resend' | 'brevo'

export function emailProvider(): EmailProviderId {
  const raw = process.env.EMAIL_PROVIDER?.trim().toLowerCase()
  if (raw === 'brevo') return 'brevo'
  return 'resend'
}

/** `Name <a@b.de>` or plain address */
export function parseEmailAddress(raw: string): { email: string; name?: string } {
  const trimmed = raw.trim()
  const angled = /^(.+?)\s*<([^>]+)>$/.exec(trimmed)
  if (angled) {
    return { name: angled[1].trim(), email: angled[2].trim() }
  }
  return { email: trimmed }
}

export function emailFromAddress(): string {
  const provider = emailProvider()
  const brevoFrom = process.env.BREVO_FROM?.trim()
  const resendFrom =
    process.env.RESEND_FROM?.trim() || process.env.ANKER_RESEND_FROM?.trim()
  if (provider === 'brevo' && brevoFrom) return brevoFrom
  return resendFrom || 'Tagesanker <noreply@tagesanker.de>'
}

export function emailReplyToAddress(): string | undefined {
  const provider = emailProvider()
  const brevo = process.env.BREVO_REPLY_TO?.trim()
  const resend = process.env.RESEND_REPLY_TO?.trim()
  if (provider === 'brevo' && brevo) return brevo
  if (resend) return resend
  return brevo || undefined
}

export type MailCredentialMissing = 'RESEND_API_KEY' | 'BREVO_API_KEY'

export function transactionalMailCredentialsMissing(): MailCredentialMissing[] {
  const missing: MailCredentialMissing[] = []
  if (emailProvider() === 'brevo') {
    if (!process.env.BREVO_API_KEY?.trim()) missing.push('BREVO_API_KEY')
  } else if (!process.env.RESEND_API_KEY?.trim()) {
    missing.push('RESEND_API_KEY')
  }
  return missing
}

export function isTransactionalMailConfigured(): boolean {
  return transactionalMailCredentialsMissing().length === 0
}

export type TransactionalAttachment = {
  filename: string
  content: Buffer
  contentType?: string
}

export type SendTransactionalEmailOptions = {
  from: string
  to: string
  subject: string
  text?: string
  html?: string
  replyTo?: string
  attachments?: TransactionalAttachment[]
}

export type SendTransactionalEmailResult =
  | { ok: true }
  | { ok: false; error: string; detail?: string }

export type BrevoSmtpPayload = {
  sender: { email: string; name?: string }
  to: Array<{ email: string; name?: string }>
  subject: string
  htmlContent?: string
  textContent?: string
  replyTo?: { email: string; name?: string }
  attachment?: Array<{ name: string; content: string }>
}

export function buildBrevoSmtpPayload(
  opts: SendTransactionalEmailOptions,
): BrevoSmtpPayload {
  const sender = parseEmailAddress(opts.from)
  const payload: BrevoSmtpPayload = {
    sender: { email: sender.email, name: sender.name },
    to: [{ email: opts.to }],
    subject: opts.subject,
  }
  if (opts.html) payload.htmlContent = opts.html
  if (opts.text) payload.textContent = opts.text
  if (opts.replyTo) {
    const reply = parseEmailAddress(opts.replyTo)
    payload.replyTo = { email: reply.email, name: reply.name }
  }
  if (opts.attachments?.length) {
    payload.attachment = opts.attachments.map((a) => ({
      name: a.filename,
      content: a.content.toString('base64'),
    }))
  }
  return payload
}

function logMailMisconfiguration(context: string): void {
  const provider = emailProvider()
  const missing = transactionalMailCredentialsMissing()
  if (provider === 'brevo') {
    console.error(
      `[email] ${context}: EMAIL_PROVIDER=brevo aber Konfiguration unvollständig (fehlend: ${missing.join(', ') || 'unbekannt'})`,
    )
  } else {
    console.error(
      `[email] ${context}: Resend nicht konfiguriert (fehlend: ${missing.join(', ') || 'unbekannt'})`,
    )
  }
}

async function sendViaResend(
  opts: SendTransactionalEmailOptions,
): Promise<SendTransactionalEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    logMailMisconfiguration('sendViaResend')
    return { ok: false, error: 'RESEND_API_KEY' }
  }
  const resend = new Resend(apiKey)
  const { error } = await resend.emails.send({
    from: opts.from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    replyTo: opts.replyTo,
    attachments: opts.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
    })),
  })
  if (error) {
    const detail = String(error.message || error.name || 'send_failed')
    return { ok: false, error: 'send_failed', detail }
  }
  return { ok: true }
}

export async function sendViaBrevoRest(
  opts: SendTransactionalEmailOptions,
  fetchImpl: typeof fetch = fetch,
): Promise<SendTransactionalEmailResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim()
  if (!apiKey) {
    logMailMisconfiguration('sendViaBrevoRest')
    return { ok: false, error: 'BREVO_API_KEY' }
  }
  const body = buildBrevoSmtpPayload(opts)
  let response: Response
  try {
    response = await fetchImpl(BREVO_SMTP_URL, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.error('[email] Brevo Netzwerkfehler', detail)
    return { ok: false, error: 'send_failed', detail }
  }
  if (!response.ok) {
    let detail = `${response.status}`
    try {
      const json = (await response.json()) as { message?: string; code?: string }
      if (json.message) detail = json.message
    } catch {
      /* ignore */
    }
    console.error('[email] Brevo API Fehler', response.status, detail)
    return { ok: false, error: 'send_failed', detail }
  }
  return { ok: true }
}

export async function sendTransactionalEmail(
  opts: SendTransactionalEmailOptions,
  fetchImpl?: typeof fetch,
): Promise<SendTransactionalEmailResult> {
  if (!isTransactionalMailConfigured()) {
    logMailMisconfiguration('sendTransactionalEmail')
    const missing = transactionalMailCredentialsMissing()
    return { ok: false, error: missing[0] ?? 'mail_not_configured' }
  }
  if (emailProvider() === 'brevo') {
    return sendViaBrevoRest(opts, fetchImpl ?? fetch)
  }
  return sendViaResend(opts)
}