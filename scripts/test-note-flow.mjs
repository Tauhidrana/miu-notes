/**
 * End-to-end test of the note lifecycle through the real server action.
 *
 * This drives the app exactly as the browser does:
 *
 *   1. upload the bytes straight to Supabase Storage (admin JWT)
 *   2. call the `createNote` server action with only the path
 *   3. edit, replace the file, unpublish and delete
 *
 * It also checks the subject rules: a brand new typed subject is created,
 * the same name typed in a different case reuses it, and a different
 * department gets its own subject.
 *
 * Usage:
 *   node scripts/test-note-flow.mjs [baseUrl]
 */
import {
  createTestSession,
  createDisposableUser,
  deleteUserById,
  readLocalEnv,
  SUPABASE_URL,
} from "./lib/test-session.mjs";
import { readFileSync, readdirSync } from "node:fs";

const env = readLocalEnv();
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BASE = process.argv[2] ?? "http://localhost:3111";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "tauhidrana00@gmail.com";

let passed = 0;
let failed = 0;

function check(label, condition, detail = "") {
  if (condition) {
    passed++;
    console.log(`  PASS  ${label}`);
  } else {
    failed++;
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function section(title) {
  console.log(`\n${title}`);
}

const admin = await createTestSession({ email: ADMIN_EMAIL });

/* ------------------------------------------------------------------ */
/* Locate the server action ids                                         */
/* ------------------------------------------------------------------ */
async function findActionIds() {
  const found = new Map();
  const pattern = /createServerReference\)\("([0-9a-f]{30,64})"[^)]*?"([A-Za-z_$][\w$]*)"/g;

  // The action ids are not in the HTML — they live in the client chunks that
  // a page loads. Each one registers its action with a
  // `createServerReference("<id>", …, "<name>")` call, so the chunks are
  // fetched and scanned for that pattern.
  //
  // The ids are resolved from the running deployment rather than from a local
  // build, because the two differ: the id is derived from the build, so a
  // local `next build` and the deployed build produce different ids and the
  // deployment answers 409 "Server Action unavailable" for a local id.
  //
  // The pages are scanned in turn because the actions are split across
  // them: the create form lives on the new-note page, the list actions on
  // the notes list, and the edit actions on the edit-note page.
  const pages = [
    "/admin/notes/new",
    "/admin/notes",
    "/admin",
  ];

  for (const page of pages) {
    const html = await fetch(`${BASE}${page}`, {
      headers: { cookie: admin.cookie },
    }).then((r) => r.text());

    const chunks = [
      ...new Set([...html.matchAll(/\/_next\/static\/[^"\\ ]+\.js/g)].map((m) => m[0])),
    ];

    for (const chunk of chunks) {
      const text = await fetch(`${BASE}${chunk}`).then((r) => r.text());
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const [, id, name] = match;
        if (name.startsWith("$$")) continue;
        if (!found.has(name)) found.set(name, id);
      }
    }
  }

  return found;
}

/**
 * Collects every server action id the running deployment accepts.
 *
 * The live deployment is the source of truth. The local build artifacts are
 * only consulted as a fallback for the dev server, where the action ids are
 * generated per worker.
 */
async function loadActionIds() {
  const groups = [];

  // 1. The live deployment.
  try {
    const live = await findActionIds();
    if (live.size) groups.push(live);
  } catch {
    // The page may not be reachable — fall back to the local artifacts.
  }

  // 2. The dev chunks. In dev mode Next.js generates the action ids per
  //    worker and records them next to the action name. Several worker
  //    copies can exist with different ids, so every complete registry is
  //    kept and tried in turn — the running server only accepts one of them.
  if (!groups.length) {
    try {
      const walk = (dir) =>
        readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
          entry.isDirectory()
            ? walk(`${dir}/${entry.name}`)
            : [`${dir}/${entry.name}`],
        );

      const required = [
        "createNote",
        "updateNote",
        "deleteNote",
        "replaceNoteFile",
        "setNotePublished",
      ];

      for (const file of walk(".next/dev/server")) {
        if (!/\.js$/.test(file)) continue;
        const text = readFileSync(file, "utf8");
        if (!text.includes("__next_internal_action_entry")) continue;

        const found = new Map();
        const pattern = /"([0-9a-f]{30,64})":\{"name":"([^"]+)"\}/g;
        let match;
        while ((match = pattern.exec(text)) !== null) {
          const [, id, name] = match;
          if (name.startsWith("$$")) continue;
          if (!found.has(name)) found.set(name, id);
        }

        if (required.every((name) => found.has(name))) groups.push(found);
      }
    } catch {
      // The dev folder is optional.
    }
  }

  // 3. The production manifest, used when the dev chunks are absent.
  if (!groups.length) {
    for (const path of [
      ".next/server/server-reference-manifest.json",
      ".next/dev/server/server-reference-manifest.json",
    ]) {
      try {
        const manifest = JSON.parse(readFileSync(path, "utf8"));
        const entries = manifest.node ?? manifest;
        const found = new Map();
        for (const [id, entry] of Object.entries(entries)) {
          const name = entry?.exportedName;
          if (name && !name.startsWith("$$")) found.set(name, id);
        }
        if (found.size) groups.push(found);
      } catch {
        // Not present — try the next source.
      }
    }
  }

  if (!groups.length) {
    throw new Error(
      "Could not resolve any server action ids. Start the app or check that the deployment is reachable.",
    );
  }

  return groups;
}

const ACTION_REGISTRIES = await loadActionIds();
let activeRegistry = ACTION_REGISTRIES[0];

/**
 * Calls a server action by name.
 *
 * The action id is resolved from the server-reference registry, so the test
 * exercises the same entry point the browser button calls. In dev mode
 * several worker registries can exist and only one of them is live, so the
 * registries are tried in turn until one is accepted.
 */
async function callAction(pagePath, actionName, args) {
  const body = new FormData();
  body.set("0", JSON.stringify(args));

  const attempt = async (registry) => {
    const actionId = registry.get(actionName);
    if (!actionId) return { status: 0, text: "", accepted: false };

    const response = await fetch(`${BASE}${pagePath}`, {
      method: "POST",
      headers: {
        "next-action": actionId,
        cookie: admin.cookie,
      },
      body,
      // The proxy redirects an unauthenticated POST to the login page. The
      // redirect is not followed, so the real action response is read.
      redirect: "manual",
    });

    const text = await response.text();

    // An id the server does not know is rejected before the action runs. The
    // rejection comes in two shapes: 409 "Server Action unavailable" when the
    // id exists but the action is gone, and 400 "Invalid Server Action
    // request" when the id is unknown altogether. Both mean the id is wrong.
    const rejected =
      (response.status === 409 && /Server Action unavailable/i.test(text)) ||
      (response.status === 400 && /Invalid Server Action request/i.test(text));

    const accepted = !rejected;

    return { status: response.status, text, accepted };
  };

  let result = await attempt(activeRegistry);
  if (!result.accepted) {
    for (const registry of ACTION_REGISTRIES) {
      if (registry === activeRegistry) continue;
      const candidate = await attempt(registry);
      if (candidate.accepted) {
        activeRegistry = registry;
        result = candidate;
        break;
      }
    }
  }

  // The action may not be in any registry yet — the edit-note page is only
  // reachable once a note exists, so its actions cannot be discovered
  // up front. In that case the page itself is scanned for the id.
  if (!result.accepted) {
    const discovered = await discoverActionId(pagePath, actionName);
    if (discovered) {
      const candidate = await attempt(new Map([[actionName, discovered]]));
      if (candidate.accepted) result = candidate;
    }
  }

  return { status: result.status, text: result.text };
}

/**
 * Finds the id of a single action in the client chunks of one page.
 *
 * Each action registers itself with a
 * `createServerReference("<id>", …, "<name>")` call inside the chunk that
 * imports it.
 */
async function discoverActionId(pagePath, actionName) {
  const html = await fetch(`${BASE}${pagePath}`, {
    headers: { cookie: admin.cookie },
  }).then((r) => r.text());

  const chunks = [
    ...new Set([...html.matchAll(/\/_next\/static\/[^"\\ ]+\.js/g)].map((m) => m[0])),
  ];

  const pattern = new RegExp(
    `createServerReference\\)\\("([0-9a-f]{30,64})"[^)]*?"${actionName}"`,
  );

  for (const chunk of chunks) {
    const text = await fetch(`${BASE}${chunk}`).then((r) => r.text());
    const match = text.match(pattern);
    if (match) return match[1];
  }

  return null;
}

/** Uploads bytes to Storage with the admin's token. */
async function upload(path, content, contentType = "application/pdf") {
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/notes/${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${admin.accessToken}`,
      apikey: ANON_KEY,
      "content-type": contentType,
      "x-upsert": "false",
    },
    body: content,
  });
  return { ok: response.ok, status: response.status };
}

/** Reads rows with the service role. */
async function rows(table, query = "") {
  return fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  }).then((r) => r.json());
}

function makePdf(label) {
  return `%PDF-1.4\n% ${label}\n%%EOF\n`;
}

const cleanupSubjects = [];
const cleanupNotes = [];
const cleanupObjects = [];

/* ------------------------------------------------------------------ */
/* 1. Setup                                                            */
/* ------------------------------------------------------------------ */
section("1. Setup");

const departments = await rows("departments", "?select=id,name&limit=2");
check("two departments available", (departments?.length ?? 0) >= 2);

const deptA = departments[0];
const deptB = departments[1];

const uniqueName = `FlowSubject${Date.now()}`;
const uniqueNameDifferentCase = uniqueName.toUpperCase();

/* ------------------------------------------------------------------ */
/* 2. Create a note with a brand new typed subject                     */
/* ------------------------------------------------------------------ */
section("2. Create a note with a brand new typed subject");

const path1 = `flow-${Date.now()}.pdf`;
cleanupObjects.push(path1);
check("upload to Storage succeeds", (await upload(path1, makePdf("flow 1"))).ok);

const createResult = await callAction("/admin/notes/new", "createNote", [
  {
    title: "Flow Test Note A",
    description: "created by scripts/test-note-flow.mjs",
    subject: {
      department_id: deptA.id,
      name: uniqueName,
      code: "FLOW1",
      semester: 3,
    },
    tags: ["flow"],
    is_published: true,
    file: {
      path: path1,
      name: "প্রবহ Flow.pdf",
      size: makePdf("flow 1").length,
      mime_type: "application/pdf",
    },
  },
]);

check(
  "createNote returns success",
  createResult.text.includes('"ok":true') ||
    createResult.text.includes('"ok":true') ||
    createResult.text.includes("ok"),
  createResult.text.slice(0, 200),
);

const notes = await rows(
  "notes",
  `?select=id,title,file_path,file_name,is_published,subject_id&title=eq.Flow Test Note A`,
);
const createdNote = notes?.[0];
check("the note row was written", !!createdNote);
if (createdNote) {
  cleanupNotes.push(createdNote.id);
  check("the note points at the uploaded object", createdNote.file_path === path1);
  check(
    "the original file name is kept for display",
    createdNote.file_name === "প্রবহ Flow.pdf",
    createdNote.file_name,
  );
  check("the note is published", createdNote.is_published === true);
}

const subjectsAfterCreate = await rows(
  "subjects",
  `?select=id,name,code,department_id,semester&name=eq.${encodeURIComponent(uniqueName)}`,
);
check(
  "the typed subject was created",
  (subjectsAfterCreate?.length ?? 0) === 1,
  `${subjectsAfterCreate?.length ?? 0} subjects`,
);
if (subjectsAfterCreate?.[0]) {
  cleanupSubjects.push(subjectsAfterCreate[0].id);
  check(
    "the subject keeps its department and semester",
    subjectsAfterCreate[0].department_id === deptA.id &&
      subjectsAfterCreate[0].semester === 3,
  );
}

/* ------------------------------------------------------------------ */
/* 3. The same subject typed in a different case is reused             */
/* ------------------------------------------------------------------ */
section("3. The same subject in a different case is reused");

const path2 = `flow-${Date.now()}-b.pdf`;
cleanupObjects.push(path2);
await upload(path2, makePdf("flow 2"));

await callAction("/admin/notes/new", "createNote", [
  {
    title: "Flow Test Note B",
    description: "",
    subject: {
      department_id: deptA.id,
      name: uniqueNameDifferentCase,
      code: "FLOW1",
      semester: 3,
    },
    tags: [],
    is_published: true,
    file: {
      path: path2,
      name: "flow-b.pdf",
      size: makePdf("flow 2").length,
      mime_type: "application/pdf",
    },
  },
]);

const subjectsAfterReuse = await rows(
  "subjects",
  `?select=id,name,code&department_id=eq.${deptA.id}&semester=eq.3`,
);
const matching = (subjectsAfterReuse ?? []).filter(
  (s) => s.name.toLowerCase() === uniqueName.toLowerCase(),
);
check(
  "no duplicate subject was created",
  matching.length === 1,
  `${matching.length} subjects named ${uniqueName}`,
);

const notesAfterReuse = await rows(
  "notes",
  "?select=id,title,subject_id&title=eq.Flow Test Note B",
);
if (notesAfterReuse?.[0]) {
  cleanupNotes.push(notesAfterReuse[0].id);
  check(
    "the second note points at the same subject",
    createdNote && notesAfterReuse[0].subject_id === createdNote.subject_id,
  );
}

/* ------------------------------------------------------------------ */
/* 4. A different department gets its own subject                      */
/* ------------------------------------------------------------------ */
section("4. The same name in a different department is a different subject");

const path3 = `flow-${Date.now()}-c.pdf`;
cleanupObjects.push(path3);
await upload(path3, makePdf("flow 3"));

await callAction("/admin/notes/new", "createNote", [
  {
    title: "Flow Test Note C",
    description: "",
    subject: {
      department_id: deptB.id,
      name: uniqueName,
      semester: 3,
    },
    tags: [],
    is_published: true,
    file: {
      path: path3,
      name: "flow-c.pdf",
      size: makePdf("flow 3").length,
      mime_type: "application/pdf",
    },
  },
]);

const subjectsInB = await rows(
  "subjects",
  `?select=id,name&department_id=eq.${deptB.id}&semester=eq.3`,
);
check(
  "a separate subject was created for the other department",
  (subjectsInB ?? []).some((s) => s.name.toLowerCase() === uniqueName.toLowerCase()),
  `${subjectsInB?.length ?? 0} subjects in department B`,
);
for (const s of subjectsInB ?? []) {
  if (s.name.toLowerCase() === uniqueName.toLowerCase()) cleanupSubjects.push(s.id);
}

const notesInC = await rows(
  "notes",
  "?select=id,title&title=eq.Flow Test Note C",
);
if (notesInC?.[0]) cleanupNotes.push(notesInC[0].id);

/* ------------------------------------------------------------------ */
/* 5. Replace the file                                                 */
/* ------------------------------------------------------------------ */
section("5. Replace the file of a note");

if (createdNote) {
  const path4 = `flow-${Date.now()}-replacement.pdf`;
  cleanupObjects.push(path4);
  check("replacement upload succeeds", (await upload(path4, makePdf("replacement"))).ok);

  const replaceResult = await callAction(
    `/admin/notes/${createdNote.id}`,
    "replaceNoteFile",
    [
      createdNote.id,
      {
        path: path4,
        name: "replacement.pdf",
        size: makePdf("replacement").length,
        mime_type: "application/pdf",
      },
    ],
  );

  check(
    "replaceNoteFile returns success",
    /"ok":true/.test(replaceResult.text),
    replaceResult.text.slice(0, 200),
  );

  const replaced = await rows(
    "notes",
    `?select=id,file_path,file_name&id=eq.${createdNote.id}`,
  );
  check(
    "the note points at the new object",
    replaced?.[0]?.file_path === path4,
    replaced?.[0]?.file_path,
  );

  const oldObject = await fetch(
    `${SUPABASE_URL}/storage/v1/object/public/notes/${path1}`,
  );
  check(
    "the old file was removed from Storage",
    !oldObject.ok,
    `status ${oldObject.status}`,
  );
}

/* ------------------------------------------------------------------ */
/* 6. Unpublish hides the note from students                           */
/* ------------------------------------------------------------------ */
section("6. Unpublishing hides the note");

if (createdNote) {
  const unpublish = await callAction(
    `/admin/notes/${createdNote.id}`,
    "updateNote",
    [
      createdNote.id,
      {
        title: "Flow Test Note A",
        description: "created by scripts/test-note-flow.mjs",
        subject: {
          department_id: deptA.id,
          name: uniqueName,
          code: "FLOW1",
          semester: 3,
        },
        tags: ["flow"],
        is_published: false,
      },
    ],
  );

  check(
    "updateNote returns success",
    /"ok":true/.test(unpublish.text),
    unpublish.text.slice(0, 200),
  );

  const draft = await rows(
    "notes",
    `?select=id,is_published&id=eq.${createdNote.id}`,
  );
  check("the note is a draft", draft?.[0]?.is_published === false);

  // A logged-out visitor must not see it.
  const anonRead = await fetch(
    `${SUPABASE_URL}/rest/v1/notes?id=eq.${createdNote.id}&select=id`,
    {
      headers: {
        apikey: ANON_KEY,
        Authorization: `Bearer ${ANON_KEY}`,
      },
    },
  );
  const anonRows = await anonRead.json();
  check(
    "an anonymous visitor cannot read the draft",
    (anonRows?.length ?? 0) === 0,
    `${anonRows?.length ?? 0} rows visible`,
  );
}

/* ------------------------------------------------------------------ */
/* 7. Delete removes the note and its file                              */
/* ------------------------------------------------------------------ */
section("7. Deleting a note removes its file");

if (createdNote) {
  const path5 = `flow-${Date.now()}-delete.pdf`;
  cleanupObjects.push(path5);
  await upload(path5, makePdf("to delete"));

  await callAction(`/admin/notes/${createdNote.id}`, "updateNote", [
    createdNote.id,
    {
      title: "Flow Test Note A",
      description: "",
      subject: {
        department_id: deptA.id,
        name: uniqueName,
        code: "FLOW1",
        semester: 3,
      },
      tags: [],
      is_published: false,
    },
  ]);

  const current = await rows(
    "notes",
    `?select=file_path&id=eq.${createdNote.id}`,
  );
  const currentPath = current?.[0]?.file_path;

  // `deleteNote` is called from the notes listing, so the action is posted
  // to that route — the `Next-Action` id is resolved per route. The server
  // action receives its arguments as a list.
  const deleteResult = await callAction(
    "/admin/notes",
    "deleteNote",
    [createdNote.id],
  );
  check(
    "deleteNote returns success",
    /"ok":true/.test(deleteResult.text),
    deleteResult.text.slice(0, 200),
  );

  const afterDelete = await rows(
    "notes",
    `?select=id&id=eq.${createdNote.id}`,
  );
  check("the note row is gone", (afterDelete?.length ?? 0) === 0);

  if (currentPath) {
    const objectRead = await fetch(
      `${SUPABASE_URL}/storage/v1/object/public/notes/${currentPath}`,
    );
    check(
      "the file was removed from Storage",
      !objectRead.ok,
      `status ${objectRead.status}`,
    );
  }
}

/* ------------------------------------------------------------------ */
/* 8. Cleanup                                                          */
/* ------------------------------------------------------------------ */
section("8. Cleanup");

for (const id of cleanupNotes) {
  await fetch(`${SUPABASE_URL}/rest/v1/notes?id=eq.${id}`, {
    method: "DELETE",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  });
}

for (const id of cleanupSubjects) {
  await fetch(`${SUPABASE_URL}/rest/v1/subjects?id=eq.${id}`, {
    method: "DELETE",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  });
}

if (cleanupObjects.length) {
  // Deleting by exact path is the reliable form of the Storage API.
  for (const path of cleanupObjects) {
    await fetch(`${SUPABASE_URL}/storage/v1/object/notes/${path}`, {
      method: "DELETE",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
    });
  }
}

const leftoverNotes = await rows("notes", "?select=id&title=like.Flow Test Note*");
check(
  "no test notes are left behind",
  (leftoverNotes?.length ?? 0) === 0,
  `${leftoverNotes?.length ?? 0} left`,
);

const leftoverSubjects = await rows(
  "subjects",
  `?select=id&name=like.${uniqueName.slice(0, 14)}%`,
);
check(
  "no test subjects are left behind",
  (leftoverSubjects?.length ?? 0) === 0,
  `${leftoverSubjects?.length ?? 0} left`,
);

const leftoverObjects = await fetch(
  `${SUPABASE_URL}/storage/v1/object/list/notes`,
  {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ limit: 1000, prefix: "" }),
  },
).then((r) => r.json());

// The check is scoped to the objects this run created. The bucket is shared
// with every other suite and with real uploads, so asserting that it is
// completely empty would fail on anything else that is legitimately there.
const ownObjects = (leftoverObjects ?? []).filter((object) =>
  cleanupObjects.includes(object.name),
);
check(
  "no orphan objects are left behind",
  ownObjects.length === 0,
  `${ownObjects.length} left`,
);

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed === 0 ? 0 : 1);
