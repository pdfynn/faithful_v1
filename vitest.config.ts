import { defineConfig } from "vitest/config";
import path from "node:path";

// Server actions run in a plain Node context (no DOM), so we skip jsdom
// here -- keep it in mind if you later add tests for React components.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
  },
});
