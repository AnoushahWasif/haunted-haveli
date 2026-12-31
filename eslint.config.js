import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules", "pipeline", "coverage", "playwright-report", "test-results"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Commands were typed by attackers: they go into the page as text, never as HTML.
      "no-restricted-properties": [
        "error",
        { property: "innerHTML", message: "Use textContent; attacker text is untrusted." },
        { property: "outerHTML", message: "Use textContent; attacker text is untrusted." },
      ],
      "no-restricted-syntax": [
        "error",
        { selector: "CallExpression[callee.property.name='insertAdjacentHTML']", message: "No HTML strings." },
      ],
    },
  },
  {
    // Tests build malformed data on purpose, which the types would otherwise forbid, and index
    // arrays they have just built (a wrong index fails the test anyway).
    files: ["tests/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-dynamic-delete": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
);
