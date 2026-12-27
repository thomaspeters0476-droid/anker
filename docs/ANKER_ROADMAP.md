# Tagesanker — Roadmap

**Konzept:** [ANKER_KONZEPT.md](./ANKER_KONZEPT.md) · **Stand:** Dezember 2026

**Beta:** Apps unter `/app` und `/schublade` sind ohne Paywall nutzbar, solange der Server **`STRIPE_CHECKOUT_ENABLED`** nicht auf `true` steht. Preise und Checkout-UI sind vorbereitet; Verkaufsstart = Flag + ggf. Live-Stripe-Keys.

---

## Erledigt (bis Ende 2026)

| Thema | Stand |
|-------|--------|
| Kern Tagesanker | Plan → Fokus → Done, Kapazität, Carry, Geistesblitze, Feierabend, Soft Freeze, Runterregeln |
| Marketing & SEO | Landing, Blog, `robots.txt` / `sitemap.xml`, Schublade-Landing |
| Recht (B2C) | Impressum, Datenschutz, AGB, Widerruf; Kontakt; **Verträge kündigen** (`/vertraege-kuendigen`) |
| Preise-UI | Beträge auf `/preise`, AGB-/Widerruf-Bestätigung vor Checkout |
| Sync | OTP (Resend), Supabase Session, E2E-Verschlüsselung, Konflikt-UI, Markdown-Backup, Kontolöschung |
| Schublade (App) | Modul live: manuell + KI-Häppchen, Runden, Fristen, Cap, KI-Kontingent |
| Stripe | Checkout (gated), Portal, Webhook, Entitlements, Paywall-Logik, KI-Pakete, Spendentopf-Ledger |
| i18n | DE/EN in der App |
| Android | Capacitor für Tagesanker + Schublade (eigene `appId`) |
| Sicherheit | Auth-Härtung, RPC-Limits, abhängige Updates (npm audit), CSP |
| Tests | Unit + E2E-Smoke in CI |

---

## Jetzt / kurz vor Verkaufsstart

| Thema | Ziel |
|-------|------|
| **Verkauf freischalten** | `STRIPE_CHECKOUT_ENABLED=true` (und ggf. Live-Keys), Webhook + Portal in Produktion prüfen, Paywall-Verhalten QA |
| **Play Store** | Listings, Signing, Policy Abrechnung Web vs. IAP — [CAPACITOR.md](./CAPACITOR.md) |
| **Spendentopf öffentlich** | Manueller Jahresbericht; interner Report via API bereits möglich |
| Buddy | mehr Situationen, Ton unverändert entlastend |
| PWA / Native | Erinnerungen und Kaltstart weiter stabilisieren |

---

## Später

| Thema | Hinweis |
|-------|---------|
| **iOS (Capacitor)** | gleiches Web-Bundle, eigenes Listing |
| Optional KI-Buddy | opt-in, kurz — Kosten/Datenschutz klären (≠ Schubladen-KI-Häppchen) |
| Weitere EU-Sprachen | i18n vorbereitet |
| Mood-Historie / Reports | bewusst nicht geplant |

---

## Bewusst zurückgestellt

- Scores, Streaks, Leaderboards
- „Produktivitäts-Reports“
- Werbung in der App
- Soziales / Buddy-zu-Buddy-Chat als Pflicht

---

## Entscheidungslog (Auszug)

| Datum | Entscheidung |
|-------|----------------|
| Jul 2026 | Marke **Tagesanker**, Domains `.de` / `.app`, Marketing `/` + App `/app` |
| Aug 2026 | Stripe-Vorbereitung, KI-Wallets, Schublade als Pflicht-Abo-Produkt; Bundle günstiger als Summe |
| Aug–Dez 2026 | Sync E2E, Paywall an Env gekoppelt, zwei Android-Pakete, B2C-Kündigung + Checkout-Rechtliches (#4) |
| Dez 2026 | Konfigurierbares Supabase-Schema per Env (`VITE_SUPABASE_DB_SCHEMA` / `SUPABASE_DB_SCHEMA`) |