import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "gasoliknow",
    compatibilityDate: "2026-12-01",
    entrypoint: "worker/index.js",
    observability: { enabled: true },
    // Served only from the custom domain (gas.bysnstudio.com and ev.bysnstudio.com), set in the Cloudflare dashboard.
    workersDev: false,
    previewUrls: false,
    env: {
      // Static files, used by worker/index.js as env.ASSETS.
      ASSETS: bindings.assets(),
      // Last good scraped fuel prices. Without a namespace id, `cf deploy` provisions one.
      PRICES: bindings.kv({ id: "b690e9372a724c398bced49888259f4c" }),
      // Live traffic for "Find distance". The value is a secret set in the Cloudflare dashboard (see README).
      TOMTOM_KEY: bindings.secret(),
    },
    assets: {
      notFoundHandling: "single-page-application",
      // "/" and the /ev paths go through the Worker: ev.bysnstudio.com serves the electric page at "/", and /ev redirects there.
      runWorkerFirst: ["/", "/ev", "/ev/", "/ev.html", "/api/*"],
    },
    // Refresh prices every 6 hours (minute 17 to avoid the top-of-hour rush).
    triggers: [triggers.scheduled({ schedule: "17 */6 * * *" })],
  },
});
