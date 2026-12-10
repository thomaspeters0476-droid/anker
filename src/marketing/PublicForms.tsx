import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PROVIDER, setPageMeta } from './site'
import { apiUrl } from '../native/platform'

type FormStatus =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'ok'; message: string }
  | { kind: 'error'; message: string }

function FormShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  useEffect(() => {
    setPageMeta(`${title} — Tagesanker`, description)
  }, [title, description])

  return (
    <main className="mkt-main mkt-narrow">
      <article className="mkt-legal">
        <header className="mkt-page-head">
          <h1>{title}</h1>
        </header>
        <div className="mkt-prose mkt-prose-legal">{children}</div>
        <p className="mkt-legal-nav">
          <Link to="/impressum">Impressum</Link>
          {' · '}
          <Link to="/datenschutz">Datenschutz</Link>
        </p>
      </article>
    </main>
  )
}

function Honeypot() {
  return (
    <div className="mkt-form-hp" aria-hidden>
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}

async function postJson(path: string, body: Record<string, unknown>) {
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean
    error?: string
    missing?: string[]
  } | null
  return { res, data }
}

export function KontaktPage() {
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle' })

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (String(fd.get('website') ?? '').trim()) {
      setStatus({
        kind: 'ok',
        message: 'Danke — wir melden uns, sobald wir können.',
      })
      return
    }
    setStatus({ kind: 'busy' })
    const { res, data } = await postJson('/api/contact-form', {
      name: fd.get('name'),
      email: fd.get('email'),
      message: fd.get('message'),
      website: fd.get('website'),
    })
    if (res.ok && data?.ok) {
      setStatus({
        kind: 'ok',
        message:
          'Danke! Deine Nachricht ist bei uns eingegangen. Wir antworten in der Regel per E-Mail.',
      })
      e.currentTarget.reset()
      return
    }
    if (data?.error === 'mail_not_configured' && data.missing?.length) {
      setStatus({
        kind: 'error',
        message: `Das Formular ist gerade nicht erreichbar (Server-Konfiguration: ${data.missing.join(', ')}). Bitte schreib uns direkt an ${PROVIDER.email}.`,
      })
      return
    }
    if (res.status === 429) {
      setStatus({
        kind: 'error',
        message: 'Zu viele Anfragen in kurzer Zeit. Bitte später nochmal oder per E-Mail.',
      })
      return
    }
    setStatus({
      kind: 'error',
      message: `Senden hat nicht geklappt. Bitte später nochmal oder an ${PROVIDER.email}.`,
    })
  }

  return (
    <FormShell
      title="Kontakt"
      description="Kontaktformular von Tagesanker — schneller Kontakt neben der E-Mail-Adresse im Impressum."
    >
      <p>
        Du erreichst uns auch per E-Mail unter{' '}
        <a href={`mailto:${PROVIDER.email}`}>{PROVIDER.email}</a>. Über dieses Formular geht
        deine Anfrage an dieselbe Adresse.
      </p>
      <form className="mkt-form" onSubmit={(e) => void onSubmit(e)}>
        <Honeypot />
        <label>
          Name *
          <input name="name" type="text" required autoComplete="name" maxLength={120} />
        </label>
        <label>
          E-Mail *
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={200}
          />
        </label>
        <label>
          Nachricht *
          <textarea name="message" required rows={6} maxLength={4000} />
        </label>
        <p className="mkt-form-hint">
          Wir verarbeiten deine Angaben nur zur Bearbeitung dieser Anfrage (Art.&nbsp;6 Abs.&nbsp;1
          lit.&nbsp;b DSGVO). Details in der{' '}
          <Link to="/datenschutz#kontaktformular">Datenschutzerklärung</Link>.
        </p>
        <button
          type="submit"
          className="mkt-btn mkt-btn-primary"
          disabled={status.kind === 'busy'}
        >
          {status.kind === 'busy' ? 'Senden …' : 'Nachricht senden'}
        </button>
        {status.kind === 'ok' && (
          <p className="mkt-form-msg mkt-form-msg-ok" role="status">
            {status.message}
          </p>
        )}
        {status.kind === 'error' && (
          <p className="mkt-form-msg mkt-form-msg-err" role="alert">
            {status.message}
          </p>
        )}
      </form>
    </FormShell>
  )
}

