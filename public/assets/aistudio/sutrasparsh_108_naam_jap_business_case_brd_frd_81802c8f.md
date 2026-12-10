# sutraSparsh — 108 Naam Jap Feature
## Business Case, BRD and FRD

| | |
|---|---|
| Document version | 1.0 (draft) |
| Product | sutraSparsh |
| Feature | 108 Naam Jap (guided and counted chanting) |
| Feature role | Traction and retention engine (non-monetized by design) |
| Status | Proposed, pending validation of MVP |

---

# PART 1 — BUSINESS CASE

## 1.1 Honest verdict

**Build it, but as a lean, time-boxed MVP, and only as a funnel into the core product, not as a product in itself.**

Why it makes sense:
- Jap is a **daily, habitual, free** behaviour. Yagya and pooja booking is **occasional and high-intent**. A daily-use feature gives people a reason to open the app between bookings.
- sutraSparsh is a zero-fee facilitator. A free, devotional utility fits that brand promise and builds trust before any Panditji connection.
- It gives you first-party data on who is spiritually active (deity preference, time of day, city) which is useful for matching devotees to the right Panditji and ritual later.
- Low build cost: the core is a counter, a streak and a reminder.

Why it can fail:
- **The jap counter category is crowded.** Many free mala and naam jap apps exist. A plain counter will not win on its own.
- Daily-use traffic does **not** automatically turn into bookings. Without a deliberate bridge, you get engaged users who never use the Pandit marketplace.
- Retention of utility apps is typically weak after the first weeks unless there is a streak, a ritual hook and community or sankalp (intent) tied in.
- Zero direct revenue means every rupee spent is a bet on the funnel. It must have a kill criterion.

**Recommendation:** Approve an MVP of roughly 4 to 6 weeks of effort. Decide go/scale/kill at day 60 using the metrics in Section 1.6.

## 1.2 Problem statement

- sutraSparsh's core value (finding and connecting with Panditji for yagya, pooja and rituals) is **low-frequency**, so the app has no daily reason to be opened.
- Cold-start marketplaces need audience before supply and demand can meet. A top-of-funnel feature that attracts devotees at zero cost is required.

## 1.3 Opportunity

A devotional daily practice (108 repetitions of a naam or mantra) is culturally familiar, needs no explanation, and is performed by people already inclined to seek Pandit services for occasions such as festivals, grih pravesh, namkaran and vrat completions.

## 1.4 Strategic fit

| Core principle (sutraSparsh) | How 108 Naam Jap supports it |
|---|---|
| Zero fee, pure facilitator | Free utility reinforces the no-extractive-fees brand |
| Open educational content | Meaning, pronunciation and significance of each naam are educational content |
| Direct devotee-Pandit contact | Natural bridge: sankalp completion leads to "Complete it with a Pandit" |
| Decentralized trust | Verified Panditji can contribute guidance and appear as optional guides |

## 1.5 Value hypotheses (what we must prove)

| ID | Hypothesis | How to test |
|---|---|---|
| H1 | Users who try jap come back at least 3 times in their first 14 days | D1/D7/D14 retention |
| H2 | Jap users view Panditji profiles or services more than non-jap users | Conversion cohort comparison |
| H3 | Jap users submit more contact or enquiry actions to Panditji | Enquiry rate per active user |
| H4 | Jap drives organic sharing (shared streak, sankalp, group jap) | Invite and share rate, K-factor |
| H5 | Acquisition cost for jap installs is lower than for direct Pandit-booking installs | Blended CAC by channel |

## 1.6 Success metrics and go / kill criteria

Set these before launch. Placeholders to be calibrated against your current baselines.

| Metric | Target at day 60 (placeholder) | Kill threshold |
|---|---|---|
| New users using jap at least once | 60% of new installs | below 30% |
| D7 retention of jap users | 25% | below 12% |
| Jap users who view a Pandit/service page | 15% | below 5% |
| Jap to Pandit enquiry conversion | 2% to 4% | below 0.5% |
| Share/invite per 100 active jap users | 8 | below 2 |

**Decision rule:** scale if at least 3 of 5 hit target; iterate if 2; kill or freeze if the funnel metrics (rows 3 and 4) are below kill threshold, since traction without a funnel has no business value.

## 1.7 Cost and effort (indicative)

