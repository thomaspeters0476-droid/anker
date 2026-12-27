# Tagesanker — Dokuhub

Zentrale Dokumentation für Produkt, Nutzer und Technik.  
Bei neuen Features: passende Spec hier pflegen und [`CHANGELOG.md`](./CHANGELOG.md) ergänzen.

| | |
|---|---|
| **Marke** | **Tagesanker** (UI, PWA, Mails) |
| **Domains** | [tagesanker.de](https://tagesanker.de) · [tagesanker.app](https://tagesanker.app) |
| **App** | https://tagesanker.de/app |
| **Schublade** | https://tagesanker.de/schublade |
| **Repo** | https://github.com/thomaspeters0476-droid/anker |
| **Status** | **Offene Beta** (nutzbar ohne Paywall); **Verkauf vorbereitet** (Stripe, Preise-UI, Paywall per Env-Flag) |
| **Stand** | Dezember 2026 |

Dateinamen mit Präfix `ANKER_` bleiben vorerst (Repo-Historie); Inhalt spricht von **Tagesanker**.

---

## Produkt

| Dokument | Inhalt |
|----------|--------|
| [ANKER_KONZEPT.md](./ANKER_KONZEPT.md) | Zweck, Haltung, Features, Abgrenzung, Scope |
| [ANKER_ROADMAP.md](./ANKER_ROADMAP.md) | Erledigt / jetzt / als Nächstes |
| [SCHUBLADE.md](./SCHUBLADE.md) | Modul Schublade: Zerkleinerung, Runden, KI, Store-Modell |
| [SPENDENTOPF.md](./SPENDENTOPF.md) | 5 % Brutto + Mehrzahlung → Sozialzugänge; Jahresüberschuss → ADHS-Forschung |
| [STRIPE.md](./STRIPE.md) | Checkout, Portal, Paywall-Flag, KI-Pakete, Webhook, Env |
| [anker-onepager.pdf](./anker-onepager.pdf) | Ein-Seiten-Überblick (Marketing) · Quelle: [anker-onepager.html](./anker-onepager.html) |

## Nutzer

| Dokument | Inhalt |
|----------|--------|
| [ANKER_ERSTE_SCHRITTE.md](./ANKER_ERSTE_SCHRITTE.md) | Schnelleinstieg (PWA, Plan, Fokus) |
| [ANKER_HANDBUCH.md](./ANKER_HANDBUCH.md) | Alle Funktionen im Detail (auch in der App unter Einstellungen) |

## Technik

| Dokument | Inhalt |
|----------|--------|
| [ARCHITEKTUR.md](./ARCHITEKTUR.md) | Routing, Screens, Module, Sync, Billing |
| [DATENMODELL.md](./DATENMODELL.md) | DayState, Prefs, localStorage, Schublade, Sync |
| [BUDDY.md](./BUDDY.md) | Ton, Kontext (`BuddyCtx`), Regeln |
| [DEPLOY.md](./DEPLOY.md) | Lokal, Vercel, APIs, Env-Vars, PWA, Domains |
| [CAPACITOR.md](./CAPACITOR.md) | Android-Apps (Tagesanker + Schublade), Play Store |
| [CHANGELOG.md](./CHANGELOG.md) | Release-Historie |
| [supabase/README.md](../supabase/README.md) | Sync-Projekt, Migrationen, E-Mail-Vorlagen |

---

## Einstieg für Entwickler

1. Root-[`README.md`](../README.md) lesen  
2. [`ARCHITEKTUR.md`](./ARCHITEKTUR.md) + [`DATENMODELL.md`](./DATENMODELL.md)  
3. Lokal: [`DEPLOY.md`](./DEPLOY.md) · Env-Vorlage: [`.env.example`](../.env.example)

## Rechtliches (öffentlich auf der Site)

Impressum, Datenschutz, AGB und Widerruf unter `/impressum`, `/datenschutz`, `/agb`, `/widerruf`.  
Vertragskündigung (§ 312k BGB): `/vertraege-kuendigen` → API `POST /api/contract-cancel`.  
Kontaktformular: `/kontakt`.