import { redirect } from "next/navigation";
import { NON_DEPARTMENTAL_SLUG } from "@/lib/constants";

/**
 * Shortcut route so /non-departmental resolves to the department page.
 * The Non-Departmental category is a first-class department row in the DB.
 */
export default function NonDepartmentalPage() {
  redirect(`/departments/${NON_DEPARTMENTAL_SLUG}`);
}
