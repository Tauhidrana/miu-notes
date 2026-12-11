/**
 * Removes leftover probe / test notes from the database and reports what is
 * left. Run after diagnostics so the production database only holds real
 * content.
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

const adminHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function rest(path, options = {}) {
  const response = await fetch(`${url}/rest/v1/${path}`, options);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

// Anything whose title looks like a diagnostic artefact.
const probePattern = /CacheProbe|Lifecycle Test|Probe ?\d*|probe/i;

const { body: notes } = await rest(
  "notes?select=id,title,file_path,is_published",
  { headers: adminHeaders },
);

const probes = (notes ?? []).filter((note) => probePattern.test(note.title));

if (probes.length === 0) {
  console.log("No probe notes found.");
} else {
  for (const note of probes) {
    console.log(`deleting note "${note.title}" (${note.id})`);
    if (note.file_path && note.file_path !== "pending") {
      await fetch(`${url}/storage/v1/object/notes/${note.file_path}`, {
        method: "DELETE",
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
    }
    await rest(`notes?id=eq.${note.id}`, { method: "DELETE", headers: adminHeaders });
  }
  console.log(`Deleted ${probes.length} probe note(s).`);
}

const { body: remaining } = await rest(
  "notes?select=id,title,is_published",
  { headers: adminHeaders },
);
console.log(`\nRemaining notes: ${remaining?.length ?? 0}`);
for (const note of remaining ?? []) {
  console.log(` - ${note.title} (published=${note.is_published})`);
}
