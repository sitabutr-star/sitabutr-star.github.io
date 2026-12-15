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

const OFFICIAL_DUTY_SLOTS = [
  { id: "SLOT_1", name: "หน้าประตู 1", time: "07.00 - 08.00 น.", startTime: "07:00", endTime: "08:00", location: "หน้าประตู 1", maxStaff: 3 },
  { id: "SLOT_2", name: "หน้าเสาธง", time: "07.50 - 09.00 น.", startTime: "07:50", endTime: "09:00", location: "หน้าเสาธง", maxStaff: 3 },
  { id: "SLOT_3", name: "หน้าตึกปรีชาฯ (เช้า)", time: "07.00 - 08.00 น.", startTime: "07:00", endTime: "08:00", location: "หน้าตึกปรีชาฯ", maxStaff: 3 },
  { id: "SLOT_4", name: "หน้าตึกปรีชาฯ (สาย)", time: "08.00 - 10.00 น.", startTime: "08:00", endTime: "10:00", location: "หน้าตึกปรีชาฯ", maxStaff: 3 },
  { id: "SLOT_5", name: "โรงอาหาร", time: "11.50 - 12.40 น.", startTime: "11:50", endTime: "12:40", location: "โรงอาหาร", maxStaff: 3 },
  { id: "SLOT_6", name: "สนามหน้าอาคารเรียน", time: "11.50 - 12.40 น.", startTime: "11:50", endTime: "12:40", location: "สนามหน้าอาคารเรียน", maxStaff: 3 },
  { id: "SLOT_7", name: "หน้าตึกปรีชาฯ (เย็นช่วง 1)", time: "16.00 - 16.30 น.", startTime: "16:00", endTime: "16:30", location: "หน้าตึกปรีชาฯ", maxStaff: 3 },
  { id: "SLOT_8", name: "ประตู 1 (เย็นช่วง 1)", time: "16.00 - 16.30 น.", startTime: "16:00", endTime: "16:30", location: "ประตู 1", maxStaff: 3 },
  { id: "SLOT_9", name: "หน้าตึกปรีชาฯ (เย็นช่วง 2)", time: "16.30 - 17.00 น.", startTime: "16:30", endTime: "17:00", location: "หน้าตึกปรีชาฯ", maxStaff: 3 },
  { id: "SLOT_10", name: "ประตู 1 (เย็นช่วง 2)", time: "16.30 - 17.00 น.", startTime: "16:30", endTime: "17:00", location: "ประตู 1", maxStaff: 3 },
  { id: "SLOT_11", name: "หน้าตึกปรีชาฯ (ครูสอนคาบ 10)", time: "17.00 - 17.30 น.", startTime: "17:00", endTime: "17:30", location: "หน้าตึกปรีชาฯ", maxStaff: 3 },
];

const THAI_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

function getBangkokNow() {
  const bkkMs = Date.now() + 7 * 3600 * 1000;
  const d = new Date(bkkMs);
  const dateStr = d.toISOString().slice(0, 10);
  const timeStr = d.toISOString().slice(11, 19);
  const [y, m, day] = dateStr.split("-");
  const thaiFormatted = `${parseInt(day, 10)} ${THAI_MONTHS[parseInt(m, 10) - 1]} ${parseInt(y, 10) + 543}`;
  return {
    epochMs: Date.now(),
    dateStr,
    timeStr,
    thaiFormatted,
    iso: new Date().toISOString(),
    source: "Supabase GMT+7",
  };
}

function toArabicDigits(s: string): string {
  const map: Record<string, string> = { "๐": "0", "๑": "1", "๒": "2", "๓": "3", "๔": "4", "๕": "5", "๖": "6", "๗": "7", "๘": "8", "๙": "9" };
  return s.replace(/[๐-๙]/g, (c) => map[c] ?? c);
}

function getMonthEndDate(ym: string): string {
  const parts = String(ym || "").split("-");
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (!y || !m) return `${ym}-28`;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}

