import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CheckoutInterval, CheckoutProduct } from '../billing/entitlements'

type BusyKey = `${CheckoutProduct}:${CheckoutInterval}` | null

type PendingOrder = {
  product: CheckoutProduct
  interval: CheckoutInterval
}

const PRODUCTS: {
  id: CheckoutProduct
  title: string
  month: string
  year: string
  blurb: string
}[] = [
  {
    id: 'tagesanker',
    title: 'Tagesanker',
    month: '3,49 € / Monat',
    year: '34,90 € / Jahr',
    blurb: 'Fokus für den Tag — eine Sache nach der anderen.',
  },
  {
    id: 'schublade',
    title: 'Die Schublade',
    month: '4,99 € / Monat',
    year: '49,90 € / Jahr',
    blurb: 'Ablegen, zerlegen, Schritte holen — inkl. KI im Abo.',
  },
  {
    id: 'bundle',
    title: 'Bundle',
    month: '7,49 € / Monat',
    year: '74,90 € / Jahr',
    blurb: 'Beides zusammen — günstiger als einzeln.',
  },
]

function priceLine(
  product: CheckoutProduct,
  interval: CheckoutInterval,
): { label: string; period: string; renewal: string } {
  const row = PRODUCTS.find((p) => p.id === product)!
  if (interval === 'year') {
    return {
      label: row.year.replace(' / Jahr', ' inkl. USt.'),
      period: 'jährlich',
      renewal:
        'Verlängerung automatisch um ein Jahr, sofern du nicht rechtzeitig zum Periodenende kündigst.',
    }
  }
  return {
    label: row.month.replace(' / Monat', ' inkl. USt.'),
    period: 'monatlich',
    renewal:
      'Verlängerung automatisch um einen Monat, sofern du nicht rechtzeitig zum Periodenende kündigst.',
  }
}

