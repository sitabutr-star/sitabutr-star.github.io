import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
}

const ALL_APPS = [
  { id: "exam", title: "ระบบสอบ Online", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "schedule", title: "ระบบจัดตารางสอน", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "supervision", title: "ระบบนิเทศการสอน", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "curriculum", title: "ระบบหลักสูตร", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "documents", title: "ระบบเอกสารสำคัญ", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "admission", title: "ระบบลงทะเบียนนักเรียน", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "roster", title: "ใบรายชื่อนักเรียน", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "tasks", title: "ระบบมอบหมายงาน", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "election", title: "ระบบเลือกตั้งสภานักเรียน", category: "ฝ่ายบริการกิจการนักเรียน" },
  { id: "attendance", title: "ระบบเช็คชื่อนักเรียน", category: "ฝ่ายบริการกิจการนักเรียน" },
  { id: "hr", title: "ระบบข้อมูลบุคลากร", category: "ฝ่ายบริหารงานงบประมาณและบุคคล" },
  { id: "leave", title: "ระบบลางานออนไลน์", category: "ฝ่ายบริหารงานงบประมาณและบุคคล" },
  { id: "work-attendance", title: "ระบบเข้างาน", category: "ฝ่ายบริหารงานงบประมาณและบุคคล" },
  { id: "duty-log", title: "ระบบบันทึกเวรประจำวัน", category: "ฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร" },
  { id: "pr", title: "ระบบประชาสัมพันธ์ผู้ปกครอง", category: "ฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร" },
  { id: "id-card", title: "ระบบทำบัตรประจำตัว", category: "ฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร" },
  { id: "welfare-shop", title: "ระบบร้านค้าสวัสดิการ (POS)", category: "ร้านค้าสวัสดิการและอื่นๆ" },
  { id: "nurse", title: "ระบบห้องพยาบาล", category: "ร้านค้าสวัสดิการและอื่นๆ" },
  { id: "topup", title: "ระบบเติมเงินบัตรประจำตัว", category: "ร้านค้าสวัสดิการและอื่นๆ" },
  { id: "kindergarten", title: "บันทึกพัฒนาการนักเรียนปฐมวัย", category: "เตรียมอนุบาล/อนุบาล" },
];

const ALL_APP_IDS = ALL_APPS.map((a) => a.id);

const ALL_GROUPS = [
  "ผู้บริหาร",
  "ครูและบุคลากรทางการศึกษา",
  "ชมรมนักร้องส่งเสริมศิลปิน",
  "Oriental Culture Academy",
  "คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ",
  "ร้านอาหารโรงเรียน",
  "นักเรียน",
];

function getSupabase() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } },
  );
}

function getHmacSecret(): string {
  const envSecret = Deno.env.get("PORTAL_HMAC_SECRET");
  if (envSecret) return envSecret;
  const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "sitabutr-fallback";
  return `sitabutr-rbac-v1::${srk.slice(-24)}`;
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

async function createPortalToken(payload: Record<string, unknown>): Promise<string> {
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await signPayload(payloadB64);
  return `s1.${payloadB64}.${sig}`;
}

async function verifyPortalToken(token: string): Promise<Record<string, unknown> | null> {
  const raw = String(token || "").trim();
  if (!raw.startsWith("s1.")) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [, payloadB64, sig] = parts;
  const expected = await signPayload(payloadB64);
  if (sig !== expected) return null;
  try {
    const jsonStr = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !parsed.uid || (parsed.exp && Date.now() > Number(parsed.exp))) return null;
    return parsed;
  } catch {
    return null;
  }
}

function normalizeId(id: string): string {
  const s = String(id || "").trim();
  return /^\d+$/.test(s) && s.length < 5 ? s.padStart(5, "0") : s;
}

function isPasswordMatch(stored: unknown, entered: unknown): boolean {
  const sStored = String(stored ?? "").trim();
  const sEntered = String(entered ?? "").trim();
  if (!sStored || !sEntered) return false;
  if (sStored === sEntered) return true;
  const cS = sStored.replace(/[-\s]/g, "");
  const cE = sEntered.replace(/[-\s]/g, "");
  if (cS && cE && cS === cE) return true;
  if (cE.length === 10 && cE.startsWith("0") && cS === cE.slice(1)) return true;
  if (cS.length === 10 && cS.startsWith("0") && cE === cS.slice(1)) return true;
  return false;
}

