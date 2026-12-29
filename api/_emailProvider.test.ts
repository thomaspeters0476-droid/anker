import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildLettermintSendPayload,
  emailFromAddress,
  emailProvider,
  emailReplyToAddress,
  isTransactionalMailConfigured,
  parseEmailAddress,
  sendViaLettermintRest,
  transactionalMailCredentialsMissing,
} from './_emailProvider.ts'

const envSnapshot = { ...process.env }

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in envSnapshot)) delete process.env[key]
  }
  Object.assign(process.env, envSnapshot)
}

test('emailProvider — Default und Schalter', () => {
  restoreEnv()
  delete process.env.EMAIL_PROVIDER
  assert.equal(emailProvider(), 'resend')

  process.env.LETTERMINT_API_KEY = 'lm_test_project'
  assert.equal(emailProvider(), 'resend', 'LETTERMINT_API_KEY allein schaltet nicht um')

  process.env.EMAIL_PROVIDER = 'lettermint'
  assert.equal(emailProvider(), 'lettermint')

  process.env.EMAIL_PROVIDER = 'resend'
  assert.equal(emailProvider(), 'resend')

  process.env.EMAIL_PROVIDER = ' LetterMint '
  assert.equal(emailProvider(), 'lettermint')
})

test('parseEmailAddress', () => {
  assert.deepEqual(parseEmailAddress('Tagesanker <noreply@tagesanker.de>'), {
    name: 'Tagesanker',
    email: 'noreply@tagesanker.de',
  })
  assert.deepEqual(parseEmailAddress('plain@example.com'), {
    email: 'plain@example.com',
  })
})

test('emailFromAddress — Lettermint nutzt RESEND_FROM ohne LETTERMINT_FROM', () => {
  restoreEnv()
  process.env.EMAIL_PROVIDER = 'lettermint'
  process.env.LETTERMINT_API_KEY = 'lm_test'
  process.env.RESEND_FROM = 'Custom <mail@tagesanker.de>'
  delete process.env.LETTERMINT_FROM
  assert.equal(emailFromAddress(), 'Custom <mail@tagesanker.de>')

  process.env.LETTERMINT_FROM = 'Override <lm@tagesanker.de>'
  assert.equal(emailFromAddress(), 'Override <lm@tagesanker.de>')
})

test('transactionalMailCredentialsMissing', () => {
  restoreEnv()
  delete process.env.EMAIL_PROVIDER
  delete process.env.RESEND_API_KEY
  delete process.env.LETTERMINT_API_KEY
  assert.deepEqual(transactionalMailCredentialsMissing(), ['RESEND_API_KEY'])
  assert.equal(isTransactionalMailConfigured(), false)

  process.env.RESEND_API_KEY = 're_test'
  assert.deepEqual(transactionalMailCredentialsMissing(), [])
  assert.equal(isTransactionalMailConfigured(), true)

  process.env.EMAIL_PROVIDER = 'lettermint'
  assert.deepEqual(transactionalMailCredentialsMissing(), ['LETTERMINT_API_KEY'])

  process.env.LETTERMINT_API_KEY = 'lm_test'
  assert.deepEqual(transactionalMailCredentialsMissing(), [])
})

test('emailReplyToAddress — optionale Overrides', () => {
  restoreEnv()
  process.env.RESEND_REPLY_TO = 'resend@reply.de'
  assert.equal(emailReplyToAddress(), 'resend@reply.de')

  process.env.EMAIL_PROVIDER = 'lettermint'
  process.env.LETTERMINT_REPLY_TO = 'lm@reply.de'
  assert.equal(emailReplyToAddress(), 'lm@reply.de')
})

