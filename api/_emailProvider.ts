import { Resend } from 'resend'

const LETTERMINT_SEND_URL = 'https://api.lettermint.co/v1/send'

export type EmailProviderId = 'resend' | 'lettermint'

export function emailProvider(): EmailProviderId {
  const raw = process.env.EMAIL_PROVIDER?.trim().toLowerCase()
  if (raw === 'lettermint') return 'lettermint'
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
  const lettermintFrom = process.env.LETTERMINT_FROM?.trim()
  const resendFrom =
    process.env.RESEND_FROM?.trim() || process.env.ANKER_RESEND_FROM?.trim()
  if (provider === 'lettermint' && lettermintFrom) return lettermintFrom
  return resendFrom || 'Tagesanker <noreply@tagesanker.de>'
}

export function emailReplyToAddress(): string | undefined {
  const provider = emailProvider()
  const lm = process.env.LETTERMINT_REPLY_TO?.trim()
  const resend = process.env.RESEND_REPLY_TO?.trim()
  if (provider === 'lettermint' && lm) return lm
  if (resend) return resend
  return lm || undefined
}

export function lettermintRoute(): string {
  return process.env.LETTERMINT_ROUTE?.trim() || 'outgoing'
}

export type MailCredentialMissing = 'RESEND_API_KEY' | 'LETTERMINT_API_KEY'

export function transactionalMailCredentialsMissing(): MailCredentialMissing[] {
  const missing: MailCredentialMissing[] = []
  if (emailProvider() === 'lettermint') {
    if (!process.env.LETTERMINT_API_KEY?.trim()) missing.push('LETTERMINT_API_KEY')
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
  contentId?: string
}

export type SendTransactionalEmailOptions = {
  from: string
  to: string
  subject: string
  text?: string
  html?: string
  replyTo?: string
  attachments?: TransactionalAttachment[]
  idempotencyKey?: string
  tags?: Array<{ name: string; value: string }>
  metadata?: Record<string, string>
}

export type SendTransactionalEmailResult =
  | { ok: true; messageId?: string }
  | { ok: false; error: string; detail?: string }

/** Lettermint REST body (Sending API). */
export type LettermintSendPayload = {
  route: string
  from: string
  to: string[]
  subject: string
  html?: string
  text?: string
  reply_to?: string[]
  attachments?: Array<{
    filename: string
    content: string
    content_type?: string
    content_id?: string
  }>
  tags?: Array<{ name: string; value: string }>
  metadata?: Record<string, string>
  settings: { track_opens: false; track_clicks: false }
}

export function buildLettermintSendPayload(
  opts: SendTransactionalEmailOptions,
): LettermintSendPayload {
  const payload: LettermintSendPayload = {
    route: lettermintRoute(),
    from: opts.from,
    to: [opts.to],
    subject: opts.subject,
    settings: { track_opens: false, track_clicks: false },
  }
  if (opts.html) payload.html = opts.html
  if (opts.text) payload.text = opts.text
  if (opts.replyTo) payload.reply_to = [opts.replyTo]
  if (opts.tags?.length) payload.tags = opts.tags
  if (opts.metadata && Object.keys(opts.metadata).length) payload.metadata = opts.metadata
  if (opts.attachments?.length) {
    payload.attachments = opts.attachments.map((a) => ({
      filename: a.filename,
      content: a.content.toString('base64'),
      ...(a.contentType ? { content_type: a.contentType } : {}),
      ...(a.contentId ? { content_id: a.contentId } : {}),
    }))
  }
  return payload
}

function logMailMisconfiguration(context: string): void {
  const provider = emailProvider()
  const missing = transactionalMailCredentialsMissing()
  if (provider === 'lettermint') {
    console.error(
      `[email] ${context}: EMAIL_PROVIDER=lettermint aber Konfiguration unvollständig (fehlend: ${missing.join(', ') || 'unbekannt'})`,
    )
  } else {
    console.error(
      `[email] ${context}: Resend nicht konfiguriert (fehlend: ${missing.join(', ') || 'unbekannt'})`,
    )
  }
}

function safeApiErrorDetail(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const rec = body as Record<string, unknown>
    const msg =
      typeof rec.message === 'string'
        ? rec.message
        : typeof rec.error === 'string'
          ? rec.error
          : typeof rec.detail === 'string'
            ? rec.detail
            : ''
    if (msg) return `${status}: ${msg.slice(0, 500)}`
  }
  return String(status)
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
  const { data, error } = await resend.emails.send({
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
  const messageId = data?.id ? String(data.id) : undefined
  return { ok: true, messageId }
}

export async function sendViaLettermintRest(
  opts: SendTransactionalEmailOptions,
  fetchImpl: typeof fetch = fetch,
): Promise<SendTransactionalEmailResult> {
  const apiKey = process.env.LETTERMINT_API_KEY?.trim()
  if (!apiKey) {
    logMailMisconfiguration('sendViaLettermintRest')
    return { ok: false, error: 'LETTERMINT_API_KEY' }
  }
  const body = buildLettermintSendPayload(opts)
  const headers: Record<string, string> = {
    'x-lettermint-token': apiKey,
    'content-type': 'application/json',
    accept: 'application/json',
  }
  const idem = opts.idempotencyKey?.trim()
  if (idem && idem.length >= 1 && idem.length <= 255) {
    headers['Idempotency-Key'] = idem
  }
  let response: Response
  try {
    response = await fetchImpl(LETTERMINT_SEND_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.error('[email] Lettermint Netzwerkfehler', detail)
    return { ok: false, error: 'send_failed', detail }
  }
  let parsed: unknown = null
  try {
    parsed = await response.json()
  } catch {
    /* ignore */
  }
  if (!response.ok) {
    const detail = safeApiErrorDetail(parsed, response.status)
    console.error('[email] Lettermint API Fehler', detail)
    return { ok: false, error: 'send_failed', detail }
  }
  let messageId: string | undefined
  if (parsed && typeof parsed === 'object') {
    const rec = parsed as Record<string, unknown>
    if (typeof rec.message_id === 'string') messageId = rec.message_id
  }
  return { ok: true, messageId }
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
  if (emailProvider() === 'lettermint') {
    return sendViaLettermintRest(opts, fetchImpl ?? fetch)
  }
  return sendViaResend(opts)
}