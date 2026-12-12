# Graph Report - miu-notes  (2026-12-12)

## Corpus Check
- 117 files · ~73,089 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 664 nodes · 1299 edges · 54 communities (33 shown, 12 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ede68136`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createClientServer
- edit-note-form.tsx
- MIU Notes — agent guide
- constants.ts
- dependencies
- devDependencies
- compilerOptions
- (public)/notes/[id]/page.tsx
- data.ts
- (protected)/layout.tsx
- global-search.tsx
- cn
- MIU Notes
- test-note-flow.mjs
- test-upload-lifecycle.mjs
- generate-brand-icons.mjs
- test-session.mjs
- 20260101000000_init_schema.sql
- 20260101000200_rpc_functions.sql
- test-typed-subject.mjs
- check-tamper.mjs
- 20260101000100_enable_rls.sql
- create-admin.mjs
- screenshot.mjs
- smoke-test.mjs
- test-note-lifecycle.mjs
- plugins
- check-admin-rls.mjs
- check-overflow.mjs
- cleanup-probe-data.mjs
- vercel-env.mjs
- verify-routes.mjs
- sw.js
- vercel.json
- configure-supabase-auth.mjs
- publish-sample-note.mjs
- public.subject_counts_by_department
- public.promote_admin_if_allowlisted
- eslint.config.mjs
- next.config.ts
- lighthouse.mjs
- public.departments
- public.notes
- public.subjects
- public.subjects

## God Nodes (most connected - your core abstractions)
1. `cn()` - 50 edges
2. `createClientServer()` - 41 edges
3. `formatCount()` - 23 edges
4. `compilerOptions` - 16 edges
5. `formatBytes()` - 15 edges
6. `createTestSession()` - 14 edges
7. `requireAdmin()` - 14 edges
8. `toErrorResult()` - 14 edges
9. `GlobalSearch()` - 14 edges
10. `Button()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `signIn()` --calls--> `createTestSession()`  [EXTRACTED]
  scripts/screenshot.mjs → scripts/lib/test-session.mjs
- `AdminLayout()` --calls--> `isAdmin`  [EXTRACTED]
  src/app/admin/(protected)/layout.tsx → src/lib/auth.ts
- `saveMetadata()` --calls--> `updateNote()`  [EXTRACTED]
  src/components/admin/edit-note-form.tsx → src/app/admin/actions.ts
- `togglePublish()` --calls--> `setNotePublished()`  [EXTRACTED]
  src/components/admin/edit-note-form.tsx → src/app/admin/actions.ts
- `togglePublished()` --calls--> `setNotePublished()`  [EXTRACTED]
  src/components/admin/notes-table.tsx → src/app/admin/actions.ts

## Import Cycles
- None detected.

## Communities (54 total, 12 thin omitted)

### Community 0 - "createClientServer"
Cohesion: 0.08
Nodes (51): AdminAuthError, createDepartment(), createNote(), createSubject(), deleteDepartment(), deleteNote(), deleteSubject(), DepartmentInput (+43 more)

### Community 1 - "edit-note-form.tsx"
Cohesion: 0.11
Nodes (30): AddNoteForm(), acceptFile(), runUpload(), submit(), SubjectSuggestion, EditNoteForm(), saveMetadata(), togglePublish() (+22 more)

### Community 2 - "MIU Notes — agent guide"
Cohesion: 0.17
Nodes (11): Brand rules, Deployment, Folder structure, graphify, MIU Notes — agent guide, Next.js upgrade reminders, Run / build, Summary (+3 more)

### Community 3 - "constants.ts"
Cohesion: 0.08
Nodes (21): metadata, metadata, GET(), MobileTabBar(), RecoveryRedirect(), SiteFooter(), Logo(), LogoDark() (+13 more)

### Community 4 - "dependencies"
Cohesion: 0.06
Nodes (31): class-variance-authority, clsx, lucide-react, next, dependencies, class-variance-authority, clsx, lucide-react (+23 more)

### Community 5 - "devDependencies"
Cohesion: 0.09
Nodes (23): eslint, eslint-config-next, lighthouse, devDependencies, eslint, eslint-config-next, lighthouse, playwright (+15 more)

### Community 6 - "compilerOptions"
Cohesion: 0.07
Nodes (28): dom, dom.iterable, esnext, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+20 more)

### Community 7 - "(public)/notes/[id]/page.tsx"
Cohesion: 0.09
Nodes (34): EditNotePage(), instant, metadata, PageProps, AdminDashboardPage(), DashboardStats, instant, metadata (+26 more)

### Community 8 - "data.ts"
Cohesion: 0.07
Nodes (50): AdminNewNotePage(), instant, metadata, AdminNotesPage(), instant, metadata, PageProps, DepartmentsPage() (+42 more)

### Community 9 - "(protected)/layout.tsx"
Cohesion: 0.07
Nodes (25): AdminLayout(), metadata, metadata, viewport, instant, metadata, AdminNav(), AdminNavRail() (+17 more)

### Community 10 - "global-search.tsx"
Cohesion: 0.20
Nodes (8): EMPTY_RECENT, GlobalSearch(), notifyRecentChanged(), readRecentSearches(), recentListeners, SearchResult, useRecentSearches(), writeRecentSearches()

