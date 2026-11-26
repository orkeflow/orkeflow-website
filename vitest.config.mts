import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { writeBlogIndex } from "./scripts/blog-index.mjs";

// The blog loader imports the build-time post index; keep it current for every test run.
writeBlogIndex();

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // server-only throws outside a React Server environment; tests import server modules directly.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
