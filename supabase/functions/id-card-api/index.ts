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

    const uploadB64ToBucket = async (bucket: string, path: string, rawB64: string, mimeType = "image/jpeg") => {
      const m = rawB64.match(/^data:([^;]+);base64,(.+)$/);
      const contentType = m ? m[1] : mimeType;
      const b64Body = m ? m[2] : rawB64;
      const bin = Uint8Array.from(atob(b64Body), (c) => c.charCodeAt(0));
      const { error: upErr } = await sb.storage.from(bucket).upload(path, bin, { contentType, upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = sb.storage.from(bucket).getPublicUrl(path);
      return `${pub.publicUrl}?v=${Date.now()}`;
    };

    switch (action) {
      case "apiGetInitialState": {
        const [
          { data: stuRows, error: stuErr },
          { data: teaRows, error: teaErr },
          { data: tplRows, error: tplErr },
          { data: mainCfg },
          { data: clsRows },
        ] = await Promise.all([
          sb.from("students").select("*").order("room").order("seat_no"),
          sb.from("teachers").select("*").order("seq_no"),
          sb.from("id_card_templates").select("*"),
          sb.from("school_settings").select("school_name, academic_year, director_name").eq("key", "MAIN").maybeSingle(),
          sb.from("classrooms").select("room, grade_level").order("room"),
        ]);
        if (stuErr) throw stuErr;
        if (teaErr) throw teaErr;
        if (tplErr) throw tplErr;
        const students = (stuRows || []).map((s) => {
          const fullName = `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim();
          const ex = (s.extra_json || {}) as Record<string, unknown>;
          return {
            id: s.student_id,
            studentId: s.student_id,
            name: fullName,
            fullName,
            fullNameEn: String(s.english_name || ex.fullNameEn || ""),
            citizenId: String(s.national_id || ex.citizenId || ""),
            room: s.room || "",
            classroom: s.room || "",
            number: s.seat_no || 0,
            mifareUid: s.card_number || "",
            photoUrl: String(ex.photoUrl || ""),
            role: "student",
          };
        });
        const allTeachers = (teaRows || []).map((t) => {
          const fullName = `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim();
          const ex = (t.extra_json || {}) as Record<string, unknown>;
          return {
            id: t.teacher_id,
            teacherId: t.teacher_id,
            name: fullName,
            fullName,
            fullNameEn: String(t.english_name || ex.fullNameEn || ""),
            citizenId: String(t.national_id || ex.citizenId || ""),
            position: t.position || "",
            department: t.staff_type || "",
            mifareUid: t.card_id || "",
            photoUrl: String(ex.photoUrl || ""),
            role: String(t.staff_type || "").toLowerCase().includes("oca") || String(t.position || "").toLowerCase().includes("oriental") ? "oca" : "teacher",
          };
        });
        const teachers = allTeachers.filter((t) => t.role === "teacher");
        const oca = allTeachers.filter((t) => t.role === "oca");
        const templates = (tplRows || []).map((r) => ({ id: r.id, name: r.name, ...(r.template_json || {}) }));
        const specs = { widthMm: 85.6, heightMm: 53.98, dpi: 300 };
        const stats = {
          totalStudents: students.length,
          totalTeachers: teachers.length,
          totalOca: oca.length,
          totalTemplates: templates.length,
          mifareLinkedCount:
            students.filter((s) => s.mifareUid).length +
            teachers.filter((t) => t.mifareUid).length +
            oca.filter((o) => o.mifareUid).length,
          systemStatus: { connected: true, engine: "Supabase" },
        };
        const payload = {
          students, teachers, oca, templates, specs, stats,
          systemStatus: stats.systemStatus,
          schoolSettings: mainCfg || null,
          classrooms: clsRows || [],
        };
        return respond({ success: true, data: payload, ...payload });
      }

      case "apiSaveTemplate": {
        const t = (args[0] || {}) as Record<string, unknown>;
        const id = String(t.templateId || t.id || `TPL-${Date.now()}`);
        const { error } = await sb.from("id_card_templates").upsert({
          id,
          name: String(t.name || "เทมเพลตบัตร"),
          template_json: { ...t, id, templateId: id },
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, data: { id, templateId: id, ...t } });
      }

      case "apiLinkMifareUid": {
        const [role, id, mifareUid] = args;
        if (role === "student") {
          await sb.from("students").update({ card_number: String(mifareUid || "") }).eq("student_id", String(id));
        } else {
          await sb.from("teachers").update({ card_id: String(mifareUid || "") }).eq("teacher_id", String(id));
        }
        return respond({ success: true, data: { id, mifareUid } });
      }

      case "apiUploadImage": {
        const [category, personId, base64Data, mimeType] = args;
        const pid = String(personId || "").trim();
        const rawB64 = String(base64Data || "").trim();
        if (!pid || !rawB64) return respond({ success: false, error: "ข้อมูลรูปภาพหรือรหัสไม่ครบถ้วน" });
        const cat = String(category || "").toLowerCase();
        const ext = String(mimeType || "").includes("png") ? "png" : "jpg";
        let folder = "students";
        if (cat.includes("teacher") || cat === "oca" || cat === "staff") folder = "teachers";
        else if (cat.includes("template")) folder = "templates";
        const publicUrl = await uploadB64ToBucket("id-card-photos", `${folder}/${encodeURIComponent(pid)}.${ext}`, rawB64, String(mimeType || "image/jpeg"));

        if (cat === "student" || cat === "students" || cat === "student_photo") {
          const { data: row } = await sb.from("students").select("extra_json").eq("student_id", pid).maybeSingle();
          if (row) {
            const nextExtra = { ...((row.extra_json || {}) as Record<string, unknown>), photoUrl: publicUrl };
            const { error } = await sb.from("students").update({ extra_json: nextExtra }).eq("student_id", pid);
            if (error) throw error;
          }
        } else if (cat === "teacher" || cat === "teachers" || cat === "oca" || cat === "staff" || cat === "teacher_photo") {
          const { data: row } = await sb.from("teachers").select("extra_json").eq("teacher_id", pid).maybeSingle();
          if (row) {
            const nextExtra = { ...((row.extra_json || {}) as Record<string, unknown>), photoUrl: publicUrl };
            const { error } = await sb.from("teachers").update({ extra_json: nextExtra }).eq("teacher_id", pid);
            if (error) throw error;
          }
        }
        return respond({ success: true, data: { url: publicUrl } });
      }

      case "apiUploadBatchImages": {
        const items = Array.isArray(args[0]) ? (args[0] as Array<Record<string, unknown>>) : [];
        let uploadedCount = 0;
        const unmatched: string[] = [];
        for (const item of items) {
          const rawName = String(item.fileName || item.personId || "").trim();
          const stem = rawName.replace(/\.[^.]+$/, "").trim();
          const b64 = String(item.base64Data || item.data || "").trim();
          if (!stem || !b64) continue;
          const { data: stu } = await sb.from("students").select("student_id, extra_json").eq("student_id", stem).maybeSingle();
          if (stu) {
            const url = await uploadB64ToBucket("id-card-photos", `students/${encodeURIComponent(stem)}.jpg`, b64, String(item.mimeType || "image/jpeg"));
            await sb.from("students").update({ extra_json: { ...((stu.extra_json || {}) as Record<string, unknown>), photoUrl: url } }).eq("student_id", stem);
            uploadedCount++;
            continue;
          }
          const { data: tea } = await sb.from("teachers").select("teacher_id, extra_json").ilike("teacher_id", stem).maybeSingle();
          if (tea) {
            const url = await uploadB64ToBucket("id-card-photos", `teachers/${encodeURIComponent(tea.teacher_id)}.jpg`, b64, String(item.mimeType || "image/jpeg"));
            await sb.from("teachers").update({ extra_json: { ...((tea.extra_json || {}) as Record<string, unknown>), photoUrl: url } }).eq("teacher_id", tea.teacher_id);
            uploadedCount++;
            continue;
          }
          unmatched.push(rawName);
        }
        return respond({ success: true, data: { uploadedCount, unmatched } });
      }

      case "apiGetImageBase64":
      case "apiSyncFolderPhotos":
      case "apiConnectSpreadsheet":
        return respond({ success: true, data: {} });

      default:
        return json({ ok: false, error: `Unknown id-card action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
