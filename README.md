# Tagesanker

**Eine Sache. Realistisch. Zurückfinden.**

Web-App für fokussiertes Tagesarbeiten — ADHS-freundlich: wenig planen, eine Sache, sanft zurückfinden. Entlasten, nicht bewerten.

| | |
|---|---|
| **Domains** | [tagesanker.de](https://tagesanker.de) · [tagesanker.app](https://tagesanker.app) |
| **App** | https://tagesanker.de/app |
| **Schublade** | https://tagesanker.de/schublade |
| **Preise & Beta** | https://tagesanker.de/preise |
| **Repo** | https://github.com/thomaspeters0476-droid/anker |
| **Dokumentation** | [`docs/README.md`](docs/README.md) ← **Dokuhub** |
| **One-Pager** | [`docs/anker-onepager.pdf`](docs/anker-onepager.pdf) |

Kurzform in Texten/Buddy: manchmal noch „Anker“ — die Marke heißt **Tagesanker**.

---

## Haltung

- **Kapazitätsbremse** statt „alles rein“
- **Eine aktive Aufgabe** — der Rest wartet absichtlich
- **Alltag zählt** gleichwertig — Stabilität vor „Produktivität“
- **App-Buddy** warm / kurz / klar, nicht bewertend
- **Local-first** — Daten zuerst auf dem Gerät; optional **Geräte-Sync** (OTP, Ende-zu-Ende-verschlüsselt)

---

## Produktstand (Dezember 2026)

| Bereich | Kurz |
|---------|------|
| **Tagesanker** | Plan → Fokus → Done, PWA unter `/app`, optional **Capacitor-Android** |
| **Die Schublade** | Modul unter `/schublade` — Zerkleinerung, Runden, KI-Häppchen, eigenes Android-Paket |
| **Marketing** | Landing, Blog, **Preise** mit Beträgen (Checkout per Flag), B2C-Rechtstexte inkl. **Verträge kündigen** |
| **Beta** | Offene Beta: Apps nutzbar **ohne Paywall**, solange `STRIPE_CHECKOUT_ENABLED` nicht `true` ist |
| **Abo (Stripe)** | Tagesanker, Schublade, Bundle; 7-Tage-Trial mit Zahlungsmittel; Kundenportal + Kündigungsformular |
| **Sync** | Supabase + OTP-Mail; Backup/Wiederherstellung als Markdown; Kontolöschung |

Details: [`docs/README.md`](docs/README.md) · Abrechnung: [`docs/STRIPE.md`](docs/STRIPE.md) · Deploy: [`docs/DEPLOY.md`](docs/DEPLOY.md)

---

## Schnellstart (Dev)

```bash
npm install
npm run dev          # Vite — Server-APIs nur mit npx vercel dev
npm run test         # Unit-Tests
npm run test:e2e     # Playwright (nach npm run build)
```

Build, Vercel, Env-Vars: [`docs/DEPLOY.md`](docs/DEPLOY.md)  
Store-Apps (Capacitor / Play Store): [`docs/CAPACITOR.md`](docs/CAPACITOR.md)

---

## Dokumentation

Alles Weitere liegt unter **[`docs/`](docs/README.md)**:

- Produkt: Konzept, Roadmap, Schublade, Spendentopf, Stripe  
- Nutzer: Erste Schritte, Handbuch  
- Technik: Architektur, Datenmodell, Buddy, Changelog  

Bei Features: Spec in `docs/` und Eintrag in `docs/CHANGELOG.md` mitziehen.