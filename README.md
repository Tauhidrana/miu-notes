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
- **Download** — a direct download with the original file name, served from the
  Supabase Storage CDN. The download counter still increments.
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
- **Manage subjects** — add, rename, edit the code and delete subjects you have
  created. Deletion is blocked while a subject still has notes attached.
- **Manage notes** — add notes with a drag-and-drop file upload (progress bar,
  cancel and retry), dependent department → semester → free-text subject, tags and
  a publish toggle. Edit metadata, replace the file, unpublish, delete with
  confirmation. A searchable, filterable, paginated table lists existing notes.
- **Uploads never touch the server** — the browser sends the file straight to
  Supabase Storage using the signed-in admin's own token, so a 40 MB PDF behaves
  exactly like a 40 KB one. Storage RLS is what authorises the write.
- **Clear error messages** — "this file is larger than 50 MB", "this file type
  is not supported", "your session has expired" and "the connection dropped —
  try again" instead of a generic failure. The form keeps everything you typed
  when a save fails.
- **Subjects come only from the admin panel** — there is no pre-populated
  subject list anywhere. The admin types the subject name; the server matches it
  case-insensitively within the department and semester, reusing an existing
  subject or creating a new one.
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
| Hosting   | Vercel — `sin1` region (`vercel.json`)  |

The Vercel functions run in Singapore because the Supabase project does. The
default region was `iad1` (Virginia), which put a trans-Pacific round trip in
front of every database call; moving the functions next to the database cut
the admin page timings roughly in half. Change `regions` in `vercel.json` if
the Supabase project is ever moved to another region.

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
    api/subjects/             Admin-only subject suggestions
  components/                 UI components (NoteCard, PdfViewer, admin forms…)
  lib/
    data.ts                   Public data access
    auth.ts                   Session + is_admin helpers
    supabase/                 public (cookie-free) and server clients
    upload.ts                 Browser-side upload: validation, progress, abort
    storage-url.ts            Direct Supabase Storage URLs for students
    constants.ts              Branding, semesters, formatters
  proxy.ts                    Session refresh, admin guard, note 404
supabase/
  migrations/                 Schema, RLS, RPC functions, seeds
scripts/                      Admin setup and verification suites
  lib/test-session.mjs        Mints a real Supabase session for the suites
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
- `subject_counts_by_department()` — grouped subject counts for the admin panel
- Performance indexes on the columns the admin listing and the public pages
  filter and sort by (`department_id`, `semester`, `subject_id`,
  `is_published`, `created_at`, and a case-insensitive trigram index on the
  subject name)
- A public `notes` storage bucket (50 MB limit; PDF, DOC, DOCX, PPT, PPTX, XLS,
  XLSX, PNG, JPEG, WEBP)
- Seed data for all 13 departments (12 diploma departments + the
  Non-Departmental category). Subjects are **not** seeded — they are created
  by admins from the admin panel.

### 4. Create the first admin

```bash
node scripts/create-admin.mjs "you@example.com" "your-password"
```

The script creates the account and sets `profiles.is_admin = true`. Pass the
password on the command line for the one-off run — it is never written to a
file, so it cannot be committed by accident.

### Forgotten passwords

The login screen has a **Forgot your password?** link. It sends a reset email
through Supabase, and the link opens `/admin/reset-password`, where a new
password can be chosen.

Supabase restricts where a recovery link may redirect to, and the project
allows the site origin only — so the link lands on the site root with the
session tokens in the URL fragment. A small client component notices that
fragment and forwards the visitor to the reset screen. Both steps live in
`src/components/recovery-redirect.tsx` and
`src/components/admin/password-reset-form.tsx`.

### 5. Run the development server

```bash
npm run dev
```

Open <http://localhost:3000>. The admin panel is at `/admin`.

---

## Adding notes

1. Sign in at `/admin`.
2. Go to **Notes → Add note**.
3. Pick the **department** (including Non-Departmental) and then the
   **semester**.
4. **Type the subject name.** The subject field is free text — there is no
   fixed list. If the name already exists in that department and semester it is
   reused (matching is case-insensitive, so "Physics" and "physics" are the
   same subject); if it is new, the subject is created automatically. Existing
   subjects for the selected department and semester appear as suggestion chips
   to click, but you are never restricted to them. An optional subject code can
   be given alongside.
5. Enter a title and an optional description.
6. Drop or choose the file (PDF, DOCX, PPTX, PNG or JPEG, up to 50 MB). The
   upload shows a progress bar.
7. Add any tags.
8. Leave **Published** on to make the note visible immediately, or turn it off
   to save it as a draft.
9. Press **Publish note**.

The department, semester and subject stay selected afterwards, so you can add
the next note straight away.

### Managing subjects

**Subjects → Manage subjects** lists every subject you have created, with its
department, semester and code. You can rename a subject, change its code, or
delete it.

Deleting a subject is **blocked while it still has notes attached** — the
confirmation dialog explains how many notes are in the way and asks you to move
or delete them first. This is deliberately safer than cascading the deletion
through to the notes and their stored files.

