# Tagesanker — Architektur

**Stand:** Dezember 2026  
**Stack:** Vite 8 · React 19 · TypeScript · React Router 7 · vite-plugin-pwa · i18next (DE/EN) · jsPDF · Supabase (optional) · Stripe (Server)

**Persistenz:** `localStorage` local-first; optional Cloud-Sync nach OTP + Sync-Passwort, **Ende-zu-Ende verschlüsselt** (Envelope in `user_state`, Medien in Storage `sync-blobs`). Ohne Sync: kein Login-Zwang.

Produktkontext: [ANKER_KONZEPT.md](./ANKER_KONZEPT.md) · Daten: [DATENMODELL.md](./DATENMODELL.md)

---

## Routing

Einstieg: [`src/main.tsx`](../src/main.tsx)

- **Web:** `BrowserRouter` — Marketing unter `/`, Apps unter `/app` und `/schublade`
- **Native (Capacitor):** `HashRouter`, Start je nach Produkt (`#/app` oder `#/schublade`)

| Bereich | Komponente |
|---------|------------|
| Marketing | `MarketingLayout` + Landing, Blog, Preise, Legal, Kontakt, Kündigung |
| Tagesanker | `AppEntry` → [`App.tsx`](../src/App.tsx) |
| Schublade | `SchubladeEntry` → [`SchubladeApp.tsx`](../src/SchubladeApp.tsx) |

Rechtstexte: [`src/marketing/LegalPages.tsx`](../src/marketing/LegalPages.tsx) · Checkout-UI Preise: [`PreiseBuy.tsx`](../src/marketing/PreiseBuy.tsx)

---

## Tagesanker — Screen-Flow

State-Machine in [`App.tsx`](../src/App.tsx) (ohne URL-Unterrouten):

```mermaid
flowchart LR
  Intro --> Plan
  Plan -->|Tag_starten| Fokus
  Fokus -->|alles_settled| Done
  Done -->|Neuen_Tag_planen| Plan
  Fokus -->|Arbeit_durch| Feierabend
  Feierabend --> Fokus
```

| Screen | Bedingung | Datei |
|--------|-----------|--------|
| Intro | `!anker-intro-seen` bzw. manuell | `components/Intro.tsx` |
| plan | Default / nicht gestartet | `screens/PlanScreen.tsx` |
| focus | `day.started` | `screens/FocusScreen.tsx` |
| done | gestartet und alle Tasks `done`/`skipped` | `screens/DoneScreen.tsx` |

Jeder `day`-State-Change → `saveDay(day)` (Effect in `App.tsx`).

**Paywall:** [`PaywallGate.tsx`](../src/components/PaywallGate.tsx) nur wenn `STRIPE_CHECKOUT_ENABLED=true` auf dem Server und kein gültiges Entitlement — siehe [`api/_entitlements.ts`](../api/_entitlements.ts).

---

## Modulübersicht (`src/`)

```
src/
  main.tsx             Router, SEO, Native-Boot
  App.tsx / SchubladeApp.tsx
  types.ts             DayState, Task, Life-Helpers
  storage.ts           localStorage, Carry, Vault, Prefs, rollDayForward, Snapshots
  sync/                OTP-Auth, pull/push, E2E-Crypto, Vault, Outbox, deleteAccount
  billing/             entitlements.ts, Client-Cache
  drawer/              Schublade-Logik, KI-Quota, chopPacks
  backup/              Markdown-Export/Import
  capacity.ts, mood.ts, buddy.ts, softFreeze.ts, notifications.ts
  exportSparks.ts, pwa.ts, i18n/
  screens/             Plan, Fokus, Done
  components/          Intro, SyncSettings, PaywallGate, SparkVault, Handbook, …
  marketing/           Site, Blog, Legal, Preise
```

---

## Schublade (Kurz)

Eigenes Shell unter `/schublade`: Eingang, Zerkleinerung (manuell + optional KI über `POST /api/chop-bites`), Runden, Fristen, Cap.  
Produkt-Spec: [SCHUBLADE.md](./SCHUBLADE.md).

---

## Sync (optional)

- Supabase-Projekt nur für Tagesanker — [`supabase/README.md`](../supabase/README.md)
- Anmeldung: E-Mail-OTP (Resend), keine klassischen Passwörter für Login
- Nach Login: Sync-Passwort + Recovery-Code (clientseitig); Payload verschlüsselt
- Konflikte: Last-Write-Wins + UI-Banner bei abweichendem Stand
- Konto: Markdown-Backup, `POST /api/delete-account`

---

## Abrechnung (Stripe)

- Server: Checkout-Session, Portal, Webhook → `user_entitlements`, `chop_ai_*`, `spend_pot_ledger`
- Client: Entitlements-API, Einstellungen → „Abo verwalten“
- Freischaltung über **Sync-Konto** (E-Mail), nicht über Store-App-ID allein — siehe [CAPACITOR.md](./CAPACITOR.md)

Details: [STRIPE.md](./STRIPE.md).

---

## Domänenregeln (kurz)

| Regel | Ort |
|-------|-----|
| Nächste Aufgabe: erst Arbeit, dann Alltag | `activateNext` in `FocusScreen.tsx` |
| Vault offen nur wenn Arbeit settled | `workTasksSettled` in `types.ts` |
| Tag rollen + Carry | `rollDayForward` in `storage.ts` |
| Mood skaliert Baseline, nicht Prefs-Historie | `mood.ts` + PlanScreen |
| Soft Freeze bei `visibilitychange` | `FocusScreen.tsx` |

---

## UI / Geräte

Die Apps sind **ein Fokus-Strom**, nicht ein Desktop-Dashboard. Shell-Breiten über CSS-Variablen in [`src/index.css`](../src/index.css).

---

## PWA

- Plugin: `vite-plugin-pwa` in [`vite.config.ts`](../vite.config.ts)
- Manifest DE, `display: standalone`, `registerType: 'autoUpdate'`
- Security-Header + CSP in [`vercel.json`](../vercel.json) (Stripe-Frames, Supabase)

---

## Tests & CI

- Unit: `scripts/run-unit-tests.mjs`
- E2E: Playwright (`e2e/`) in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)