# Worktime Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first Next.js web app for German employees to track office days, vacation, sick leave, and home office time for annual tax returns (Anlage N).

**Architecture:** Next.js App Router with Server Actions, Auth0 for authentication (multi-user, each user sees only their own data), Vercel Postgres via Prisma ORM. Core logic (holiday calculation, tax math) is pure TypeScript tested with Vitest. UI is Tailwind CSS with mobile-first bottom navigation, installable as a PWA.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS 4, Prisma 6, Vercel Postgres, Auth0 (`@auth0/nextjs-auth0`), `date-holidays`, `react-pdf`, Vitest

---

## File Map

```
worktime-tracker/
├── app/
│   ├── layout.tsx                        # Root layout: Auth0UserProvider, metadata, PWA meta
│   ├── page.tsx                          # Root: redirect to /dashboard (or /api/auth/login)
│   ├── api/auth/[auth0]/route.ts         # Auth0 catch-all handler
│   ├── (app)/
│   │   ├── layout.tsx                    # Protected layout: auth guard + BottomNav
│   │   ├── dashboard/page.tsx            # Dashboard: stats + tax tip
│   │   ├── verlauf/page.tsx              # History list
│   │   ├── erfassen/page.tsx             # Entry hub (office/sick/vacation)
│   │   ├── steuer/page.tsx               # Tax summary + PDF export
│   │   └── profil/page.tsx               # Profile settings
├── components/
│   ├── nav/BottomNav.tsx                 # 5-tab bottom navigation
│   ├── dashboard/StatsGrid.tsx           # 4 stat tiles
│   ├── dashboard/TaxTip.tsx             # Steuer-Tipp callout
│   ├── forms/OfficeDayForm.tsx           # Office day entry form
│   ├── forms/SickPeriodForm.tsx          # Sick period entry form
│   ├── forms/VacationPeriodForm.tsx      # Vacation period entry form
│   ├── verlauf/EntryList.tsx             # Chronological entries
│   └── steuer/TaxSummary.tsx            # Tax breakdown component
├── lib/
│   ├── db/prisma.ts                      # Prisma client singleton
│   ├── auth/session.ts                   # getRequiredSession() helper
│   ├── calculations/
│   │   ├── holidays.ts                   # getHolidays(year, bundesland) → Date[]
│   │   ├── working-days.ts               # countWorkingDays(start, end, holidays) → number
│   │   ├── tax.ts                        # calcEntfernungspauschale(), calcHomeOfficePauschale()
│   │   └── distance.ts                   # fetchDistanceKm(homeAddr, officeAddr) → number
│   └── pdf/tax-report.tsx               # PDF document component (react-pdf)
├── actions/
│   ├── profile.ts                        # getProfile, upsertProfile
│   ├── office-visits.ts                  # createOfficeVisit, updateOfficeVisit, deleteOfficeVisit, listOfficeVisits
│   ├── sick-periods.ts                   # createSickPeriod, updateSickPeriod, deleteSickPeriod, listSickPeriods
│   └── vacation-periods.ts              # createVacationPeriod, updateVacationPeriod, deleteVacationPeriod, listVacationPeriods
├── prisma/
│   └── schema.prisma
├── tests/
│   ├── calculations/
│   │   ├── holidays.test.ts
│   │   ├── working-days.test.ts
│   │   └── tax.test.ts
│   └── actions/
│       ├── sick-periods.test.ts          # Overlap logic tests
│       └── vacation-periods.test.ts      # Overlap logic tests
├── public/
│   ├── manifest.json
│   └── icons/icon-192.png, icon-512.png
├── next.config.ts
├── tailwind.config.ts
├── vitest.config.ts
└── .env.local.example
```

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.env.local.example`

- [ ] **Step 1: Bootstrap Next.js project**

```bash
cd /Users/ralf/Dev/ralfonsoftware/worktime-tracker
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir=false \
  --import-alias="@/*" \
  --yes
```

- [ ] **Step 2: Install dependencies**

```bash
npm install @auth0/nextjs-auth0 @prisma/client @vercel/postgres date-holidays react-pdf @react-pdf/renderer
npm install --save-dev prisma vitest @vitejs/plugin-react vite-tsconfig-paths @types/date-holidays
```

- [ ] **Step 3: Configure Vitest**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    globals: true,
  },
})
```

- [ ] **Step 4: Add test script to package.json**

In `package.json`, add to `scripts`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Create .env.local.example**

```bash
# Auth0
AUTH0_SECRET=<generate with: openssl rand -hex 32>
AUTH0_BASE_URL=http://localhost:3000
AUTH0_ISSUER_BASE_URL=https://YOUR_AUTH0_DOMAIN
AUTH0_CLIENT_ID=YOUR_AUTH0_CLIENT_ID
AUTH0_CLIENT_SECRET=YOUR_AUTH0_CLIENT_SECRET

# Vercel Postgres
POSTGRES_URL=
POSTGRES_PRISMA_URL=
POSTGRES_URL_NO_SSL=
POSTGRES_URL_NON_POOLING=
POSTGRES_USER=
POSTGRES_HOST=
POSTGRES_PASSWORD=
POSTGRES_DATABASE=

# OpenRouteService
OPENROUTESERVICE_API_KEY=YOUR_API_KEY
```

- [ ] **Step 6: Verify dev server starts**

```bash
npm run dev
```
Expected: Server running at http://localhost:3000

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with Vitest"
```

---

## Task 2: Prisma Schema & Database

**Files:**
- Create: `prisma/schema.prisma`, `lib/db/prisma.ts`

- [ ] **Step 1: Initialize Prisma**

```bash
npx prisma init --datasource-provider postgresql
```

- [ ] **Step 2: Write schema**

Replace `prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("POSTGRES_PRISMA_URL")
  directUrl = env("POSTGRES_URL_NON_POOLING")
}

enum Bundesland {
  BB BE BW BY HB HE HH MV NI NW RP SH SL SN ST TH
}

enum TransportMode {
  OEFFENTLICH MIETWAGEN FAHRRAD ZU_FUSS EIGENES_FAHRZEUG
}

model Profile {
  id                   String          @id @default(uuid())
  userId               String          @unique
  bundesland           Bundesland
  homeStreet           String
  homePostalCode       String
  homeCity             String
  officeLocation       String
  officeStreet         String
  officePostalCode     String
  officeCity           String
  oneWayDistanceKm     Decimal?        @db.Decimal(6, 2)  // nullable: set after ORS calculation or manual input
  defaultTransportModes TransportMode[]
  createdAt            DateTime        @default(now())
  updatedAt            DateTime        @updatedAt
}

model OfficeVisit {
  id             String          @id @default(uuid())
  userId         String
  date           DateTime        @db.Date
  transportModes TransportMode[]
  costsEur       Decimal?        @db.Decimal(8, 2)
  notes          String?
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt

  @@unique([userId, date])
}

model SickPeriod {
  id          String   @id @default(uuid())
  userId      String
  startDate   DateTime @db.Date
  endDate     DateTime @db.Date
  workingDays Int
  notes       String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model VacationPeriod {
  id          String   @id @default(uuid())
  userId      String
  startDate   DateTime @db.Date
  endDate     DateTime @db.Date
  workingDays Int
  notes       String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

- [ ] **Step 3: Create Prisma client singleton**

Create `lib/db/prisma.ts`:

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === 'development' ? ['query'] : [] })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

- [ ] **Step 4: Connect to Vercel Postgres and run migration**

Copy `.env.local.example` to `.env.local`, fill in Vercel Postgres connection strings from your Vercel dashboard (Storage → your database → .env.local tab).

```bash
npx prisma migrate dev --name init
```

Expected: Migration applied, `prisma/migrations/` created.

- [ ] **Step 5: Generate Prisma client**

```bash
npx prisma generate
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Prisma schema and database setup"
```

---

## Task 3: Auth0 Integration

**Files:**
- Create: `app/api/auth/[auth0]/route.ts`, `lib/auth/session.ts`, `app/layout.tsx`, `app/page.tsx`, `app/(app)/layout.tsx`

- [ ] **Step 1: Configure Auth0 in Auth0 dashboard**

In your Auth0 dashboard:
1. Create a new application → "Regular Web Application"
2. Set Allowed Callback URLs: `http://localhost:3000/api/auth/callback`
3. Set Allowed Logout URLs: `http://localhost:3000`
4. Copy Domain, Client ID, Client Secret to `.env.local`
5. Generate `AUTH0_SECRET`: `openssl rand -hex 32`

- [ ] **Step 2: Create Auth0 API route**

Create `app/api/auth/[auth0]/route.ts`:

```typescript
import { handleAuth } from '@auth0/nextjs-auth0'

export const GET = handleAuth()
```

- [ ] **Step 3: Create session helper**

Create `lib/auth/session.ts`:

```typescript
import { getSession } from '@auth0/nextjs-auth0'
import { redirect } from 'next/navigation'

export async function getRequiredSession() {
  const session = await getSession()
  if (!session?.user) redirect('/api/auth/login')
  return session
}

export async function getUserId(): Promise<string> {
  const session = await getRequiredSession()
  return session.user.sub as string
}
```

- [ ] **Step 4: Update root layout with Auth0 provider**

Replace `app/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import { UserProvider } from '@auth0/nextjs-auth0/client'
import './globals.css'

export const metadata: Metadata = {
  title: 'Arbeitszeittracker',
  description: 'Steuerrelevante Arbeitszeiterfassung',
  manifest: '/manifest.json',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <UserProvider>{children}</UserProvider>
      </body>
    </html>
  )
}
```