| Item | Estimate |
|---|---|
| Design (counter, streak, share cards) | 1 week |
| Frontend and backend MVP | 2 to 3 weeks |
| Content (108 naam lists, meanings, pronunciation) | 1 to 2 weeks, parallel |
| QA and analytics instrumentation | 1 week |
| Ongoing: content review, notifications, support | Low |

Direct revenue: **none** by design. Indirect value: engagement, data, Pandit-funnel enquiries.

## 1.8 Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Crowded category, no differentiation | High | Differentiate through Pandit-linked sankalp, authentic pronunciation, meaning and community, not just a counter |
| Engagement without conversion | High | Mandatory funnel touchpoints (Section 2.6) and kill criterion |
| Religious or content inaccuracy | High | Source naam lists from reviewed texts; verified Panditji review; clear "tradition/lineage" labelling |
| Notification fatigue and uninstalls | Medium | Opt-in, user-chosen time, frequency cap |
| Scope creep into a full devotional super-app | Medium | Hard MVP scope in Section 2.4 |
| Audio and text copyright | Medium | Use public-domain or self-recorded audio; license check on all content |
| Privacy of religious practice data | Medium | Minimal data, clear consent, no sale of data, deletion on request |

## 1.9 Alternatives considered

1. **Do nothing:** zero cost, but no daily engagement.
2. **Content and blog only:** low cost, weak habit formation.
3. **Full devotional suite (aarti, bhajan, panchang, etc.):** high cost, high competition.
4. **108 Naam Jap MVP (recommended):** lowest cost habit-forming wedge with a natural bridge to the core product.

---

# PART 2 — BUSINESS REQUIREMENTS DOCUMENT (BRD)

## 2.1 Purpose
Define the business needs for adding a free 108 Naam Jap feature to sutraSparsh to increase daily engagement and feed the Panditji discovery funnel.

## 2.2 Objectives

| ID | Objective |
|---|---|
| OBJ-1 | Create a daily-use habit loop inside sutraSparsh |
| OBJ-2 | Increase top-of-funnel installs and organic sharing at low cost |
| OBJ-3 | Route engaged users to Panditji discovery and enquiry |
| OBJ-4 | Collect consented, minimal preference data to improve matching |
| OBJ-5 | Reinforce the zero-fee, trust-first brand |

## 2.3 Stakeholders

| Stakeholder | Interest |
|---|---|
| Founder/Product owner | Traction, funnel conversion, cost control |
| Devotees (end users) | Simple, respectful, accurate, ad-free chanting |
| Panditji (supply side) | Visibility to engaged, relevant devotees; no forced upsell |
| Content reviewers | Accuracy of naam lists and meanings |
| Engineering/Design | Clear scope and requirements |

## 2.4 Scope

**In scope (MVP)**
- Choose a naam/mantra and a 108 target per round (a "mala")
- Tap-to-count and optional audio-guided count
- Round completion, daily streak, lifetime counts
- Sankalp (intent) setting: purpose, optional dedication
- Reminders (opt-in)
- Shareable completion card
- Meaning and pronunciation content per naam
- Funnel touchpoints to Panditji (Section 2.6)
- Analytics instrumentation

**Out of scope (MVP)**
- Payments or paid tiers
- Ads
- Live group chanting rooms
- Full devotional content suite
- Leaderboards and gamified competition
- Offline Pandit scheduling changes

**Future (post-validation)**
- Group/community jap for a shared sankalp
- Festival-linked campaigns (e.g., special-day challenges)
- Pandit-led guided sessions (free) to showcase verified Panditji
- Multiple languages

## 2.5 Business requirements

| ID | Requirement | Priority | Linked objective |
|---|---|---|---|
| BR-1 | The app shall let any user perform a 108-count jap without a mandatory account | Must | OBJ-1, OBJ-2 |
| BR-2 | The feature shall remain free with no ads in MVP | Must | OBJ-5 |
| BR-3 | The system shall track streaks and lifetime counts to build habit | Must | OBJ-1 |
| BR-4 | The system shall offer a curated list of naams with meaning and pronunciation | Must | OBJ-1, OBJ-5 |
| BR-5 | The system shall provide a sankalp feature linking intent to a Pandit-assisted completion option | Must | OBJ-3 |
| BR-6 | The system shall surface contextual Panditji/service entry points at defined moments | Must | OBJ-3 |
| BR-7 | The system shall support opt-in reminders at a user-chosen time | Should | OBJ-1 |
| BR-8 | The system shall provide shareable completion cards | Should | OBJ-2 |
| BR-9 | The system shall collect only consented, minimal preference data | Must | OBJ-4 |
| BR-10 | The system shall record events needed to evaluate go/kill metrics | Must | All |
| BR-11 | Content shall be reviewed for accuracy before publication | Must | OBJ-5 |
| BR-12 | Users shall be able to export or delete their jap data | Must | OBJ-5 |

