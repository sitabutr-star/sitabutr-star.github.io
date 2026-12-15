import webpush from "npm:web-push@3.6.7";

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

function isSchoolStaffRow(row: Record<string, unknown>): boolean {
  const tid = String(row.teacher_id || "").trim().toUpperCase();
  const dept = String(row.staff_type || "").trim();
  if (!tid || /^(OCA|FD|K\d)/i.test(tid)) return false;
  if (/Oriental Culture Academy|ชมรมนักร้อง|มูลนิธิ/i.test(dept)) return false;
  return true;
}

export async function notifyTeachersWithPush(
  // deno-lint-ignore no-explicit-any
  sb: any,
  opts: {
    teacherIds: unknown;
    expandAll?: boolean;
    title: string;
    body: string;
    category: string;
    url?: string;
    tag?: string;
    payload?: Record<string, unknown>;
  },
): Promise<{ inserted: number; pushed: number }> {
  try {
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

    if (ids.length === 0) return { inserted: 0, pushed: 0 };

    const targetUrl = String(opts.url || "./");
    const notifRows = ids.map((tid) => ({
      user_id: tid,
      target_teacher_id: tid,
      title: String(opts.title || "แจ้งเตือนระบบงาน"),
      body: String(opts.body || ""),
      category: String(opts.category || "general"),
      payload_json: { ...(opts.payload || {}), url: targetUrl },
    }));

    let inserted = 0;
    const { error: insErr } = await sb.from("staff_notifications").insert(notifRows);
    if (insErr) {
      console.error("staff_notifications insert error:", insErr);
    } else {
      inserted = notifRows.length;
    }

    const pubKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const privKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:twotopcake@gmail.com";
    if (!pubKey || !privKey) return { inserted, pushed: 0 };

    const { data: subs, error: subErr } = await sb
      .from("staff_push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth")
      .eq("is_active", true);
    if (subErr || !subs || subs.length === 0) return { inserted, pushed: 0 };

    const idSet = new Set(ids);
    const matchedSubs = subs.filter((s: Record<string, unknown>) =>
      idSet.has(String(s.user_id || "").trim().toUpperCase()),
    );
    if (matchedSubs.length === 0) return { inserted, pushed: 0 };

    webpush.setVapidDetails(subject, pubKey, privKey);
    const pushPayload = JSON.stringify({
      title: String(opts.title || "แจ้งเตือนระบบงาน"),
      body: String(opts.body || ""),
      url: targetUrl,
      tag: opts.tag || `sitabutr-${opts.category}`,
      data: { url: targetUrl, category: opts.category },
    });

    let pushed = 0;
    await Promise.all(
      matchedSubs.map(async (s: Record<string, unknown>) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: String(s.endpoint),
              keys: { p256dh: String(s.p256dh), auth: String(s.auth) },
            },
            pushPayload,
          );
          pushed++;
        } catch (err) {
          const code = Number((err as { statusCode?: number })?.statusCode || 0);
          if (code === 404 || code === 410) {
            await sb
              .from("staff_push_subscriptions")
              .update({ is_active: false, updated_at: new Date().toISOString() })
              .eq("id", s.id);
          }
        }
      }),
    );

    return { inserted, pushed };
  } catch (err) {
    console.error("notifyTeachersWithPush error:", err);
    return { inserted: 0, pushed: 0 };
  }
}
