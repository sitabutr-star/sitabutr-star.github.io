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
      case "getUrl":
        return respond("./index.html");

      case "getDashboardStats": {
        const { data, error } = await sb.from("curriculums").select("grade_level, academic_year");
        if (error) throw error;
        const rows = data || [];
        const byGrade: Record<string, number> = {};
        let latestYear = 0;
        for (const r of rows) {
          const g = String(r.grade_level || "");
          if (g) byGrade[g] = (byGrade[g] || 0) + 1;
          const y = parseInt(String(r.academic_year || "0"), 10);
          if (y > latestYear) latestYear = y;
        }
        return respond({ total: rows.length, byGrade, latestYear: latestYear || "-" });
      }

      case "getCurriculums": {
        const page = Math.max(1, parseInt(String(args[0] || "1"), 10) || 1);
        const limit = Math.max(1, parseInt(String(args[1] || "20"), 10) || 20);
        const searchGrade = String(args[2] || "").trim();
        const searchYear = String(args[3] || "").trim();

        const { data, error } = await sb.from("curriculums").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        let items = (data || []).map((r) => ({
          curriculum_id: r.id,
          grade_level: r.grade_level,
          program_name: r.program_name,
          school_year: r.academic_year,
          status: r.status,
          created_at: r.created_at,
          updated_at: r.updated_at,
        }));
        if (searchGrade) items = items.filter((x) => x.grade_level.includes(searchGrade));
        if (searchYear) items = items.filter((x) => String(x.school_year) === searchYear);
        const totalCount = items.length;
        return respond({ data: items.slice((page - 1) * limit, page * limit), totalCount });
      }

      case "getCurriculumDetails": {
        const curId = String(args[0] || "").trim();
        const { data } = await sb.from("curriculums").select("details_json").eq("id", curId).maybeSingle();
        const list = Array.isArray(data?.details_json) ? data.details_json : [];
        return respond(list);
      }

      case "saveCurriculumBatch": {
        const meta = (args[0] || {}) as Record<string, unknown>;
        const detailsList = Array.isArray(args[1]) ? args[1] : [];
        const curId = String(meta.curriculum_id || `CUR-${Date.now()}`);
        const mappedDetails = detailsList.map((d: Record<string, unknown>, idx: number) => ({
          item_id: d.item_id || `${curId}_${idx + 1}`,
          curriculum_id: curId,
          category: d.category || "พื้นฐาน",
          subject_code_s1: d.subject_code_s1 || "",
          subject_name_s1: d.subject_name_s1 || "",
          periods_s1: d.periods_s1 || 0,
          credits_s1: d.credits_s1 || 0,
          subject_code_s2: d.subject_code_s2 || "",
          subject_name_s2: d.subject_name_s2 || "",
          periods_s2: d.periods_s2 || 0,
          credits_s2: d.credits_s2 || 0,
          sort_order: d.sort_order ?? idx + 1,
        }));
        const { error } = await sb.from("curriculums").upsert({
          id: curId,
          grade_level: String(meta.grade_level || ""),
          program_name: String(meta.program_name || ""),
          academic_year: String(meta.school_year || meta.academic_year || "2569"),
          status: String(meta.status || "Active"),
          details_json: mappedDetails,
          raw_json: meta,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;

        // Auto-sync curriculum subjects into central room_subjects for matching rooms (non-destructive to teacher_name)
        try {
          const gLevel = String(meta.grade_level || "").trim();
          const gradePrefix = gLevel
            .replace(/ประถมศึกษาปีที่\s*/g, "ป.")
            .replace(/มัธยมศึกษาปีที่\s*/g, "ม.")
            .replace(/อนุบาลปีที่\s*/g, "อ.")
            .trim();
          if (gradePrefix && mappedDetails.length > 0) {
            const { data: stuRooms } = await sb.from("students").select("room").ilike("room", `${gradePrefix}/%`);
            const rooms = Array.from(new Set((stuRooms || []).map((r) => String(r.room || "").trim()).filter(Boolean)));
            if (rooms.length > 0) {
              const { data: existingRs } = await sb.from("room_subjects").select("room, subject_code, teacher_name").in("room", rooms);
              const existingMap = new Map<string, string>();
              for (const er of existingRs || []) {
                existingMap.set(`${er.room}|||${er.subject_code}`, String(er.teacher_name || ""));
              }
              const upserts: Record<string, unknown>[] = [];
              for (const rm of rooms) {
                for (const d of mappedDetails) {
                  const code = String(d.subject_code_s1 || d.subject_code_s2 || "").trim();
                  const name = String(d.subject_name_s1 || d.subject_name_s2 || code).trim();
                  if (!code) continue;
                  const key = `${rm}|||${code}`;
                  if (!existingMap.has(key)) {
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
                await sb.from("room_subjects").upsert(upserts, { onConflict: "room,subject_code" });
              }
            }
          }
        } catch (_) {}

        return respond({ success: true, status: "success", curriculum_id: curId });
      }

      case "deleteCurriculum": {
        const curId = String(args[0] || "").trim();
        const { error } = await sb.from("curriculums").delete().eq("id", curId);
        if (error) throw error;
        return respond({ success: true, status: "success" });
      }

      case "getStudentsForAssign": {
        const room = String(args[0] || "").trim();
        const [{ data: curRows }, { data: stuRows }, { data: scRows }] = await Promise.all([
          sb.from("curriculums").select("id, grade_level, program_name, academic_year, status"),
          sb.from("students").select("student_id, seat_no, prefix, first_name, last_name, room, status").order("seat_no"),
          sb.from("student_curriculums").select("student_id, curriculum_id"),
        ]);
        const curriculums = (curRows || [])
          .filter((r) => r.status === "Active")
          .map((r) => ({ id: r.id, grade: r.grade_level, program: r.program_name, year: r.academic_year }));
        const rooms = Array.from(new Set((stuRows || []).map((s) => String(s.room || "").trim()).filter(Boolean))).sort();
        if (!room) return respond({ students: [], curriculums, rooms });

        const scMap: Record<string, string> = {};
        for (const sc of scRows || []) scMap[String(sc.student_id)] = String(sc.curriculum_id || "");
        const students = (stuRows || [])
          .filter((s) => String(s.room || "").trim() === room)
          .map((s) => ({
            rowIndex: s.student_id,
            number: s.seat_no,
            name: `${s.prefix || ""} ${s.first_name || ""} ${s.last_name || ""}`.trim(),
            studentId: s.student_id,
            curriculumId: scMap[String(s.student_id)] || "",
          }));
        return respond({ students, curriculums, rooms });
      }

      case "saveStudentCurriculums": {
        const assignments = Array.isArray(args[0]) ? args[0] : [];
        const rows = assignments
          .filter((a: Record<string, unknown>) => a.studentId || a.rowIndex)
          .map((a: Record<string, unknown>) => ({
            student_id: String(a.studentId || a.rowIndex),
            curriculum_id: String(a.curriculumId || ""),
            updated_at: new Date().toISOString(),
          }));
        if (rows.length > 0) {
          const { error } = await sb.from("student_curriculums").upsert(rows, { onConflict: "student_id" });
          if (error) throw error;
        }
        return respond({ saved: rows.length });
      }

      default:
        return json({ ok: false, error: `Unknown curriculum action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
