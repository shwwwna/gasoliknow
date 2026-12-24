import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(process.env.VITEST ? [] : [cloudflare()])],
  // Two pages: gas at / and electric at /ev.
  environments: { client: { build: { rolldownOptions: { input: ["index.html", "ev.html"] } } } },
  // MapLibre starts its worker as a module.
  worker: { format: "es" },
  test: { environment: "node", include: ["test/**/*.test.js"] },
});
