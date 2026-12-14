import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

async function notifyStaffScan(
  sb: ReturnType<typeof createClient>,
  row: {
    person_id: string;
    person_name: string;
    log_date: string;
    log_time: string;
    direction: string;
    status: string;
    method: string;
  },
) {
  try {
    const pid = String(row.person_id || "").trim();
    if (!pid) return;

    const status = String(row.status || "");
    const dir = String(row.direction || "IN").toUpperCase();
    let title = "✅ บันทึกเวลาเข้างานสำเร็จ";
    if (status.includes("มาสาย")) title = "⚠️ บันทึกเวลาเข้างาน (มาสาย)";
    else if (status.includes("ออกก่อน")) title = "⚠️ บันทึกเวลาออกงาน (ออกก่อนเวลา)";
    else if (status.includes("นอกวันปกติ") || status.includes("OT")) title = "🕒 ปฏิบัติงานนอกวันปกติ (OT)";
    else if (dir === "OUT" || status.includes("ออกงาน")) title = "✅ บันทึกเวลาออกงานสำเร็จ";

    const timeShort = String(row.log_time || "").slice(0, 5);
    const body = `${row.person_name || pid} • ${timeShort} น. (${status || dir})`;

    await sb.from("staff_notifications").insert({
      user_id: pid,
      title,
      body,
      category: "attendance",
      payload_json: {
        log_date: row.log_date,
        log_time: row.log_time,
        direction: dir,
        status,
        method: row.method,
        url: "./#work-attendance",
      },
    });

    const pubKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const privKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:twotopcake@gmail.com";
    if (!pubKey || !privKey) return;

    const { data: subs } = await sb
      .from("staff_push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .ilike("user_id", pid)
      .eq("is_active", true);
    if (!subs || subs.length === 0) return;

    webpush.setVapidDetails(subject, pubKey, privKey);
    const payload = JSON.stringify({
      title,
      body,
      url: "./#work-attendance",
      tag: `scan-${pid}-${row.log_date}-${dir}`,
    });

    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: String(s.endpoint),
              keys: { p256dh: String(s.p256dh), auth: String(s.auth) },
            },
            payload,
          );
        } catch (err) {
          const code = Number((err as { statusCode?: number })?.statusCode || 0);
          if (code === 404 || code === 410) {
            await sb
              .from("staff_push_subscriptions")
              .update({ is_active: false, updated_at: new Date().toISOString() })
              .eq("id", s.id);
          }
        }
      }),
    );
  } catch (err) {
    console.error("notifyStaffScan error:", err);
  }
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
};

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

function getThaiTime() {
  const bkk = new Date(Date.now() + 7 * 3600 * 1000);
  const dd = String(bkk.getUTCDate()).padStart(2, "0");
  const mm = String(bkk.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = bkk.getUTCFullYear();
  const thaiY = yyyy + 543;
  const isoDate = `${yyyy}-${mm}-${dd}`;
  const timeStr = bkk.toISOString().slice(11, 19);
  return {
    timestamp: Date.now(),
    dateStr: `${dd}/${mm}/${yyyy}`,
    thaiDateStr: `${dd}/${mm}/${thaiY}`,
    isoDate,
    timeStr,
    isoStr: `${isoDate}T${timeStr}.000+07:00`,
    source: "เวลามาตรฐานประเทศไทย (Supabase GMT+7)",
  };
}

function toIsoDate(s: string): string {
  const str = String(s || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) {
    let y = parseInt(m[3], 10);
    if (y > 2400) y -= 543;
    return `${y}-${m[2]}-${m[1]}`;
  }
  return getThaiTime().isoDate;
}

const DEFAULT_SCHEDULE = {
  global: {
    workDays: ["MON", "TUE", "WED", "THU", "FRI"],
    workInStart: "07:00",
    workInEnd: "08:00",
    workOutStart: "16:30",
    lateTime: "08:15",
    dayTimes: {},
  },
  student: {
    workDays: ["MON", "TUE", "WED", "THU", "FRI"],
    workInStart: "06:30",
    workInEnd: "08:00",
    workOutStart: "15:30",
    lateTime: "08:15",
    dayTimes: {},
  },
  individuals: {},
  customHolidays: [],
};

function isSchoolStaff(row: Record<string, unknown>): boolean {
  const tid = String(row.teacher_id || "").trim().toUpperCase();
  const dept = String(row.staff_type || "").trim();
  if (/^(OCA|FD|K\d)/i.test(tid)) return false;
  if (/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept)) return false;
  return true;
}

