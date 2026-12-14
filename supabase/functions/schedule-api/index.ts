import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

function isSchoolStaff(row: Record<string, unknown>): boolean {
  const tid = String(row.teacher_id || "").trim().toUpperCase();
  const dept = String(row.staff_type || "").trim();
  if (/^(OCA|FD|K\d)/i.test(tid)) return false;
  if (/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept)) return false;
  return true;
}

const DEFAULT_PERIODS = [
  { index: 0, periodName: "เข้าแถว/โฮมรูม", startTime: "07:45", endTime: "08:30", activity: "เข้าแถวเคารพธงชาติ", rawName: "", time: "07:45 - 08:30", isTeaching: false },
  { index: 1, periodName: "คาบ 1", startTime: "08:30", endTime: "09:20", activity: "", rawName: "คาบ 1", time: "08:30 - 09:20", isTeaching: true },
  { index: 2, periodName: "คาบ 2", startTime: "09:20", endTime: "10:10", activity: "", rawName: "คาบ 2", time: "09:20 - 10:10", isTeaching: true },
  { index: 3, periodName: "คาบ 3", startTime: "10:20", endTime: "11:10", activity: "", rawName: "คาบ 3", time: "10:20 - 11:10", isTeaching: true },
  { index: 4, periodName: "คาบ 4", startTime: "11:10", endTime: "12:00", activity: "", rawName: "คาบ 4", time: "11:10 - 12:00", isTeaching: true },
  { index: 5, periodName: "พักกลางวัน", startTime: "12:00", endTime: "13:00", activity: "พักรับประทานอาหารกลางวัน", rawName: "", time: "12:00 - 13:00", isTeaching: false },
  { index: 6, periodName: "คาบ 5", startTime: "13:00", endTime: "13:50", activity: "", rawName: "คาบ 5", time: "13:00 - 13:50", isTeaching: true },
  { index: 7, periodName: "คาบ 6", startTime: "13:50", endTime: "14:40", activity: "", rawName: "คาบ 6", time: "13:50 - 14:40", isTeaching: true },
  { index: 8, periodName: "คาบ 7", startTime: "14:40", endTime: "15:30", activity: "", rawName: "คาบ 7", time: "14:40 - 15:30", isTeaching: true },
];

// Full 14-slot Kindergarten schedule matching ตารางสอน/Code.js:228-255
const KG_PERIODS = [
  { index: 0, periodName: "Child Development Activity", startTime: "07:30", endTime: "08:30", activity: "Child Development Activity", rawName: "Child Development Activity", isTeaching: false, time: "07:30 - 08:30" },
  { index: 1, periodName: "Morning Energy Boost", startTime: "08:30", endTime: "09:00", activity: "Morning Energy Boost", rawName: "Morning Energy Boost", isTeaching: false, time: "08:30 - 09:00" },
  { index: 2, periodName: "คาบ 1", startTime: "09:00", endTime: "09:40", activity: "", rawName: "คาบ 1", isTeaching: true, time: "09:00 - 09:40" },
  { index: 3, periodName: "คาบ 2", startTime: "09:40", endTime: "10:20", activity: "", rawName: "คาบ 2", isTeaching: true, time: "09:40 - 10:20" },
  { index: 4, periodName: "Movement Activity", startTime: "10:20", endTime: "10:30", activity: "Movement Activity", rawName: "Movement Activity", isTeaching: false, time: "10:20 - 10:30" },
  { index: 5, periodName: "คาบ 3", startTime: "10:30", endTime: "11:10", activity: "", rawName: "คาบ 3", isTeaching: true, time: "10:30 - 11:10" },
  { index: 6, periodName: "Happy Lunch Time", startTime: "11:10", endTime: "11:40", activity: "Happy Lunch Time", rawName: "Happy Lunch Time", isTeaching: false, time: "11:10 - 11:40" },
  { index: 7, periodName: "Beautiful Smile, Bright Teeth", startTime: "11:40", endTime: "11:50", activity: "Beautiful Smile, Bright Teeth", rawName: "Beautiful Smile, Bright Teeth", isTeaching: false, time: "11:40 - 11:50" },
  { index: 8, periodName: "Bedtime Story", startTime: "11:50", endTime: "13:00", activity: "Bedtime Story", rawName: "Bedtime Story", isTeaching: false, time: "11:50 - 13:00" },
  { index: 9, periodName: "คาบ 4", startTime: "13:00", endTime: "13:40", activity: "", rawName: "คาบ 4", isTeaching: true, time: "13:00 - 13:40" },
  { index: 10, periodName: "คาบ 5", startTime: "13:40", endTime: "14:20", activity: "", rawName: "คาบ 5", isTeaching: true, time: "13:40 - 14:20" },
  { index: 11, periodName: "Afternoon Snack", startTime: "14:20", endTime: "14:35", activity: "Afternoon Snack", rawName: "Afternoon Snack", isTeaching: false, time: "14:20 - 14:35" },
  { index: 12, periodName: "คาบ 6", startTime: "14:35", endTime: "15:15", activity: "", rawName: "คาบ 6", isTeaching: true, time: "14:35 - 15:15" },
  { index: 13, periodName: "คาบ 7", startTime: "15:15", endTime: "16:00", activity: "", rawName: "คาบ 7", isTeaching: true, time: "15:15 - 16:00" },
];

