import { defineConfig, globalIgnores } from "eslint/config";
import next from "@next/eslint-plugin-next";
import typescript from "typescript-eslint";

export default defineConfig([
  ...typescript.configs.recommended,
  next.configs["core-web-vitals"],
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "playwright-report/**", "test-results/**", "coverage/**"]),
]);
