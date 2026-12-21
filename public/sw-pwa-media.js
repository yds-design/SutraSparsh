/* SutraSparsh Offline Audio, Range-Request (206 Partial Content) & SW Lifecycle Handler
 * Imported by Workbox Service Worker alongside /sw-notifications.js.
 */

const SUTRASPARSH_AUDIO_CACHE_PREFIX = "sutrasparsh-audio-v";
const SUTRASPARSH_AUDIO_CACHE = "sutrasparsh-audio-v1";
const SUTRASPARSH_RUNTIME_AUDIO_CACHE = "sanskrit-audio-cache";
const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg)(\?.*)?$/i;

/**
 * Respond to an HTTP Range request (e.g. `bytes=0-1023`) from a cached Response.
 * Critical for iOS Safari & mobile WebKit offline audio scrubbing (`206 Partial Content`).
 */
async function buildRangeResponse(cachedResponse, rangeHeader) {
  const fullBuffer = await cachedResponse.arrayBuffer();
  const totalSize = fullBuffer.byteLength;
  const contentType =
    cachedResponse.headers.get("Content-Type") || "audio/mpeg";

  const match = /bytes=(\d*)-(\d*)/i.exec(rangeHeader || "");
  if (!match) {
    return new Response(fullBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(totalSize),
        "Accept-Ranges": "bytes",
      },
    });
  }

  let start = match[1] ? Number.parseInt(match[1], 10) : 0;
  let end = match[2] ? Number.parseInt(match[2], 10) : totalSize - 1;

  if (Number.isNaN(start) && !Number.isNaN(end)) {
    start = Math.max(0, totalSize - end);
    end = totalSize - 1;
  } else if (Number.isNaN(start)) {
    start = 0;
  }
  if (Number.isNaN(end) || end >= totalSize) {
    end = totalSize - 1;
  }

  if (start >= totalSize || start < 0 || start > end) {
    return new Response(null, {
      status: 416,
      statusText: "Range Not Satisfiable",
      headers: {
        "Content-Range": `bytes */${totalSize}`,
        "Accept-Ranges": "bytes",
      },
    });
  }

  const sliced = fullBuffer.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": contentType,
      "Content-Range": `bytes ${start}-${end}/${totalSize}`,
      "Content-Length": String(sliced.byteLength),
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-transform",
    },
  });
}

async function matchCachedAudio(request) {
  const userBucket = await caches.open(SUTRASPARSH_AUDIO_CACHE);
  let hit = await userBucket.match(request, { ignoreSearch: false });
  if (hit) return hit;

  hit = await userBucket.match(request.url, { ignoreSearch: true });
  if (hit) return hit;

  const runtimeBucket = await caches.open(SUTRASPARSH_RUNTIME_AUDIO_CACHE);
  hit = await runtimeBucket.match(request, { ignoreSearch: false });
  if (hit) return hit;

  return runtimeBucket.match(request.url, { ignoreSearch: true });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Only intercept audio assets (.mp3, .m4a, .wav, .ogg) for Range-safe Cache-First playback
  if (!AUDIO_EXT_RE.test(url.pathname)) return;

  const rangeHeader = request.headers.get("Range");

  event.respondWith(
    (async () => {
      try {
        const cached = await matchCachedAudio(request);
        if (cached) {
          if (rangeHeader) {
            return await buildRangeResponse(cached, rangeHeader);
          }
          return cached;
        }
      } catch {
        // Proceed to network
      }

      try {
        // When online and not cached, fetch cleanly (clone full 200 responses into runtime cache)
        const networkResponse = await fetch(request);
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          !rangeHeader
        ) {
          const runtimeBucket = await caches.open(
            SUTRASPARSH_RUNTIME_AUDIO_CACHE
          );
          runtimeBucket.put(request, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch {
        return new Response("Offline audio track is not yet downloaded.", {
          status: 503,
          statusText: "Service Unavailable",
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })()
  );
});

// Clean up superseded versioned audio/app cache buckets while preserving current user downloads
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith(SUTRASPARSH_AUDIO_CACHE_PREFIX) &&
                key !== SUTRASPARSH_AUDIO_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .catch(() => {})
  );
});

// Handle explicit SKIP_WAITING update trigger from useSWUpdate hook
self.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (msg.type === "CLEAR_AUDIO_PACK") {
    event.waitUntil(
      caches
        .delete(SUTRASPARSH_AUDIO_CACHE)
        .then(() => {
          if (event.source && "postMessage" in event.source) {
            event.source.postMessage({ type: "AUDIO_PACK_CLEARED" });
          }
        })
        .catch(() => {})
    );
  }
});
