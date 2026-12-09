import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token, x-gas-sync-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
};

const LEGACY_SHEETS = {
  schedule: { label: "ระบบจัดตารางสอน", spreadsheetId: "1acV-apH1nt9wIFI3321MUc9TKT03b68vO9V8NmYWXdE", range: "A1:I2000" },
  duty: { label: "ระบบบันทึกเวรประจำวัน", spreadsheetId: "13e79xb-16JrRhtq4ioKxh4pp1n06SaFbGSwSMj7GX78", range: "A1:M2000" },
  nurse: { label: "ระบบห้องพยาบาล", spreadsheetId: "1qKkgGwxQJ1LhWQl_xG7aopoH3PfJJedgI2d7wTG1s0I", range: "A1:P2000" },
  exam: { label: "ระบบสอบ Online", spreadsheetId: "", range: "A1:L2000" },
} as const;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function getSupabase() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function authorizeAdminOrSecret(req: Request, sb: ReturnType<typeof getSupabase>): Promise<{ ok: boolean; actor: string }> {
  const syncSecret = req.headers.get("x-gas-sync-secret") || "";
  const expectedSecret = Deno.env.get("GAS_SYNC_SECRET") || "";
  if (expectedSecret && syncSecret && syncSecret === expectedSecret) {
    return { ok: true, actor: "gas-sync-secret" };
  }
  const token = req.headers.get("x-sitabutr-token") || "";
  if (!token) return { ok: false, actor: "" };
  const tokenHash = await sha256Hex(token);
  const { data: sess } = await sb
    .from("portal_sessions")
    .select("user_id, is_admin, expires_at")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();
  if (!sess) return { ok: false, actor: "" };
  if (sess.expires_at && new Date(sess.expires_at).getTime() < Date.now()) return { ok: false, actor: "" };
  if (!sess.is_admin) {
    const { data: ov } = await sb
      .from("portal_user_role_overrides")
      .select("is_system_admin")
      .eq("user_id", sess.user_id)
      .maybeSingle();
    if (!ov?.is_system_admin) return { ok: false, actor: "" };
  }
  return { ok: true, actor: String(sess.user_id || "admin") };
}

async function buildLegacyTeacherMap(sb: ReturnType<typeof getSupabase>): Promise<Map<string, string>> {
  const { data, error } = await sb.from("teachers").select("teacher_id, extra_json");
  if (error) throw error;
  const map = new Map<string, string>();
  for (const t of data || []) {
    const tid = String(t.teacher_id || "").trim();
    if (!tid) continue;
    map.set(tid.toLowerCase(), tid);
    const extra = (t.extra_json || {}) as Record<string, unknown>;
    const legacy = String(extra.legacy_id || "").trim();
    if (legacy) {
      map.set(legacy.toLowerCase(), tid);
      if (/^\d+$/.test(legacy)) {
        map.set(legacy.padStart(5, "0").toLowerCase(), tid);
        map.set(String(parseInt(legacy, 10)).toLowerCase(), tid);
      }
    }
  }
  return map;
}

function resolveTeacherId(rawId: unknown, map: Map<string, string>): string {
  const raw = String(rawId || "").trim();
  if (!raw) return "";
  const hit = map.get(raw.toLowerCase());
  if (hit) return hit;
  if (/^\d+$/.test(raw)) {
    const padded = raw.padStart(5, "0").toLowerCase();
    const unpadded = String(parseInt(raw, 10)).toLowerCase();
    return map.get(padded) || map.get(unpadded) || raw;
  }
  return raw;
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToDer(pem: string): ArrayBuffer {
  const b64 = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function getGoogleReadOnlyToken(saJsonRaw: string): Promise<string> {
  const sa = JSON.parse(saJsonRaw) as { client_email: string; private_key: string; token_uri?: string };
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
      aud: sa.token_uri || "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    }),
  );
  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(signingInput)),
  );
  const jwt = `${signingInput}.${base64UrlEncode(sig)}`;
  const resp = await fetch(sa.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  const tok = await resp.json();
  if (!resp.ok || !tok.access_token) {
    throw new Error(`Google OAuth failed: ${tok.error_description || tok.error || resp.status}`);
  }
  return String(tok.access_token);
}

