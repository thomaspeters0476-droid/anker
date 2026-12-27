# Tagesanker — Stripe & Abrechnung

**Stand:** Dezember 2026  
**Preise auf der Site:** `/preise` zeigt **Bruttobeträge** und Trial-Hinweise.  
**Checkout öffentlich:** nur wenn `STRIPE_CHECKOUT_ENABLED=true` (und `STRIPE_CHOP_PACKS_ENABLED=true` für KI-Pakete).  
**Beta:** Flags typischerweise `false` — Apps gratis, Checkout-Buttons melden `checkout_disabled`.

**Konzept:** [SPENDENTOPF.md](./SPENDENTOPF.md) · **Schublade/Bundle:** [SCHUBLADE.md](./SCHUBLADE.md) §12a.

---

## Produktmodell (Kurz)

| Produkt | Monat | Jahr | Env (Beispiel-Namen) |
|---------|------:|-----:|----------------------|
| Tagesanker | 3,49 € | 34,90 € | `STRIPE_PRICE_MONTHLY` / `_YEARLY` |
| Schublade | 4,99 € | 49,90 € | `STRIPE_PRICE_SCHUBLADE_*` |
| Bundle | 7,49 € | 74,90 € | `STRIPE_PRICE_BUNDLE_*` |
| KI-Paket S/M/L | 0,99 / 2,49 / 4,99 € | — | `STRIPE_PRICE_CHOP_S/M/L` |

- **7 Tage Trial** mit hinterlegtem Zahlungsmittel; ohne Zahlungsdaten kein Trial-Start.
- Nach Trial: automatische Verlängerung (monatlich/jährlich), Kündigung über **Stripe-Kundenportal** oder Formular **Verträge kündigen** auf der Site.
- Checkout auf `/preise`: Pflicht-Checkboxen AGB + Widerrufsbelehrung; `legalAck` an die API.

Freischaltung gilt für das **Sync-Konto** (Supabase-User per E-Mail), inkl. nativer Apps — siehe [CAPACITOR.md](./CAPACITOR.md).

---

## Repo / APIs

| Teil | Pfad |
|------|------|
| Abo-Checkout | [`api/create-checkout-session.ts`](../api/create-checkout-session.ts) |
| KI-Pack-Checkout | [`api/create-chop-checkout.ts`](../api/create-chop-checkout.ts) |
| Customer Portal | [`api/create-portal-session.ts`](../api/create-portal-session.ts) |
| Abo-Status | [`api/entitlements.ts`](../api/entitlements.ts) |
| Webhook | [`api/stripe-webhook.ts`](../api/stripe-webhook.ts) |
| Client | [`src/billing/`](../src/billing/), [`PreiseBuy.tsx`](../src/marketing/PreiseBuy.tsx) |
| Paywall | [`PaywallGate.tsx`](../src/components/PaywallGate.tsx) + [`api/_entitlementRules.ts`](../api/_entitlementRules.ts) |

**Datenbank (Supabase):** u. a. `user_entitlements`, `stripe_webhook_events`, `spend_pot_ledger`, `chop_ai_*` — Migrationen unter `supabase/migrations/`.

---

## Stripe Dashboard (einmalig / Betrieb)

1. Eigenes Stripe-Konto (nicht mit anderen Projekten mischen).
2. Products/Prices in EUR (brutto inkl. MwSt.) — IDs in Vercel-Env.
3. **Customer Portal** aktivieren (Kündigen, Zahlungsmittel, Rechnungen).
4. Webhook: `https://tagesanker.de/api/stripe-webhook`  
   Events u. a. `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`  
   → `STRIPE_WEBHOOK_SECRET`
5. Subscription-Metadata empfohlen: `tier=tagesanker|schublade|bundle`, `user_id=<supabase uuid>`, `chop_monthly_credits=0|100|150`.

Zuerst Testmode (`sk_test_…` / `whsec_…`), dann Live-Rotation.

---

## Paywall

- Greift in `/app` und `/schublade` **nur** bei `STRIPE_CHECKOUT_ENABLED=true`.
- Ohne Flag: offene Beta, alle Kernfunktionen nutzbar.
- Mit Flag: gültiges Entitlement pro Produkt/Tier nötig (Trial zählt als aktiv).
- Einstellungen → Sync → **Abo verwalten** (Portal), wenn Stripe-Kunde existiert.

---

## Env-Vars (Vercel)

| Variable | Bedeutung |
|----------|-----------|
| `STRIPE_SECRET_KEY` | Secret API Key |
| `STRIPE_WEBHOOK_SECRET` | Webhook-Signatur |
| `STRIPE_PRICE_*` | Price-IDs (siehe `.env.example`) |
| `STRIPE_CHECKOUT_ENABLED` | `true` = Abo-Checkout + Paywall |
| `STRIPE_CHOP_PACKS_ENABLED` | `true` = KI-Pack-Checkout |
| `STRIPE_CHECKOUT_PREVIEW_TOKEN` | Header `x-tagesanker-checkout-preview` für interne Tests |
| `SPEND_POT_REPORT_TOKEN` | `GET /api/spend-pot-report` |
| `PUBLIC_SITE_URL` | z. B. `https://tagesanker.de` |

Zusätzlich Server-Supabase: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, JWT via Anon-Key.

Vollständige Liste: [`.env.example`](../.env.example) · Deploy: [DEPLOY.md](./DEPLOY.md).

---

## KI-Kontingent (Schublade)

- Free/Beta-Regeln und Abo-Gutschriften: Quoten in App + DB (`chop_ai_*`).
- Schublade-Abo: monatliche KI-Credits per Webhook `invoice.paid`; Bundle höher als Schublade allein.
- Nachkauf: Pack-Checkout + Wallet-API.

---

## Intern testen (Preview-Token)

```bash
curl -sS -X POST https://tagesanker.de/api/create-checkout-session \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SUPABASE_ACCESS_TOKEN>" \
  -H "x-tagesanker-checkout-preview: <PREVIEW_TOKEN>" \
  -d '{"product":"tagesanker","interval":"month","legalAck":{"agbAccepted":true,"digitalServiceEarlyStart":true,"withdrawalAcknowledged":true}}'
```

Ohne Preview und mit deaktiviertem Checkout → **503** `checkout_disabled`.  
Ohne Session → **401** `not_signed_in`.

---

## Spendentopf-Ledger

Bei `invoice.paid`: 5 % wiederkehrend (`pct_5`); freiwillige Top-ups 100 % (`topup`).  
Intern: `GET /api/spend-pot-report?period=month&format=md` mit `SPEND_POT_REPORT_TOKEN`.  
Öffentlicher Bericht: manuell — [SPENDENTOPF.md](./SPENDENTOPF.md).

---

## Verkaufsstart-Checkliste

1. Live-Prices und Keys in Vercel Production  
2. Webhook-Secret und Event-Log prüfen  
3. Portal-Link aus Einstellungen testen  
4. Kündigungsformular + E-Mail-Empfang testen  
5. `STRIPE_CHECKOUT_ENABLED=true` setzen und Paywall auf beiden Apps prüfen  
6. AGB/Datenschutz auf der Site mit tatsächlichem Leistungsumfang abgleichen