"""Read-only CSV importer for Sitabutr Bamrung Google Sheets -> Supabase.

Usage:
  1. Export Students/Teachers/Exams/QuestionBank/Reports from Google Sheets as CSV (read-only).
  2. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment (never commit secrets).
  3. Run: python -X utf8 scripts/import_sheets_csv.py --students path/to/students.csv --teachers path/to/teachers.csv
"""
import argparse
import csv
import json
import os
import urllib.request


def post_rest(table: str, rows: list[dict], on_conflict: str, url: str, key: str) -> None:
    if not rows:
        return
    endpoint = f"{url.rstrip('/')}/rest/v1/{table}?on_conflict={on_conflict}"
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(rows, ensure_ascii=False).encode("utf-8"),
        method="POST",
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=minimal",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        if resp.status not in (200, 201, 204):
            raise RuntimeError(f"Failed upsert {table}: HTTP {resp.status}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--students", help="Path to Students CSV")
    parser.add_argument("--teachers", help="Path to Teachers CSV")
    args = parser.parse_args()

    url = os.environ.get("SUPABASE_URL", "").strip()
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key:
        raise SystemExit("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars first.")

    if args.students:
        rows = []
        with open(args.students, "r", encoding="utf-8-sig", newline="") as f:
            reader = csv.reader(f)
            next(reader, None)
            for idx, r in enumerate(reader, start=1):
                if len(r) < 7 or not r[3].strip():
                    continue
                rows.append({
                    "seq_no": int(r[0]) if r[0].strip().isdigit() else idx,
                    "room": r[1].strip().lstrip("'"),
                    "seat_no": r[2].strip(),
                    "student_id": r[3].strip().lstrip("'"),
                    "prefix": r[4].strip(),
                    "first_name": r[5].strip(),
                    "last_name": r[6].strip(),
                })
        post_rest("students", rows, "student_id", url, key)
        print(f"Imported {len(rows)} students")

    if args.teachers:
        rows = []
        with open(args.teachers, "r", encoding="utf-8-sig", newline="") as f:
            reader = csv.reader(f)
            next(reader, None)
            for idx, r in enumerate(reader, start=1):
                if len(r) < 6 or not r[1].strip():
                    continue
                phone = r[5].strip().lstrip("'")
                if len(phone) == 9 and phone.isdigit():
                    phone = "0" + phone
                rows.append({
                    "seq_no": int(r[0]) if r[0].strip().isdigit() else idx,
                    "teacher_id": r[1].strip().lstrip("'"),
                    "prefix": r[2].strip(),
                    "first_name": r[3].strip(),
                    "last_name": r[4].strip(),
                    "phone": phone,
                    "source": "csv",
                })
        post_rest("teachers", rows, "teacher_id", url, key)
        print(f"Imported {len(rows)} teachers")


if __name__ == "__main__":
    main()