- [ ] **Step 5: Root page redirects to dashboard**

Replace `app/page.tsx`:

```tsx
import { redirect } from 'next/navigation'
import { getSession } from '@auth0/nextjs-auth0'

export default async function RootPage() {
  const session = await getSession()
  if (session?.user) redirect('/dashboard')
  redirect('/api/auth/login')
}
```

- [ ] **Step 6: Create protected app layout**

Create `app/(app)/layout.tsx`:

```tsx
import { getRequiredSession } from '@/lib/auth/session'
import BottomNav from '@/components/nav/BottomNav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await getRequiredSession() // redirects to login if not authenticated
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <main className="max-w-lg mx-auto">{children}</main>
      <BottomNav />
    </div>
  )
}
```

- [ ] **Step 7: Create stub BottomNav to unblock compilation**

Create `components/nav/BottomNav.tsx`:

```tsx
export default function BottomNav() {
  return <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200" />
}
```

- [ ] **Step 8: Create stub dashboard page**

Create `app/(app)/dashboard/page.tsx`:

```tsx
export default function DashboardPage() {
  return <div className="p-4"><h1 className="text-2xl font-bold">Dashboard</h1></div>
}
```

- [ ] **Step 9: Verify auth flow end-to-end**

```bash
npm run dev
```
Open http://localhost:3000 — should redirect to Auth0 login, then to `/dashboard` after login.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: add Auth0 authentication"
```

---

## Task 4: Holiday Calculation Library

**Files:**
- Create: `lib/calculations/holidays.ts`, `tests/calculations/holidays.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/calculations/holidays.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { getHolidays, isHoliday } from '@/lib/calculations/holidays'

describe('getHolidays', () => {
  it('returns German national holidays for Bayern 2025', () => {
    const holidays = getHolidays(2025, 'BY')
    const dates = holidays.map(d => d.toISOString().slice(0, 10))
    expect(dates).toContain('2025-01-01') // Neujahr
    expect(dates).toContain('2025-10-03') // Tag der Deutschen Einheit
    expect(dates).toContain('2025-11-01') // Allerheiligen (BY only)
  })

  it('returns Allerheiligen for Bayern but not Berlin', () => {
    const byHolidays = getHolidays(2025, 'BY').map(d => d.toISOString().slice(0, 10))
    const beHolidays = getHolidays(2025, 'BE').map(d => d.toISOString().slice(0, 10))
    expect(byHolidays).toContain('2025-11-01')
    expect(beHolidays).not.toContain('2025-11-01')
  })

  it('returns Frauentag for Berlin but not Bayern', () => {
    const beHolidays = getHolidays(2025, 'BE').map(d => d.toISOString().slice(0, 10))
    const byHolidays = getHolidays(2025, 'BY').map(d => d.toISOString().slice(0, 10))
    expect(beHolidays).toContain('2025-03-08')
    expect(byHolidays).not.toContain('2025-03-08')
  })
})

