// Cloudflare (OpenNext). Strane koje su gotove u vreme builda služe se iz statičkih fajlova;
// sve ostalo (igra, rang lista, nalog) se računa pri svakom zahtevu, pa nam R2 keš ne treba.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
