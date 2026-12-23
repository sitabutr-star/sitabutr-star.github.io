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
    "Vary": "Origin",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
}

const ALL_APPS = [
  { id: "exam", title: "ระบบสอบ Online", category: "ฝ่ายบริหารงานวิชาการ" },
  { id: "exam:admin", title: "ควบคุมระบบสอบ (Admin)", category: "ฝ่ายบริหารงานวิชาการ", parentId: "exam" },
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
  { id: "hr:apply", title: "สมัครงานบุคลากร (บุคคลทั่วไป)", category: "ฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร" },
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
  "มูลนิธิไทย-จีน เพื่อการศึกษาและวัฒนธรรม",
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

async function getMenuRegistry(sb: ReturnType<typeof getSupabase>) {
  const { data } = await sb
    .from("portal_menu_registry")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  if (data && data.length > 0) {
    return data.map((m) => ({
      id: String(m.menu_key),
      menu_key: String(m.menu_key),
      parent_app_id: m.parent_app_id ? String(m.parent_app_id) : null,
      title: String(m.title),
      category: String(m.category || "general"),
      icon: String(m.icon || "fa-cube"),
      color_class: String(m.color_class || "ic-blue"),
      route_url: String(m.route_url || ""),
      sort_order: Number(m.sort_order || 100),
    }));
  }
  return ALL_APPS.map((a, idx) => ({
    id: a.id,
    menu_key: a.id,
    parent_app_id: null,
    title: a.title,
    category: a.category,
    icon: "fa-cube",
    color_class: "ic-blue",
    route_url: `./apps/${a.id}/index.html`,
    sort_order: (idx + 1) * 10,
  }));
}

async function computeAllowedApps(
  sb: ReturnType<typeof getSupabase>,
  uid: string,
  baseRoleGroup: string,
  isBuiltInAdmin: boolean,
): Promise<{ roleGroup: string; isSystemAdmin: boolean; allowedApps: string[]; menuRegistry: Array<Record<string, unknown>> }> {
  const menuRegistry = await getMenuRegistry(sb);
  const allKeys = menuRegistry.map((m) => m.menu_key);

  if (isBuiltInAdmin) {
    return { roleGroup: "Admin", isSystemAdmin: true, allowedApps: allKeys, menuRegistry };
  }

  const { data: ov } = await sb
    .from("portal_user_role_overrides")
    .select("*")
    .ilike("user_id", uid)
    .maybeSingle();

  const isSystemAdmin = Boolean(ov?.is_system_admin);
  if (isSystemAdmin) {
    return {
      roleGroup: String(ov?.role_group || baseRoleGroup || "Admin").trim(),
      isSystemAdmin: true,
      allowedApps: allKeys,
      menuRegistry,
    };
  }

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

  // Enforce Parent <-> Child RBAC linkage:
  // If any child menu is allowed, its parent menu must also be visible; if parent is explicitly denied, deny children.
  for (const m of menuRegistry) {
    const mk = String(m.menu_key || "");
    const pk = m.parent_app_id ? String(m.parent_app_id) : (mk.includes(":") ? mk.split(":")[0] : "");
    if (pk && denied.includes(pk)) {
      allowedSet.delete(mk);
    } else if (pk && allowedSet.has(mk)) {
      allowedSet.add(pk);
    }
  }

  return {
    roleGroup,
    isSystemAdmin: false,
    allowedApps: allKeys.filter((id) => allowedSet.has(id)),
    menuRegistry,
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
      case "getPublicMenuConfig": {
        const menuRegistry = await getMenuRegistry(sb);
        return respond({
          success: true,
          roleGroup: "นักเรียน",
          allowedApps: ["exam", "election"],
          apps: ALL_APPS,
          groups: ALL_GROUPS,
          menuRegistry,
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
          const rawName = String(adm.display_name || "").replace(/\s*\(Admin\)\s*/gi, "").trim();
          const name = (rawName && rawName.toLowerCase() !== "admin") ? rawName : "ผู้ดูแลระบบสารสนเทศ";
          const exp = Date.now() + 365 * 24 * 3600 * 1000;
          const token = await createPortalToken({ uid, name, roleGroup: "ฝ่ายบริหารระบบสารสนเทศ", isAdmin: true, exp });
          const tokenHash = await sha256Hex(token);
          await sb.from("portal_sessions").upsert({
            token_hash: tokenHash,
            user_id: uid,
            display_name: name,
            role_group: "ฝ่ายบริหารระบบสารสนเทศ",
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
            user: { uid, name, roleGroup: "ฝ่ายบริหารระบบสารสนเทศ", isAdmin: true, isSystemAdmin: true, allowedApps: (await getMenuRegistry(sb)).map((m) => m.menu_key) },
            menuRegistry: await getMenuRegistry(sb),
          });
        }

        // 2. Check Teachers / Staff (all 6 school personnel groups, case-insensitive)
        const norm = normalizeId(username);
        const { data: tRows } = await sb
          .from("teachers")
          .select("teacher_id, prefix, first_name, last_name, phone, staff_type, position, national_id, email")
          .or(`teacher_id.ilike.${username},teacher_id.ilike.${norm},email.ilike.${username},phone.eq.${username}`)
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
        const { roleGroup, isSystemAdmin, allowedApps, menuRegistry } = await computeAllowedApps(sb, uid, baseGroup, false);
        const displayGroup = roleGroup === "Admin" ? baseGroup : roleGroup;

        const exp = Date.now() + 365 * 24 * 3600 * 1000;
        const token = await createPortalToken({ uid, name, roleGroup: displayGroup, isAdmin: isSystemAdmin, isSystemAdmin, exp });
        const tokenHash = await sha256Hex(token);
        await sb.from("portal_sessions").upsert({
          token_hash: tokenHash,
          user_id: uid,
          display_name: name,
          role_group: displayGroup,
          is_admin: isSystemAdmin,
          allowed_apps: allowedApps,
          expires_at: new Date(exp).toISOString(),
        });
        await sb.from("activity_logs").insert({
          module: "auth-portal",
          actor_role: displayGroup,
          actor_id: uid,
          actor_name: name,
          action: "LOGIN_SUCCESS",
          detail: `เข้าสู่ระบบ (${displayGroup})`,
        });

        return respond({
          success: true,
          token,
          user: { uid, name, roleGroup: displayGroup, position: matched.position || "", isAdmin: isSystemAdmin, isSystemAdmin, allowedApps },
          menuRegistry,
        });
      }

      case "getMyPermissions":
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
        // Sliding auto-extend: keep session valid for 365 days until explicit logout
        const remainingMs = new Date(sess.expires_at).getTime() - Date.now();
        if (remainingMs < 330 * 24 * 3600 * 1000) {
          await sb
            .from("portal_sessions")
            .update({ expires_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString() })
            .eq("token_hash", tokenHash);
        }
        const isBuiltInAdmin = String(sess.user_id).toLowerCase() === "admin";
        let baseGroup = String(sess.role_group || "ครูและบุคลากรทางการศึกษา");
        let liveName = String(sess.display_name || sess.user_id).replace(/\s*\(Admin\)\s*/gi, "").trim();
        if (isBuiltInAdmin && (!liveName || liveName.toLowerCase() === "admin")) {
          liveName = "ผู้ดูแลระบบสารสนเทศ";
        }
        if (!isBuiltInAdmin) {
          const uidUpper = String(sess.user_id).trim().toUpperCase();
          let { data: trow } = await sb
            .from("teachers")
            .select("prefix, first_name, last_name, staff_type")
            .eq("teacher_id", uidUpper)
            .maybeSingle();
          if (!trow) {
            const fb = await sb
              .from("teachers")
              .select("prefix, first_name, last_name, staff_type")
              .ilike("teacher_id", String(sess.user_id).trim())
              .maybeSingle();
            trow = fb.data;
          }
          if (trow) {
            if (trow.staff_type) baseGroup = String(trow.staff_type);
            const full = `${trow.prefix || ""}${trow.first_name || ""} ${trow.last_name || ""}`.trim();
            if (full) liveName = full;
          }
        }
        const { roleGroup, isSystemAdmin, allowedApps, menuRegistry } = await computeAllowedApps(
          sb,
          String(sess.user_id),
          baseGroup,
          isBuiltInAdmin,
        );
        const displayGroup = isBuiltInAdmin ? "ฝ่ายบริหารระบบสารสนเทศ" : (roleGroup === "Admin" ? baseGroup : roleGroup);
        return respond({
          valid: true,
          user: {
            uid: sess.user_id,
            name: liveName,
            roleGroup: displayGroup,
            isAdmin: isSystemAdmin,
            isSystemAdmin,
            allowedApps,
          },
          menuRegistry,
        });
      }

      case "getPortalDashboardSummary": {
        const inactive = new Set(["ลาออก", "พ้นสภาพ", "จบการศึกษา"]);
        const [
          stuRes, tchRes, exRes, subRes, repRes,
          nurseRes, dutyRes, voteRes, taskRes,
          schedRes, leaveRes, supRes, currRes,
          nurseRowsRes, dutyRowsRes,
        ] = await Promise.all([
          sb.from("students").select("room, status"),
          sb.from("teachers").select("staff_type"),
          sb.from("exams").select("exam_id", { count: "exact", head: true }),
          sb.from("subjects").select("subject_id", { count: "exact", head: true }),
          sb.from("exam_reports").select("id", { count: "exact", head: true }),
          sb.from("nurse_infirmary_visits").select("id", { count: "exact", head: true }),
          sb.from("duty_logs").select("id", { count: "exact", head: true }),
          sb.from("election_votes").select("id", { count: "exact", head: true }),
          sb.from("task_submissions").select("id", { count: "exact", head: true }),
          sb.from("schedule_workloads").select("id", { count: "exact", head: true }),
          sb.from("leave_requests").select("id", { count: "exact", head: true }),
          sb.from("supervision_plans").select("id", { count: "exact", head: true }),
          sb.from("curriculums").select("id", { count: "exact", head: true }),
          sb.from("nurse_infirmary_visits").select("visit_date, room").limit(3000),
          sb.from("duty_logs").select("duty_date").limit(3000),
        ]);
        const stuRows = (stuRes.data || []).filter((s) => {
          const rm = String(s.room || "").trim();
          const st = String(s.status || "").trim() || "กำลังศึกษา";
          return rm && !inactive.has(st);
        });
        const roomMap: Record<string, number> = {};
        const levelMap: Record<string, number> = {
          "เตรียมอนุบาล": 0,
          "อนุบาล": 0,
          "ประถมศึกษา": 0,
          "มัธยมศึกษา": 0,
        };
        for (const s of stuRows) {
          const rm = String(s.room || "").trim();
          roomMap[rm] = (roomMap[rm] || 0) + 1;
          if (rm.startsWith("เตรียมอนุบาล")) levelMap["เตรียมอนุบาล"]++;
          else if (rm.startsWith("อ.")) levelMap["อนุบาล"]++;
          else if (rm.startsWith("ป.")) levelMap["ประถมศึกษา"]++;
          else if (rm.startsWith("ม.")) levelMap["มัธยมศึกษา"]++;
        }
        const roomOrder = ["เตรียมอนุบาล", "อ.", "ป.", "ม."];
        const byRoom = Object.keys(roomMap).sort((a, b) => {
          const ai = roomOrder.findIndex((p) => a.startsWith(p));
          const bi = roomOrder.findIndex((p) => b.startsWith(p));
          if (ai !== bi) return ai - bi;
          return a.localeCompare(b, "th");
        }).map((room) => ({ room, count: roomMap[room] }));
        const byLevel = Object.entries(levelMap)
          .filter(([, count]) => count > 0)
          .map(([level, count]) => ({ level, count }));

        const isExternalOrg = (g: string) => {
          const low = g.toLowerCase();
          return low.includes("oriental culture") ||
            low.includes("oca") ||
            low.includes("ชมรมนักร้อง") ||
            low.includes("มูลนิธิไทย-จีน") ||
            low.includes("มูลนิธิจี๋ซิน");
        };
        const schoolGroupCounts: Record<string, number> = {};
        let schoolTotal = 0;
        for (const t of tchRes.data || []) {
          const g = String(t.staff_type || "").trim() || "บุคลากรทางการศึกษา";
          if (isExternalOrg(g)) continue;
          schoolGroupCounts[g] = (schoolGroupCounts[g] || 0) + 1;
          schoolTotal++;
        }

        const nurseRoomMap: Record<string, number> = {};
        const trendMap: Record<string, { duty: number; nurse: number }> = {};
        for (const nr of nurseRowsRes.data || []) {
          const rm = String(nr.room || "").trim();
          if (rm && rm !== "-" && !rm.includes("บุคลากร")) {
            nurseRoomMap[rm] = (nurseRoomMap[rm] || 0) + 1;
          }
          const ym = String(nr.visit_date || "").slice(0, 7);
          if (/^\d{4}-\d{2}$/.test(ym)) {
            if (!trendMap[ym]) trendMap[ym] = { duty: 0, nurse: 0 };
            trendMap[ym].nurse++;
          }
        }
        for (const dr of dutyRowsRes.data || []) {
          const ym = String(dr.duty_date || "").slice(0, 7);
          if (/^\d{4}-\d{2}$/.test(ym)) {
            if (!trendMap[ym]) trendMap[ym] = { duty: 0, nurse: 0 };
            trendMap[ym].duty++;
          }
        }
        const monthlyTrend = Object.keys(trendMap)
          .sort()
          .slice(-6)
          .map((month) => ({ month, duty: trendMap[month].duty, nurse: trendMap[month].nurse }));
        const nurseTopRooms = Object.entries(nurseRoomMap)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([room, count]) => ({ room, count }));

        return respond({
          success: true,
          students: { active: stuRows.length, rooms: byRoom.length, byRoom, byLevel },
          staff: { total: schoolTotal, schoolTotal, totalAll: (tchRes.data || []).length, groupCounts: schoolGroupCounts },
          exams: { totalExams: exRes.count || 0, totalSubjects: subRes.count || 0, totalReports: repRes.count || 0 },
          operations: {
            nurseVisits: nurseRes.count || 0,
            examReports: repRes.count || 0,
            dutyLogs: dutyRes.count || 0,
            electionVotes: voteRes.count || 0,
            scheduleWorkloads: schedRes.count || 0,
            taskSubmissions: taskRes.count || 0,
            leaveRequests: leaveRes.count || 0,
            supervisionPlans: supRes.count || 0,
            curriculums: currRes.count || 0,
          },
          monthlyTrend,
          nurseTopRooms,
        });
      }

      case "logout": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const endpoint = String(args[1] || "").trim();
        if (token) {
          const tokenHash = await sha256Hex(token);
          await sb
            .from("portal_sessions")
            .update({ revoked_at: new Date().toISOString() })
            .eq("token_hash", tokenHash);
        }
        if (endpoint) {
          await sb
            .from("staff_push_subscriptions")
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
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const endpoint = String(sub.endpoint || "").trim();
        const p256dh = String(sub.keys?.p256dh || "").trim();
        const authKey = String(sub.keys?.auth || "").trim();
        if (!endpoint || !p256dh || !authKey) {
          return respond({ success: false, message: "ข้อมูล Push Subscription ไม่ครบถ้วน" }, 400);
        }
        const { error } = await sb.from("staff_push_subscriptions").upsert(
          {
            user_id: String(parsed.uid),
            endpoint,
            p256dh,
            auth: authKey,
            device_label: deviceLabel,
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
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false }, 401);
        if (endpoint) {
          await sb
            .from("staff_push_subscriptions")
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq("endpoint", endpoint)
            .eq("user_id", String(parsed.uid));
        }
        return respond({ success: true });
      }

      case "getMyNotifications": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const limit = Math.min(Math.max(Number(args[1] || 30), 1), 50);
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false, notifications: [], unreadCount: 0 }, 401);
        const uid = String(parsed.uid).trim().toUpperCase();
        const [{ data: rows, error }, { count }] = await Promise.all([
          sb
            .from("staff_notifications")
            .select("id, title, body, category, payload_json, is_read, created_at")
            .eq("user_id", uid)
            .order("created_at", { ascending: false })
            .limit(limit),
          sb
            .from("staff_notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", uid)
            .eq("is_read", false),
        ]);
        if (error) throw error;
        return respond({ success: true, notifications: rows || [], unreadCount: count || 0 });
      }

      case "markNotificationsRead": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false }, 401);
        const uid = String(parsed.uid).trim().toUpperCase();
        await sb
          .from("staff_notifications")
          .update({ is_read: true })
          .eq("user_id", uid)
          .eq("is_read", false);
        return respond({ success: true });
      }

      case "sendTestPush": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const endpoint = String(args[1] || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const res = await sendDirectTestPush(sb, {
          audience: "staff",
          recipientId: String(parsed.uid),
          endpoint: endpoint || undefined,
        });
        return respond(res);
      }

      case "adminGetMatrix": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const [{ data: perms }, { data: overrides }, { data: teachers }, menuRegistry] = await Promise.all([
          sb.from("portal_menu_permissions").select("role_group, app_id, allowed"),
          sb.from("portal_user_role_overrides").select("user_id, role_group, extra_apps, denied_apps, is_system_admin"),
          sb.from("teachers").select("teacher_id, prefix, first_name, last_name, staff_type, position").order("seq_no"),
          getMenuRegistry(sb),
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
          apps: menuRegistry,
          matrix: perms || [],
          overrides: overrides || [],
          staffList,
        });
      }

      case "syncMenuRegistry": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const items = Array.isArray(args[1]) ? args[1] : [];
        const rows = items
          .filter((m) => m && m.menu_key && m.title)
          .map((m, idx) => ({
            menu_key: String(m.menu_key).trim(),
            parent_app_id: m.parent_app_id ? String(m.parent_app_id).trim() : null,
            title: String(m.title).trim(),
            category: String(m.category || "general").trim(),
            icon: String(m.icon || "fa-cube").trim(),
            color_class: String(m.color_class || "ic-blue").trim(),
            route_url: String(m.route_url || `./apps/${m.menu_key}/index.html`).trim(),
            sort_order: Number(m.sort_order || (idx + 1) * 10),
            is_active: m.is_active !== false,
            updated_at: new Date().toISOString(),
          }));
        if (rows.length > 0) {
          const { error } = await sb.from("portal_menu_registry").upsert(rows, { onConflict: "menu_key" });
          if (error) throw error;
        }
        return respond({ success: true, synced: rows.length, menuRegistry: await getMenuRegistry(sb) });
      }

      case "adminSaveMatrix": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const menuReg = await getMenuRegistry(sb);
        const validKeys = new Set(menuReg.map((m) => m.menu_key));
        const updates = Array.isArray(args[1]) ? args[1] : [];
        const cleanRows = updates
          .filter((u) => ALL_GROUPS.includes(String(u.role_group)) && validKeys.has(String(u.app_id)))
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
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const userId = String(args[1] || "").trim();
        const roleGroup = args[2] ? String(args[2]).trim() : null;
        const extraApps = Array.isArray(args[3]) ? args[3].map(String) : [];
        const deniedApps = Array.isArray(args[4]) ? args[4].map(String) : [];
        const isSysAdminFlag = Boolean(args[5]);
        if (!userId) return respond({ success: false, message: "กรุณาระบุรหัสบุคลากร" });

        const { error } = await sb.from("portal_user_role_overrides").upsert({
          user_id: userId,
          role_group: roleGroup,
          extra_apps: extraApps,
          denied_apps: deniedApps,
          is_system_admin: isSysAdminFlag,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        await sb.from("activity_logs").insert({
          module: "auth-portal",
          actor_role: "Admin",
          actor_id: String(parsed.uid),
          actor_name: String(parsed.name || parsed.uid),
          action: "ADMIN_USER_OVERRIDE",
          detail: `ปรับสิทธิ์เฉพาะบุคคล ${userId}${isSysAdminFlag ? " (System Admin)" : ""}`,
        });
        return respond({ success: true });
      }

      case "getFormGateStatus": {
        const formKey = String(args[0] || "admission").trim();
        const defaultMsg = formKey === "hr_apply"
          ? "ขณะนี้ปิดรับสมัครงานบุคลากร กรุณาติดต่อฝ่ายบุคคลโรงเรียนสีตบุตรบำรุง"
          : "ขณะนี้ปิดรับสมัครนักเรียนใหม่ กรุณาติดต่อห้องธุรการโรงเรียนสีตบุตรบำรุง";
        const { data } = await sb
          .from("duty_settings")
          .select("value")
          .eq("key", `PORTAL_FORM_GATE_${formKey}`)
          .maybeSingle();
        let gate = { isOpen: true, accessCode: "", closedMessage: defaultMsg };
        if (data?.value) {
          try {
            const parsedGate = JSON.parse(String(data.value));
            gate = {
              isOpen: parsedGate.isOpen !== false,
              accessCode: String(parsedGate.accessCode || ""),
              closedMessage: String(parsedGate.closedMessage || defaultMsg),
            };
          } catch (_e) {}
        }
        return respond({
          success: true,
          formKey,
          isOpen: gate.isOpen,
          requiresCode: Boolean(gate.accessCode.trim()),
          closedMessage: gate.closedMessage,
        });
      }

      case "verifyFormAccessCode": {
        const formKey = String(args[0] || "admission").trim();
        const entered = String(args[1] || "").trim().toLowerCase();
        const { data } = await sb
          .from("duty_settings")
          .select("value")
          .eq("key", `PORTAL_FORM_GATE_${formKey}`)
          .maybeSingle();
        let expected = "";
        if (data?.value) {
          try {
            expected = String(JSON.parse(String(data.value)).accessCode || "").trim().toLowerCase();
          } catch (_e) {}
        }
        if (!expected) return respond({ success: true, valid: true });
        return respond({ success: true, valid: entered === expected });
      }

      case "adminGetFormGates": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const { data: rows } = await sb
          .from("duty_settings")
          .select("key, value, updated_at")
          .in("key", ["PORTAL_FORM_GATE_admission", "PORTAL_FORM_GATE_hr_apply"]);
        const byKey: Record<string, { isOpen: boolean; accessCode: string; closedMessage: string }> = {
          admission: { isOpen: true, accessCode: "", closedMessage: "ขณะนี้ปิดรับสมัครนักเรียนใหม่ กรุณาติดต่อห้องธุรการโรงเรียนสีตบุตรบำรุง" },
          hr_apply: { isOpen: true, accessCode: "", closedMessage: "ขณะนี้ปิดรับสมัครงานบุคลากร กรุณาติดต่อฝ่ายบุคคลโรงเรียนสีตบุตรบำรุง" },
        };
        for (const r of rows || []) {
          const fk = String(r.key).replace("PORTAL_FORM_GATE_", "");
          try {
            const p = JSON.parse(String(r.value || "{}"));
            byKey[fk] = {
              isOpen: p.isOpen !== false,
              accessCode: String(p.accessCode || ""),
              closedMessage: String(p.closedMessage || byKey[fk]?.closedMessage || ""),
            };
          } catch (_e) {}
        }
        return respond({ success: true, gates: byKey });
      }

      case "adminSaveFormGate": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น" }, 403);
        }
        const formKey = String(args[1] || "").trim();
        if (formKey !== "admission" && formKey !== "hr_apply") {
          return respond({ success: false, message: "Invalid formKey" }, 400);
        }
        const payload = {
          isOpen: Boolean(args[2]),
          accessCode: String(args[3] || "").trim(),
          closedMessage: String(args[4] || "").trim(),
        };
        const { error } = await sb.from("duty_settings").upsert({
          key: `PORTAL_FORM_GATE_${formKey}`,
          value: JSON.stringify(payload),
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true });
      }

      case "getPublicSchoolSettings": {
        const { data } = await sb
          .from("school_settings")
          .select("key, academic_year, current_term, term1_start, term1_end, term2_start, term2_end, school_name, director_name, director_title, deputy_academic_name, head_academic_name, signatories_json")
          .eq("key", "MAIN")
          .maybeSingle();
        return respond({
          success: true,
          settings: data || {
            key: "MAIN",
            academic_year: "2569",
            current_term: "1",
            school_name: "โรงเรียนสีตบุตรบำรุง",
            director_name: "",
            director_title: "ผู้อำนวยการโรงเรียนสีตบุตรบำรุง",
            deputy_academic_name: "",
            head_academic_name: "",
            signatories_json: {},
          },
        });
      }

      case "getCentralMasterData": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const [setRes, clsRes, teaRes, curRes] = await Promise.all([
          sb.from("school_settings").select("*").eq("key", "MAIN").maybeSingle(),
          sb.from("classrooms").select("*").order("room"),
          sb.from("teachers").select("teacher_id, prefix, first_name, last_name, staff_type, position").order("seq_no"),
          sb.from("curriculums").select("id, grade_level, program_name, academic_year").order("created_at", { ascending: false }),
        ]);
        const teachers = (teaRes.data || [])
          .filter((t) => {
            const tid = String(t.teacher_id || "").trim().toUpperCase();
            const dept = String(t.staff_type || "").trim();
            return !/^(OCA|FD|K\d)/i.test(tid) && !/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept);
          })
          .map((t) => ({
            uid: String(t.teacher_id || ""),
            name: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim(),
            position: String(t.position || t.staff_type || ""),
          }));
        return respond({
          success: true,
          settings: setRes.data || { key: "MAIN", academic_year: "2569", current_term: "1" },
          classrooms: clsRes.data || [],
          teachers,
          curriculums: curRes.data || [],
        });
      }

      case "saveCentralSchoolSettings": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const p = (args[1] || {}) as Record<string, unknown>;
        const academicYear = String(p.academic_year || "2569").trim();
        const currentTerm = String(p.current_term || "1").trim();
        const term1Start = String(p.term1_start || "2026-05-16").trim();
        const term1End = String(p.term1_end || "2026-10-10").trim();
        const term2Start = String(p.term2_start || "2026-11-01").trim();
        const term2End = String(p.term2_end || "2027-03-31").trim();
        const holidays = Array.isArray(p.holidays_json) ? p.holidays_json : [];
        const rawSig = (p.signatories_json && typeof p.signatories_json === "object" && !Array.isArray(p.signatories_json))
          ? (p.signatories_json as Record<string, Record<string, unknown>>)
          : {};
        const cleanSig: Record<string, { name: string; title: string; signature_data?: string; signed_at?: string }> = {};
        for (const [k, v] of Object.entries(rawSig)) {
          if (v && typeof v === "object") {
            const sigData = typeof v.signature_data === "string" && v.signature_data.startsWith("data:image/") && v.signature_data.length <= 160000
              ? v.signature_data
              : "";
            const signedAt = typeof v.signed_at === "string" ? v.signed_at.trim() : "";
            cleanSig[String(k)] = {
              name: String(v.name || "").trim(),
              title: String(v.title || "").trim(),
              signature_data: sigData,
              signed_at: signedAt,
            };
          }
        }
        const dirName = String((cleanSig.director && cleanSig.director.name) ?? p.director_name ?? "").trim();
        const dirTitle = String((cleanSig.director && cleanSig.director.title) ?? p.director_title ?? "ผู้อำนวยการโรงเรียนสีตบุตรบำรุง").trim();
        const depName = String((cleanSig.deputy_academic && cleanSig.deputy_academic.name) ?? p.deputy_academic_name ?? "").trim();
        const headName = String((cleanSig.head_academic && cleanSig.head_academic.name) ?? p.head_academic_name ?? "").trim();

        const { error } = await sb.from("school_settings").upsert({
          key: "MAIN",
          academic_year: academicYear,
          current_term: currentTerm,
          term1_start: term1Start,
          term1_end: term1End,
          term2_start: term2Start,
          term2_end: term2End,
          school_name: String(p.school_name || "โรงเรียนสีตบุตรบำรุง").trim(),
          director_name: dirName,
          director_title: dirTitle || "ผู้อำนวยการโรงเรียนสีตบุตรบำรุง",
          deputy_academic_name: depName,
          head_academic_name: headName,
          signatories_json: cleanSig,
          holidays_json: holidays,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;

        // Auto-sync to documents_school_terms_v1 & work_schedule_settings.customHolidays
        await sb.from("duty_settings").upsert({
          key: "documents_school_terms_v1",
          value: JSON.stringify({ academicYear, currentTerm, term1Start, term1End, term2Start, term2End }),
          updated_at: new Date().toISOString(),
        }, { onConflict: "key" });

        try {
          const { data: ws } = await sb
            .from("work_schedule_settings")
            .select("value_json")
            .eq("key", "WORK_SCHEDULE_SETTINGS")
            .maybeSingle();
          if (ws?.value_json) {
            const val = ws.value_json as Record<string, unknown>;
            val.customHolidays = holidays;
            await sb.from("work_schedule_settings").upsert({
              key: "WORK_SCHEDULE_SETTINGS",
              value_json: val,
              updated_at: new Date().toISOString(),
            });
          }
        } catch (_) {}

        return respond({ success: true });
      }

      case "saveCentralClassrooms": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const parsed = await verifyPortalToken(token);
        if (!parsed) return respond({ success: false, message: "Session ไม่ถูกต้อง" }, 401);
        const rows = Array.isArray(args[1]) ? args[1] : [];
        const { data: setRow } = await sb.from("school_settings").select("academic_year").eq("key", "MAIN").maybeSingle();
        const acadYear = String(setRow?.academic_year || "2569");
        const nowIso = new Date().toISOString();

        const clsUpserts = rows.map((r: Record<string, unknown>) => ({
          room: String(r.room || "").trim(),
          grade_level: String(r.grade_level || "").trim(),
          academic_year: acadYear,
          homeroom_teacher_1_id: String(r.homeroom_teacher_1_id || "").trim(),
          homeroom_teacher_1_name: String(r.homeroom_teacher_1_name || "").trim(),
          homeroom_teacher_2_id: String(r.homeroom_teacher_2_id || "").trim(),
          homeroom_teacher_2_name: String(r.homeroom_teacher_2_name || "").trim(),
          curriculum_id: String(r.curriculum_id || "").trim(),
          building_room: String(r.building_room || "").trim(),
          updated_at: nowIso,
        })).filter((r) => r.room);

        if (clsUpserts.length > 0) {
          const { error } = await sb.from("classrooms").upsert(clsUpserts, { onConflict: "room" });
          if (error) throw error;

          const hrUpserts = clsUpserts.map((r) => ({
            room: r.room,
            teacher_name: [r.homeroom_teacher_1_name, r.homeroom_teacher_2_name].filter(Boolean).join(", "),
            updated_at: nowIso,
          }));
          const rosterUpserts = clsUpserts.map((r) => ({
            room: r.room,
            teacher_name: [r.homeroom_teacher_1_name, r.homeroom_teacher_2_name].filter(Boolean).join(", "),
            academic_year: acadYear,
            updated_at: nowIso,
          }));
          await Promise.all([
            sb.from("schedule_homerooms").upsert(hrUpserts, { onConflict: "room" }),
            sb.from("roster_room_settings").upsert(rosterUpserts, { onConflict: "room" }),
          ]);
        }
        return respond({ success: true, saved: clsUpserts.length });
      }

      case "logCentralActivity": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const payload = (args[1] && typeof args[1] === "object") ? args[1] : {};
        const parsed = token ? await verifyPortalToken(token) : null;
        const actorId = String((parsed && parsed.uid) || payload.userId || "GUEST").trim();
        const actorName = String((parsed && (parsed.name || parsed.userName)) || payload.userName || "ผู้ใช้งานทั่วไป").trim();
        const actorRole = String((parsed && (parsed.roleGroup || (parsed.isAdmin ? "System Admin" : "บุคลากร"))) || payload.role || "ผู้ใช้").trim();
        const appSlug = String(payload.appSlug || "portal").trim().slice(0, 64);
        const moduleName = String(payload.moduleName || appSlug).trim().slice(0, 120);
        const actName = String(payload.action || "ACTIVITY").trim().slice(0, 120);
        const detail = String(payload.detail || "").trim().slice(0, 1000);
        const targetId = String(payload.targetId || "").trim().slice(0, 120);
        const metadata = (payload.metadata && typeof payload.metadata === "object") ? payload.metadata : {};

        await sb.from("activity_logs").insert({
          role: actorRole,
          user_id: actorId,
          user_name: actorName,
          app_slug: appSlug,
          module_name: moduleName,
          action: actName,
          detail,
          target_id: targetId,
          metadata,
        });

        // Enforce 90-day retention automatically
        const cutoffIso = new Date(Date.now() - 90 * 86400 * 1000).toISOString();
        await sb.from("activity_logs").delete().lt("created_at", cutoffIso);

        return respond({ success: true });
      }

      case "adminGetActivityLogs": {
        const token = String(args[0] || req.headers.get("x-sitabutr-token") || "").trim();
        const filters = (args[1] && typeof args[1] === "object") ? args[1] : {};
        const parsed = await verifyPortalToken(token);
        const { isSystemAdmin: liveSysAdmin } = parsed
          ? await computeAllowedApps(sb, String(parsed.uid), String(parsed.roleGroup || ""), String(parsed.uid).toLowerCase() === "admin")
          : { isSystemAdmin: false };
        if (!parsed || (!parsed.isAdmin && !liveSysAdmin)) {
          return respond({ success: false, message: "ต้องมีสิทธิ์ผู้ดูแลระบบ" }, 403);
        }

        // Enforce 90-day retention & lookback window
        const minCutoffDate = new Date(Date.now() - 90 * 86400 * 1000);
        const minCutoffIso = minCutoffDate.toISOString();
        await sb.from("activity_logs").delete().lt("created_at", minCutoffIso);

        let dateFromIso = minCutoffIso;
        if (filters.dateFrom) {
          const parsedFrom = new Date(String(filters.dateFrom) + "T00:00:00+07:00");
          if (!isNaN(parsedFrom.getTime()) && parsedFrom > minCutoffDate) {
            dateFromIso = parsedFrom.toISOString();
          }
        }
        let dateToIso = new Date().toISOString();
        if (filters.dateTo) {
          const parsedTo = new Date(String(filters.dateTo) + "T23:59:59+07:00");
          if (!isNaN(parsedTo.getTime())) {
            dateToIso = parsedTo.toISOString();
          }
        }

        const limit = Math.min(Math.max(Number(filters.limit) || 300, 10), 1000);
        let q = sb
          .from("activity_logs")
          .select("*")
          .gte("created_at", dateFromIso)
          .lte("created_at", dateToIso)
          .order("created_at", { ascending: false })
          .limit(limit);

        const appSlug = String(filters.appSlug || "").trim();
        if (appSlug && appSlug !== "ALL") {
          q = q.eq("app_slug", appSlug);
        }

        const search = String(filters.search || "").trim();
        if (search) {
          const safe = search.replace(/[,%()]/g, " ").trim();
          if (safe) {
            q = q.or(`user_id.ilike.%${safe}%,user_name.ilike.%${safe}%,action.ilike.%${safe}%,detail.ilike.%${safe}%,app_slug.ilike.%${safe}%,module_name.ilike.%${safe}%`);
          }
        }

        const { data: rows, error: logErr } = await q;
        if (logErr) throw logErr;
        let logs = rows || [];

        const actionType = String(filters.actionType || "").trim().toUpperCase();
        if (actionType && actionType !== "ALL") {
          logs = logs.filter((r: any) => {
            const a = String(r.action || "").toUpperCase();
            if (actionType === "AUTH") return /LOGIN|LOGOUT|SESSION|PUSH/.test(a);
            if (actionType === "CREATE") return /ADD|CREATE|INSERT|SUBMIT|REGISTER|IMPORT|APPLY|VOTE/.test(a);
            if (actionType === "UPDATE") return /SAVE|UPDATE|EDIT|APPROVE|RESET|SYNC|MARK|TOGGLE/.test(a);
            if (actionType === "DELETE") return /DELETE|REMOVE|CLEAR|CANCEL/.test(a);
            return true;
          });
        }

        const todayBkk = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
        let todayCount = 0;
        let criticalCount = 0;
        const userSet = new Set<string>();
        const appSet = new Set<string>();
        for (const r of logs) {
          if (r.user_id) userSet.add(String(r.user_id));
          if (r.app_slug) appSet.add(String(r.app_slug));
          const bkkDay = new Date(new Date(r.created_at).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
          if (bkkDay === todayBkk) todayCount++;
          if (/DELETE|REMOVE|RBAC|OVERRIDE|GATE|RESET|SAVE_CENTRAL|ADMIN/i.test(String(r.action || ""))) {
            criticalCount++;
          }
        }

        return respond({
          success: true,
          logs,
          stats: {
            total90d: logs.length,
            todayCount,
            uniqueUsers: userSet.size,
            criticalCount,
          },
          apps: Array.from(appSet).sort(),
        });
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
