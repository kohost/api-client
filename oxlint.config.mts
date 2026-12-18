import { defineConfig } from "oxlint";
import { recommended } from "../../oxlint.base.mts";

export default defineConfig({
  extends: [recommended],
  ignorePatterns: ["dist", ".generated"],
  rules: { "no-var": "error" },
  overrides: [
    { files: ["**/*.ts"], rules: { "typescript/no-explicit-any": "off" } },
  ],
});
