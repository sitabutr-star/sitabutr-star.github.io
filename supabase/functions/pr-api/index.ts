import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { notifyTeachersWithPush } from "../_shared/staff-push.ts";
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

function padZero(v: unknown, minLen = 5): string {
  const s = String(v ?? "").trim();
  if (!s) return "";
  return /^\d+$/.test(s) && s.length < minLen ? s.padStart(minLen, "0") : s;
}

function resolveGrade(room: string): string {
  const s = String(room || "").trim();
  if (s.includes("/")) return s.split("/")[0].trim();
  return s;
}

function computeStatus(startIso?: string, endIso?: string): string {
  const now = Date.now();
  const s = startIso ? new Date(startIso).getTime() : 0;
  let e = Infinity;
  if (endIso && String(endIso).trim() !== "") {
    const pe = new Date(endIso).getTime();
    if (!isNaN(pe)) e = pe;
  }
  if (now < s) return "รอเผยแพร่";
  if (now > e) return "หมดเวลา";
  return "กำลังเผยแพร่";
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

    const getStudentDir = async () => {
      const { data, error } = await sb
        .from("students")
        .select("student_id, room, prefix, first_name, last_name")
        .order("room")
        .order("seat_no");
      if (error) throw error;
      return (data || []).map((s) => {
        const sid = padZero(s.student_id, 5);
        const rm = String(s.room || "").trim();
        return {
          studentId: sid,
          rawId: sid.replace(/^0+/, ""),
          name: `${s.prefix || ""}${s.first_name || ""} ${s.last_name || ""}`.trim(),
          grade: resolveGrade(rm),
          room: rm,
        };
      });
    };

    const getNextNewsCode = async (): Promise<string> => {
      const { data } = await sb.from("pr_announcements").select("news_code");
      let maxNum = 0;
      for (const r of data || []) {
        const num = parseInt(String(r.news_code || "").replace(/\D/g, ""), 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
      return String(maxNum + 1).padStart(5, "0");
    };

    switch (action) {
      case "getNextNewsCode":
        return respond(await getNextNewsCode());

      case "getStudentDirectory":
        return respond(await getStudentDir());

      case "searchStudents": {
        const q = String(args[0] || "").trim().toLowerCase();
        if (!q) return respond([]);
        const dir = await getStudentDir();
        return respond(
          dir
            .filter((s) => `${s.studentId} ${s.rawId} ${s.name} ${s.grade} ${s.room}`.toLowerCase().includes(q))
            .slice(0, 30),
        );
      }

      case "getSystemInfo": {
        const [dir, nextCode] = await Promise.all([getStudentDir(), getNextNewsCode()]);
        const roomsByGrade: Record<string, string[]> = {};
        for (const s of dir) {
          if (!s.grade) continue;
          if (!roomsByGrade[s.grade]) roomsByGrade[s.grade] = [];
          if (s.room && !roomsByGrade[s.grade].includes(s.room)) roomsByGrade[s.grade].push(s.room);
        }
        return respond({
          schoolName: "โรงเรียนสีตบุตรบำรุง",
          logoUrl: "https://i.postimg.cc/GhZgMM3p/tra-rr.png",
          nextNewsCode: nextCode,
          grades: Object.keys(roomsByGrade),
          roomsByGrade,
        });
      }

      case "saveAnnouncement": {
        const d = (args[0] || {}) as Record<string, unknown>;
        if (!d.title) return respond({ success: false, message: "กรุณาระบุหัวข้อข่าวประชาสัมพันธ์" });
        let newsCode = d.newsCode && d.newsCode !== "AUTO" ? padZero(d.newsCode, 5) : "";
        if (!newsCode) newsCode = await getNextNewsCode();
        const startIso = String(d.startDate || new Date().toISOString().slice(0, 16));
        const endIso = String(d.endDate || "");
        const status = computeStatus(startIso, endIso);
        const nowStr = new Date().toISOString().replace("T", " ").slice(0, 19);
        const rec = {
          id: newsCode,
          news_code: newsCode,
          title: String(d.title || "").trim(),
          content: String(d.content || ""),
          category: String(d.priority || "normal"),
          target_type: String(d.targetType || "all"),
          target_value: String(d.targetRoom || d.targetGrade || d.targetStudentId || ""),
          start_date: startIso ? startIso.slice(0, 10) : null,
          end_date: endIso ? endIso.slice(0, 10) : null,
          status,
          raw_json: {
            ...d,
            newsCode,
            startDate: startIso,
            endDate: endIso,
            dateStr: nowStr,
            status,
          },
          updated_at: new Date().toISOString(),
        };
        const { error } = await sb.from("pr_announcements").upsert(rec, { onConflict: "id" });
        if (error) throw error;
        if (status === "active" || status === "published" || rec.target_type === "all" || rec.target_type === "staff") {
          await notifyTeachersWithPush(sb, {
            teacherIds: ["ALL"],
            expandAll: true,
            title: "📢 ข่าวประชาสัมพันธ์ใหม่",
            body: rec.title,
            category: "pr",
            url: "./#pr",
            tag: `pr-${newsCode}`,
            payload: { newsCode },
          });
        }
        if (status === "active" || status === "published" || rec.target_type === "all" || rec.target_type === "parent" || rec.target_type === "student") {
          const isSingleStudent = rec.target_type === "student" && rec.target_value;
          await notifyParentsWithPush(sb, {
            studentIds: isSingleStudent ? [rec.target_value] : ["ALL"],
            expandAll: !isSingleStudent,
            title: "📢 ประกาศจากโรงเรียนสีตบุตรบำรุง",
            body: rec.title,
            category: "pr",
            url: "./?tab=news",
            tag: `parent-pr-${newsCode}`,
            payload: { newsCode },
          });
        }
        return respond({ success: true, newsCode, message: "บันทึกข่าวประชาสัมพันธ์เรียบร้อยแล้ว" });
      }

      case "updateAnnouncement": {
        const newsCode = padZero(args[0], 5);
        const upd = (args[1] || {}) as Record<string, unknown>;
        const { data: ex } = await sb.from("pr_announcements").select("*").eq("news_code", newsCode).maybeSingle();
        if (!ex) return respond({ success: false, message: "ไม่พบรหัสข่าวสาร" });
        const raw = { ...(ex.raw_json || {}), ...upd, newsCode };
        const status = computeStatus(String(raw.startDate || ""), String(raw.endDate || ""));
        raw.status = status;
        const { error } = await sb
          .from("pr_announcements")
          .update({
            title: String(raw.title || ex.title),
            content: String(raw.content || ex.content),
            category: String(raw.category || ex.category || "ทั่วไป"),
            target_type: String(raw.targetType || ex.target_type),
            target_value: String(raw.targetValue || ex.target_value || ""),
            start_date: raw.startDate ? String(raw.startDate).slice(0, 10) : ex.start_date,
            end_date: raw.endDate ? String(raw.endDate).slice(0, 10) : ex.end_date,
            status,
            raw_json: raw,
            updated_at: new Date().toISOString(),
          })
          .eq("news_code", newsCode);
        if (error) throw error;
        return respond({ success: true, newsCode });
      }

      case "deleteAnnouncement": {
        const newsCode = padZero(args[0], 5);
        const { error } = await sb.from("pr_announcements").delete().eq("news_code", newsCode);
        if (error) throw error;
        return respond({ success: true, newsCode });
      }

      case "purgeExpiredAnnouncements": {
        const todayIso = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
        const { data: expired } = await sb.from("pr_announcements").select("news_code").lt("end_date", todayIso);
        if (expired && expired.length > 0) {
          await sb.from("pr_announcements").delete().lt("end_date", todayIso);
        }
        return respond({ success: true, purged: (expired || []).length });
      }

      case "getAnnouncementsPaginated": {
        const page = Math.max(1, parseInt(String(args[0] || "1"), 10) || 1);
        const pageSize = Math.max(1, Math.min(100, parseInt(String(args[1] || "10"), 10) || 10));
        const filter = String(args[2] || "all");
        const { data, error } = await sb
          .from("pr_announcements")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        let items = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const st = computeStatus(String(raw.startDate || ""), String(raw.endDate || ""));
          return {
            newsCode: r.news_code || r.id,
            title: r.title,
            content: r.content,
            targetType: String(raw.targetType || r.target_type || "all"),
            targetGrade: String(raw.targetGrade || ""),
            targetRoom: String(raw.targetRoom || ""),
            targetStudentId: String(raw.targetStudentId || ""),
            priority: String(raw.priority || r.category || "normal"),
            startDate: String(raw.startDate || r.start_date || ""),
            endDate: String(raw.endDate || r.end_date || ""),
            linkUrl: String(raw.linkUrl || ""),
            dateStr: String(raw.dateStr || r.created_at),
            status: st,
          };
        });
        if (filter !== "all") items = items.filter((i) => i.status === filter);
        const total = items.length;
        return respond({
          items: items.slice((page - 1) * pageSize, page * pageSize),
          total,
          page,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
          pageSize,
        });
      }

      case "getAnnouncementsForParent": {
        const sid = padZero(args[0], 5);
        const grade = String(args[1] || "").trim();
        const room = String(args[2] || "").trim();
        const { data, error } = await sb
          .from("pr_announcements")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        const out = (data || [])
          .map((r) => {
            const raw = (r.raw_json || {}) as Record<string, unknown>;
            return {
              newsCode: r.news_code || r.id,
              title: r.title,
              content: r.content,
              targetType: String(raw.targetType || r.target_type || "all"),
              targetGrade: String(raw.targetGrade || ""),
              targetRoom: String(raw.targetRoom || ""),
              targetStudentId: String(raw.targetStudentId || ""),
              priority: String(raw.priority || "normal"),
              startDate: String(raw.startDate || ""),
              endDate: String(raw.endDate || ""),
              linkUrl: String(raw.linkUrl || ""),
              dateStr: String(raw.dateStr || r.created_at),
              status: computeStatus(String(raw.startDate || ""), String(raw.endDate || "")),
            };
          })
          .filter((item) => {
            if (item.status === "หมดเวลา" || item.status === "รอเผยแพร่") return false;
            if (item.targetType === "all") return true;
            if (item.targetType === "grade") return item.targetGrade === grade;
            if (item.targetType === "room") return item.targetRoom === room;
            if (item.targetType === "student") return item.targetStudentId === sid;
            return true;
          });
        return respond(out);
      }

      default:
        return json({ ok: false, error: `Unknown pr action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
