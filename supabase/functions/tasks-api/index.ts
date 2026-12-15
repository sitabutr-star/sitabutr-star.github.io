import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { normalizeTeacherIds, notifyTeachersWithPush } from "../_shared/staff-push.ts";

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
  const assignedArr = Array.isArray(r.assigned_to_json) ? r.assigned_to_json : [];
  const assigneeIdsStr = assignedArr.length > 0
    ? assignedArr.map((x) => String(x || "").trim()).filter(Boolean).join(",")
    : String(raw.assigneeIds || "");
  return {
    taskId: r.id,
    title: r.title,
    category: r.category || "ทั่วไป",
    priority: r.priority || "ปกติ",
    assigneeIds: assigneeIdsStr,
    assigneeNames: String(raw.assigneeNames || ""),
    department: String(raw.department || "ทั่วไป"),
    startDate: String(raw.startDate || ""),
    dueDate: r.due_date || "",
    status: r.status || "รอดำเนินการ",
    description: r.description || "",
    guidance: r.guidance || "",
    attachments: String(raw.attachments || raw.fileUrl || ""),
    progress: Number(raw.progress || 0),
    assignedBy: r.created_by || "แอดมิน",
    assignerId: String(raw.assignerId || raw.createdById || ""),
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
        const categoriesCount: Record<string, number> = {};
        const departmentsCount: Record<string, number> = {};
        const prioritiesCount: Record<string, number> = {};
        for (const t of tasks) {
          categoriesCount[t.category] = (categoriesCount[t.category] || 0) + 1;
          departmentsCount[t.department] = (departmentsCount[t.department] || 0) + 1;
          prioritiesCount[t.priority] = (prioritiesCount[t.priority] || 0) + 1;
        }
        const stats = {
          totalTasks: tasks.length,
          pending: tasks.filter((t) => t.status === "รอดำเนินการ").length,
          inProgress: tasks.filter((t) => t.status === "กำลังดำเนินการ").length,
          submitted: tasks.filter((t) => t.status === "ส่งงานแล้ว").length,
          completed: tasks.filter((t) => t.status === "เสร็จสมบูรณ์" || t.status === "เสร็จสิ้น").length,
          urgent: tasks.filter((t) => String(t.priority).includes("ด่วน")).length,
          totalTeachers: teachers.length,
          categoriesCount,
          departmentsCount,
          prioritiesCount,
        };
        return respond({ success: true, tasks, recentTasks: tasks.slice(0, 10), teachers, stats });
      }

      case "getTasks": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const page = Math.max(1, Number(p.page) || 1);
        const limit = Math.max(1, Math.min(500, Number(p.limit) || 20));
        const search = String(p.search || "").trim().toLowerCase();
        const status = String(p.status || "").trim();
        const category = String(p.category || "").trim();
        const priority = String(p.priority || "").trim();
        const department = String(p.department || "").trim();
        const assignerId = String(p.assignerId || "").trim().toUpperCase();
        const assignerName = String(p.assignerName || "").trim().toLowerCase();
        const teacherId = String(p.teacherId || "").trim().toUpperCase();
        const teacherName = String(p.teacherName || "").trim().toLowerCase();

        const [{ data: taskRows }, { data: subRows }] = await Promise.all([
          sb.from("tasks").select("*").order("created_at", { ascending: false }),
          teacherId
            ? sb.from("task_submissions").select("*").ilike("teacher_id", teacherId).order("created_at", { ascending: true })
            : Promise.resolve({ data: [] }),
        ]);
        const subMap: Record<string, string> = {};
        for (const s of subRows || []) subMap[String(s.task_id)] = String(s.status || "รอตรวจสอบ");

        let tasks = (taskRows || []).map((r) => {
          const obj = mapTask(r) as Record<string, unknown>;
          const tidKey = String(obj.taskId || "");
          const hasSub = Boolean(teacherId && subMap[tidKey]);
          if (hasSub) obj.mySubmissionStatus = subMap[tidKey];
          obj.hasSubmitted = hasSub;
          return obj;
        });

        if (status) tasks = tasks.filter((t) => t.status === status);
        if (category) tasks = tasks.filter((t) => t.category === category);
        if (priority) tasks = tasks.filter((t) => t.priority === priority);
        if (department) tasks = tasks.filter((t) => t.department === department);
        if (assignerId || assignerName) {
          tasks = tasks.filter((t) => {
            const aid = String(t.assignerId || "").trim().toUpperCase();
            const aby = String(t.assignedBy || "").trim().toLowerCase();
            return (assignerId && aid === assignerId) || (assignerName && aby.includes(assignerName));
          });
        }
        if (teacherId) {
          tasks = tasks.filter((t) => {
            const rawIds = String(t.assigneeIds || "").trim();
            if (!rawIds || rawIds.toUpperCase() === "ALL") return true;
            const tokens = rawIds.split(/[,;\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
            if (tokens.includes("ALL") || tokens.includes(teacherId)) return true;
            if (teacherName && String(t.assigneeNames || "").toLowerCase().includes(teacherName)) return true;
            return false;
          });
        }
        if (search) {
          tasks = tasks.filter((t) => `${t.taskId} ${t.title} ${t.description} ${t.assignedBy}`.toLowerCase().includes(search));
        }
        const total = tasks.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const pageItems = tasks.slice((page - 1) * limit, page * limit);
        return respond({
          success: true,
          data: pageItems,
          tasks: pageItems,
          pagination: { currentPage: page, totalPages, totalRecords: total },
          total,
          page,
          totalPages,
        });
      }

      case "saveTask": {
        const t = (args[0] || {}) as Record<string, unknown>;
        const taskId = String(t.taskId || `TASK-${Date.now()}`);
        const assigneeIds = normalizeTeacherIds(t.assigneeIds);
        let attachUrl = String(t.fileUrl || t.attachments || "");
        const rawB64 = String(t.fileBase64 || "").trim();
        if (!attachUrl && rawB64.startsWith("data:")) {
          try {
            const m = rawB64.match(/^data:([^;]+);base64,(.+)$/);
            if (m) {
              const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
              const path = `tasks/${encodeURIComponent(taskId)}_${Date.now()}`;
              const { error: uErr } = await sb.storage.from("school-files").upload(path, bin, { contentType: m[1], upsert: true });
              if (!uErr) {
                const { data: pub } = sb.storage.from("school-files").getPublicUrl(path);
                attachUrl = pub.publicUrl;
              }
            }
          } catch (_e) {}
        }

        const { data: existingTask } = await sb.from("tasks").select("id, assigned_to_json").eq("id", taskId).maybeSingle();
        const prevAssignees = new Set(normalizeTeacherIds(existingTask?.assigned_to_json || []));
        const newAssignees = existingTask
          ? assigneeIds.filter((id) => id === "ALL" || !prevAssignees.has(id))
          : assigneeIds;

        const cleanRaw = { ...t, taskId, assigneeIds: assigneeIds.join(","), fileUrl: attachUrl, attachments: attachUrl };
        delete (cleanRaw as Record<string, unknown>).fileBase64;
        const row = {
          id: taskId,
          title: String(t.title || ""),
          description: String(t.description || ""),
          guidance: String(t.guidance || ""),
          category: String(t.category || "ทั่วไป"),
          priority: String(t.priority || "ปกติ"),
          due_date: String(t.dueDate || ""),
          assigned_to_json: assigneeIds,
          created_by: String(t.assignedBy || "แอดมิน"),
          status: String(t.status || "รอดำเนินการ"),
          raw_json: cleanRaw,
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("tasks").upsert(row, { onConflict: "id" });
        if (error) throw error;
        if (newAssignees.length > 0) {
          await notifyTeachersWithPush(sb, {
            teacherIds: newAssignees,
            expandAll: true,
            title: "📌 ได้รับมอบหมายงานใหม่",
            body: `${row.title || taskId}${row.due_date ? ` (กำหนดส่ง ${row.due_date})` : ""}`,
            category: "tasks",
            url: "./#tasks-submit",
            tag: `task-assign-${taskId}`,
            payload: { taskId },
          });
        }
        return respond({
          success: true,
          message: existingTask ? "อัปเดตข้อมูลภาระงานเรียบร้อยแล้ว" : "มอบหมายงานใหม่เรียบร้อยแล้ว",
          taskId,
          task: mapTask({ ...row, created_at: new Date().toISOString() }),
        });
      }

      case "deleteTask": {
        const taskId = String(args[0] || "");
        await sb.from("task_submissions").delete().eq("task_id", taskId);
        const { error } = await sb.from("tasks").delete().eq("id", taskId);
        if (error) throw error;
        return respond({ success: true, message: "ลบภาระงานเรียบร้อยแล้ว", taskId });
      }

      case "updateTaskGuidance": {
        const taskId = String(args[0] || "");
        const arg1 = String(args[1] || "");
        const arg2 = String(args[2] || "");
        const isStatus = /^(รอดำเนินการ|กำลังดำเนินการ|ส่งงานแล้ว|รอตรวจสอบ|เสร็จสมบูรณ์|เสร็จสิ้น|ส่งกลับแก้ไข)$/.test(arg1);
        const updateFields: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (isStatus) {
          updateFields.status = arg1;
          if (arg2) updateFields.guidance = arg2;
        } else {
          updateFields.guidance = arg1;
        }
        const { error } = await sb.from("tasks").update(updateFields).eq("id", taskId);
        if (error) throw error;
        return respond({ success: true, message: "อัปเดตสถานะและข้อเสนอแนะเรียบร้อยแล้ว" });
      }

      case "submitTaskWork": {
        const s = (args[0] || {}) as Record<string, unknown>;
        const taskId = String(s.taskId || "").trim();
        const empId = String(s.empId || s.teacherId || "").trim();
        const uploadMode = String(s.uploadMode || "append").toLowerCase();
        const { data: existingSubs } = taskId && empId
          ? await sb.from("task_submissions").select("*").eq("task_id", taskId).ilike("teacher_id", empId).order("created_at", { ascending: false }).limit(1)
          : { data: [] };
        const existingSub = existingSubs && existingSubs[0] ? existingSubs[0] : null;
        const subId = String(s.submissionId || (uploadMode === "replace" && existingSub ? existingSub.id : `SUB-${Date.now()}`));

        let fileUrl = String(s.fileUrl || "");
        let fileName = String(s.fileName || "");
        const uploadedUrls: string[] = [];
        const uploadedNames: string[] = [];
        const filesArr = Array.isArray(s.files) ? (s.files as Array<Record<string, unknown>>) : [];
        for (let idx = 0; idx < filesArr.length; idx++) {
          const f = filesArr[idx];
          const fName = String(f.fileName || f.name || `work_${idx + 1}`);
          const b64 = String(f.fileBase64 || f.data || f.base64 || "");
          if (b64.startsWith("data:") || b64.length > 50) {
            try {
              const m = b64.match(/^data:([^;]+);base64,(.+)$/);
              const ct = m ? m[1] : String(f.fileType || f.mimeType || "application/octet-stream");
              const body = m ? m[2] : b64;
              const bin = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
              const path = `tasks/submissions/${encodeURIComponent(subId)}_${Date.now()}_${idx}`;
              const { error: uErr } = await sb.storage.from("school-files").upload(path, bin, { contentType: ct, upsert: true });
              if (!uErr) {
                const { data: pub } = sb.storage.from("school-files").getPublicUrl(path);
                uploadedUrls.push(pub.publicUrl);
                uploadedNames.push(fName);
              }
            } catch (_e) {}
          }
        }
        if (uploadedUrls.length > 0) {
          fileUrl = uploadedUrls.join(", ");
          fileName = uploadedNames.join(", ");
        }
        if (uploadMode === "append" && existingSub && existingSub.file_url && fileUrl) {
          fileUrl = `${existingSub.file_url}, ${fileUrl}`;
          fileName = existingSub.file_name ? `${existingSub.file_name}, ${fileName}` : fileName;
        }
        const notesText = String(s.notes || s.note || s.workDetail || "");
        const row = {
          id: subId,
          task_id: taskId,
          teacher_id: empId,
          teacher_name: String(s.teacherName || ""),
          status: String(s.status || "รอตรวจสอบ"),
          note: notesText,
          file_url: fileUrl,
          file_name: fileName,
          raw_json: { ...s, submissionId: subId, notes: notesText, fileUrl, fileName },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("task_submissions").upsert(row, { onConflict: "id" });
        if (error) throw error;

        if (taskId) {
          const { data: taskRow } = await sb.from("tasks").select("title, created_by, raw_json").eq("id", taskId).maybeSingle();
          const rawTask = (taskRow?.raw_json || {}) as Record<string, unknown>;
          let assignerIds = normalizeTeacherIds(rawTask.assignerId || rawTask.createdById || "");
          if (assignerIds.length === 0 && taskRow?.created_by) {
            const byName = String(taskRow.created_by || "").trim().toLowerCase();
            const teachers = await loadTeachers();
            const matched = teachers.find((x) => x.fullName.toLowerCase().includes(byName) || x.empId.toLowerCase() === byName);
            if (matched?.empId) assignerIds = [matched.empId.toUpperCase()];
          }
          if (assignerIds.length > 0) {
            await notifyTeachersWithPush(sb, {
              teacherIds: assignerIds,
              title: "📥 มีการส่งงานใหม่รอตรวจ",
              body: `${row.teacher_name || empId} ส่งงาน "${taskRow?.title || taskId}"`,
              category: "tasks",
              url: "./#tasks",
              tag: `task-sub-${taskId}-${empId}`,
              payload: { taskId, submissionId: subId, empId },
            });
          }
        }
        return respond({ success: true, message: "ส่งงานเรียบร้อยแล้ว", submissionId: subId, fileUrl });
      }

      case "getSubmissions":
      case "getTaskSubmissions": {
        const empId = action === "getSubmissions" ? String(args[0] || "").trim().toUpperCase() : "";
        const assignerId = action === "getSubmissions" ? String(args[1] || "").trim().toUpperCase() : "";
        const taskId = action === "getTaskSubmissions"
          ? String(args[0] || "").trim()
          : String(args[2] || "").trim();
        const assignerName = action === "getSubmissions" ? String(args[3] || "").trim().toLowerCase() : "";

        const [{ data: taskRows }, { data: subData, error }] = await Promise.all([
          sb.from("tasks").select("id, title, created_by, raw_json"),
          (() => {
            let q = sb.from("task_submissions").select("*").order("created_at", { ascending: false });
            if (taskId) q = q.eq("task_id", taskId);
            if (empId) q = q.ilike("teacher_id", empId);
            return q;
          })(),
        ]);
        if (error) throw error;

        const taskTitleMap = new Map<string, string>();
        const assignerTaskSet = new Set<string>();
        for (const tr of taskRows || []) {
          const tid = String(tr.id || "");
          taskTitleMap.set(tid, String(tr.title || tid));
          if (assignerId || assignerName) {
            const raw = (tr.raw_json || {}) as Record<string, unknown>;
            const aid = String(raw.assignerId || raw.createdById || "").trim().toUpperCase();
            const aby = String(tr.created_by || "").trim().toLowerCase();
            if ((assignerId && aid === assignerId) || (assignerName && aby.includes(assignerName))) {
              assignerTaskSet.add(tid);
            }
          }
        }

        let rows = subData || [];
        if (!empId && !taskId && (assignerId || assignerName)) {
          rows = rows.filter((r) => assignerTaskSet.has(String(r.task_id || "")));
        }

        const list = rows.map((r) => {
          const dt = String(r.created_at || "").slice(0, 19).replace("T", " ");
          const tid = String(r.task_id || "");
          return {
            submissionId: r.id,
            taskId: tid,
            taskTitle: taskTitleMap.get(tid) || tid,
            empId: r.teacher_id,
            teacherName: r.teacher_name,
            statusApproval: r.status,
            note: r.note,
            notes: r.note,
            fileUrl: r.file_url,
            fileName: r.file_name,
            evaluatorFeedback: r.review_note,
            reviewerName: r.reviewed_by,
            submittedAt: dt,
            submissionDate: dt,
          };
        });
        return respond({ success: true, data: list, submissions: list });
      }

      case "reviewSubmission": {
        let subId = String(args[0] || "").trim();
        const statusApproval = String(args[1] || "อนุมัติ");
        const feedback = String(args[2] || "");
        const reviewerName = String(args[4] || "ผู้ตรวจ");
        const optTaskId = String(args[5] || "").trim();
        const optEmpId = String(args[6] || "").trim();

        let subRow: { id?: string; teacher_id?: string; task_id?: string } | null = null;
        if (subId) {
          const { data } = await sb.from("task_submissions").select("id, teacher_id, task_id").eq("id", subId).maybeSingle();
          subRow = data;
        } else if (optTaskId && optEmpId) {
          const { data } = await sb
            .from("task_submissions")
            .select("id, teacher_id, task_id")
            .eq("task_id", optTaskId)
            .ilike("teacher_id", optEmpId)
            .order("created_at", { ascending: false })
            .limit(1);
          if (data && data[0]) {
            subRow = data[0];
            subId = String(data[0].id || "");
          }
        }
        if (!subId) return respond({ success: false, message: "ไม่พบข้อมูลการส่งงานที่ต้องการตรวจ" });

        const { data: updatedRow, error } = await sb
          .from("task_submissions")
          .update({ status: statusApproval, review_note: feedback, reviewed_by: reviewerName, updated_at: new Date().toISOString() })
          .eq("id", subId)
          .select("*")
          .maybeSingle();
        if (error) throw error;

        if (subRow && subRow.teacher_id) {
          await notifyTeachersWithPush(sb, {
            teacherIds: [subRow.teacher_id],
            title: `📝 ผลการตรวจงาน: ${statusApproval}`,
            body: feedback || `งาน ${subRow.task_id || subId} ได้รับการตรวจแล้วโดย ${reviewerName}`,
            category: "tasks",
            url: "./#tasks-submit",
            tag: `task-review-${subId}`,
            payload: { submissionId: subId, taskId: subRow.task_id, status: statusApproval },
          });
        }
        return respond({ success: true, message: `บันทึกผลการตรวจงาน (${statusApproval}) เรียบร้อยแล้ว`, data: updatedRow });
      }

      case "deleteSubmission": {
        const subId = String(args[0] || "");
        const { error } = await sb.from("task_submissions").delete().eq("id", subId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "getSubmissionAnalyticsByTasks": {
        const [{ data: taskRows }, { data: subRows }, teachers] = await Promise.all([
          sb.from("tasks").select("*").order("created_at", { ascending: false }),
          sb.from("task_submissions").select("*").order("created_at", { ascending: false }),
          loadTeachers(),
        ]);

        const teacherMap = new Map<string, ReturnType<typeof mapTeacher>>();
        for (const t of teachers) {
          if (t.empId) teacherMap.set(t.empId.toUpperCase(), t);
        }

        const map: Record<string, { total: number; approved: number }> = {};
        const subsByTask = new Map<string, Array<Record<string, unknown>>>();
        for (const r of subRows || []) {
          const tid = String(r.task_id || "");
          if (!map[tid]) map[tid] = { total: 0, approved: 0 };
          map[tid].total++;
          if (String(r.status || "").includes("อนุมัติ")) map[tid].approved++;
          if (!subsByTask.has(tid)) subsByTask.set(tid, []);
          subsByTask.get(tid)!.push(r as Record<string, unknown>);
        }

        const tasks = (taskRows || []).map((row) => {
          const r = row as Record<string, unknown>;
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const tid = String(r.id || "");
          const subs = subsByTask.get(tid) || [];

          const rawIds = Array.isArray(r.assigned_to_json) && r.assigned_to_json.length > 0
            ? r.assigned_to_json
            : String(raw.assigneeIds || "").split(/[,;\s]+/);
          const assigneeIds = Array.from(new Set(
            rawIds.map((x) => String(x || "").trim()).filter((x) => x && x.toUpperCase() !== "ALL"),
          ));

          const submittedMap = new Map<string, Record<string, unknown>>();
          const submittedList = subs.map((s) => {
            const eid = String(s.teacher_id || "").trim();
            const normId = eid.toUpperCase();
            if (normId) submittedMap.set(normId, s);
            const tInfo = teacherMap.get(normId);
            return {
              empId: eid,
              cleanEmpId: eid,
              name: String(s.teacher_name || tInfo?.fullName || eid || "ไม่ระบุชื่อ"),
              submissionDate: String(s.created_at || "").slice(0, 16).replace("T", " "),
              fileUrl: String(s.file_url || ""),
              statusApproval: String(s.status || "รอตรวจสอบ"),
              notes: String(s.note || ""),
            };
          });

          const targetIds = assigneeIds.length > 0
            ? assigneeIds
            : (String(raw.assigneeIds || "").toUpperCase() === "ALL" ? teachers.map((t) => t.empId) : []);

          const notSubmittedList = targetIds
            .filter((eid) => !submittedMap.has(eid.toUpperCase()))
            .map((eid) => {
              const tInfo = teacherMap.get(eid.toUpperCase());
              return {
                empId: eid,
                cleanEmpId: eid,
                name: tInfo?.fullName || eid,
                position: tInfo?.position || "-",
                department: tInfo?.department || "-",
                phone: tInfo?.phone || "",
              };
            });

          const totalAssignees = targetIds.length > 0 ? targetIds.length : submittedList.length;
          const submittedCount = submittedList.length;
          const notSubmittedCount = Math.max(0, totalAssignees - submittedCount);
          const percent = totalAssignees > 0 ? Math.min(100, Math.round((submittedCount / totalAssignees) * 100)) : (submittedCount > 0 ? 100 : 0);

          return {
            taskId: tid,
            title: String(r.title || ""),
            dueDate: String(r.due_date || "-"),
            status: String(r.status || "รอดำเนินการ"),
            assignedBy: String(r.created_by || "แอดมิน"),
            totalAssignees,
            submittedCount,
            notSubmittedCount,
            percent,
            submittedList,
            notSubmittedList,
          };
        });

        return respond({ success: true, tasks, analytics: map });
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
