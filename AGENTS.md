# MIU Notes — agent guide

## Summary

MIU is a free notes-sharing site for Bangladeshi Diploma in Engineering (polytechnic) students. Tagline: **"The Divine Light Guides Us."** Students browse without logging in: 12 fixed departments + a **Non-Departmental** category → semester 1–8 → subject → notes (mostly PDFs), readable online and downloadable. Admin panel at `/admin` (Supabase Auth, admin-only) is the only place notes/subjects are added. The admin types a subject name; a case-insensitive match inside the same department + semester reuses it, otherwise a new row is created. No dummy subjects/notes exist.

Stack: Next.js 16 (App Router, Turbopack, Cache Components) + React 19 + TypeScript + Tailwind v4, Supabase (Postgres/Auth/Storage, RLS on), GitHub, Vercel (`sin1`).

## Folder structure

```
src/app/(public)/        Student routes: home, departments/[slug], subjects, notes/[id], search, recent, non-departmental
src/app/admin/           /(auth) login/forbidden/reset-password; /(protected) dashboard, departments, subjects, notes; actions.ts (server actions)
src/app/api/notes/[id]/  download / file / view counter routes
src/app/api/subjects/    admin-only subject suggestions
src/app/auth/callback/   OAuth callback
src/components/          UI + admin forms (add/edit note, subject/department managers, PDF reader, search, counters)
src/lib/                 auth, constants, data access, upload, storage URLs, types, utils
src/lib/supabase/        server (cookies), public (cookie-free), browser clients
src/proxy.ts             Next.js 16 proxy: session refresh, /admin gate, request-time 404 for missing notes
supabase/migrations/     Schema, RLS, RPCs, seeds
scripts/                 Admin setup + verification suites (service-role scripts, never commit keys)
public/logo.png          Brand logo — the source artwork of record, never redrawn
public/brand/            Derived brand assets (see "Brand assets")
public/pdfjs/            Self-hosted PDF.js worker, standard fonts and cmaps
graphify-out/            Knowledge graph (query/explain before raw file reads)
.opencode/               DCP config + Graphify plugin
```

## Run / build

```bash
npm install
cp .env.example .env.local   # fill in real values locally; never commit .env*
npm run dev                  # http://localhost:3000
npm run build                # MUST pass before every commit
npm run lint
```

`next.config.ts` injects `NEXT_PUBLIC_SITE_COPY_YEAR` at build time so prerender and render see the same value — do not move `new Date()` into components.

## Supabase schema + RLS

Tables: `profiles` (mirrors auth.users, `is_admin`), `departments` (13 seeded rows: 12 departments + Non-Departmental, `is_seeded=true`), `subjects` (department_id, name, semester 1–8, unique on `(department_id, lower(btrim(name)), semester)`), `notes` (subject_id, file_path/name/size/mime, counters, tags, `is_published`, timestamps).

RLS is enabled on all four tables. `public.is_admin()` is `SECURITY DEFINER` with fixed `search_path`, checking `profiles.is_admin`. `handle_new_user()` creates a profile; nobody is admin by default.

- `departments`, `subjects`: public SELECT; writes admin-only. Deleting a seeded department is blocked (`is_seeded = false` required).
- `notes`: anon SELECT only when `is_published = true` (admins see all); all writes admin-only.
- `profiles`: users read their own row; admins full access.
- Storage bucket `notes` is public with a 50 MB limit and an MIME allowlist that must match `ALLOWED_MIME_TYPES` in `src/lib/constants.ts`. Objects: public read, admin-only insert/update/delete; path `notes/<note-uuid>/<file-name>`.
- Counters are changed only via `SECURITY DEFINER` RPCs `increment_download` / `increment_view` (published notes only). Other RPCs: `department_note_counts`, `search_notes` (FTS + trigram), `subject_counts_by_department`; admin-only `admin_dashboard_stats`, `admin_notes_per_department`. `promote_admin_if_allowlisted()` promotes only `auth.uid()` when the verified email is in the hard-coded allowlist (also mirrored in `ADMIN_EMAILS`).
- Admin access is checked in depth: `proxy.ts` verifies a valid session, `profiles.is_admin`, and the email allowlist; every server action re-checks `is_admin`; RLS remains authoritative.

## Brand assets

`public/logo.png` is the **source artwork of record**: the rounded "Miu" wordmark with the blue swoosh and the "The Divine Light Guides Us." tagline. Never edit, redraw or recolour it.

Every other brand file is **derived** from it by `scripts/generate-logo-assets.mjs`, which crops the measured pixel bounds and removes the white background with a luminance key. Re-run that script after any change to the source:

```bash
node scripts/generate-logo-assets.mjs
```

Outputs in `public/brand/`:

| File | Use |
| --- | --- |
| `logo-wordmark.png` | Header and admin rail — the wordmark only, transparent |
| `logo-full.png` | Hero, footer, admin login — the wordmark plus the tagline |
| `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Browser and home-screen icons |
| `icon-maskable-192.png`, `icon-maskable-512.png` | Maskable icons (artwork inside the safe zone) |
| `og-image.png` | 1200×630 share card |

`src/components/ui/logo.tsx` exposes `Logo` and `LogoLink` with a `variant` of `"wordmark"` or `"full"`. Always pass `sizes` so Next.js serves a small file — the header logo is drawn at ~110px, not at the 672px intrinsic width.

## PDF reader

The reader is **PDF.js canvas-based**, not an `<object>` embed. The embed relied on a browser PDF plugin that does not exist on Android Chrome, iOS Safari or in most in-app browsers, so PDFs simply did not open on a phone.

- `pdfjs-dist` is the only new runtime dependency; the worker is **self-hosted** at `public/pdfjs/pdf.worker.min.mjs` — nothing is fetched from a CDN.
- The standard fonts and character maps are self-hosted too (`public/pdfjs/standard_fonts/`, `public/pdfjs/cmaps/`). PDF.js otherwise pulls them from a Mozilla CDN, which leaves text blank when that host is unreachable.
- Only the pages near the viewport are drawn; each page releases its canvas when it scrolls away, and the canvas edge is capped so a 3× phone does not allocate an oversized buffer.
- If the file cannot be opened the reader shows an error with a **Download PDF** fallback — never a blank screen.

## Note previews by file type

`src/app/(public)/notes/[id]/page.tsx` branches on the MIME type:

- **PDF** → the PDF.js reader above.
- **Image** → shown inline with a plain lazy `<img>` plus a caption and an *Open full size* link. It is deliberately **not** `next/image`: the file lives on Supabase Storage, and the image optimizer would have to proxy the cross-origin object through this app, which fails. The file is already served from a CDN, so it is loaded directly.
- **Office document** (docx/pptx/xls) → a file card with the download action, because there is no browser preview.

## Design system

All tokens live in `src/app/globals.css` as CSS variables exposed to Tailwind through `@theme inline`. No component should contain a raw hex colour.

- Brand: ink `#111111`, royal blue `#1F5EFF`, hover `#1747CC`, soft background `#F4F7FF`.
- A full blue scale (`--color-blue-50` … `--color-blue-900`), blue-cast neutrals, and success/warning/danger/info pairs.
- `--on-accent` flips between white and near-black so accent buttons keep AA contrast in both themes.
- One icon set (`lucide-react`) at stroke widths 1.75 / 2. Icons are always decorative (`aria-hidden`) with the label beside them; icon-only buttons need an `aria-label` and a 44px target.

### Grid tracks

Name the track at **every** breakpoint (`grid-cols-1 … lg:grid-cols-3`). A grid that only defines a `lg:` track has no track on a phone, and the implicit track is sized to `auto` — the widest card — which makes the page scroll sideways. The same applies to `min-w-0` on grid and flex children. `scripts/check-overflow.mjs` catches this.

## Deployment

Push to `main` on GitHub (`Tauhidrana/miu-notes`) → Vercel auto-deploys. `vercel.json` pins functions to `sin1` next to Supabase. Redeploy manually with `vercel --prod`. Real keys live only in Vercel project env / local `.env.local`; `.env*` is git-ignored except `.env.example`. Never print, write, commit, or log secrets.

### Local environment

`vercel env pull .env.local --environment=production` writes the production values, but the CLI masks them as `[SENSITIVE]` in some shells. The public values are also recoverable from the Supabase CLI:

```bash
supabase projects api-keys --project-ref <ref>
```

The `default` row is the publishable (anon) key — `sb_publishable_…` — which is safe to write into `.env.local`. The `service_role` row is needed by the admin test scripts; keep it out of git.

## Brand rules

The logo is `public/logo.png` — use verbatim, never redraw. Colors are defined once in `src/app/globals.css` (see "Design system"); components never hardcode a hex value. Typography is **Inter**, with Hind Siliguri loaded only for the Bengali Unicode range. Clean, minimal, mobile-first UI, rounded font. Never drop accessibility.

## Verification

```bash
npm run build                                   # MUST pass before every commit
npm run lint
node scripts/check-overflow.mjs <base-url>     # horizontal overflow at every breakpoint
ADMIN_EMAIL=… node scripts/check-overflow.mjs <base-url>   # includes the admin routes
node scripts/lighthouse.mjs <base-url> /        # mobile Lighthouse; the report lands in lighthouse/
node scripts/screenshot.mjs <base-url> <out>   # before/after screenshots
```

`check-overflow.mjs` is the fastest way to catch a layout that scrolls sideways on a phone. `lighthouse.mjs` writes `lighthouse/report.json` and `report.html`.

## Deployment

## Working rules (OpenCode)

1. Navigate with Graphify first: read `graphify-out/GRAPH_REPORT.md` and use `graphify query "<question>"` / `graphify explain "<node>"`; open only the files you need. Run `graphify update .` after big changes.
2. Write code the Ponytail way: smallest correct change, delete rather than add, prefer native/browser/Next/Supabase features and existing components over new dependencies. Mark every deliberate shortcut with a `ponytail:` comment naming its upgrade path (this project's marker word is `ponytail:`, not `shortcut:`). Never skip security, input validation, data-loss handling, or accessibility.
3. DCP (`.opencode/dcp.jsonc`) prunes stale context; don't re-read files you already read; finish one task before starting the next.
4. Keep this file updated when architecture, schema, or deployment steps change.
5. Always run `npm run build` before committing; use clear commit messages.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- The graph was built with `graphify . --code-only` (no LLM key). Graphify's generated V1 plugin was ported to the OpenCode 2 API in `.opencode/plugins/graphify.js`; do not replace it with the V1 file.