test('buildLettermintSendPayload — route, Anhänge, Tracking immer aus', () => {
  restoreEnv()
  process.env.LETTERMINT_ROUTE = 'custom-route'
  const payload = buildLettermintSendPayload({
    from: 'TA <from@tagesanker.de>',
    to: 'user@example.com',
    subject: 'Test',
    text: 'plain body text',
    html: '<p>hi</p>',
    replyTo: 'User <user@example.com>',
    attachments: [
      { filename: 'skizze-1.png', content: Buffer.from('png-bytes'), contentType: 'image/png' },
    ],
    tags: [{ name: 'kind', value: 'otp' }],
  })
  assert.equal(payload.route, 'custom-route')
  assert.deepEqual(payload.to, ['user@example.com'])
  assert.deepEqual(payload.reply_to, ['User <user@example.com>'])
  assert.equal(payload.attachments?.[0].filename, 'skizze-1.png')
  assert.equal(payload.attachments?.[0].content, Buffer.from('png-bytes').toString('base64'))
  assert.equal(payload.attachments?.[0].content_type, 'image/png')
  assert.deepEqual(payload.settings, { track_opens: false, track_clicks: false })
  assert.ok(!('List-Unsubscribe' in (payload as Record<string, unknown>)))
  assert.ok(payload.headers === undefined)
})

test('buildLettermintSendPayload — Standardroute outgoing', () => {
  restoreEnv()
  delete process.env.LETTERMINT_ROUTE
  const payload = buildLettermintSendPayload({
    from: 'x@y.de',
    to: 'a@b.de',
    subject: 'S',
    text: 'txt',
  })
  assert.equal(payload.route, 'outgoing')
})

test('sendViaLettermintRest — Mock ohne echtes Netzwerk', async () => {
  restoreEnv()
  process.env.LETTERMINT_API_KEY = 'lm_test'
  let calledUrl = ''
  let tokenHeader = ''
  let bodyJson: LettermintBody | null = null
  type LettermintBody = {
    settings?: { track_opens?: boolean; track_clicks?: boolean }
    route?: string
  }
  const fetchMock: typeof fetch = async (input, init) => {
    calledUrl = String(input)
    tokenHeader = String(new Headers(init?.headers).get('x-lettermint-token'))
    bodyJson = JSON.parse(String(init?.body)) as LettermintBody
    return new Response(JSON.stringify({ message_id: 'msg_abc', status: 'pending' }), {
      status: 202,
      headers: { 'content-type': 'application/json' },
    })
  }
  const result = await sendViaLettermintRest(
    {
      from: 'Tagesanker <noreply@tagesanker.de>',
      to: 'a@b.de',
      subject: 'Hallo',
      text: 'Code 123456',
      idempotencyKey: 'otp-a@b.de-1',
    },
    fetchMock,
  )
  assert.equal(result.ok, true)
  if (result.ok) assert.equal(result.messageId, 'msg_abc')
  assert.equal(calledUrl, 'https://api.lettermint.co/v1/send')
  assert.equal(tokenHeader, 'lm_test')
  assert.deepEqual(bodyJson?.settings, { track_opens: false, track_clicks: false })
  assert.equal(bodyJson?.route, 'outgoing')
})

test('sendViaLettermintRest — fehlender API-Key', async () => {
  restoreEnv()
  delete process.env.LETTERMINT_API_KEY
  const result = await sendViaLettermintRest({
    from: 'x@y.de',
    to: 'a@b.de',
    subject: 'x',
    text: 'y',
  })
  assert.equal(result.ok, false)
  if (!result.ok) assert.equal(result.error, 'LETTERMINT_API_KEY')
})

test('sendViaLettermintRest — API-Fehler ohne Secrets im Log-Pfad', async () => {
  restoreEnv()
  process.env.LETTERMINT_API_KEY = 'lm_test'
  const fetchMock: typeof fetch = async () =>
    new Response(JSON.stringify({ message: 'Domain not verified' }), {
      status: 422,
      headers: { 'content-type': 'application/json' },
    })
  const result = await sendViaLettermintRest(
    {
      from: 'noreply@tagesanker.de',
      to: 'user@test.de',
      subject: 'x',
      text: 'yyy',
    },
    fetchMock,
  )
  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.error, 'send_failed')
    assert.ok(result.detail?.includes('422'))
  }
})