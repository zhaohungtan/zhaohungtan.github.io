import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://zhaohungtan.github.io",
  output: "static",
  build: { format: "file" },
  vite: { worker: { format: "es" } },
});
