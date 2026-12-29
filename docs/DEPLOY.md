# Tagesanker — Deploy & Entwicklung

**Stand:** Dezember 2026

---

## Lokal

```bash
npm install
npm run dev          # Vite Dev-Server (Port 5173) — keine Serverless-APIs
npx vercel dev       # Vite + /api/* (braucht Env aus .env.local)
npm run build        # tsc -b && vite build → dist/
npm run preview      # Build lokal prüfen
npm run lint         # oxlint
npm run test         # Unit-Tests (tsx)
npm run test:e2e     # Playwright (Build erforderlich)
```

Secrets nie committen — Vorlage: [`.env.example`](../.env.example).

---

## One-Pager erzeugen

Quelle: [`docs/anker-onepager.html`](./anker-onepager.html)  
Skript: [`scripts/generate-onepager.mjs`](../scripts/generate-onepager.mjs)  
(Chrome oder Edge headless nötig)

```bash
node scripts/generate-onepager.mjs
```

Ausgabe: `docs/anker-onepager.pdf`

---

## Vercel

- Projekt deployt aus dem GitHub-Repo (Branch `main`)
- Build: `npm run build` → `dist/`
- Routen: [`vercel.json`](../vercel.json) (Rewrites für SPA + `/api/*`)
- Nach Push auf `main` typischerweise automatisches Deployment
- **Produktion:** `tagesanker.de` / `tagesanker.app` (gleiches Deployment)

### Öffentliche Routen (Auszug)

| Pfad | Inhalt |
|------|--------|
| `/` | Marketing-Landing |
| `/blog`, `/blog/:slug` | Blog |
| `/preise` | Preise, Trial-Checkout (gated), AGB-/Widerruf-Bestätigung |
| `/die-schublade` | Schublade-Landing |
| `/impressum`, `/datenschutz`, `/agb`, `/widerruf` | B2C-Rechtstexte |
| `/kontakt` | Kontaktformular |
| `/vertraege-kuendigen` | Kündigung ohne Login (E-Mail an Anbieterin) |
| `/app`, `/app/*` | Tagesanker-PWA |
| `/schublade`, `/schublade/*` | Schublade-App |
| `/api/*` | Serverless-Funktionen (siehe unten) |

PWA: `manifest.webmanifest` (Tagesanker), `manifest-schublade.webmanifest` (Schublade); `start_url` jeweils `/app` bzw. `/schublade`.

### Serverless-APIs (`api/`)

| Endpoint | Zweck |
|----------|--------|
| `POST /api/send-expired-sparks` | Geistesblitz-Ablauf-Mail (Resend) |
| `POST /api/sync-request-otp` | Sync-OTP anfordern |
| `POST /api/sync-verify-otp` | OTP prüfen, Supabase-Session |
| `GET /api/entitlements` | Abo-Status (JWT) |
| `POST /api/create-checkout-session` | Stripe-Abo-Checkout (gated) |
| `POST /api/create-portal-session` | Stripe-Kundenportal |
| `POST /api/create-chop-checkout` | KI-Häppchen-Paket kaufen (gated) |
| `GET` / `POST /api/chop-credits` | KI-Kontingent |
| `POST /api/chop-bites` | KI-Zerkleinerung (Azure OpenAI, Opt-in) |
| `POST /api/stripe-webhook` | Stripe-Events → Entitlements, Spendentopf, KI-Wallet |
| `GET /api/spend-pot-report` | Interner Spendentopf-Bericht (Token) |
| `POST /api/contact-form` | Kontaktformular |
| `POST /api/contract-cancel` | Vertragskündigung (öffentliches Formular) |
| `POST /api/delete-account` | Kontolöschung (authentifiziert) |

`chop-bites`: `maxDuration` 30 s in `vercel.json`.

---

## Env-Vars

Alle Namen und Kommentare: [`.env.example`](../.env.example). Übersicht:

### E-Mail (Resend Standard · optional Lettermint)

Umschaltung nur über `EMAIL_PROVIDER=lettermint`. Allein `LETTERMINT_API_KEY` aktiviert Lettermint **nicht**.

