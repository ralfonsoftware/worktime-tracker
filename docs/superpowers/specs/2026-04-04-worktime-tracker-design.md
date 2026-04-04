# Worktime Tracker — Design-Dokument

**Datum:** 2026-04-04
**Zweck:** Web-App zur steuerrelevanten Arbeitszeiterfassung für die deutsche Steuererklärung (Anlage N)

---

## 1. Ziel & Kontext

Ein Arbeitnehmer (5 Tage/Woche, Mo–Fr) benötigt eine persönliche Web-App, um steuerrelevante Arbeitsdaten zeitnah zu erfassen und am Jahresende die Anlage N seiner Steuererklärung vorzubereiten. Relevante Daten:

- Bürotage (inkl. Verkehrsmittel und Kosten)
- Urlaubstage (Zeiträume)
- Krankheitstage (Zeiträume)
- Homeoffice-Tage (automatisch berechnet)

Die App ersetzt keine Steuerberatung, liefert aber aufbereitete Zahlen und eine Empfehlung zwischen Entfernungspauschale und tatsächlichen Kosten sowie die Homeoffice-Pauschale.

---

## 2. Nutzer & Zugang

- **Primärer Nutzer:** Der Eigentümer der App (Arbeitnehmer)
- **Architektur:** Multi-User-fähig (Auth0), jeder Nutzer sieht ausschließlich eigene Daten
- **Geräte:** Mobile-first (Smartphone primär), Desktop sekundär
- **Erfassungsrhythmus:** Täglich oder zeitnah (±1–2 Tage zum Ereignis)

---

## 3. Architektur

### Stack

| Schicht | Technologie |
|---|---|
| Frontend | Next.js App Router, React Server Components, Tailwind CSS |
| Backend | Next.js Server Actions |
| Authentifizierung | Auth0 (`nextjs-auth0` SDK) |
| Datenbank | Vercel Postgres (managed PostgreSQL) via Prisma ORM |
| PDF-Export | react-pdf (serverseitig) |
| Entfernungsberechnung | OpenRouteService API (kostenlos) |
| Hosting | Vercel (kostenloser Tier) |
| PWA | Next.js PWA-Plugin (installierbar auf Smartphone) |

### Sicherheit & Datenisolation

- Jede Datenbankzeile enthält die Auth0 `sub` (User ID)
- Alle Server Actions validieren die Session vor dem Datenbankzugriff
- Kein Datenzugriff ohne aktive Auth0-Session möglich

---

## 4. Datenmodell

### Profile (1 pro User)

```
id                  uuid, PK
userId              string, UNIQUE (Auth0 sub)
bundesland          enum (alle 16 Bundesländer)

-- Privatadresse
homeStreet          string
homePostalCode      string
homeCity            string

-- Büro
officeLocation      string (Name/Bezeichnung)
officeStreet        string
officePostalCode    string
officeCity          string
oneWayDistanceKm    decimal (auto-berechnet, manuell überschreibbar)

-- Transport
defaultTransportModes  string[] (TransportMode enum)

createdAt / updatedAt  timestamp
```

### OfficeVisit (ein Eintrag pro Bürotag)

```
id              uuid, PK
userId          string (Auth0 sub)
date            date (UNIQUE pro userId)
transportModes  string[] (TransportMode enum)
costsEur        decimal? (tatsächliche Kosten)
notes           string?
createdAt / updatedAt
```

### SickPeriod

```
id           uuid, PK
userId       string (Auth0 sub)
startDate    date
endDate      date
workingDays  int (berechnet beim Speichern, exkl. Feiertage & Wochenenden)
notes        string?
createdAt / updatedAt
```

### VacationPeriod

```
id           uuid, PK
userId       string (Auth0 sub)
startDate    date
endDate      date
workingDays  int (berechnet beim Speichern, exkl. Feiertage & Wochenenden)
notes        string?
createdAt / updatedAt
```

### Enums

**TransportMode:** `OEFFENTLICH` · `MIETWAGEN` · `FAHRRAD` · `ZU_FUSS` · `EIGENES_FAHRZEUG`

**Bundesland:** `BB` · `BE` · `BW` · `BY` · `HB` · `HE` · `HH` · `MV` · `NI` · `NW` · `RP` · `SH` · `SL` · `SN` · `ST` · `TH`

### Berechnete Werte (keine eigene Tabelle)

| Wert | Formel |
|---|---|
| Arbeitstage gesamt | Mo–Fr im Kalenderjahr − Feiertage des Bundeslandes |
| Homeoffice-Tage | Arbeitstage − Urlaubstage − Kranktage − Bürotage |
| Entfernungspauschale | `(min(km, 20) × 0,30 € + max(km − 20, 0) × 0,38 €) × 2 × Bürotage` |
| Homeoffice-Pauschale | min(Homeoffice-Tage, 210) × 6 € |

---

## 5. Navigation & Screens

### Bottom Navigation (Mobile-first)

