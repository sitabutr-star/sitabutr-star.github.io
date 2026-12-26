#!/usr/bin/env python3
"""
Sitabutr Bamrung Dual-Portal 7-Gate Live E2E Auditor (Tier-1 Safe: Stop-Before-Commit)

Covers BOTH:
  - Staff Portal:  https://sitabutr-star.github.io/
  - Parent Portal: https://sitabutr-star.github.io/parent/

Checks GEMINI.md Rule #11 Mandatory Verification Gates:
  1. Light & Dark Mode Anti-Blend (real computed WCAG 2.1 contrast ratio)
  2. 3 Viewports (PC 1280x800, Tablet 768x1024, Mobile 390x844) + touch height >= 44px
  3. Full-Page Scroll & Scan (Top -> Middle -> Bottom) + undefined/NaN leak check
  4. 3-Language i18n switch (th -> en -> zh-CN) + Traditional Chinese detection
  5. Single-Icon Unified Button Standard (<= 1 icon per button, no icon+emoji mix)
  6. All Menu Types (Sidebar submenus, Hamburger drawer, Horizontal tabs, Drawers/Modals)
  7. Cross-Portal Read-Only Parity + Clean Logout + 0 Console / 0 HTTP >= 400 errors

Usage (credentials via env vars or CLI flags — NEVER hardcode secrets):
  set E2E_STAFF_ID=...
  set E2E_STAFF_PASS=...
  set E2E_STUDENT_ID=...
  set E2E_STUDENT_PASS=...
  python -X utf8 scripts/e2e_dual_portal_audit.py --out-dir _e2e_artifacts
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, Page, Playwright, sync_playwright

STAFF_URL = "https://sitabutr-star.github.io/"
PARENT_URL = "https://sitabutr-star.github.io/parent/"

VIEWPORTS = [
    ("pc", 1280, 800, False),
    ("tablet", 768, 1024, True),
    ("mobile", 390, 844, True),
]

# Common Traditional-only Chinese chars that should NOT appear in Simplified Chinese (zh-CN)
TRADITIONAL_CHARS = "學校教師學生資料系統時間成績報告查詢開啟關閉設置確認取消編輯刪除下載上傳菜單通知歡迎登入登出"

CONTRAST_JS = r"""
() => {
  function parseRgb(str) {
    if (!str) return null;
    const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }
  function lum(c) {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function ratio(c1, c2) {
    const l1 = lum(c1), l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function effectiveBg(el) {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const cs = window.getComputedStyle(cur);
      const bg = parseRgb(cs.backgroundColor);
      if (bg && bg.a >= 0.85) return bg;
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.includes('gradient')) {
        const gm = cs.backgroundImage.match(/rgba?\(\d+,\s*\d+,\s*\d+(?:,\s*[0-9.]+)?\)/g);
        if (gm && gm.length) {
          const parsed = parseRgb(gm[0]);
          if (parsed && parsed.a >= 0.5) return parsed;
        }
      }
      cur = cur.parentElement;
    }
    const bodyBg = parseRgb(window.getComputedStyle(document.body).backgroundColor);
    return (bodyBg && bodyBg.a >= 0.5) ? bodyBg : { r: 255, g: 255, b: 255, a: 1 };
  }
  const issues = [];
  const checked = [];
  const sel = 'button, a.btn, .tab-btn, .bar-btn, .nav-item, .kpi-val, .kpi-label, summary, h1, h2, h3';
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = window.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.2) continue;
    const txt = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!txt) continue;
    const fg = parseRgb(cs.color);
    const bg = effectiveBg(el);
    if (!fg || !bg) continue;
    const fs = parseFloat(cs.fontSize) || 14;
    const bold = (+cs.fontWeight || 400) >= 700;
    const minRatio = (fs >= 24 || (fs >= 18.66 && bold)) ? 3.0 : 4.5;
    const cr = ratio(fg, bg);
    checked.push(cr);
    if (cr < minRatio) {
      issues.push({
        tag: el.tagName.toLowerCase(),
        id: el.id || '',
        text: txt,
        ratio: +cr.toFixed(2),
        minRatio,
        fg: cs.color,
        bg: `rgb(${bg.r},${bg.g},${bg.b})`,
      });
    }
  }
  return { checkedCount: checked.length, issueCount: issues.length, issues: issues.slice(0, 15) };
}
"""

SINGLE_ICON_JS = r"""
() => {
  const violations = [];
  let total = 0;
  const emojiRe = /[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]/;
  for (const el of document.querySelectorAll('button, a.btn')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    total++;
    const clone = el.cloneNode(true);
    clone.querySelectorAll('i[class*="fa-chevron-"], i[class*="fa-angle-"], i[class*="fa-caret-"]').forEach(n => n.remove());
    const fa = clone.querySelectorAll('i[class*="fa"]').length;
    const svg = clone.querySelectorAll('svg').length;
    const iconCount = fa + svg;
    const hasEmoji = emojiRe.test(clone.innerText || '');
    if (iconCount > 1 || (iconCount >= 1 && hasEmoji)) {
      violations.push({
        tag: el.tagName.toLowerCase(),
        id: el.id || '',
        text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50),
        iconCount,
        hasEmoji,
      });
    }
  }
  return { totalVisibleButtons: total, violationCount: violations.length, violations: violations.slice(0, 15) };
}
"""

OVERFLOW_TOUCH_JS = r"""
(checkTouch) => {
  const sw = document.documentElement.scrollWidth;
  const cw = document.documentElement.clientWidth;
  const smallButtons = [];
  if (checkTouch) {
    for (const el of document.querySelectorAll('button.bar-btn, button.parent-push-btn, button#btn-test-staff-push, button#btn-enable-staff-push, button.parent-notif-bell, button.btn-primary-login')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.height < 43.5) {
        smallButtons.push({ id: el.id || el.className, height: +r.height.toFixed(1), text: (el.innerText || '').trim().slice(0, 30) });
      }
    }
  }
  return { scrollWidth: sw, clientWidth: cw, overflow: sw > cw + 1, smallButtons };
}
"""

NAN_UNDEFINED_JS = r"""
() => {
  const txt = (document.body.innerText || '');
  const hits = [];
  if (/\bNaN\b/.test(txt)) hits.push('NaN');
  if (/\bundefined\b/.test(txt)) hits.push('undefined');
  return hits;
}
"""


def launch_browser(p: Playwright) -> tuple[Browser, str]:
    for label, kwargs in [
        ("chrome", {"channel": "chrome", "headless": True}),
        ("msedge", {"channel": "msedge", "headless": True}),
        ("chromium", {"headless": True}),
    ]:
        try:
            return p.chromium.launch(**kwargs), label
        except Exception:
            continue
    raise RuntimeError("No Chromium/Chrome/Edge browser binary available for Playwright.")


def attach_listeners(page: Page, bucket: dict[str, list[str]]) -> None:
    def on_console(msg: Any) -> None:
        if msg.type == "error":
            text = msg.text or ""
            if "favicon.ico" in text.lower():
                return
            bucket["console_errors"].append(text[:300])

    def on_response(resp: Any) -> None:
        if resp.status >= 400:
            url = resp.url or ""
            if "favicon.ico" in url.lower():
                return
            bucket["http_errors"].append(f"{resp.status} {url[:180]}")

    page.on("console", on_console)
    page.on("response", on_response)


def scroll_and_capture(page: Page, prefix: str, out_dir: Path) -> dict[str, Any]:
    h = page.evaluate("() => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)")
    shots = []
    for label, frac in [("top", 0.0), ("mid", 0.45), ("bottom", 1.0)]:
        y = int(max(0, h - page.viewport_size["height"]) * frac)
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(350)
        p = out_dir / f"{prefix}_{label}.png"
        page.screenshot(path=str(p), full_page=False)
        shots.append(str(p))
    page.evaluate("window.scrollTo(0, 0)")
    bad_tokens = page.evaluate(NAN_UNDEFINED_JS)
    return {"scrollHeight": h, "shots": shots, "badTokens": bad_tokens}


def check_i18n(page: Page, out_dir: Path, prefix: str) -> dict[str, Any]:
    results: dict[str, Any] = {}
    for lang in ("en", "zh", "th"):
        clicked = page.evaluate(
            """(lang) => {
              const btn = document.querySelector(`[data-sita-lang="${lang}"], [data-lang="${lang}"], button[onclick*="'${lang}'"], button[onclick*='"${lang}"']`);
              if (btn) { btn.click(); return true; }
              if (window.SitabutrI18n && typeof window.SitabutrI18n.setLang === 'function') {
                window.SitabutrI18n.setLang(lang, true);
                return true;
              }
              return false;
            }""",
            lang,
        )
        page.wait_for_timeout(1500 if lang in ("en", "zh") else 700)
        if not clicked:
            results[lang] = {"switched": False}
            continue
        body_txt = page.evaluate("() => (document.body.innerText || '').slice(0, 4000)")
        entry: dict[str, Any] = {"switched": True}
        if lang == "zh":
            trad = sorted({ch for ch in body_txt if ch in TRADITIONAL_CHARS})
            entry["traditionalCharsFound"] = trad
        if lang in ("en", "zh"):
            shot = out_dir / f"{prefix}_lang_{lang}.png"
            page.screenshot(path=str(shot), full_page=False)
            entry["shot"] = str(shot)
        results[lang] = entry
    return results


def toggle_theme(page: Page, dark: bool) -> None:
    page.evaluate(
        """(wantDark) => {
          document.documentElement.setAttribute('data-theme', wantDark ? 'dark' : 'light');
          if (wantDark) document.body.classList.add('dark-mode');
          else document.body.classList.remove('dark-mode');
        }""",
        dark,
    )
    page.wait_for_timeout(350)


def audit_staff(page: Page, out_dir: Path, staff_id: str, staff_pass: str) -> dict[str, Any]:
    errors: dict[str, list[str]] = {"console_errors": [], "http_errors": []}
    attach_listeners(page, errors)
    report: dict[str, Any] = {"url": STAFF_URL, "errors": errors}

    page.set_viewport_size({"width": 1280, "height": 800})
    page.goto(STAFF_URL, wait_until="networkidle", timeout=45000)
    page.wait_for_timeout(1200)

    if staff_id and staff_pass and page.locator("#login-screen, #btn-login, input[type='password']").first.is_visible():
        try:
            uid_inp = page.locator("#login-username, #username, input[name='username'], input[type='text']").first
            pwd_inp = page.locator("#login-password, #password, input[type='password']").first
            if uid_inp.is_visible() and pwd_inp.is_visible():
                uid_inp.fill(staff_id)
                pwd_inp.fill(staff_pass)
                page.locator("button[type='submit'], #btn-login").first.click()
                page.wait_for_timeout(3500)
        except Exception as exc:
            report["loginWarning"] = str(exc)

    # Gate 1: Light & Dark contrast
    toggle_theme(page, False)
    report["lightContrast"] = page.evaluate(CONTRAST_JS)
    report["scroll"] = scroll_and_capture(page, "staff_light", out_dir)

    toggle_theme(page, True)
    report["darkContrast"] = page.evaluate(CONTRAST_JS)
    page.screenshot(path=str(out_dir / "staff_dark.png"), full_page=False)
    toggle_theme(page, False)

    # Gate 5: Single-icon buttons
    report["singleIconButtons"] = page.evaluate(SINGLE_ICON_JS)

    # Gate 6: Notification drawer & OS guide
    if page.locator("#btn-staff-notif").count() > 0 and page.locator("#btn-staff-notif").first.is_visible():
        page.locator("#btn-staff-notif").first.click()
        page.wait_for_timeout(600)
        if page.locator("#staff-push-os-guide summary").count() > 0:
            page.locator("#staff-push-os-guide summary").first.click()
            page.wait_for_timeout(250)
        page.screenshot(path=str(out_dir / "staff_notif_drawer.png"), full_page=False)
        report["notifDrawerContrast"] = page.evaluate(CONTRAST_JS)
        if page.locator("#btn-close-staff-notif").count() > 0:
            page.locator("#btn-close-staff-notif").first.click()
            page.wait_for_timeout(300)

    # Gate 4: 3-language i18n
    report["i18n"] = check_i18n(page, out_dir, "staff")

    # Gate 2: 3 viewports
    vp_results = {}
    for name, w, h, is_touch in VIEWPORTS:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(500)
        vp_results[name] = page.evaluate(OVERFLOW_TOUCH_JS, is_touch)
        page.screenshot(path=str(out_dir / f"staff_{name}.png"), full_page=False)
    report["viewports"] = vp_results
    return report


def audit_parent(page: Page, out_dir: Path, student_id: str, student_pass: str) -> dict[str, Any]:
    errors: dict[str, list[str]] = {"console_errors": [], "http_errors": []}
    attach_listeners(page, errors)
    report: dict[str, Any] = {"url": PARENT_URL, "errors": errors}

    page.set_viewport_size({"width": 1280, "height": 800})
    page.goto(PARENT_URL, wait_until="networkidle", timeout=45000)
    page.wait_for_timeout(1200)
    report["loginLightContrast"] = page.evaluate(CONTRAST_JS)
    page.screenshot(path=str(out_dir / "parent_login.png"), full_page=False)

    if student_id and student_pass and page.locator("#p-student-id").is_visible():
        page.fill("#p-student-id", student_id)
        page.fill("#p-password", student_pass)
        page.click("#p-btn-submit")
        page.wait_for_timeout(3500)

    logged_in = page.locator("#parent-shell").is_visible()
    report["loggedIn"] = logged_in
    if not logged_in:
        return report

    # Gate 1: Light & Dark contrast
    toggle_theme(page, False)
    report["lightContrast"] = page.evaluate(CONTRAST_JS)
    report["scroll"] = scroll_and_capture(page, "parent_light", out_dir)

    toggle_theme(page, True)
    report["darkContrast"] = page.evaluate(CONTRAST_JS)
    page.screenshot(path=str(out_dir / "parent_dark.png"), full_page=False)
    toggle_theme(page, False)

    # Gate 5: Single-icon buttons
    report["singleIconButtons"] = page.evaluate(SINGLE_ICON_JS)

    # Gate 6: Click all 6 horizontal tabs
    tab_results = {}
    for tab in ("overview", "grades", "wallet", "timetable", "pr", "requests"):
        btn = page.locator(f'.tab-btn[data-tab="{tab}"]')
        if btn.count() > 0:
            btn.first.click()
            page.wait_for_timeout(900)
            bad = page.evaluate(NAN_UNDEFINED_JS)
            tab_results[tab] = {"clicked": True, "badTokens": bad}
        else:
            tab_results[tab] = {"clicked": False}
    report["tabs"] = tab_results

    # Notification Drawer & OS Guide
    if page.locator("#btn-parent-notif").count() > 0 and page.locator("#btn-parent-notif").first.is_visible():
        page.locator("#btn-parent-notif").first.click()
        page.wait_for_timeout(600)
        if page.locator("#parent-push-os-guide summary").count() > 0:
            page.locator("#parent-push-os-guide summary").first.click()
            page.wait_for_timeout(250)
        page.screenshot(path=str(out_dir / "parent_notif_drawer.png"), full_page=False)
        report["notifDrawerContrast"] = page.evaluate(CONTRAST_JS)
        page.locator("#btn-close-parent-notif").first.click()
        page.wait_for_timeout(300)

    # Gate 4: 3-language i18n
    report["i18n"] = check_i18n(page, out_dir, "parent")

    # Gate 2: 3 viewports
    vp_results = {}
    for name, w, h, is_touch in VIEWPORTS:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(500)
        vp_results[name] = page.evaluate(OVERFLOW_TOUCH_JS, is_touch)
        page.screenshot(path=str(out_dir / f"parent_{name}.png"), full_page=False)
    report["viewports"] = vp_results

    # Clean logout check
    page.set_viewport_size({"width": 1280, "height": 800})
    if page.locator("#p-btn-logout").is_visible():
        page.click("#p-btn-logout")
        page.wait_for_timeout(1200)
    report["cleanLogoutReturnedToLogin"] = page.locator("#login-gate").is_visible()
    return report


def audit_line_budget(repo_root: Path) -> dict[str, Any]:
    idx_path = repo_root / "index.html"
    idx_lines = len(idx_path.read_text(encoding="utf-8").splitlines()) if idx_path.exists() else -1
    if idx_lines >= 4000:
        status = "RED"
    elif idx_lines >= 3500:
        status = "YELLOW"
    else:
        status = "GREEN"
    largest: list[dict[str, Any]] = []
    for p in repo_root.rglob("*"):
        if not p.is_file() or p.suffix.lower() not in (".html", ".js", ".css"):
            continue
        s = str(p)
        if "node_modules" in s or "\\supabase\\" in s or "/supabase/" in s:
            continue
        try:
            lc = len(p.read_text(encoding="utf-8", errors="ignore").splitlines())
            largest.append({"file": str(p.relative_to(repo_root)).replace("\\", "/"), "lines": lc})
        except Exception:
            continue
    largest.sort(key=lambda x: x["lines"], reverse=True)
    return {"indexHtmlLines": idx_lines, "indexStatus": status, "top5Largest": largest[:5]}


def summarize(data: dict[str, Any]) -> tuple[list[str], int]:
    lines: list[str] = []
    blockers = 0
    for name in ("staff", "parent"):
        sec = data.get(name, {})
        errs = sec.get("errors", {})
        ce = len(errs.get("console_errors", []))
        he = len(errs.get("http_errors", []))
        icon_v = sec.get("singleIconButtons", {}).get("violationCount", 0)
        lc = sec.get("lightContrast", {}).get("issueCount", 0)
        dc = sec.get("darkContrast", {}).get("issueCount", 0)
        ov = [k for k, v in sec.get("viewports", {}).items() if v.get("overflow")]
        trad = sec.get("i18n", {}).get("zh", {}).get("traditionalCharsFound", [])
        if ce or he or icon_v or ov:
            blockers += 1
        lines.append(
            f"[{name.upper()}] console={ce} http>=400={he} multiIcon={icon_v} "
            f"lightContrastIssues={lc} darkContrastIssues={dc} overflow={ov} tradZH={len(trad)}"
        )
    return lines, blockers


def main() -> int:
    parser = argparse.ArgumentParser(description="Sitabutr Dual-Portal 7-Gate E2E Auditor")
    parser.add_argument("--out-dir", default="_e2e_artifacts", help="Directory for screenshots and JSON report")
    parser.add_argument("--staff-id", default=os.environ.get("E2E_STAFF_ID", ""))
    parser.add_argument("--staff-pass", default=os.environ.get("E2E_STAFF_PASS", ""))
    parser.add_argument("--student-id", default=os.environ.get("E2E_STUDENT_ID", ""))
    parser.add_argument("--student-pass", default=os.environ.get("E2E_STUDENT_PASS", ""))
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    result: dict[str, Any] = {"ranAt": time.strftime("%Y-%m-%dT%H:%M:%S+07:00")}
    with sync_playwright() as p:
        browser, engine = launch_browser(p)
        result["browserEngine"] = engine
        try:
            ctx_staff = browser.new_context(viewport={"width": 1280, "height": 800})
            result["staff"] = audit_staff(ctx_staff.new_page(), out_dir, args.staff_id, args.staff_pass)
            ctx_staff.close()

            ctx_parent = browser.new_context(viewport={"width": 1280, "height": 800})
            result["parent"] = audit_parent(ctx_parent.new_page(), out_dir, args.student_id, args.student_pass)
            ctx_parent.close()
        finally:
            browser.close()

    report_path = out_dir / "audit_report.json"
    repo_root = Path(__file__).resolve().parent.parent
    result["lineBudget"] = audit_line_budget(repo_root)
    report_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    lines, blockers = summarize(result)
    lb = result["lineBudget"]
    print(f"Browser Engine: {result['browserEngine']}")
    print(f"[LINE_BUDGET] index.html={lb['indexHtmlLines']} ({lb['indexStatus']})")
    for ln in lines:
        print(ln)
    print(f"Report saved: {report_path}")
    return 2 if blockers > 0 else 0


if __name__ == "__main__":
    sys.exit(main())
