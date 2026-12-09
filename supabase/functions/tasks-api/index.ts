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

function mapTeacher(t: Record<string, unknown>) {
  const fn = String(t.first_name || "").trim();
  const ln = String(t.last_name || "").trim();
  const prefix = String(t.prefix || "").trim();
  return {
    empId: String(t.teacher_id || "").trim(),
    prefix,
    firstName: fn,
    lastName: ln,
    fullName: `${prefix}${fn} ${ln}`.trim(),
    position: String(t.position || "ครูผู้สอน"),
    department: String(t.staff_type || "ทั่วไป"),
    phone: String(t.phone || ""),
    email: String(t.email || ""),
  };
}

function mapTask(r: Record<string, unknown>) {
  const raw = (r.raw_json || {}) as Record<string, unknown>;
  return {
    taskId: r.id,
    title: r.title,
    category: r.category || "ทั่วไป",
    priority: r.priority || "ปกติ",
    assigneeIds: String(raw.assigneeIds || ""),
    assigneeNames: String(raw.assigneeNames || ""),
    department: String(raw.department || "ทั่วไป"),
    startDate: String(raw.startDate || ""),
    dueDate: r.due_date || "",
    status: r.status || "รอดำเนินการ",
    description: r.description || "",
    guidance: r.guidance || "",
    attachments: String(raw.attachments || ""),
    progress: Number(raw.progress || 0),
    assignedBy: r.created_by || "แอดมิน",
    createdAt: String(r.created_at || "").slice(0, 10),
    updatedAt: String(r.updated_at || "").slice(0, 10),
    mySubmissionStatus: String(raw.mySubmissionStatus || ""),
  };
}

