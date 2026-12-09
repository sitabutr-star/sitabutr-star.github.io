# Sitabutr Bamrung — New System Directives (`sitabutr-supabase/`)

> **Strict Scope Lock:** Conversations in this directory apply **ONLY** to the new **Supabase + GitHub Pages** platform (`sitabutr-supabase/`).
> **ZERO-TOUCH GAS & OCA:** NEVER edit any file inside the 23 Google Apps Script folders, NEVER run `clasp`, and NEVER touch `OCA-Academy` (`bapsvgjgexjhqnykilse`) or `twotopcake-star/*`.

---

## 1. Platform Coordinates
- **Supabase Project:** `sitabutr-school` (`gpnbwowqvbwevxcooqte`)
- **GitHub Pages Repo:** `sitabutr-star/sitabutr-star.github.io` (`main`)
- **Single-URL Staff Portal:** `https://sitabutr-star.github.io/` (all 20 apps open inside `#app-stage` / `#app-viewport`)
- **Standalone Parent Portal PWA:** `https://sitabutr-star.github.io/parent/` (separate `manifest.json` + `sw.js`, connected to the same central Supabase DB)
- **Migrations Applied:** `001` through `012` (central `students`, `teachers`, `admins`, `subjects`, `room_subjects`, `wallet_transactions`, `activity_logs`, RBAC `portal_sessions`, `portal_menu_permissions`, `portal_user_role_overrides`, and `parent_*` tables — all with RLS + `REVOKE ALL`).
- **RBAC Groups (8 Real Groups):** `Admin`, `ผู้บริหาร`, `ครูและบุคลากรทางการศึกษา`, `ชมรมนักร้องส่งเสริมศิลปิน`, `Oriental Culture Academy`, `คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ`, `ร้านอาหารโรงเรียน`, `นักเรียน`.

## 2. Engineering & UI Standards
- **Zero-Emoji Standard:** NEVER use Unicode emojis or Fluent Emoji images anywhere in UI or code — use crisp Font Awesome 6 or inline monochrome SVG icons only.
- **Responsive & Contrast Gate:** Support PC (`1440x900`), Tablet (`768x1024`), and Mobile (`390x844`) with zero horizontal overflow (`scrollWidth <= clientWidth`), zero overlapping text, and WCAG >= 4.5:1 contrast.
- **Browser Verification:** Always verify live UI changes using `/browser` (`Model: "flash"`), never Playwright.
- **Footer Credit:** Always `Designed & Developed by Narubed Kaeokonchon`.
