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

function getRoomSortKey(roomName: string): number {
  const s = String(roomName || "").trim();
  let base = 900;
  if (s.includes("เตรียม")) base = 100;
  else if (s.startsWith("อ.")) base = 200;
  else if (s.startsWith("ป.")) base = 300;
  else if (s.startsWith("ม.")) base = 400;
  const nums = s.match(/\d+/g) || ["0", "0"];
  return base * 1000 + parseInt(nums[0] || "0", 10) * 100 + parseInt(nums[1] || "0", 10);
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

    const getRoomsList = async () => {
      const { data, error } = await sb.from("students").select("room");
      if (error) throw error;
      return Array.from(new Set((data || []).map((r) => String(r.room || "").trim()).filter(Boolean))).sort(
        (a, b) => getRoomSortKey(a) - getRoomSortKey(b),
      );
    };

    const getStudentsByRoom = async (roomName: string) => {
      const { data, error } = await sb
        .from("students")
        .select("student_id, seat_no, prefix, first_name, last_name, status")
        .eq("room", String(roomName || "").trim())
        .order("seat_no");
      if (error) throw error;
      return (data || [])
        .filter((s) => s.status !== "จำหน่าย" && s.status !== "ลาออก")
        .map((s) => ({
          id: String(s.student_id || "").trim(),
          number: Number(s.seat_no) || 99,
          name: `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim(),
        }));
    };

    switch (action) {
      case "getRoomsList":
        return respond(await getRoomsList());

      case "getInitialData":
        return respond({ rooms: await getRoomsList() });

      case "getStudentsByRoom":
        return respond(await getStudentsByRoom(String(args[0] || "")));

      case "getStudentFullDetails": {
        const sid = String(args[0] || "").trim();
        const { data: s } = await sb.from("students").select("*").eq("student_id", sid).maybeSingle();
        if (!s) return respond(null);
        const pj = (s.parent_json || {}) as Record<string, unknown>;
        const hj = (s.health_json || {}) as Record<string, unknown>;
        const ex = (s.extra_json || {}) as Record<string, unknown>;
        return respond({
          id: String(s.student_id || "").trim(),
          number: s.seat_no || "",
          room: s.room || "",
          nationalId: s.national_id || "",
          title: s.prefix || "",
          firstName: s.first_name || "",
          lastName: s.last_name || "",
          gender: s.gender || "",
          birthDate: String(hj.birthDate || ex.birthDate || ""),
          religion: String(ex.religion || "พุทธ"),
          nationality: String(hj.nationality || "ไทย"),
          ethnicity: String(hj.race || "ไทย"),
          dateOfEntry: s.enrolled_date || "",
          prevSchool: String(ex.prevSchool || ""),
          prevSchoolProvince: String(ex.prevSchoolProvince || ""),
          fatherTitle: String(pj.fatherTitle || ""),
          fatherName: String(pj.fatherName || ""),
          fatherLastName: String(pj.fatherLastName || ""),
          motherTitle: String(pj.motherTitle || ""),
          motherName: String(pj.motherName || ""),
          motherLastName: String(pj.motherLastName || ""),
        });
      }

      case "getCurriculumByGrade":
      case "getPP5AcademicSubjects": {
        const roomOrGrade = String(args[0] || "").trim();
        const gradeOnly = roomOrGrade.split("/")[0].trim();
        const [{ data: clsRow }, { data: curRows }, { data: rs }] = await Promise.all([
          roomOrGrade.includes("/") ? sb.from("classrooms").select("curriculum_id").eq("room", roomOrGrade).maybeSingle() : Promise.resolve({ data: null }),
          sb.from("curriculums").select("id, grade_level, details_json").eq("status", "Active"),
          sb.from("room_subjects").select("subject_code, subject_name, category, periods_per_week, credits, learning_area").ilike("room", `${gradeOnly}%`),
        ]);
        const seen = new Set<string>();
        const list: Record<string, unknown>[] = [];
        const matchedCurs = (curRows || []).filter((c) => {
          if (clsRow?.curriculum_id) return c.id === clsRow.curriculum_id;
          const gp = String(c.grade_level || "").replace(/ประถมศึกษาปีที่\s*/g, "ป.").replace(/มัธยมศึกษาปีที่\s*/g, "ม.").replace(/อนุบาลปีที่\s*/g, "อ.").trim();
          return gp && gradeOnly.startsWith(gp);
        });
        for (const cur of matchedCurs) {
          const details = Array.isArray(cur.details_json) ? cur.details_json : [];
          for (const d of details as Array<Record<string, unknown>>) {
            const pairs = [
              { c: d.subject_code_s1, n: d.subject_name_s1, p: d.periods_s1, cr: d.credits_s1 },
              { c: d.subject_code_s2, n: d.subject_name_s2, p: d.periods_s2, cr: d.credits_s2 },
            ];
            for (const item of pairs) {
              const code = String(item.c || "").trim();
              const name = String(item.n || code).trim();
              if (!code || seen.has(code)) continue;
              seen.add(code);
              if (action === "getPP5AcademicSubjects") {
                list.push({ code, label: code !== name ? `${code} ${name}` : name, category: d.category || "พื้นฐาน", learningArea: d.learning_area || "", credits: item.cr || 0, periods: item.p || 0 });
              } else {
                list.push({
                  itemId: `CUR_${list.length + 1}`,
                  curriculumId: cur.id,
                  category: d.category || "พื้นฐาน",
                  learningArea: d.learning_area || "",
                  subjectCodeS1: code,
                  subjectNameS1: name,
                  creditsS1: item.cr || 0,
                  periodsS1: item.p || 0,
                  sortOrder: list.length + 1,
                });
              }
            }
          }
        }
        for (const r of rs || []) {
          const code = String(r.subject_code || r.subject_name || "").trim();
          const name = String(r.subject_name || code).trim();
          if (!code || seen.has(code)) continue;
          seen.add(code);
          if (action === "getPP5AcademicSubjects") {
            list.push({ code, label: code !== name ? `${code} ${name}` : name, category: r.category || "พื้นฐาน", learningArea: r.learning_area || "", credits: r.credits || 0, periods: r.periods_per_week || 0 });
          } else {
            list.push({
              itemId: `RS_${list.length + 1}`,
              curriculumId: roomOrGrade,
              category: r.category || "พื้นฐาน",
              subjectCodeS1: code,
              subjectNameS1: name,
              sortOrder: list.length + 1,
            });
          }
        }
        if (action === "getPP5AcademicSubjects") return respond(list);
        return respond({ status: list.length ? "success" : "empty", subjects: list });
      }

      case "savePP1SummaryData_backend": {
        const sid = String(args[0] || "").trim();
        const payload = args[1] || {};
        const { error } = await sb
          .from("document_pp1_summaries")
          .upsert({ student_id: sid, summary_json: payload, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ status: "success" });
      }

      case "loadPP1SummaryData_backend": {
        const sid = String(args[0] || "").trim();
        const { data } = await sb
          .from("document_pp1_summaries")
          .select("summary_json")
          .eq("student_id", sid)
          .maybeSingle();
        return respond(data ? { status: "success", data: data.summary_json } : { status: "empty" });
      }

      case "saveTransferCurriculum": {
        const sid = String(args[0] || "").trim();
        const customData = args[1] || [];
        const { error } = await sb
          .from("document_transfer_curriculums")
          .upsert({ id: `TR-${sid}`, student_id: sid, subjects_json: customData, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ status: "success" });
      }

      case "getPP5AcademicData": {
        const room = String(args[0] || "").trim();
        const term = String(args[1] || "1").trim();
        const subject = String(args[2] || "").trim();
        const students = await getStudentsByRoom(room);
        const [{ data: grades }, { data: evals }] = await Promise.all([
          sb.from("student_grades").select("*").eq("room", room).eq("subject_code", subject),
          sb.from("pp5_evaluations").select("*").eq("room", room).eq("subject_code", subject).eq("term", term),
        ]);
        return respond({
          status: "success",
          room,
          term,
          subject,
          students,
          grades: grades || [],
          evaluations: evals || [],
        });
      }

      case "getPP6Data":
      case "getPP6CommentsData": {
        const room = String(args[1] || "").trim();
        const term = String(args[2] || "1").trim();
        const students = await getStudentsByRoom(room);
        const [{ data: comments }, { data: grades }, { data: evals }] = await Promise.all([
          sb.from("student_comments").select("*").eq("room", room).eq("term", term),
          sb.from("student_grades").select("*").eq("room", room),
          sb.from("pp5_evaluations").select("*").eq("room", room).eq("term", term),
        ]);
        return respond({ status: "success", students, comments: comments || [], grades: grades || [], evaluations: evals || [] });
      }

      case "getTermReportData": {
        const room = String(args[0] || "").trim();
        const students = await getStudentsByRoom(room);
        const { data: att } = await sb.from("attendance_records").select("*").eq("room", room);
        return respond({ status: "success", room, students, attendance: att || [] });
      }

      case "getSchoolTerms": {
        const { data } = await sb
          .from("duty_settings")
          .select("value")
          .eq("key", "documents_school_terms_v1")
          .maybeSingle();
        let terms = null;
        if (data?.value) {
          try { terms = JSON.parse(String(data.value)); } catch (_e) { terms = null; }
        }
        return respond({ success: true, terms });
      }

      case "saveSchoolTerms": {
        const terms = (args[0] || {}) as Record<string, unknown>;
        const { error } = await sb.from("duty_settings").upsert(
          {
            key: "documents_school_terms_v1",
            value: JSON.stringify(terms),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" },
        );
        if (error) throw error;
        return respond({ success: true, terms });
      }

      default:
        return json({ ok: false, error: `Unknown documents action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
