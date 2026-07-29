# ticktock — Project Documentation

A weekly timesheet web app built with Next.js (App Router). Employees log in, create a
weekly timesheet, add daily task entries against a project/work-type, and submit the
week for approval.

This document covers the overall architecture, the working structure of the codebase,
what each file/component is responsible for, the data model, and the styling system.
For install steps, see `README.md`.

---

## 1. Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Server Components + Server Actions) |
| UI runtime | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 (CSS-first `@theme` config, no `tailwind.config.js`) |
| Auth | NextAuth (Auth.js) v5 beta, Credentials provider, JWT sessions |
| Icons | lucide-react |
| Dates | date-fns (available; most date math is hand-rolled in `lib/utils.ts`) |
| Class helpers | clsx + tailwind-merge (combined as `cn()`) |
| "Database" | Flat JSON files in `/data`, read/written with Node's `fs` |
| Deployment target | Netlify (`netlify.toml` + `@netlify/plugin-nextjs`) |

There is no real database — `lib/db.ts` reads and writes the JSON files in `/data`
directly on the server. This is fine for local dev but **does not persist** on most
serverless hosts (see [Known Issues](#7-known-issues--things-to-check)).

---

## 2. Folder Structure

```
app/
  layout.tsx                     Root HTML layout, loads Inter font, global metadata
  page.tsx                       "/" — redirects to /timesheets or /login based on session
  globals.css                    Tailwind import + design tokens (@theme block)

  (auth)/
    login/page.tsx                Login screen (client component, calls next-auth signIn)

  (dashboard)/
    layout.tsx                    Auth-gated shell: redirects if no session, renders Navbar
    timesheets/page.tsx           Timesheet list ("My Timesheets") for the logged-in user
    timesheets/[id]/page.tsx      Single week detail/edit view

  api/
    auth/[...nextauth]/route.ts   NextAuth handler (GET/POST) — powers sign in/out
    tasks/route.ts                CRUD for individual task entries (GET/POST/PATCH/DELETE)
    timesheets/[id]/submit/route.ts   Marks a timesheet as submitted

components/
  layout/navbar.tsx               Top nav bar + user menu / logout
  timesheets/
    timesheet-table.tsx           Paginated/filterable list of a user's weekly timesheets
    weekly-view-client.tsx        Client wrapper: owns state, talks to /api/tasks
    weekly-view.tsx               Renders the Mon–Fri grid, hours progress bar, entry list
    add-entry-modal.tsx           "Add task" dialog
    edit-entry-modal.tsx          "Edit task" dialog
    delete-entry-modal.tsx        Delete confirmation dialog
    day-group.tsx                 Collapsible per-day group (not currently wired into weekly-view)
    task-row.tsx                  Single task row (used by day-group)
  ui/
    button.tsx, input.tsx, select.tsx, textarea.tsx, modal.tsx, badge.tsx, avatar.tsx
    Small, unstyled-by-default primitives shared across the app

lib/
  db.ts                           File-backed "database": reads/writes data/*.json
  data.ts                         Higher-level data functions built on db.ts (used by [id]/page.tsx)
  timesheet-utils.ts              isTimesheetEditable() — the only business rule around locking
  utils.ts                        cn(), date formatting, hour formatting, status→color mapping

data/
  users.json                      Seed users (plaintext demo passwords)
  timesheets.json                 Seed weekly timesheets
  tasks.json                      Seed task entries, linked to a timesheet_id

types/
  index.ts                        Domain types (Task, Timesheet, User) + PROJECTS/WORK_TYPES constants
  next-auth.d.ts                  Module augmentation so session.user.id is typed

auth.ts                           NextAuth config (Credentials provider, JWT callbacks)
middleware.ts                     Route guard: redirects unauthenticated users to /login
next.config.js                    ESLint-on-build disabled, unoptimized images (for Netlify)
netlify.toml                      Netlify build command + Next.js plugin
```

---

## 3. Data Model

Domain types live in `types/index.ts`:

```ts
Task {
  id, project_id, work_type_id, description, hours, date, created_at
}

Timesheet {
  id, user_id, week_start, status, total_hours, created_at, updated_at, tasks: Task[]
}

User {
  id, email, name, role: "user" | "manager" | "admin"
}
```

`PROJECTS` and `WORK_TYPES` are hard-coded constant lists (not user-editable) used to
populate the dropdowns in the entry modals and to resolve display names/colors.

### Storage layer (`lib/db.ts`)

`data/*.json` are treated as tables. Every read/write does a full file read, in-memory
filter/mutate, then a full file rewrite — there's no indexing or concurrency control.
The record shapes stored on disk (`MockUser`, `TaskRecord`, `TimesheetRecord`) are
slightly different from the domain types in `types/index.ts` — `lib/data.ts` maps
between the two (`toTask`, `toTimesheet`).

**Important:** `TimesheetRecord.status` is typed as
`"draft" | "pending" | "approved" | "rejected"` in `lib/db.ts`, but the seed data in
`data/timesheets.json` actually stores `"completed" | "incomplete" | "missing"`
(matching the `TimesheetStatus` type in `types/index.ts` instead). See
[Known Issues](#7-known-issues--things-to-check) — this mismatch currently breaks
editing/submitting for all seeded timesheets.

---

## 4. Auth Flow

- `auth.ts` configures NextAuth with a single **Credentials** provider. `authorize()`
  looks the user up by email in `data/users.json` and does a **plaintext password
  comparison** (`user.password !== password`) — fine for a demo, not for production.
- Sessions are JWT-based (no session table). The `jwt`/`session` callbacks copy the
  user's `id` onto the token/session so `session.user.id` is available everywhere.
- `middleware.ts` runs on every route except `/api/*` and static assets: it redirects
  signed-out users to `/login`, and signed-in users away from `/login`.
- `app/(dashboard)/layout.tsx` re-checks the session server-side and redirects if
  missing — a second layer of protection behind the middleware.
- API routes each call `auth()` individually and return `401` if there's no session —
  they don't rely on the middleware alone.

**Demo accounts** (from `data/users.json`):

| Email | Password | Role |
|---|---|---|
| `demo@ticktock.com` | `password123` | manager |
| `user@ticktock.com` | `password123` | user |

(The login page's own "fill demo credentials" button also uses `demo@ticktock.com`.)

---

## 5. Page-by-Page / Component-by-Component

### `app/page.tsx`
Server component. Reads the session and redirects to `/timesheets` (signed in) or
`/login` (signed out). No UI of its own.

### `app/(auth)/login/page.tsx`
Client component. Controlled email/password form that calls NextAuth's `signIn()`
with `redirect: false`, shows an inline error on failure, and hard-navigates to
`/timesheets` on success. Includes a "fill demo credentials" convenience button and a
static right-hand marketing panel.

### `app/(dashboard)/layout.tsx`
Server component shell for every authenticated page. Loads the session, redirects if
absent, and renders `<Navbar>` + a centered `<main>` container around `children`.

### `components/layout/navbar.tsx`
Client component. Sticky top bar with the "ticktock" wordmark, a Timesheets nav link,
and a user menu (name/email + a "Log out" button that calls `signOut`). The dropdown
closes on outside-click via a `mousedown` listener + ref check.

### `app/(dashboard)/timesheets/page.tsx`
Server component — the timesheet list ("My Timesheets"). **Note:** this page currently
imports `data/timesheets.json` and `data/tasks.json` directly and computes status/hours
in the component, instead of calling `getTimesheets()` from `lib/data.ts` (that call is
commented out). See [Known Issues](#7-known-issues--things-to-check). Status is derived
per timesheet from summed hours:
- `total_hours >= 40` → `completed`
- `0 < total_hours < 40` → `incomplete`
- `total_hours === 0` → `missing`

Renders `<TimesheetTable>`, or an empty state with a "Create your first timesheet"
button (a Server Action that calls `createTimesheet`) when there are no timesheets.

### `components/timesheets/timesheet-table.tsx`
Client component. Takes the full `Timesheet[]` list and owns all list-level UI:
- Status filter (`all` / `completed` / `incomplete` / `missing`)
- Date range filter (`all` / `this_month` / `last_month`)
- Client-side pagination (5/10/20 per page, prev/next, numbered pages with ellipsis)
- Desktop `<table>` layout and a separate mobile card layout (`hidden md:block` /
  `block md:hidden`)
- Each row links to `/timesheets/[id]`; the action label changes by status
  (`completed` → "View", `incomplete` → "Update", `missing` → "Create")

### `app/(dashboard)/timesheets/[id]/page.tsx`
Server component. Loads one timesheet via `getTimesheet(id)`, 404s if it doesn't exist
or doesn't belong to the current user, and renders `<WeeklyViewClient>` with the
initial data. Uses `export const dynamic = "force-dynamic"` so it's never statically
cached.

### `components/timesheets/weekly-view-client.tsx`
Client component. This is the state/data owner for the detail page:
- Holds `tasks` and `currentWeekStart` in state, seeded from server-rendered props
- `handleAddTask` / `handleUpdateTask` / `handleDeleteTask` call `/api/tasks`
  (POST/PATCH/DELETE) and refetch the task list on success
- `handleSubmit` calls `/api/timesheets/[id]/submit` and does `router.refresh()`
- `shiftWeek` moves `currentWeekStart` ±7 days and pushes a `?week=` query param
  (note: `[id]/page.tsx` doesn't currently read that query param back out)
- Surfaces API errors in a banner above `<WeeklyView>`

### `components/timesheets/weekly-view.tsx`
Client component — the main visual piece of the detail page:
- Builds 5 dates (Mon–Fri) from `weekStart`
- Header: date range + an hours-vs-target (40h) progress bar
- A locked-state banner when `isTimesheetEditable(status)` is false
- Per-day rows: each task shown as a card (description, hours, project badge, and an
  edit/delete "⋯" popover menu when editable); an "Add new task" dashed button per day
  when editable
- Renders `<AddEntryModal>`, `<EditEntryModal>`, `<DeleteEntryModal>` and wires their
  callbacks to the `onAddTask` / `onUpdateTask` / `onDeleteTask` props passed down from
  `WeeklyViewClient`

### `components/timesheets/add-entry-modal.tsx` / `edit-entry-modal.tsx` / `delete-entry-modal.tsx`
Self-contained client components, each with their own local form state (not built on
top of the shared `components/ui/*` primitives — they use raw Tailwind-styled
`<select>`/`<textarea>`/`<button>` elements instead). Add/Edit collect project, work
type, description, and an hours stepper (1–24, default 12 for Add). Delete shows a
confirmation with the task summary before calling `onConfirm`.

### `components/timesheets/day-group.tsx` + `task-row.tsx`
A collapsible day/task-list pairing that mirrors what `weekly-view.tsx` renders inline.
**Currently unused** by any page — `weekly-view.tsx` re-implements the same day/task
rendering directly rather than composing these. Kept as reusable building blocks; see
[Known Issues](#7-known-issues--things-to-check).

### `components/ui/*`
Small shared primitives, each a thin wrapper around a native element styled with the
design tokens from `globals.css`:
- **Button** — `variant`: primary / secondary / outline / ghost / danger; `size`: sm /
  md / lg / icon
- **Input / Textarea / Select** — optional `label`, optional `error` (adds a red ring +
  helper text)
- **Badge** — `variant`: default / success / warning / error / muted (pill shape)
- **Avatar** — renders initials from a `name` prop on a colored circle
- **Modal** — generic dialog: backdrop click-to-close, Escape-to-close, locks
  `body` scroll while open. (Note: the entry modals above don't use this — they render
  their own bespoke modal markup.)

### `lib/utils.ts`
- `cn()` — merges class names (clsx + tailwind-merge)
- `formatHours(n)` → `"4.0h"`
- `toLocalDateStr(date)` → local `YYYY-MM-DD` (avoids UTC-shift bugs from
  `toISOString()`)
- `formatDateRange(start, end)` → `"Jul 21 – 25, 2026"` style range
- `getStatusColor(status)` → maps a status string to a badge variant name

### `lib/timesheet-utils.ts`
- `isTimesheetEditable(status)` → `true` only for `"draft"` or `"rejected"`. This is
  the single gate used by the API routes and the UI to decide whether a timesheet can
  still be changed.

---

## 6. Styling Guide

Tailwind v4 is configured entirely in CSS via `app/globals.css` — there is no
`tailwind.config.js`. Design tokens are declared once in an `@theme` block and consumed
either as Tailwind utility classes (Tailwind auto-generates them from the tokens) or as
raw CSS variables (`var(--color-...)`), which is how most components in this app
actually reference color, since many were written against `var(--color-foreground)` etc.
directly rather than a Tailwind class like `text-foreground`.

### Color tokens (`--color-*`)

| Token | Value | Used for |
|---|---|---|
| `background` | `#fcfcfc` | Page background |
| `foreground` | `#1c222b` | Primary text |
| `card` | `#ffffff` | Card/surface background |
| `card-foreground` | `#1c222b` | Text on cards |
| `muted` | `#f0f3f6` | Subtle backgrounds (hover states, empty states) |
| `muted-foreground` | `#68717a` | Secondary/help text |
| `border` / `input` | `#e0e4e8` | Borders, input outlines |
| `ring` | `#0082f8` | Focus ring |
| `primary` | `#1C64F2` | Primary brand color (badges, accents, login panel) |
| `primary-button` | `#1A56DB` | Primary button background (slightly darker than `primary`) |
| `primary-foreground` | `#fafafa` | Text on primary surfaces |
| `secondary` / `accent` | `#0082f8` | Secondary accents |
| `success` | `#009e60` | Approved/completed states |
| `warning` | `#f19800` | Pending/incomplete states |
| `error` | `#f33f5b` | Rejected/destructive states |

### Radius tokens

`--radius-sm: 0.375rem`, `--radius-md: 0.5rem`, `--radius-lg: 0.625rem`,
`--radius-xl: 0.875rem` — map to Tailwind's `rounded-sm/md/lg/xl` utilities.

### Typography

Font is **Inter**, loaded two ways (a minor inconsistency to be aware of):
- `--font-sans` in the `@theme` block (drives the `font-sans` utility)
- `next/font/google` in `app/layout.tsx`, applied as a class on `<html>`

### Two visual "systems" in the codebase

Worth knowing when extending the UI: the app currently mixes two different styling
approaches rather than a single consistent one:

1. **Token-driven** (`components/ui/*`, `navbar`, `login`, `day-group`, `task-row`) —
   uses `var(--color-*)` CSS variables and the shared UI primitives above.
2. **Hard-coded Tailwind grays/blues** (`timesheet-table`, `weekly-view`,
   `add-entry-modal`, `edit-entry-modal`, `delete-entry-modal`) — uses literal classes
   like `bg-white`, `text-gray-900`, `border-gray-100`, `bg-blue-600` instead of the
   theme tokens, and renders its own modal chrome instead of `components/ui/modal.tsx`.

If you're adding new UI, prefer the token-driven approach (system 1) for consistency
with the design system, unless you're specifically extending one of the pages already
built with system 2.

### Component variant reference

- **Button**: `primary` (filled brand blue), `secondary` (muted gray fill),
  `outline` (bordered, transparent), `ghost` (no border/fill until hover), `danger`
  (filled red). Sizes: `sm` (h-8), `md` (h-10, default), `lg` (roughly h-10.5, more
  horizontal padding), `icon` (square, h-10 w-10).
- **Badge**: pill-shaped, `default/success/warning/error/muted`, always
  `capitalize`d text.
- Status → badge color mapping (`getStatusColor` in `lib/utils.ts`): `approved` →
  success, `pending` → warning, `rejected` → error, `draft`/default → muted. (Note this
  vocabulary is the `draft/pending/approved/rejected` set, not the
  `completed/incomplete/missing` set actually used by the seed data and
  `timesheet-table.tsx` — see below.)

---

## 7. Known Issues / Things to Check

These aren't necessarily bugs to "fix" blindly — some may be intentional
work-in-progress — but they're worth flagging for whoever picks this up next:

1. **Two different status vocabularies are in play.**
   `types/index.ts` defines `TimesheetStatus = "completed" | "incomplete" | "missing"`
   and that's what's stored in `data/timesheets.json` and used by
   `timesheet-table.tsx`. But `lib/db.ts`'s `TimesheetRecord.status` type, the submit
   route, and `isTimesheetEditable()` all use a *different* vocabulary:
   `"draft" | "pending" | "approved" | "rejected"`. Since none of the seed data uses
   `"draft"`, `isTimesheetEditable()` currently returns `false` for every seeded
   timesheet on the detail page, and `POST /api/timesheets/[id]/submit` will always
   respond `"Already submitted"` (it only allows submitting from `"draft"`). Worth
   deciding on one status vocabulary and updating the other side to match.

2. **The timesheet list page bypasses `lib/data.ts`.**
   `app/(dashboard)/timesheets/page.tsx` imports `data/timesheets.json` /
   `data/tasks.json` directly and computes status in the component; the
   `getTimesheets(session.user.id)` call is commented out. This means the list page
   isn't scoped to the logged-in user — it shows all seed timesheets regardless of who's
   logged in.

3. **`day-group.tsx` and `task-row.tsx` are unused.** `weekly-view.tsx` re-implements
   the same day/task rendering inline with different (hard-coded gray) styling instead
   of composing these two components.

4. **The `?week=` query param isn't read back.** `weekly-view-client.tsx` pushes
   `?week=YYYY-MM-DD` when navigating between weeks, but
   `app/(dashboard)/timesheets/[id]/page.tsx` doesn't read `searchParams` — it always
   loads the timesheet's own `week_start`. Combined with there being one Timesheet
   record per week (not a rolling range), "next/prev week" navigation on the detail
   page won't actually load a different timesheet unless one exists for that week.

5. **Passwords are stored and compared in plaintext** (`lib/db.ts` / `auth.ts`). Fine
   for a demo/seed dataset; would need hashing (e.g. bcrypt) before any real user data
   is involved.

6. **The JSON "database" doesn't persist on most serverless deployments** (including
   Netlify's default Next.js runtime) — writes go to the deployed filesystem, which is
   typically ephemeral/read-only per invocation. Local `npm run dev` / `npm start` on a
   persistent server work fine since they write to the real `data/*.json` files on disk.

7. **The original README's demo credentials didn't match the seed data** — it listed
   `manager@ticktock.com`, but `data/users.json` actually has `demo@ticktock.com`
   (manager role) and `user@ticktock.com` (user role). Corrected in the updated
   `README.md`.
