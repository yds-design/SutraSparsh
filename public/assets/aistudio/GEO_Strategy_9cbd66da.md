# Business Requirements Document (BRD)
**Project:** SutraSparsh Responsive Header Fix & SEO/GEO Optimization  
**Domains:** `sutrasparsh.in` (Consumer Portal), `admin.sutrasparsh.in` (Admin Console)  
**Version:** 1.0  
**Date:** December 27, 2026  

---

## 1. Executive Summary
Based on visual audits of the mobile/tablet interface (e.g., the *Madhyahna* theme state on December 27), the top navigation bar suffers from horizontal overflow. Specifically, text labels inside the Theme button (`Madhyahna`) and auxiliary action buttons consume excessive horizontal width, causing the primary **Login** button to be clipped/cut off at the right edge of the viewport under the browser scrollbar.

This document outlines the business objectives for refactoring the header across both the main consumer portal (`sutrasparsh.in`) and the administrative portal (`admin.sutrasparsh.in`), ensuring a frictionless mobile-first experience while preserving the full desktop layout and implementing comprehensive SEO/GEO standards.

---

## 2. Business Objectives
* **Eliminate Conversion Blockers:** Restore 100% visibility and tappability to the **Login / Profile** button on all mobile, tablet, and compact laptop viewports.
* **Preserve Cultural Identity:** Retain the **Hindi/Sanskrit alphabet (script) selector** text/glyphs on smaller screens as a core differentiator of SutraSparsh, while collapsing secondary labels (like theme names) into clean icons.
* **Cross-Platform Consistency:** Enforce a unified header component architecture across `sutrasparsh.in` and `admin.sutrasparsh.in`.
* **Organic Growth (SEO & GEO):** Maximize search visibility across India and global Sanskrit/wellness diaspora audiences through structured data, canonical domain routing, and geo-targeted meta tags.

---

## 3. Scope of Work

### In Scope
1. **Responsive Top Navigation Bar:** Refactoring button labels, padding, and flex/grid layouts across mobile (`< 640px`), tablet (`640px – 1023px`), and desktop (`>= 1024px`) breakpoints.
2. **Global Consistency:** Applying the updated header to every route in `sutrasparsh.in` and `admin.sutrasparsh.in`.
3. **Technical SEO & GEO Implementation:** Meta tags, Open Graph/Twitter Cards, Schema.org JSON-LD, `sitemap.xml`, `robots.txt`, and `geo.*` tags.
4. **Build, Compilation & QA:** Full TypeScript/bundler compilation, cross-browser viewport testing, and accessibility verification.

### Out of Scope
* Redesigning the hero card, Sankashti Chaturthi calendar banner, or Isha Upanishad verse card body content.
* Changes to backend authentication APIs.

---

## 4. Target Breakpoint Strategy

| Device Category | Viewport Width | Theme Button (`Madhyahna`) | Audio / Utility Buttons | Hindi / Sanskrit Alphabet Button | Login Button |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mobile / Small Tablet** | `< 1024px` | **Icon Only** (Dot + Sun/Moon icon; hide text label) | **Icon Only** | **Visible** (Devanagari/Alphabet glyph kept) | **Fully Visible** (Icon or compact pill, never clipped) |
| **Laptop / Desktop** | `>= 1024px` | **Icon + Text** (e.g., `● ☀️ Madhyahna`) | **Icon + Text / Full Pill** | **Visible** (Full label/glyph) | **Fully Visible** (Full pill button) |

---

## 5. Success Metrics (KPIs)
* **0% Header Overflow:** Zero horizontal scrolling (`scrollWidth <= clientWidth`) at `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, and `1024px` viewports.
* **Accessibility:** All icon-only buttons on mobile/tablet include descriptive `aria-label` and `title` attributes (WCAG 2.1 AA compliant).
* **Login CTR:** Measurable increase in mobile/tablet login completions post-deployment.
* **SEO Audit:** 95+ Lighthouse SEO score across all public routes on `sutrasparsh.in`.