### Community 11 - "cn"
Cohesion: 0.11
Nodes (29): DepartmentPage(), instant, PageProps, BLANK, DepartmentRow, Filters, PdfViewer(), NAV (+21 more)

### Community 12 - "MIU Notes"
Cohesion: 0.09
Nodes (21): 1. Install dependencies, 2. Configure the environment, 3. Apply the database migrations, 4. Create the first admin, 5. Run the development server, Adding notes, Branding, Features (+13 more)

### Community 13 - "test-note-flow.mjs"
Cohesion: 0.13
Nodes (11): callAction(), cleanupNotes, cleanupObjects, cleanupSubjects, discoverActionId(), env, findActionIds(), loadActionIds() (+3 more)

### Community 14 - "test-upload-lifecycle.mjs"
Cohesion: 0.13
Nodes (8): actionBody, cleanupPaths, created, env, largeBody, mediumBody, noteRow, smallBody

### Community 15 - "generate-brand-icons.mjs"
Cohesion: 0.15
Nodes (9): brand, full, ink, logoHeight, mark, markDark, outputs, root (+1 more)

### Community 16 - "test-session.mjs"
Cohesion: 0.21
Nodes (10): authCookieName(), createDisposableUser(), createTestSession(), deleteUserById(), encodeSessionCookie(), env, readLocalEnv(), signIn() (+2 more)

### Community 17 - "20260101000000_init_schema.sql"
Cohesion: 0.26
Nodes (10): public.set_updated_at, public.departments, public.notes, public.profiles, public.subjects, auth.users, trg_departments_updated_at, trg_notes_updated_at (+2 more)

### Community 20 - "20260101000200_rpc_functions.sql"
Cohesion: 0.33
Nodes (6): public.admin_dashboard_stats(), public.department_note_counts(), public.search_notes(), public.departments, public.notes, public.subjects

### Community 21 - "test-typed-subject.mjs"
Cohesion: 0.28
Nodes (7): check(), [email, password], env, main(), publicClient, purgeProbes(), service

### Community 23 - "check-tamper.mjs"
Cohesion: 0.33
Nodes (6): adminHeaders, adminJwtHeaders, anonHeaders, env, rest(), snapshot()

### Community 24 - "20260101000100_enable_rls.sql"
Cohesion: 0.33
Nodes (4): public.handle_new_user, public.profiles, on_auth_user_created, public.is_admin()

### Community 25 - "create-admin.mjs"
Cohesion: 0.33
Nodes (5): adminHeaders, [email, password], env, existing, profile

### Community 26 - "screenshot.mjs"
Cohesion: 0.33
Nodes (5): ADMIN_ROUTES, outDir, PUBLIC_ROUTES, signIn(), WIDTHS

### Community 27 - "smoke-test.mjs"
Cohesion: 0.33
Nodes (3): adminHeaders, anonHeaders, env

### Community 28 - "test-note-lifecycle.mjs"
Cohesion: 0.33
Nodes (3): adminHeaders, anonHeaders, env

### Community 29 - "plugins"
Cohesion: 0.40
Nodes (4): plugins, $schema, @dietrichgebert/ponytail, @tarquinen/opencode-dcp@latest

### Community 30 - "check-admin-rls.mjs"
Cohesion: 0.40
Nodes (3): adminJwtHeaders, env, serviceHeaders

### Community 31 - "check-overflow.mjs"
Cohesion: 0.40
Nodes (3): ADMIN_ROUTES, ROUTES, WIDTHS

### Community 32 - "cleanup-probe-data.mjs"
Cohesion: 0.40
Nodes (3): adminHeaders, env, probes

### Community 33 - "vercel-env.mjs"
Cohesion: 0.40
Nodes (4): auth, env, targets, variables

### Community 36 - "vercel.json"
Cohesion: 0.50
Nodes (3): sin1, regions, $schema

### Community 37 - "configure-supabase-auth.mjs"
Cohesion: 0.50
Nodes (3): redirectList, redirectUrls, token

## Knowledge Gaps
- **226 isolated node(s):** `eslintConfig`, `nextConfig`, `$schema`, `@dietrichgebert/ponytail`, `@tarquinen/opencode-dcp@latest` (+221 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 308 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `createClientServer`, `edit-note-form.tsx`, `constants.ts`, `(public)/notes/[id]/page.tsx`, `data.ts`, `(protected)/layout.tsx`, `global-search.tsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Why does `createClientServer()` connect `createClientServer` to `data.ts`, `constants.ts`, `(public)/notes/[id]/page.tsx`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Why does `formatCount()` connect `data.ts` to `constants.ts`, `global-search.tsx`, `cn`, `(public)/notes/[id]/page.tsx`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `$schema` to the rest of the system?**
  _226 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createClientServer` be split into smaller, more focused modules?**
  _Cohesion score 0.08090957165520889 - nodes in this community are weakly interconnected._
- **Should `edit-note-form.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10741971207087486 - nodes in this community are weakly interconnected._
- **Should `constants.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08253968253968254 - nodes in this community are weakly interconnected._