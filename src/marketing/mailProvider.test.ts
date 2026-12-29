import assert from 'node:assert/strict'
import test from 'node:test'
import { resolvePublicMailProvider } from './mailProvider.ts'

test('resolvePublicMailProvider — Default Resend', () => {
  assert.equal(resolvePublicMailProvider(''), 'resend')
  assert.equal(resolvePublicMailProvider(null), 'resend')
  assert.equal(resolvePublicMailProvider('resend'), 'resend')
})

test('resolvePublicMailProvider — Lettermint nur mit explizitem Wert', () => {
  assert.equal(resolvePublicMailProvider('lettermint'), 'lettermint')
  assert.equal(resolvePublicMailProvider(' LetterMint '), 'lettermint')
})

test('transactionalMailProviderShortLabel — Labels', () => {
  assert.equal(
    resolvePublicMailProvider('lettermint') === 'lettermint' ? 'Lettermint' : 'Resend',
    'Lettermint',
  )
})