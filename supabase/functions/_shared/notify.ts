import webpush from "npm:web-push@3.6.7";

export type NotificationAudience = "staff" | "parent" | "both";
export type NotificationPriority = "high" | "normal";

export interface SendNotificationOptions {
  audience?: NotificationAudience;
  teacherIds?: unknown;
  studentIds?: unknown;
  expandAll?: boolean;
  title: string;
  body: string;
  category: string;
  url?: string;
  tag?: string;
  priority?: NotificationPriority;
  ttlSeconds?: number;
  payload?: Record<string, unknown>;
}

export function normalizeTeacherIds(input: unknown): string[] {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[,;\s]+/)
      : input != null
        ? [String(input)]
        : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawList) {
    const clean = String(item || "").trim().toUpperCase();
    if (!clean || clean === "NULL" || clean === "UNDEFINED" || clean === "NONE" || clean === "-") continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function normalizeStudentIds(input: unknown): string[] {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[,;\s]+/)
      : input != null
        ? [String(input)]
        : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawList) {
    const clean = String(item || "").trim();
    if (!clean || /^(NULL|UNDEFINED|NONE|-)$/i.test(clean)) continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function isSchoolStaffRow(row: Record<string, unknown>): boolean {
  const tid = String(row.teacher_id || "").trim().toUpperCase();
  const dept = String(row.staff_type || "").trim();
  if (!tid || /^(OCA|FD|K\d)/i.test(tid)) return false;
  if (/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept)) return false;
  return true;
}

async function dispatchWebPushList(
  // deno-lint-ignore no-explicit-any
  sb: any,
  opts: {
    table: "staff_push_subscriptions" | "parent_push_subscriptions";
    subs: Array<Record<string, unknown>>;
    unreadMap: Map<string, number>;
    idColumn: "user_id" | "student_id";
    title: string;
    body: string;
    url: string;
    tag: string;
    category: string;
    priority: NotificationPriority;
    ttlSeconds: number;
  },
): Promise<{ pushed: number; failed: number }> {
  const pubKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
  const privKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
  const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:twotopcake@gmail.com";
  if (!pubKey || !privKey || opts.subs.length === 0) return { pushed: 0, failed: 0 };

  webpush.setVapidDetails(subject, pubKey, privKey);
  const pushOptions = {
    TTL: Math.max(60, Number(opts.ttlSeconds || 86400)),
    urgency: (opts.priority === "normal" ? "normal" : "high") as "high" | "normal",
  };

  let pushed = 0;
  let failed = 0;
  await Promise.all(
    opts.subs.map(async (s) => {
      const recipientKey = String(s[opts.idColumn] || "").trim();
      const unreadCount = opts.unreadMap.get(recipientKey) || 1;
      const pushPayload = JSON.stringify({
        title: opts.title,
        body: opts.body,
        url: opts.url,
        tag: opts.tag,
        category: opts.category,
        unreadCount,
        timestamp: Date.now(),
        data: { url: opts.url, category: opts.category, unreadCount },
      });
      try {
        await webpush.sendNotification(
          {
            endpoint: String(s.endpoint),
            keys: { p256dh: String(s.p256dh), auth: String(s.auth) },
          },
          pushPayload,
          pushOptions,
        );
        pushed++;
      } catch (err) {
        failed++;
        const code = Number((err as { statusCode?: number })?.statusCode || 0);
        if (code === 404 || code === 410) {
          await sb
            .from(opts.table)
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq("id", s.id);
        }
      }
    }),
  );

  return { pushed, failed };
}

/**
 * Future-proof multi-channel notification dispatcher for both Staff & Parent portals.
 * Tier-1: High-Priority Web Push (FCM/APNs with urgency=high, TTL=86400).
 * Tier-2 hook: Extensible here for future LINE OA / Email fallback without touching callers.
 */
