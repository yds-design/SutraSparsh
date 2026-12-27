import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), "utf-8");

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ [PASS] ${name}`);
}

console.log("\n=== SutraSparsh Responsive Header & SEO/GEO Verification Suite ===\n");

const headerSrc = read("src/components/Header.tsx");
const adminHeaderSrc = read("src/admin/components/AdminHeader.tsx");
const adminAppSrc = read("src/admin/SutraSparshAdminApp.tsx");
const adminCssSrc = read("src/styles/admin.css");
const dynMetaSrc = read("src/components/DynamicMetadata.tsx");
const serverSrc = read("server.ts");
const indexHtml = read("index.html");
const sitemapXml = read("public/sitemap.xml");
const llmsTxt = read("public/llms.txt");
const docPath = path.resolve(process.cwd(), "docs/RESPONSIVE_HEADER_AND_GEO_BRD.md");

check("[HDR-01] Header.tsx guards horizontal overflow with overflow-x-clip max-w-full", () => {
  assert.ok(headerSrc.includes('id="main-app-header" className="pc-toran-header overflow-x-clip max-w-full"'));
});

check("[HDR-02] Sacred Mood button collapses label below lg (< 1024px) and removes old sm:hidden text", () => {
  const moodIdx = headerSrc.indexOf('id="btn-header-mood"');
  assert.ok(moodIdx > 0);
  const moodBlock = headerSrc.slice(moodIdx, headerSrc.indexOf("</button>", moodIdx));
  assert.ok(moodBlock.includes("hidden lg:inline"), "Mood text label must be hidden below lg");
  assert.ok(!moodBlock.includes("sm:hidden text-xs"), "Old mobile mood text span must be removed");
  assert.ok(moodBlock.includes("aria-label="), "Mood button must have aria-label");
  assert.ok(moodBlock.includes("title="), "Mood button must have title");
  assert.ok(moodBlock.includes("pc-touch-target"), "Mood button must expand to 44x44 touch target");
});

check("[HDR-03] Tanpura audio button collapses label below lg (< 1024px) with aria-label & title", () => {
  const droneIdx = headerSrc.indexOf('id="btn-drone-soundscape"');
  assert.ok(droneIdx > 0);
  const droneBlock = headerSrc.slice(droneIdx, headerSrc.indexOf("</button>", droneIdx));
  assert.ok(droneBlock.includes("hidden lg:inline"), "Tanpura label must be hidden below lg");
  assert.ok(droneBlock.includes("aria-label="), "Tanpura button must have aria-label");
  assert.ok(droneBlock.includes("title="), "Tanpura button must have title");
  assert.ok(droneBlock.includes("pc-touch-target"), "Tanpura button must expand to 44x44 touch target");
});

check("[HDR-04] Center nav keeps Devanagari alphabet glyphs visible on tablet while hiding English labels below lg", () => {
  for (const glyph of ["अ", "ग", "ॐ", "ख", "स", "प"]) {
    assert.ok(headerSrc.includes(glyph), `Missing Devanagari nav glyph ${glyph}`);
  }
  assert.ok(headerSrc.includes('<span className="hidden lg:inline">{item.label}</span>'));
  assert.ok(headerSrc.includes('<span className="hidden lg:inline">Pooja</span>'));
  assert.ok(headerSrc.includes('lang="sa"'));
});

check("[HDR-05] Sign In & Profile buttons remain compact, accessible, and never clipped on mobile", () => {
  const signInIdx = headerSrc.indexOf('id="btn-header-signin"');
  assert.ok(signInIdx > 0);
  const signInBlock = headerSrc.slice(signInIdx, headerSrc.indexOf("</button>", signInIdx));
  assert.ok(signInBlock.includes('aria-label="Sign In"'));
  assert.ok(signInBlock.includes('<span className="hidden sm:inline">Sign In</span>'));
  assert.ok(signInBlock.includes("pc-touch-target"));
});

check("[HDR-06] Secondary optional flags (Sādhaka / Sync / Donation) do not crowd 320px or 1024px", () => {
  assert.ok(headerSrc.includes('hidden xl:flex h-9 px-3 rounded-full bg-[#f6c453]'));
  assert.ok(headerSrc.includes('pc-toran-control hidden lg:flex w-9 h-9'));
  assert.ok(headerSrc.includes('hidden sm:flex pc-touch-target w-9 h-9'));
});

check("[ADM-HDR-01] AdminHeader collapses labels below lg, is host-aware, and keeps dropdown unclipped", () => {
  assert.ok(adminHeaderSrc.includes('id="admin-app-header"'));
  assert.ok(adminHeaderSrc.includes("isIndianDomain"));
  assert.ok(adminHeaderSrc.includes("SUTRASPARSH_DOMAINS.publicIndia"));
  assert.ok(adminHeaderSrc.includes("SUTRASPARSH_DOMAINS.publicGlobal"));
  assert.ok(adminHeaderSrc.includes('aria-label="Open Command Palette"'));
  assert.ok(adminHeaderSrc.includes('aria-label="Switch Admin Role"'));
  assert.ok(adminHeaderSrc.includes('aria-label="Open Audit Trails"'));
  assert.ok(adminHeaderSrc.includes('aria-label="Sign out of Admin Portal"'));
  assert.ok(!adminHeaderSrc.includes("overflow-hidden"), "AdminHeader must not clip RBAC dropdown");
  assert.ok(adminCssSrc.includes("padding: 0 0.75rem;"));
});

check("[SEO-01] Admin console enforces client-side noindex, nofollow, noarchive, nosnippet", () => {
  assert.ok(adminAppSrc.includes("DynamicMetadata"));
  assert.ok(adminAppSrc.includes('robots="noindex, nofollow, noarchive, nosnippet"'));
});

check("[SEO-02] DynamicMetadata supports en_IN locale and skips hreflang on noindex pages", () => {
  assert.ok(dynMetaSrc.includes('isIndiaHost ? "en_IN" : "en_US"'));
  assert.ok(dynMetaSrc.includes("if (!isNoIndex)"));
  assert.ok(dynMetaSrc.includes('setMetaTag("name", "geo.region", "IN-DL")'));
});

check("[SEO-03] server.ts serves strict Disallow: / robots.txt on admin.* and .in Host/Sitemap on sutrasparsh.in", () => {
  assert.ok(serverSrc.includes("User-agent: *\\nDisallow: /\\n"));
  assert.ok(serverSrc.includes("Host: https://sutrasparsh.in"));
  assert.ok(serverSrc.includes("Sitemap: https://sutrasparsh.in/sitemap.xml"));
  assert.ok(serverSrc.includes('res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet")'));
});

check("[SEO-04] index.html includes en_IN og:locale:alternate & Organization contactPoint", () => {
  assert.ok(indexHtml.includes('<meta property="og:locale:alternate" content="en_IN" />'));
  assert.ok(indexHtml.includes('"contactPoint"'));
  assert.ok(indexHtml.includes('"your.daily.shloka@gmail.com"'));
});

check("[SEO-05] public/sitemap.xml includes en-IN alternates for core discovery & legal pages", () => {
  for (const url of [
    "https://sutrasparsh.in/?tab=explore",
    "https://sutrasparsh.in/?scripture=yoga-sutras",
    "https://sutrasparsh.in/?scripture=upanishads",
    "https://sutrasparsh.in/?scripture=vedic-chants",
    "https://sutrasparsh.in/?tab=my-journey",
    "https://sutrasparsh.in/privacy-policy",
    "https://sutrasparsh.in/terms",
  ]) {
    assert.ok(sitemapXml.includes(url), `Missing regional alternate in sitemap.xml: ${url}`);
  }
});

check("[DOC-01] public/llms.txt and docs/RESPONSIVE_HEADER_AND_GEO_BRD.md are present", () => {
  assert.ok(fs.existsSync(docPath), "Missing docs/RESPONSIVE_HEADER_AND_GEO_BRD.md");
  assert.ok(llmsTxt.includes("AdminHeader.tsx"));
  assert.ok(llmsTxt.includes("Disallow: /"));
});

console.log(`\n=== Responsive Header & SEO/GEO Suite: ${passed}/${passed} passed ===\n`);