## 2.6 Funnel design (the part that creates business value)

| Moment | Touchpoint | Style |
|---|---|---|
| After completing a mala | "Want to dedicate this jap with a Panditji?" | Soft, dismissible |
| Streak milestones (7, 21, 40, 108 days) | "Complete your sadhana with a yagya/pooja" | Milestone-based, once per milestone |
| Sankalp with a specific purpose (e.g., health, new home, name ceremony) | Show relevant services and verified Panditji | Contextual |
| Festival or auspicious days | Informational card and optional service link | Educational first |
| Naam detail page | "Learn about the related pooja" | Educational content |

Rules: never block the jap flow; cap prompts (e.g., max 1 funnel prompt per session, 3 per week); no pressure language; consistent with the zero-fee, facilitator-only promise.

## 2.7 Assumptions
- Users are willing to share a coarse preference (deity/tradition) in exchange for personalization.
- Verified Panditji exist in sufficient number for relevant matching.
- The existing platform supports linking from content to Pandit/service pages.

## 2.8 Constraints
- Zero direct monetization.
- Small team; MVP must stay lean.
- Religious content must be accurate and respectful.
- Data privacy obligations apply to religious-practice data (treat as sensitive).

## 2.9 Dependencies
- Content sourcing and review
- Audio assets (self-recorded or licensed)
- Existing Pandit directory and enquiry flow
- Notification service
- Analytics tooling

## 2.10 KPIs
See Section 1.6 plus: daily active jap users, average rounds per user per day, streak distribution, reminder opt-in rate, share rate, enquiry rate per cohort.

## 2.11 Release plan

| Phase | Scope | Duration |
|---|---|---|
| Phase 0 | Content curation, design, analytics plan | 1 to 2 weeks |
| Phase 1 (MVP) | Counter, naam list, streak, sankalp, funnel prompts, share card, reminders | 3 to 4 weeks |
| Phase 2 | Iterate on retention and conversion data | 2 to 4 weeks |
| Gate | Day-60 go/iterate/kill decision | — |
| Phase 3 (conditional) | Group jap, festival campaigns, Pandit-guided sessions | TBD |

---

# PART 3 — FUNCTIONAL REQUIREMENTS DOCUMENT (FRD)

## 3.1 User personas

| Persona | Description | Need |
|---|---|---|
| Daily Sadhak | Chants daily, values consistency | Reliable counter, streak, reminders |
| Occasional Devotee | Chants on festivals and vrats | Quick start, meaning, guidance |
| Seeker with a Purpose | Wants jap for a specific intent | Sankalp, Pandit-assisted completion |
| Elder/Low-tech user | Prefers large, simple controls | Big tap target, readable text, audio guidance |

## 3.2 Core user flows

**Flow A: First-time jap**
1. Open app, tap "108 Naam Jap".
2. Choose a naam (or "Recommended for you").
3. (Optional) set sankalp.
4. Start counting; reach 108; completion screen.
5. See streak, share option, soft Pandit prompt.

**Flow B: Returning user**
1. Open from reminder or home.
2. Resume last naam; counter loads at saved position.
3. Complete round; streak updates.

**Flow C: Sankalp to Pandit**
1. User sets sankalp with purpose.
2. On completion or milestone, prompt: "Dedicate with a Panditji".
3. User views relevant verified Panditji/services and contacts directly.

## 3.3 Functional requirements

### Module A: Naam library
| ID | Requirement |
|---|---|
| FR-A1 | Display a curated list of naams/mantras grouped by deity or category |
| FR-A2 | Each naam shall show script text, transliteration, meaning and pronunciation audio |
| FR-A3 | Each naam shall display a source or lineage label |
| FR-A4 | Users can mark favourites and set a default naam |
| FR-A5 | Search and filter by deity, category and language |