export async function sendNotification(
  // deno-lint-ignore no-explicit-any
  sb: any,
  opts: SendNotificationOptions,
): Promise<{ inserted: number; pushed: number }> {
  const audience: NotificationAudience = opts.audience || "staff";
  const priority: NotificationPriority = opts.priority || "high";
  const ttlSeconds = Number(opts.ttlSeconds || 86400);
  const uniqueTag = opts.tag || `sitabutr-${opts.category || "general"}-${Date.now()}`;

  let totalInserted = 0;
  let totalPushed = 0;

  try {
    // 1. STAFF AUDIENCE
    if (audience === "staff" || audience === "both") {
      let ids = normalizeTeacherIds(opts.teacherIds);
      if (opts.expandAll && ids.includes("ALL")) {
        const { data: tRows } = await sb.from("teachers").select("teacher_id, staff_type");
        const allIds = (tRows || [])
          .filter((r: Record<string, unknown>) => isSchoolStaffRow(r))
          .map((r: Record<string, unknown>) => String(r.teacher_id || "").trim().toUpperCase())
          .filter(Boolean);
        ids = normalizeTeacherIds([...ids.filter((id) => id !== "ALL"), ...allIds]);
      } else {
        ids = ids.filter((id) => id !== "ALL");
      }

      if (ids.length > 0) {
        const targetUrl = String(opts.url || "./");
        const notifRows = ids.map((tid) => ({
          user_id: tid,
          target_teacher_id: tid,
          title: String(opts.title || "แจ้งเตือนระบบงาน"),
          body: String(opts.body || ""),
          category: String(opts.category || "general"),
          payload_json: { ...(opts.payload || {}), url: targetUrl },
        }));

        const { error: insErr } = await sb.from("staff_notifications").insert(notifRows);
        if (insErr) console.error("staff_notifications insert error:", insErr);
        else totalInserted += notifRows.length;

        const { data: subs } = await sb
          .from("staff_push_subscriptions")
          .select("id, user_id, endpoint, p256dh, auth")
          .eq("is_active", true);

        const idSet = new Set(ids);
        const matchedSubs = (subs || []).filter((s: Record<string, unknown>) =>
          idSet.has(String(s.user_id || "").trim().toUpperCase()),
        );

        if (matchedSubs.length > 0) {
          const unreadMap = new Map<string, number>();
          const matchedIds = Array.from(new Set(matchedSubs.map((s: Record<string, unknown>) => String(s.user_id || "").trim().toUpperCase())));
          if (matchedIds.length <= 30) {
            const { data: unreadRows } = await sb
              .from("staff_notifications")
              .select("user_id")
              .in("user_id", matchedIds)
              .eq("is_read", false);
            for (const ur of unreadRows || []) {
              const k = String(ur.user_id || "").trim().toUpperCase();
              unreadMap.set(k, (unreadMap.get(k) || 0) + 1);
            }
          }
          const res = await dispatchWebPushList(sb, {
            table: "staff_push_subscriptions",
            subs: matchedSubs.map((s: Record<string, unknown>) => ({
              ...s,
              user_id: String(s.user_id || "").trim().toUpperCase(),
            })),
            unreadMap,
            idColumn: "user_id",
            title: String(opts.title || "แจ้งเตือนระบบงาน"),
            body: String(opts.body || ""),
            url: targetUrl,
            tag: uniqueTag,
            category: String(opts.category || "general"),
            priority,
            ttlSeconds,
          });
          totalPushed += res.pushed;
        }
      }
    }

    // 2. PARENT AUDIENCE
    if (audience === "parent" || audience === "both") {
      let sids = normalizeStudentIds(opts.studentIds);
      if (opts.expandAll && (sids.includes("ALL") || sids.length === 0)) {
        const { data: subStudents } = await sb
          .from("parent_push_subscriptions")
          .select("student_id")
          .eq("is_active", true);
        sids = normalizeStudentIds((subStudents || []).map((r: Record<string, unknown>) => r.student_id));
      } else {
        sids = sids.filter((id) => id.toUpperCase() !== "ALL");
      }

      if (sids.length > 0) {
        const targetUrl = String(opts.url || "./");
        const notifRows = sids.map((sid) => ({
          student_id: sid,
          title: String(opts.title || "แจ้งเตือนระบบผู้ปกครอง"),
          body: String(opts.body || ""),
          category: String(opts.category || "general"),
          payload_json: { ...(opts.payload || {}), url: targetUrl },
        }));

        const { error: insErr } = await sb.from("parent_notifications").insert(notifRows);
        if (insErr) console.error("parent_notifications insert error:", insErr);
        else totalInserted += notifRows.length;

        const { data: subs } = await sb
          .from("parent_push_subscriptions")
          .select("id, student_id, endpoint, p256dh, auth")
          .eq("is_active", true)
          .in("student_id", sids);

        const matchedSubs = subs || [];
        if (matchedSubs.length > 0) {
          const unreadMap = new Map<string, number>();
          if (sids.length <= 30) {
            const { data: unreadRows } = await sb
              .from("parent_notifications")
              .select("student_id")
              .in("student_id", sids)
              .eq("is_read", false);
            for (const ur of unreadRows || []) {
              const k = String(ur.student_id || "").trim();
              unreadMap.set(k, (unreadMap.get(k) || 0) + 1);
            }
          }
          const res = await dispatchWebPushList(sb, {
            table: "parent_push_subscriptions",
            subs: matchedSubs,
            unreadMap,
            idColumn: "student_id",
            title: String(opts.title || "แจ้งเตือนระบบผู้ปกครอง"),
            body: String(opts.body || ""),
            url: targetUrl,
            tag: `${uniqueTag}-parent`,
            category: String(opts.category || "general"),
            priority,
            ttlSeconds,
          });
          totalPushed += res.pushed;
        }
      }
    }

    return { inserted: totalInserted, pushed: totalPushed };
  } catch (err) {
    console.error("sendNotification error:", err);
    return { inserted: totalInserted, pushed: totalPushed };
  }
}

