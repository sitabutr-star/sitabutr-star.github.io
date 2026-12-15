import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { notifyParentsWithPush } from "../_shared/notify.ts";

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

function normalizeStudentId(v: unknown): string {
  let s = String(v ?? "").trim();
  if (s.startsWith("'")) s = s.slice(1).trim();
  if (/^\d+$/.test(s) && s.length < 5) s = s.padStart(5, "0");
  return s;
}

async function resolveActorFromToken(sb: ReturnType<typeof createClient>, req: Request) {
  try {
    const token = String(req.headers.get("x-sitabutr-token") || "").trim();
    if (!token) return null;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const tokenHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: sess } = await sb
      .from("portal_sessions")
      .select("user_id, display_name, is_admin, expires_at")
      .eq("token_hash", tokenHash)
      .is("revoked_at", null)
      .maybeSingle();
    if (!sess || new Date(sess.expires_at).getTime() < Date.now()) return null;
    const uid = String(sess.user_id || "").trim();
    const { data: tRow } = await sb
      .from("teachers")
      .select("teacher_id, prefix, first_name, last_name")
      .ilike("teacher_id", uid)
      .maybeSingle();
    const fullName = tRow
      ? `${tRow.prefix || ""}${tRow.first_name || ""} ${tRow.last_name || ""}`.trim()
      : String(sess.display_name || uid);
    return {
      uid,
      fullName,
      firstName: String(tRow?.first_name || "").trim(),
      isAdmin: Boolean(sess.is_admin || uid.toLowerCase() === "admin"),
    };
  } catch (_) {
    return null;
  }
}

function normalizeRoomName(str: unknown): string {
  let s = String(str ?? "").trim();
  s = s
    .replace(/ประถมศึกษาปีที่\s*/g, "ป.")
    .replace(/มัธยมศึกษาปีที่\s*/g, "ม.")
    .replace(/อนุบาลปีที่\s*/g, "อ.")
    .replace(/เตรียมอนุบาล/g, "เตรียมอนุบาล")
    .replace(/\s+/g, "");
  return s;
}

function normalizeTermName(str: unknown): string {
  const s = String(str ?? "").trim();
  if (!s) return "";
  const m = s.match(/([12])/);
  return m ? m[1] : s;
}

function formatToThaiDateString(isoDateStr: string): string {
  if (!isoDateStr) return "";
  if (isoDateStr.includes("/")) return isoDateStr;
  const parts = isoDateStr.split("-");
  if (parts.length !== 3) return isoDateStr;
  const year = parseInt(parts[0], 10) + 543;
  return `${parts[2]}/${parts[1]}/${year}`;
}

function parseIsoDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [d, m, y] = dateStr.split("/");
    let yr = parseInt(y, 10);
    if (yr > 2400) yr -= 543;
    return `${yr}-${m}-${d}`;
  }
  return dateStr;
}

