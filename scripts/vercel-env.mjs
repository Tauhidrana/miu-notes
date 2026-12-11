/**
 * Adds the Supabase environment variables to a Vercel project for the
 * environments the CLI could not set interactively (preview).
 *
 * Uses the Vercel REST API with the token from the Vercel CLI's auth file.
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const auth = JSON.parse(
  readFileSync(
    `${homedir()}/Library/Application Support/com.vercel.cli/auth.json`,
    "utf8",
  ),
);

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const TEAM_ID = "team_96bsrWTGullDgtpnsMxX10Cw";
const PROJECT_ID = "prj_XBNwrmNacEKILQlKEB01s2ierL5F";

const variables = [
  { key: "NEXT_PUBLIC_SUPABASE_URL", value: env.NEXT_PUBLIC_SUPABASE_URL },
  { key: "NEXT_PUBLIC_SUPABASE_ANON_KEY", value: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
];

const targets = process.argv.slice(2);
if (targets.length === 0) targets.push("preview");

for (const target of targets) {
  for (const variable of variables) {
    const response = await fetch(
      `https://api.vercel.com/v10/projects/${PROJECT_ID}/env`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          key: variable.key,
          value: variable.value,
          type: "encrypted",
          target: [target],
          teamId: TEAM_ID,
        }),
      },
    );
    const body = await response.json();
    console.log(
      `${variable.key} -> ${target}: ${response.status} ${
        body?.error?.message ?? "created"
      }`,
    );
  }
}
