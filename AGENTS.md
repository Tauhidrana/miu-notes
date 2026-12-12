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
src/components/          UI + admin forms (add/edit note, subject/department managers, PDF viewer, search, counters)
src/lib/                 auth, constants, data access, upload, storage URLs, types, utils
src/lib/supabase/        server (cookies), public (cookie-free), browser clients
src/proxy.ts             Next.js 16 proxy: session refresh, /admin gate, request-time 404 for missing notes
supabase/migrations/     Schema, RLS, RPCs, seeds
scripts/                 Admin setup + verification suites (service-role scripts, never commit keys)
public/logo.png          Brand logo — use as is, never redraw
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

## Deployment

Push to `main` on GitHub (`Tauhidrana/miu-notes`) → Vercel auto-deploys. `vercel.json` pins functions to `sin1` next to Supabase. Redeploy manually with `vercel --prod`. Real keys live only in Vercel project env / local `.env.local`; `.env*` is git-ignored except `.env.example`. Never print, write, commit, or log secrets.

## Brand rules

Colors: black `#111111` (text), royal blue `#1F5EFF` (accent), `#1747CC` (hover), white, light gray `#F5F7FA` (surfaces), `#E5E7EB` (borders). Typography Poppins. Logo is `public/logo.png` — use verbatim, never redraw. Clean, minimal, mobile-first UI, rounded font. Never drop accessibility.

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
