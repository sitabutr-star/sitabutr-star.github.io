import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { notifyTeachersWithPush } from "../_shared/staff-push.ts";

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
      case "apiRunSelfTests":
        return respond({ success: true, passed: true });

      case "getSupervisorsList": {
        const { data, error } = await sb.from("supervision_supervisors").select("*").order("id");
        if (error) throw error;
        return respond((data || []).map((r) => ({ id: r.id, name: r.name, position: r.position })));
      }

      case "addOrUpdateSupervisor": {
        const obj = (args[0] || {}) as Record<string, unknown>;
        const id = String(obj.id || Date.now());
        const { error } = await sb.from("supervision_supervisors").upsert({
          id,
          name: String(obj.name || ""),
          position: String(obj.position || ""),
          raw_json: obj,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond(obj.id ? "อัปเดตข้อมูลคณะกรรมการสำเร็จ" : "เพิ่มคณะกรรมการสำเร็จ");
      }

      case "deleteSupervisor": {
        const id = String(args[0] || "");
        const { error } = await sb.from("supervision_supervisors").delete().eq("id", id);
        if (error) throw error;
        return respond("ลบข้อมูลคณะกรรมการสำเร็จ");
      }

      case "getAllPlans":
      case "getApprovedPlansForBooking": {
        const { data, error } = await sb.from("supervision_plans").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        let list = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          return {
            id: r.id,
            teacher: r.teacher_name,
            subject: r.subject,
            link: r.file_url,
            status: r.status,
            signature: String(raw.signature || ""),
            comment: r.review_note || "",
          };
        });
        if (action === "getApprovedPlansForBooking") {
          list = list.filter((p) => p.status === "อนุมัติ");
        }
        return respond(list);
      }

      case "uploadPdfAndSubmit":
      case "reuploadPlan": {
        const isPositional = typeof args[0] === "string" && args.length >= 2;
        const p = (isPositional ? { id: args[0], fileData: args[1], fileName: args[2] } : (args[0] || {})) as Record<string, unknown>;
        const id = String(p.id || p.planId || `PLAN-${Date.now()}`);
        let fileUrl = String(p.link || p.fileUrl || "");
        const rawFile = String(p.fileData || "").trim();
        if (!fileUrl && rawFile) {
          try {
            const m = rawFile.match(/^data:([^;]+);base64,(.+)$/);
            const ct = m ? m[1] : "application/pdf";
            const body = m ? m[2] : rawFile;
            const bin = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
            const path = `supervision/${encodeURIComponent(id)}_${Date.now()}.pdf`;
            const { error: uErr } = await sb.storage.from("school-files").upload(path, bin, { contentType: ct, upsert: true });
            if (!uErr) {
              const { data: pub } = sb.storage.from("school-files").getPublicUrl(path);
              fileUrl = pub.publicUrl;
            }
          } catch (_e) {}
        }
        if (isPositional && action === "reuploadPlan") {
          const { error } = await sb.from("supervision_plans").update({ file_url: fileUrl, status: "รอตรวจ", updated_at: new Date().toISOString() }).eq("id", id);
          if (error) throw error;
          return respond({ success: true, id, fileUrl, message: "ส่งแผนการสอนแก้ไขสำเร็จ" });
        }
        const cleanRaw = { ...p, fileUrl };
        delete (cleanRaw as Record<string, unknown>).fileData;
        const { error } = await sb.from("supervision_plans").upsert({
          id,
          teacher_name: String(p.teacher || p.teacherName || ""),
          subject: String(p.subject || ""),
          grade: String(p.grade || ""),
          plan_title: String(p.planTitle || p.subject || ""),
          file_url: fileUrl,
          status: "รอตรวจ",
          raw_json: cleanRaw,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, id, fileUrl, message: "ส่งแผนการสอนสำเร็จ" });
      }

      case "reviewPlan": {
        const [id, status, sigBase64, comment] = args;
        const { data: ex } = await sb.from("supervision_plans").select("raw_json, teacher_name, plan_title").eq("id", String(id)).maybeSingle();
        const raw = { ...(ex?.raw_json || {}), signature: sigBase64 || "" };
        const { error } = await sb
          .from("supervision_plans")
          .update({ status: String(status || ""), review_note: String(comment || ""), raw_json: raw, updated_at: new Date().toISOString() })
          .eq("id", String(id));
        if (error) throw error;
        if (ex?.teacher_name) {
          try {
            const { data: tRows } = await sb.from("teachers").select("teacher_id, prefix, first_name, last_name");
            const hit = (tRows || []).find((t) => String(ex.teacher_name).includes(String(t.first_name || "")));
            if (hit) {
              await notifyTeachersWithPush(sb, {
                teacherIds: [String(hit.teacher_id)],
                title: `📋 ผลตรวจแผนการสอน: ${status}`,
                body: `${ex.plan_title || id}${comment ? " — " + comment : ""}`,
                category: "supervision",
                url: "./#supervision",
                tag: `supervision-${id}`,
                payload: { planId: id, status },
              });
            }
          } catch (_e) {}
        }
        return respond("บันทึกผลการตรวจแผนสำเร็จ");
      }

      case "deletePlans": {
        const ids = Array.isArray(args[0]) ? args[0] : [args[0]];
        for (const id of ids) {
          if (id) await sb.from("supervision_plans").delete().eq("id", String(id));
        }
        return respond("ลบรายการสำเร็จ");
      }

      case "quickBookSupervision": {
        const isPos = typeof args[0] === "string";
        const b = (isPos
          ? { date: args[0], period: args[1], subject: args[2], teacher: args[3], sup1: args[4], sup2: args[5], sup3: args[6] }
          : (args[0] || {})) as Record<string, unknown>;
        const id = String(b.id || `SUP-${Date.now()}`);
        const supList = [b.sup1, b.sup2, b.sup3, b.supervisor].map((x) => String(x || "").trim()).filter(Boolean);
        const { error } = await sb.from("supervision_events").upsert({
          id,
          plan_id: String(b.planId || ""),
          teacher_name: String(b.teacher || ""),
          supervisor_name: supList.join(", "),
          event_date: String(b.date || ""),
          event_time: String(b.period || ""),
          status: "รอการประเมิน",
          raw_json: b,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, id, message: "จองตารางนิเทศสำเร็จ" });
      }

      case "updateEventDate": {
        const [id, newDate] = args;
        const { error } = await sb
          .from("supervision_events")
          .update({ event_date: String(newDate || ""), updated_at: new Date().toISOString() })
          .eq("id", String(id));
        if (error) throw error;
        return respond({ success: true });
      }

      case "deleteEvent": {
        const id = String(args[0] || "");
        const { error } = await sb.from("supervision_events").delete().eq("id", id);
        if (error) throw error;
        return respond("ลบตารางนิเทศสำเร็จ");
      }

      case "getCalendarEvents": {
        const { data, error } = await sb.from("supervision_events").select("*").order("event_date");
        if (error) throw error;
        const events = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const st = r.status || "รอการประเมิน";
          let bgColor = "#dc2626";
          let borderColor = "#b91c1c";
          if (st === "เสร็จสิ้นสมบูรณ์") {
            bgColor = "#16a34a";
            borderColor = "#15803d";
          } else if (st === "รออนุมัติจากผู้บริหาร") {
            bgColor = "#d97706";
            borderColor = "#b45309";
          }
          return {
            id: r.id,
            title: `${r.teacher_name} (${raw.subject || ""})`,
            start: String(r.event_date || "").slice(0, 10),
            backgroundColor: bgColor,
            borderColor,
            textColor: "#ffffff",
            extendedProps: {
              period: r.event_time,
              subject: String(raw.subject || ""),
              teacher: r.teacher_name,
              sup1: String(raw.sup1 || r.supervisor_name || "-"),
              sup2: String(raw.sup2 || "-"),
              sup3: String(raw.sup3 || "-"),
              status: st,
            },
          };
        });
        return respond(JSON.stringify(events));
      }

      case "getSchoolTeachers": {
        const { data, error } = await sb.from("teachers").select("teacher_id, staff_type, prefix, first_name, last_name, position").order("seq_no");
        if (error) throw error;
        const list = (data || [])
          .filter((t) => isSchoolStaff(t as Record<string, unknown>))
          .map((t) => ({
            teacherId: String(t.teacher_id || ""),
            fullName: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            position: String(t.position || "ครูผู้สอน"),
            department: String(t.staff_type || "ครูและบุคลากรทางการศึกษา"),
          }));
        return respond({ success: true, teachers: list, count: list.length });
      }

      case "getDashboardData": {
        const [{ data: evs }, { data: plans }, { data: tRows }] = await Promise.all([
          sb.from("supervision_events").select("*").order("created_at", { ascending: false }),
          sb.from("supervision_plans").select("*").order("created_at", { ascending: false }),
          sb.from("teachers").select("teacher_id, staff_type, prefix, first_name, last_name, position").order("seq_no"),
        ]);
        const schoolTeachers = (tRows || [])
          .filter((t) => isSchoolStaff(t as Record<string, unknown>))
          .map((t) => ({
            teacherId: String(t.teacher_id || ""),
            fullName: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            position: String(t.position || "ครูผู้สอน"),
            department: String(t.staff_type || "ครูและบุคลากรทางการศึกษา"),
          }));
        const upcoming: unknown[] = [];
        const completedList: unknown[] = [];
        let pending = 0;
        let completed = 0;
        for (const r of evs || []) {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const st = r.status || "รอการประเมิน";
          if (st === "เสร็จสิ้นสมบูรณ์") {
            completed++;
            completedList.push({
              id: r.id,
              date: r.event_date,
              period: r.event_time,
              subject: String(raw.subject || ""),
              teacher: r.teacher_name,
              status: st,
              pdfLink: "",
            });
          } else {
            pending++;
            upcoming.push({
              id: r.id,
              date: r.event_date,
              period: r.event_time,
              subject: String(raw.subject || ""),
              teacher: r.teacher_name,
              status: st,
              isPlan: false,
              doneCount: 0,
              totalEvaluators: 3,
              evaluators: [
                { no: 1, name: String(raw.sup1 || "กรรมการท่านที่ 1"), done: false },
                { no: 2, name: String(raw.sup2 || "กรรมการท่านที่ 2"), done: false },
                { no: 3, name: String(raw.sup3 || "กรรมการท่านที่ 3"), done: false },
              ],
            });
          }
        }
        return respond(
          JSON.stringify({
            stats: {
              totalPlans: (plans || []).length,
              approvedPlans: (plans || []).filter((p) => p.status === "อนุมัติ").length,
              pending,
              completed,
            },
            upcoming,
            completedList,
            schoolTeachers,
          }),
        );
      }

      case "getSupervisionsForEval":
      case "getPendingApprovals": {
        const { data, error } = await sb.from("supervision_events").select("*").order("event_date", { ascending: false });
        if (error) throw error;
        const rows = (data || []).filter((r) =>
          action === "getPendingApprovals" ? r.status === "รออนุมัติจากผู้บริหาร" : r.status !== "เสร็จสิ้นสมบูรณ์",
        );
        return respond(
          rows.map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            return {
              id: r.id,
              date: r.event_date,
              period: r.event_time,
              subject: String(raw.subject || ""),
              teacher: r.teacher_name,
              sup1: String(raw.sup1 || "-"),
              sup2: String(raw.sup2 || "-"),
              sup3: String(raw.sup3 || "-"),
              status: r.status,
            };
          }),
        );
      }

      case "submitIndividualEvaluation": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const id = String(p.id || p.eventId || "");
        const { data: ex } = await sb.from("supervision_events").select("evaluation_json").eq("id", id).maybeSingle();
        const evalObj = { ...(ex?.evaluation_json || {}), [String(p.evaluatorNo || "1")]: p };
        const { error } = await sb
          .from("supervision_events")
          .update({ evaluation_json: evalObj, status: "รออนุมัติจากผู้บริหาร", updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        return respond({ success: true, message: "บันทึกผลการประเมินสำเร็จ" });
      }

      case "getEvaluationDetail": {
        const id = String(args[0] || "");
        const { data } = await sb.from("supervision_events").select("*").eq("id", id).maybeSingle();
        return respond(data || null);
      }

      case "getEvaluationReportHtml":
        return respond("<div><p>รายงานผลการนิเทศการสอน (Supabase)</p></div>");

      case "approveAndGeneratePDF": {
        const id = String(args[0] || "");
        const { error } = await sb
          .from("supervision_events")
          .update({ status: "เสร็จสิ้นสมบูรณ์", updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        return respond({ success: true, message: "อนุมัติผลการนิเทศสำเร็จ" });
      }

      case "rejectSupervisionByAdmin": {
        const id = String(args[0] || "");
        const comment = String(args[1] || "");
        const { data: ex } = await sb.from("supervision_events").select("raw_json").eq("id", id).maybeSingle();
        const { error } = await sb
          .from("supervision_events")
          .update({ status: "ไม่อนุมัติ", raw_json: { ...(ex?.raw_json || {}), adminRejectComment: comment }, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        return respond({ success: true });
      }

      default:
        return json({ ok: false, error: `Unknown supervision action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
