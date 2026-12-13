
import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "freeprolab",
    compatibilityDate: "2026-12-13",
    workersDev: false,
    previewUrls: false,
    env: {
      DB: bindings.d1({
        name: "freeprolab-db",
        id: "a2810842-92df-4380-9e77-8abb174e5c1f",
      }),
    },
  },
});