export function PreiseBuy() {
  const [busy, setBusy] = useState<BusyKey>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [pending, setPending] = useState<PendingOrder | null>(null)
  const [agbOk, setAgbOk] = useState(false)
  const [withdrawalOk, setWithdrawalOk] = useState(false)

  useEffect(() => {
    void import('../sync/auth').then(({ getSession }) =>
      getSession().then((s) => setSignedIn(Boolean(s))),
    )
    const params = new URLSearchParams(window.location.search)
    const checkout = params.get('checkout')
    if (checkout === 'success') {
      setMsg('Checkout ok — Trial läuft, sobald Stripe bestätigt hat.')
    } else if (checkout === 'cancel') {
      setMsg('Checkout abgebrochen — nichts wurde berechnet.')
    }
    if (checkout) {
      params.delete('checkout')
      const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`
      window.history.replaceState({}, '', next)
    }
  }, [])

  function openOrder(product: CheckoutProduct, interval: CheckoutInterval) {
    setMsg(null)
    setAgbOk(false)
    setWithdrawalOk(false)
    setPending({ product, interval })
  }

  async function confirmOrder() {
    if (!pending) return
    if (!agbOk || !withdrawalOk) {
      setMsg('Bitte alle Pflichtbestätigungen ankreuzen.')
      return
    }
    setMsg(null)
    const [{ getSession }, { startSubscriptionCheckout }] = await Promise.all([
      import('../sync/auth'),
      import('../billing/entitlements'),
    ])
    const session = await getSession()
    if (!session) {
      setSignedIn(false)
      setMsg('Bitte zuerst in der App unter Sync anmelden — dann Trial starten.')
      setPending(null)
      return
    }
    setSignedIn(true)
    const key: BusyKey = `${pending.product}:${pending.interval}`
    setBusy(key)
    const result = await startSubscriptionCheckout({
      product: pending.product,
      interval: pending.interval,
      legalAck: {
        agbAccepted: true,
        digitalServiceEarlyStart: true,
        withdrawalAcknowledged: true,
      },
    })
    setBusy(null)
    if (!result.ok) {
      if (result.error === 'checkout_disabled') {
        setMsg(
          'Checkout ist vorbereitet, öffentlich noch aus (Beta). Sobald freigeschaltet: ohne Zahlungsdaten kein Trial, dann Abo.',
        )
      } else if (result.error === 'not_signed_in') {
        setMsg('Bitte zuerst in der App unter Sync anmelden.')
      } else {
        setMsg('Checkout hat nicht geklappt. Kurz später nochmal.')
      }
      return
    }
    setPending(null)
    window.location.href = result.url
  }

  const pendingInfo = pending ? priceLine(pending.product, pending.interval) : null
  const pendingTitle = pending
    ? PRODUCTS.find((p) => p.id === pending.product)?.title
    : ''

  return (
    <div className="mkt-price-buy">
      <p className="mkt-price-trial-note">
        <strong>7 Tage Trial</strong> — ohne Zahlungsdaten startet kein Trial.
        Erste Abbuchung erst danach, wenn du nicht vorher kündigst. Sync ist
        optional; Konto-Anmeldung nur für Kauf/Trial. Alle Preise{' '}
        <strong>inkl. USt.</strong>
      </p>

      {signedIn === false && (
        <p className="mkt-price-login">
          Noch nicht angemeldet?{' '}
          <Link to="/app">App öffnen</Link> → Einstellungen → Sync, dann hierher
          zurück.
        </p>
      )}

      <p className="mkt-price-kuendigung">
        <Link to="/vertraege-kuendigen">Verträge hier kündigen</Link>
      </p>

      <div className="mkt-price-slots">
        {PRODUCTS.map((p) => (
          <div key={p.id} className="mkt-price-slot">
            <h2>{p.title}</h2>
            <p className="mkt-price-amount">
              {p.month} inkl. USt. · {p.year} inkl. USt.
            </p>
            <p>{p.blurb}</p>
            <div className="mkt-price-buy-actions">
              <button
                type="button"
                className="mkt-btn mkt-btn-primary"
                disabled={busy != null}
                onClick={() => openOrder(p.id, 'month')}
              >
                {busy === `${p.id}:month` ? 'Weiter …' : 'Bestellen (Monat)'}
              </button>
              <button
                type="button"
                className="mkt-btn mkt-btn-ghost"
                disabled={busy != null}
                onClick={() => openOrder(p.id, 'year')}
              >
                {busy === `${p.id}:year` ? 'Weiter …' : 'Bestellen (Jahr)'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {pending && pendingInfo && (
        <div
          className="mkt-order-sheet"
          role="dialog"
          aria-modal
          aria-labelledby="mkt-order-title"
        >
          <div className="mkt-order-panel">
            <h2 id="mkt-order-title">Bestellübersicht</h2>
            <p>
              <strong>{pendingTitle}</strong> — {pendingInfo.label} ({pendingInfo.period})
            </p>
            <ul className="mkt-order-list">
              <li>
                <strong>7 Tage Trial</strong> mit hinterlegten Zahlungsdaten; erste
                Abbuchung nach Ablauf der Testphase, wenn nicht vorher gekündigt.
              </li>
              <li>{pendingInfo.renewal}</li>
              <li>
                Kündigung jederzeit zum Periodenende über{' '}
                <Link to="/vertraege-kuendigen">Verträge hier kündigen</Link>, das
                Stripe-Kundenportal („Abo verwalten“) oder per E-Mail.
              </li>
            </ul>
            <label className="mkt-form-check">
              <input
                type="checkbox"
                checked={agbOk}
                onChange={(e) => setAgbOk(e.target.checked)}
              />
              <span>
                Ich habe die{' '}
                <Link to="/agb" target="_blank" rel="noreferrer">
                  AGB
                </Link>{' '}
                und die{' '}
                <Link to="/widerruf" target="_blank" rel="noreferrer">
                  Widerrufsbelehrung
                </Link>{' '}
                gelesen und akzeptiere sie.
              </span>
            </label>
            <label className="mkt-form-check">
              <input
                type="checkbox"
                checked={withdrawalOk}
                onChange={(e) => setWithdrawalOk(e.target.checked)}
              />
              <span>
                Ich verlange ausdrücklich, dass mit der Bereitstellung des digitalen
                Dienstes vor Ablauf der Widerrufsfrist begonnen wird. Mir ist bekannt,
                dass ich mein Widerrufsrecht verliere, sobald der Vertrag vollständig
                erfüllt ist.
              </span>
            </label>
            <div className="mkt-order-actions">
              <button
                type="button"
                className="mkt-btn mkt-btn-primary"
                disabled={busy != null || !agbOk || !withdrawalOk}
                onClick={() => void confirmOrder()}
              >
                {busy ? 'Weiter zu Stripe …' : 'Zahlungspflichtig bestellen'}
              </button>
              <button
                type="button"
                className="mkt-btn mkt-btn-ghost"
                disabled={busy != null}
                onClick={() => setPending(null)}
              >
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}

      {msg && (
        <p className="mkt-price-buy-msg" role="status">
          {msg}
        </p>
      )}
    </div>
  )
}