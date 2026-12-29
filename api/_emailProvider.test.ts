import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildBrevoSmtpPayload,
  emailFromAddress,
  emailProvider,
  emailReplyToAddress,
  isTransactionalMailConfigured,
  parseEmailAddress,
  sendViaBrevoRest,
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

  process.env.BREVO_API_KEY = 'xkeysib-test'
  assert.equal(emailProvider(), 'resend', 'BREVO_API_KEY allein schaltet nicht um')

  process.env.EMAIL_PROVIDER = 'brevo'
  assert.equal(emailProvider(), 'brevo')

  process.env.EMAIL_PROVIDER = 'resend'
  assert.equal(emailProvider(), 'resend')

  process.env.EMAIL_PROVIDER = ' BREVO '
  assert.equal(emailProvider(), 'brevo')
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

test('emailFromAddress — Brevo nutzt RESEND_FROM ohne BREVO_FROM', () => {
  restoreEnv()
  process.env.EMAIL_PROVIDER = 'brevo'
  process.env.BREVO_API_KEY = 'xkeysib-test'
  process.env.RESEND_FROM = 'Custom <mail@tagesanker.de>'
  delete process.env.BREVO_FROM
  assert.equal(emailFromAddress(), 'Custom <mail@tagesanker.de>')

  process.env.BREVO_FROM = 'Override <brevo@tagesanker.de>'
  assert.equal(emailFromAddress(), 'Override <brevo@tagesanker.de>')
})

test('transactionalMailCredentialsMissing', () => {
  restoreEnv()
  delete process.env.EMAIL_PROVIDER
  delete process.env.RESEND_API_KEY
  delete process.env.BREVO_API_KEY
  assert.deepEqual(transactionalMailCredentialsMissing(), ['RESEND_API_KEY'])
  assert.equal(isTransactionalMailConfigured(), false)

  process.env.RESEND_API_KEY = 're_test'
  assert.deepEqual(transactionalMailCredentialsMissing(), [])
  assert.equal(isTransactionalMailConfigured(), true)

  process.env.EMAIL_PROVIDER = 'brevo'
  assert.deepEqual(transactionalMailCredentialsMissing(), ['BREVO_API_KEY'])

  process.env.BREVO_API_KEY = 'xkeysib-test'
  assert.deepEqual(transactionalMailCredentialsMissing(), [])
})

test('emailReplyToAddress — optionale Overrides', () => {
  restoreEnv()
  process.env.RESEND_REPLY_TO = 'resend@reply.de'
  assert.equal(emailReplyToAddress(), 'resend@reply.de')

  process.env.EMAIL_PROVIDER = 'brevo'
  process.env.BREVO_REPLY_TO = 'brevo@reply.de'
  assert.equal(emailReplyToAddress(), 'brevo@reply.de')
})

test('buildBrevoSmtpPayload — Anhänge base64', () => {
  const payload = buildBrevoSmtpPayload({
    from: 'TA <from@tagesanker.de>',
    to: 'user@example.com',
    subject: 'Test',
    text: 'plain',
    html: '<p>hi</p>',
    replyTo: 'User <user@example.com>',
    attachments: [
      { filename: 'skizze-1.png', content: Buffer.from('png-bytes') },
    ],
  })
  assert.equal(payload.sender.email, 'from@tagesanker.de')
  assert.equal(payload.sender.name, 'TA')
  assert.equal(payload.to[0].email, 'user@example.com')
  assert.equal(payload.replyTo?.email, 'user@example.com')
  assert.equal(payload.attachment?.[0].name, 'skizze-1.png')
  assert.equal(payload.attachment?.[0].content, Buffer.from('png-bytes').toString('base64'))
})

test('sendViaBrevoRest — Mock ohne echtes Netzwerk', async () => {
  restoreEnv()
  process.env.BREVO_API_KEY = 'xkeysib-test'
  let calledUrl = ''
  let apiKeyHeader = ''
  const fetchMock: typeof fetch = async (input, init) => {
    calledUrl = String(input)
    apiKeyHeader = String(
      new Headers(init?.headers).get('api-key'),
    )
    return new Response(JSON.stringify({ messageId: '<test-id>' }), {
      status: 201,
      headers: { 'content-type': 'application/json' },
    })
  }
  const result = await sendViaBrevoRest(
    {
      from: 'Tagesanker <noreply@tagesanker.de>',
      to: 'a@b.de',
      subject: 'Hallo',
      text: 'Code 123456',
    },
    fetchMock,
  )
  assert.equal(result.ok, true)
  assert.equal(calledUrl, 'https://api.brevo.com/v3/smtp/email')
  assert.equal(apiKeyHeader, 'xkeysib-test')
})

test('sendViaBrevoRest — fehlender API-Key', async () => {
  restoreEnv()
  delete process.env.BREVO_API_KEY
  const result = await sendViaBrevoRest({
    from: 'x@y.de',
    to: 'a@b.de',
    subject: 'x',
    text: 'y',
  })
  assert.equal(result.ok, false)
  if (!result.ok) assert.equal(result.error, 'BREVO_API_KEY')
})