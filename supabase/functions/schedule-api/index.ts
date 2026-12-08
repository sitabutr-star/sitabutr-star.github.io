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

const KG_PERIODS = [
  { index: 0, periodName: "Child Development Activity", startTime: "07:30", endTime: "08:30", activity: "Child Development Activity", isTeaching: false, time: "07:30 - 08:30" },
  { index: 1, periodName: "Morning Energy Boost", startTime: "08:30", endTime: "09:00", activity: "Morning Energy Boost", isTeaching: false, time: "08:30 - 09:00" },
  { index: 2, periodName: "คาบ 1", startTime: "09:00", endTime: "09:40", activity: "", isTeaching: true, time: "09:00 - 09:40" },
  { index: 3, periodName: "คาบ 2", startTime: "09:40", endTime: "10:20", activity: "", isTeaching: true, time: "09:40 - 10:20" },
  { index: 4, periodName: "Movement Activity", startTime: "10:20", endTime: "10:30", activity: "Movement Activity", isTeaching: false, time: "10:20 - 10:30" },
  { index: 5, periodName: "คาบ 3", startTime: "10:30", endTime: "11:10", activity: "", isTeaching: true, time: "10:30 - 11:10" },
  { index: 6, periodName: "Happy Lunch Time", startTime: "11:10", endTime: "11:40", activity: "Happy Lunch Time", isTeaching: false, time: "11:10 - 11:40" },
  { index: 7, periodName: "Beautiful Smile, Bright Teeth", startTime: "11:40", endTime: "11:50", activity: "Beautiful Smile, Bright Teeth", isTeaching: false, time: "11:40 - 11:50" },
  { index: 8, periodName: "Bedtime Story", startTime: "11:50", endTime: "13:00", activity: "Bedtime Story", isTeaching: false, time: "11:50 - 13:00" },
  { index: 9, periodName: "คาบ 4", startTime: "13:00", endTime: "13:40", activity: "", isTeaching: true, time: "13:00 - 13:40" },
  { index: 10, periodName: "คาบ 5", startTime: "13:40", endTime: "14:20", activity: "", isTeaching: true, time: "13:40 - 14:20" },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const args = Array.isArray(body?.args) ? body.args : [];
    const sb = getSupabase();
    const respond = (result: unknown) => json({ ok: true, result });

    const getExternal = async () => {
      const [{ data: tRows }, { data: sRows }, { data: rsRows }] = await Promise.all([
        sb.from("teachers").select("prefix, first_name, last_name").order("seq_no"),
        sb.from("students").select("room"),
        sb.from("room_subjects").select("subject_code, subject_name"),
      ]);
      const teachers = Array.from(
        new Set((tRows || []).map((t) => `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim()).filter(Boolean)),
      );
      const rooms = Array.from(
        new Set((sRows || []).map((s) => String(s.room || "").trim()).filter(Boolean)),
      ).sort();
      const seenC = new Set<string>();
      const courseCatalog: { code: string; name: string }[] = [];
      for (const r of rsRows || []) {
        const key = `${r.subject_code}|${r.subject_name}`;
        if (!seenC.has(key)) {
          seenC.add(key);
          courseCatalog.push({ code: String(r.subject_code || ""), name: String(r.subject_name || "") });
        }
      }
      return { teachers, rooms, courseCatalog };
    };

    switch (action) {
      case "refreshExternalSchoolEntities":
        return respond(await getExternal());

      case "loadSpreadsheetData": {
        const [{ data: rsRows }, { data: pRows }, { data: resRow }, { data: hrRows }, externalEntities] = await Promise.all([
          sb.from("room_subjects").select("*").order("id"),
          sb.from("schedule_periods").select("*").order("period_no"),
          sb.from("schedule_results").select("result_json").eq("id", "LATEST").maybeSingle(),
          sb.from("schedule_homerooms").select("*"),
          getExternal(),
        ]);

        const workload = (rsRows || []).map((r, idx) => ({
          id: r.id,
          sheetRow: r.id,
          subjectCode: String(r.subject_code || ""),
          subject: String(r.subject_name || ""),
          teacher: String(r.teacher_name || ""),
          periods: Number(r.periods_per_week) || 1,
          room: String(r.room || ""),
          groupId: "",
          consecutive: 1,
          fixedDay: "",
          fixedPeriod: null,
        }));

        const periodsConfig = (pRows && pRows.length > 0)
          ? pRows.map((p, idx) => ({
              index: idx,
              periodName: p.activity || `คาบ ${p.period_no}`,
              startTime: p.start_time,
              endTime: p.end_time,
              activity: p.activity,
              rawName: `คาบ ${p.period_no}`,
              time: `${p.start_time} - ${p.end_time}`,
              isTeaching: true,
            }))
          : DEFAULT_PERIODS;

        const savedSchedule = Array.isArray(resRow?.result_json) ? resRow.result_json : [];
        const homeroomTeachers: Record<string, string> = {};
        for (const h of hrRows || []) homeroomTeachers[h.room] = h.teacher_name;

        return respond({
          workload,
          periodsConfig,
          periodsConfigKindergarten: KG_PERIODS,
          days: ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์"],
          savedSchedule,
          externalEntities,
          homeroomTeachers,
          currentAcademicYear: "2569",
          currentAcademicTerm: "1",
          scheduleVersion: "1",
        });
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
        const { error } = await sb.from("schedule_results").upsert({
          id: "LATEST",
          room: "ALL",
          result_json: timetableResult,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true });
      }

      case "saveSmartWorkloadBatch":
      case "importWorkloadBatch":
      case "updateFullWorkloadEntry":
      case "updateWorkloadGroupBatch": {
        const p = args[0];
        const items = Array.isArray(p) ? p : [p];
        for (const item of items) {
          if (!item || !item.subject || !item.room) continue;
          await sb.from("room_subjects").upsert(
            {
              room: String(item.room).trim(),
              subject_code: String(item.subjectCode || "").trim(),
              subject_name: String(item.subject).trim(),
              teacher_name: String(item.teacher || "").trim(),
              periods_per_week: Number(item.periods) || 1,
            },
            { onConflict: "room,subject_code,subject_name" },
          );
        }
        return respond({ success: true });
      }

      case "deleteWorkloadEntry": {
        const rowId = args[0];
        if (rowId) await sb.from("room_subjects").delete().eq("id", Number(rowId));
        return respond({ success: true });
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
