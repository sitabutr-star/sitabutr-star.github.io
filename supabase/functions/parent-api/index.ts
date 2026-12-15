import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendDirectTestPush } from "../_shared/notify.ts";

const ALLOWED_ORIGINS = new Set([
  "https://sitabutr-star.github.io",
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:8080",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:8080",
]);

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://sitabutr-star.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
}

function getSupabase() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );
}

function getHmacSecret(): string {
  const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "sitabutr-parent-fallback";
  return `sitabutr-parent-v1::${srk.slice(-24)}`;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signPayload(payloadB64: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getHmacSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return toBase64Url(new Uint8Array(sig));
}

async function createParentToken(studentId: string, exp: number): Promise<string> {
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify({ sid: studentId, exp })));
  return `p1.${payloadB64}.${await signPayload(payloadB64)}`;
}

async function verifyParentToken(token: string): Promise<string | null> {
  const raw = String(token || "").trim();
  if (!raw.startsWith("p1.")) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  if (parts[2] !== (await signPayload(parts[1]))) return null;
  try {
    const obj = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1])));
    if (!obj || !obj.sid || (obj.exp && Date.now() > Number(obj.exp))) return null;
    return String(obj.sid);
  } catch {
    return null;
  }
}

function normalizeId(id: string): string {
  const s = String(id || "").trim();
  return /^\d+$/.test(s) && s.length < 5 ? s.padStart(5, "0") : s;
}

function cleanDigits(v: unknown): string {
  return String(v ?? "").replace(/[^0-9]/g, "");
}

function matchParentPassword(stu: Record<string, unknown>, entered: string): boolean {
  const p = String(entered || "").trim();
  if (!p) return false;
  const ex = (stu.extra_json || {}) as Record<string, unknown>;
  const dob = String(stu.birth_date || ex.birthDate || ex.dob || "").trim();
  const nid = String(stu.national_id || "").trim();
  const phone = String(stu.parent_phone || ex.parentPhone || "").trim();
  const sid = String(stu.student_id || "").trim();

  if (nid && nid === p) return true;
  if (phone && cleanDigits(phone) && cleanDigits(phone) === cleanDigits(p)) return true;
  if (dob) {
    if (dob === p || cleanDigits(dob) === cleanDigits(p)) return true;
  }
  // If student has no stored DOB/NID/phone, fallback to last 4+ matching student_id
  if (!dob && !nid && !phone && sid === p) return true;
  return false;
}

