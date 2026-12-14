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

function isKgRoom(room: string): boolean {
  const s = String(room || "").trim();
  return s.includes("เตรียม") || s.startsWith("อ.") || s.includes("อนุบาล");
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
      case "apiGetStudents": {
        const query = String(args[0] || "").trim().toLowerCase();
        const classroomFilter = String(args[1] || "").trim();
        const page = Math.max(1, parseInt(String(args[2] || "1"), 10) || 1);
        const pageSize = Math.max(1, parseInt(String(args[3] || "20"), 10) || 20);

        const { data, error } = await sb
          .from("students")
          .select("student_id, seat_no, prefix, first_name, last_name, room, national_id, gender")
          .order("room")
          .order("seat_no");
        if (error) throw error;

        const kgAll = (data || [])
          .filter((s) => isKgRoom(s.room))
          .map((s) => ({
            studentId: String(s.student_id || "").trim(),
            number: Number(s.seat_no) || 0,
            fullName: `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim(),
            classroom: String(s.room || "").trim(),
            nationalId: String(s.national_id || "").trim(),
            gender: String(s.gender || ""),
          }));
        const classrooms = Array.from(new Set(kgAll.map((s) => s.classroom))).sort();

        let filtered = kgAll;
        if (classroomFilter && classroomFilter !== "ALL") {
          filtered = filtered.filter((s) => s.classroom === classroomFilter);
        }
        if (query) {
          filtered = filtered.filter((s) =>
            `${s.studentId} ${s.fullName} ${s.classroom} ${s.nationalId}`.toLowerCase().includes(query),
          );
        }
        const total = filtered.length;
        return respond({
          success: true,
          students: filtered.slice((page - 1) * pageSize, page * pageSize),
          classrooms,
          pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
        });
      }

      case "apiSaveAssessmentBatch": {
        const records = Array.isArray(args[0]) ? args[0] : [args[0]];
        const rows = records
          .filter(Boolean)
          .map((r: Record<string, unknown>) => ({
            id: String(r.recordId || r.id || `KG-${Date.now()}-${r.studentId || ""}`),
            student_id: String(r.studentId || ""),
            student_name: String(r.studentName || r.fullName || ""),
            room: String(r.classroom || r.room || ""),
            academic_year: String(r.academicYear || "2569"),
            term: String(r.termYear || r.term || "1"),
            assessment_json: r,
            summary_text: String(r.summary || ""),
            assessor: String(r.assessor || "ครูประจำชั้น"),
            updated_at: new Date().toISOString(),
          }));
        if (rows.length > 0) {
          const { error } = await sb.from("kindergarten_assessments").upsert(rows, { onConflict: "id" });
          if (error) throw error;
        }
        return respond({ success: true, saved: rows.length });
      }

      case "apiGetAssessmentHistory": {
        const [stuId, year, pageRaw, sizeRaw, roomFilter] = args;
        const page = Math.max(1, parseInt(String(pageRaw || "1"), 10) || 1);
        const pageSize = Math.max(1, parseInt(String(sizeRaw || "20"), 10) || 20);
        const { data, error } = await sb
          .from("kindergarten_assessments")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        let list = (data || []).map((r) => {
          const j = (r.assessment_json || {}) as Record<string, unknown>;
          return {
            ...j,
            recordId: r.id,
            studentId: String(j.studentId ?? j["รหัสนักเรียน"] ?? r.student_id ?? ""),
            studentName: String(j.studentName ?? j.fullName ?? j["ชื่อ-นามสกุล"] ?? r.student_name ?? ""),
            fullName: String(j.fullName ?? j.studentName ?? j["ชื่อ-นามสกุล"] ?? r.student_name ?? ""),
            classroom: String(j.classroom ?? j["ชั้น/ห้อง"] ?? r.room ?? ""),
            gender: String(j.gender ?? j["เพศ"] ?? ""),
            assessmentDate: String(j.assessmentDate ?? j["วันที่ประเมิน"] ?? (r.created_at || "").slice(0, 10)),
            academicYear: String(j.academicYear ?? r.academic_year ?? "2569"),
            termYear: String(j.termYear ?? j["เทอม/ปีการศึกษา"] ?? r.term ?? ""),
            weight: String(j.weight ?? j["น้ำหนัก (กก.)"] ?? "-"),
            height: String(j.height ?? j["ส่วนสูง (ซม.)"] ?? "-"),
            nutritionStatus: String(j.nutritionStatus ?? j["ภาวะโภชนาการ (กรมอนามัย)"] ?? r.summary_text ?? "-"),
            grandTotal: String(j.grandTotal ?? j["คะแนนรวม"] ?? "-"),
            summary: String(j.summary ?? r.summary_text ?? "ประเมินแล้ว"),
            developmentConclusion: String(j.developmentConclusion ?? ""),
          };
        });
        const availableClassrooms = Array.from(new Set(list.map((x) => x.classroom).filter(Boolean))).sort();
        if (stuId) {
          const q = String(stuId).toLowerCase();
          list = list.filter((x) => `${x.studentId} ${x.fullName}`.toLowerCase().includes(q));
        }
        if (year) list = list.filter((x) => x.academicYear === String(year));
        if (roomFilter) list = list.filter((x) => x.classroom === String(roomFilter));
        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        return respond({
          success: true,
          page,
          pageSize,
          total,
          totalPages,
          availableClassrooms,
          records: list.slice((page - 1) * pageSize, page * pageSize),
          pagination: { page, pageSize, total, totalPages },
        });
      }

      case "apiGetAssessmentDetail": {
        const id = String(args[0] || "");
        const { data } = await sb.from("kindergarten_assessments").select("*").eq("id", id).maybeSingle();
        return respond({ success: true, record: data ? { ...(data.assessment_json || {}), recordId: data.id } : null });
      }

      case "apiGetStudentAssessmentForYear": {
        const [sid, year] = args;
        const { data } = await sb
          .from("kindergarten_assessments")
          .select("*")
          .eq("student_id", String(sid || ""))
          .eq("academic_year", String(year || "2569"));
        return respond({ success: true, records: (data || []).map((r) => ({ ...(r.assessment_json || {}), recordId: r.id })) });
      }

      case "apiGetClassroomAssessments": {
        const [room, year] = args;
        const { data } = await sb
          .from("kindergarten_assessments")
          .select("*")
          .eq("room", String(room || ""))
          .eq("academic_year", String(year || "2569"));
        return respond({ success: true, records: (data || []).map((r) => ({ ...(r.assessment_json || {}), recordId: r.id })) });
      }

      case "apiDeleteAssessment": {
        const id = String(args[0] || "");
        const ids = Array.isArray(args[1])
          ? args[1].map((x) => String(x || "").trim()).filter(Boolean)
          : (typeof args[1] === "string" && args[1].trim()
            ? args[1].split(",").map((x) => x.trim()).filter(Boolean)
            : [id].filter(Boolean));
        if (ids.length > 0) {
          const { error } = await sb.from("kindergarten_assessments").delete().in("id", ids);
          if (error) throw error;
        }
        return respond({ success: true, deletedCount: ids.length });
      }

      default:
        return json({ ok: false, error: `Unknown kindergarten action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