async function computeAllowedApps(
  sb: ReturnType<typeof getSupabase>,
  uid: string,
  baseRoleGroup: string,
  isAdmin: boolean,
): Promise<{ roleGroup: string; allowedApps: string[] }> {
  if (isAdmin) return { roleGroup: "Admin", allowedApps: [...ALL_APP_IDS] };

  const { data: ov } = await sb
    .from("portal_user_role_overrides")
    .select("*")
    .eq("user_id", uid)
    .maybeSingle();

  const roleGroup = String(ov?.role_group || baseRoleGroup || "ครูและบุคลากรทางการศึกษา").trim();
  const { data: perms } = await sb
    .from("portal_menu_permissions")
    .select("app_id, allowed")
    .eq("role_group", roleGroup);

  const allowedSet = new Set<string>();
  for (const p of perms || []) {
    if (p.allowed) allowedSet.add(String(p.app_id));
  }
  const extra = Array.isArray(ov?.extra_apps) ? ov.extra_apps : [];
  const denied = Array.isArray(ov?.denied_apps) ? ov.denied_apps : [];
  for (const a of extra) allowedSet.add(String(a));
  for (const a of denied) allowedSet.delete(String(a));

  return { roleGroup, allowedApps: ALL_APP_IDS.filter((id) => allowedSet.has(id)) };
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
      case "getPublicMenuConfig": {
        const { data: perms } = await sb
          .from("portal_menu_permissions")
          .select("app_id, allowed")
          .eq("role_group", "นักเรียน");
        const allowedApps = (perms || []).filter((p) => p.allowed).map((p) => String(p.app_id));
        return respond({
          success: true,
          roleGroup: "นักเรียน",
          allowedApps: allowedApps.length ? allowedApps : ["exam", "election", "admission", "pr"],
          apps: ALL_APPS,
          groups: ALL_GROUPS,
        });
      }

      case "login": {
        const username = String(args[0] || "").trim();
        const password = String(args[1] || "").trim();
        if (!username || !password) {
          return respond({ success: false, message: "กรุณากรอกรหัสประจำตัวและเบอร์โทรศัพท์" });
        }

        // Brute-force check: >= 5 failed logins in last 2 minutes
        const twoMinAgo = new Date(Date.now() - 120000).toISOString();
        const { count: failCount } = await sb
          .from("activity_logs")
          .select("id", { count: "exact", head: true })
          .eq("module", "auth-portal")
          .eq("action", "LOGIN_FAIL")
          .eq("actor_id", username)
          .gte("created_at", twoMinAgo);
        if ((failCount || 0) >= 5) {
          return respond({
            success: false,
            message: "กรอกรหัสผ่านผิดเกิน 5 ครั้ง กรุณารอ 2 นาทีแล้วลองใหม่อีกครั้ง",
          });
        }

        // 1. Check Admins
        const { data: adm } = await sb
          .from("admins")
          .select("id, username, password_hash, display_name")
          .ilike("username", username)
          .maybeSingle();

        if (adm && String(adm.password_hash || "") === password) {
          const uid = String(adm.username);
          const name = String(adm.display_name || adm.username);
          const exp = Date.now() + 24 * 3600 * 1000;
          const token = await createPortalToken({ uid, name, roleGroup: "Admin", isAdmin: true, exp });
          const tokenHash = await sha256Hex(token);
          await sb.from("portal_sessions").upsert({
            token_hash: tokenHash,
            user_id: uid,
            display_name: name,
            role_group: "Admin",
            is_admin: true,
            allowed_apps: ALL_APP_IDS,
            expires_at: new Date(exp).toISOString(),
          });
          await sb.from("activity_logs").insert({
            module: "auth-portal",
            actor_role: "Admin",
            actor_id: uid,
            actor_name: name,
            action: "LOGIN_SUCCESS",
            detail: "เข้าสู่ระบบผู้ดูแลระบบ (SSO)",
          });
          return respond({
            success: true,
            token,
            user: { uid, name, roleGroup: "Admin", isAdmin: true, allowedApps: ALL_APP_IDS },
          });
        }

        // 2. Check Teachers / Staff (all 6 school personnel groups)
        const norm = normalizeId(username);
        const { data: tRows } = await sb
          .from("teachers")
          .select("teacher_id, prefix, first_name, last_name, phone, staff_type, position, national_id, email")
          .or(`teacher_id.eq.${username},teacher_id.eq.${norm},email.eq.${username},phone.eq.${username}`)
          .limit(5);

        const matched = (tRows || []).find(
          (t) => isPasswordMatch(t.phone, password) || (t.national_id && String(t.national_id).trim() === password),
        );

        if (!matched) {
          await sb.from("activity_logs").insert({
            module: "auth-portal",
            actor_role: "Unknown",
            actor_id: username,
            actor_name: "-",
            action: "LOGIN_FAIL",
            detail: "รหัสประจำตัวหรือเบอร์โทรศัพท์ไม่ถูกต้อง",
          });
          return respond({ success: false, message: "รหัสประจำตัวหรือเบอร์โทรศัพท์ไม่ถูกต้อง" });
        }

        const uid = String(matched.teacher_id);
        const name = `${matched.prefix || ""}${matched.first_name || ""} ${matched.last_name || ""}`.trim() || uid;
        const baseGroup = String(matched.staff_type || "ครูและบุคลากรทางการศึกษา").trim();
        const { roleGroup, allowedApps } = await computeAllowedApps(sb, uid, baseGroup, false);

        const exp = Date.now() + 24 * 3600 * 1000;
        const token = await createPortalToken({ uid, name, roleGroup, isAdmin: false, exp });
        const tokenHash = await sha256Hex(token);
        await sb.from("portal_sessions").upsert({
          token_hash: tokenHash,
          user_id: uid,
          display_name: name,
          role_group: roleGroup,
          is_admin: false,
          allowed_apps: allowedApps,
          expires_at: new Date(exp).toISOString(),
        });
        await sb.from("activity_logs").insert({
          module: "auth-portal",
          actor_role: roleGroup,
          actor_id: uid,
          actor_name: name,
          action: "LOGIN_SUCCESS",
          detail: `เข้าสู่ระบบ (${roleGroup})`,
        });

        return respond({
          success: true,
          token,
          user: { uid, name, roleGroup, position: matched.position || "", isAdmin: false, allowedApps },
        });
      }

      case "verifySession": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ valid: false });
        const tokenHash = await sha256Hex(token);
        const { data: sess } = await sb
          .from("portal_sessions")
          .select("*")
          .eq("token_hash", tokenHash)
          .is("revoked_at", null)
          .maybeSingle();
        if (!sess || new Date(sess.expires_at).getTime() < Date.now()) {
          return respond({ valid: false });
        }
        const { roleGroup, allowedApps } = await computeAllowedApps(
          sb,
          String(sess.user_id),
          String(sess.role_group),
          Boolean(sess.is_admin),
        );
        return respond({
          valid: true,
          user: {
            uid: sess.user_id,
            name: sess.display_name,
            roleGroup,
            isAdmin: Boolean(sess.is_admin),
            allowedApps,
          },
        });
      }

      case "logout": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        if (token) {
          const tokenHash = await sha256Hex(token);
          await sb
            .from("portal_sessions")
            .update({ revoked_at: new Date().toISOString() })
            .eq("token_hash", tokenHash);
        }
        return respond({ success: true });
      }

      case "adminGetMatrix": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed || !parsed.isAdmin) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const [{ data: perms }, { data: overrides }, { data: teachers }] = await Promise.all([
          sb.from("portal_menu_permissions").select("role_group, app_id, allowed"),
          sb.from("portal_user_role_overrides").select("user_id, role_group, extra_apps, denied_apps"),
          sb.from("teachers").select("teacher_id, prefix, first_name, last_name, staff_type, position").order("seq_no"),
        ]);
        const staffList = (teachers || []).map((t) => ({
          uid: String(t.teacher_id || ""),
          name: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
          roleGroup: String(t.staff_type || "ครูและบุคลากรทางการศึกษา"),
          position: String(t.position || ""),
        }));
        return respond({
          success: true,
          groups: ALL_GROUPS,
          apps: ALL_APPS,
          matrix: perms || [],
          overrides: overrides || [],
          staffList,
        });
      }

      case "adminSaveMatrix": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed || !parsed.isAdmin) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const updates = Array.isArray(args[1]) ? args[1] : [];
        const cleanRows = updates
          .filter((u) => ALL_GROUPS.includes(String(u.role_group)) && ALL_APP_IDS.includes(String(u.app_id)))
          .map((u) => ({
            role_group: String(u.role_group),
            app_id: String(u.app_id),
            allowed: Boolean(u.allowed),
            updated_at: new Date().toISOString(),
          }));
        if (cleanRows.length > 0) {
          const { error } = await sb
            .from("portal_menu_permissions")
            .upsert(cleanRows, { onConflict: "role_group,app_id" });
          if (error) throw error;
        }
        await sb.from("activity_logs").insert({
          module: "auth-portal",
          actor_role: "Admin",
          actor_id: String(parsed.uid),
          actor_name: String(parsed.name || parsed.uid),
          action: "ADMIN_SAVE_MATRIX",
          detail: `อัปเดตสิทธิ์เมนูจำนวน ${cleanRows.length} รายการ`,
        });
        return respond({ success: true, count: cleanRows.length });
      }

      case "adminSaveUserOverride": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed || !parsed.isAdmin) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const userId = String(args[1] || "").trim();
        const roleGroup = args[2] ? String(args[2]).trim() : null;
        const extraApps = Array.isArray(args[3]) ? args[3].map(String) : [];
        const deniedApps = Array.isArray(args[4]) ? args[4].map(String) : [];
        if (!userId) return respond({ success: false, message: "กรุณาระบุรหัสบุคลากร" });

        const { error } = await sb.from("portal_user_role_overrides").upsert({
          user_id: userId,
          role_group: roleGroup,
          extra_apps: extraApps,
          denied_apps: deniedApps,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        await sb.from("activity_logs").insert({
          module: "auth-portal",
          actor_role: "Admin",
          actor_id: String(parsed.uid),
          actor_name: String(parsed.name || parsed.uid),
          action: "ADMIN_USER_OVERRIDE",
          detail: `ปรับสิทธิ์เฉพาะบุคคล ${userId}`,
        });
        return respond({ success: true });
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
