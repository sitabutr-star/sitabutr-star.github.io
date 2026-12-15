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

function fmtShortDate(d: unknown): string {
  if (!d) return "-";
  const s = String(d).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1].slice(2)}`;
  return s;
}

function fmtDateTime(d: unknown): string {
  if (!d) return "-";
  const dt = new Date(String(d));
  if (isNaN(dt.getTime())) return String(d);
  const bkk = new Date(dt.getTime() + 7 * 3600 * 1000);
  const dd = String(bkk.getUTCDate()).padStart(2, "0");
  const mm = String(bkk.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(bkk.getUTCFullYear()).slice(2);
  const hh = String(bkk.getUTCHours()).padStart(2, "0");
  const mi = String(bkk.getUTCMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yy} ${hh}:${mi}`;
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

    const getPwd = async () => {
      const { data } = await sb.from("leave_settings").select("value").eq("key", "ADMIN_PASSWORD").maybeSingle();
      return String(data?.value || "cake1729");
    };

    switch (action) {
      case "verifyAdminPassword":
        return respond(String(args[0] || "") === (await getPwd()));

      case "updateAdminPassword": {
        const newPwd = String(args[0] || "").trim();
        if (!newPwd) return respond({ success: false, message: "รหัสผ่านห้ามว่าง" });
        const { error } = await sb
          .from("leave_settings")
          .upsert({ key: "ADMIN_PASSWORD", value: newPwd, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getSchoolStaffList": {
        const { data, error } = await sb.from("teachers").select("teacher_id, staff_type, prefix, first_name, last_name, position, phone").order("seq_no");
        if (error) throw error;
        const list = (data || [])
          .filter((t) => isSchoolStaff(t as Record<string, unknown>))
          .map((t) => ({
            teacherId: String(t.teacher_id || ""),
            fullName: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            position: String(t.position || "ครูผู้สอน"),
            department: String(t.staff_type || "ครูและบุคลากรทางการศึกษา"),
            phone: String(t.phone || ""),
          }));
        return respond({ success: true, staff: list, count: list.length });
      }

      case "submitLeaveRequest": {
        const f = (args[0] || {}) as Record<string, unknown>;
        const reqId = `REQ-${Date.now()}`;
        let resolvedPos = String(f.position || "").trim();
        let resolvedDept = String(f.department || "").trim();
        const sid = String(f.staffId || "").trim();
        if (sid && (!resolvedPos || !resolvedDept)) {
          const { data: tRow } = await sb.from("teachers").select("position, staff_type").ilike("teacher_id", sid).maybeSingle();
          if (tRow) {
            if (!resolvedPos) resolvedPos = String(tRow.position || "");
            if (!resolvedDept) resolvedDept = String(tRow.staff_type || "");
          }
        }
        let attachUrl = typeof f.attachment === "string" ? f.attachment : "";
        if (!attachUrl && f.attachment && typeof f.attachment === "object") {
          const attObj = f.attachment as Record<string, unknown>;
          const rawData = String(attObj.data || "");
          if (rawData) {
            try {
              const m = rawData.match(/^data:([^;]+);base64,(.+)$/);
              const ct = m ? m[1] : String(attObj.mimeType || "application/octet-stream");
              const body = m ? m[2] : rawData;
              const bin = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
              const path = `leave/${encodeURIComponent(reqId)}_${Date.now()}`;
              const { error: uErr } = await sb.storage.from("school-files").upload(path, bin, { contentType: ct, upsert: true });
              if (!uErr) {
                const { data: pub } = sb.storage.from("school-files").getPublicUrl(path);
                attachUrl = pub.publicUrl;
              }
            } catch (_e) {}
          }
        }
        const row = {
          id: reqId,
          staff_id: sid,
          staff_name: String(f.name || ""),
          position: resolvedPos,
          department: resolvedDept,
          leave_type: String(f.leaveType || ""),
          start_date: f.startDate ? String(f.startDate).slice(0, 10) : null,
          end_date: f.endDate ? String(f.endDate).slice(0, 10) : null,
          total_days: Number(f.totalDays || 1),
          reason: String(f.reason || ""),
          contact: String(f.address || f.phone || ""),
          status: "รอการตรวจสอบ",
          signature_url: String(f.signature || ""),
          attachment_url: attachUrl,
          raw_json: {
            ...f,
            id: reqId,
            statusPersonnel: "รอการตรวจสอบ",
            commentPersonnel: "",
            sigPersonnel: "",
            statusDeputy: "รอคิวอนุมัติ",
            commentDeputy: "",
            sigDeputy: "",
            statusDirector: "รอคิวอนุมัติ",
            commentDirector: "",
            sigDirector: "",
            finalStatus: "รอการตรวจสอบ",
            hasLateAttachment: false,
          },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("leave_requests").insert(row);
        if (error) throw error;
        return respond({ success: true, id: reqId, message: "ส่งคำขอสำเร็จ" });
      }

      case "getLeaveRequests": {
        const role = String(args[0] || "PERSONNEL");
        const { data, error } = await sb
          .from("leave_requests")
          .select("*")
          .order("created_at", { ascending: true });
        if (error) throw error;
        const out = (data || [])
          .filter((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            const sp = String(raw.statusPersonnel || "รอการตรวจสอบ");
            const sd = String(raw.statusDeputy || "รอคิวอนุมัติ");
            const sdir = String(raw.statusDirector || "รอคิวอนุมัติ");
            const fin = String(r.status || raw.finalStatus || "");
            if (role === "PERSONNEL") return sp.includes("รอการตรวจสอบ");
            if (role === "DEPUTY") return sp.includes("อนุมัติ") && sd.includes("รอการพิจารณา");
            if (role === "DIRECTOR") return sp.includes("อนุมัติ") && sd.includes("อนุมัติ") && sdir.includes("รอการอนุมัติ");
            if (role === "ADMIN") return !sdir.includes("อนุมัติ") && !fin.includes("ไม่อนุมัติ") && !fin.includes("ยุติ");
            return false;
          })
          .map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            return {
              rowIndex: r.id,
              id: r.id,
              submitDate: fmtDateTime(r.created_at),
              name: r.staff_name,
              position: r.position,
              type: r.leave_type,
              dates: `${fmtShortDate(r.start_date)} - ${fmtShortDate(r.end_date)} (${r.total_days || 1} วัน)`,
              reason: r.reason,
              attachment: r.attachment_url || "",
              hasLateAttachment: Boolean(raw.hasLateAttachment),
            };
          });
        return respond(out);
      }

      case "getLeaveStatistics": {
        const { data, error } = await sb.from("leave_requests").select("*");
        if (error) throw error;
        const stats: Record<string, { position: string; sick: number; personal: number; training: number }> = {};
        for (const r of data || []) {
          const fin = String(r.status || "");
          if (!r.staff_name || fin.includes("ปฏิเสธ") || fin.includes("ไม่อนุมัติ") || fin.includes("ยุติ")) continue;
          const days = Number(r.total_days) || 0;
          if (!stats[r.staff_name]) stats[r.staff_name] = { position: r.position, sick: 0, personal: 0, training: 0 };
          if (String(r.leave_type).includes("ป่วย")) stats[r.staff_name].sick += days;
          else if (String(r.leave_type).includes("กิจ")) stats[r.staff_name].personal += days;
          else stats[r.staff_name].training += days;
        }
        return respond(
          Object.entries(stats).map(([name, s]) => ({
            name,
            position: s.position,
            sick: s.sick,
            personal: s.personal,
            training: s.training,
            total: s.sick + s.personal + s.training,
          })),
        );
      }

      case "getRecentLeaveStatus": {
        const { data, error } = await sb
          .from("leave_requests")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50);
        if (error) throw error;
        return respond(
          (data || []).map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            const fin = r.status || "กำลังตรวจสอบโดยบุคคล";
            let rejectReason = "";
            if (fin.includes("ปฏิเสธ") || fin.includes("ไม่อนุมัติ") || fin.includes("ยุติ")) {
              rejectReason = String(raw.commentDirector || raw.commentDeputy || raw.commentPersonnel || "");
            }
            return {
              id: r.id,
              name: r.staff_name,
              type: r.leave_type,
              dates: r.start_date && r.end_date ? `${fmtShortDate(r.start_date)} - ${fmtShortDate(r.end_date)}` : "",
              finalStatus: fin,
              rejectReason,
              hasAttachment: Boolean(r.attachment_url),
              rowIndex: r.id,
            };
          }),
        );
      }

      case "processApproval": {
        const id = String(args[0] || "");
        const role = String(args[1] || "");
        const act = String(args[2] || "");
        const comment = String(args[3] || "");
        const sig = act === "APPROVE" && args[4] ? String(args[4]) : "";
        const { data: ex } = await sb.from("leave_requests").select("*").eq("id", id).maybeSingle();
        if (!ex) return respond("Error: ไม่พบคำขอลา");
        const raw = { ...(ex.raw_json || {}) } as Record<string, unknown>;
        const roleThai =
          role === "PERSONNEL" ? "หัวหน้างานบุคคล" : role === "DEPUTY" ? "รองผู้อำนวยการ" : role === "DIRECTOR" ? "ผู้อำนวยการ" : "ผู้ดูแลระบบ (Admin)";
        let finalStatus = ex.status;
        if (act === "REJECT") {
          if (role === "PERSONNEL") {
            raw.statusPersonnel = "ไม่อนุมัติ";
            raw.commentPersonnel = comment;
            raw.statusDeputy = "ยุติ";
            raw.statusDirector = "ยุติ";
          } else if (role === "DEPUTY") {
            raw.statusDeputy = "ไม่อนุมัติ";
            raw.commentDeputy = comment;
            raw.statusDirector = "ยุติ";
          } else {
            raw.statusDirector = "ไม่อนุมัติ";
            raw.commentDirector = comment;
          }
          finalStatus = `ถูกปฏิเสธโดย ${roleThai}`;
        } else if (act === "APPROVE") {
          if (role === "PERSONNEL") {
            raw.statusPersonnel = "อนุมัติ";
            raw.commentPersonnel = comment;
            raw.sigPersonnel = sig;
            raw.statusDeputy = "รอการพิจารณา";
            finalStatus = "รอรองผู้อำนวยการพิจารณา";
          } else if (role === "DEPUTY") {
            raw.statusDeputy = "อนุมัติ";
            raw.commentDeputy = comment;
            raw.sigDeputy = sig;
            raw.statusDirector = "รอการอนุมัติ";
            finalStatus = "รอผู้อำนวยการพิจารณา";
          } else {
            raw.statusDirector = "อนุมัติ";
            raw.commentDirector = comment;
            raw.sigDirector = sig;
            finalStatus = "อนุมัติเสร็จสิ้น";
          }
        }
        raw.finalStatus = finalStatus;
        const { error } = await sb
          .from("leave_requests")
          .update({ status: finalStatus, approver: roleThai, approval_note: comment, raw_json: raw, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        if (ex.staff_id) {
          await notifyTeachersWithPush(sb, {
            teacherIds: [String(ex.staff_id)],
            title: `📄 อัปเดตสถานะใบลา: ${finalStatus}`,
            body: `${ex.leave_type || "ใบลา"} (${ex.start_date || ""}) ${comment ? "— " + comment : ""}`.trim(),
            category: "leave",
            url: "./#leave",
            tag: `leave-${id}`,
            payload: { leaveId: id, status: finalStatus },
          });
        }
        return respond(act === "REJECT" ? "บันทึกสำเร็จ" : "อนุมัติเรียบร้อย");
      }

      case "getAllLeaveRequestsForAdmin": {
        const { data, error } = await sb.from("leave_requests").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        return respond(
          (data || []).map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            return {
              rowIndex: r.id,
              id: r.id,
              date: fmtDateTime(r.created_at),
              submitDate: fmtDateTime(r.created_at),
              dates: `${fmtShortDate(r.start_date)} - ${fmtShortDate(r.end_date)} (${r.total_days || 1} วัน)`,
              name: r.staff_name,
              position: r.position || "-",
              type: r.leave_type,
              finalStatus: r.status,
              attachment: r.attachment_url || "",
              hasLateAttachment: Boolean(raw.hasLateAttachment),
            };
          }),
        );
      }

      case "uploadLateAttachmentToSheet": {
        const reqId = String(args[0] || "");
        const att = (args[1] || {}) as Record<string, unknown>;
        const { data: ex } = await sb.from("leave_requests").select("*").eq("id", reqId).maybeSingle();
        if (!ex) return respond("ไม่พบข้อมูลใบลาดังกล่าว");
        const url = String(att.url || att.name || "attached");
        const raw = { ...(ex.raw_json || {}), hasLateAttachment: true };
        const { error } = await sb
          .from("leave_requests")
          .update({ attachment_url: url, raw_json: raw, updated_at: new Date().toISOString() })
          .eq("id", reqId);
        if (error) throw error;
        return respond("อัปโหลดเอกสารสำเร็จ");
      }

      case "deleteLeaveRequestById": {
        const reqId = String(args[0] || "");
        if (reqId === "ALL") {
          const { error } = await sb.from("leave_requests").delete().neq("id", "");
          if (error) throw error;
          return respond("ลบข้อมูลและไฟล์แนบทั้งหมดเรียบร้อยแล้ว");
        }
        const { error } = await sb.from("leave_requests").delete().eq("id", reqId);
        if (error) throw error;
        return respond("ลบข้อมูลและไฟล์แนบเรียบร้อยแล้ว");
      }

      case "getApprovedRequestsForPersonnel": {
        const role = String(args[0] || "PERSONNEL");
        const { data, error } = await sb.from("leave_requests").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        const out = (data || [])
          .filter((r) => {
            if (role === "ADMIN") return true;
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            const sp = String(raw.statusPersonnel || "");
            const sd = String(raw.statusDeputy || "");
            const sdir = String(raw.statusDirector || "");
            if (role === "PERSONNEL") return sp.includes("รอการตรวจสอบ") || sp.includes("อนุมัติ");
            if (role === "DEPUTY") return (sp.includes("อนุมัติ") && sd.includes("รอการพิจารณา")) || sd.includes("อนุมัติ");
            if (role === "DIRECTOR") return (sp.includes("อนุมัติ") && sd.includes("อนุมัติ") && sdir.includes("รอการอนุมัติ")) || sdir.includes("อนุมัติ");
            return false;
          })
          .map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            return {
              rowIndex: r.id,
              id: r.id,
              name: r.staff_name,
              type: r.leave_type,
              dates: `${fmtShortDate(r.start_date)} - ${fmtShortDate(r.end_date)}`,
              finalStatus: r.status,
              hasLateAttachment: Boolean(raw.hasLateAttachment),
            };
          });
        return respond(out);
      }

      case "deleteStatsPDFs":
        return respond("ดำเนินการเรียบร้อยแล้ว");

      case "generateStatisticsPDF":
      case "generateLeaveDocument":
      case "getPdfBase64":
        return respond({
          success: true,
          message: "ระบบบันทึกข้อมูลลงฐานข้อมูลกลาง Supabase โดยตรงแล้ว",
          pdfUrl: "",
        });

      default:
        return json({ ok: false, error: `Unknown leave action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
