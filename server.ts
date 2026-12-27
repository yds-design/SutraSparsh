import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { createApiApp } from "./src/api/app.js";
import { securityHeadersMiddleware } from "./src/api/middleware/security-headers.middleware.js";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const HOST = "0.0.0.0";

  app.disable("x-powered-by");
  app.set("trust proxy", true);

  // Force HTTPS in production behind reverse proxy (non-localhost)
  app.use((req, res, next) => {
    const proto = req.header("x-forwarded-proto");
    const host = (req.header("host") || "").toLowerCase();
    const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1") || host.startsWith("0.0.0.0");
    if (process.env.NODE_ENV === "production" && !isLocal && proto === "http") {
      res.redirect(301, `https://${req.header("host")}${req.originalUrl}`);
      return;
    }
    next();
  });

  // Apply HSTS, CSP, Referrer-Policy, X-Content-Type-Options across all routes
  app.use(securityHeadersMiddleware);

  // Enforce HTTP-level search engine exclusion on admin.sutrasparsh.* & /admin routes
  app.use((req, res, next) => {
    const rawHost = (req.header("x-forwarded-host") || req.header("host") || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
    const isAdminHost =
      rawHost === "admin.sutrasparsh.in" ||
      rawHost === "admin.sutrasparsh.com" ||
      rawHost.startsWith("admin.") ||
      rawHost.includes("admin.sutrasparsh");
    const isAdminPath = req.path === "/admin" || req.path.startsWith("/admin/");
    if (isAdminHost || isAdminPath) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    }
    next();
  });

  // Create API backend app
  const apiApp = createApiApp();

  // Mount API backend app (handles /api/*)
  app.use(apiApp);

  // Dedicated SEO Endpoints: host-aware robots.txt and sitemap.xml
  app.get("/robots.txt", (req, res) => {
    const rawHost = (req.header("x-forwarded-host") || req.header("host") || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
    const isAdminHost =
      rawHost === "admin.sutrasparsh.in" ||
      rawHost === "admin.sutrasparsh.com" ||
      rawHost.startsWith("admin.") ||
      rawHost.includes("admin.sutrasparsh");

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    if (isAdminHost) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
      res.send("# SutraSparsh Admin Console (protected host)\nUser-agent: *\nDisallow: /\n");
      return;
    }

    const robotsPath = path.join(process.cwd(), "public", "robots.txt");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
    if (rawHost === "sutrasparsh.in" || rawHost.endsWith(".sutrasparsh.in")) {
      const content = fs
        .readFileSync(robotsPath, "utf-8")
        .replace(/^Host: https:\/\/sutrasparsh\.com$/m, "Host: https://sutrasparsh.in")
        .replace(/^Sitemap: https:\/\/sutrasparsh\.com\/sitemap\.xml$/m, "Sitemap: https://sutrasparsh.in/sitemap.xml");
      res.send(content);
      return;
    }
    res.sendFile(robotsPath);
  });

  app.get("/sitemap.xml", (_req, res) => {
    const sitemapPath = path.join(process.cwd(), "public", "sitemap.xml");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
    res.sendFile(sitemapPath);
  });

  // Critical PWA Service Worker & Web Manifest cache-control headers (never pin stale SWs)
  app.use((req, res, next) => {
    const p = req.path;
    if (
      p === "/sw.js" ||
      p === "/sw-notifications.js" ||
      p === "/sw-pwa-media.js" ||
      p === "/dev-sw.js"
    ) {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Service-Worker-Allowed", "/");
    } else if (
      p === "/manifest.json" ||
      p === "/manifest.webmanifest" ||
      p === "/site.webmanifest"
    ) {
      res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    } else if (p === "/festival-config.json" || /^\/festivals-\d{4}\.json$/.test(p)) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      if (/^\/festivals-\d{4}\.json$/.test(p)) {
        const publicFile = path.join(process.cwd(), "public", path.basename(p));
        const distFile = path.join(process.cwd(), "dist", path.basename(p));
        if (fs.existsSync(publicFile)) {
          res.sendFile(publicFile);
          return;
        }
        if (fs.existsSync(distFile)) {
          res.sendFile(distFile);
          return;
        }
        res.status(404).json({ error: "Festival calendar file not found for requested year." });
        return;
      }
    } else if (p === "/sandhya-aarti-catalog.json") {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    } else if (p === "/llms.txt") {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
    }
    next();
  });

  // Vite middleware for development or static serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, allowedHosts: true },
      appType: "spa",
    });

    // HMR/WebSockets are disabled in this preview runtime; keep Vite's real style/HMR exports
    // while preventing @vite/client from opening a failing ws://...:24678 socket.
    app.get("/@vite/client", async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl.split("?")[0]);
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            /transport\.connect\(createHMRHandler\(handleMessage\)\);/g,
            "/* HMR WebSocket disabled in preview runtime */"
          )
          .replace(
            /else throw new SendBeforeConnectError\("send was called before connect"\);/g,
            "else return;"
          )
          .replace(
            /else throw new SendBeforeConnectError\("invoke was called before connect"\);/g,
            "else return;"
          );
        res.setHeader("Content-Type", "text/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    // Self-cleaning stub for any stale dev-sw.js still registered in a user's browser
    app.get("/dev-sw.js", (_req, res) => {
      res.setHeader("Content-Type", "text/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Service-Worker-Allowed", "/");
      res.send(
        [
          "self.addEventListener('install', () => { self.skipWaiting(); });",
          "self.addEventListener('activate', (event) => {",
          "  event.waitUntil(",
          "    caches.keys()",
          "      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('workbox-precache') || k.startsWith('sutrasparsh-pages')).map((k) => caches.delete(k))))",
          "      .then(() => self.registration.unregister())",
          "  );",
          "});",
        ].join("\n")
      );
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api")) {
        res.sendFile(path.join(distPath, "index.html"));
      } else {
        next();
      }
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`\n================================`);
    console.log(` SutraSparsh Full-Stack Platform`);
    console.log(`================================`);
    console.log(`Server listening on http://${HOST}:${PORT}\n`);
  });

  server.on("error", (error: Error) => {
    console.error("SutraSparsh server error:", error);
  });
}

startServer();
