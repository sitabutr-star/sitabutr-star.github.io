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

        // Auto-sync curriculum subjects (S1 & S2) into central room_subjects using classrooms.curriculum_id + grade fallback
        try {
          const gLevel = String(meta.grade_level || "").trim();
          const acYear = String(meta.school_year || meta.academic_year || "2569");
          const gradePrefix = gLevel
            .replace(/ประถมศึกษาปีที่\s*/g, "ป.")
            .replace(/มัธยมศึกษาปีที่\s*/g, "ม.")
            .replace(/อนุบาลปีที่\s*/g, "อ.")
            .trim();
          const [{ data: clsRows }, { data: stuRooms }] = await Promise.all([
            sb.from("classrooms").select("room, grade_level, curriculum_id"),
            gradePrefix ? sb.from("students").select("room").ilike("room", `${gradePrefix}/%`) : Promise.resolve({ data: [] }),
          ]);
          const roomSet = new Set<string>();
          for (const c of clsRows || []) {
            const rm = String(c.room || "").trim();
            if (!rm) continue;
            if (c.curriculum_id === curId || (!c.curriculum_id && gradePrefix && rm.startsWith(`${gradePrefix}/`))) {
              roomSet.add(rm);
            }
          }
          for (const s of stuRooms || []) {
            const rm = String(s.room || "").trim();
            if (rm) roomSet.add(rm);
          }
          const rooms = Array.from(roomSet);
          if (rooms.length > 0 && mappedDetails.length > 0) {
            const { data: existingRs } = await sb
              .from("room_subjects")
              .select("id, academic_year, term, room, subject_code")
              .eq("academic_year", acYear)
              .in("room", rooms);
            const existingSet = new Set(
              (existingRs || []).map((er) => `${er.term || "1"}|||${er.room}|||${er.subject_code}`),
            );
            const inserts: Record<string, unknown>[] = [];
            for (const rm of rooms) {
              for (const d of mappedDetails as Array<Record<string, unknown>>) {
                const terms: Array<{ term: string; code: string; name: string; periods: number; credits: number }> = [];
                const c1 = String(d.subject_code_s1 || "").trim();
                if (c1) {
                  terms.push({
                    term: "1",
                    code: c1,
                    name: String(d.subject_name_s1 || c1).trim(),
                    periods: Number(d.periods_s1) || 1,
                    credits: Number(d.credits_s1) || 0,
                  });
                }
                const c2 = String(d.subject_code_s2 || "").trim();
                if (c2) {
                  terms.push({
                    term: "2",
                    code: c2,
                    name: String(d.subject_name_s2 || c2).trim(),
                    periods: Number(d.periods_s2) || 1,
                    credits: Number(d.credits_s2) || 0,
                  });
                }
                for (const t of terms) {
                  const key = `${t.term}|||${rm}|||${t.code}`;
                  if (existingSet.has(key)) continue;
                  existingSet.add(key);
                  inserts.push({
                    academic_year: acYear,
                    term: t.term,
                    room: rm,
                    subject_code: t.code,
                    subject_name: t.name,
                    periods_per_week: t.periods,
                    credits: t.credits,
                    category: String(d.category || "พื้นฐาน"),
                    learning_area: String(d.learning_area || ""),
                    teacher_name: "",
                  });
                }
              }
            }
            if (inserts.length > 0) {
              const { error: rsErr } = await sb.from("room_subjects").insert(inserts);
              if (rsErr) console.error("room_subjects sync warning:", rsErr.message);
            }
          }
        } catch (syncErr) {
          console.error("curriculum auto-sync error:", syncErr);
        }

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