function isSchoolStaff(row: Record<string, unknown>): boolean {
  const tid = String(row.teacher_id || "").trim().toUpperCase();
  const dept = String(row.staff_type || row.department || "").trim();
  if (/^(OCA|FD|K\d)/i.test(tid)) return false;
  if (/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept)) return false;
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const rawAction = String(body?.action || "");
    const rawArgs = Array.isArray(body?.args) ? body.args : [];
    const subAction = rawAction === "handleApiRequest" ? String(rawArgs[0] || "") : rawAction;
    const params = (rawAction === "handleApiRequest" ? (rawArgs[1] || {}) : (rawArgs[0] || {})) as Record<string, unknown>;
    const postBody = (rawAction === "handleApiRequest" ? (rawArgs[2] || rawArgs[1] || {}) : (rawArgs[0] || {})) as Record<string, unknown>;
    const sb = getSupabase();

    const respond = (result: unknown) => json({ ok: true, result });

    const getStaffAll = async () => {
      const { data, error } = await sb.from("teachers").select("*").order("teacher_id");
      if (error) throw error;
      return (data || []).filter((t) => isSchoolStaff(t as Record<string, unknown>)).map((t) => ({
        staffId: String(t.teacher_id || ""),
        fullName: String(t.full_name || `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim()),
        department: String(t.department || "ครูและบุคลากรทางการศึกษา"),
        position: String(t.position || "ครู/บุคลากร"),
        phone: String(t.phone || ""),
        photoUrl: String(t.photo_url || ""),
      }));
    };

    const getAdminPin = async (): Promise<string> => {
      const { data } = await sb.from("duty_settings").select("value").eq("key", "ADMIN_PIN").maybeSingle();
      return String(data?.value || "1729");
    };

    switch (subAction) {
      case "getNavyTime":
        return respond({ success: true, data: getNavyTimeSyncInfo() });

      case "getStaffList": {
        const search = String(params.search || "").toLowerCase().trim();
        const dept = String(params.department || "");
        const page = parseInt(String(params.page || "1"), 10) || 1;
        const pageSize = parseInt(String(params.pageSize || "20"), 10) || 20;
        let list = await getStaffAll();
        if (dept && dept !== "ALL") list = list.filter((s) => s.department === dept);
        if (search) {
          const sa = toArabicDigits(search);
          list = list.filter((s) =>
            `${s.staffId} ${s.fullName} ${s.position} ${s.phone}`.toLowerCase().includes(sa),
          );
        }
        const total = list.length;
        return respond({
          success: true,
          data: {
            items: list.slice((page - 1) * pageSize, page * pageSize),
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
          },
        });
      }

      case "getStaffMember": {
        const q = toArabicDigits(String(params.staffId || params.query || postBody.staffId || postBody.query || "").trim()).toLowerCase();
        const list = await getStaffAll();
        const found = list.find(
          (s) => s.staffId.toLowerCase() === q || s.phone === q || s.fullName.toLowerCase().includes(q),
        );
        if (!found) return respond({ success: false, error: "ไม่พบข้อมูลบุคลากร" });
        return respond({ success: true, data: found });
      }

      case "getDutyLogs": {
        const dateFilter = String(params.date || "").trim();
        const shiftFilter = String(params.shift || "").trim();
        const searchQuery = String(params.search || "").toLowerCase().trim();
        const page = parseInt(String(params.page || "1"), 10) || 1;
        const pageSize = parseInt(String(params.pageSize || "20"), 10) || 20;

        let q = sb.from("duty_logs").select("*").order("created_at", { ascending: false }).limit(1000);
        if (dateFilter) q = q.eq("duty_date", dateFilter);
        if (shiftFilter) q = q.eq("duty_type", shiftFilter);
        const { data, error } = await q;
        if (error) throw error;

        let rows = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          return {
            logId: r.id,
            dutyDate: r.duty_date,
            dutyShift: r.duty_type,
            dutyLocation: r.location,
            staffId: r.staff_id,
            staffName: r.staff_name,
            department: r.position,
            phone: String(raw.phone || ""),
            checkInTime: r.duty_time,
            checkOutTime: String(raw.checkOutTime || ""),
            status: r.status,
            isSubstitute: String(r.status || "").includes("แทน") || Boolean(raw.isSubstitute),
            substituteFor: String(raw.substituteFor || ""),
            photoUrl: String(raw.photoUrl || r.photo_url || raw.photoData || ""),
            notes: r.note,
          };
        });
        if (searchQuery) {
          rows = rows.filter((r) =>
            `${r.staffId} ${r.staffName} ${r.department} ${r.dutyLocation} ${r.notes}`.toLowerCase().includes(searchQuery),
          );
        }
        const total = rows.length;
        return respond({
          success: true,
          data: {
            items: rows.slice((page - 1) * pageSize, page * pageSize),
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
          },
        });
      }

      case "recordDutyCheckIn": {
        const b = postBody || {};
        const adminBypass = Boolean(b.adminBypass);
        if (adminBypass) {
          const expected = await getAdminPin();
          if (String(b.adminPin || b.pin || "") !== expected) {
            return respond({ success: false, error: "รหัส Admin PIN ไม่ถูกต้อง" });
          }
        }
        const now = getBangkokNow();
        const staffId = String(b.staffId || "").trim();
        const staffList = await getStaffAll();
        const match = staffList.find((s) => s.staffId.toLowerCase() === staffId.toLowerCase());
        if (!match && !adminBypass) {
          return respond({ success: false, error: "ไม่พบรหัสบุคลากรนี้ในระบบโรงเรียนสีตบุตรบำรุง" });
        }
        const logId = String(b.logId || `DUTY-${Date.now()}`);
        const dutyDate = (adminBypass && b.dutyDate) ? String(b.dutyDate) : now.dateStr;
        const dutyTime = (adminBypass && b.checkInTime) ? String(b.checkInTime) : now.timeStr;
        const dutyShift = String(b.dutyShift || "เวรประจำวัน");
        const resolvedStaffId = match?.staffId || staffId;

        if (!adminBypass && resolvedStaffId) {
          const { data: sameDayRows } = await sb
            .from("duty_logs")
            .select("id, staff_id")
            .eq("duty_date", dutyDate)
            .eq("duty_type", dutyShift);
          const list = sameDayRows || [];
          if (list.some((r) => String(r.staff_id || "").toLowerCase() === resolvedStaffId.toLowerCase())) {
            return respond({ success: false, isDuplicate: true, error: "ท่านได้ลงเวลาปฏิบัติหน้าที่ในจุดเวรนี้วันนี้แล้ว" });
          }
          if (list.length >= 3) {
            return respond({ success: false, error: "จุดปฏิบัติหน้าที่นี้มีผู้ลงเวลาครบ 3 ท่านแล้ว" });
          }
        }

        let photoUrl = String(b.photoUrl || "");
        const rawPhotoData = String(b.photoData || "").trim();
        if (!photoUrl && rawPhotoData) {
          try {
            const m = rawPhotoData.match(/^data:([^;]+);base64,(.+)$/);
            const contentType = m ? m[1] : "image/jpeg";
            const b64Body = m ? m[2] : rawPhotoData;
            const bin = Uint8Array.from(atob(b64Body), (c) => c.charCodeAt(0));
            const storagePath = `${dutyDate}/${encodeURIComponent(logId)}.jpg`;
            const { error: upErr } = await sb.storage.from("duty-photos").upload(storagePath, bin, { contentType, upsert: true });
            if (!upErr) {
              const { data: pub } = sb.storage.from("duty-photos").getPublicUrl(storagePath);
              photoUrl = pub.publicUrl;
            }
          } catch (_uErr) {}
        }

        const isSub = Boolean(b.isSubstitute) || String(b.status || "").includes("แทน");
        const cleanRaw = { ...b, logId, phone: match?.phone || b.phone || "", photoUrl };
        delete (cleanRaw as Record<string, unknown>).photoData;

        const row = {
          id: logId,
          duty_date: dutyDate,
          duty_time: dutyTime,
          duty_type: dutyShift,
          staff_id: resolvedStaffId,
          staff_name: match?.fullName || String(b.staffName || ""),
          position: match?.department || String(b.department || ""),
          location: String(b.dutyLocation || "หน้าโรงเรียน"),
          status: isSub ? "เข้าเวรแทน" : String(b.status || "ปกติ"),
          note: String(b.notes || "เหตุการณ์ปกติ"),
          photo_url: photoUrl,
          lat: b.lat !== undefined ? Number(b.lat) : null,
          lng: b.lng !== undefined ? Number(b.lng) : null,
          raw_json: cleanRaw,
        };
        const { error } = await sb.from("duty_logs").upsert(row, { onConflict: "id" });
        if (error) throw error;
        if (row.staff_id) {
          await notifyTeachersWithPush(sb, {
            teacherIds: [row.staff_id],
            title: "🛡️ บันทึกเวรประจำวันสำเร็จ",
            body: `${row.staff_name || row.staff_id} • ${row.duty_type} (${row.location}) เวลา ${dutyTime} น.`,
            category: "duty",
            url: "./#duty-log",
            tag: `duty-${row.staff_id}-${dutyDate}`,
            payload: { logId, dutyDate, dutyShift: row.duty_type },
          });
        }
        const { count: slotCount } = await sb
          .from("duty_logs")
          .select("id", { count: "exact", head: true })
          .eq("duty_date", dutyDate)
          .eq("duty_type", dutyShift);
        return respond({
          success: true,
          data: {
            logId,
            dutyDate,
            dutyShift: row.duty_type,
            dutyLocation: row.location,
            staffId: row.staff_id,
            staffName: row.staff_name,
            checkInTime: dutyTime,
            status: row.status,
            photoUrl,
            slotCount: slotCount || 1,
          },
        });
      }

      case "deleteDutyLog": {
        const logId = String(postBody.logId || params.logId || "");
        const pin = String(postBody.pin || params.pin || "");
        if (pin !== (await getAdminPin())) return respond({ success: false, error: "รหัส Admin PIN ไม่ถูกต้อง" });
        const { error } = await sb.from("duty_logs").delete().eq("id", logId);
        if (error) throw error;
        return respond({ success: true });
      }

      case "deleteMonthlyDutyRecords": {
        const month = String(postBody.month || params.month || "");
        const pin = String(postBody.pin || params.pin || "");
        if (pin !== (await getAdminPin())) return respond({ success: false, error: "รหัส Admin PIN ไม่ถูกต้อง" });
        const endDate = getMonthEndDate(month);
        const { data: toDel } = await sb.from("duty_logs").select("id, photo_url").gte("duty_date", `${month}-01`).lte("duty_date", endDate);
        const deletedPhotosCount = (toDel || []).filter((r) => Boolean(r.photo_url)).length;
        const { error } = await sb.from("duty_logs").delete().gte("duty_date", `${month}-01`).lte("duty_date", endDate);
        if (error) throw error;
        await sb.from("duty_monthly_signatures").delete().eq("month_key", month);
        return respond({ success: true, deletedCount: (toDel || []).length, deletedPhotosCount });
      }

      case "verifyAdminPin": {
        const pin = String(postBody.pin || params.pin || "");
        const valid = pin === (await getAdminPin());
        return respond(valid ? { success: true, valid: true } : { success: false, valid: false, error: "รหัส Admin PIN ไม่ถูกต้อง" });
      }

      case "setAdminPin": {
        const oldPin = String(postBody.oldPin || params.oldPin || "");
        const newPin = String(postBody.newPin || params.newPin || "");
        if (oldPin !== (await getAdminPin())) return respond({ success: false, error: "รหัส Admin PIN เดิมไม่ถูกต้อง" });
        const { error } = await sb.from("duty_settings").upsert({ key: "ADMIN_PIN", value: newPin, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getDailyDutyReport": {
        const dateStr = String(params.date || postBody.date || getBangkokNow().dateStr);
        const { data, error } = await sb.from("duty_logs").select("*").eq("duty_date", dateStr).order("duty_time");
        if (error) throw error;
        return respond({
          success: true,
          data: {
            date: dateStr,
            items: (data || []).map((r) => ({
              logId: r.id,
              dutyDate: r.duty_date,
              dutyShift: r.duty_type,
              dutyLocation: r.location,
              staffId: r.staff_id,
              staffName: r.staff_name,
              department: r.position,
              checkInTime: r.duty_time,
              status: r.status,
              notes: r.note,
            })),
          },
        });
      }

      case "getMonthlyDutyReport": {
        const monthStr = String(params.month || params.date || postBody.month || getBangkokNow().dateStr.slice(0, 7));
        const endDate = getMonthEndDate(monthStr);
        const { data, error } = await sb
          .from("duty_logs")
          .select("*")
          .gte("duty_date", `${monthStr}-01`)
          .lte("duty_date", endDate)
          .order("duty_date");
        if (error) throw error;
        const mapped = (data || []).map((r) => {
          const raw = (r.raw_json || {}) as Record<string, unknown>;
          const statusStr = String(r.status || "");
          const isSub = statusStr.includes("แทน") || Boolean(raw.isSubstitute);
          const photoUrl = String(raw.photoUrl || r.photo_url || raw.photoData || "");
          return {
            logId: r.id,
            dutyDate: r.duty_date,
            dutyShift: r.duty_type,
            dutyLocation: r.location,
            staffId: r.staff_id,
            staffName: r.staff_name,
            department: r.position,
            checkInTime: r.duty_time,
            status: r.status,
            isSubstitute: isSub,
            substituteFor: String(raw.substituteFor || ""),
            photoUrl,
            notes: r.note,
          };
        });
        const { data: sigRow } = await sb.from("duty_monthly_signatures").select("sig_json").eq("month_key", monthStr).maybeSingle();
        const uniqueStaff = new Set(mapped.map((m) => String(m.staffId || m.staffName || "").trim()).filter(Boolean));
        const substituteCount = mapped.filter((m) => m.isSubstitute).length;
        const normalCount = mapped.length - substituteCount;
        const totalPhotos = mapped.filter((m) => Boolean(m.photoUrl)).length;
        return respond({
          success: true,
          data: {
            month: monthStr,
            totalRecords: mapped.length,
            uniqueStaffCount: uniqueStaff.size,
            normalCount,
            substituteCount,
            totalPhotos,
            signatures: sigRow?.sig_json || {},
            records: mapped,
            items: mapped,
          },
        });
      }

      case "getMonthlySignature": {
        const mKey = String(params.month || params.monthKey || postBody.month || postBody.monthKey || "");
        const { data } = await sb.from("duty_monthly_signatures").select("signature_json").eq("month_key", mKey).maybeSingle();
        return respond({ success: true, data: data?.signature_json || null });
      }

      case "saveMonthlySignature": {
        const b = postBody || params || {};
        const mKey = String(b.month || b.monthKey || "");
        if (!mKey) throw new Error("ไม่ระบุเดือน");
        const { error } = await sb
          .from("duty_monthly_signatures")
          .upsert({ month_key: mKey, signature_json: b, updated_at: new Date().toISOString() });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getInitialData": {
        const navyTime = getBangkokNow();
        const [staff, { data: todayRows }, { data: recentRows }] = await Promise.all([
          getStaffAll(),
          sb.from("duty_logs").select("duty_type").eq("duty_date", navyTime.dateStr),
          sb.from("duty_logs").select("*").order("created_at", { ascending: false }).limit(20),
        ]);
        const counts: Record<string, number> = {};
        for (const r of todayRows || []) counts[r.duty_type] = (counts[r.duty_type] || 0) + 1;
        const dutyShifts = OFFICIAL_DUTY_SLOTS.map((slot) => ({
          ...slot,
          currentCount: counts[slot.name] || 0,
          isExpired: false,
          isPremature: false,
          isFull: (counts[slot.name] || 0) >= slot.maxStaff,
        }));
        return respond({
          success: true,
          data: {
            schoolName: "โรงเรียนสีตบุตรบำรุง",
            logoUrl: "https://i.postimg.cc/GhZgMM3p/tra-rr.png",
            todayDate: navyTime.dateStr,
            thaiTodayFormatted: navyTime.thaiFormatted,
            navyTime,
            departments: [
              "ผู้บริหาร",
              "ครูและบุคลากรทางการศึกษา",
              "ฝ่ายบริหารทั่วไป",
              "Oriental Culture Academy",
              "ชมรมนักร้องส่งเสริมศิลปิน",
              "ร้านอาหารโรงเรียน",
              "คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ",
            ],
            dutyShifts,
            staffCount: staff.length,
            shards: { activeShardId: "SUPABASE_CENTRAL", totalShards: 1, shards: [] },
            recentLogs: {
              items: (recentRows || []).map((r) => ({
                logId: r.id,
                dutyDate: r.duty_date,
                dutyShift: r.duty_type,
                dutyLocation: r.location,
                staffId: r.staff_id,
                staffName: r.staff_name,
                department: r.position,
                checkInTime: r.duty_time,
                status: r.status,
                notes: r.note,
              })),
              total: (recentRows || []).length,
              page: 1,
              totalPages: 1,
            },
          },
        });
      }

      case "getShardsStatus":
        return respond({ success: true, data: { activeShardId: "SUPABASE_CENTRAL", totalShards: 1, shards: [] } });

      case "clearCache":
      case "setupStaffTrigger":
      case "syncStaffDatabase":
      case "recycleOrNewShard":
      case "getQueueStatus":
      case "processBatchWorker":
      case "autoPurgeRetention3Months": {
        const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const { data: oldRows } = await sb.from("duty_logs").select("id").lt("duty_date", cutoff);
        if (oldRows && oldRows.length > 0) {
          await sb.from("duty_logs").delete().lt("duty_date", cutoff);
        }
        return respond({ success: true, purgedCount: (oldRows || []).length, cutoff, message: "ดำเนินการล้างข้อมูลเกิน 3 เดือนเรียบร้อยแล้ว" });
      }

      default:
        return json({ ok: false, error: `Unknown duty action: ${subAction}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});

function getNavyTimeSyncInfo() {
  return getBangkokNow();
}