export function VertraegeKuendigenPage() {
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle' })

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (String(fd.get('website') ?? '').trim()) {
      setStatus({
        kind: 'ok',
        message: 'Deine Kündigung wurde übermittelt (Bestätigung per E-Mail, sobald bearbeitet).',
      })
      return
    }
    if (!fd.get('confirm')) {
      setStatus({
        kind: 'error',
        message: 'Bitte bestätige die Kündigung mit der Checkbox.',
      })
      return
    }
    setStatus({ kind: 'busy' })
    const { res, data } = await postJson('/api/contract-cancel', {
      name: fd.get('name'),
      email: fd.get('email'),
      syncEmail: fd.get('syncEmail'),
      product: fd.get('product'),
      note: fd.get('note'),
      confirm: true,
      website: fd.get('website'),
    })
    if (res.ok && data?.ok) {
      setStatus({
        kind: 'ok',
        message:
          'Danke — deine Kündigung ist eingegangen. Wir bestätigen sie in der Regel per E-Mail. Bei Abos endet die Leistung zum nächstmöglichen Vertragszeitpunkt (siehe AGB).',
      })
      e.currentTarget.reset()
      return
    }
    if (data?.error === 'mail_not_configured' && data.missing?.length) {
      setStatus({
        kind: 'error',
        message: `Das Formular ist gerade nicht erreichbar (${data.missing.join(', ')}). Kündigung bitte per E-Mail an ${PROVIDER.email}.`,
      })
      return
    }
    if (res.status === 429) {
      setStatus({
        kind: 'error',
        message: 'Zu viele Anfragen. Bitte später nochmal oder per E-Mail kündigen.',
      })
      return
    }
    setStatus({
      kind: 'error',
      message: `Übermittlung fehlgeschlagen. Bitte kündige in Textform an ${PROVIDER.email}.`,
    })
  }

  return (
    <FormShell
      title="Verträge hier kündigen"
      description="Öffentliches Kündigungsformular für Tagesanker-Abos und entgeltliche Verträge — ohne Login."
    >
      <p>
        Hier kannst du entgeltliche Verträge mit {PROVIDER.name} kündigen, ohne dich anzumelden.
        Alternativ: Stripe-Kundenportal in den App-Einstellungen unter „Abo verwalten“ oder
        E-Mail an <a href={`mailto:${PROVIDER.email}`}>{PROVIDER.email}</a>.
      </p>
      <form className="mkt-form" onSubmit={(e) => void onSubmit(e)}>
        <Honeypot />
        <label>
          Name *
          <input name="name" type="text" required autoComplete="name" maxLength={120} />
        </label>
        <label>
          E-Mail (für Rückfragen &amp; Bestätigung) *
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={200}
          />
        </label>
        <label>
          Sync-/Konto-E-Mail (falls abweichend)
          <input
            name="syncEmail"
            type="email"
            autoComplete="email"
            maxLength={200}
            placeholder="optional"
          />
        </label>
        <label>
          Was möchtest du kündigen? *
          <select name="product" required defaultValue="">
            <option value="" disabled>
              Bitte wählen
            </option>
            <option value="tagesanker">Tagesanker-Abo</option>
            <option value="schublade">Schublade-Abo</option>
            <option value="bundle">Bundle-Abo</option>
            <option value="ki-paket">KI-Paket (Einmalkauf)</option>
            <option value="sonstiges">Sonstiges / unsicher</option>
          </select>
        </label>
        <label>
          Hinweis (optional)
          <textarea
            name="note"
            rows={3}
            maxLength={2000}
            placeholder="z. B. gewünschter Kündigungstermin"
          />
        </label>
        <label className="mkt-form-check">
          <input name="confirm" type="checkbox" required />
          <span>
            Ich kündige hiermit den gewählten Vertrag zum nächstmöglichen ordentlichen Termin und
            bestätige, dass diese Erklärung verbindlich ist.
          </span>
        </label>
        <p className="mkt-form-hint">
          Verarbeitung zur Bearbeitung der Kündigung:{' '}
          <Link to="/datenschutz#kuendigungsformular">Datenschutzerklärung</Link>.
        </p>
        <button
          type="submit"
          className="mkt-btn mkt-btn-primary"
          disabled={status.kind === 'busy'}
        >
          {status.kind === 'busy' ? 'Senden …' : 'Kündigung absenden'}
        </button>
        {status.kind === 'ok' && (
          <p className="mkt-form-msg mkt-form-msg-ok" role="status">
            {status.message}
          </p>
        )}
        {status.kind === 'error' && (
          <p className="mkt-form-msg mkt-form-msg-err" role="alert">
            {status.message}
          </p>
        )}
      </form>
    </FormShell>
  )
}