export async function notifyParentsWithPush(
  // deno-lint-ignore no-explicit-any
  sb: any,
  opts: Omit<SendNotificationOptions, "audience">,
): Promise<{ inserted: number; pushed: number }> {
  return sendNotification(sb, { ...opts, audience: "parent" });
}

export async function sendDirectTestPush(
  // deno-lint-ignore no-explicit-any
  sb: any,
  opts: {
    audience: "staff" | "parent";
    recipientId: string;
    endpoint?: string;
  },
): Promise<{ success: boolean; sent: number; failed: number; activeDevices: number; message: string }> {
  const isParent = opts.audience === "parent";
  const table = isParent ? "parent_push_subscriptions" : "staff_push_subscriptions";
  const idColumn = isParent ? "student_id" : "user_id";
  const recipientKey = isParent ? opts.recipientId.trim() : opts.recipientId.trim().toUpperCase();

  let q = sb.from(table).select("id, endpoint, p256dh, auth, " + idColumn).eq("is_active", true).eq(idColumn, recipientKey);
  if (opts.endpoint) {
    q = q.eq("endpoint", opts.endpoint);
  }
  const { data: subs, error } = await q;
  if (error) throw error;

  const list = subs || [];
  if (list.length === 0) {
    return {
      success: false,
      sent: 0,
      failed: 0,
      activeDevices: 0,
      message: "ยังไม่มีอุปกรณ์ที่เปิดรับแจ้งเตือน PWA Push (กรุณากดปุ่มเปิดรับแจ้งเตือนก่อน)",
    };
  }

  const unreadMap = new Map<string, number>([[recipientKey, 1]]);
  const res = await dispatchWebPushList(sb, {
    table,
    subs: list,
    unreadMap,
    idColumn,
    title: isParent ? "ทดสอบแจ้งเตือนระบบผู้ปกครอง" : "ทดสอบแจ้งเตือนระบบเจ้าหน้าที่",
    body: `ทดสอบส่งแจ้งเตือนความสำคัญสูงสำเร็จ (${new Date().toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" })} น.)`,
    url: "./",
    tag: `sitabutr-test-${Date.now()}`,
    category: "test",
    priority: "high",
    ttlSeconds: 300,
  });

  return {
    success: res.pushed > 0,
    sent: res.pushed,
    failed: res.failed,
    activeDevices: list.length,
    message:
      res.pushed > 0
        ? `ส่งแจ้งเตือนทดสอบไปยัง ${res.pushed} อุปกรณ์เรียบร้อยแล้ว`
        : "ไม่สามารถส่งแจ้งเตือนทดสอบได้ กรุณาลองปิด-เปิดสิทธิ์แจ้งเตือนใหม่อีกครั้ง",
  };
}
