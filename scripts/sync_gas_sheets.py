"""One-way read-only sync helper: Legacy Google Sheets CSV/JSON -> Supabase gas-sync-api.

Zero-Touch GAS: reads exported CSV/JSON files from the 4 active GAS spreadsheets
(จัดตารางสอน, เวรประจำวัน, ห้องพยาบาล, สอบ online) and pushes idempotent snapshots
one-way to Supabase `gas-sync-api` using GAS_SYNC_SECRET (never modifies GAS).

Usage:
  set GAS_SYNC_SECRET=...
  python -X utf8 scripts/sync_gas_sheets.py --system schedule --csv path/to/workload.csv
"""
import argparse
import csv
import json
import os
import urllib.request

DEFAULT_ENDPOINT = "https://gpnbwowqvbwevxcooqte.supabase.co/functions/v1/gas-sync-api"


def load_rows_from_csv(path: str) -> list[dict]:
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        return [dict(r) for r in reader]


def load_rows_from_json(path: str) -> list[dict]:
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, list):
        return data
    if isinstance(data, dict) and isinstance(data.get("rows"), list):
        return data["rows"]
    raise ValueError("JSON must be a list of objects or { rows: [...] }")


def push_snapshot(endpoint: str, secret: str, system: str, rows: list[dict], source_mode: str) -> dict:
    payload = json.dumps(
        {
            "action": "syncSnapshot",
            "system": system,
            "sourceMode": source_mode,
            "rows": rows,
        },
        ensure_ascii=False,
    ).encode("utf-8")
    req = urllib.request.Request(
        endpoint,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "x-gas-sync-secret": secret,
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="One-way sync from legacy GAS exports to Supabase")
    parser.add_argument("--system", required=True, choices=["schedule", "duty", "nurse", "exam"])
    parser.add_argument("--csv", help="Path to exported CSV file")
    parser.add_argument("--json", dest="json_path", help="Path to exported JSON file")
    parser.add_argument("--endpoint", default=os.environ.get("GAS_SYNC_ENDPOINT", DEFAULT_ENDPOINT))
    args = parser.parse_args()

    secret = os.environ.get("GAS_SYNC_SECRET", "").strip()
    if not secret:
        raise SystemExit("Set GAS_SYNC_SECRET environment variable first.")

    if args.csv:
        rows = load_rows_from_csv(args.csv)
        mode = "cli_csv"
    elif args.json_path:
        rows = load_rows_from_json(args.json_path)
        mode = "cli_json"
    else:
        raise SystemExit("Provide either --csv or --json")

    res = push_snapshot(args.endpoint, secret, args.system, rows, mode)
    print(json.dumps(res, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