function extractPhotoUrl(rawCell: unknown): string {
  const s = String(rawCell || "").trim();
  if (!s) return "";
  let url = s;
  const imgFormula = s.match(/^=IMAGE\(\s*"([^"]+)"/i);
  if (imgFormula && imgFormula[1]) url = imgFormula[1].trim();
  if (!/^https?:\/\//i.test(url)) return "";
  const m1 = url.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
  const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  const driveId = (m1 && m1[1]) || (m2 && m2[1]) || "";
  return driveId ? `https://lh3.googleusercontent.com/d/${driveId}` : url;
}

async function fetchSheetValues(spreadsheetId: string, range: string, accessToken: string): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?valueRenderOption=FORMULA`;
  const resp = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error?.message || `Sheets API HTTP ${resp.status}`);
  return Array.isArray(data.values) ? data.values : [];
}

async function upsertSystemSnapshot(
  sb: ReturnType<typeof getSupabase>,
  system: string,
  rows: Array<Record<string, unknown>>,
  teacherMap: Map<string, string>,
): Promise<number> {
  if (!rows.length) return 0;
  const nowIso = new Date().toISOString();

  if (system === "schedule") {
    const mapped = rows
      .filter((r) => (r.subject || r.subject_name) && r.room)
      .map((r) => ({
        academic_year: String(r.academicYear || r.academic_year || "2569"),
        academic_term: String(r.academicTerm || r.academic_term || "1"),
        subject_code: String(r.subjectCode || r.subject_code || "").trim(),
        subject_name: String(r.subject || r.subject_name || "").trim(),
        teacher_name: String(r.teacher || r.teacher_name || "").trim(),
        periods: Math.max(1, Number(r.periods || r.periods_per_week || 1)),
        room: String(r.room || "").trim(),
        group_id: String(r.groupId || r.group_id || "").trim(),
        consecutive: Math.max(1, Number(r.consecutive || 1)),
        fixed_day: String(r.fixedDay || r.fixed_day || "").trim(),
        fixed_period: r.fixedPeriod ? String(r.fixedPeriod).trim() : null,
        updated_at: nowIso,
      }));
    if (mapped.length > 0) {
      const year = mapped[0].academic_year;
      const term = mapped[0].academic_term;
      const { error: delErr } = await sb
        .from("schedule_workloads")
        .delete()
        .eq("academic_year", year)
        .eq("academic_term", term);
      if (delErr) throw delErr;
      const { error: insErr } = await sb.from("schedule_workloads").insert(mapped);
      if (insErr) throw insErr;

      const dedup = new Map<string, Record<string, unknown>>();
      for (const m of mapped) {
        dedup.set(`${m.room}|${m.subject_code}|${m.subject_name}`, {
          room: m.room,
          subject_code: m.subject_code,
          subject_name: m.subject_name,
          teacher_name: m.teacher_name,
          periods_per_week: m.periods,
          academic_year: m.academic_year,
        });
      }
      const { error: rsErr } = await sb
        .from("room_subjects")
        .upsert(Array.from(dedup.values()), { onConflict: "room,subject_code,subject_name" });
      if (rsErr) throw rsErr;
    }
    return mapped.length;
  }

  if (system === "duty") {
    const mapped = rows
      .filter((r) => r.id || r.logId)
      .map((r) => {
        const photoUrl = extractPhotoUrl(r.photoUrl || r.Photo_URL || r.photo_url || r.image || r["รูปภาพ"]);
        const rawObj = { ...r, photoUrl };
        return {
          id: String(r.id || r.logId),
          duty_date: String(r.dutyDate || r.duty_date || ""),
          duty_type: String(r.dutyShift || r.duty_type || ""),
          location: String(r.dutyLocation || r.location || ""),
          staff_id: resolveTeacherId(r.staffId || r.staff_id, teacherMap),
          staff_name: String(r.staffName || r.staff_name || ""),
          position: String(r.department || r.position || ""),
          duty_time: String(r.checkInTime || r.duty_time || ""),
          status: String(r.status || "มาปฏิบัติหน้าที่"),
          note: String(r.notes || r.note || ""),
          photo_url: photoUrl,
          raw_json: rawObj,
        };
      });
    if (mapped.length > 0) {
      const { error } = await sb.from("duty_logs").upsert(mapped, { onConflict: "id" });
      if (error) throw error;
    }
    return mapped.length;
  }

  if (system === "nurse") {
    const mapped = rows
      .filter((r) => r.id || r.visitId)
      .map((r) => ({
        id: String(r.id || r.visitId),
        visit_date: String(r.visitDate || r.visit_date || ""),
        visit_time: String(r.visitTime || r.visit_time || ""),
        student_id: String(r.studentId || r.student_id || ""),
        student_name: String(r.studentName || r.student_name || ""),
        room: String(r.room || ""),
        symptoms: String(r.symptoms || ""),
        treatment: String(r.treatment || ""),
        medicine: String(r.medicine || ""),
        note: String(r.note || ""),
        raw_json: r,
      }));
    if (mapped.length > 0) {
      const { error } = await sb.from("nurse_infirmary_visits").upsert(mapped, { onConflict: "id" });
      if (error) throw error;
    }
    return mapped.length;
  }

  if (system === "exam") {
    const mapped = rows
      .filter((r) => r.exam_id || r.ExamID)
      .map((r) => ({
        exam_id: String(r.exam_id || r.ExamID),
        exam_name: String(r.exam_name || r.ExamName || ""),
        teacher_id: resolveTeacherId(r.teacher_id || r.TeacherID, teacherMap),
        teacher_name: String(r.teacher_name || r.TeacherName || ""),
        subject_id: String(r.subject_id || r.SubjectID || ""),
        rooms: String(r.rooms || r.Rooms || ""),
        questions_json: r.questions_json || r.QuestionsJSON || [],
        updated_at: nowIso,
      }));
    if (mapped.length > 0) {
      const { error } = await sb.from("exams").upsert(mapped, { onConflict: "exam_id" });
      if (error) throw error;
    }
    return mapped.length;
  }

  throw new Error(`Unsupported sync system: ${system}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed" }, 405);

  try {
    const sb = getSupabase();
    const auth = await authorizeAdminOrSecret(req, sb);
    if (!auth.ok) {
      return json({ success: false, error: "Unauthorized: Admin token or sync secret required" }, 401);
    }

    const body = await req.json();
    const action = String(body?.action || "getSyncStatus");

    if (action === "getSyncStatus") {
      const { data: runs, error } = await sb
        .from("gas_sync_runs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;

      const latestBySystem: Record<string, unknown> = {};
      for (const r of runs || []) {
        if (!latestBySystem[r.system_key]) latestBySystem[r.system_key] = r;
      }
      return json({
        success: true,
        hasGoogleServiceAccount: Boolean(Deno.env.get("GOOGLE_SA_JSON")),
        systems: LEGACY_SHEETS,
        latestBySystem,
        recentRuns: (runs || []).slice(0, 12),
      });
    }

    if (action === "syncSnapshot") {
      const system = String(body?.system || "").trim().toLowerCase();
      const rows = Array.isArray(body?.rows) ? (body.rows as Array<Record<string, unknown>>) : [];
      const sourceMode = String(body?.sourceMode || "admin_snapshot");
      const teacherMap = await buildLegacyTeacherMap(sb);
      const count = await upsertSystemSnapshot(sb, system, rows, teacherMap);

      await sb.from("gas_sync_runs").insert({
        system_key: system,
        source_mode: sourceMode,
        rows_upserted: count,
        status: "success",
        details: { actor: auth.actor, oneWay: "GAS_TO_SUPABASE" },
      });

      return json({
        success: true,
        system,
        rowsUpserted: count,
        message: `ซิงค์ข้อมูลทางเดียวเข้า ${system} สำเร็จ (${count} รายการ)`,
      });
    }

    if (action === "syncFromSheets") {
      const saJsonRaw = Deno.env.get("GOOGLE_SA_JSON") || "";
      if (!saJsonRaw) {
        return json({
          success: false,
          needsCredentials: true,
          message: "ยังไม่ได้ตั้งค่า GOOGLE_SA_JSON (Service Account Read-Only) ใน Supabase Secrets สามารถอัปโหลด/ซิงค์ด้วยไฟล์ CSV ผ่าน scripts/sync_gas_sheets.py ได้ทันที",
        });
      }
      const targetSystems = Array.isArray(body?.systems)
        ? (body.systems as string[])
        : ["schedule", "duty", "nurse"];
      const accessToken = await getGoogleReadOnlyToken(saJsonRaw);
      const teacherMap = await buildLegacyTeacherMap(sb);
      const summary: Record<string, unknown> = {};

      for (const sysKey of targetSystems) {
        const cfg = LEGACY_SHEETS[sysKey as keyof typeof LEGACY_SHEETS];
        if (!cfg || !cfg.spreadsheetId) {
          summary[sysKey] = { skipped: true, reason: "No spreadsheetId configured" };
          continue;
        }
        const rawValues = await fetchSheetValues(cfg.spreadsheetId, cfg.range, accessToken);
        const [headers = [], ...dataRows] = rawValues;
        const objects = dataRows.map((row) => {
          const obj: Record<string, unknown> = {};
          headers.forEach((h, idx) => {
            obj[String(h || `col_${idx}`).trim()] = row[idx] ?? "";
          });
          return obj;
        });
        const upserted = await upsertSystemSnapshot(sb, sysKey, objects, teacherMap);
        await sb.from("gas_sync_runs").insert({
          system_key: sysKey,
          source_mode: "sheets_api_readonly",
          rows_upserted: upserted,
          status: "success",
          details: { actor: auth.actor, spreadsheetId: cfg.spreadsheetId },
        });
        summary[sysKey] = { rowsRead: objects.length, rowsUpserted: upserted };
      }

      return json({ success: true, summary, message: "ซิงค์ข้อมูลจาก Google Sheets สำเร็จ" });
    }

    return json({ success: false, error: `Unknown gas-sync action: ${action}` }, 400);
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ success: false, error: msg }, 500);
  }
});
