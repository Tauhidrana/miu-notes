import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The self-hosted PDF.js worker is vendored from Mozilla and is
    // minified. Linting it reports thousands of false positives in code
    // that must not be edited.
    "public/pdfjs/**",
    // The screenshots are build artefacts, not source.
    "docs/screenshots/**",
    "lighthouse/**",
  ]),
]);

export default eslintConfig;