### What students see

A subject appears on a department or semester page only once it has at least
one **published** note. Subjects you create but have not filled with notes
yet stay out of the public site, so students never land on an empty subject
page. The homepage counters therefore read `0 notes` until you publish your
first note.

---

## File uploads

The upload path is deliberately split so that no request body ever carries the
file:

```
browser ──(1) upload bytes──▶ Supabase Storage   (admin's own JWT + Storage RLS)
browser ──(2) save the row──▶ server action      (a few hundred bytes)
```

Step 1 goes straight to the Storage CDN. It never passes through a Vercel
function, so the ~4.5 MB serverless request limit and the 1 MB Server Action
body limit do not apply. Storage RLS is what decides whether the write is
allowed: only a signed-in admin can insert or delete objects.

Step 2 records where the file landed. If it fails, the just-uploaded object is
deleted again, so a failed attempt never leaves an orphan file behind. When a
file is replaced or a note is deleted, the old object is removed too.

| Rule | Value |
| --- | --- |
| Maximum file size | 50 MB (`MAX_FILE_SIZE_BYTES` in `src/lib/constants.ts`) |
| Allowed types | PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, PNG, JPG, WEBP |
| Storage path | `<uuid>-<slug>.<ext>` — the original name is kept in the database |
| Bucket | `notes` (public for reads; writes are admin-only) |

The rules are checked twice: on the client, so the admin is told immediately,
and by the Storage bucket, so the server is the final authority. The MIME list
in `src/lib/constants.ts` and the bucket's `allowed_mime_types` are kept in
step by `supabase/migrations/20260101001000_performance_indexes.sql`.

### Storage access model

The bucket is **public**. Published notes are linked straight to the CDN:

- View: `<supabase>/storage/v1/object/public/notes/<path>`
- Download: the same URL with `?download=<original file name>`, which makes
  Supabase send `Content-Disposition: attachment` with the original name.

A public bucket keeps drafts unreachable in the way that matters: a draft note
is never linked from the public UI, its row is unreadable under RLS, and the
storage key is a random UUID that is only ever revealed to an admin. The
alternative — signed URLs — would add a server round trip to every open and
every download for no practical gain here.

The app does not proxy the bytes. `/api/notes/[id]/file` redirects to the CDN
and `/api/notes/[id]/download` only counts the download, because a Vercel
function cannot carry a response body above ~4.5 MB.

---

## Verification scripts

The `scripts/` folder contains the suites used to validate the deployment.
Start a server first (`npm run dev`, or `npm run build && npm start`).

Every suite runs against the real Supabase project and mints a real admin
session through the Supabase admin API, so **no password is needed and none is
stored in the repository**. Set `ADMIN_EMAIL` to test a different account.

```bash
npm run build                       # zero type and lint errors
npx eslint src scripts --quiet      # zero errors

node scripts/smoke-test.mjs            <base-url>   # RLS, counters, storage
node scripts/verify-routes.mjs         <base-url>   # every public route
node scripts/test-admin-http.mjs       <base-url>   # admin pages + non-admin block
node scripts/test-note-lifecycle.mjs   <base-url>   # publish, download, unpublish
node scripts/test-note-flow.mjs        <base-url>   # create, edit, replace, delete
node scripts/test-upload-lifecycle.mjs <base-url>   # 200 KB / 10 MB / 45 MB uploads
node scripts/test-typed-subject.mjs    [email]      # typed subjects + case reuse
node scripts/check-admin-rls.mjs                    # admin RLS probes
```

| Script                       | What it checks                                                     |
| -------------------------- | ------------------------------------------------------------------ |
| `smoke-test.mjs`           | Schema, RLS, storage rules and the counter RPCs                    |
| `verify-routes.mjs`         | Every public route, including the 404 paths                        |
| `test-admin-http.mjs`      | Admin routing, redirects and non-admin access control              |
| `test-note-lifecycle.mjs`  | Full upload → publish → read → download → unpublish → delete flow  |
| `test-note-flow.mjs`       | Create, edit, replace the file, delete — and subject rules         |
| `test-upload-lifecycle.mjs`| 200 KB, 10 MB and 45 MB uploads, Bengali file names, RLS checks   |
| `test-typed-subject.mjs`   | Typed subject creation, case-insensitive reuse and cleanup         |
| `check-admin-rls.mjs`      | That a real admin session can write and a student cannot           |
| `check-tamper.mjs`         | That anonymous writes to notes are rejected by RLS                 |
| `cleanup-probe-data.mjs`   | Removes leftover diagnostic notes from the database                 |

`test-upload-lifecycle.mjs` uploads a 200 KB, a 10 MB and a 45 MB file, plus a
file with a Bengali name, and confirms a non-admin is rejected by Storage RLS.
`test-note-flow.mjs` drives the whole note lifecycle through the real server
action — a new typed subject, the same name in a different case reusing it, the
same name in another department creating a separate subject, replacing the
file, unpublishing and deleting — and checks that no orphan object is left
behind.

---

## License

Built for Bangladeshi diploma students. MIT licensed.
