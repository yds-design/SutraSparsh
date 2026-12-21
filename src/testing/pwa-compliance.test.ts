/**
 * SutraSparsh PWA Master Spec Compliance & Verification Suite
 * Audits manifest, icon matrix, HTML meta tags, Workbox config, Range 206 handler,
 * IndexedDB persistence & offline sync queue, Media Session API, safe-area insets,
 * hosting headers, and Paper-Cut PWA UI components.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

import {
  PWA_STORES,
  idbClear,
  idbDelete,
  idbGet,
  idbGetAll,
  idbPut,
} from "../services/pwa-idb.service.js";
import {
  OFFLINE_AUDIO_CACHE_NAME,
  OFFLINE_AUDIO_PACKS,
  enqueueOfflineMutation,
  flushOfflineQueue,
  formatBytes,
  getPendingQueueCount,
} from "../services/pwa-offline.service.js";

function readPngDimensions(filePath: string): { width: number; height: number } | null {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

async function runPwaComplianceSuite() {
  console.log("=== SutraSparsh PWA Master Spec Compliance Suite ===\n");
  let passed = 0;
  let total = 0;

  function assert(desc: string, ok: boolean) {
    total++;
    if (ok) {
      console.log(`  ✓ [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  ✗ [FAIL] ${desc}`);
    }
  }

  // 1. Manifest files aligned & FR-1 compliant
  const manifestPaths = [
    "public/manifest.json",
    "public/manifest.webmanifest",
    "public/site.webmanifest",
  ];
  const manifests = manifestPaths.map((p) => {
    const abs = path.resolve(p);
    assert(`${p} exists`, fs.existsSync(abs));
    return JSON.parse(fs.readFileSync(abs, "utf-8"));
  });

  for (let i = 0; i < manifests.length; i++) {
    const m = manifests[i];
    const name = manifestPaths[i];
    assert(
      `${name} has id, standalone, start_url=/?source=pwa, theme/background colors, orientation, shortcuts`,
      m.id === "/" &&
        m.short_name === "SutraSparsh" &&
        m.short_name.length <= 12 &&
        m.display === "standalone" &&
        m.scope === "/" &&
        m.start_url === "/?source=pwa" &&
        m.orientation === "portrait-primary" &&
        m.theme_color === "#ead9b8" &&
        m.background_color === "#fff8ea" &&
        Array.isArray(m.categories) &&
        m.categories.length >= 2 &&
        Array.isArray(m.shortcuts) &&
        m.shortcuts.length >= 3
    );
    const has192 = m.icons?.some((ic: any) => ic.src === "/icon-192.png" && ic.sizes === "192x192" && ic.purpose === "any");
    const has512 = m.icons?.some((ic: any) => ic.src === "/icon-512.png" && ic.sizes === "512x512" && ic.purpose === "any");
    const hasMaskable = m.icons?.some((ic: any) => ic.src === "/icon-512-maskable.png" && ic.sizes === "512x512" && ic.purpose === "maskable");
    assert(`${name} declares separate 192 any, 512 any, and 512 maskable icons`, Boolean(has192 && has512 && hasMaskable));
  }

  // 2. Physical PNG dimensions check
  const d192 = readPngDimensions(path.resolve("public/icon-192.png"));
  const d512 = readPngDimensions(path.resolve("public/icon-512.png"));
  const dMask = readPngDimensions(path.resolve("public/icon-512-maskable.png"));
  const dApple = readPngDimensions(path.resolve("public/apple-touch-icon.png"));
  assert(`public/icon-192.png is 192x192 (${d192?.width}x${d192?.height})`, d192?.width === 192 && d192?.height === 192);
  assert(`public/icon-512.png is 512x512 (${d512?.width}x${d512?.height})`, d512?.width === 512 && d512?.height === 512);
  assert(`public/icon-512-maskable.png is 512x512 (${dMask?.width}x${dMask?.height})`, dMask?.width === 512 && dMask?.height === 512);
  assert(`public/apple-touch-icon.png is 180x180 (${dApple?.width}x${dApple?.height})`, dApple?.width === 180 && dApple?.height === 180);

  // 3. index.html meta tags
  const indexHtml = fs.readFileSync(path.resolve("index.html"), "utf-8");
  assert(
    "index.html includes viewport-fit=cover without disabling pinch-to-zoom",
    indexHtml.includes("viewport-fit=cover") &&
      !indexHtml.includes("user-scalable=no") &&
      !indexHtml.includes("maximum-scale=1.0")
  );
  assert(
    "index.html includes mobile-web-app-capable, apple-mobile-web-app-*, theme-color, manifest, and apple-touch-icon",
    indexHtml.includes('name="mobile-web-app-capable" content="yes"') &&
      indexHtml.includes('name="apple-mobile-web-app-capable" content="yes"') &&
      indexHtml.includes('name="apple-mobile-web-app-status-bar-style"') &&
      indexHtml.includes('name="apple-mobile-web-app-title" content="SutraSparsh"') &&
      indexHtml.includes('name="theme-color" content="#ead9b8"') &&
      indexHtml.includes('href="/site.webmanifest"') &&
      indexHtml.includes('href="/apple-touch-icon.png"')
  );

  // 4. vite.config.ts Workbox strategy & prompt lifecycle
  const viteConfig = fs.readFileSync(path.resolve("vite.config.ts"), "utf-8");
  const useSwUpdateSrc = fs.readFileSync(path.resolve("src/hooks/useSWUpdate.ts"), "utf-8");
  assert(
    "vite.config.ts uses registerType: 'prompt', includeManifestIcons: false, and safe devOptions: false for HMR-less preview",
    viteConfig.includes("registerType: 'prompt'") &&
      viteConfig.includes("includeManifestIcons: false") &&
      viteConfig.includes("enabled: false") &&
      useSwUpdateSrc.includes("import.meta.env.PROD") &&
      useSwUpdateSrc.includes("userRequestedUpdateRef")
  );
  assert(
    "vite.config.ts imports sw-notifications.js and sw-pwa-media.js and keeps globIgnores",
    viteConfig.includes("/sw-notifications.js") &&
      viteConfig.includes("/sw-pwa-media.js") &&
      viteConfig.includes("**/assets/aistudio/**")
  );
  assert(
    "vite.config.ts configures NetworkFirst navigation, SWR API/images, and CacheFirst fonts/assets",
    viteConfig.includes("handler: 'NetworkFirst'") &&
      viteConfig.includes("handler: 'StaleWhileRevalidate'") &&
      viteConfig.includes("handler: 'CacheFirst'") &&
      viteConfig.includes("cleanupOutdatedCaches: true") &&
      viteConfig.includes("skipWaiting: false")
  );

  // 5. Execute buildRangeResponse inside public/sw-pwa-media.js directly in a sandbox VM
  const swMediaSrc = fs.readFileSync(path.resolve("public/sw-pwa-media.js"), "utf-8");
  assert(
    "public/sw-pwa-media.js handles SKIP_WAITING and preserves sutrasparsh-audio-v1",
    swMediaSrc.includes('msg.type === "SKIP_WAITING"') &&
      swMediaSrc.includes("self.skipWaiting()") &&
      swMediaSrc.includes("sutrasparsh-audio-v1") &&
      swMediaSrc.includes("206")
  );

  const vmContext: Record<string, any> = {
    self: {
      addEventListener: () => {},
      skipWaiting: () => {},
    },
    caches: {
      open: async () => ({}),
      keys: async () => [],
      delete: async () => true,
    },
    Response,
    URL,
  };
  vm.createContext(vmContext);
  vm.runInContext(swMediaSrc, vmContext);

  const fakeAudioBytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const cachedResp = new Response(fakeAudioBytes, {
    status: 200,
    headers: { "Content-Type": "audio/mpeg" },
  });
  const partialResp: Response = await vmContext.buildRangeResponse(cachedResp, "bytes=2-5");
  const partialData = new Uint8Array(await partialResp.arrayBuffer());
  assert(
    "sw-pwa-media.js returns HTTP 206 Partial Content with exact sliced bytes & Content-Range",
    partialResp.status === 206 &&
      partialResp.headers.get("Content-Range") === "bytes 2-5/10" &&
      partialResp.headers.get("Content-Length") === "4" &&
      partialResp.headers.get("Accept-Ranges") === "bytes" &&
      partialData.length === 4 &&
      partialData[0] === 2 &&
      partialData[3] === 5
  );

  // 6. IndexedDB wrapper fallback CRUD & offline mutation sync queue
  await idbClear(PWA_STORES.BOOKMARKS);
  await idbClear(PWA_STORES.SYNC_QUEUE);
  await idbPut(PWA_STORES.BOOKMARKS, "k1", ["bg_2_47", "ys_1_2"]);
  const got = await idbGet<string[]>(PWA_STORES.BOOKMARKS, "k1");
  assert("IndexedDB wrapper stores & retrieves structured records", Array.isArray(got) && got.length === 2);
  await idbDelete(PWA_STORES.BOOKMARKS, "k1");
  const allAfterDel = await idbGetAll(PWA_STORES.BOOKMARKS);
  assert("IndexedDB wrapper deletes records cleanly", allAfterDel.length === 0);

  await enqueueOfflineMutation("bookmark_toggle", { verseId: "bg_2_47", bookmarked: true });
  await enqueueOfflineMutation("reading_complete", { verseId: "ys_1_2" });
  const queuedBefore = await getPendingQueueCount();
  assert("Offline sync queue records pending mutations", queuedBefore === 2);
  const flushedRes = await flushOfflineQueue(async () => true);
  assert("Offline sync queue flushes cleanly when online", flushedRes.flushed === 2 && flushedRes.remaining === 0);
  assert("OFFLINE_AUDIO_PACKS defined with bucket sutrasparsh-audio-v1", OFFLINE_AUDIO_PACKS.length >= 3 && OFFLINE_AUDIO_CACHE_NAME === "sutrasparsh-audio-v1");
  assert("formatBytes formats KB/MB cleanly", formatBytes(2048) === "2.0 KB");

  // 7. Hosting headers (server.ts, firebase.json, vercel.json, public/_headers)
  const serverTs = fs.readFileSync(path.resolve("server.ts"), "utf-8");
  const firebaseJson = fs.readFileSync(path.resolve("firebase.json"), "utf-8");
  const vercelJson = fs.readFileSync(path.resolve("vercel.json"), "utf-8");
  const netlifyHeaders = fs.readFileSync(path.resolve("public/_headers"), "utf-8");
  assert(
    "server.ts sets no-cache, Service-Worker-Allowed, and application/manifest+json headers",
    serverTs.includes("no-cache, no-store, must-revalidate") &&
      serverTs.includes("Service-Worker-Allowed") &&
      serverTs.includes("application/manifest+json")
  );
  assert(
    "firebase.json sets no-cache for sw*.js and manifest files",
    firebaseJson.includes("sw-pwa-media") &&
      firebaseJson.includes("application/manifest+json") &&
      firebaseJson.includes("no-cache, no-store, must-revalidate")
  );
  assert(
    "vercel.json and public/_headers configure SW and manifest headers",
    vercelJson.includes("/sw.js") &&
      vercelJson.includes("/manifest.json") &&
      vercelJson.includes("Service-Worker-Allowed") &&
      netlifyHeaders.includes("/sw.js") &&
      netlifyHeaders.includes("/sw-pwa-media.js") &&
      netlifyHeaders.includes("/manifest.json")
  );

  // 8. Media Session API, Safe-Area Insets & Paper-Cut PWA Components
  const recEngine = fs.readFileSync(path.resolve("src/utils/recitationEngine.ts"), "utf-8");
  assert(
    "recitationEngine.ts wires navigator.mediaSession metadata and play/pause/stop/seekto handlers",
    recEngine.includes("navigator.mediaSession") &&
      recEngine.includes("MediaMetadata") &&
      recEngine.includes('setActionHandler("play"') &&
      recEngine.includes('setActionHandler("pause"') &&
      recEngine.includes('setActionHandler("seekto"')
  );

  const paperCutCss = fs.readFileSync(path.resolve("src/styles/paper-cut.css"), "utf-8");
  assert(
    "paper-cut.css includes safe-area-inset rules for header, bottom nav, and PWA overlays",
    paperCutCss.includes("env(safe-area-inset-top") &&
      paperCutCss.includes("env(safe-area-inset-bottom") &&
      paperCutCss.includes("env(safe-area-inset-left") &&
      paperCutCss.includes("env(safe-area-inset-right")
  );

  const requiredComponents = [
    "src/hooks/useOnlineStatus.ts",
    "src/hooks/usePWAInstall.ts",
    "src/hooks/useSWUpdate.ts",
    "src/components/pwa/PWAInstallButton.tsx",
    "src/components/pwa/SWUpdateToast.tsx",
    "src/components/pwa/OfflineIndicator.tsx",
    "src/components/pwa/OfflineFallbackView.tsx",
    "src/components/pwa/OfflineStoragePanel.tsx",
  ];
  assert(
    "All PWA hooks & Paper-Cut UI components exist",
    requiredComponents.every((rel) => fs.existsSync(path.resolve(rel)))
  );

  const appTsx = fs.readFileSync(path.resolve("src/App.tsx"), "utf-8");
  const moreView = fs.readFileSync(path.resolve("src/components/MoreView.tsx"), "utf-8");
  assert(
    "App.tsx mounts useSWUpdate, OfflineIndicator, PWAInstallButton, SWUpdateToast, and OfflineFallbackView",
    appTsx.includes("useSWUpdate()") &&
      appTsx.includes("<OfflineIndicator") &&
      appTsx.includes("<PWAInstallButton") &&
      appTsx.includes("<SWUpdateToast") &&
      appTsx.includes("<OfflineFallbackView")
  );
  assert(
    "MoreView.tsx mounts Paper-Cut OfflineStoragePanel",
    moreView.includes("<OfflineStoragePanel")
  );

  console.log(`\n=== PWA Compliance Suite Complete: ${passed}/${total} assertions passed ===\n`);
  if (passed !== total) {
    process.exit(1);
  }
}

runPwaComplianceSuite().catch((err) => {
  console.error("Fatal PWA compliance error:", err);
  process.exit(1);
});