function getRoomSortKey(roomName: string): number {
  const s = String(roomName || "").trim();
  let base = 900;
  if (s.includes("เตรียม")) base = 100;
  else if (s.startsWith("อ.")) base = 200;
  else if (s.startsWith("ป.")) base = 300;
  else if (s.startsWith("ม.")) base = 400;
  const nums = s.match(/\d+/g) || ["0", "0"];
  const grade = parseInt(nums[0] || "0", 10);
  const roomNo = parseInt(nums[1] || "0", 10);
  return base * 1000 + grade * 100 + roomNo;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const args = Array.isArray(body?.args) ? body.args : [];
    const sb = getSupabase();

    const getRoomsList = async (): Promise<string[]> => {
      const { data, error } = await sb.from("students").select("room");
      if (error) throw error;
      const set = new Set<string>();
      for (const r of data || []) {
        const rm = String(r.room || "").trim();
        if (rm) set.add(rm);
      }
      return Array.from(set).sort((a, b) => getRoomSortKey(a) - getRoomSortKey(b));
    };

    const getStudentsByRoom = async (roomName: string) => {
      const { data, error } = await sb
        .from("students")
        .select("student_id, seat_no, prefix, first_name, last_name")
        .eq("room", String(roomName || "").trim())
        .order("seat_no", { ascending: true });
      if (error) throw error;
      return (data || []).map((s) => ({
        id: normalizeStudentId(s.student_id),
        number: Number(s.seat_no) || 0,
        name: `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim(),
        curriculumId: "",
      }));
    };

    const getSubjectsList = async (): Promise<string[]> => {
      const { data, error } = await sb.from("room_subjects").select("subject_name");
      if (error) throw error;
      const set = new Set<string>();
      for (const r of data || []) {
        const n = String(r.subject_name || "").trim();
        if (n) set.add(n);
      }
      return Array.from(set).sort((a, b) => a.localeCompare(b, "th"));
    };

    const getTeachersList = async (): Promise<string[]> => {
      const { data: rsData } = await sb.from("room_subjects").select("teacher_name");
      const set = new Set<string>();
      for (const r of rsData || []) {
        const raw = String(r.teacher_name || "");
        for (const part of raw.split(",")) {
          const t = part.trim();
          if (t) set.add(t);
        }
      }
      if (set.size === 0) {
        const { data: tData } = await sb.from("teachers").select("full_name");
        for (const t of tData || []) {
          const n = String(t.full_name || "").trim();
          if (n) set.add(n);
        }
      }
      return Array.from(set).sort((a, b) => a.localeCompare(b, "th"));
    };

    const getSubjectsByRoom = async (roomName: string) => {
      const rm = String(roomName || "").trim();
      if (!rm) return [];
      const { data, error } = await sb
        .from("room_subjects")
        .select("subject_code, subject_name, category")
        .eq("room", rm);
      if (error) throw error;
      const seen = new Set<string>();
      const out: { code: string; label: string; category: string }[] = [];
      for (const r of data || []) {
        const code = String(r.subject_code || "").trim();
        const name = String(r.subject_name || "").trim();
        const key = (code || name).toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const label = code && name && code !== name ? `${code} ${name}` : name || code;
        out.push({
          code: code || name,
          label,
          category: String(r.category || "พื้นฐาน"),
        });
      }
      return out;
    };

    const getStudentsAndAttendance = async (
      roomName: string,
      dateStr: string,
      mode: string,
      subject: string,
      teacher: string,
      period: string,
    ) => {
      const students = await getStudentsByRoom(roomName);
      const isoDate = parseIsoDate(dateStr);
      const m = mode === "subject" ? "subject" : "homeroom";
      let q = sb
        .from("attendance_records")
        .select("student_id, status, note, lesson_topic, period")
        .eq("room", String(roomName || "").trim())
        .eq("record_date", isoDate)
        .eq("mode", m);
      if (m === "subject") {
        if (subject) q = q.eq("subject", String(subject).trim());
        if (teacher) q = q.eq("teacher", String(teacher).trim());
        if (period !== undefined && period !== null) q = q.eq("period", String(period).trim());
      }
      const { data, error } = await q;
      if (error) throw error;
      const attendanceRecords: Record<string, { status: string; remark: string; isPreFilled?: boolean }> = {};
      let content = "";
      for (const row of data || []) {
        attendanceRecords[normalizeStudentId(row.student_id)] = {
          status: String(row.status || ""),
          remark: String(row.note || ""),
        };
        if (row.lesson_topic) content = String(row.lesson_topic);
      }

      // Homeroom Pre-Fill from Student Face Scan (only for students NOT yet saved by Homeroom Teacher)
      if (m === "homeroom" && students.length > 0) {
        const stuIds = students.map((s) => s.id).filter(Boolean);
        const queryIds = Array.from(new Set(stuIds.flatMap((id) => [id, String(id).replace(/^0+/, "")].filter(Boolean))));
        if (queryIds.length > 0) {
          const { data: scanRows } = await sb
            .from("work_attendance_logs")
            .select("person_id, log_time, status, direction")
            .eq("log_date", isoDate)
            .in("person_id", queryIds)
            .order("log_time", { ascending: true });
          const firstScanMap: Record<string, { log_time: string; status: string; dir: string }> = {};
          for (const sc of scanRows || []) {
            const sid = normalizeStudentId(sc.person_id);
            if (!sid) continue;
            const dir = String(sc.direction || "").toUpperCase();
            if (!firstScanMap[sid] || (dir === "IN" && firstScanMap[sid].dir !== "IN")) {
              firstScanMap[sid] = { log_time: String(sc.log_time || ""), status: String(sc.status || ""), dir };
            }
          }
          for (const sid of Object.keys(firstScanMap)) {
            if (!attendanceRecords[sid]) {
              const sc = firstScanMap[sid];
              const isLate = sc.status.includes("สาย");
              const tShort = sc.log_time.slice(0, 5);
              attendanceRecords[sid] = {
                status: isLate ? "สาย" : "มา",
                remark: isLate ? `สแกนหน้า ${tShort} น. (มาสาย-นำร่อง)` : `สแกนหน้า ${tShort} น. (นำร่อง)`,
                isPreFilled: true,
              };
            }
          }
        }
      }
      return {
        students,
        attendanceRecords,
        period: period || "",
        content,
      };
    };

    switch (action) {
      case "getInitialData": {
        const [rooms, subjects, teachers, actor, clsRes, hrRes, mainCfg] = await Promise.all([
          getRoomsList(),
          getSubjectsList(),
          getTeachersList(),
          resolveActorFromToken(sb, req),
          sb.from("classrooms").select("room, homeroom_teacher_1_name, homeroom_teacher_2_name"),
          sb.from("schedule_homerooms").select("room, teacher_name"),
          sb.from("school_settings").select("academic_year, current_term, holidays_json").eq("key", "MAIN").maybeSingle(),
        ]);
        const myHomeroomRooms: string[] = [];
        if (actor && (actor.firstName || actor.fullName)) {
          const hrSources = (clsRes.data && clsRes.data.length > 0)
            ? clsRes.data.map((c) => ({ room: c.room, teacher_name: `${c.homeroom_teacher_1_name || ""} ${c.homeroom_teacher_2_name || ""}`.trim() }))
            : (hrRes.data || []);
          for (const h of hrSources) {
            const tn = String(h.teacher_name || "");
            if ((actor.firstName && tn.includes(actor.firstName)) || (actor.fullName && tn.includes(actor.fullName))) {
              if (h.room) myHomeroomRooms.push(String(h.room));
            }
          }
        }
        return json({
          ok: true,
          result: {
            rooms,
            subjects,
            teachers,
            myTeacherName: actor?.fullName || "",
            myHomeroomRooms,
            webAppUrl: "./teacher-grades.html",
            academicYear: String(mainCfg.data?.academic_year || new Date().getFullYear() + 543),
            currentTerm: String(mainCfg.data?.current_term || "1"),
            holidays: Array.isArray(mainCfg.data?.holidays_json) ? mainCfg.data?.holidays_json : [],
          },
        });
      }

      case "getRoomsList":
        return json({ ok: true, result: await getRoomsList() });

      case "getStudentsList":
      case "getStudentsByRoom":
        return json({ ok: true, result: await getStudentsByRoom(String(args[0] || "")) });

      case "getSubjectsList":
        return json({ ok: true, result: await getSubjectsList() });

      case "getSubjectsByRoom":
        return json({ ok: true, result: await getSubjectsByRoom(String(args[0] || "")) });

      case "getTeachersList":
        return json({ ok: true, result: await getTeachersList() });

      case "getStudentsAndAttendance":
        return json({
          ok: true,
          result: await getStudentsAndAttendance(
            String(args[0] || ""),
            String(args[1] || ""),
            String(args[2] || "homeroom"),
            String(args[3] || ""),
            String(args[4] || ""),
            String(args[5] || ""),
          ),
        });

      case "submitAttendance":
      case "saveAttendanceData": {
        const list = Array.isArray(args[0]) ? args[0] : [];
        if (list.length === 0) return json({ ok: true, result: { status: "success" } });
        const first = list[0];
        const isoDate = parseIsoDate(String(first.date || ""));
        const thaiDate = formatToThaiDateString(isoDate);
        const mode = first.mode === "subject" ? "subject" : "homeroom";
        const room = String(first.roomId || "").trim();
        const subject = String(first.subject || (mode === "subject" ? "" : "โฮมรูม")).trim();
        const teacher = String(first.teacher || "").trim();
        const period = mode === "subject" ? String(first.period || "").trim() : "";

        const { data: mainYearRow } = await sb.from("school_settings").select("academic_year").eq("key", "MAIN").maybeSingle();
        const acYear = String(mainYearRow?.academic_year || new Date().getFullYear() + 543);

        // Delete existing matching batch so re-saving updates cleanly
        let del = sb
          .from("attendance_records")
          .delete()
          .eq("record_date", isoDate)
          .eq("mode", mode)
          .eq("room", room)
          .eq("subject", subject);
        if (mode === "subject") {
          del = del.eq("period", period).eq("teacher", teacher);
        }
        await del;

        const subjCodeClean = String((list[0] && (list[0] as Record<string, unknown>).subjectCode) || subject || "").split(" ")[0].trim();
        const rows = list.map((item: Record<string, unknown>) => ({
          record_date: isoDate,
          record_time: thaiDate,
          mode,
          academic_year: acYear,
          subject: String(item.subject || subject),
          subject_code: String(item.subjectCode || subjCodeClean || ""),
          teacher: String(item.teacher || teacher),
          room: String(item.roomId || room),
          student_id: normalizeStudentId(item.studentId),
          student_no: Number(item.studentNumber) || 0,
          student_name: String(item.studentName || ""),
          status: String(item.status || "มา"),
          note: String(item.remark || ""),
          period: mode === "subject" ? String(item.period || period) : "",
          lesson_topic: mode === "subject" ? String(item.content || "") : "",
        }));

        const { error } = await sb.from("attendance_records").insert(rows);
        if (error) throw error;

        // Notify parents immediately when a student is marked ขาด / สาย / ลา
        const alertRows = rows.filter(
          (r: Record<string, unknown>) =>
            r.student_id && /^(ขาด|สาย|ลา|ป่วย|กิจ)/.test(String(r.status || "").trim()),
        );
        if (alertRows.length > 0) {
          await Promise.all(
            alertRows.map((r: Record<string, unknown>) =>
              notifyParentsWithPush(sb, {
                studentIds: [String(r.student_id)],
                title: `📋 แจ้งเตือนการเข้าเรียน (${String(r.status)})`,
                body: `${String(r.student_name || r.student_id)} (${String(r.room || "-")}) · ${String(r.subject || "โฮมรูม")} วันที่ ${thaiDate}`,
                category: "attendance",
                url: "./?tab=attendance",
                tag: `parent-att-${String(r.student_id)}-${isoDate}-${Date.now()}`,
                payload: { studentId: r.student_id, date: isoDate, status: r.status, room: r.room },
              }),
            ),
          );
        }

        await sb.from("activity_logs").insert({
          role: "Attendance",
          user_id: teacher || "attendance",
          user_name: teacher || "เช็คชื่อนักเรียน",
          action: "submitAttendance",
          detail: `${room} | ${mode} | ${subject} | ${rows.length} คน`,
        });

        return json({ ok: true, result: { status: "success" } });
      }

      case "getDailyReportData": {
        const roomId = String(args[0] || "");
        const dateStr = String(args[1] || "");
        const subject = String(args[2] || "");
        const teacher = String(args[3] || "");
        const res = await getStudentsAndAttendance(roomId, dateStr, "subject", subject, teacher, "");
        return json({
          ok: true,
          result: {
            roomId,
            dateStr: formatToThaiDateString(dateStr),
            subject,
            teacher,
            period: res.period,
            content: res.content,
            attendance: res.attendanceRecords,
            students: res.students,
          },
        });
      }

      case "getAcademicYearReportData": {
        const roomId = String(args[0] || "").trim();
        const students = await getStudentsByRoom(roomId);
        const { data, error } = await sb
          .from("attendance_records")
          .select("*")
          .eq("room", roomId)
          .eq("mode", "subject")
          .order("record_date", { ascending: true });
        if (error) throw error;

        const lessonsMap: Record<string, {
          date: string;
          period: string;
          subject: string;
          teacher: string;
          content: string;
          total: number;
          absentCount: number;
          absentees: { number: string; name: string }[];
        }> = {};

        for (const row of data || []) {
          const dStr = formatToThaiDateString(String(row.record_date));
          const key = `${dStr}|||${row.period || ""}|||${row.subject || ""}|||${row.teacher || ""}|||${row.lesson_topic || ""}`;
          if (!lessonsMap[key]) {
            lessonsMap[key] = {
              date: dStr,
              period: String(row.period || ""),
              subject: String(row.subject || ""),
              teacher: String(row.teacher || ""),
              content: String(row.lesson_topic || ""),
              total: 0,
              absentCount: 0,
              absentees: [],
            };
          }
          lessonsMap[key].total++;
          if (row.status === "ขาด") {
            lessonsMap[key].absentCount++;
            lessonsMap[key].absentees.push({
              number: String(row.student_no || ""),
              name: String(row.student_name || ""),
            });
          }
        }
        return json({
          ok: true,
          result: {
            roomName: roomId,
            totalStudents: students.length,
            lessons: Object.values(lessonsMap),
          },
        });
      }

      case "getDailySummaryReportData": {
        const roomName = String(args[0] || "").trim();
        const dateStr = String(args[1] || "");
        const isoDate = parseIsoDate(dateStr);
        const targetDateStr = formatToThaiDateString(isoDate);
        const students = await getStudentsByRoom(roomName);
        const { data, error } = await sb
          .from("attendance_records")
          .select("*")
          .eq("room", roomName)
          .eq("record_date", isoDate)
          .eq("mode", "subject");
        if (error) throw error;

        const lessonsMap: Record<string, {
          period: string;
          subject: string;
          teacher: string;
          content: string;
          total: number;
          absentCount: number;
          absentees: { number: string; name: string }[];
        }> = {};
        const debugRows: unknown[] = [];

        for (const row of data || []) {
          debugRows.push({
            date: targetDateStr,
            mode: "รายวิชา",
            subject: row.subject,
            teacher: row.teacher,
            room: row.room,
            status: row.status,
            period: row.period,
            content: row.lesson_topic,
          });
          const key = `${row.period || ""}|||${row.subject || ""}|||${row.teacher || ""}|||${row.lesson_topic || ""}`;
          if (!lessonsMap[key]) {
            lessonsMap[key] = {
              period: String(row.period || ""),
              subject: String(row.subject || ""),
              teacher: String(row.teacher || ""),
              content: String(row.lesson_topic || ""),
              total: 0,
              absentCount: 0,
              absentees: [],
            };
          }
          lessonsMap[key].total++;
          if (row.status === "ขาด") {
            lessonsMap[key].absentCount++;
            lessonsMap[key].absentees.push({
              number: String(row.student_no || ""),
              name: String(row.student_name || ""),
            });
          }
        }

        const lessons = Object.values(lessonsMap).sort((a, b) => {
          const n = (s: string) => {
            const m = s.match(/\d+/);
            return m ? parseInt(m[0], 10) : 999;
          };
          return n(a.period) - n(b.period);
        });

        return json({
          ok: true,
          result: {
            roomName,
            dateStr: targetDateStr,
            totalStudents: students.length,
            lessons,
            debugRows,
          },
        });
      }

      case "getGradeInitData": {
        const [rooms, actor, rsRes, mainCfg, termRes] = await Promise.all([
          getRoomsList(),
          resolveActorFromToken(sb, req),
          sb.from("room_subjects").select("room, subject_code, subject_name, category, teacher_name"),
          sb.from("school_settings").select("academic_year, current_term").eq("key", "MAIN").maybeSingle(),
          sb.from("duty_settings").select("value").eq("key", "documents_school_terms_v1").maybeSingle(),
        ]);
        if (rsRes.error) throw rsRes.error;
        let currentYear = parseInt(String(mainCfg.data?.academic_year || ""), 10) || (new Date().getFullYear() + 543);
        if (!mainCfg.data?.academic_year && termRes.data?.value) {
          try {
            const parsed = JSON.parse(String(termRes.data.value));
            if (parsed?.academicYear) currentYear = parseInt(String(parsed.academicYear), 10) || currentYear;
          } catch (_) {}
        }

        const seen = new Set<string>();
        const mySeen = new Set<string>();
        const myRoomsSet = new Set<string>();
        const subjects: Record<string, unknown>[] = [];
        const mySubjects: Record<string, unknown>[] = [];
        const fn = actor?.firstName || "";

        for (const r of rsRes.data || []) {
          const code = String(r.subject_code || r.subject_name || "").trim();
          const name = String(r.subject_name || code).trim();
          const rm = String(r.room || "").trim();
          const tName = String(r.teacher_name || "");
          if (!code) continue;
          const item = {
            code,
            name,
            category: String(r.category || "พื้นฐาน"),
            curriculumId: "",
            gradeLevel: rm,
            programName: "",
          };
          if (!seen.has(`${rm}|||${code}`)) {
            seen.add(`${rm}|||${code}`);
            subjects.push(item);
          }
          if (fn && tName.includes(fn)) {
            if (rm) myRoomsSet.add(rm);
            if (!mySeen.has(`${rm}|||${code}`)) {
              mySeen.add(`${rm}|||${code}`);
              mySubjects.push(item);
            }
          }
        }
        return json({
          ok: true,
          result: {
            rooms,
            subjects,
            myRooms: Array.from(myRoomsSet),
            mySubjects,
            myTeacherName: actor?.fullName || "",
            isAdmin: Boolean(actor?.isAdmin),
            currentYear,
          },
        });
      }

      case "getOnlineExamScoresForGrade": {
        const roomName = String(args[0] || "").trim();
        const subjectCode = String(args[1] || "").trim().toLowerCase();
        const students = await getStudentsByRoom(roomName);
        const stuIds = students.map((s) => s.id).filter(Boolean);
        if (stuIds.length === 0) return json({ ok: true, result: { exams: [], scoresByExam: {} } });

        const [{ data: examsData }, { data: reportsData }] = await Promise.all([
          sb.from("exams").select("exam_id, exam_name, subject_id, subject_code, rooms, questions_json, teacher_id"),
          sb.from("exam_reports").select("exam_id, student_id, score, subject_name, subject_code, room").in("student_id", stuIds),
        ]);

        const examMetaMap: Record<string, { examId: string; examName: string; subjectId: string; subjectCode: string; maxScore: number }> = {};
        for (const ex of examsData || []) {
          const eid = String(ex.exam_id || "").trim();
          if (!eid) continue;
          const qArr = Array.isArray(ex.questions_json) ? ex.questions_json : [];
          const cleanCode = String(ex.subject_code || ex.subject_id || "").replace(/\([0-9]+\)$/, "").trim();
          examMetaMap[eid] = {
            examId: eid,
            examName: String(ex.exam_name || eid),
            subjectId: String(ex.subject_id || ""),
            subjectCode: cleanCode,
            maxScore: qArr.length > 0 ? qArr.length : 20,
          };
        }

        const scoresByExam: Record<string, Record<string, { score: number; maxScore: number }>> = {};
        const countsByExam: Record<string, number> = {};
        for (const rep of reportsData || []) {
          const eid = String(rep.exam_id || "").trim();
          const sid = normalizeStudentId(rep.student_id);
          if (!eid || !sid) continue;
          if (!examMetaMap[eid]) {
            const repCode = String(rep.subject_code || rep.subject_name || "").split(" - ")[0].replace(/\([0-9]+\)$/, "").trim();
            examMetaMap[eid] = {
              examId: eid,
              examName: String(rep.subject_name || eid),
              subjectId: String(rep.subject_name || ""),
              subjectCode: repCode,
              maxScore: 20,
            };
          }
          if (!scoresByExam[eid]) scoresByExam[eid] = {};
          const sc = Number(rep.score) || 0;
          scoresByExam[eid][sid] = { score: sc, maxScore: examMetaMap[eid].maxScore };
          countsByExam[eid] = (countsByExam[eid] || 0) + 1;
        }

        const exams = Object.keys(scoresByExam).map((eid) => ({
          ...examMetaMap[eid],
          count: countsByExam[eid] || 0,
        })).sort((a, b) => {
          const aExact = subjectCode && a.subjectCode.toLowerCase() === subjectCode ? 0 : 1;
          const bExact = subjectCode && b.subjectCode.toLowerCase() === subjectCode ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
          const aMatch = subjectCode && (a.subjectId.toLowerCase().includes(subjectCode) || a.examName.toLowerCase().includes(subjectCode)) ? 0 : 1;
          const bMatch = subjectCode && (b.subjectId.toLowerCase().includes(subjectCode) || b.examName.toLowerCase().includes(subjectCode)) ? 0 : 1;
          return aMatch - bMatch;
        });

        return json({ ok: true, result: { exams, scoresByExam } });
      }

      case "getStudentGrades": {
        const roomName = String(args[0] || "").trim();
        const subjectCode = String(args[1] || "").trim();
        const academicYear = String(args[2] || "").trim();
        const students = await getStudentsByRoom(roomName);
        const { data, error } = await sb
          .from("student_grades")
          .select("*")
          .eq("academic_year", academicYear)
          .eq("room", roomName)
          .eq("subject_code", subjectCode);
        if (error) throw error;
        const gradesMap: Record<string, unknown> = {};
        for (const row of data || []) {
          const sc = (row.scores || {}) as Record<string, unknown>;
          gradesMap[normalizeStudentId(row.student_id)] = {
            category: row.category || "พื้นฐาน",
            t1_collect: sc.t1_collect ?? "",
            t1_exam: sc.t1_exam ?? "",
            t2_collect: sc.t2_collect ?? "",
            t2_exam: sc.t2_exam ?? "",
            remedial_result: row.grade_result || "",
          };
        }
        return json({
          ok: true,
          result: {
            students,
            gradesMap,
            curriculumMap: {},
            studentSubjectMap: {},
          },
        });
      }

      case "saveStudentGrades": {
        const roomName = String(args[0] || "").trim();
        const subjectCode = String(args[1] || "").trim();
        const academicYear = String(args[2] || "").trim();
        const gradeLevel = String(args[3] || "").trim();
        const category = String(args[4] || "พื้นฐาน").trim();
        const records = Array.isArray(args[5]) ? args[5] : [];
        if (!roomName || !subjectCode || !academicYear || records.length === 0) {
          return json({ ok: false, error: "ข้อมูลไม่ครบถ้วน" }, 400);
        }
        const rows = records.map((r: Record<string, unknown>) => {
          const t1c = r.t1_collect !== "" && r.t1_collect !== undefined ? Number(r.t1_collect) : 0;
          const t1e = r.t1_exam !== "" && r.t1_exam !== undefined ? Number(r.t1_exam) : 0;
          const t2c = r.t2_collect !== "" && r.t2_collect !== undefined ? Number(r.t2_collect) : 0;
          const t2e = r.t2_exam !== "" && r.t2_exam !== undefined ? Number(r.t2_exam) : 0;
          return {
            academic_year: academicYear,
            room: roomName,
            subject_code: subjectCode,
            grade_level: gradeLevel,
            category,
            student_id: normalizeStudentId(r.studentId),
            scores: {
              t1_collect: r.t1_collect ?? "",
              t1_exam: r.t1_exam ?? "",
              t2_collect: r.t2_collect ?? "",
              t2_exam: r.t2_exam ?? "",
            },
            total_score: t1c + t1e + t2c + t2e,
            grade_result: String(r.remedial_result || ""),
            updated_at: new Date().toISOString(),
          };
        });
        const { error } = await sb
          .from("student_grades")
          .upsert(rows, { onConflict: "academic_year,room,subject_code,category,student_id" });
        if (error) throw error;
        return json({ ok: true, result: { status: "success", saved: rows.length } });
      }

      case "getCurriculumByGrade": {
        const gradeName = String(args[0] || "").trim();
        let list = await getSubjectsByRoom(gradeName);
        if (list.length === 0 && gradeName) {
          const { data: rsGrade } = await sb
            .from("room_subjects")
            .select("subject_code, subject_name, category")
            .ilike("room", `${gradeName.split("/")[0]}%`);
          const seen = new Set<string>();
          list = [];
          for (const r of rsGrade || []) {
            const code = String(r.subject_code || r.subject_name || "").trim();
            if (!code || seen.has(code)) continue;
            seen.add(code);
            list.push({ code, label: String(r.subject_name || code), category: String(r.category || "พื้นฐาน") });
          }
        }
        if (list.length === 0) {
          return json({
            ok: true,
            result: { status: "empty", message: "ไม่พบรายวิชาสำหรับห้องเรียนนี้" },
          });
        }
        const subjects = list.map((s, idx) => ({
          itemId: `RS_${idx + 1}`,
          curriculumId: gradeName,
          category: s.category,
          subjectCodeS1: s.code,
          subjectNameS1: s.label,
          sortOrder: idx + 1,
        }));
        return json({ ok: true, result: { status: "success", subjects } });
      }

      case "getPP5DataWithGrades": {
        const roomName = String(args[0] || "").trim();
        const subjectCode = String(args[1] || "").trim();
        const term = String(args[2] || "").trim();
        const students = await getStudentsByRoom(roomName);
        const [{ data: gradesData }, { data: evalData }] = await Promise.all([
          sb.from("student_grades").select("*").eq("room", roomName).eq("subject_code", subjectCode),
          sb
            .from("pp5_evaluations")
            .select("*")
            .eq("room", roomName)
            .eq("subject_code", subjectCode)
            .eq("term", term),
        ]);
        const gMap: Record<string, Record<string, unknown>> = {};
        for (const g of gradesData || []) gMap[normalizeStudentId(g.student_id)] = g;
        const eMap: Record<string, Record<string, unknown>> = {};
        for (const ev of evalData || []) {
          eMap[normalizeStudentId(ev.student_id)] = (ev.eval_data || {}) as Record<string, unknown>;
        }
        const mapped = students.map((stu) => {
          const g = gMap[stu.id];
          const sc = (g?.scores || {}) as Record<string, unknown>;
          const mid = sc.t1_collect ?? "";
          const fin = sc.t2_collect ?? "";
          const tot =
            mid !== "" || fin !== ""
              ? (Number(mid) || 0) + (Number(fin) || 0)
              : "";
          return {
            id: stu.id,
            number: stu.number,
            name: stu.name,
            grades: {
              midterm: mid,
              midexam: sc.t1_exam ?? "",
              final: fin,
              total: tot,
              grade: String(g?.grade_result || ""),
            },
            evals: eMap[stu.id] || {},
          };
        });
        return json({ ok: true, result: { status: "success", students: mapped } });
      }

      case "savePP5EvaluationSingle": {
        const roomName = String(args[0] || "").trim();
        const subjectCode = String(args[1] || "").trim();
        const term = String(args[2] || "").trim();
        const evalType = String(args[3] || "all").trim();
        const evalsData = (args[4] || {}) as Record<string, unknown>;

        const { data: existing } = await sb
          .from("pp5_evaluations")
          .select("student_id, eval_data")
          .eq("room", roomName)
          .eq("subject_code", subjectCode)
          .eq("term", term)
          .eq("eval_type", "all");
        const exMap: Record<string, Record<string, unknown>> = {};
        for (const row of existing || []) {
          exMap[normalizeStudentId(row.student_id)] = (row.eval_data || {}) as Record<string, unknown>;
        }

        const upserts = Object.entries(evalsData).map(([sid, val]) => {
          const id = normalizeStudentId(sid);
          const merged = { ...(exMap[id] || {}), [evalType]: val };
          return {
            room: roomName,
            subject_code: subjectCode,
            term,
            eval_type: "all",
            student_id: id,
            eval_data: merged,
            updated_at: new Date().toISOString(),
          };
        });
        if (upserts.length > 0) {
          const { error } = await sb
            .from("pp5_evaluations")
            .upsert(upserts, { onConflict: "room,subject_code,term,eval_type,student_id" });
          if (error) throw error;
        }
        return json({ ok: true, result: { status: "success" } });
      }

      case "getStudentCommentsData": {
        const roomName = String(args[0] || "").trim();
        const term = normalizeTermName(args[1]);
        const cleanRoom = normalizeRoomName(roomName);
        const students = await getStudentsByRoom(roomName);
        const { data, error } = await sb
          .from("student_comments")
          .select("*")
          .eq("room", cleanRoom);
        if (error) throw error;

        const teacherMap: Record<string, unknown> = {};
        const allTeacherMap: Record<string, Record<string, unknown>> = {};
        const parentMap: Record<string, unknown> = {};
        const allParentMap: Record<string, Record<string, unknown>> = {};

        for (const row of data || []) {
          const sId = normalizeStudentId(row.student_id);
          const rTerm = normalizeTermName(row.term);
          if (row.teacher_comment && Object.keys(row.teacher_comment).length > 0) {
            if (!allTeacherMap[sId]) allTeacherMap[sId] = {};
            allTeacherMap[sId][rTerm] = row.teacher_comment;
            if (!term || rTerm === term) teacherMap[sId] = row.teacher_comment;
          }
          if (row.parent_comment && Object.keys(row.parent_comment).length > 0) {
            if (!allParentMap[sId]) allParentMap[sId] = {};
            allParentMap[sId][rTerm] = row.parent_comment;
            if (!term || rTerm === term) parentMap[sId] = row.parent_comment;
          }
        }
        return json({
          ok: true,
          result: {
            status: "success",
            students,
            teacherComments: teacherMap,
            allTeacherComments: allTeacherMap,
            parentComments: parentMap,
            allParentComments: allParentMap,
          },
        });
      }

      case "saveTeacherComments": {
        const roomName = String(args[0] || "").trim();
        const cleanRoom = normalizeRoomName(roomName);
        const termStr = normalizeTermName(args[1]);
        const records = Array.isArray(args[2]) ? args[2] : [];
        const now = new Date().toLocaleString("th-TH");

        const { data: existing } = await sb
          .from("student_comments")
          .select("student_id, parent_comment")
          .eq("room", cleanRoom)
          .eq("term", termStr);
        const pMap: Record<string, unknown> = {};
        for (const r of existing || []) pMap[normalizeStudentId(r.student_id)] = r.parent_comment || {};

        const upserts = records.map((rec: Record<string, unknown>) => {
          const sId = normalizeStudentId(rec.studentId);
          return {
            room: cleanRoom,
            term: termStr,
            student_id: sId,
            teacher_comment: { ...rec, studentId: sId, room: roomName, term: termStr, lastUpdated: now },
            parent_comment: pMap[sId] || {},
            updated_at: new Date().toISOString(),
          };
        });
        if (upserts.length > 0) {
          const { error } = await sb
            .from("student_comments")
            .upsert(upserts, { onConflict: "room,term,student_id" });
          if (error) throw error;
        }
        return json({ ok: true, result: { status: "success", savedCount: records.length } });
      }

      case "saveParentComment": {
        const sId = normalizeStudentId(args[0]);
        const roomName = String(args[1] || "").trim();
        const cleanRoom = normalizeRoomName(roomName);
        const termStr = normalizeTermName(args[2]);
        const parentData = (args[3] || {}) as Record<string, unknown>;
        const now = new Date().toLocaleString("th-TH");

        const { data: existing } = await sb
          .from("student_comments")
          .select("teacher_comment")
          .eq("room", cleanRoom)
          .eq("term", termStr)
          .eq("student_id", sId)
          .maybeSingle();

        const { error } = await sb.from("student_comments").upsert(
          {
            room: cleanRoom,
            term: termStr,
            student_id: sId,
            teacher_comment: existing?.teacher_comment || {},
            parent_comment: {
              ...parentData,
              studentId: sId,
              room: roomName,
              term: termStr,
              timestamp: now,
            },
            updated_at: new Date().toISOString(),
          },
          { onConflict: "room,term,student_id" },
        );
        if (error) throw error;
        return json({ ok: true, result: { status: "success" } });
      }

      case "getParentFormSettings": {
        const { data } = await sb
          .from("attendance_settings")
          .select("value")
          .eq("key", "PARENT_FORM_URL")
          .maybeSingle();
        const formUrl = data?.value || "";
        return json({
          ok: true,
          result: {
            status: "success",
            hasForm: Boolean(formUrl && formUrl.startsWith("http")),
            formUrl,
            formId: "",
          },
        });
      }

      case "saveParentFormUrl": {
        const cleanUrl = String(args[0] || "").trim();
        const { error } = await sb
          .from("attendance_settings")
          .upsert({ key: "PARENT_FORM_URL", value: cleanUrl, updated_at: new Date().toISOString() });
        if (error) throw error;
        return json({ ok: true, result: { status: "success", formUrl: cleanUrl } });
      }

      case "setupParentGoogleForm": {
        const { data } = await sb
          .from("attendance_settings")
          .select("value")
          .eq("key", "PARENT_FORM_URL")
          .maybeSingle();
        return json({
          ok: true,
          result: {
            success: true,
            status: "success",
            url: data?.value || "",
            formUrl: data?.value || "",
            message: "ระบบบันทึกข้อมูลลงฐานข้อมูลกลาง Supabase โดยตรงแล้ว",
          },
        });
      }

      default:
        return json({ ok: false, error: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    const msg = err && typeof err === "object" && "message" in err
      ? String((err as { message: unknown }).message)
      : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
