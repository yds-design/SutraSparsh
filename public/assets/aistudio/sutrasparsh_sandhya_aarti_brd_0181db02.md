# Business Requirements Document (BRD)
**Project:** Sutrasparsh – Sandhya Aarti Section Restoration & Enhancement  
**Document Version:** 1.0  
**Status:** Draft  
**Date:** December 27, 2026  

---

## 1. Executive Summary
The **Sandhya Aarti** section on the **Sutrasparsh** platform is currently non-functional. As a core evening devotional touchpoint, downtime in this section directly impacts daily active engagement, user retention, and the spiritual trust of the community. 

This Business Requirements Document (BRD) provides a **360-degree view** of what is required to restore, stabilize, and elevate the Sandhya Aarti experience—ensuring seamless audio/video playback, synchronized lyrics, timely notifications, and reliable offline support.

---

## 2. Business Objectives & Goals
1. **Restore 100% Availability:** Eliminate broken links, failed API calls, or rendering crashes currently blocking the Sandhya Aarti section.
2. **Drive Daily Habit & Retention:** Make the evening ritual effortless with smart scheduling, sunrise/sunset-aware reminders, and one-tap playback.
3. **Elevate Devotional Experience:** Offer synchronized lyrics (with transliteration and translation), uninterrupted background audio, and distraction-free reading modes.
4. **Ensure Scalability & Resilience:** Handle peak evening traffic spikes (typically 5:30 PM – 8:30 PM IST) with zero buffering or downtime.

---

## 3. Stakeholders
| Stakeholder | Role | Primary Interest |
| :--- | :--- | :--- |
| **Product Owner** | Feature Ownership | Feature adoption, retention, and roadmap alignment |
| **Devotees / End Users** | Primary Consumers | Reliable, peaceful, easy-to-use evening Aarti experience |
| **Content / Editorial Team** | Aarti Text & Media | Easy CMS updates for lyrics, audio, meanings, and schedules |
| **Engineering & DevOps** | Implementation | Clean architecture, fast CDN delivery, observability, zero crashes |
| **QA Team** | Quality Assurance | Cross-device reliability, low-bandwidth resilience, accessibility |

---

## 4. Target User Personas
* **The Daily Devotee (35–70 yrs):** Opens the app every evening at dusk. Values large, readable fonts, one-tap play, and zero technical friction.
* **The Commuting Listener (20–45 yrs):** Listens to Sandhya Aarti on the way home using Bluetooth/earphones. Requires background audio playback and lock-screen controls.
* **The Learner / Seeker (18–35 yrs):** Wants to read along with Devanagari, English transliteration, and meaning to understand the verses deeply.

---

## 5. Scope of Work

### 5.1 In-Scope
* **Root Cause Remediation:** Diagnose and fix the existing broken route, API, media URL, or UI state.
* **Core Aarti Player:** Audio/video playback with play/pause, seek, loop, repeat, and speed controls.
* **Synchronized Lyrics & Script Toggle:** Support for Devanagari, Transliteration, and Meaning with adjustable font sizes.
* **Smart Reminders:** Location-based or custom evening notification alerts.
* **CMS Integration:** Admin panel workflow to upload, edit, and version Aarti audio/text without app releases.
* **Offline Mode:** Caching of text and optional audio download for low-connectivity areas.
* **Analytics & Monitoring:** Real-time error tracking and playback health metrics.

### 5.2 Out-of-Scope (Phase 1)
* Live-streamed interactive video broadcasts from multiple temples/ashrams.
* Social community chat rooms or user-uploaded audio recordings.
* Monetization/paywalls (Sandhya Aarti remains free for all users).

---

## 6. 360-Degree Value View
| Dimension | Current Issue | Target Future State |
| :--- | :--- | :--- |
| **User Experience** | Section fails to load or play | Instant load (< 1.5s), calm UI, zero friction |
| **Content Operations** | Hardcoded or broken media links | Dynamic CMS-driven assets with CDN versioning |
| **Technical Reliability** | Silent failures / no fallback | Graceful error states, retry logic, offline cache |
| **Growth & Retention** | Drop-off during evening peak | Push reminders + streak tracking boost DAU |

---

## 7. Key Performance Indicators (KPIs)
* **Crash-Free Session Rate:** $\ge 99.8\%$ for the Sandhya Aarti module.
* **Time to First Audio (TTFA):** $< 1.5\text{ seconds}$ on 4G networks.
* **Completion Rate:** $\ge 70\%$ of users who start the Aarti complete at least 80% of its duration.
* **Evening Return Rate (D7):** Increase 7-day retention of Aarti users by $20\%$.
* **Error Rate (HTTP 4xx/5xx):** $< 0.2\%$ during peak evening hours.

---

## 8. Risks & Mitigation
* **Peak Traffic Congestion:** Mitigate via CDN caching (CloudFront/Cloudflare) and auto-scaling API gateways.
* **Broken External Media Links:** Host all authoritative audio/text assets in managed object storage with automated health checks.
* **Low-End Device Constraints:** Optimize bundle size, lazy-load heavy assets, and provide an audio-only lightweight mode.

---

## 9. Assumptions & Dependencies
* Authoritative and approved Sandhya Aarti text (lyrics + meaning) and master audio files are available from the Content Team.
* Push notification infrastructure (FCM/APNs) is already configured on Sutrasparsh.