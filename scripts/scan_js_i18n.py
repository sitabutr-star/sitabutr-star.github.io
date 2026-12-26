#!/usr/bin/env python3
"""
Deep JS-layer i18n scanner for Sitabutr Bamrung (Staff + Parent portals).

Scans all .js files (excluding vendor libs and supabase edge functions) for:
  - Unique pure Thai UI strings
  - Thai template literals (`...${x}...`)
  - Native alert() / confirm() / prompt() calls with Thai
  - Swal.fire() calls
  - showToast() / showParentToast() calls with Thai
  - Chart.js (`new Chart(...)`) canvas instances
  - Top 10 JS files by unique Thai string count
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

THAI_RE = re.compile(r"[\u0E00-\u0E7F]")
STR_RE = re.compile(r'''(?:"([^"\\\r\n]{2,160})"|'([^'\\\r\n]{2,160})'|`([^`\\\r\n]{2,160})`)''')
SKIP_NAMES = {"i18n-engine.js"}


def scan_repo(root: Path) -> dict:
    js_files = [
        p for p in root.rglob("*.js")
        if p.is_file()
        and "node_modules" not in str(p)
        and "\\supabase\\" not in str(p)
        and "/supabase/" not in str(p)
        and "chart.umd" not in p.name
        and "face-api" not in p.name
        and p.name not in SKIP_NAMES
    ]

    alerts = 0
    swals = 0
    toasts = 0
    charts = 0
    template_literals = 0
    unique_strings: set[str] = set()
    per_file: list[dict] = []

    for p in js_files:
        txt = p.read_text(encoding="utf-8", errors="ignore")
        clean = re.sub(r"//[^\n]*", "", txt)
        alerts += len(re.findall(r"\b(?:alert|confirm|prompt)\s*\([^\r\n)]*[\u0E00-\u0E7F]", clean))
        swals += len(re.findall(r"Swal\.fire\s*\(", clean))
        toasts += len(re.findall(r"(?:showToast|showParentToast)\s*\([^\r\n)]*[\u0E00-\u0E7F]", clean))
        charts += len(re.findall(r"new\s+Chart\s*\(", clean))

        f_set: set[str] = set()
        for m in STR_RE.finditer(clean):
            s = (m.group(1) or m.group(2) or m.group(3) or "").strip()
            if not THAI_RE.search(s):
                continue
            if "${" in s:
                template_literals += 1
                continue
            if "<" in s or "http" in s:
                continue
            f_set.add(s)
            unique_strings.add(s)

        if f_set:
            per_file.append({
                "file": str(p.relative_to(root)).replace("\\", "/"),
                "uniqueThaiStrings": len(f_set),
            })

    per_file.sort(key=lambda x: x["uniqueThaiStrings"], reverse=True)
    return {
        "jsFilesScanned": len(js_files),
        "uniqueThaiStrings": len(unique_strings),
        "thaiTemplateLiterals": template_literals,
        "nativeAlertConfirmPromptThai": alerts,
        "swalFireCalls": swals,
        "toastCallsThai": toasts,
        "chartJsInstances": charts,
        "top10Files": per_file[:10],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Deep JS-layer i18n scanner")
    parser.add_argument("--out", default="_e2e_artifacts/js_i18n_scan.json")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    result = scan_repo(repo_root)
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"JS_FILES={result['jsFilesScanned']} UNIQUE_THAI={result['uniqueThaiStrings']} "
        f"TEMPLATES={result['thaiTemplateLiterals']} ALERT_CONFIRM_PROMPT={result['nativeAlertConfirmPromptThai']} "
        f"SWAL={result['swalFireCalls']} TOAST={result['toastCallsThai']} CHARTS={result['chartJsInstances']}"
    )
    print(f"Scan saved: {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