| Variable | Pflicht | Hinweis |
|----------|---------|---------|
| `RESEND_API_KEY` | ja (wenn `EMAIL_PROVIDER` fehlt oder `resend`) | Domain `tagesanker.de` im Resend-Account verifizieren |
| `RESEND_FROM` | ja (Absender) | z. B. `Tagesanker <noreply@tagesanker.de>` — gilt auch im Lettermint-Modus, sofern `LETTERMINT_FROM` leer |
| `RESEND_REPLY_TO` | nein | Reply-To (optional; im Lettermint-Modus übersteuerbar mit `LETTERMINT_REPLY_TO`) |
| `EMAIL_PROVIDER` | nein | `lettermint` = Lettermint REST (`POST https://api.lettermint.co/v1/send`); sonst Resend |
| `LETTERMINT_API_KEY` | ja (wenn `EMAIL_PROVIDER=lettermint`) | **Projekt-Token** `lm_…` (nicht Team-Token `lm_team_…`) |
| `LETTERMINT_ROUTE` | nein | Default `outgoing` (transaktional) |
| `LETTERMINT_FROM` / `LETTERMINT_REPLY_TO` | nein | optionale Absender-/Reply-To-Overrides |
| `VITE_EMAIL_PROVIDER` | nein | `lettermint` spiegelt `EMAIL_PROVIDER` für Datenschutz/UI im Frontend-Build |
| `CONTACT_FORM_TO` | nein | Empfänger Kontakt/Kündigung (Default `info@tagesanker.de`) |

Lettermint-Mails senden immer mit deaktiviertem Öffnungs-/Klick-Tracking (`settings.track_opens/clicks: false`).

Ohne passende Mail-Env: betroffene APIs liefern **503** (Fehler wird geloggt); abgelaufene Geistesblitze mit gesetzter E-Mail werden in der App **nicht** still gelöscht.

### Supabase (Client — Geräte-Sync)

| Variable | Pflicht |
|----------|---------|
| `VITE_SUPABASE_URL` | ja für Sync |
| `VITE_SUPABASE_ANON_KEY` | ja für Sync |
| `VITE_SUPABASE_DB_SCHEMA` | nein (Default `public`) |

Ohne Client-Env: App läuft local-first; Sync-UI „nicht konfiguriert“. Setup: [`supabase/README.md`](../supabase/README.md).

### Supabase (Server)

| Variable | Pflicht |
|----------|---------|
| `SUPABASE_URL` | ja für OTP, Stripe, Löschung |
| `SUPABASE_SERVICE_ROLE_KEY` | ja — **nur Server**, nie im Client |
| `SUPABASE_DB_SCHEMA` | nein (Default `public`; PostgREST-Schema) |
| `SUPABASE_ANON_KEY` | optional — JWT-Verify, falls nicht aus `VITE_*` gelesen |

### Stripe (Abo, KI-Pakete, Spendentopf)

Siehe [`STRIPE.md`](./STRIPE.md). Wichtig:

- `STRIPE_CHECKOUT_ENABLED=true` → öffentlicher Abo-Checkout **und** Paywall in `/app` + `/schublade`
- `STRIPE_CHOP_PACKS_ENABLED=true` → KI-Pack-Checkout
- Beta: beide typischerweise `false` — Apps gratis nutzbar, Preise-Seite zeigt Beträge

Weitere: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, Price-IDs, `PUBLIC_SITE_URL`, optional `STRIPE_CHECKOUT_PREVIEW_TOKEN`, `SPEND_POT_REPORT_TOKEN`.

### Azure OpenAI (Schublade — KI-Häppchen)

| Variable | Pflicht |
|----------|---------|
| `AZURE_OPENAI_ENDPOINT` | ja für KI |
| `AZURE_OPENAI_KEY` | ja |
| `AZURE_OPENAI_DEPLOYMENT` | ja |
| `AZURE_OPENAI_API_VERSION` | nein (Default in Code) |

Ohne Azure: manuelles Schneiden in der Schublade funktioniert; „Mit KI vorschlagen“ meldet fehlende Konfiguration.

---

## PWA & Betrieb

- Service Worker: `autoUpdate` (vite-plugin-pwa)
- Nach Deploy ggf. hart neu laden / SW aktualisieren lassen
- iOS: Install nur über Safari „Zum Home-Bildschirm“; Push eingeschränkt vs. Desktop/Android
- Nach Domain-/Origin-Wechsel: PWA ggf. neu installieren

Siehe Install-UI (`PwaGuide`) in der App.

---

## Repo

- https://github.com/thomaspeters0476-droid/anker
- Dokumentation: dieser Ordner [`docs/`](./README.md)