type WorkloadRow = {
  academic_year: string;
  academic_term: string;
  subject_code: string;
  subject_name: string;
  teacher_name: string;
  periods: number;
  room: string;
  group_id: string;
  consecutive: number;
  fixed_day: string;
  fixed_period: string | null;
  updated_at: string;
};

function expandSmartPayloadToRows(
  p: Record<string, unknown>,
  year: string,
  term: string,
): WorkloadRow[] {
  const nowIso = new Date().toISOString();
  const periods = Math.max(1, Number(p.periods) || 1);
  const consecutive = Math.max(1, Number(p.consecutive) || 1);
  const fixedDay = String(p.fixedDay || "").trim();
  const fixedPeriod = p.fixedPeriod !== undefined && p.fixedPeriod !== null && String(p.fixedPeriod).trim() !== ""
    ? String(p.fixedPeriod).trim()
    : null;
  const mode = String(p.mode || "single");
  const multiSubjectMode = String(p.multiSubjectMode || "split-subjects");

  const rawSubjects = Array.isArray(p.subjects) && p.subjects.length > 0
    ? (p.subjects as Array<Record<string, unknown>>)
    : [{ subjectCode: p.subjectCode || "", subject: p.subject || "" }];

  const teachersList = Array.isArray(p.teachers) && p.teachers.length > 0
    ? (p.teachers as unknown[]).map((t) => String(t || "").trim()).filter(Boolean)
    : [String(p.teacher || "").trim()].filter(Boolean);
  const teacherJoined = teachersList.join(", ");

  const roomsList = Array.isArray(p.rooms) && p.rooms.length > 0
    ? (p.rooms as unknown[]).map((r) => String(r || "").trim()).filter(Boolean)
    : [String(p.room || "").trim()].filter(Boolean);

  let groupId = String(p.groupId || "").trim();
  const needsGroup =
    (roomsList.length > 1 && mode === "combined-rooms") ||
    (rawSubjects.length > 1 && multiSubjectMode === "split-subjects");
  if (!groupId && needsGroup) {
    groupId = mode === "combined-rooms" ? `GRP_COMB_${Date.now()}` : `GRP_${Date.now()}`;
  }

  const out: WorkloadRow[] = [];
  for (const room of roomsList) {
    for (const sub of rawSubjects) {
      const sName = String(sub.subject || p.subject || "").trim();
      const sCode = String(sub.subjectCode || p.subjectCode || "").trim();
      if (!sName || !room) continue;
      out.push({
        academic_year: year,
        academic_term: term,
        subject_code: sCode,
        subject_name: sName,
        teacher_name: teacherJoined,
        periods,
        room,
        group_id: mode === "multi-room-separate" && roomsList.length > 1 && rawSubjects.length === 1 ? "" : groupId,
        consecutive,
        fixed_day: fixedDay,
        fixed_period: fixedPeriod,
        updated_at: nowIso,
      });
    }
  }
  return out;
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

    const getActiveTermSettings = async (): Promise<{ year: string; term: string }> => {
      const { data } = await sb.from("schedule_results").select("result_json").eq("id", "SETTINGS_TERM").maybeSingle();
      const cfg = (data?.result_json || {}) as Record<string, unknown>;
      return {
        year: String(cfg.academicYear || "2569"),
        term: String(cfg.academicTerm || "1"),
      };
    };

    const syncRoomSubjectsProjection = async (rows: WorkloadRow[], year: string) => {
      if (!rows.length) return;
      const dedup = new Map<string, Record<string, unknown>>();
      for (const r of rows) {
        const key = `${r.room}|${r.subject_code}|${r.subject_name}`;
        dedup.set(key, {
          room: r.room,
          subject_code: r.subject_code,
          subject_name: r.subject_name,
          teacher_name: r.teacher_name,
          periods_per_week: r.periods,
          academic_year: year,
        });
      }
      const { error } = await sb
        .from("room_subjects")
        .upsert(Array.from(dedup.values()), { onConflict: "room,subject_code,subject_name" });
      if (error) throw error;
    };

    const getExternal = async () => {
      const [{ data: tRows, error: tErr }, { data: sRows, error: sErr }, { data: swRows, error: swErr }] = await Promise.all([
        sb.from("teachers").select("teacher_id, staff_type, prefix, first_name, last_name").order("seq_no"),
        sb.from("students").select("room"),
        sb.from("schedule_workloads").select("subject_code, subject_name"),
      ]);
      if (tErr) throw tErr;
      if (sErr) throw sErr;
      if (swErr) throw swErr;
      const teachers = Array.from(
        new Set((tRows || []).filter((t) => isSchoolStaff(t as Record<string, unknown>)).map((t) => `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim()).filter(Boolean)),
      );
      const rooms = Array.from(
        new Set((sRows || []).map((s) => String(s.room || "").trim()).filter(Boolean)),
      ).sort();
      const seenC = new Set<string>();
      const courseCatalog: { code: string; name: string }[] = [];
      for (const r of swRows || []) {
        const key = `${r.subject_code}|${r.subject_name}`;
        if (!seenC.has(key)) {
          seenC.add(key);
          courseCatalog.push({ code: String(r.subject_code || ""), name: String(r.subject_name || "") });
        }
      }
      return { teachers, rooms, courseCatalog };
    };

    const loadBundle = async (reqYear?: string, reqTerm?: string) => {
      const defaults = await getActiveTermSettings();
      const year = String(reqYear || defaults.year);
      const term = String(reqTerm || defaults.term);
      const termKey = `TERM_${year}_${term}`;

      const [
        { data: swRows, error: swErr },
        { data: pRows, error: pErr },
        { data: termResRow },
        { data: latestResRow },
        { data: hrRows, error: hrErr },
        externalEntities,
      ] = await Promise.all([
        sb.from("schedule_workloads").select("*").eq("academic_year", year).eq("academic_term", term).order("id"),
        sb.from("schedule_periods").select("*").order("period_no"),
        sb.from("schedule_results").select("result_json").eq("id", termKey).maybeSingle(),
        sb.from("schedule_results").select("result_json").eq("id", "LATEST").maybeSingle(),
        sb.from("schedule_homerooms").select("*"),
        getExternal(),
      ]);
      if (swErr) throw swErr;
      if (pErr) throw pErr;
      if (hrErr) throw hrErr;

      const workload = (swRows || []).map((r) => ({
        id: r.id,
        sheetRow: r.id,
        subjectCode: String(r.subject_code || ""),
        subject: String(r.subject_name || ""),
        teacher: String(r.teacher_name || ""),
        periods: Number(r.periods) || 1,
        room: String(r.room || ""),
        groupId: String(r.group_id || ""),
        consecutive: Number(r.consecutive) || 1,
        fixedDay: String(r.fixed_day || ""),
        fixedPeriod: r.fixed_period ?? null,
      }));

      const periodsConfig = (pRows && pRows.length > 0)
        ? pRows.map((p, idx) => {
            const pName = String(p.activity || `คาบ ${p.period_no}`);
            const isTeaching = pName.toLowerCase().includes("คาบ") || (p.raw_json && typeof p.raw_json === "object" && "isTeaching" in p.raw_json ? Boolean((p.raw_json as Record<string, unknown>).isTeaching) : false);
            const rawName = isTeaching ? `คาบ ${p.period_no}` : "";
            return {
              index: idx,
              periodName: pName,
              startTime: p.start_time,
              endTime: p.end_time,
              activity: p.activity,
              rawName,
              time: `${p.start_time} - ${p.end_time}`,
              isTeaching,
            };
          })
        : DEFAULT_PERIODS;

      const activeSched = Array.isArray(termResRow?.result_json)
        ? termResRow.result_json
        : Array.isArray(latestResRow?.result_json)
          ? latestResRow.result_json
          : [];

      const homeroomTeachers: Record<string, string> = {};
      for (const h of hrRows || []) homeroomTeachers[h.room] = h.teacher_name;

      return {
        workload,
        periodsConfig,
        periodsConfigKindergarten: KG_PERIODS,
        days: ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์"],
        savedSchedule: activeSched,
        externalEntities,
        homeroomTeachers,
        currentAcademicYear: year,
        currentAcademicTerm: term,
        scheduleVersion: "1",
      };
    };

    switch (action) {
      case "refreshExternalSchoolEntities":
        return respond(await getExternal());

      case "loadSpreadsheetData":
        return respond(await loadBundle(args[0] ? String(args[0]) : undefined, args[1] ? String(args[1]) : undefined));

      case "loadScheduleBySemester":
        return respond(await loadBundle(String(args[0] || "2569"), String(args[1] || "1")));

      case "updateWorkloadSettings": {
        const firstArg = args[0];
        if (args.length >= 4 || (firstArg && typeof firstArg === "object" && ("sheetRow" in (firstArg as Record<string, unknown>) || "consecutive" in (firstArg as Record<string, unknown>) || "fixedDay" in (firstArg as Record<string, unknown>) || "fixedPeriod" in (firstArg as Record<string, unknown>)))) {
          const isObj = firstArg && typeof firstArg === "object";
          const p = (isObj ? firstArg : {}) as Record<string, unknown>;
          const rowId = Number(isObj ? (p.sheetRow || p.id || p.taskId) : (args[3] || args[0]));
          if (!rowId) throw new Error("ไม่พบรหัสแถวรายวิชาที่ต้องการบันทึกเงื่อนไข");
          const consecutive = Math.max(1, Number(isObj ? p.consecutive : args[1]) || 1);
          const groupId = String((isObj ? p.groupId : args[2]) || "").trim();
          const fixedDay = String((isObj ? p.fixedDay : args[4]) || "").trim();
          const rawFp = isObj ? p.fixedPeriod : args[5];
          const fixedPeriod = rawFp !== undefined && rawFp !== null && String(rawFp).trim() !== "" ? String(rawFp).trim() : null;
          const { error } = await sb.from("schedule_workloads").update({
            consecutive,
            group_id: groupId,
            fixed_day: fixedDay,
            fixed_period: fixedPeriod,
            updated_at: new Date().toISOString(),
          }).eq("id", rowId);
          if (error) throw error;
          return respond({ success: true, message: "บันทึกเงื่อนไขรายวิชาเรียบร้อยแล้ว" });
        }
        const s = (firstArg || {}) as Record<string, unknown>;
        const year = String(s.academicYear || args[0] || "2569");
        const term = String(s.academicTerm || args[1] || "1");
        const { error } = await sb.from("schedule_results").upsert({
          id: "SETTINGS_TERM",
          room: "SETTINGS",
          result_json: { academicYear: year, academicTerm: term },
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, academicYear: year, academicTerm: term });
      }

      case "saveHomeroomTeachers": {
        const mapping = (args[0] || {}) as Record<string, string>;
        const rows = Object.entries(mapping).map(([room, teacher_name]) => ({
          room,
          teacher_name: String(teacher_name || ""),
          updated_at: new Date().toISOString(),
        }));
        if (rows.length > 0) {
          const { error } = await sb.from("schedule_homerooms").upsert(rows, { onConflict: "room" });
          if (error) throw error;
        }
        return respond({ success: true });
      }

      case "syncWorkloadsFromCurriculum": {
        const [{ data: curRows }, { data: clsRows }, { data: existingRs }] = await Promise.all([
          sb.from("curriculums").select("id, grade_level, details_json"),
          sb.from("classrooms").select("room, grade_level, curriculum_id"),
          sb.from("room_subjects").select("room, subject_code, teacher_name"),
        ]);
        const existingMap = new Set(
          (existingRs || []).map((r) => `${String(r.room || "").trim()}|||${String(r.subject_code || "").trim()}`),
        );
        const upserts: Record<string, unknown>[] = [];
        const roomsTouched = new Set<string>();
        for (const cur of curRows || []) {
          const gPrefix = String(cur.grade_level || "")
            .replace(/ประถมศึกษาปีที่\s*/g, "ป.")
            .replace(/มัธยมศึกษาปีที่\s*/g, "ม.")
            .replace(/อนุบาลปีที่\s*/g, "อ.")
            .trim();
          const details = Array.isArray(cur.details_json) ? cur.details_json : [];
          const matchedRooms = (clsRows || []).filter(
            (c) => (c.curriculum_id && c.curriculum_id === cur.id) || (gPrefix && String(c.room || "").startsWith(gPrefix + "/")),
          );
          for (const rmObj of matchedRooms) {
            const rm = String(rmObj.room || "").trim();
            if (!rm) continue;
            roomsTouched.add(rm);
            for (const d of details as Record<string, unknown>[]) {
              const code = String(d.subject_code_s1 || d.subject_code_s2 || "").trim();
              const name = String(d.subject_name_s1 || d.subject_name_s2 || code).trim();
              if (!code || existingMap.has(`${rm}|||${code}`)) continue;
              existingMap.add(`${rm}|||${code}`);
              upserts.push({
                room: rm,
                subject_code: code,
                subject_name: name,
                category: String(d.category || "พื้นฐาน"),
                teacher_name: "",
              });
            }
          }
        }
        if (upserts.length > 0) {
          const { error } = await sb.from("room_subjects").upsert(upserts, { onConflict: "room,subject_code" });
          if (error) throw error;
        }
        return respond({ success: true, syncedCount: upserts.length, roomsCount: roomsTouched.size });
      }

      case "addNewPeriodConfig": {
        const entry = (args[0] || {}) as Record<string, unknown>;
        const pNo = parseInt(String(entry.periodNo || Date.now() % 1000), 10);
        const { error } = await sb.from("schedule_periods").upsert({
          id: `P-${pNo}`,
          period_no: pNo,
          start_time: String(entry.startTime || ""),
          end_time: String(entry.endTime || ""),
          activity: String(entry.activity || entry.periodName || ""),
          raw_json: entry,
        });
        if (error) throw error;
        return respond({ success: true });
      }

      case "saveResultToSheet": {
        const timetableResult = args[0] || [];
        const defaults = await getActiveTermSettings();
        const year = String(args[3] || defaults.year);
        const term = String(args[4] || defaults.term);
        const nowIso = new Date().toISOString();
        const { error } = await sb.from("schedule_results").upsert([
          { id: `TERM_${year}_${term}`, room: "ALL", result_json: timetableResult, updated_at: nowIso },
          { id: "LATEST", room: "ALL", result_json: timetableResult, updated_at: nowIso },
        ]);
        if (error) throw error;
        return respond({ success: true, message: `บันทึกตารางสอน ${year}/${term} เรียบร้อย` });
      }

      case "saveSmartWorkloadBatch": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const defaults = await getActiveTermSettings();
        const year = String(p.academicYear || defaults.year);
        const term = String(p.academicTerm || defaults.term);
        const rows = expandSmartPayloadToRows(p, year, term);
        if (rows.length === 0) throw new Error("ไม่พบข้อมูลรายวิชาหรือห้องเรียนที่ถูกต้อง");
        const { error } = await sb.from("schedule_workloads").insert(rows);
        if (error) throw error;
        await syncRoomSubjectsProjection(rows, year);
        return respond({ success: true, count: rows.length, message: `บันทึกรายวิชาสำเร็จ (${rows.length} รายการ)` });
      }

      case "updateFullWorkloadEntry": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const rowId = Number(p.sheetRow || p.id);
        if (!rowId) throw new Error("ไม่พบรหัสแถวรายวิชาที่ต้องการแก้ไข");
        const defaults = await getActiveTermSettings();
        const patch = {
          subject_code: String(p.subjectCode || "").trim(),
          subject_name: String(p.subject || "").trim(),
          teacher_name: String(p.teacher || "").trim(),
          room: String(p.room || "").trim(),
          periods: Math.max(1, Number(p.periods) || 1),
          consecutive: Math.max(1, Number(p.consecutive) || 1),
          group_id: String(p.groupId || "").trim(),
          fixed_day: String(p.fixedDay || "").trim(),
          fixed_period: p.fixedPeriod !== undefined && p.fixedPeriod !== null && String(p.fixedPeriod).trim() !== "" ? String(p.fixedPeriod).trim() : null,
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("schedule_workloads").update(patch).eq("id", rowId);
        if (error) throw error;
        await syncRoomSubjectsProjection([{ ...patch, academic_year: defaults.year, academic_term: defaults.term }], defaults.year);
        return respond({ success: true, message: "บันทึกการแก้ไขวิชาสำเร็จ!" });
      }

      case "updateWorkloadGroupBatch": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const defaults = await getActiveTermSettings();
        const year = String(p.academicYear || defaults.year);
        const term = String(p.academicTerm || defaults.term);
        const oldIds = Array.isArray(p.oldSheetRows)
          ? (p.oldSheetRows as unknown[]).map((x) => Number(x)).filter((x) => Number.isFinite(x) && x > 0)
          : [];
        if (oldIds.length > 0) {
          const { error: delErr } = await sb.from("schedule_workloads").delete().in("id", oldIds);
          if (delErr) throw delErr;
        } else if (p.oldGroupId) {
          const { error: delGrpErr } = await sb
            .from("schedule_workloads")
            .delete()
            .eq("academic_year", year)
            .eq("academic_term", term)
            .eq("group_id", String(p.oldGroupId));
          if (delGrpErr) throw delGrpErr;
        }
        const rows = expandSmartPayloadToRows(p, year, term);
        if (rows.length > 0) {
          const { error: insErr } = await sb.from("schedule_workloads").insert(rows);
          if (insErr) throw insErr;
          await syncRoomSubjectsProjection(rows, year);
        }
        return respond({ success: true, count: rows.length, message: `อัปเดตข้อมูลวิชาและกลุ่มสำเร็จ (${rows.length} รายการ)` });
      }

      case "importWorkloadBatch": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const defaults = await getActiveTermSettings();
        const year = String(p.academicYear || defaults.year);
        const term = String(p.academicTerm || defaults.term);
        const rawRows = Array.isArray(p) ? p : (Array.isArray(p.rows) ? (p.rows as Array<Record<string, unknown>>) : []);
        const overwrite = Boolean(!Array.isArray(p) && p.overwrite);
        if (overwrite) {
          const { error: delErr } = await sb
            .from("schedule_workloads")
            .delete()
            .eq("academic_year", year)
            .eq("academic_term", term);
          if (delErr) throw delErr;
        }
        const nowIso = new Date().toISOString();
        const rows: WorkloadRow[] = rawRows
          .filter((r) => r && r.subject && r.room)
          .map((r) => ({
            academic_year: year,
            academic_term: term,
            subject_code: String(r.subjectCode || "").trim(),
            subject_name: String(r.subject || "").trim(),
            teacher_name: String(r.teacher || "").trim(),
            periods: Math.max(1, Number(r.periods) || 1),
            room: String(r.room || "").trim(),
            group_id: String(r.groupId || "").trim(),
            consecutive: Math.max(1, Number(r.consecutive) || 1),
            fixed_day: String(r.fixedDay || "").trim(),
            fixed_period: r.fixedPeriod !== undefined && r.fixedPeriod !== null && String(r.fixedPeriod).trim() !== "" ? String(r.fixedPeriod).trim() : null,
            updated_at: nowIso,
          }));
        if (rows.length > 0) {
          const { error: insErr } = await sb.from("schedule_workloads").insert(rows);
          if (insErr) throw insErr;
          await syncRoomSubjectsProjection(rows, year);
        }
        return respond({ success: true, count: rows.length, message: `นำเข้าข้อมูลสำเร็จ ${rows.length} รายการ` });
      }

      case "deleteWorkloadEntry": {
        const rowId = Number(args[0]);
        if (!rowId) throw new Error("ไม่พบรหัสแถวที่ต้องการลบ");
        const { error } = await sb.from("schedule_workloads").delete().eq("id", rowId);
        if (error) throw error;
        return respond({ success: true, message: "ลบรายวิชาเรียบร้อยแล้ว" });
      }

      case "getSubstituteData": {
        const dateStr = String(args[0] || new Date().toISOString().slice(0, 10)).slice(0, 10);
        const subKey = `SUB_${dateStr}`;
        const [{ data: subRow }, { data: leaveRows }] = await Promise.all([
          sb.from("schedule_results").select("result_json").eq("id", subKey).maybeSingle(),
          sb
            .from("leave_requests")
            .select("staff_id, staff_name, leave_type, status, start_date, end_date")
            .lte("start_date", dateStr)
            .gte("end_date", dateStr),
        ]);
        const substitutions = Array.isArray(subRow?.result_json) ? subRow.result_json : [];
        const onLeaveTeachers = (leaveRows || [])
          .filter((l) => !/ไม่อนุมัติ|ยกเลิก/i.test(String(l.status || "")))
          .map((l) => ({
            staffId: String(l.staff_id || "").trim(),
            name: String(l.staff_name || "").trim(),
            leaveType: String(l.leave_type || "ลางาน"),
            status: String(l.status || ""),
          }))
          .filter((l) => l.name);
        return respond({ success: true, date: dateStr, substitutions, onLeaveTeachers });
      }

      case "saveSubstituteEntry": {
        const dateStr = String(args[0] || new Date().toISOString().slice(0, 10)).slice(0, 10);
        const entry = (args[1] || {}) as Record<string, unknown>;
        const subKey = `SUB_${dateStr}`;
        const { data: subRow } = await sb.from("schedule_results").select("result_json").eq("id", subKey).maybeSingle();
        const list: Array<Record<string, unknown>> = Array.isArray(subRow?.result_json)
          ? ([...subRow.result_json] as Array<Record<string, unknown>>)
          : [];
        const id = String(entry.id || `SUB-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
        const record = { ...entry, id, date: dateStr, updatedAt: new Date().toISOString() };
        const idx = list.findIndex((x) => String(x.id || "") === id);
        if (idx >= 0) list[idx] = record;
        else list.push(record);
        const { error } = await sb.from("schedule_results").upsert({
          id: subKey,
          room: "SUBSTITUTE",
          result_json: list,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, date: dateStr, substitutions: list, message: "บันทึกการจัดครูสอนแทนเรียบร้อยแล้ว" });
      }

      case "deleteSubstituteEntry": {
        const dateStr = String(args[0] || new Date().toISOString().slice(0, 10)).slice(0, 10);
        const subId = String(args[1] || "").trim();
        const subKey = `SUB_${dateStr}`;
        const { data: subRow } = await sb.from("schedule_results").select("result_json").eq("id", subKey).maybeSingle();
        const list: Array<Record<string, unknown>> = (Array.isArray(subRow?.result_json) ? subRow.result_json : [])
          .filter((x: Record<string, unknown>) => String(x?.id || "") !== subId);
        const { error } = await sb.from("schedule_results").upsert({
          id: subKey,
          room: "SUBSTITUTE",
          result_json: list,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, date: dateStr, substitutions: list, message: "ลบรายการสอนแทนเรียบร้อยแล้ว" });
      }

      default:
        return json({ ok: false, error: `Unknown schedule action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