### Module B: Counter
| ID | Requirement |
|---|---|
| FR-B1 | A large tap area increments the count by 1 per tap |
| FR-B2 | Haptic feedback on each tap and a distinct one at 108 (user can disable) |
| FR-B3 | Visual mala progress (e.g., 108 beads or ring) |
| FR-B4 | Count persists on app close, crash or interruption, and resumes |
| FR-B5 | Undo last count; manual correction within a round |
| FR-B6 | Optional hands-free mode: audio-guided chant with auto-count (post-MVP if complex) |
| FR-B7 | Screen stay-awake option during a round |
| FR-B8 | Round completion at 108 with a distinct completion state; option to continue to the next round |
| FR-B9 | Accidental-tap protection (e.g., minimum tap interval, optional lock) |

### Module C: Streaks and progress
| ID | Requirement |
|---|---|
| FR-C1 | Daily streak increments when at least one full round is completed in the user's local day |
| FR-C2 | Show lifetime total, rounds completed and current/longest streak |
| FR-C3 | Streak grace: one missed-day "pause" per defined period (configurable) |
| FR-C4 | Milestone badges (7, 21, 40, 108 days) |
| FR-C5 | History view by day/week/month |

### Module D: Sankalp
| ID | Requirement |
|---|---|
| FR-D1 | Optional sankalp setup: purpose (predefined list plus free text), duration, target rounds |
| FR-D2 | Show sankalp progress toward the target |
| FR-D3 | On sankalp completion, show a completion screen with the optional Pandit dedication prompt |
| FR-D4 | Free-text sankalp is private by default and never shown to Panditji unless the user explicitly chooses to share it in an enquiry |

### Module E: Reminders
| ID | Requirement |
|---|---|
| FR-E1 | Opt-in; user picks time and days |
| FR-E2 | Reminder copy is respectful and non-pushy |
| FR-E3 | Frequency cap and easy disable in-app |
| FR-E4 | Respect OS notification permissions; no repeated permission nagging |

### Module F: Sharing
| ID | Requirement |
|---|---|
| FR-F1 | Generate a shareable card (naam, rounds, streak) as an image |
| FR-F2 | Share via the system share sheet |
| FR-F3 | Card includes the sutraSparsh brand and a link; no personal data beyond what the user chooses to display |

### Module G: Panditji funnel
| ID | Requirement |
|---|---|
| FR-G1 | Show funnel prompts at the moments in Section 2.6 only |
| FR-G2 | Prompts are dismissible and obey frequency caps |
| FR-G3 | Prompt links route to the relevant Pandit/service listing, filtered by tradition and purpose where available |
| FR-G4 | Contact with Panditji remains direct (devotee to Pandit) per the platform model |
| FR-G5 | Record prompt impressions, clicks and resulting enquiries for attribution |

### Module H: Accounts, data and privacy
| ID | Requirement |
|---|---|
| FR-H1 | Guest mode: counting works without login, stored locally |
| FR-H2 | Optional login to sync across devices; guest data can be merged on login |
| FR-H3 | Consent screen for preference and analytics data |
| FR-H4 | Data export and delete in settings |
| FR-H5 | No sale or sharing of jap or sankalp data with third parties |

### Module I: Admin and content
| ID | Requirement |
|---|---|
| FR-I1 | Admin can add/edit/unpublish naams with review status |
| FR-I2 | Content must be marked "reviewed" before it becomes visible |
| FR-I3 | Admin can manage milestone copy, festival cards and funnel prompt copy |
| FR-I4 | Admin dashboard for the KPIs in Section 1.6 |

## 3.4 Data model (conceptual)

| Entity | Key fields |
|---|---|
| Naam | id, script_text, transliteration, meaning, deity/category, audio_url, source_label, language, review_status |
| JapSession | id, user_id/guest_id, naam_id, round_count, started_at, completed_at, sankalp_id (nullable) |
| DailyProgress | user_id, date_local, rounds_completed, streak_state |
| Sankalp | id, user_id, purpose_type, purpose_text (private), target_rounds, start_date, end_date, status |
| ReminderPref | user_id, time, days, enabled |
| FunnelEvent | id, user_id, trigger_type, impression_at, clicked_at, target_pandit_or_service_id, enquiry_id (nullable) |
| Consent | user_id, analytics_opt_in, preference_opt_in, timestamp |

## 3.5 Screens

1. Jap home (resume, naam picker, streak summary)
2. Naam library and naam detail
3. Counter screen (mala ring, big tap target, undo, settings)
4. Round completion screen
5. Sankalp create/progress
6. Streak and history
7. Reminder settings
8. Share card preview
9. Pandit suggestion sheet (bottom sheet, dismissible)
10. Privacy and data settings