function formatStudent(stu: Record<string, unknown>) {
  const ex = (stu.extra_json || {}) as Record<string, unknown>;
  return {
    studentId: String(stu.student_id || ""),
    prefix: String(stu.prefix || ""),
    firstName: String(stu.first_name || ""),
    lastName: String(stu.last_name || ""),
    fullName: `${stu.prefix || ""}${stu.first_name || ""} ${stu.last_name || ""}`.trim(),
    room: String(stu.room || ""),
    seatNo: stu.seat_no ?? "",
    balance: Number(stu.balance || 0),
    cardNumber: String(stu.card_number || ""),
    photoUrl: String(ex.photoUrl || ""),
  };
}

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  const respond = (result: unknown, status = 200) =>
    new Response(JSON.stringify({ ok: true, result }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
    });

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ success: false, message: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const args = Array.isArray(body?.args) ? body.args : [];
    const sb = getSupabase();

    switch (action) {
      case "apiLogin": {
        const studentIdInput = String(args[0] || "").trim();
        const password = String(args[1] || "").trim();
        const deviceData = (args[3] || {}) as Record<string, unknown>;
        if (!studentIdInput || !password) {
          return respond({ success: false, message: "กรุณากรอกเลขประจำตัวนักเรียนและรหัสผ่าน" });
        }

        const twoMinAgo = new Date(Date.now() - 120000).toISOString();
        const { count: fails } = await sb
          .from("activity_logs")
          .select("id", { count: "exact", head: true })
          .eq("module", "parent-portal")
          .eq("action", "LOGIN_FAIL")
          .eq("actor_id", studentIdInput)
          .gte("created_at", twoMinAgo);
        if ((fails || 0) >= 5) {
          return respond({ success: false, message: "กรอกรหัสผิดเกิน 5 ครั้ง กรุณารอ 2 นาทีแล้วลองใหม่อีกครั้ง" });
        }

        const norm = normalizeId(studentIdInput);
        const { data: rows } = await sb
          .from("students")
          .select("*")
          .or(`student_id.eq.${studentIdInput},student_id.eq.${norm}`)
          .limit(1);
        const stu = rows?.[0];
        if (!stu || !matchParentPassword(stu, password)) {
          await sb.from("activity_logs").insert({
            module: "parent-portal",
            actor_role: "Parent",
            actor_id: studentIdInput,
            actor_name: "-",
            action: "LOGIN_FAIL",
            detail: "เข้าสู่ระบบผู้ปกครองไม่สำเร็จ",
          });
          return respond({ success: false, message: "เลขประจำตัวนักเรียนหรือรหัสผ่านไม่ถูกต้อง" });
        }

        const sid = String(stu.student_id);
        const exp = Date.now() + 7 * 24 * 3600 * 1000;
        const token = await createParentToken(sid, exp);
        const tokenHash = await sha256Hex(token);
        await sb.from("parent_sessions").upsert({
          token_hash: tokenHash,
          student_id: sid,
          device_id: String(deviceData.deviceId || ""),
          expires_at: new Date(exp).toISOString(),
        });

        if (deviceData.deviceId) {
          await sb.from("parent_active_devices").upsert(
            {
              student_id: sid,
              device_id: String(deviceData.deviceId),
              device_name: String(deviceData.deviceName || "Web Browser"),
              platform: String(deviceData.platform || "PWA"),
              last_active_at: new Date().toISOString(),
            },
            { onConflict: "student_id,device_id" },
          );
        }

        const student = formatStudent(stu);
        return respond({ success: true, token, student });
      }

      case "apiVerifySession": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const sid = await verifyParentToken(token);
        if (!sid) return respond({ valid: false });
        const tokenHash = await sha256Hex(token);
        const { data: sess } = await sb
          .from("parent_sessions")
          .select("student_id, expires_at, revoked_at")
          .eq("token_hash", tokenHash)
          .is("revoked_at", null)
          .maybeSingle();
        if (!sess || new Date(sess.expires_at).getTime() < Date.now()) return respond({ valid: false });
        const { data: stu } = await sb.from("students").select("*").eq("student_id", sid).maybeSingle();
        if (!stu) return respond({ valid: false });
        return respond({ valid: true, student: formatStudent(stu) });
      }

      case "apiLogout": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const endpoint = String(args[1] || "").trim();
        if (token) {
          const tokenHash = await sha256Hex(token);
          await sb.from("parent_sessions").update({ revoked_at: new Date().toISOString() }).eq("token_hash", tokenHash);
        }
        if (endpoint) {
          await sb
            .from("parent_push_subscriptions")
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq("endpoint", endpoint);
        }
        return respond({ success: true });
      }

      case "getVapidPublicKey": {
        return respond({ publicKey: Deno.env.get("VAPID_PUBLIC_KEY") || "" });
      }

      case "registerPushSubscription": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const sub = (args[1] || {}) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
        const deviceLabel = String(args[2] || "").slice(0, 120);
        const platform = String(args[3] || "PWA").slice(0, 40);
        const sid = await verifyParentToken(token);
        if (!sid) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const endpoint = String(sub.endpoint || "").trim();
        const p256dh = String(sub.keys?.p256dh || "").trim();
        const authKey = String(sub.keys?.auth || "").trim();
        if (!endpoint || !p256dh || !authKey) {
          return respond({ success: false, message: "ข้อมูล Push Subscription ไม่ครบถ้วน" }, 400);
        }
        const { error } = await sb.from("parent_push_subscriptions").upsert(
          {
            student_id: sid,
            endpoint,
            p256dh,
            auth: authKey,
            device_label: deviceLabel,
            platform,
            is_active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "endpoint" },
        );
        if (error) throw error;
        return respond({ success: true });
      }

      case "unregisterPushSubscription": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const endpoint = String(args[1] || "").trim();
        const sid = await verifyParentToken(token);
        if (!sid) return respond({ success: false }, 401);
        if (endpoint) {
          await sb
            .from("parent_push_subscriptions")
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq("endpoint", endpoint)
            .eq("student_id", sid);
        }
        return respond({ success: true });
      }

      case "getMyNotifications": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const limit = Math.min(Math.max(Number(args[1] || 30), 1), 50);
        const sid = await verifyParentToken(token);
        if (!sid) return respond({ success: false, notifications: [], unreadCount: 0 }, 401);
        const [{ data: rows, error }, { count }] = await Promise.all([
          sb
            .from("parent_notifications")
            .select("id, title, body, category, payload_json, is_read, created_at")
            .eq("student_id", sid)
            .order("created_at", { ascending: false })
            .limit(limit),
          sb
            .from("parent_notifications")
            .select("id", { count: "exact", head: true })
            .eq("student_id", sid)
            .eq("is_read", false),
        ]);
        if (error) throw error;
        return respond({ success: true, notifications: rows || [], unreadCount: count || 0 });
      }

      case "markNotificationsRead": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const sid = await verifyParentToken(token);
        if (!sid) return respond({ success: false }, 401);
        await sb
          .from("parent_notifications")
          .update({ is_read: true })
          .eq("student_id", sid)
          .eq("is_read", false);
        return respond({ success: true });
      }

      case "sendTestPush": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const endpoint = String(args[1] || "").trim();
        const sid = await verifyParentToken(token);
        if (!sid) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const res = await sendDirectTestPush(sb, {
          audience: "parent",
          recipientId: sid,
          endpoint: endpoint || undefined,
        });
        return respond(res);
      }

      case "apiGetWallet": {
        const sid = String(args[0] || "").trim();
        const [{ data: stu }, { data: txs }] = await Promise.all([
          sb.from("students").select("student_id, balance, card_number").eq("student_id", sid).maybeSingle(),
          sb.from("wallet_transactions").select("*").eq("account_id", sid).order("created_at", { ascending: false }).limit(30),
        ]);
        return respond({
          success: true,
          balance: Number(stu?.balance || 0),
          cardNumber: String(stu?.card_number || ""),
          transactions: txs || [],
        });
      }

      case "apiSubmitTopup": {
        const sid = String(args[0] || "").trim();
        const amount = Number(args[1] || 0);
        const slipNote = String(args[2] || "").trim();
        if (!sid || amount <= 0) return respond({ success: false, message: "จำนวนเงินไม่ถูกต้อง" });
        await sb.from("activity_logs").insert({
          module: "parent-portal",
          actor_role: "Parent",
          actor_id: sid,
          actor_name: sid,
          action: "TOPUP_REQUEST",
          detail: `แจ้งเติมเงิน ${amount} บาท (${slipNote || "-"})`,
        });
        return respond({ success: true, message: "ส่งคำขอแจ้งเติมเงินเรียบร้อยแล้ว รอเจ้าหน้าที่ตรวจสอบ" });
      }

      case "apiGetGrades":
      case "fetchPP6ReportData": {
        const sid = String(args[0] || "").trim();
        const [{ data: stu }, { data: grades }, { data: curRows }, { data: att }] = await Promise.all([
          sb.from("students").select("*").eq("student_id", sid).maybeSingle(),
          sb.from("student_grades").select("*").eq("student_id", sid),
          sb.from("curriculums").select("grade_level, details_json").eq("status", "Active"),
          sb.from("attendance_records").select("status, record_date, period").eq("student_id", sid).order("record_date", { ascending: false }).limit(60),
        ]);
        const subjList: Array<{ subject_code: string; subject_name: string; credits: number }> = [];
        const seenS = new Set<string>();
        for (const cur of curRows || []) {
          const details = Array.isArray(cur.details_json) ? cur.details_json : [];
          for (const d of details as Array<Record<string, unknown>>) {
            const c1 = String(d.subject_code_s1 || "").trim();
            if (c1 && !seenS.has(c1)) { seenS.add(c1); subjList.push({ subject_code: c1, subject_name: String(d.subject_name_s1 || c1), credits: Number(d.credits_s1) || 0 }); }
            const c2 = String(d.subject_code_s2 || "").trim();
            if (c2 && !seenS.has(c2)) { seenS.add(c2); subjList.push({ subject_code: c2, subject_name: String(d.subject_name_s2 || c2), credits: Number(d.credits_s2) || 0 }); }
          }
        }
        return respond({
          success: true,
          student: stu ? formatStudent(stu) : null,
          grades: grades || [],
          subjects: subjList,
          attendance: att || [],
        });
      }

      case "apiGetTimetable": {
        const sid = String(args[0] || "").trim();
        let room = String(args[1] || "").trim();
        if (!room && sid) {
          const { data: stu } = await sb.from("students").select("room").eq("student_id", sid).maybeSingle();
          room = String(stu?.room || "");
        }
        const { data: latest } = await sb.from("schedule_results").select("result_json").eq("id", "LATEST").maybeSingle();
        const allSlots = Array.isArray(latest?.result_json) ? (latest.result_json as Array<Record<string, unknown>>) : [];
        const roomSlots = room ? allSlots.filter((s) => String(s.room || "").trim() === room) : allSlots;
        return respond({ success: true, room, schedules: roomSlots });
      }

      case "apiGetAnnouncements": {
        const sid = String(args[0] || "").trim();
        let room = String(args[1] || "").trim();
        if (!room && sid) {
          const { data: stu } = await sb.from("students").select("room").eq("student_id", sid).maybeSingle();
          room = String(stu?.room || "");
        }
        const grade = room ? room.split("/")[0].trim() : "";
        const todayIso = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
        const { data: prs } = await sb
          .from("pr_announcements")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50);
        const visible = (prs || []).filter((pr) => {
          const st = String(pr.status || "").trim();
          if (st === "หมดเวลา" || st === "รอเผยแพร่") return false;
          if (pr.end_date && String(pr.end_date).slice(0, 10) < todayIso) return false;
          if (pr.start_date && String(pr.start_date).slice(0, 10) > todayIso) return false;
          const tt = String(pr.target_type || "ALL").toUpperCase();
          const tv = String(pr.target_value || "").trim();
          if (tt === "ALL" || !tv) return true;
          if (tt === "ROOM") return Boolean(room && tv.includes(room));
          if (tt === "GRADE") return Boolean(grade && tv.includes(grade));
          if (tt === "STUDENT") return Boolean(sid && tv.includes(sid));
          return true;
        });
        return respond({ success: true, announcements: visible });
      }

      case "apiGetInvoices": {
        const sid = String(args[0] || "").trim();
        const { data: invs } = await sb
          .from("parent_invoices")
          .select("*")
          .eq("student_id", sid)
          .order("created_at", { ascending: false });
        return respond({ success: true, invoices: invs || [] });
      }

      case "apiSubmitInvoicePayment": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const invNo = String(p.invoiceNo || "").trim();
        if (!invNo) return respond({ success: false, message: "ไม่พบเลขที่ใบแจ้งหนี้" });
        const { error } = await sb
          .from("parent_invoices")
          .update({ status: "reviewing", slip_note: String(p.slipNote || ""), paid_at: new Date().toISOString() })
          .eq("invoice_no", invNo);
        if (error) throw error;
        return respond({ success: true, message: "แจ้งชำระเงินเรียบร้อยแล้ว" });
      }

      case "apiSubmitDocRequest": {
        const r = (args[0] || {}) as Record<string, unknown>;
        const reqNo = `DOC-${Date.now()}`;
        const { error } = await sb.from("parent_doc_requests").insert({
          request_no: reqNo,
          student_id: String(r.studentId || ""),
          doc_type: String(r.docType || "ปพ.7"),
          purpose: String(r.purpose || ""),
          copies: Number(r.copies || 1),
          payload: r,
        });
        if (error) throw error;
        return respond({ success: true, requestNo: reqNo, message: "ส่งคำร้องขอเอกสารเรียบร้อยแล้ว" });
      }

      case "apiGetDocRequests": {
        const sid = String(args[0] || "").trim();
        const { data } = await sb
          .from("parent_doc_requests")
          .select("*")
          .eq("student_id", sid)
          .order("created_at", { ascending: false });
        return respond({ success: true, requests: data || [] });
      }

      case "apiSubmitUnifiedResignation":
      case "apiSubmitTransferRequest": {
        const f = (args[0] || {}) as Record<string, unknown>;
        const reqNo = `TRN-${Date.now()}`;
        const { error } = await sb.from("parent_resignations").insert({
          request_no: reqNo,
          student_id: String(f.studentId || ""),
          request_type: action === "apiSubmitTransferRequest" ? "transfer" : "resign",
          reason: String(f.reason || ""),
          target_school: String(f.targetSchool || ""),
          parent_name: String(f.parentName || ""),
          parent_phone: String(f.parentPhone || ""),
          payload: f,
        });
        if (error) throw error;
        return respond({ success: true, requestNo: reqNo, message: "บันทึกคำร้องเรียบร้อยแล้ว" });
      }

      case "apiSubmitSDQ": {
        const s = (args[0] || {}) as Record<string, unknown>;
        const { error } = await sb.from("parent_sdq_records").insert({
          student_id: String(s.studentId || ""),
          term_year: String(s.termYear || "2569"),
          evaluator_type: String(s.evaluatorType || "parent"),
          scores: s.scores || {},
          total_score: Number(s.totalScore || 0),
          summary: String(s.summary || ""),
        });
        if (error) throw error;
        return respond({ success: true, message: "บันทึกแบบประเมิน SDQ เรียบร้อยแล้ว" });
      }

      default:
        return respond({ success: false, message: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" } },
    );
  }
});
