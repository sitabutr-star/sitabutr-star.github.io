import { normalizeTeacherIds, sendNotification } from "./notify.ts";

export { normalizeTeacherIds };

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
  return sendNotification(sb, {
    ...opts,
    audience: "staff",
    priority: "high",
    ttlSeconds: 86400,
  });
}
