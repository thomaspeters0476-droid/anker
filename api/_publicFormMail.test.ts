import assert from 'node:assert/strict'
import test from 'node:test'
import { mailEnvReady } from './_publicFormMail.ts'

const envSnapshot = { ...process.env }

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in envSnapshot)) delete process.env[key]
  }
  Object.assign(process.env, envSnapshot)
}

test('mailEnvReady — Resend-Standard', () => {
  restoreEnv()
  delete process.env.EMAIL_PROVIDER
  delete process.env.RESEND_API_KEY
  const missing = mailEnvReady()
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.ok(missing.missing.includes('RESEND_API_KEY'))

  process.env.RESEND_API_KEY = 're_test'
  assert.equal(mailEnvReady().ok, true)
})

test('mailEnvReady — Lettermint verlangt LETTERMINT_API_KEY', () => {
  restoreEnv()
  process.env.EMAIL_PROVIDER = 'lettermint'
  delete process.env.LETTERMINT_API_KEY
  const missing = mailEnvReady()
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.ok(missing.missing.includes('LETTERMINT_API_KEY'))

  process.env.LETTERMINT_API_KEY = 'lm_test'
  assert.equal(mailEnvReady().ok, true)
})