# MIU Notes

**The Divine Light Guides Us.**

MIU Notes is a free notes-sharing platform for Bangladeshi Diploma in Engineering
(polytechnic) students. Browse lecture notes, lab sheets and exam materials
department-wise, read PDFs online in the browser, and download them for offline
study — no login required.

---

## Features

### For students

- **Department directory** — 12 diploma departments plus a Non-Departmental
  category for subjects shared across every programme (Bangla, English,
  Mathematics, Physics, Chemistry, Social Science, …).
- **Semester filters** — semesters 1–8 on every department page.
- **Subject pages** — every published note for a subject, with read and
  download actions.
- **Read online** — PDFs open in a built-in viewer with a fullscreen option,
  built for mobile.
- **Download** — direct download that increments the download counter.
- **Global search** — debounced search across note titles, descriptions,
  subjects and departments, backed by Postgres full-text search.
- **Live counters** — view and download counts updated through a
  `SECURITY DEFINER` RPC so anonymous visitors can never write directly.
- **Responsive** — mobile-first layout, since most students browse on a phone.

### For administrators

- **Protected panel** at `/admin` — Supabase Auth email + password, with an
  `is_admin` flag on the `profiles` table.
- **Dashboard** — total notes, total downloads, notes per department and
  recent uploads.
- **Manage departments** — edit name, code, icon and description. Seeded
  departments cannot be deleted.
- **Manage subjects** — add, edit and delete subjects with department,
  semester, name and code.
- **Manage notes** — add notes with a drag-and-drop file upload (progress bar),
  dependent department → semester → subject dropdowns, tags and a publish
  toggle. Edit metadata, replace the file, unpublish, delete with confirmation.
  A searchable, filterable, paginated table lists existing notes.
- **Bulk-friendly** — after saving a note the form keeps the selected
  department, semester and subject so several notes can be added quickly.

---

## Tech stack

| Layer     | Choice                                   |
| --------- | ---------------------------------------- |
| Framework | Next.js 16 (App Router) + React 19      |
| Language  | TypeScript                               |
| Styling   | Tailwind CSS v4                          |
| Database  | Supabase Postgres (PostgREST + RLS)      |
| Auth      | Supabase Auth (email + password)         |
| Storage   | Supabase Storage — public `notes` bucket |
| Hosting   | Vercel                                   |

### Branding

| Token             | Value     | Use                         |
| ----------------- | --------- | --------------------------- |
| `brand-black`     | `#111111` | Text                        |
| `brand-blue`      | `#1F5EFF` | Primary accent (royal blue) |
| `brand-blue-dark` | `#1747CC` | Hover states                |
| `surface`         | `#F5F7FA` | Light gray surfaces         |
| `border-soft`     | `#E5E7EB` | Borders                     |

Typography is Poppins via `next/font`. The MIU logo lives at
`public/logo.png` and is used verbatim; the favicon is generated from it at
`src/app/icon.png`.

---

## Project structure

```
src/
  app/
    (public)/                 Public student-facing routes
      page.tsx                Homepage
      departments/            Directory, detail and subject pages
      notes/[id]/             Note detail with the PDF viewer
      search/                 Global search
      not-found-page/         Target of the proxy 404 rewrite
    admin/                    Protected admin panel
      (auth)/                 Login and forbidden screens
      (protected)/            Dashboard, departments, subjects, notes
      actions.ts              Server actions (every one re-checks is_admin)
    api/notes/[id]/           file / download / view counter routes
  components/                 UI components (NoteCard, PdfViewer, admin forms…)
  lib/
    data.ts                   Public data access
    auth.ts                   Session + is_admin helpers
    supabase/                 public (cookie-free) and server clients
    constants.ts              Branding, semesters, formatters
  proxy.ts                    Session refresh, admin guard, note 404
supabase/
  migrations/                 Schema, RLS, RPC functions, seeds
scripts/                      Admin setup and verification suites
```

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the environment

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable                              | Required | Purpose                                        |
| ------------------------------------- | -------- | ---------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`            | yes      | Your Supabase project URL                     |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`       | yes      | Public (anon) API key                          |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | no       | New-style publishable key (alias of the above) |
| `SUPABASE_SERVICE_ROLE_KEY`           | no       | Service role key — **server scripts only**, never exposed to the browser and never committed |
| `SUPABASE_PROJECT_REF`                | no       | Project reference, used by the CLI             |
| `NEXT_PUBLIC_SITE_URL`                | no       | Canonical site URL used for Open Graph tags    |

`.env*` is git-ignored, so real keys are never pushed to the repository.

### 3. Apply the database migrations

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

The migrations create:

- `departments`, `subjects`, `notes` and `profiles` tables with indexes
- Row Level Security policies — anonymous users may read published notes,
  subjects and departments only; only admins may write
- `department_note_counts()` and `search_notes()` RPC functions
- `increment_download()` and `increment_view()` counter RPCs
- A public `notes` storage bucket (50 MB limit; PDF, DOCX, PPTX, PNG, JPEG)
- Seed data for all 13 departments and 101 subjects

### 4. Create the first admin

```bash
node scripts/create-admin.mjs
```

The script creates the account and sets `profiles.is_admin = true`.

### 5. Run the development server

```bash
npm run dev
```

Open <http://localhost:3000>. The admin panel is at `/admin`.

---

## Adding notes

1. Sign in at `/admin`.
2. Go to **Notes → Add note**.
3. Pick the **department** (including Non-Departmental) — the **semester**
   dropdown updates automatically, and then the **subject** dropdown.
4. Enter a title and an optional description.
5. Drop or choose the file (PDF, DOCX, PPTX, PNG or JPEG, up to 50 MB). The
   upload shows a progress bar.
6. Add any tags.
7. Leave **Published** on to make the note visible immediately, or turn it off
   to save it as a draft.
8. Press **Publish note**.

The department, semester and subject stay selected afterwards, so you can add
the next note straight away.

---

## Verification scripts

The `scripts/` folder contains the suites used to validate the deployment.
Start a production server first (`npm run build && npm start`).

| Script                     | What it checks                                                     |
| -------------------------- | ------------------------------------------------------------------ |
| `smoke-test.mjs`           | Schema, RLS, storage rules and the counter RPCs                    |
| `test-admin-http.mjs`      | Admin routing, redirects and non-admin access control              |
| `test-note-lifecycle.mjs`  | Full upload → publish → read → download → unpublish → delete flow  |
| `check-admin-rls.mjs`      | Seeded-department protection and admin write permissions           |
| `check-tamper.mjs`         | That anonymous writes to notes are rejected by RLS                 |
| `verify-routes.mjs`        | Every public route, plus the 404 behaviour                         |
| `cleanup-probe-data.mjs`   | Removes leftover diagnostic notes from the database                 |

```bash
npm run build && npm start          # in one terminal
node scripts/verify-routes.mjs      # in another
```

---

## License

Built for Bangladeshi diploma students. MIT licensed.
