/**
 * Configures the Supabase Auth site URL and redirect URLs for the Vercel
 * deployment.
 *
 * Uses the Supabase Management API with the access token stored in the
 * macOS keychain by `supabase login`.
 */
import { execFileSync } from "node:child_process";

const PROJECT_REF = "aqacgducvsfgfrwrvtxp";
const SITE_URL = "https://miu-notes.vercel.app";

const token = execFileSync(
  "security",
  ["find-generic-password", "-s", "Supabase CLI", "-a", "supabase", "-w"],
  { encoding: "utf8" },
).trim();

const redirectUrls = [
  SITE_URL,
  `${SITE_URL}/admin`,
  `${SITE_URL}/admin/login`,
  `${SITE_URL}/**`,
  "http://localhost:3000/**",
];

// Supabase's Auth server reads `uri_allow_list` as a comma-separated list
// (GOTRUE_URI_ALLOW_LIST). The Management API rejects an array here and
// strips newlines, so the list is sent comma-separated.
const redirectList = redirectUrls.join(",");

const response = await fetch(
  `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`,
  {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      site_url: SITE_URL,
      // The Management API expects a newline-separated string, not an array.
      uri_allow_list: redirectList,
    }),
  },
);

const body = await response.json();
console.log("status:", response.status);
if (response.ok) {
  console.log("site_url:", body.site_url);
  console.log("uri_allow_list:", JSON.stringify(body.uri_allow_list, null, 2));
} else {
  console.log(JSON.stringify(body, null, 2));
  process.exit(1);
}
