# Tagesanker — Handbuch

Alle Funktionen aus Nutzersicht. Schnellstart: [ANKER_ERSTE_SCHRITTE.md](./ANKER_ERSTE_SCHRITTE.md).

**In der App:** Plan → Einstellungen → **Handbuch öffnen**  
**Stand:** Dezember 2026

> Die In-App-Version (`src/components/Handbook.tsx`) und dieses Dokument sollen inhaltlich übereinstimmen. Bei Änderungen beides anpassen.

---

## Inhaltsverzeichnis

1. [Bildschirme](#1-bildschirme)
2. [Plan](#2-plan)
3. [Fokus](#3-fokus)
4. [Abschluss (Done)](#4-abschluss-done)
5. [Einstellungen](#5-einstellungen)
6. [Geistesblitze](#6-geistesblitze)
7. [Runterregeln (Notfall)](#7-runterregeln-notfall)
8. [Daten auf dem Gerät](#8-daten-auf-dem-gerät)
9. [Sync, Backup & Abo](#9-sync-backup--abo)
10. [Die Schublade (Hinweis)](#10-die-schublade-hinweis)

---

## 1. Bildschirme

| Screen | Wann |
|--------|------|
| Einführung | Erster Start (oder manuell erneut) |
| Plan | Tag noch nicht gestartet / nach Reset |
| Fokus | Tag gestartet, Aufgaben laufen |
| Done | Alle Aufgaben erledigt oder übersprungen |

---

## 2. Plan

### Zwei Morgen-Varianten

| | **Kurzer Morgen** (Standard) | **Voller Plan** |
|---|------------------------------|-----------------|
| Gut für | ruhigen Start, weniger Entscheidungen | Überblick und direkte Kontrolle |
| Siehst du | Stimmung → Offenes → Start; Rest unter „Noch etwas planen“ | Arbeit, Alltag, Größen sofort |
| Wechsel | Einstellungen → **„Kurzer Morgen“** an/aus | dasselbe |

### Buddy-Karte

Kurzer Text oben: Gruß, Stimmungshinweis, Hinweis auf offene Aufgaben vom letzten Durchgang.

### Tagesgefühl

- **Ziemlich gut** — normale Menge und Zeiten  
- **Geht so** — weniger Punkte, etwas längere Boxen  
- **Heute eher schwer** — deutlich weniger, mehr Zeit  

Nur für heute. Keine Bewertung über Tage.

### Arbeit

- Titel + Größe (Klein / Mittel / Groß)
- Punkte und Minuten siehe Konzept
- Entfernen mit ✕ an der Zeile
- Wenn Kapazität voll: Buddy warnt, Hinzufügen blockiert

### Alltag

- Liste der heutigen Anker + ✕ zum Entfernen vom **heutigen** Plan
- Chips: Vorschläge; × am Chip = **dauerhaft nicht mehr vorschlagen**
- Eigene Anker bleiben als Vorschlag gespeichert
- Limit: einstellbar (max. 5)

### Noch offen

- Offene Aufgaben vom letzten Tag / „Neuen Tag planen“
- Auswählen → **Übernehmen** (Kapazität beachten) oder **Verwerfen**

### Tag starten

Nur aktiv, wenn mindestens eine Aufgabe geplant ist. Danach Fokus-Screen.

---

## 3. Fokus

### Aktive Aufgabe

- Art (Arbeit / Alltag), Größe, Timer, Fortschritt
- **Pause / Weiter**, **Fertig**, **Später / überspringen**
- Warteschlange sichtbar, aber „nicht jetzt“

### Check-in

In einstellbaren Abständen (Default 20 Min.):

- Ja, noch dabei  
- Abgeschweift — zurück  
- Pause  

### Feierabend

Wenn keine Arbeitsaufgabe mehr offen (erledigt/übersprungen):

- Banner / Buddy: Geistesblitze frei
- Alltag kann noch folgen — ohne den Speicher wieder zu sperren

### Weicher Freeze

App/Tab verlassen → Timer pausiert. Zurück → Buddy begrüßt.  
Optionale Mitteilungen je nach Freeze-Einstellung.

### Tag beenden

Offene Aufgaben werden als übersprungen markiert → Done-Screen.

---

## 4. Abschluss (Done)

- Buddy-Zusammenfassung (ohne Schuld bei 0 fertig)
- Liste Geschafft / Offen gelassen
- Geistesblitze ansehen (wenn freigeschaltet)
- **Neuen Tag planen** → Offenes wird gemerkt, leerer Plan

---

## 5. Einstellungen

Am unteren Rand des Plans (aufklappbar):

| Einstellung | Wirkung |
|-------------|---------|
| **Kurzer Morgen** | an = dünner Start; aus = voller Plan |
| Kapazität S/M/L | Wie viele Arbeitsaufgaben welcher Größe |
| Alltagsanker max. | 1–5 |
| Buddy-Ton | warm / kurz / klar |
| Check-in-Intervall | 10–40 Min. |
| Erinnerungen | Browser-Notifications |
| Weicher Freeze | an/aus; Away-Nudges aus/einmal/wiederholen |
| Einführung-Button | auf der Oberfläche zeigen oder nur über Einstellungen |
| PWA-Anleitung | Install-Hinweise |
| **Sprache** | Deutsch / Englisch |
| **Geräte-Sync** | OTP-Anmeldung, Sync-Passwort, manuell synchronisieren — siehe §9 |
| **Handbuch** | dieses Handbuch in der App öffnen |

---

## 6. Geistesblitze

| Aktion | Beschreibung |
|--------|----------------|
| Parken | Notiz, Zeichnung oder kurze Sprachnotiz |
| Speicher | Ansehen erst nach erledigter/übersprungener **Arbeit** |
| Haltbarkeit | max. **7 Tage** |
| E-Mail (optional) | unter Einstellungen — nach 7 Tagen Zusendung, **dann** Löschen |
| Ohne E-Mail | nach 7 Tagen still löschen (beim nächsten Öffnen der App) |
| Löschen | im offenen Speicher pro Eintrag |
| Export | Kopieren, Textdatei, PDF, Audio |

Große Skizzen können die Mail-Grenze sprengen — dann Hinweis in der Mail, vorher in der App exportieren. Audio ist auf **60 Sekunden** begrenzt und wird in der Regel mitgeschickt.

Technik/Betrieb: [DEPLOY.md](./DEPLOY.md) (`RESEND_*` auf Vercel).

---

## 7. Runterregeln (Notfall)

Oben rechts: Button **„Ruhe“** — immer erreichbar (außer Einführung). Einmaliger Hinweis erklärt ihn.

Öffnet einen ruhigen Vollbild-Modus. Timer und Aufgaben sind ausgeblendet; im Fokus pausiert der Timer.

| Impuls | Inhalt |
|--------|--------|
| Atmen | Pulsierender Kreis (4 s ein / 6 s aus) |
| Sinne | 5-4-3-2-1-Impulse vom Buddy |
| Körper | Kühle ins Gesicht / Wasser / Hand auf die Brust |

**Ich bin wieder da** schließt den Modus. Der Timer bleibt pausiert — Fortsetzen ohne Druck.

---

## 8. Daten auf dem Gerät

- **Local-first:** Plan, Fokus, Geistesblitze und Einstellungen liegen zuerst in `localStorage` dieses Browsers bzw. der installierten PWA.
- Anderer Browser / Daten löschen ohne Sync = Stand weg — deshalb optional Sync oder Markdown-Backup (§9).
- Ohne Anmeldung ist die App voll nutzbar (Beta ohne Paywall, solange kein Verkaufsschalter aktiv ist).

Technik: [DATENMODELL.md](./DATENMODELL.md).

---

## 9. Sync, Backup & Abo

Unter **Einstellungen → Sync**:

| Thema | Nutzer |
|-------|--------|
| **Anmeldung** | E-Mail eingeben → Code per Mail → Supabase-Session |
| **Sync-Passwort** | Verschlüsselt den Cloud-Stand; Recovery-Code sicher aufbewahren |
| **Synchronisieren** | Manuell hoch-/runterladen; bei Konflikt Hinweis in den Einstellungen |
| **Markdown-Backup** | Export/Import lesbarer Sicherung |
| **Konto löschen** | Entfernt Cloud-Daten (irreversibel) |
| **Abo verwalten** | Stripe-Kundenportal (Kündigung, Zahlungsmittel), sobald ein Abo existiert |

**Abo & Trial:** Preise und Trial-Start auf [tagesanker.de/preise](https://tagesanker.de/preise) — Anmeldung in der App (Sync) vor Checkout nötig. In der offenen Beta ist keine Paywall aktiv, bis der Betrieb den Verkauf freischaltet.

Kündigung ohne Portal: [Verträge kündigen](https://tagesanker.de/vertraege-kuendigen) auf der Website.

Technik: [STRIPE.md](./STRIPE.md) · [DEPLOY.md](./DEPLOY.md).

---

## 10. Die Schublade (Hinweis)

**Die Schublade** ist ein eigenes Modul für Vorrat, Zerkleinerung und Runden — nicht der Tagesplan selbst.

- Web: [tagesanker.de/schublade](https://tagesanker.de/schublade)
- Ausführlich: [SCHUBLADE.md](./SCHUBLADE.md) und Handbuch in der Schublade-App
