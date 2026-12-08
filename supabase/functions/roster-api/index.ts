import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

const INACTIVE_STATUSES = new Set(["ลาออก", "พ้นสภาพ", "จบการศึกษา"]);

function getGenderCode(prefix: string): number {
  const p = String(prefix || "").trim().replace(/\s+/g, "");
  if (/^(ด\.ช\.|เด็กชาย|นาย)/.test(p)) return 1;
  if (/^(ด\.ญ\.|เด็กหญิง|นาง|น\.ส\.|นางสาว)/.test(p)) return 2;
  return 3;
}

function sortAndRenumber(rows: any[]): any[] {
  rows.sort((a, b) => {
    const classDiff = String(a.classStr).localeCompare(String(b.classStr), "th");
    if (classDiff !== 0) return classDiff;
    const genDiff = getGenderCode(a.title) - getGenderCode(b.title);
    if (genDiff !== 0) return genDiff;
    const fDiff = String(a.fname).localeCompare(String(b.fname), "th");
    if (fDiff !== 0) return fDiff;
    return String(a.lname).localeCompare(String(b.lname), "th");
  });
  const counters: Record<string, number> = {};
  for (const r of rows) {
    r.oldNo = r.no;
    if (!counters[r.classStr]) counters[r.classStr] = 1;
    r.no = counters[r.classStr]++;
  }
  return rows;
}

