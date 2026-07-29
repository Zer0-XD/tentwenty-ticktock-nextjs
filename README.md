# ticktock — Timesheet App

A weekly timesheet application where employees log daily work entries against a
project and work type, and submit the week for approval. Built with Next.js 15, React
19, TypeScript, Tailwind CSS v4, and NextAuth for authentication.

See **`Documentation.md`** for full architecture notes, a file-by-file breakdown of
every component, the data model, and the styling guide.

---

## Setup Instructions

**Requirements:** Node.js 18.18+ (Next.js 15 / React 19 requirement) and npm.

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

Create a `.env` file in the project root with:

```
AUTH_SECRET=your-random-secret
```

`AUTH_SECRET` is required by NextAuth v5 to sign JWTs/cookies. Generate one with:

```bash
npx auth secret
# or
openssl rand -base64 32
```

No other environment variables are required — there's no external database or API key;
the app reads/writes local JSON files in `/data`.

### 3. Run the dev server

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### 4. Log in

Use one of the seeded demo accounts (from `data/users.json`):

| Email | Password | Role |
|---|---|---|
| `demo@ticktock.com` | `password123` | manager |
| `user@ticktock.com` | `password123` | user |

The login page also has an "I am lazy to type so fill the form for me" button that
autofills the `demo@ticktock.com` account.

### Other scripts

```bash
npm run build      # production build
npm run start      # run the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

### Deployment

A `netlify.toml` is included (`npx next build`, published via
`@netlify/plugin-nextjs`), so the app is set up to deploy to Netlify out of the box.
See the note under **Assumptions / Notes** below about data persistence before relying
on this in a real deployment.

---

## Frameworks / Libraries Used

| Package | Purpose |
|---|---|
| **next** (15.x) | App Router framework — routing, server components, API routes, middleware |
| **react** / **react-dom** (19.x) | UI runtime |
| **next-auth** (v5 beta) | Authentication — Credentials provider, JWT sessions, route middleware |
| **tailwindcss** (v4) + **@tailwindcss/postcss** | Styling, configured via CSS `@theme` tokens (no `tailwind.config.js`) |
| **lucide-react** | Icon set used throughout the UI |
| **date-fns** | Date utility library (installed; most date logic in this codebase is hand-written in `lib/utils.ts`) |
| **clsx** + **tailwind-merge** | Combined into a `cn()` helper for conditional/merged class names |
| **typescript** | Static typing |
| **eslint** + **eslint-config-next** | Linting |

No external database or ORM is used — data is stored in flat JSON files under `/data` and read/written with Node's `fs` module (`lib/db.ts`).

### State Management Architecture: `sessionStorage` vs. Zustand

- **Choice**: Browser `sessionStorage` (`lib/session-store.ts`) is used for client-side state persistence instead of global state libraries like Zustand.
- **Rationale**: In Zustand or plain in-memory React state, refreshing the browser page (`F5`, `Ctrl+R`, or full page reloads) resets all in-memory store states back to initial defaults. Using `sessionStorage` ensures task modifications and calculated timesheet statuses (`COMPLETED`, `INCOMPLETE`, `MISSING`) persist seamlessly across browser refreshes and tab navigations while keeping session state cleanly isolated per tab without unnecessary store boilerplate.

---

## Assumptions / Notes

- **Storage is a mock JSON "database", not a real one.** `data/users.json`,
  `data/timesheets.json`, and `data/tasks.json` are read and rewritten directly on the
  server (`lib/db.ts`). This is intended for local development/demo use — on most
  serverless hosts (including a default Netlify Next.js deployment) the filesystem is
  ephemeral, so writes (new tasks, submitted timesheets, etc.) won't persist between
  requests in production. A real deployment would need a proper database.
- **Passwords are plaintext.** `data/users.json` stores passwords in plain text and
  `auth.ts` compares them directly — acceptable for seeded demo accounts only.
- **Projects and work types are fixed constants**, not user- or admin-editable data
  (`PROJECTS` / `WORK_TYPES` in `types/index.ts`).
- **A work week is Monday–Friday** (5 days) with a 40-hour target used for the progress
  bar and for computing `completed` / `incomplete` / `missing` status on the list page.
- **One timesheet per calendar week per user** — `createTimesheet` refuses to create a
  second timesheet with the same `week_start`.
- There's a status-vocabulary mismatch between the seed data / list page
  (`completed`/`incomplete`/`missing`) and the edit-lock/submit logic
  (`draft`/`pending`/`approved`/`rejected`), which currently means seeded timesheets
  can't be edited or submitted through the detail page as-is. Flagged in detail (with
  the exact locations) in `Documentation.md § 7 — Known Issues`.
- The timesheet list page (`app/(dashboard)/timesheets/page.tsx`) currently reads the
  JSON data files directly rather than the user-scoped `getTimesheets()` helper — also
  covered in `Documentation.md § 7`.
- The original version of this README listed `manager@ticktock.com` as a demo login;
  the actual seeded account is `demo@ticktock.com` — corrected above.

---

## Time Spent

_Add your own breakdown here, e.g.:_

| Task | Time |
|---|---|
| Project setup & auth | |
| Timesheet list + filters/pagination | |
| Weekly view + entry CRUD | |
| Styling / polish | |
| **Total** | |
