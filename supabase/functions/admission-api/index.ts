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
      case "getAppUrl":
        return respond("./dashboard.html");

      case "clearSystemCache":
        return respond({ success: true });

      case "checkLogin": {
        const username = String(args[0] || "").trim();
        const password = String(args[1] || "").trim();
        const { data: adm } = await sb.from("admins").select("*").ilike("username", username).maybeSingle();
        if (adm && String(adm.password_hash || "") === password) {
          return respond({ success: true, user: { username: adm.username, role: "admin", name: adm.display_name || "ผู้ดูแลระบบ" } });
        }
        const { data: st } = await sb.from("admission_settings").select("value").eq("key", "ADMIN_PASSWORD").maybeSingle();
        if (username.toLowerCase() === "admin" && password === String(st?.value || "cake1729")) {
          return respond({ success: true, user: { username: "admin", role: "admin", name: "ผู้ดูแลระบบ" } });
        }
        return respond({ success: false });
      }

      case "updatePassword": {
        const newPass = String(args[1] || "").trim();
        const { error } = await sb
          .from("admission_settings")
          .upsert({ key: "ADMIN_PASSWORD", value: newPass, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getAvailableCurriculums": {
        const { data, error } = await sb.from("curriculums").select("id, grade_level, program_name, academic_year, status");
        if (error) throw error;
        return respond(
          (data || [])
            .filter((c) => c.status === "Active")
            .map((c) => ({ id: c.id, grade: c.grade_level, program: c.program_name, year: c.academic_year })),
        );
      }

      case "getDashboardStats": {
        const { data, error } = await sb.from("admission_applications").select("status, raw_json");
        if (error) throw error;
        const rows = data || [];
        const pending = rows.filter((r) => !String(r.status || "").includes("อนุมัติ")).length;
        return respond({ total: rows.length, pending });
      }

      case "getDashboardData": {
        const { data, error } = await sb
          .from("admission_applications")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        // Return 2D array compatible with legacy Sheet rows + raw_json appended at the end
        const out = (data || []).map((r, idx) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const row = new Array(24).fill("");
          row[0] = r.id;
          row[1] = String(r.created_at || "").slice(0, 10);
          row[2] = r.student_id || "";
          row[3] = String(raw.idCard || raw.nationalId || r.id);
          row[4] = r.full_name;
          row[5] = r.grade_applied;
          row[20] = String(raw.docStatus || "รอตรวจเอกสาร");
          row[21] = r.status;
          row[22] = idx + 2;
          row[23] = JSON.stringify(raw);
          return row;
        });
        return respond(out);
      }

      case "processRegistration": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const id = String(p.id || p.idCard || `ADM-${Date.now()}`);
        const fullName = String(p.fullName || `${p.prefix || ""}${p.firstName || ""} ${p.lastName || ""}`.trim());
        const { error } = await sb.from("admission_applications").upsert({
          id,
          student_id: String(p.studentId || ""),
          full_name: fullName,
          grade_applied: String(p.grade || p.gradeApplied || ""),
          status: "รอตรวจสอบ",
          raw_json: { ...p, id },
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, id, message: "บันทึกข้อมูลการสมัครเรียบร้อยแล้ว" });
      }

      case "updateRegistrationData": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const id = String(p.id || p.idCard || "");
        const { error } = await sb
          .from("admission_applications")
          .update({
            full_name: String(p.fullName || `${p.prefix || ""}${p.firstName || ""} ${p.lastName || ""}`.trim()),
            grade_applied: String(p.grade || p.gradeApplied || ""),
            raw_json: p,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);
        if (error) throw error;
        return respond({ success: true });
      }

      case "updateStudentStatus": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const id = String(p.id || p.idCard || "");
        const { data: ex } = await sb.from("admission_applications").select("raw_json").eq("id", id).maybeSingle();
        const raw = { ...(ex?.raw_json || {}), docStatus: p.docStatus || "เอกสารครบถ้วน" };
        const { error } = await sb
          .from("admission_applications")
          .update({ status: String(p.status || p.admissionStatus || "อนุมัติให้รับเข้าเรียน"), raw_json: raw, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        return respond({ success: true });
      }

      case "deleteApplication": {
        const target = String(args[1] || args[0] || "").trim();
        const { error } = await sb.from("admission_applications").delete().eq("id", target);
        if (error) throw error;
        return respond({ success: true });
      }

      case "checkStudentIDAvailability": {
        const sid = String(args[0] || "").trim();
        const { data } = await sb.from("students").select("student_id").eq("student_id", sid).maybeSingle();
        return respond({ available: !data });
      }

      case "generateNextAvailableStudentID": {
        const { data } = await sb.from("students").select("student_id");
        const used = new Set((data || []).map((s) => parseInt(String(s.student_id || "0"), 10)).filter((n) => !isNaN(n)));
        let cand = 30001;
        while (used.has(cand) && cand <= 99999) cand++;
        return respond({ success: true, studentId: String(cand).padStart(5, "0"), numericId: cand });
      }

      case "lookupExistingStudentID": {
        const idCard = String(args[0] || "").trim();
        const { data } = await sb.from("students").select("student_id, prefix, first_name, last_name").eq("national_id", idCard).maybeSingle();
        return respond(
          data
            ? { found: true, studentId: data.student_id, fullName: `${data.prefix || ""}${data.first_name || ""} ${data.last_name || ""}`.trim() }
            : { found: false },
        );
      }

      case "importToStudentSheet": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const sid = String(p.studentId || "").trim();
        if (!sid) return respond({ success: false, message: "ไม่พบรหัสนักเรียน" });
        const { error } = await sb.from("students").upsert(
          {
            student_id: sid,
            prefix: String(p.prefix || ""),
            first_name: String(p.firstName || ""),
            last_name: String(p.lastName || ""),
            room: String(p.room || p.grade || ""),
            national_id: String(p.idCard || ""),
            status: "กำลังศึกษา",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "student_id" },
        );
        if (error) throw error;
        return respond({ success: true, studentId: sid });
      }

      case "getRawDataForPrint": {
        const sid = String(args[0] || "").trim();
        const { data } = await sb.from("admission_applications").select("*").eq("id", sid).maybeSingle();
        return respond(data?.raw_json || null);
      }

      case "backupAllData": {
        const { data } = await sb.from("admission_applications").select("*");
        return respond(JSON.stringify(data || []));
      }

      case "restoreAllData":
        return respond({ success: true });

      default:
        return json({ ok: false, error: `Unknown admission action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