async function getCentralAcademicTerms(sb: ReturnType<typeof createClient>) {
  const bkk = new Date(Date.now() + 7 * 3600 * 1000);
  const gYear = bkk.getUTCMonth() >= 4 ? bkk.getUTCFullYear() : bkk.getUTCFullYear() - 1;
  const thaiYear = gYear + 543;
  const fallback = {
    academicYear: String(thaiYear),
    term1Start: `${gYear}-05-16`,
    term1End: `${gYear}-10-10`,
    term2Start: `${gYear}-11-01`,
    term2End: `${gYear + 1}-03-31`,
  };
  try {
    const { data } = await sb
      .from("duty_settings")
      .select("value")
      .eq("key", "documents_school_terms_v1")
      .maybeSingle();
    if (data?.value) {
      const parsed = JSON.parse(String(data.value)) as Record<string, unknown>;
      const t1s = String(parsed.term1Start || parsed.t1Start || fallback.term1Start).slice(0, 10);
      const t1e = String(parsed.term1End || parsed.t1End || fallback.term1End).slice(0, 10);
      const t2s = String(parsed.term2Start || parsed.t2Start || fallback.term2Start).slice(0, 10);
      const t2e = String(parsed.term2End || parsed.t2End || fallback.term2End).slice(0, 10);
      const yr = String(parsed.academicYear || parsed.year || fallback.academicYear);
      const retDate = new Date(Math.min(Date.now() - 365 * 86400 * 1000, new Date(t1s).getTime() || Date.now())).toISOString().slice(0, 10);
      return { academicYear: yr, term1Start: t1s, term1End: t1e, term2Start: t2s, term2End: t2e, retentionStartDate: retDate };
    }
  } catch (_) {}
  const retDate = new Date(Date.now() - 365 * 86400 * 1000).toISOString().slice(0, 10);
  return { ...fallback, retentionStartDate: retDate < fallback.term1Start ? retDate : fallback.term1Start };
}

function classifyPersonGroup(personType: unknown, roomOrDept: unknown, personId: unknown): "STUDENT" | "STAFF" {
  const pt = String(personType || "").trim();
  const rm = String(roomOrDept || "").trim();
  const pid = String(personId || "").trim().toUpperCase();
  if (/^(STUDENT|นักเรียน)$/i.test(pt)) return "STUDENT";
  if (/^(เตรียม|อ\.|ป\.|ม\.)/.test(pt) || /^(เตรียม|อ\.|ป\.|ม\.)/.test(rm)) return "STUDENT";
  if (/^(SB|SBS)/i.test(pid)) return "STAFF";
  if (/ครู|บุคลากร|ผู้บริหาร|เจ้าหน้าที่|PERSONNEL/i.test(pt)) return "STAFF";
  return /^\d{4,6}$/.test(pid) ? "STUDENT" : "STAFF";
}