async function writeRosterLog(action: string, detail: string) {
  try {
    await supabase.from("activity_logs").insert({
      role: "Roster",
      user_id: "roster",
      user_name: "ใบรายชื่อนักเรียน",
      action,
      detail,
    });
  } catch (_) {}
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonRes({ success: false, message: "Method not allowed" }, 405);
  }

  let body: { action?: string; args?: unknown[] } = {};
  try {
    body = await req.json();
  } catch (_) {
    return jsonRes({ success: false, message: "Invalid JSON body" }, 400);
  }

  const action = String(body.action || "").trim();
  const args = Array.isArray(body.args) ? body.args : [];

  try {
    switch (action) {
      case "getRoomList": {
        const { data } = await supabase.from("students").select("room, status");
        const seen = new Set<string>();
        for (const r of data || []) {
          const cls = String(r.room || "").trim();
          const sts = String(r.status || "").trim();
          if (cls && !INACTIVE_STATUSES.has(sts)) seen.add(cls);
        }
        const order = ["เตรียมอนุบาล", "อ.", "ป.", "ม."];
        const sorted = Array.from(seen).sort((a, b) => {
          const ai = order.findIndex((p) => a.startsWith(p));
          const bi = order.findIndex((p) => b.startsWith(p));
          if (ai !== bi) return ai - bi;
          return a.localeCompare(b, "th");
        });
        return jsonRes(sorted);
      }

      case "getStudentData": {
        const page = Number(args[0]) || 1;
        const limit = Number(args[1]) || 5000;
        const roomFilter = String(args[2] || "").trim();

        let q = supabase.from("students").select("*");
        if (roomFilter) q = q.eq("room", roomFilter);
        const { data } = await q;

        const cleanData: any[] = [];
        for (const row of data || []) {
          const sts = String(row.status || "").trim() || "กำลังศึกษา";
          const cls = String(row.room || "").trim();
          if (!cls || INACTIVE_STATUSES.has(sts)) continue;
          if (!row.student_id && !row.first_name) continue;
          cleanData.push({
            sheetRow: row.id,
            classStr: cls,
            no: row.seat_no || "",
            id: row.student_id || "",
            title: row.prefix || "",
            fname: row.first_name || "",
            lname: row.last_name || "",
            status: sts,
            isRetained: sts === "ซ้ำชั้น",
            scoreStatus: row.score_status || "ครบ",
          });
        }
        sortAndRenumber(cleanData);
        const start = (page - 1) * limit;
        return jsonRes({
          data: limit ? cleanData.slice(start, start + limit) : cleanData,
          totalCount: cleanData.length,
          totalPages: limit ? Math.max(1, Math.ceil(cleanData.length / limit)) : 1,
          currentPage: page,
        });
      }

      case "getStudentDataForPrint": {
        const roomFilter = String(args[0] || "").trim();
        let q = supabase.from("students").select("*");
        if (roomFilter) q = q.eq("room", roomFilter);
        const { data } = await q;

        const rows: any[] = [];
        for (const row of data || []) {
          const sts = String(row.status || "").trim() || "กำลังศึกษา";
          const cls = String(row.room || "").trim();
          if (!cls || INACTIVE_STATUSES.has(sts)) continue;
          if (!row.student_id && !row.first_name) continue;
          rows.push({
            classStr: cls,
            no: row.seat_no || "",
            id: row.student_id || "",
            title: row.prefix || "",
            fname: row.first_name || "",
            lname: row.last_name || "",
            isRetained: sts === "ซ้ำชั้น",
          });
        }
        sortAndRenumber(rows);
        return jsonRes(rows);
      }

      case "updateStudentData": {
        const updatedRecords = Array.isArray(args[0]) ? args[0] : [];
        for (const rec of updatedRecords as any[]) {
          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (rec.title !== undefined) patch.prefix = String(rec.title);
          if (rec.fname !== undefined) patch.first_name = String(rec.fname);
          if (rec.lname !== undefined) patch.last_name = String(rec.lname);
          if (rec.seq !== undefined) patch.seat_no = String(rec.seq);
          if (rec.sheetRow) {
            await supabase.from("students").update(patch).eq("id", rec.sheetRow);
          } else if (rec.id) {
            await supabase.from("students").update(patch).eq("student_id", String(rec.id).trim());
          }
        }
        await writeRosterLog("updateStudentData", `แก้ไข/ปรับเลขที่ ${updatedRecords.length} รายการ`);
        return jsonRes("บันทึกข้อมูลและปรับเลขที่สำเร็จ");
      }

      case "promoteClassByIds": {
        const studentIds = Array.isArray(args[0]) ? args[0].map((id) => String(id).trim()).filter(Boolean) : [];
        const targetClass = String(args[1] || "").trim();
        if (studentIds.length === 0) return jsonRes({ success: true, count: 0, notFound: [] });

        if (targetClass === "จบการศึกษา") {
          const { data: upd } = await supabase
            .from("students")
            .update({ status: "จบการศึกษา", updated_at: new Date().toISOString() })
            .in("student_id", studentIds)
            .select("student_id");
          const foundSet = new Set((upd || []).map((r) => r.student_id));
          const notFound = studentIds.filter((id) => !foundSet.has(id));
          await writeRosterLog("promoteClassByIds", `จบการศึกษา ${foundSet.size} คน`);
          return jsonRes({ success: true, count: foundSet.size, notFound });
        }

        const { data: upd } = await supabase
          .from("students")
          .update({ room: targetClass, updated_at: new Date().toISOString() })
          .in("student_id", studentIds)
          .select("student_id");
        const foundSet = new Set((upd || []).map((r) => r.student_id));
        const notFound = studentIds.filter((id) => !foundSet.has(id));
        await writeRosterLog("promoteClassByIds", `ย้าย ${foundSet.size} คน -> ${targetClass}`);
        return jsonRes({ success: true, count: foundSet.size, notFound });
      }

      case "promoteRoom": {
        const fromRoom = String(args[0] || "").trim();
        const targetClass = String(args[1] || "").trim();
        if (!fromRoom || !targetClass) {
          return jsonRes({ success: false, message: "กรุณาระบุห้องต้นทางและห้องปลายทาง" });
        }
        const patch = targetClass === "จบการศึกษา"
          ? { status: "จบการศึกษา", updated_at: new Date().toISOString() }
          : { room: targetClass, updated_at: new Date().toISOString() };
        const { data: upd } = await supabase
          .from("students")
          .update(patch)
          .eq("room", fromRoom)
          .eq("status", "กำลังศึกษา")
          .select("student_id");
        const cnt = (upd || []).length;
        if (cnt === 0) return jsonRes({ success: false, message: "ไม่พบนักเรียนในห้องที่เลือก" });
        await writeRosterLog("promoteRoom", `ย้ายยกห้อง ${fromRoom} -> ${targetClass} (${cnt} คน)`);
        return jsonRes({ success: true, count: cnt, message: `ย้ายนักเรียนจำนวน ${cnt} คน สำเร็จ` });
      }

      case "getTeacherList": {
        const { data } = await supabase.from("teachers").select("prefix, first_name, last_name").order("seq_no", { ascending: true });
        const teachers = (data || [])
          .filter((t) => String(t.first_name || "").trim() !== "")
          .map((t) => ({
            fullName: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            prefix: t.prefix || "",
            fname: t.first_name || "",
            lname: t.last_name || "",
          }));
        return jsonRes(teachers);
      }

      case "getRoomSettings": {
        const room = String(args[0] || "").trim();
        const defaultYear = String(new Date().getFullYear() + 543);
        const { data: allRows } = await supabase.from("roster_room_settings").select("*");
        let year = defaultYear;
        let teacher = "";
        for (const row of allRows || []) {
          if (row.academic_year) year = row.academic_year;
          if (room && String(row.room).trim() === room) {
            teacher = row.teacher_name || "";
            if (row.academic_year) year = row.academic_year;
            break;
          }
        }
        return jsonRes({ teacher, year });
      }

      case "saveRoomSettings": {
        const room = String(args[0] || "").trim();
        const teacherName = String(args[1] || "").trim();
        const year = String(args[2] || "").trim();
        if (!room && !year) return jsonRes({ success: false, message: "ไม่มีข้อมูลให้บันทึก" });

        if (room) {
          await supabase.from("roster_room_settings").upsert({
            room,
            teacher_name: teacherName,
            academic_year: year,
            updated_at: new Date().toISOString(),
          }, { onConflict: "room" });
          await writeRosterLog("saveRoomSettings", `ห้อง ${room} -> ครู: ${teacherName}, ปี: ${year}`);
          return jsonRes({ success: true, message: "บันทึกข้อมูลเรียบร้อยแล้ว" });
        }
        await writeRosterLog("saveRoomSettings", `บันทึกปีการศึกษา -> ${year}`);
        return jsonRes({ success: true, message: "บันทึกปีการศึกษาเรียบร้อยแล้ว" });
      }

      case "getActivityLog": {
        const limit = Number(args[0]) || 50;
        const { data } = await supabase
          .from("activity_logs")
          .select("created_at, action, detail")
          .eq("role", "Roster")
          .order("created_at", { ascending: false })
          .limit(limit);
        return jsonRes((data || []).map((r) => ({
          timestamp: new Date(r.created_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" }),
          action: `${r.action}: ${r.detail}`.trim(),
        })));
      }

      default:
        return jsonRes({ success: false, message: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    return jsonRes({ success: false, message: String(err) }, 500);
  }
});