## 3.6 Non-functional requirements

| Category | Requirement |
|---|---|
| Performance | Tap response under 100 ms; counter screen loads under 1 s on mid-range devices |
| Reliability | Zero count loss on crash, backgrounding or poor connectivity |
| Offline | Counting, streaks and naam text work offline; sync when online |
| Accessibility | Large touch targets, scalable text, high contrast, screen-reader labels, audio alternative |
| Localization | Hindi and English at MVP; structure ready for more languages |
| Security and privacy | Encrypt data in transit and at rest; treat religious-practice data as sensitive |
| Compatibility | Supports the app's current minimum OS/browser versions |
| Content quality | Reviewed content only; audit trail of reviewer and date |
| Battery | Stay-awake mode off by default and warned about |

## 3.7 Analytics events

| Event | Properties |
|---|---|
| jap_opened | source (home, reminder, share) |
| naam_selected | naam_id, recommended (bool) |
| jap_round_started / jap_round_completed | naam_id, duration |
| streak_updated | streak_length |
| sankalp_created / sankalp_completed | purpose_type |
| reminder_enabled / reminder_opened | time |
| share_clicked / share_completed | channel |
| pandit_prompt_shown / clicked / dismissed | trigger_type |
| pandit_enquiry_started / submitted | source = jap, trigger_type |

## 3.8 Edge cases

- User changes time zone or crosses midnight mid-round: attribute the round to the start date, or define a clear rule and document it.
- Guest clears app data: warn that unsynced guest data can be lost; encourage optional login.
- Double-taps or accidental taps: apply minimum interval and undo.
- Streak broken by a technical outage: allow support-restored streak.
- Notification permission denied: show an in-app reminder alternative, do not nag.
- Content under review or removed: hide the naam gracefully; keep the user's history intact.
- Very long free-text sankalp: length limit and sanitization.
- Minors: do not collect unnecessary personal data; follow applicable child-privacy rules.

## 3.9 Acceptance criteria (samples)

| ID | Criterion |
|---|---|
| AC-1 | Given a guest user opens jap, when they tap 108 times, then a completion screen appears and the round is saved locally |
| AC-2 | Given the app is killed at count 57, when reopened, then the counter resumes at 57 |
| AC-3 | Given a user completes a round on consecutive days, then the streak increments by 1 each day |
| AC-4 | Given a user dismisses a Pandit prompt, then no other funnel prompt appears in that session |
| AC-5 | Given a user deletes their data, then jap, sankalp and preference records are removed within the stated window |
| AC-6 | Given notification permission is denied, then reminders do not fire and the user is not repeatedly prompted |
| AC-7 | Given a sankalp text, then it is not visible to any Panditji unless the user explicitly includes it in an enquiry |

## 3.9b Open questions for you to decide

1. Which naams/traditions to launch with (e.g., Ram, Krishna, Shiv, Hanuman, Durga, Gayatri)?
2. Guest-first or login-first?
3. Is audio guidance in MVP or Phase 2?
4. Which Panditji and services map to which sankalp purposes?
5. Language scope at launch?

---

# PART 4 — READY-TO-USE PROMPT

Paste this into Claude (or another LLM) with your "SutraSparsh - Services" doc attached, to extend or regenerate any part of this package.

```
You are a senior product manager and business analyst.

Context: sutraSparsh is a zero-fee, pure-facilitator platform connecting
devotees directly with Panditji for yagya, pooja and similar rituals,
with open educational content and decentralized verification badges.

Task: Using the attached sutraSparsh services document, produce a
detailed, 360-degree business case, BRD and FRD for a new free
"108 Naam Jap" feature whose purpose is traction and retention, not
direct monetization.

Requirements:
1. Give an honest go/no-go assessment with risks and kill criteria.
2. Define measurable hypotheses and KPIs tied to a funnel from jap
   users to Panditji enquiries.
3. BRD: objectives, stakeholders, scope (in/out), business
   requirements with IDs and priorities, constraints, dependencies,
   release plan.
4. FRD: personas, flows, modules with functional requirements and IDs,
   data model, screens, non-functional requirements, analytics
   events, edge cases, acceptance criteria.
5. Respect the zero-fee, direct-contact, trust-first principles; no
   dark patterns; treat religious-practice data as sensitive.
6. Output as a single well-structured Markdown file with tables.
```

---

*End of document.*