function resolveAcademicTermForDate(
  isoDate: string,
  terms: { academicYear: string; term1Start: string; term1End: string; term2Start: string; term2End: string },
) {
  if (isoDate >= terms.term1Start && isoDate <= terms.term1End) {
    return { academicYear: terms.academicYear, termLabel: `ภาคเรียนที่ 1/${terms.academicYear}` };
  }
  if (isoDate >= terms.term2Start && isoDate <= terms.term2End) {
    return { academicYear: terms.academicYear, termLabel: `ภาคเรียนที่ 2/${terms.academicYear}` };
  }
  return { academicYear: terms.academicYear, termLabel: `นอกภาคเรียน/${terms.academicYear}` };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const args = Array.isArray(body?.args) ? body.args : [];
    const sb = getSupabase();
    const respond = (result: unknown) => json({ ok: true, result });

    switch (action) {
      case "testConnection":
        return respond("Connected to Supabase Edge Function work-attendance-api");

      case "getWebAppUrl":
        return respond("./index.html");

      case "getThaiNavyStandardTime":
        return respond(getThaiTime());

      case "getThaiPublicHolidays":
        return respond([]);

      case "getWorkScheduleSettings": {
        const { data } = await sb
          .from("work_schedule_settings")
          .select("value_json")
          .eq("key", "WORK_SCHEDULE_SETTINGS")
          .maybeSingle();
        const saved = (data?.value_json || {}) as Record<string, unknown>;
        return respond({
          global: { ...DEFAULT_SCHEDULE.global, ...((saved.global || {}) as Record<string, unknown>) },
          student: { ...DEFAULT_SCHEDULE.student, ...((saved.student || {}) as Record<string, unknown>) },
          individuals: saved.individuals || {},
          customHolidays: Array.isArray(saved.customHolidays) ? saved.customHolidays : [],
        });
      }

      case "saveWorkScheduleSettings": {
        const settings = (args[0] || DEFAULT_SCHEDULE) as Record<string, unknown>;
        const { error } = await sb
          .from("work_schedule_settings")
          .upsert({ key: "WORK_SCHEDULE_SETTINGS", value_json: settings, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getPersonnelList": {
        const { data, error } = await sb.from("teachers").select("*").order("seq_no");
        if (error) throw error;
        return respond(
          (data || []).filter((t) => isSchoolStaff(t as Record<string, unknown>)).map((t) => ({
            studentId: String(t.teacher_id || ""),
            fullName: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            classRoom: String(t.position || t.staff_type || "บุคลากร"),
            rfidUid: String(t.card_id || ""),
          })),
        );
      }

      case "getAllStudentsWithFaceStatus": {
        const [{ data: students }, { data: teachers }, { data: faces }] = await Promise.all([
          sb.from("students").select("student_id, prefix, first_name, last_name, room, card_number, extra_json").order("room").order("seat_no"),
          sb.from("teachers").select("teacher_id, staff_type, prefix, first_name, last_name, position, card_id, extra_json").order("seq_no"),
          sb.from("face_vectors").select("person_id, descriptor_json, photo_url, updated_at"),
        ]);
        const fMap: Record<string, Record<string, unknown>> = {};
        for (const f of faces || []) fMap[String(f.person_id)] = f;
        const out: unknown[] = [];
        for (const s of students || []) {
          const id = String(s.student_id || "").trim();
          const f = fMap[id];
          const ex = (s.extra_json || {}) as Record<string, unknown>;
          out.push({
            studentId: id,
            fullName: `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim(),
            firstName: s.first_name || "",
            lastName: s.last_name || "",
            classRoom: s.room || "",
            rfidUid: s.card_number || "",
            idCardPhotoUrl: String(ex.photoUrl || ""),
            hasFace: Boolean(f && Array.isArray(f.descriptor_json) && (f.descriptor_json as unknown[]).length > 0),
            photoUrl: String(f?.photo_url || ""),
            faceRegDate: f?.updated_at ? String(f.updated_at).slice(0, 10) : "",
            userType: "STUDENT",
          });
        }
        for (const t of (teachers || []).filter((r) => isSchoolStaff(r as Record<string, unknown>))) {
          const id = String(t.teacher_id || "").trim();
          const f = fMap[id];
          const ex = (t.extra_json || {}) as Record<string, unknown>;
          out.push({
            studentId: id,
            fullName: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            firstName: t.first_name || "",
            lastName: t.last_name || "",
            classRoom: t.position || "บุคลากร",
            rfidUid: t.card_id || "",
            idCardPhotoUrl: String(ex.photoUrl || ""),
            hasFace: Boolean(f && Array.isArray(f.descriptor_json) && (f.descriptor_json as unknown[]).length > 0),
            photoUrl: String(f?.photo_url || ""),
            faceRegDate: f?.updated_at ? String(f.updated_at).slice(0, 10) : "",
            userType: "PERSONNEL",
          });
        }
        return respond(out);
      }

      case "getRegisteredFaceVectors": {
        const { data, error } = await sb.from("face_vectors").select("*");
        if (error) throw error;
        return respond(
          (data || []).map((f) => ({
            studentId: f.person_id,
            fullName: f.person_name,
            classRoom: f.room_or_dept,
            descriptor: f.descriptor_json,
            photoUrl: f.photo_url,
            userType: f.person_type,
          })),
        );
      }

      case "getStudentByRfid": {
        const uid = String(args[0] || "").trim();
        if (!uid) return respond(null);
        const [{ data: stu }, { data: tea }] = await Promise.all([
          sb.from("students").select("*").or(`card_number.eq.${uid},student_id.eq.${uid}`).maybeSingle(),
          sb.from("teachers").select("*").or(`card_id.eq.${uid},teacher_id.eq.${uid}`).maybeSingle(),
        ]);
        if (stu) {
          return respond({
            studentId: stu.student_id,
            fullName: `${stu.prefix || ""}${stu.first_name || ""} ${stu.last_name || ""}`.trim(),
            classRoom: stu.room || "",
            rfidUid: stu.card_number || "",
            userType: "STUDENT",
          });
        }
        if (tea) {
          return respond({
            studentId: tea.teacher_id,
            fullName: `${tea.prefix || ""}${tea.first_name || ""} ${tea.last_name || ""}`.trim(),
            classRoom: tea.position || "บุคลากร",
            rfidUid: tea.card_id || "",
            userType: "PERSONNEL",
          });
        }
        return respond(null);
      }

      case "saveStudentFaceData": {
        let d = (args[0] && typeof args[0] === "object" ? args[0] : {}) as Record<string, unknown>;
        if (typeof args[0] === "string") {
          let parsedVec: unknown = [];
          try { parsedVec = typeof args[1] === "string" ? JSON.parse(args[1]) : (args[1] || []); } catch (_e) { parsedVec = []; }
          d = { studentId: args[0], descriptor: parsedVec };
        }
        const id = String(d.studentId || d.personId || "").trim();
        if (!id) return respond({ success: false, error: "ไม่พบรหัส" });
        const incomingDesc = d.descriptor || d.faceVector || [];
        let finalDescriptor: unknown = incomingDesc;
        if (d.appendDescriptor === true && Array.isArray(incomingDesc) && incomingDesc.length === 128) {
          const { data: existing } = await sb
            .from("face_vectors")
            .select("descriptor_json")
            .eq("person_id", id)
            .maybeSingle();
          const cur = existing?.descriptor_json;
          let list: number[][] = [];
          if (Array.isArray(cur) && cur.length > 0) {
            list = Array.isArray(cur[0]) ? (cur as number[][]) : [cur as number[]];
          }
          if (list.length < 3) {
            list.push(incomingDesc as number[]);
          }
          finalDescriptor = list;
        }
        const { error } = await sb.from("face_vectors").upsert({
          person_id: id,
          person_name: String(d.fullName || ""),
          person_type: String(d.userType || "STUDENT"),
          room_or_dept: String(d.classRoom || ""),
          descriptor_json: finalDescriptor,
          photo_url: String(d.photoUrl || ""),
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true });
      }

      case "saveBatchFaceData": {
        const arr = Array.isArray(args[0]) ? args[0] : [];
        const rows = arr.map((d: Record<string, unknown>) => ({
          person_id: String(d.studentId || d.personId || "").trim(),
          person_name: String(d.fullName || ""),
          person_type: String(d.userType || "STUDENT"),
          room_or_dept: String(d.classRoom || ""),
          descriptor_json: d.descriptor || d.faceVector || [],
          photo_url: String(d.photoUrl || ""),
          updated_at: new Date().toISOString(),
        }));
        if (rows.length > 0) {
          const { error } = await sb.from("face_vectors").upsert(rows);
          if (error) throw error;
        }
        return respond({ success: true, saved: rows.length });
      }

      case "getTodayAttendanceMap": {
        const t = getThaiTime();
        const { data, error } = await sb
          .from("work_attendance_logs")
          .select("person_id, direction, log_time")
          .eq("log_date", t.isoDate)
          .order("log_time", { ascending: true });
        if (error) throw error;
        const map: Record<string, { inTime: string; outTime: string; lastTime: string; count: number }> = {};
        for (const r of data || []) {
          const pid = String(r.person_id || "").trim().toUpperCase();
          if (!pid) continue;
          if (!map[pid]) map[pid] = { inTime: "", outTime: "", lastTime: "", count: 0 };
          const dir = String(r.direction || "IN").toUpperCase();
          const lt = String(r.log_time || "");
          if (dir === "OUT") {
            map[pid].outTime = lt;
          } else if (!map[pid].inTime) {
            map[pid].inTime = lt;
          }
          map[pid].lastTime = lt;
          map[pid].count += 1;
        }
        return respond(map);
      }

      case "logAttendanceBatch": {
        const entries = Array.isArray(args[0]) ? args[0] : [];
        const t = getThaiTime();
        const todayDate = t.isoDate;
        const personIds = Array.from(
          new Set(
            entries
              .map((e: Record<string, unknown>) => String(e.userId || e.studentId || "").trim())
              .filter(Boolean),
          ),
        );
        const existingMap: Record<string, { inTime: string; outTime: string }> = {};
        if (personIds.length > 0) {
          const { data: existingRows } = await sb
            .from("work_attendance_logs")
            .select("person_id, direction, log_time")
            .eq("log_date", todayDate)
            .in("person_id", personIds);
          for (const ex of existingRows || []) {
            const k = String(ex.person_id || "").trim().toUpperCase();
            if (!existingMap[k]) existingMap[k] = { inTime: "", outTime: "" };
            const d = String(ex.direction || "IN").toUpperCase();
            if (d === "OUT") existingMap[k].outTime = String(ex.log_time || "");
            else if (!existingMap[k].inTime) existingMap[k].inTime = String(ex.log_time || "");
          }
        }

        const toMinutes = (hhmmss: string): number => {
          const parts = String(hhmmss || "").split(":").map(Number);
          if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return -1;
          return parts[0] * 60 + parts[1];
        };

        const toInsert: Record<string, unknown>[] = [];
        const skippedDuplicates: { userId: string; reason: string; firstScanTime: string }[] = [];

        for (let idx = 0; idx < entries.length; idx++) {
          const e = entries[idx] as Record<string, unknown>;
          const pid = String(e.userId || e.studentId || "").trim();
          const pidKey = pid.toUpperCase();
          const logDate = e.date ? toIsoDate(String(e.date)) : todayDate;
          const logTime = String(e.time || t.timeStr);

          if (logDate === todayDate && pidKey) {
            const cur = existingMap[pidKey] || { inTime: "", outTime: "" };
            let resolvedDir = "IN";
            if (cur.inTime) {
              if (cur.outTime) {
                skippedDuplicates.push({ userId: pid, reason: "ALREADY_OUT", firstScanTime: cur.outTime });
                continue;
              }
              const inMin = toMinutes(cur.inTime);
              const nowMin = toMinutes(logTime);
              if (inMin >= 0 && nowMin >= 0 && nowMin - inMin < 30) {
                skippedDuplicates.push({ userId: pid, reason: "MIN_INTERVAL", firstScanTime: cur.inTime });
                continue;
              }
              resolvedDir = "OUT";
              cur.outTime = logTime;
            } else {
              cur.inTime = logTime;
            }
            existingMap[pidKey] = cur;
            e.direction = resolvedDir;
          }

          toInsert.push({
            id: String(e.id || `WA-${Date.now()}-${idx}`),
            log_date: logDate,
            log_time: logTime,
            person_id: pid,
            person_name: String(e.fullName || `${e.firstName || ""} ${e.lastName || ""}`.trim()),
            person_type: String(e.role || e.userType || "บุคลากร"),
            room_or_dept: String(e.classRoom || e.department || ""),
            direction: String(e.direction || "IN"),
            method: String(e.method || e.scanMethod || "Face Recognition"),
            status: String(e.status || "ตรงเวลา"),
            photo_url: String(e.photoUrl || e.base64Photo || ""),
            raw_json: e,
          });
        }

        if (toInsert.length > 0) {
          const { error } = await sb.from("work_attendance_logs").insert(toInsert);
          if (error) throw error;
          await Promise.all(
            toInsert.map((r) =>
              notifyStaffScan(sb, {
                person_id: String(r.person_id || ""),
                person_name: String(r.person_name || ""),
                log_date: String(r.log_date || ""),
                log_time: String(r.log_time || ""),
                direction: String(r.direction || "IN"),
                status: String(r.status || ""),
                method: String(r.method || ""),
              })
            ),
          );
        }
        return respond({
          success: true,
          count: toInsert.length,
          isDuplicate: toInsert.length === 0 && skippedDuplicates.length > 0,
          firstScanTime: skippedDuplicates[0]?.firstScanTime || "",
          skippedDuplicates,
        });
      }

      case "getRecentAttendanceLogs": {
        const { data, error } = await sb
          .from("work_attendance_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50);
        if (error) throw error;
        return respond(
          (data || []).map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            const [y, m, d] = String(r.log_date).split("-");
            return {
              id: r.id,
              date: `${d}/${m}/${parseInt(y, 10) + 543}`,
              time: r.log_time,
              rfidUid: String(raw.rfidUid || "-"),
              userId: r.person_id,
              fullName: r.person_name,
              role: r.person_type,
              method: r.method,
              status: r.status,
            };
          }),
        );
      }

      case "getAttendanceLogsByDate": {
        const target = toIsoDate(String(args[0] || ""));
        const { data, error } = await sb
          .from("work_attendance_logs")
          .select("*")
          .eq("log_date", target)
          .order("log_time", { ascending: false });
        if (error) throw error;
        return respond(
          (data || []).map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            const [y, m, d] = String(r.log_date).split("-");
            return {
              id: r.id,
              date: `${d}/${m}/${parseInt(y, 10) + 543}`,
              time: r.log_time,
              rfidUid: String(raw.rfidUid || "-"),
              userId: r.person_id,
              fullName: r.person_name,
              role: r.person_type,
              method: r.method,
              status: r.status,
            };
          }),
        );
      }

      case "getAcademicCalendarInfo": {
        const terms = await getCentralAcademicTerms(sb);
        const { data: stuRooms } = await sb.from("students").select("room");
        const rooms = Array.from(
          new Set((stuRooms || []).map((r) => String(r.room || "").trim()).filter(Boolean)),
        ).sort((a, b) => a.localeCompare(b, "th"));
        return respond({ ...terms, rooms });
      }

      case "queryAttendanceHistory": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const terms = await getCentralAcademicTerms(sb);
        const groupFilter = String(p.group || "ALL").toUpperCase();
        const termFilter = String(p.term || "ALL").toUpperCase();
        const roomFilter = String(p.room || "").trim();
        const searchQ = String(p.search || "").trim().toLowerCase();
        const todayIso = getThaiTime().isoDate;

        let fromDate = String(p.startDate || "").trim() || todayIso;
        let toDate = String(p.endDate || "").trim() || todayIso;
        if (termFilter === "1") {
          fromDate = terms.term1Start;
          toDate = terms.term1End;
        } else if (termFilter === "2") {
          fromDate = terms.term2Start;
          toDate = terms.term2End;
        } else if (termFilter === "YEAR") {
          fromDate = terms.term1Start;
          toDate = terms.term2End;
        }
        if (fromDate < terms.retentionStartDate) fromDate = terms.retentionStartDate;
        if (toDate < fromDate) toDate = fromDate;

        const { data, error } = await sb
          .from("work_attendance_logs")
          .select("id, log_date, log_time, person_id, person_name, person_type, room_or_dept, direction, method, status, raw_json")
          .gte("log_date", fromDate)
          .lte("log_date", toDate)
          .order("log_date", { ascending: false })
          .order("log_time", { ascending: false })
          .limit(5000);
        if (error) throw error;

        const summary = { total: 0, onTime: 0, late: 0, earlyOut: 0, ot: 0 };
        const rows: Record<string, unknown>[] = [];

        for (const r of data || []) {
          const grp = classifyPersonGroup(r.person_type, r.room_or_dept, r.person_id);
          if (groupFilter !== "ALL" && grp !== groupFilter) continue;
          const roomOrDept = String(r.room_or_dept || r.person_type || "").trim();
          if (groupFilter === "STUDENT" && roomFilter && roomFilter !== "ALL" && roomOrDept !== roomFilter) continue;

          const pid = String(r.person_id || "").trim();
          const pname = String(r.person_name || "").trim();
          if (searchQ && !pid.toLowerCase().includes(searchQ) && !pname.toLowerCase().includes(searchQ)) continue;

          const isoDate = String(r.log_date || "");
          const [y, m, d] = isoDate.split("-");
          const thaiDate = y && m && d ? `${d}/${m}/${parseInt(y, 10) + 543}` : isoDate;
          const st = String(r.status || "ตรงเวลา");
          const termInfo = resolveAcademicTermForDate(isoDate, terms);

          summary.total++;
          if (st.includes("สาย")) summary.late++;
          else if (st.includes("ก่อน")) summary.earlyOut++;
          else if (st.includes("OT") || st.includes("นอกวัน")) summary.ot++;
          else summary.onTime++;

          rows.push({
            id: r.id,
            isoDate,
            date: thaiDate,
            time: String(r.log_time || "").slice(0, 8),
            userId: pid,
            fullName: pname,
            group: grp,
            role: String(r.person_type || ""),
            roomOrDept,
            direction: String(r.direction || "IN"),
            method: String(r.method || ""),
            status: st,
            academicYear: termInfo.academicYear,
            termLabel: termInfo.termLabel,
          });
        }

        // Merge approved leave requests for STAFF inside the queried date window
        if (groupFilter === "STAFF" || groupFilter === "ALL") {
          try {
            const { data: leaveRows } = await sb
              .from("leave_requests")
              .select("id, staff_id, staff_name, position, leave_type, start_date, end_date, status")
              .lte("start_date", toDate)
              .gte("end_date", fromDate);
            for (const lv of leaveRows || []) {
              const lvStatus = String(lv.status || "");
              if (!/อนุมัติ/i.test(lvStatus) && lvStatus.toLowerCase() !== "approved") continue;
              const pid = String(lv.staff_id || "").trim();
              const pname = String(lv.staff_name || "").trim();
              if (searchQ && !pid.toLowerCase().includes(searchQ) && !pname.toLowerCase().includes(searchQ)) continue;
              const isoDate = String(lv.start_date || fromDate).slice(0, 10);
              const [y, m, d] = isoDate.split("-");
              const thaiDate = y && m && d ? `${d}/${m}/${parseInt(y, 10) + 543}` : isoDate;
              const termInfo = resolveAcademicTermForDate(isoDate, terms);
              summary.total++;
              summary.ot++;
              rows.push({
                id: `LV-${lv.id}`,
                isoDate,
                date: thaiDate,
                time: "ทั้งวัน",
                userId: pid || "-",
                fullName: pname || "-",
                group: "STAFF",
                role: String(lv.position || "บุคลากร"),
                roomOrDept: String(lv.position || "บุคลากร"),
                direction: "LEAVE",
                method: "ระบบลางานออนไลน์",
                status: `ลา (${lv.leave_type || "ลางาน"})`,
                academicYear: termInfo.academicYear,
                termLabel: termInfo.termLabel,
              });
            }
          } catch (_) {}
        }

        return respond({ terms, fromDate, toDate, summary, rows });
      }

      case "generateAttendanceReport": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const { data, error } = await sb
          .from("work_attendance_logs")
          .select("*")
          .order("log_date", { ascending: false })
          .limit(500);
        if (error) throw error;
        return respond({ success: true, logs: data || [], filter: p });
      }

      case "clearDailyAttendanceCache":
      case "executeBackup":
      case "getDriveFolderPhotos":
      case "installImageAutoCleanupTriggers":
        return respond({ success: true, data: [] });

      default:
        return json({ ok: false, error: `Unknown work-attendance action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