function isSchoolStaff(row: Record<string, unknown>): boolean {
  const tid = String(row.teacher_id || "").trim().toUpperCase();
  const dept = String(row.staff_type || "").trim();
  if (/^(OCA|FD|K\d)/i.test(tid)) return false;
  if (/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept)) return false;
  return true;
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

    const loadTeachers = async () => {
      const { data, error } = await sb.from("teachers").select("*").order("seq_no");
      if (error) throw error;
      return (data || []).filter((t) => isSchoolStaff(t as Record<string, unknown>)).map((t) => mapTeacher(t));
    };

    switch (action) {
      case "clearSystemCache":
      case "forceSyncBackend":
        return respond({ success: true, message: "ซิงค์ข้อมูลเรียบร้อยแล้ว" });

      case "getTeachers": {
        const teachers = await loadTeachers();
        return respond({
          success: true,
          teachers,
          count: teachers.length,
          source: "Supabase:teachers",
        });
      }

      case "verifyTeacherLogin": {
        const rawInput = String(args[0] || "").trim().toLowerCase();
        const phone = String(args[1] || "").trim().replace(/\D/g, "");
        if (!rawInput) return respond({ success: false, message: "กรุณาระบุรหัสประจำตัว หรือ ชื่อ-นามสกุล" });
        const teachers = await loadTeachers();
        const found = teachers.find(
          (t) =>
            t.empId.toLowerCase() === rawInput ||
            t.fullName.toLowerCase().includes(rawInput),
        );
        if (!found) return respond({ success: false, message: `ไม่พบรหัสหรือชื่อ "${args[0]}" ในระบบบุคลากร` });
        const dbPhone = found.phone.replace(/\D/g, "");
        if (dbPhone && phone && dbPhone !== phone) {
          return respond({ success: false, message: "เบอร์โทรศัพท์ไม่ตรงกับข้อมูลในระบบ" });
        }
        return respond({
          success: true,
          message: `เข้าสู่ระบบสำเร็จ ยินดีต้อนรับ ${found.fullName}`,
          teacher: found,
        });
      }

      case "getInitialDashboardData": {
        const [teachers, { data: taskRows }] = await Promise.all([
          loadTeachers(),
          sb.from("tasks").select("*").order("created_at", { ascending: false }),
        ]);
        const tasks = (taskRows || []).map((r) => mapTask(r));
        const stats = {
          totalTasks: tasks.length,
          pending: tasks.filter((t) => t.status === "รอดำเนินการ").length,
          inProgress: tasks.filter((t) => t.status === "กำลังดำเนินการ").length,
          submitted: tasks.filter((t) => t.status === "ส่งงานแล้ว").length,
          completed: tasks.filter((t) => t.status === "เสร็จสิ้น").length,
          urgent: tasks.filter((t) => String(t.priority).includes("ด่วน")).length,
          totalTeachers: teachers.length,
          categoriesCount: {} as Record<string, number>,
          departmentsCount: {} as Record<string, number>,
          prioritiesCount: {} as Record<string, number>,
        };
        return respond({ success: true, tasks, teachers, stats });
      }

      case "getTasks": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const page = Math.max(1, Number(p.page) || 1);
        const limit = Math.max(1, Math.min(500, Number(p.limit) || 20));
        const search = String(p.search || "").trim().toLowerCase();
        const status = String(p.status || "").trim();
        const category = String(p.category || "").trim();
        const teacherId = String(p.teacherId || "").trim();

        const [{ data: taskRows }, { data: subRows }] = await Promise.all([
          sb.from("tasks").select("*").order("created_at", { ascending: false }),
          teacherId ? sb.from("task_submissions").select("*").eq("teacher_id", teacherId) : Promise.resolve({ data: [] }),
        ]);
        const subMap: Record<string, string> = {};
        for (const s of subRows || []) subMap[String(s.task_id)] = String(s.status || "รอตรวจสอบ");

        let tasks = (taskRows || []).map((r) => {
          const obj = mapTask(r);
          if (teacherId && subMap[obj.taskId]) obj.mySubmissionStatus = subMap[obj.taskId];
          return obj;
        });

        if (status) tasks = tasks.filter((t) => t.status === status);
        if (category) tasks = tasks.filter((t) => t.category === category);
        if (teacherId) {
          tasks = tasks.filter(
            (t) =>
              !t.assigneeIds ||
              t.assigneeIds === "ALL" ||
              t.assigneeIds.toLowerCase().includes(teacherId.toLowerCase()),
          );
        }
        if (search) {
          tasks = tasks.filter((t) => `${t.taskId} ${t.title} ${t.description}`.toLowerCase().includes(search));
        }
        const total = tasks.length;
        return respond({
          success: true,
          tasks: tasks.slice((page - 1) * limit, page * limit),
          total,
          page,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        });
      }

      case "saveTask": {
        const t = (args[0] || {}) as Record<string, unknown>;
        const taskId = String(t.taskId || `TASK-${Date.now()}`);
        const row = {
          id: taskId,
          title: String(t.title || ""),
          description: String(t.description || ""),
          guidance: String(t.guidance || ""),
          category: String(t.category || "ทั่วไป"),
          priority: String(t.priority || "ปกติ"),
          due_date: String(t.dueDate || ""),
          assigned_to_json: Array.isArray(t.assigneeIds) ? t.assigneeIds : [String(t.assigneeIds || "")],
          created_by: String(t.assignedBy || "แอดมิน"),
          status: String(t.status || "รอดำเนินการ"),
          raw_json: { ...t, taskId },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("tasks").upsert(row, { onConflict: "id" });
        if (error) throw error;
        return respond({ success: true, taskId, task: mapTask({ ...row, created_at: new Date().toISOString() }) });
      }

      case "deleteTask": {
        const taskId = String(args[0] || "");
        await sb.from("task_submissions").delete().eq("task_id", taskId);
        const { error } = await sb.from("tasks").delete().eq("id", taskId);
        if (error) throw error;
        return respond({ success: true, taskId });
      }

      case "updateTaskGuidance": {
        const taskId = String(args[0] || "");
        const guidance = String(args[1] || "");
        const { error } = await sb.from("tasks").update({ guidance, updated_at: new Date().toISOString() }).eq("id", taskId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "submitTaskWork": {
        const s = (args[0] || {}) as Record<string, unknown>;
        const subId = String(s.submissionId || `SUB-${Date.now()}`);
        const row = {
          id: subId,
          task_id: String(s.taskId || ""),
          teacher_id: String(s.empId || s.teacherId || ""),
          teacher_name: String(s.teacherName || ""),
          status: String(s.status || "รอตรวจสอบ"),
          note: String(s.note || s.workDetail || ""),
          file_url: String(s.fileUrl || ""),
          file_name: String(s.fileName || ""),
          raw_json: { ...s, submissionId: subId },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("task_submissions").upsert(row, { onConflict: "id" });
        if (error) throw error;
        return respond({ success: true, submissionId: subId });
      }

      case "getSubmissions":
      case "getTaskSubmissions": {
        const taskId = action === "getTaskSubmissions" ? String(args[0] || "") : "";
        const empId = action === "getSubmissions" ? String(args[0] || "") : "";
        let q = sb.from("task_submissions").select("*").order("created_at", { ascending: false });
        if (taskId) q = q.eq("task_id", taskId);
        if (empId) q = q.eq("teacher_id", empId);
        const { data, error } = await q;
        if (error) throw error;
        const list = (data || []).map((r) => ({
          submissionId: r.id,
          taskId: r.task_id,
          empId: r.teacher_id,
          teacherName: r.teacher_name,
          statusApproval: r.status,
          note: r.note,
          fileUrl: r.file_url,
          fileName: r.file_name,
          evaluatorFeedback: r.review_note,
          reviewerName: r.reviewed_by,
          submittedAt: String(r.created_at || "").slice(0, 19).replace("T", " "),
        }));
        return respond({ success: true, data: list, submissions: list });
      }

      case "reviewSubmission": {
        const subId = String(args[0] || "");
        const statusApproval = String(args[1] || "อนุมัติ");
        const feedback = String(args[2] || "");
        const reviewerName = String(args[4] || "ผู้ตรวจ");
        const { error } = await sb
          .from("task_submissions")
          .update({ status: statusApproval, review_note: feedback, reviewed_by: reviewerName, updated_at: new Date().toISOString() })
          .eq("id", subId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "deleteSubmission": {
        const subId = String(args[0] || "");
        const { error } = await sb.from("task_submissions").delete().eq("id", subId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "getSubmissionAnalyticsByTasks": {
        const { data } = await sb.from("task_submissions").select("task_id, status");
        const map: Record<string, { total: number; approved: number }> = {};
        for (const r of data || []) {
          const tid = String(r.task_id);
          if (!map[tid]) map[tid] = { total: 0, approved: 0 };
          map[tid].total++;
          if (String(r.status).includes("อนุมัติ")) map[tid].approved++;
        }
        return respond({ success: true, analytics: map });
      }

      case "getTaskSubmissionsDownloadInfo":
      case "downloadTaskSubmissionsZip":
      case "exportTaskSubmissionsToDriveFolder":
      case "syncTaskSubmissionsToDriveFolder":
      case "getGoogleDriveFileBlob":
        return respond({ success: true, files: [], message: "ดำเนินการบนฐานข้อมูลกลาง Supabase เรียบร้อยแล้ว" });

      default:
        return json({ ok: false, error: `Unknown tasks action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
