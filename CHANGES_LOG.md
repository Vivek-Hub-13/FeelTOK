# FeelTok — Project Changes & Implementation Log

**Date:** 26 November 2026  
**Status:** Completed  
**Objective:** Implement frontend to design specification, remove hardcoded data/fixtures, purge obsolete files, and connect live database endpoints.

---

## 1. Summary of Actions Taken

### A. Obsolete & Unused Files Purged
Cleaned up empty skeleton files, obsolete mobile components, and duplicate layout files that were replaced by the design specification:
* `frontend/src/components/EmotionCard.jsx` *(deleted — replaced by `EmotionCharacter.jsx`)*
* `frontend/src/components/MobileDrawer.jsx` *(deleted — desktop-first specification, no mobile frame/drawers)*
* `frontend/src/components/Layout.jsx` *(deleted — superseded by 240px desktop `AppShell.jsx`)*
* `frontend/src/components/Navbar.jsx` *(deleted — superseded by `AppShell.jsx` top bar)*
* `frontend/src/pages/Admin.jsx` *(deleted — obsolete placeholder)*
* `frontend/src/pages/Emotions.jsx` *(deleted — superseded by official `/hi-six` specification)*

---

### B. Removal of Mock/Hardcoded Data & Live Backend Integration

1. **Hi Six Activities (`/hi-six`):**
   * **Previous:** Hardcoded static mock array of recent gestures (`Alex`, `Riya`, `Sam`).
   * **Updated:** Connected directly to MongoDB via `GET /api/emotions` and `POST /api/emotions`. Real records are fetched on load and new gestures persist dynamically with real timestamps and recipient names.

2. **Invitations & Verification (`/invitations` and `/invitation`):**
   * **Previous:** Hardcoded placeholder codes in an offline table.
   * **Updated:** Connected to `GET /api/invitations/my` and `POST /api/invitations/generate`. Live single-use codes (e.g. `FEEL-XXXX`) are persisted, tracked as `Available` or `Redeemed`, and copied to the clipboard with real database status.

3. **Emotions Index (`/emotions-index`):**
   * **Previous:** Hardcoded percentages and dummy counts (`10, 7, 4...`).
   * **Updated:** Connected to `GET /api/emotions/stats` using MongoDB aggregation (`$group` on `emotionType`). Percentages and bar widths are computed from actual recorded activity counts. Displays a clean empty state if no gestures have been recorded.

4. **Happiness Calendar (`/calendar`):**
   * **Previous:** Hardcoded November 2026 markers and static mock streak.
   * **Updated:** Connected dynamically to `GET /api/emotions`. Computes the active day numbers for the user's current month/year and marks dates matching recorded Hi Six gestures.

5. **Profile (`/profile`):**
   * **Previous:** Hardcoded dummy numbers (12 connections, 24 exchanged).
   * **Updated:** Shows the authenticated user's real account status, email, and live counts of each emotion recorded in their account.

---

### C. Database & Schema Alignment Fixes

1. **MongoDB Strict JSONSchema Validation Fix on `users`:**
   * Detected and resolved collection validation requirements in MongoDB:
     * Added `name` (required string matching `displayName`).
     * Added `status` (`"active"` | `"suspended"`, default `"active"`).
     * Updated `User.js` model and `authService.js` to ensure registrations strictly comply with database schema rules.
2. **Invitation Code Handshake Fix:**
   * Updated `frontend/src/services/authService.js` to include `invitationCode` in the POST request body so the backend's atomic redemption validation succeeds.
   * Linked `Invitation.js` collection model to track issuer (`issuedBy`), redeemer (`usedBy`), expiry, and redemption date (`usedAt`).

---

### D. Visual System & Design Tokens
* **Colors Applied:**
  * Gochujang Red (`#780000`)
  * Ivory Background (`#FBF2E1`)
  * Cream (`#F3D4AB`)
  * Warm Beige (`#F0D5B2`)
  * Hi Six Pastel Silhouettes (`#F29AB7`, `#B5A0D5`, `#8FBCE5`, `#F2B77C`, `#A5C9A5`, `#F4D36D`)
* **Reusable SVG System:** `frontend/src/components/EmotionCharacter.jsx` with full 120x120 SVG viewBox shapes for all 6 characters in normal and inverted modes.
* **Layouts:** 5 split-screen auth pages (`Login`, `Invitation`, `Register`, `ForgotPassword`, `ResetPassword`) and `AppShell` with 240px sidebar and 72px top bar.
* **Preservation:** The existing `Dashboard.jsx` was strictly preserved without redesign.

---

## 2. Verification & Build
* Executed `npm run build` in `frontend/`:
  * **Result:** `0` errors. Built 2223 modules in 1.51s.