describe('isHoliday', () => {
  it('recognizes Christmas as holiday in all states', () => {
    expect(isHoliday(new Date('2025-12-25'), getHolidays(2025, 'NW'))).toBe(true)
  })

  it('treats regular working day as not a holiday', () => {
    expect(isHoliday(new Date('2025-06-02'), getHolidays(2025, 'BY'))).toBe(false)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test tests/calculations/holidays.test.ts
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement holiday calculation**

Create `lib/calculations/holidays.ts`:

```typescript
import Holidays from 'date-holidays'

// Map our Bundesland enum values to date-holidays state codes
const BUNDESLAND_MAP: Record<string, string> = {
  BB: 'BB', BE: 'BE', BW: 'BW', BY: 'BY', HB: 'HB',
  HE: 'HE', HH: 'HH', MV: 'MV', NI: 'NI', NW: 'NW',
  RP: 'RP', SH: 'SH', SL: 'SL', SN: 'SN', ST: 'ST', TH: 'TH',
}

export function getHolidays(year: number, bundesland: string): Date[] {
  const hd = new Holidays('DE', BUNDESLAND_MAP[bundesland])
  return hd
    .getHolidays(year)
    .filter(h => h.type === 'public')
    .map(h => new Date(h.date.slice(0, 10)))
}

export function isHoliday(date: Date, holidays: Date[]): boolean {
  const dateStr = date.toISOString().slice(0, 10)
  return holidays.some(h => h.toISOString().slice(0, 10) === dateStr)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test tests/calculations/holidays.test.ts
```
Expected: PASS (3 test suites, all green)

- [ ] **Step 5: Commit**

```bash
git add lib/calculations/holidays.ts tests/calculations/holidays.test.ts
git commit -m "feat: add holiday calculation library with Bundesland support"
```

---

## Task 5: Working Days Calculation

**Files:**
- Create: `lib/calculations/working-days.ts`, `tests/calculations/working-days.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/calculations/working-days.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { countWorkingDays, getTotalWorkingDays, isWorkingDay } from '@/lib/calculations/working-days'
import { getHolidays } from '@/lib/calculations/holidays'

describe('isWorkingDay', () => {
  const holidays = getHolidays(2025, 'BY')

  it('Monday is a working day', () => {
    expect(isWorkingDay(new Date('2025-06-02'), holidays)).toBe(true)
  })

  it('Saturday is not a working day', () => {
    expect(isWorkingDay(new Date('2025-06-07'), holidays)).toBe(false)
  })

  it('Sunday is not a working day', () => {
    expect(isWorkingDay(new Date('2025-06-08'), holidays)).toBe(false)
  })

  it('Christmas Day is not a working day', () => {
    expect(isWorkingDay(new Date('2025-12-25'), holidays)).toBe(false)
  })
})

describe('countWorkingDays', () => {
  const holidays = getHolidays(2025, 'BY')

  it('counts working days in a full week (no holidays)', () => {
    // Week of 2025-06-02 to 2025-06-06
    expect(countWorkingDays(new Date('2025-06-02'), new Date('2025-06-06'), holidays)).toBe(5)
  })

  it('counts 0 for a weekend range', () => {
    expect(countWorkingDays(new Date('2025-06-07'), new Date('2025-06-08'), holidays)).toBe(0)
  })

  it('excludes holiday within range', () => {
    // 2025-12-24 (Wed) to 2025-12-26 (Fri): 25th and 26th are holidays in BY
    expect(countWorkingDays(new Date('2025-12-24'), new Date('2025-12-26'), holidays)).toBe(1)
  })

  it('returns 1 for same start and end on a working day', () => {
    expect(countWorkingDays(new Date('2025-06-02'), new Date('2025-06-02'), holidays)).toBe(1)
  })
})

describe('getTotalWorkingDays', () => {
  it('returns a plausible total for 2025 Bayern', () => {
    const total = getTotalWorkingDays(2025, 'BY')
    // Roughly 250 working days minus ~13 holidays = ~237-252 range
    expect(total).toBeGreaterThan(230)
    expect(total).toBeLessThan(260)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test tests/calculations/working-days.test.ts
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement working days calculation**

Create `lib/calculations/working-days.ts`:

```typescript
import { getHolidays, isHoliday } from './holidays'

export function isWorkingDay(date: Date, holidays: Date[]): boolean {
  const day = date.getDay()
  if (day === 0 || day === 6) return false // Sunday or Saturday
  return !isHoliday(date, holidays)
}

export function countWorkingDays(start: Date, end: Date, holidays: Date[]): number {
  let count = 0
  const current = new Date(start)
  while (current <= end) {
    if (isWorkingDay(current, holidays)) count++
    current.setDate(current.getDate() + 1)
  }
  return count
}

export function getTotalWorkingDays(year: number, bundesland: string): number {
  const holidays = getHolidays(year, bundesland)
  return countWorkingDays(new Date(year, 0, 1), new Date(year, 11, 31), holidays)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test tests/calculations/working-days.test.ts
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/calculations/working-days.ts tests/calculations/working-days.test.ts
git commit -m "feat: add working days calculation"
```

---

## Task 6: Tax Calculations

**Files:**
- Create: `lib/calculations/tax.ts`, `tests/calculations/tax.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/calculations/tax.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { calcEntfernungspauschale, calcHomeOfficePauschale, calcTaxSummary } from '@/lib/calculations/tax'

describe('calcEntfernungspauschale', () => {
  it('calculates correctly for distance <= 20km', () => {
    // 43 days × 10km × 0.30€ × 2 = 258€
    expect(calcEntfernungspauschale(43, 10)).toBeCloseTo(258, 2)
  })

  it('calculates correctly for distance > 20km', () => {
    // 100 days, 30km:
    // (min(30,20) × 0.30 + max(30-20,0) × 0.38) × 2 × 100
    // = (20×0.30 + 10×0.38) × 2 × 100
    // = (6 + 3.8) × 200 = 9.8 × 200 = 1960€
    expect(calcEntfernungspauschale(100, 30)).toBeCloseTo(1960, 2)
  })

  it('returns 0 for 0 office days', () => {
    expect(calcEntfernungspauschale(0, 10)).toBe(0)
  })
})

describe('calcHomeOfficePauschale', () => {
  it('calculates 6€ per day', () => {
    expect(calcHomeOfficePauschale(100)).toBe(600)
  })

  it('caps at 210 days (1260€)', () => {
    expect(calcHomeOfficePauschale(250)).toBe(1260)
  })

  it('returns 0 for 0 days', () => {
    expect(calcHomeOfficePauschale(0)).toBe(0)
  })
})

describe('calcTaxSummary', () => {
  it('recommends actual costs when higher than Entfernungspauschale', () => {
    const result = calcTaxSummary({
      officeDays: 43,
      oneWayDistanceKm: 10,
      actualCostsEur: 512,
      homeOfficeDays: 148,
    })
    expect(result.entfernungspauschale).toBeCloseTo(258, 2)
    expect(result.actualCosts).toBe(512)
    expect(result.recommendActualCosts).toBe(true)
    expect(result.homeOfficePauschale).toBe(888)
  })

  it('recommends Entfernungspauschale when higher than actual costs', () => {
    const result = calcTaxSummary({
      officeDays: 100,
      oneWayDistanceKm: 20,
      actualCostsEur: 200,
      homeOfficeDays: 50,
    })
    expect(result.recommendActualCosts).toBe(false)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test tests/calculations/tax.test.ts
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement tax calculations**

Create `lib/calculations/tax.ts`:

```typescript
export function calcEntfernungspauschale(officeDays: number, oneWayDistanceKm: number): number {
  if (officeDays === 0) return 0
  const distanceDeduction =
    Math.min(oneWayDistanceKm, 20) * 0.30 +
    Math.max(oneWayDistanceKm - 20, 0) * 0.38
  return distanceDeduction * 2 * officeDays
}

export function calcHomeOfficePauschale(homeOfficeDays: number): number {
  return Math.min(homeOfficeDays, 210) * 6
}

export interface TaxSummaryInput {
  officeDays: number
  oneWayDistanceKm: number
  actualCostsEur: number
  homeOfficeDays: number
}

export interface TaxSummaryResult {
  entfernungspauschale: number
  actualCosts: number
  recommendActualCosts: boolean
  homeOfficePauschale: number
}

export function calcTaxSummary(input: TaxSummaryInput): TaxSummaryResult {
  const entfernungspauschale = calcEntfernungspauschale(input.officeDays, input.oneWayDistanceKm)
  return {
    entfernungspauschale,
    actualCosts: input.actualCostsEur,
    recommendActualCosts: input.actualCostsEur > entfernungspauschale,
    homeOfficePauschale: calcHomeOfficePauschale(input.homeOfficeDays),
  }
}
```

- [ ] **Step 4: Run all calculation tests**

```bash
npm test tests/calculations/
```
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add lib/calculations/tax.ts tests/calculations/tax.test.ts
git commit -m "feat: add tax calculation library (Entfernungspauschale + Homeoffice-Pauschale)"
```

---

## Task 7: Distance Calculation (OpenRouteService)

**Files:**
- Create: `lib/calculations/distance.ts`

No unit tests for this module — it calls an external API. Integration is verified manually in Task 11 (Profile page).

- [ ] **Step 1: Get OpenRouteService API key**

Register at https://openrouteservice.org/ (free tier: 2,000 requests/day). Add key to `.env.local`:
```
OPENROUTESERVICE_API_KEY=your_key_here
```

- [ ] **Step 2: Implement distance calculation**

Create `lib/calculations/distance.ts`:

```typescript
interface Address {
  street: string
  postalCode: string
  city: string
}

interface GeocodeResult {
  lon: number
  lat: number
}

async function geocodeAddress(address: Address): Promise<GeocodeResult> {
  const query = `${address.street}, ${address.postalCode} ${address.city}, Germany`
  const url = `https://api.openrouteservice.org/geocode/search?api_key=${process.env.OPENROUTESERVICE_API_KEY}&text=${encodeURIComponent(query)}&boundary.country=DE&size=1`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Geocoding failed: ${res.statusText}`)

  const data = await res.json()
  if (!data.features?.length) throw new Error(`Address not found: ${query}`)

  const [lon, lat] = data.features[0].geometry.coordinates
  return { lon, lat }
}

export async function fetchDistanceKm(home: Address, office: Address): Promise<number> {
  const [homeCoords, officeCoords] = await Promise.all([
    geocodeAddress(home),
    geocodeAddress(office),
  ])

  // Use driving-car profile with distance optimization (not time optimization)
  const url = `https://api.openrouteservice.org/v2/directions/driving-car`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: process.env.OPENROUTESERVICE_API_KEY!,
    },
    body: JSON.stringify({
      coordinates: [
        [homeCoords.lon, homeCoords.lat],
        [officeCoords.lon, officeCoords.lat],
      ],
      preference: 'shortest', // kürzeste Straßenverbindung (Finanzamt-Definition)
    }),
  })

  if (!res.ok) throw new Error(`Distance calculation failed: ${res.statusText}`)

  const data = await res.json()
  const distanceMeters: number = data.routes[0].summary.distance
  return Math.round((distanceMeters / 1000) * 10) / 10 // round to 1 decimal
}
```

- [ ] **Step 3: Commit**

```bash
git add lib/calculations/distance.ts
git commit -m "feat: add OpenRouteService distance calculation (kürzeste Straßenverbindung)"
```

---

## Task 8: Profile Server Actions

**Files:**
- Create: `actions/profile.ts`

- [ ] **Step 1: Implement profile actions**

Create `actions/profile.ts`:

```typescript
'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { fetchDistanceKm } from '@/lib/calculations/distance'
import { Bundesland, TransportMode } from '@prisma/client'
import { revalidatePath } from 'next/cache'

export async function getProfile() {
  const userId = await getUserId()
  return prisma.profile.findUnique({ where: { userId } })
}

export interface ProfileInput {
  bundesland: Bundesland
  homeStreet: string
  homePostalCode: string
  homeCity: string
  officeLocation: string
  officeStreet: string
  officePostalCode: string
  officeCity: string
  oneWayDistanceKm?: number // if undefined, auto-calculate
  defaultTransportModes: TransportMode[]
}

export async function upsertProfile(input: ProfileInput) {
  const userId = await getUserId()

  let distanceKm = input.oneWayDistanceKm

  if (distanceKm === undefined) {
    try {
      distanceKm = await fetchDistanceKm(
        { street: input.homeStreet, postalCode: input.homePostalCode, city: input.homeCity },
        { street: input.officeStreet, postalCode: input.officePostalCode, city: input.officeCity }
      )
    } catch {
      // ORS unreachable → leave field empty, no error (spec §7)
      // Profile saves without distance; user fills it manually in Profil page
      distanceKm = undefined
    }
  }

  await prisma.profile.upsert({
    where: { userId },
    create: { userId, ...input, oneWayDistanceKm: distanceKm },
    update: { ...input, oneWayDistanceKm: distanceKm },
  })

  revalidatePath('/profil')
  revalidatePath('/dashboard')
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add actions/profile.ts
git commit -m "feat: add profile server actions with auto distance calculation"
```

---

## Task 9: Office Visit Server Actions

**Files:**
- Create: `actions/office-visits.ts`

- [ ] **Step 1: Implement office visit actions**

Create `actions/office-visits.ts`:

```typescript
'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { TransportMode } from '@prisma/client'
import { revalidatePath } from 'next/cache'

export interface OfficeVisitInput {
  date: Date
  transportModes: TransportMode[]
  costsEur?: number
  notes?: string
}

export async function listOfficeVisits(year: number) {
  const userId = await getUserId()
  return prisma.officeVisit.findMany({
    where: {
      userId,
      date: { gte: new Date(year, 0, 1), lte: new Date(year, 11, 31) },
    },
    orderBy: { date: 'desc' },
  })
}

export async function createOfficeVisit(input: OfficeVisitInput) {
  const userId = await getUserId()

  // Check for duplicate date
  const existing = await prisma.officeVisit.findUnique({
    where: { userId_date: { userId, date: input.date } },
  })
  if (existing) {
    throw new Error(`DUPLICATE:${existing.id}`)
    // Caller can parse DUPLICATE: prefix to offer edit flow
  }

  await prisma.officeVisit.create({
    data: { userId, ...input, costsEur: input.costsEur ?? null },
  })

  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function updateOfficeVisit(id: string, input: Partial<OfficeVisitInput>) {
  const userId = await getUserId()
  await prisma.officeVisit.updateMany({
    where: { id, userId }, // userId check prevents accessing other users' data
    data: input,
  })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function deleteOfficeVisit(id: string) {
  const userId = await getUserId()
  await prisma.officeVisit.deleteMany({ where: { id, userId } })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function getTotalOfficeCosts(year: number): Promise<number> {
  const userId = await getUserId()
  const visits = await prisma.officeVisit.findMany({
    where: {
      userId,
      date: { gte: new Date(year, 0, 1), lte: new Date(year, 11, 31) },
      costsEur: { not: null },
    },
    select: { costsEur: true },
  })
  return visits.reduce((sum, v) => sum + Number(v.costsEur ?? 0), 0)
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add actions/office-visits.ts
git commit -m "feat: add office visit server actions with duplicate detection"
```

---

## Task 10: Sick Period Server Actions (with Overlap Logic)

**Files:**
- Create: `actions/sick-periods.ts`, `tests/actions/sick-periods.test.ts`

The overlap logic is the most complex part and must be unit-tested.

- [ ] **Step 1: Write failing tests**

Create `tests/actions/sick-periods.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { detectOverlapWithVacation, detectOverlapWithSick } from '@/actions/sick-periods'

// Test the pure overlap detection functions (no DB calls)
describe('detectOverlapWithVacation', () => {
  it('detects overlap when sick period falls within vacation', () => {
    const vacation = { startDate: new Date('2025-06-01'), endDate: new Date('2025-06-14') }
    const sick = { startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') }
    expect(detectOverlapWithVacation([vacation], sick)).toHaveLength(1)
  })

  it('detects no overlap for adjacent periods', () => {
    const vacation = { startDate: new Date('2025-06-01'), endDate: new Date('2025-06-07') }
    const sick = { startDate: new Date('2025-06-08'), endDate: new Date('2025-06-10') }
    expect(detectOverlapWithVacation([vacation], sick)).toHaveLength(0)
  })
})

describe('detectOverlapWithSick', () => {
  it('detects overlap when vacation falls within existing sick period', () => {
    const sick = { startDate: new Date('2025-06-01'), endDate: new Date('2025-06-14') }
    const vacation = { startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') }
    expect(detectOverlapWithSick([sick], vacation)).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test tests/actions/sick-periods.test.ts
```
Expected: FAIL — module not found

- [ ] **Step 3: Implement sick period actions**

Create `actions/sick-periods.ts`:

```typescript
'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { getProfile } from '@/actions/profile'
import { getHolidays } from '@/lib/calculations/holidays'
import { countWorkingDays } from '@/lib/calculations/working-days'
import { revalidatePath } from 'next/cache'

interface DateRange {
  startDate: Date
  endDate: Date
}

export function detectOverlapWithVacation(vacations: DateRange[], sick: DateRange): DateRange[] {
  return vacations.filter(
    v => v.startDate <= sick.endDate && v.endDate >= sick.startDate
  )
}

export function detectOverlapWithSick(sickPeriods: DateRange[], range: DateRange): DateRange[] {
  return sickPeriods.filter(
    s => s.startDate <= range.endDate && s.endDate >= range.startDate
  )
}

export interface SickPeriodInput {
  startDate: Date
  endDate: Date
  notes?: string
}

export interface CreateSickPeriodResult {
  success: true
  cancelledVacationIds: string[]
}

export async function listSickPeriods(year: number) {
  const userId = await getUserId()
  return prisma.sickPeriod.findMany({
    where: {
      userId,
      startDate: { gte: new Date(year, 0, 1) },
      endDate: { lte: new Date(year, 11, 31) },
    },
    orderBy: { startDate: 'desc' },
  })
}

export async function createSickPeriod(
  input: SickPeriodInput,
  cancelOverlappingVacations: boolean
): Promise<{ cancelledVacationIds: string[]; overlappingVacations: { id: string; startDate: Date; endDate: Date }[] }> {
  const userId = await getUserId()
  const profile = await getProfile()
  if (!profile) throw new Error('Bitte zuerst das Profil ausfüllen.')

  // Check for overlapping sick periods
  const existingSick = await prisma.sickPeriod.findMany({ where: { userId } })
  const sickOverlaps = detectOverlapWithSick(existingSick, input)
  if (sickOverlaps.length > 0) {
    const ranges = sickOverlaps.map(s =>
      `${s.startDate.toLocaleDateString('de-DE')} – ${s.endDate.toLocaleDateString('de-DE')}`
    ).join(', ')
    throw new Error(`Überlappung mit vorhandener Krankmeldung: ${ranges}`)
  }

  // Check for overlapping vacations
  const existingVacations = await prisma.vacationPeriod.findMany({ where: { userId } })
  const overlappingVacations = detectOverlapWithVacation(existingVacations, input)

  if (overlappingVacations.length > 0 && !cancelOverlappingVacations) {
    // Return overlapping vacations for client to confirm cancellation
    return { cancelledVacationIds: [], overlappingVacations }
  }

  const holidays = getHolidays(input.startDate.getFullYear(), profile.bundesland)
  const workingDays = countWorkingDays(input.startDate, input.endDate, holidays)

  const cancelledVacationIds: string[] = []

  await prisma.$transaction(async (tx) => {
    if (cancelOverlappingVacations) {
      const ids = overlappingVacations.map(v => (v as { id: string }).id)
      await tx.vacationPeriod.deleteMany({ where: { id: { in: ids }, userId } })
      cancelledVacationIds.push(...ids)
    }
    await tx.sickPeriod.create({
      data: { userId, ...input, workingDays, notes: input.notes ?? null },
    })
  })

  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
  return { cancelledVacationIds, overlappingVacations: [] }
}

export async function deleteSickPeriod(id: string) {
  const userId = await getUserId()
  await prisma.sickPeriod.deleteMany({ where: { id, userId } })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test tests/actions/sick-periods.test.ts
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add actions/sick-periods.ts tests/actions/sick-periods.test.ts
git commit -m "feat: add sick period actions with vacation overlap resolution"
```

---

## Task 11: Vacation Period Server Actions (with Overlap Logic)

**Files:**
- Create: `actions/vacation-periods.ts`, `tests/actions/vacation-periods.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/actions/vacation-periods.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { buildOverlapErrorMessage } from '@/actions/vacation-periods'

describe('buildOverlapErrorMessage', () => {
  it('formats single overlap correctly', () => {
    const sick = [{ startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') }]
    const msg = buildOverlapErrorMessage(sick)
    expect(msg).toContain('03.06.2025')
    expect(msg).toContain('05.06.2025')
  })

  it('formats multiple overlaps correctly', () => {
    const sick = [
      { startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') },
      { startDate: new Date('2025-07-01'), endDate: new Date('2025-07-02') },
    ]
    const msg = buildOverlapErrorMessage(sick)
    expect(msg).toContain('03.06.2025')
    expect(msg).toContain('01.07.2025')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test tests/actions/vacation-periods.test.ts
```
Expected: FAIL

- [ ] **Step 3: Implement vacation period actions**

Create `actions/vacation-periods.ts`:

```typescript
'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { getProfile } from '@/actions/profile'
import { getHolidays } from '@/lib/calculations/holidays'
import { countWorkingDays } from '@/lib/calculations/working-days'
import { detectOverlapWithSick } from '@/actions/sick-periods'
import { revalidatePath } from 'next/cache'

interface DateRange {
  startDate: Date
  endDate: Date
}

export function buildOverlapErrorMessage(sickPeriods: DateRange[]): string {
  const ranges = sickPeriods
    .map(s =>
      `${s.startDate.toLocaleDateString('de-DE')} – ${s.endDate.toLocaleDateString('de-DE')}`
    )
    .join(', ')
  return `Überlappung mit Krankmeldung: ${ranges}. Bitte passe den Zeitraum an.`
}

export interface VacationInput {
  startDate: Date
  endDate: Date
  notes?: string
}

export async function listVacationPeriods(year: number) {
  const userId = await getUserId()
  return prisma.vacationPeriod.findMany({
    where: {
      userId,
      startDate: { gte: new Date(year, 0, 1) },
      endDate: { lte: new Date(year, 11, 31) },
    },
    orderBy: { startDate: 'desc' },
  })
}

export async function createVacationPeriod(input: VacationInput) {
  const userId = await getUserId()
  const profile = await getProfile()
  if (!profile) throw new Error('Bitte zuerst das Profil ausfüllen.')

  // Check for overlap with existing sick periods → hard block
  const existingSick = await prisma.sickPeriod.findMany({ where: { userId } })
  const sickOverlaps = detectOverlapWithSick(existingSick, input)
  if (sickOverlaps.length > 0) {
    throw new Error(buildOverlapErrorMessage(sickOverlaps))
  }

  // Check for overlap with existing vacation periods
  const existingVacations = await prisma.vacationPeriod.findMany({ where: { userId } })
  const vacationOverlaps = existingVacations.filter(
    v => v.startDate <= input.endDate && v.endDate >= input.startDate
  )
  if (vacationOverlaps.length > 0) {
    const ranges = vacationOverlaps
      .map(v => `${v.startDate.toLocaleDateString('de-DE')} – ${v.endDate.toLocaleDateString('de-DE')}`)
      .join(', ')
    throw new Error(`Überlappung mit vorhandenem Urlaub: ${ranges}`)
  }

  const holidays = getHolidays(input.startDate.getFullYear(), profile.bundesland)
  const workingDays = countWorkingDays(input.startDate, input.endDate, holidays)

  await prisma.vacationPeriod.create({
    data: { userId, ...input, workingDays, notes: input.notes ?? null },
  })

  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function deleteVacationPeriod(id: string) {
  const userId = await getUserId()
  await prisma.vacationPeriod.deleteMany({ where: { id, userId } })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}
```

- [ ] **Step 4: Run all tests**

```bash
npm test
```
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add actions/vacation-periods.ts tests/actions/vacation-periods.test.ts
git commit -m "feat: add vacation period actions with sick overlap error"
```

---

## Task 12: App Shell — Bottom Navigation & Layout

**Files:**
- Modify: `components/nav/BottomNav.tsx`
- Create: `app/(app)/verlauf/page.tsx`, `app/(app)/erfassen/page.tsx`, `app/(app)/steuer/page.tsx`, `app/(app)/profil/page.tsx`

- [ ] **Step 1: Implement BottomNav**

Replace `components/nav/BottomNav.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/verlauf', icon: '📅', label: 'Verlauf' },
  { href: '/erfassen', icon: '+', label: 'Erfassen', primary: true },
  { href: '/steuer', icon: '📄', label: 'Steuer' },
  { href: '/profil', icon: '⚙️', label: 'Profil' },
]

export default function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 flex items-center justify-around px-2 max-w-lg mx-auto">
      {TABS.map(tab => {
        const active = pathname.startsWith(tab.href)
        return (
          <Link key={tab.href} href={tab.href} className="flex flex-col items-center gap-0.5 text-xs">
            {tab.primary ? (
              <span className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-500 text-white text-2xl font-light mb-1">
                {tab.icon}
              </span>
            ) : (
              <span className="text-xl">{tab.icon}</span>
            )}
            <span className={active && !tab.primary ? 'text-blue-500 font-semibold' : 'text-gray-500'}>
              {tab.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
```

- [ ] **Step 2: Create stub pages for remaining routes**

Create `app/(app)/verlauf/page.tsx`:
```tsx
export default function VerlaufPage() {
  return <div className="p-4"><h1 className="text-2xl font-bold">Verlauf</h1></div>
}
```

Create `app/(app)/erfassen/page.tsx`:
```tsx
export default function ErfassenPage() {
  return <div className="p-4"><h1 className="text-2xl font-bold">Erfassen</h1></div>
}
```

Create `app/(app)/steuer/page.tsx`:
```tsx
export default function SteuerPage() {
  return <div className="p-4"><h1 className="text-2xl font-bold">Steuerauswertung</h1></div>
}
```

Create `app/(app)/profil/page.tsx`:
```tsx
export default function ProfilPage() {
  return <div className="p-4"><h1 className="text-2xl font-bold">Profil</h1></div>
}
```

- [ ] **Step 3: Verify navigation works in browser**

```bash
npm run dev
```
Login, navigate between all 5 tabs. Expected: Bottom nav highlights active tab, all pages render.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: implement bottom navigation and page stubs"
```

---

## Task 13: Profile Page

**Files:**
- Create: `components/forms/ProfileForm.tsx`
- Modify: `app/(app)/profil/page.tsx`

- [ ] **Step 1: Implement ProfileForm component**

Create `components/forms/ProfileForm.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { upsertProfile } from '@/actions/profile'
import type { ProfileInput } from '@/actions/profile'
import { Bundesland, TransportMode } from '@prisma/client'

const BUNDESLAND_LABELS: Record<Bundesland, string> = {
  BB: 'Brandenburg', BE: 'Berlin', BW: 'Baden-Württemberg', BY: 'Bayern',
  HB: 'Bremen', HE: 'Hessen', HH: 'Hamburg', MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz',
  SH: 'Schleswig-Holstein', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt',
  TH: 'Thüringen',
}

const TRANSPORT_LABELS: Record<TransportMode, string> = {
  OEFFENTLICH: '🚌 ÖPNV',
  MIETWAGEN: '🚗 Mietwagen',
  FAHRRAD: '🚲 Fahrrad',
  ZU_FUSS: '🚶 Zu Fuß',
  EIGENES_FAHRZEUG: '🚙 Eigenes Fahrzeug',
}

interface Props {
  initialData: Partial<ProfileInput> & { oneWayDistanceKm?: number }
}

export default function ProfileForm({ initialData }: Props) {
  const [form, setForm] = useState<Partial<ProfileInput>>(initialData)
  const [manualDistance, setManualDistance] = useState(!!initialData.oneWayDistanceKm)
  const [distanceKm, setDistanceKm] = useState(initialData.oneWayDistanceKm?.toString() ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const toggleTransport = (mode: TransportMode) => {
    const current = form.defaultTransportModes ?? []
    setForm(f => ({
      ...f,
      defaultTransportModes: current.includes(mode)
        ? current.filter(m => m !== mode)
        : [...current, mode],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await upsertProfile({
        ...(form as ProfileInput),
        oneWayDistanceKm: manualDistance ? parseFloat(distanceKm) : undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4">
      <section>
        <h2 className="text-lg font-semibold mb-3">Privatadresse</h2>
        <div className="space-y-2">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Straße und Hausnummer"
            value={form.homeStreet ?? ''} onChange={e => setForm(f => ({ ...f, homeStreet: e.target.value }))} required />
          <div className="flex gap-2">
            <input className="w-28 border rounded-lg px-3 py-2" placeholder="PLZ"
              value={form.homePostalCode ?? ''} onChange={e => setForm(f => ({ ...f, homePostalCode: e.target.value }))} required />
            <input className="flex-1 border rounded-lg px-3 py-2" placeholder="Ort"
              value={form.homeCity ?? ''} onChange={e => setForm(f => ({ ...f, homeCity: e.target.value }))} required />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Büro</h2>
        <div className="space-y-2">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Bezeichnung (z.B. Hauptbüro)"
            value={form.officeLocation ?? ''} onChange={e => setForm(f => ({ ...f, officeLocation: e.target.value }))} required />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Straße und Hausnummer"
            value={form.officeStreet ?? ''} onChange={e => setForm(f => ({ ...f, officeStreet: e.target.value }))} required />
          <div className="flex gap-2">
            <input className="w-28 border rounded-lg px-3 py-2" placeholder="PLZ"
              value={form.officePostalCode ?? ''} onChange={e => setForm(f => ({ ...f, officePostalCode: e.target.value }))} required />
            <input className="flex-1 border rounded-lg px-3 py-2" placeholder="Ort"
              value={form.officeCity ?? ''} onChange={e => setForm(f => ({ ...f, officeCity: e.target.value }))} required />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Entfernung (einfacher Weg)</h2>
        <label className="flex items-center gap-2 mb-2 text-sm">
          <input type="checkbox" checked={manualDistance} onChange={e => setManualDistance(e.target.checked)} />
          Manuell eingeben
        </label>
        {manualDistance ? (
          <div className="flex items-center gap-2">
            <input type="number" step="0.1" min="0" className="w-28 border rounded-lg px-3 py-2"
              value={distanceKm} onChange={e => setDistanceKm(e.target.value)} required />
            <span className="text-gray-600">km</span>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Wird automatisch beim Speichern berechnet</p>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Bundesland</h2>
        <select className="w-full border rounded-lg px-3 py-2"
          value={form.bundesland ?? ''} onChange={e => setForm(f => ({ ...f, bundesland: e.target.value as Bundesland }))} required>
          <option value="">Bitte wählen</option>
          {Object.entries(BUNDESLAND_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Standard-Verkehrsmittel</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TRANSPORT_LABELS) as TransportMode[]).map(mode => {
            const selected = (form.defaultTransportModes ?? []).includes(mode)
            return (
              <button key={mode} type="button"
                onClick={() => toggleTransport(mode)}
                className={`rounded-full px-4 py-1.5 text-sm border transition-colors ${selected ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-300'}`}>
                {TRANSPORT_LABELS[mode]}
              </button>
            )
          })}
        </div>
      </section>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button type="submit" disabled={saving}
        className="w-full bg-blue-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Profil speichern'}
      </button>
    </form>
  )
}
```

- [ ] **Step 2: Wire up Profile page**

Replace `app/(app)/profil/page.tsx`:

```tsx
import { getProfile } from '@/actions/profile'
import ProfileForm from '@/components/forms/ProfileForm'

export default async function ProfilPage() {
  const profile = await getProfile()
  return (
    <div>
      <header className="p-4 pt-6">
        <h1 className="text-2xl font-bold">Profil</h1>
        <p className="text-gray-500 text-sm mt-1">Für Feiertagsberechnung und Entfernungspauschale</p>
      </header>
      <ProfileForm initialData={profile ?? {}} />
    </div>
  )
}
```

- [ ] **Step 3: Manual test in browser**

```bash
npm run dev
```
Navigate to Profil tab, fill in addresses, save. Verify distance is auto-calculated and displayed on re-load.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: implement profile page with address and distance configuration"
```

---

## Task 14: Erfassen Page — Entry Forms

**Files:**
- Create: `components/forms/OfficeDayForm.tsx`, `components/forms/SickPeriodForm.tsx`, `components/forms/VacationPeriodForm.tsx`
- Modify: `app/(app)/erfassen/page.tsx`

- [ ] **Step 1: Implement OfficeDayForm**

Create `components/forms/OfficeDayForm.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { createOfficeVisit } from '@/actions/office-visits'
import { TransportMode } from '@prisma/client'

const TRANSPORT_LABELS: Record<TransportMode, string> = {
  OEFFENTLICH: '🚌 ÖPNV',
  MIETWAGEN: '🚗 Mietwagen',
  FAHRRAD: '🚲 Fahrrad',
  ZU_FUSS: '🚶 Zu Fuß',
  EIGENES_FAHRZEUG: '🚙 Eigenes Fahrzeug',
}

interface Props {
  defaultTransportModes: TransportMode[]
  onSuccess: () => void
}

export default function OfficeDayForm({ defaultTransportModes, onSuccess }: Props) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(today)
  const [transportModes, setTransportModes] = useState<TransportMode[]>(defaultTransportModes)
  const [costs, setCosts] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const toggleTransport = (mode: TransportMode) => {
    setTransportModes(prev =>
      prev.includes(mode) ? prev.filter(m => m !== mode) : [...prev, mode]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createOfficeVisit({
        date: new Date(date),
        transportModes,
        costsEur: costs ? parseFloat(costs) : undefined,
        notes: notes || undefined,
      })
      onSuccess()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fehler'
      if (msg.startsWith('DUPLICATE:')) {
        setError('Für dieses Datum wurde bereits ein Bürotag eingetragen. Bitte im Verlauf bearbeiten.')
      } else {
        setError(msg)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Datum</label>
        <input type="date" className="w-full border rounded-lg px-3 py-2"
          value={date} onChange={e => setDate(e.target.value)} required />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Verkehrsmittel</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TRANSPORT_LABELS) as TransportMode[]).map(mode => (
            <button key={mode} type="button" onClick={() => toggleTransport(mode)}
              className={`rounded-full px-3 py-1.5 text-sm border transition-colors ${
                transportModes.includes(mode)
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white text-gray-700 border-gray-300'
              }`}>
              {TRANSPORT_LABELS[mode]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Kosten (optional)</label>
        <div className="flex items-center gap-2">
          <input type="number" step="0.01" min="0" placeholder="0,00"
            className="w-32 border rounded-lg px-3 py-2"
            value={costs} onChange={e => setCosts(e.target.value)} />
          <span className="text-gray-600">€</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notiz (optional)</label>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="z.B. Tageskarte"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button type="submit" disabled={saving || transportModes.length === 0}
        className="w-full bg-blue-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Bürotag speichern'}
      </button>
    </form>
  )
}
```

- [ ] **Step 2: Implement SickPeriodForm**

Create `components/forms/SickPeriodForm.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { createSickPeriod } from '@/actions/sick-periods'

interface Props { onSuccess: () => void }

export default function SickPeriodForm({ onSuccess }: Props) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [pendingOverlap, setPendingOverlap] = useState<{ id: string; startDate: Date; endDate: Date }[]>([])

  const submit = async (cancelVacations: boolean) => {
    setSaving(true)
    setError(null)
    try {
      const result = await createSickPeriod(
        { startDate: new Date(startDate), endDate: new Date(endDate), notes: notes || undefined },
        cancelVacations
      )
      if (result.overlappingVacations.length > 0) {
        setPendingOverlap(result.overlappingVacations)
      } else {
        onSuccess()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler')
    } finally {
      setSaving(false)
    }
  }

  if (pendingOverlap.length > 0) {
    const ranges = pendingOverlap.map(v =>
      `${new Date(v.startDate).toLocaleDateString('de-DE')} – ${new Date(v.endDate).toLocaleDateString('de-DE')}`
    ).join(', ')
    return (
      <div className="space-y-4">
        <p className="text-sm">Du hast Urlaub eingetragen für: <strong>{ranges}</strong></p>
        <p className="text-sm">Soll dieser für die Krankheitstage automatisch storniert werden?</p>
        <div className="flex gap-3">
          <button onClick={() => submit(true)} className="flex-1 bg-blue-500 text-white rounded-xl py-3 font-semibold">
            Ja, stornieren
          </button>
          <button onClick={() => setPendingOverlap([])} className="flex-1 border rounded-xl py-3">
            Nein, abbrechen
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={e => { e.preventDefault(); submit(false) }} className="space-y-4">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Von</label>
          <input type="date" className="w-full border rounded-lg px-3 py-2"
            value={startDate} onChange={e => setStartDate(e.target.value)} required />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Bis</label>
          <input type="date" className="w-full border rounded-lg px-3 py-2"
            value={endDate} min={startDate} onChange={e => setEndDate(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notiz (optional)</label>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="z.B. Erkältung"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button type="submit" disabled={saving}
        className="w-full bg-red-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Krankmeldung speichern'}
      </button>
    </form>
  )
}
```

- [ ] **Step 3: Implement VacationPeriodForm**

Create `components/forms/VacationPeriodForm.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { createVacationPeriod } from '@/actions/vacation-periods'

interface Props { onSuccess: () => void }

export default function VacationPeriodForm({ onSuccess }: Props) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createVacationPeriod({
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        notes: notes || undefined,
      })
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Von</label>
          <input type="date" className="w-full border rounded-lg px-3 py-2"
            value={startDate} onChange={e => setStartDate(e.target.value)} required />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Bis</label>
          <input type="date" className="w-full border rounded-lg px-3 py-2"
            value={endDate} min={startDate} onChange={e => setEndDate(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notiz (optional)</label>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="z.B. Sommerurlaub"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button type="submit" disabled={saving}
        className="w-full bg-green-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Urlaub speichern'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Wire up Erfassen page with tab switcher**

Replace `app/(app)/erfassen/page.tsx`:

```tsx
import ErfassenClient from './ErfassenClient'
import { getProfile } from '@/actions/profile'
import { redirect } from 'next/navigation'

export default async function ErfassenPage() {
  const profile = await getProfile()
  if (!profile) redirect('/profil')
  return <ErfassenClient defaultTransportModes={profile.defaultTransportModes} />
}
```

Create `app/(app)/erfassen/ErfassenClient.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import OfficeDayForm from '@/components/forms/OfficeDayForm'
import SickPeriodForm from '@/components/forms/SickPeriodForm'
import VacationPeriodForm from '@/components/forms/VacationPeriodForm'
import { TransportMode } from '@prisma/client'

type Tab = 'buero' | 'krank' | 'urlaub'

const TABS: { id: Tab; label: string }[] = [
  { id: 'buero', label: '🏢 Bürotag' },
  { id: 'krank', label: '🤒 Krank' },
  { id: 'urlaub', label: '🌴 Urlaub' },
]

export default function ErfassenClient({ defaultTransportModes }: { defaultTransportModes: TransportMode[] }) {
  const [activeTab, setActiveTab] = useState<Tab>('buero')
  const router = useRouter()

  const onSuccess = () => router.push('/dashboard')

  return (
    <div className="p-4">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Erfassen</h1>
      </header>

      <div className="flex gap-2 mb-6">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.id ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'buero' && <OfficeDayForm defaultTransportModes={defaultTransportModes} onSuccess={onSuccess} />}
      {activeTab === 'krank' && <SickPeriodForm onSuccess={onSuccess} />}
      {activeTab === 'urlaub' && <VacationPeriodForm onSuccess={onSuccess} />}
    </div>
  )
}
```

- [ ] **Step 5: Manual test all three forms**

```bash
npm run dev
```
Test: Enter office day (today), sick period, vacation period. Verify overlap dialog appears when sick overlaps vacation.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: implement Erfassen page with office/sick/vacation forms"
```

---

## Task 15: Dashboard Page

**Files:**
- Create: `components/dashboard/StatsGrid.tsx`, `components/dashboard/TaxTip.tsx`
- Modify: `app/(app)/dashboard/page.tsx`

- [ ] **Step 1: Create StatsGrid component**

Create `components/dashboard/StatsGrid.tsx`:

```tsx
interface Stat {
  label: string
  value: number
  color: string
  bgColor: string
}

export default function StatsGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map(stat => (
        <div key={stat.label} className={`${stat.bgColor} rounded-xl p-4 text-center`}>
          <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
          <div className="text-gray-600 text-sm mt-1">{stat.label}</div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Create TaxTip component**

Create `components/dashboard/TaxTip.tsx`:

```tsx
interface Props {
  entfernungspauschale: number
  actualCosts: number
  homeOfficePauschale: number
}

export default function TaxTip({ entfernungspauschale, actualCosts, homeOfficePauschale }: Props) {
  const recommendActual = actualCosts > entfernungspauschale
  const fmt = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
      <h3 className="font-semibold text-amber-900 mb-2">💡 Steuer-Tipp</h3>
      <div className="text-sm space-y-1">
        <div className="flex justify-between">
          <span>Entfernungspauschale</span>
          <span className="font-mono">{fmt(entfernungspauschale)}</span>
        </div>
        <div className="flex justify-between">
          <span>Tatsächliche Kosten</span>
          <span className="font-mono">{fmt(actualCosts)}</span>
        </div>
        <div className={`mt-2 font-semibold ${recommendActual ? 'text-green-700' : 'text-gray-700'}`}>
          → {recommendActual ? 'Tatsächliche Kosten eintragen' : 'Entfernungspauschale günstiger'}
        </div>
        <div className="mt-2 pt-2 border-t border-amber-200 flex justify-between">
          <span>Homeoffice-Pauschale</span>
          <span className="font-mono font-semibold">{fmt(homeOfficePauschale)}</span>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Wire up Dashboard page**

Replace `app/(app)/dashboard/page.tsx`:

```tsx
import { getProfile } from '@/actions/profile'
import { listOfficeVisits, getTotalOfficeCosts } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import { getTotalWorkingDays } from '@/lib/calculations/working-days'
import { calcTaxSummary } from '@/lib/calculations/tax'
import StatsGrid from '@/components/dashboard/StatsGrid'
import TaxTip from '@/components/dashboard/TaxTip'
import Link from 'next/link'

export default async function DashboardPage() {
  const year = new Date().getFullYear()
  const profile = await getProfile()

  if (!profile) {
    return (
      <div className="p-4 pt-6">
        <h1 className="text-2xl font-bold mb-4">Willkommen</h1>
        <p className="text-gray-600 mb-4">Bitte zunächst das Profil ausfüllen.</p>
        <Link href="/profil" className="block bg-blue-500 text-white text-center rounded-xl py-3 font-semibold">
          Profil einrichten
        </Link>
      </div>
    )
  }

  const [officeVisits, sickPeriods, vacationPeriods, actualCosts] = await Promise.all([
    listOfficeVisits(year),
    listSickPeriods(year),
    listVacationPeriods(year),
    getTotalOfficeCosts(year),
  ])

  const totalWorkingDays = getTotalWorkingDays(year, profile.bundesland)
  const sickDays = sickPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const vacationDays = vacationPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const officeDays = officeVisits.length
  const homeOfficeDays = Math.max(0, totalWorkingDays - sickDays - vacationDays - officeDays)

  const taxSummary = calcTaxSummary({
    officeDays,
    oneWayDistanceKm: Number(profile.oneWayDistanceKm),
    actualCostsEur: actualCosts,
    homeOfficeDays,
  })

  const stats = [
    { label: 'Bürotage', value: officeDays, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { label: 'Homeoffice', value: homeOfficeDays, color: 'text-purple-600', bgColor: 'bg-purple-50' },
    { label: 'Urlaubstage', value: vacationDays, color: 'text-green-600', bgColor: 'bg-green-50' },
    { label: 'Kranktage', value: sickDays, color: 'text-red-600', bgColor: 'bg-red-50' },
  ]

  return (
    <div className="p-4 pt-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <span className="text-gray-500 text-sm">{year} · {totalWorkingDays} Arbeitstage</span>
      </div>

      <StatsGrid stats={stats} />
      <TaxTip {...taxSummary} />

      <Link href="/erfassen"
        className="block bg-blue-500 text-white text-center rounded-xl py-3 font-semibold">
        + Bürotag eintragen
      </Link>
    </div>
  )
}
```

- [ ] **Step 4: Manual test**

```bash
npm run dev
```
Enter some data via Erfassen, verify numbers appear correctly on Dashboard and Steuer-Tipp shows correct recommendation.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: implement dashboard with stats and tax tip"
```

---

## Task 16: Verlauf Page

**Files:**
- Create: `components/verlauf/EntryList.tsx`
- Modify: `app/(app)/verlauf/page.tsx`

- [ ] **Step 1: Implement EntryList**

Create `components/verlauf/EntryList.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { deleteOfficeVisit } from '@/actions/office-visits'
import { deleteSickPeriod } from '@/actions/sick-periods'
import { deleteVacationPeriod } from '@/actions/vacation-periods'
import { useRouter } from 'next/navigation'

type Entry =
  | { type: 'office'; id: string; date: Date; transportModes: string[]; costsEur: number | null; notes: string | null }
  | { type: 'sick'; id: string; startDate: Date; endDate: Date; workingDays: number; notes: string | null }
  | { type: 'vacation'; id: string; startDate: Date; endDate: Date; workingDays: number; notes: string | null }

const fmt = (d: Date) => new Date(d).toLocaleDateString('de-DE')

function EntryRow({ entry, onDelete }: { entry: Entry; onDelete: () => void }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm('Eintrag löschen?')) return
    setDeleting(true)
    if (entry.type === 'office') await deleteOfficeVisit(entry.id)
    if (entry.type === 'sick') await deleteSickPeriod(entry.id)
    if (entry.type === 'vacation') await deleteVacationPeriod(entry.id)
    onDelete()
  }

  return (
    <div className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0">
      <div className="flex-1">
        {entry.type === 'office' && (
          <>
            <div className="font-medium">🏢 Bürotag — {fmt(entry.date)}</div>
            <div className="text-sm text-gray-500">{entry.transportModes.join(', ')}{entry.costsEur ? ` · ${Number(entry.costsEur).toFixed(2)} €` : ''}</div>
          </>
        )}
        {entry.type === 'sick' && (
          <>
            <div className="font-medium">🤒 Krank — {fmt(entry.startDate)} – {fmt(entry.endDate)}</div>
            <div className="text-sm text-gray-500">{entry.workingDays} Arbeitstage{entry.notes ? ` · ${entry.notes}` : ''}</div>
          </>
        )}
        {entry.type === 'vacation' && (
          <>
            <div className="font-medium">🌴 Urlaub — {fmt(entry.startDate)} – {fmt(entry.endDate)}</div>
            <div className="text-sm text-gray-500">{entry.workingDays} Arbeitstage{entry.notes ? ` · ${entry.notes}` : ''}</div>
          </>
        )}
      </div>
      <button onClick={handleDelete} disabled={deleting} className="text-gray-400 hover:text-red-500 ml-3 text-sm">
        {deleting ? '…' : 'Löschen'}
      </button>
    </div>
  )
}

export default function EntryList({ entries }: { entries: Entry[] }) {
  const router = useRouter()
  const [list, setList] = useState(entries)

  const remove = (id: string) => {
    setList(l => l.filter(e => e.id !== id))
    router.refresh()
  }

  if (list.length === 0) {
    return <p className="text-gray-500 text-center py-12">Noch keine Einträge für dieses Jahr.</p>
  }

  return (
    <div className="bg-white rounded-xl divide-y divide-gray-100">
      {list.map(e => <EntryRow key={e.id} entry={e} onDelete={() => remove(e.id)} />)}
    </div>
  )
}
```

- [ ] **Step 2: Wire up Verlauf page**

Replace `app/(app)/verlauf/page.tsx`:

```tsx
import { listOfficeVisits } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import EntryList from '@/components/verlauf/EntryList'

export default async function VerlaufPage() {
  const year = new Date().getFullYear()

  const [officeVisits, sickPeriods, vacationPeriods] = await Promise.all([
    listOfficeVisits(year),
    listSickPeriods(year),
    listVacationPeriods(year),
  ])

  const entries = [
    ...officeVisits.map(v => ({ type: 'office' as const, ...v })),
    ...sickPeriods.map(p => ({ type: 'sick' as const, ...p })),
    ...vacationPeriods.map(p => ({ type: 'vacation' as const, ...p })),
  ].sort((a, b) => {
    const dateA = 'date' in a ? a.date : a.startDate
    const dateB = 'date' in b ? b.date : b.startDate
    return new Date(dateB).getTime() - new Date(dateA).getTime()
  })

  return (
    <div className="p-4 pt-6">
      <h1 className="text-2xl font-bold mb-4">Verlauf {year}</h1>
      <EntryList entries={entries} />
    </div>
  )
}
```

- [ ] **Step 3: Manual test**

Navigate to Verlauf, verify all entries appear, test delete.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: implement Verlauf page with entry list and delete"
```

---

## Task 17: Steuer Page & PDF Export

**Files:**
- Create: `components/steuer/TaxSummary.tsx`, `lib/pdf/tax-report.tsx`, `app/(app)/steuer/pdf/route.ts`
- Modify: `app/(app)/steuer/page.tsx`

- [ ] **Step 1: Implement TaxSummary component**

Create `components/steuer/TaxSummary.tsx`:

```tsx
const fmt = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })

interface Props {
  year: number
  officeDays: number
  homeOfficeDays: number
  sickDays: number
  vacationDays: number
  totalWorkingDays: number
  entfernungspauschale: number
  actualCosts: number
  recommendActualCosts: boolean
  homeOfficePauschale: number
  oneWayDistanceKm: number
}

export default function TaxSummary(props: Props) {
  return (
    <div className="space-y-4">
      <section className="bg-white rounded-xl p-4 space-y-2">
        <h2 className="font-semibold text-gray-900">Jahresübersicht {props.year}</h2>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="text-gray-600">Arbeitstage gesamt</span><span className="font-mono text-right">{props.totalWorkingDays}</span>
          <span className="text-gray-600">davon Büro</span><span className="font-mono text-right">{props.officeDays}</span>
          <span className="text-gray-600">davon Homeoffice</span><span className="font-mono text-right">{props.homeOfficeDays}</span>
          <span className="text-gray-600">Urlaubstage</span><span className="font-mono text-right">{props.vacationDays}</span>
          <span className="text-gray-600">Kranktage</span><span className="font-mono text-right">{props.sickDays}</span>
        </div>
      </section>

      <section className="bg-white rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-gray-900">Werbungskosten Wege zur Arbeit</h2>
        <div className="text-sm space-y-2">
          <div className={`flex justify-between p-2 rounded-lg ${!props.recommendActualCosts ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
            <div>
              <div>Entfernungspauschale</div>
              <div className="text-xs text-gray-500">{props.officeDays} Tage × {props.oneWayDistanceKm} km × 2</div>
            </div>
            <span className="font-mono font-semibold">{fmt(props.entfernungspauschale)}</span>
          </div>
          <div className={`flex justify-between p-2 rounded-lg ${props.recommendActualCosts ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
            <div>
              <div>Tatsächliche Kosten</div>
              {props.recommendActualCosts && <div className="text-xs text-green-700 font-medium">→ Empfehlung</div>}
            </div>
            <span className="font-mono font-semibold">{fmt(props.actualCosts)}</span>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl p-4">
        <h2 className="font-semibold text-gray-900 mb-3">Homeoffice-Pauschale</h2>
        <div className="text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-600">{Math.min(props.homeOfficeDays, 210)} Tage × 6 €</span>
            <span className="font-mono font-semibold">{fmt(props.homeOfficePauschale)}</span>
          </div>
          {props.homeOfficeDays > 210 && (
            <p className="text-xs text-gray-500">({props.homeOfficeDays} Tage erfasst, gekappt bei 210)</p>
          )}
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Step 2: Create PDF tax report**

Create `lib/pdf/tax-report.tsx`:

```tsx
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', fontSize: 11 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  subtitle: { fontSize: 11, color: '#666', marginBottom: 20 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, borderBottomWidth: 1, borderColor: '#ddd', paddingBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { color: '#444' },
  value: { fontFamily: 'Helvetica-Bold' },
  highlight: { backgroundColor: '#f0fdf4', padding: 6, borderRadius: 4, marginTop: 4 },
  highlightText: { color: '#166534', fontFamily: 'Helvetica-Bold' },
})

interface Props {
  year: number
  officeDays: number
  homeOfficeDays: number
  sickDays: number
  vacationDays: number
  totalWorkingDays: number
  entfernungspauschale: number
  actualCosts: number
  recommendActualCosts: boolean
  homeOfficePauschale: number
  oneWayDistanceKm: number
  officeLocation: string
}

const fmt = (n: number) => `${n.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`

export function TaxReportPDF(props: Props) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Arbeitszeitnachweis {props.year}</Text>
        <Text style={styles.subtitle}>Erstellt mit Arbeitszeittracker · Anlage N Vorbereitung</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Jahresübersicht</Text>
          <View style={styles.row}><Text style={styles.label}>Arbeitstage gesamt</Text><Text style={styles.value}>{props.totalWorkingDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Bürotage</Text><Text style={styles.value}>{props.officeDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Homeoffice-Tage</Text><Text style={styles.value}>{props.homeOfficeDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Urlaubstage</Text><Text style={styles.value}>{props.vacationDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Kranktage</Text><Text style={styles.value}>{props.sickDays}</Text></View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Werbungskosten Wege — {props.officeLocation}</Text>
          <View style={styles.row}><Text style={styles.label}>Entfernungspauschale ({props.officeDays} Tage × {props.oneWayDistanceKm} km)</Text><Text style={styles.value}>{fmt(props.entfernungspauschale)}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Tatsächliche Kosten</Text><Text style={styles.value}>{fmt(props.actualCosts)}</Text></View>
          {props.recommendActualCosts && (
            <View style={styles.highlight}>
              <Text style={styles.highlightText}>→ Empfehlung: Tatsächliche Kosten eintragen (höher)</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Homeoffice-Pauschale</Text>
          <View style={styles.row}>
            <Text style={styles.label}>{Math.min(props.homeOfficeDays, 210)} Tage × 6 €</Text>
            <Text style={styles.value}>{fmt(props.homeOfficePauschale)}</Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}
```

- [ ] **Step 3: Create PDF API route**

Create `app/(app)/steuer/pdf/route.ts`:

```typescript
import { renderToBuffer } from '@react-pdf/renderer'
import { TaxReportPDF } from '@/lib/pdf/tax-report'
import { getProfile } from '@/actions/profile'
import { listOfficeVisits, getTotalOfficeCosts } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import { getTotalWorkingDays } from '@/lib/calculations/working-days'
import { calcTaxSummary } from '@/lib/calculations/tax'
import { NextResponse } from 'next/server'
import React from 'react'

export async function GET() {
  const year = new Date().getFullYear()
  const profile = await getProfile()
  if (!profile) return NextResponse.json({ error: 'No profile' }, { status: 400 })

  const [officeVisits, sickPeriods, vacationPeriods, actualCosts] = await Promise.all([
    listOfficeVisits(year),
    listSickPeriods(year),
    listVacationPeriods(year),
    getTotalOfficeCosts(year),
  ])

  const totalWorkingDays = getTotalWorkingDays(year, profile.bundesland)
  const sickDays = sickPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const vacationDays = vacationPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const officeDays = officeVisits.length
  const homeOfficeDays = Math.max(0, totalWorkingDays - sickDays - vacationDays - officeDays)
  const taxSummary = calcTaxSummary({ officeDays, oneWayDistanceKm: Number(profile.oneWayDistanceKm), actualCostsEur: actualCosts, homeOfficeDays })

  const buffer = await renderToBuffer(
    React.createElement(TaxReportPDF, {
      year,
      officeDays,
      homeOfficeDays,
      sickDays,
      vacationDays,
      totalWorkingDays,
      oneWayDistanceKm: Number(profile.oneWayDistanceKm),
      officeLocation: profile.officeLocation,
      ...taxSummary,
    })
  )

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="arbeitszeitnachweis-${year}.pdf"`,
    },
  })
}
```

- [ ] **Step 4: Wire up Steuer page**

Replace `app/(app)/steuer/page.tsx`:

```tsx
import { getProfile } from '@/actions/profile'
import { listOfficeVisits, getTotalOfficeCosts } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import { getTotalWorkingDays } from '@/lib/calculations/working-days'
import { calcTaxSummary } from '@/lib/calculations/tax'
import TaxSummary from '@/components/steuer/TaxSummary'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function SteuerPage() {
  const year = new Date().getFullYear()
  const profile = await getProfile()
  if (!profile) redirect('/profil')

  const [officeVisits, sickPeriods, vacationPeriods, actualCosts] = await Promise.all([
    listOfficeVisits(year),
    listSickPeriods(year),
    listVacationPeriods(year),
    getTotalOfficeCosts(year),
  ])

  const totalWorkingDays = getTotalWorkingDays(year, profile.bundesland)
  const sickDays = sickPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const vacationDays = vacationPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const officeDays = officeVisits.length
  const homeOfficeDays = Math.max(0, totalWorkingDays - sickDays - vacationDays - officeDays)
  const taxSummary = calcTaxSummary({ officeDays, oneWayDistanceKm: Number(profile.oneWayDistanceKm), actualCostsEur: actualCosts, homeOfficeDays })

  return (
    <div className="p-4 pt-6 space-y-4">
      <h1 className="text-2xl font-bold">Steuerauswertung {year}</h1>

      <TaxSummary
        year={year}
        officeDays={officeDays}
        homeOfficeDays={homeOfficeDays}
        sickDays={sickDays}
        vacationDays={vacationDays}
        totalWorkingDays={totalWorkingDays}
        oneWayDistanceKm={Number(profile.oneWayDistanceKm)}
        {...taxSummary}
      />

      <a href="/steuer/pdf"
        className="block bg-blue-500 text-white text-center rounded-xl py-3 font-semibold">
        PDF exportieren
      </a>
    </div>
  )
}
```

- [ ] **Step 5: Manual test**

Navigate to Steuer page, verify numbers. Click PDF export, verify PDF downloads with correct data.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: implement Steuer page and PDF export"
```

---

## Task 18: PWA Setup

**Files:**
- Create: `public/manifest.json`, `public/icons/icon-192.png`, `public/icons/icon-512.png`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Create PWA icons**

Generate two simple icons (192×192 and 512×512 PNG). You can use any image editor or an online tool like https://favicon.io to generate icons from text ("AT" for Arbeitszeittracker).

Place them at:
- `public/icons/icon-192.png`
- `public/icons/icon-512.png`

- [ ] **Step 2: Create web manifest**

Create `public/manifest.json`:

```json
{
  "name": "Arbeitszeittracker",
  "short_name": "Arbeitszeit",
  "description": "Steuerrelevante Arbeitszeiterfassung für die Anlage N",
  "start_url": "/dashboard",
  "display": "standalone",
  "background_color": "#f9fafb",
  "theme_color": "#3b82f6",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

- [ ] **Step 3: Add PWA meta tags to root layout**

Update the `metadata` export in `app/layout.tsx`:

```tsx
export const metadata: Metadata = {
  title: 'Arbeitszeittracker',
  description: 'Steuerrelevante Arbeitszeiterfassung',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Arbeitszeit',
  },
}
```

Add to the `<head>` section inside layout's `<html>`:
```tsx
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <meta name="theme-color" content="#3b82f6" />
  <link rel="apple-touch-icon" href="/icons/icon-192.png" />
</head>
```

- [ ] **Step 4: Verify PWA installability on mobile**

Open http://localhost:3000 on your phone (use your local IP, e.g. http://192.168.x.x:3000). Check browser address bar for "Add to Home Screen" prompt.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add PWA manifest and icons"
```

---

## Task 19: Deploy to Vercel

- [ ] **Step 1: Push to GitHub**

```bash
git remote add origin https://github.com/YOUR_USERNAME/worktime-tracker.git
git push -u origin main
```

- [ ] **Step 2: Connect to Vercel**

1. Go to vercel.com → New Project → Import from GitHub
2. Select `worktime-tracker` repository
3. Framework preset: Next.js (auto-detected)

- [ ] **Step 3: Configure environment variables in Vercel**

In Vercel project settings → Environment Variables, add all values from `.env.local`:
- All `POSTGRES_*` variables (from Vercel Storage tab)
- All `AUTH0_*` variables (update `AUTH0_BASE_URL` to your Vercel URL)
- `OPENROUTESERVICE_API_KEY`

- [ ] **Step 4: Update Auth0 callback URLs**

In Auth0 dashboard, add your Vercel URL:
- Allowed Callback URLs: `https://your-app.vercel.app/api/auth/callback`
- Allowed Logout URLs: `https://your-app.vercel.app`

- [ ] **Step 5: Deploy and verify**

Vercel deploys automatically on push. Check the deployment log in Vercel dashboard. Open the deployed URL, log in, verify all features work.

- [ ] **Step 6: Run final manual E2E checklist**

- [ ] Login works
- [ ] Profile save with auto distance calculation
- [ ] Bürotag erfassen (today)
- [ ] Krank erfassen with vacation overlap dialog
- [ ] Urlaub erfassen with sick overlap error
- [ ] Dashboard shows correct numbers
- [ ] Verlauf shows and allows deletion
- [ ] Steuer shows comparison + correct recommendation
- [ ] PDF download works
- [ ] App installable as PWA on mobile

---

## Running Tests

```bash
# All unit tests
npm test

# Watch mode during development
npm run test:watch

# TypeScript check
npx tsc --noEmit
```

## Prerequisites Checklist

Before starting:
- [ ] Auth0 account with application created
- [ ] Vercel account with Postgres database created
- [ ] OpenRouteService API key (free registration at openrouteservice.org)
- [ ] GitHub repository created
- [ ] `.env.local` filled in from `.env.local.example`