| Tab | Icon | Inhalt |
|---|---|---|
| Dashboard | 📊 | Jahresübersicht, Kennzahlen, Steuer-Tipp |
| Verlauf | 📅 | Alle Einträge chronologisch, editierbar |
| + Erfassen | ➕ | Bürotag / Urlaub / Krank (Action Sheet) |
| Steuer | 📄 | Anlage N Auswertung + PDF-Export |
| Profil | ⚙️ | Adresse, Büro, Bundesland, Standard-Transport |

### Dashboard

- Vier Kennzahl-Kacheln: Bürotage · Homeoffice · Urlaub · Krank
- Steuer-Tipp: Empfehlung Entfernungspauschale vs. tatsächliche Kosten
- Schnellzugriff: „+ Bürotag eintragen"
- Jahrauswahl (Standard: aktuelles Kalenderjahr)

### Bürotag erfassen

- Datum (Vorauswahl: heute)
- Verkehrsmittel: Mehrfachauswahl als Chips (Vorauswahl aus Profil-Standard)
- Kosten in € (optional)
- Notiz (optional)
- Speichern

### Urlaub / Krank erfassen

- Zeitraum: Von – Bis (Datepicker)
- Arbeitstage werden automatisch berechnet und angezeigt (exkl. Feiertage & Wochenenden)
- Notiz (optional)
- Speichern

### Steuerauswertung

- Werbungskosten Wege: Entfernungspauschale vs. tatsächliche Kosten (mit Empfehlung)
- Homeoffice-Pauschale (Tage × 6 €, gekappt bei 210 Tagen / 1.260 €)
- Übersicht aller relevanten Kennzahlen für Anlage N
- PDF-Export-Button

### Profil / Einstellungen

- Privatadresse (Straße, PLZ, Ort)
- Bürostandort (Name, Straße, PLZ, Ort)
- Automatische Distanzberechnung via OpenRouteService beim Speichern; manuell überschreibbar
- Bundesland (Feiertagsberechnung)
- Standard-Verkehrsmittel (Mehrfachauswahl)

---

## 6. Entfernungsberechnung

Beim Speichern des Profils (wenn Privat- und Büroadresse vollständig):

1. Geocodierung beider Adressen via OpenRouteService API
2. Berechnung der kürzesten Straßenverbindung via `driving-car`-Profil mit Distanz-Optimierung (nicht Zeit-Optimierung) — entspricht der Finanzamt-Definition „kürzeste Straßenverbindung"
3. Speichern in `oneWayDistanceKm`
4. Nutzer kann den Wert manuell überschreiben (z.B. bei abweichendem Finanzamt-Bescheid)

---

## 7. Fehlerbehandlung & Überlappungslogik

### Überlappungsregeln

| Situation | Verhalten |
|---|---|
| Krank erfassen, Urlaub bereits vorhanden | Dialog: „Du hast Urlaub [Datum–Datum]. Soll dieser für die Krankheitstage automatisch storniert werden?" — Ja/Nein |
| Urlaub erfassen, Krank bereits vorhanden | Fehler: „Überlappung mit Krankmeldung [Datum–Datum]. Bitte passe den Zeitraum an." — kein Speichern |
| Urlaub auf Urlaub / Krank auf Krank | Fehler mit Nennung des überlappenden Zeitraums |
| Doppelter Bürotag | Fehler, bestehender Eintrag wird zum Bearbeiten angeboten |

**Hinweis:** Krankheit hat rechtlich Vorrang vor Urlaub (§9 BUrlG) — das spiegelt die App-Logik wider.

### Weitere Fehlerfälle

| Fehler | Verhalten |
|---|---|
| OpenRouteService nicht erreichbar | Distanzfeld bleibt leer und editierbar, keine Fehlermeldung im Bearbeitungsfluss |
| Auth0 Session abgelaufen | Redirect zu Login, nach erfolgreichem Login Rückkehr zur letzten Seite |
| Vercel Postgres nicht erreichbar | Nutzerfreundliche Fehlermeldung, kein leerer/abgestürzter Screen |

---

## 8. Feiertagsberechnung

- Bundesland wird im Profil hinterlegt
- Serverseitige Berechnung aller gesetzlicher Feiertage (bundesweit + regional) für das gewählte Kalenderjahr
- Bibliothek: `date-holidays` (npm, unterstützt alle deutschen Bundesländer)
- Feiertage werden bei jeder Berechnung von Arbeitstagen, Urlaubs- und Krankheitstagen abgezogen

---

## 9. Testing-Strategie

| Ebene | Tool | Scope |
|---|---|---|
| Unit Tests | Vitest | Berechnungslogik: Arbeitstage, Feiertage, Entfernungspauschale, Homeoffice-Tage |
| Integration Tests | Vitest + Prisma | Server Actions gegen Vercel Postgres Dev Branch |
| Manuelle E2E | Manuell | Login, Bürotag erfassen, PDF exportieren — vor jedem Deployment |

---

## 10. Nicht im Scope (v1)

- Push-Notifications / Erinnerungen
- Mehrere Bürostandorte pro User
- Import aus Kalender (Google/Outlook)
- Mehrere Arbeitgeber
- Offline-Modus (PWA ohne Internetverbindung)
- Automatischer Sync mit ELSTER
