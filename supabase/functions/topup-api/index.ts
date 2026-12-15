import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const args = Array.isArray(body?.args) ? body.args : [];
    const sb = getSupabase();
    const respond = (result: unknown) => json({ ok: true, result });

    const findAccount = async (identifier: string) => {
      const clean = String(identifier || "").trim();
      if (!clean) return null;
      const { data: stu } = await sb
        .from("students")
        .select("student_id, prefix, first_name, last_name, room, card_number, balance")
        .or(`student_id.eq.${clean},card_number.eq.${clean}`)
        .maybeSingle();
      if (stu) {
        return {
          table: "students" as const,
          idCol: "student_id" as const,
          studentId: stu.student_id,
          cardUID: stu.card_number || "",
          fullName: `${stu.prefix || ""}${stu.first_name || ""} ${stu.last_name || ""}`.trim(),
          role: "นักเรียน",
          classroom: stu.room || "",
          balance: Number(stu.balance || 0),
        };
      }
      const { data: tea } = await sb
        .from("teachers")
        .select("teacher_id, prefix, first_name, last_name, position, card_id, balance")
        .or(`teacher_id.eq.${clean},card_id.eq.${clean}`)
        .maybeSingle();
      if (tea) {
        return {
          table: "teachers" as const,
          idCol: "teacher_id" as const,
          studentId: tea.teacher_id,
          cardUID: tea.card_id || "",
          fullName: `${tea.prefix || ""}${tea.first_name || ""} ${tea.last_name || ""}`.trim(),
          role: "ครู/บุคลากร",
          classroom: tea.position || "",
          holderName: `${tea.prefix || ""}${tea.first_name || ""} ${tea.last_name || ""}`.trim(),
          balance: Number(tea.balance || 0),
        };
      }
      return null;
    };

    switch (action) {
      case "apiGetInitialData": {
        const [{ data: stu }, { data: tea }, { data: txs }] = await Promise.all([
          sb.from("students").select("student_id, prefix, first_name, last_name, room, balance"),
          sb.from("teachers").select("teacher_id, prefix, first_name, last_name, position, balance"),
          sb.from("wallet_transactions").select("*").order("created_at", { ascending: false }).limit(20),
        ]);
        const totalBalance =
          (stu || []).reduce((a, b) => a + Number(b.balance || 0), 0) +
          (tea || []).reduce((a, b) => a + Number(b.balance || 0), 0);
        return respond({
          success: true,
          data: {
            totalAccounts: (stu || []).length + (tea || []).length,
            totalBalance,
            recentTransactions: txs || [],
            clientDirectory: {},
          },
        });
      }

      case "apiGetLiveTransactions": {
        const limit = Math.max(1, parseInt(String(args[0] || "15"), 10) || 15);
        const { data: txs, error } = await sb
          .from("wallet_transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(limit);
        if (error) throw error;
        return respond({ success: true, data: { recentTransactions: txs || [], totalCount: (txs || []).length } });
      }

      case "apiStaffLogin": {
        const u = String(args[0] || "").trim();
        const p = String(args[1] || "").trim();
        const { data: adm } = await sb.from("admins").select("*").ilike("username", u).maybeSingle();
        if (adm && String(adm.password_hash || "") === p) {
          return respond({ success: true, user: { username: adm.username, fullName: adm.display_name || "ผู้ดูแลระบบ", role: "admin" } });
        }
        return respond({ success: false, message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
      }

      case "apiGetAccount": {
        const acc = await findAccount(String(args[0] || ""));
        if (!acc) return respond({ success: false, message: `ไม่พบข้อมูลบัตรหรือรหัส: ${args[0]}` });
        return respond({ success: true, data: acc });
      }

      case "apiCheckBalance": {
        const acc = await findAccount(String(args[0] || ""));
        if (!acc) return respond({ success: false, message: `ไม่พบข้อมูลบัตรหรือรหัส: ${args[0]}` });
        const { data: txs } = await sb
          .from("wallet_transactions")
          .select("*")
          .eq("account_id", acc.studentId)
          .order("created_at", { ascending: false })
          .limit(5);
        return respond({ success: true, data: { account: acc, recentTransactions: txs || [] } });
      }

      case "apiDirectTopUp": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const acc = await findAccount(String(p.cardUID || p.cardUid || p.identifier || p.studentId || ""));
        if (!acc) return respond({ success: false, message: "ไม่พบบัญชี" });
        const amt = Number(p.amount || 0);
        if (amt <= 0) return respond({ success: false, message: "จำนวนเงินไม่ถูกต้อง" });
        const after = acc.balance + amt;
        await sb.from(acc.table).update({ balance: after }).eq(acc.idCol, acc.studentId);
        const txId = `TOP-${Date.now()}`;
        await sb.from("wallet_transactions").insert({
          id: txId,
          account_id: acc.studentId,
          account_type: acc.table === "students" ? "student" : "teacher",
          account_name: acc.fullName,
          tx_type: "topup",
          amount: amt,
          balance_before: acc.balance,
          balance_after: after,
          operator: String(p.operatorId || p.operator || "Staff"),
        });
        if (acc.table === "students") {
          await notifyParentsWithPush(sb, {
            studentIds: [acc.studentId],
            title: "💳 เติมเงินกระเป๋านักเรียนสำเร็จ",
            body: `เติมเงิน +${amt.toLocaleString("th-TH")} บาท (${acc.fullName}) · ยอดคงเหลือ ${after.toLocaleString("th-TH")} บาท`,
            category: "wallet",
            url: "./?tab=wallet",
            tag: `parent-topup-${txId}`,
            payload: { txId, studentId: acc.studentId, amount: amt, balanceAfter: after },
          });
        }
        return respond({ success: true, data: { txId, balanceAfter: after, account: { ...acc, holderName: acc.fullName, balance: after } } });
      }

      case "apiTransferFunds": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const fromAcc = await findAccount(String(p.sourceUID || p.fromId || ""));
        const toAcc = await findAccount(String(p.targetUID || p.toId || ""));
        const amt = Number(p.amount || 0);
        if (!fromAcc || !toAcc) return respond({ success: false, message: "ไม่พบบัญชีต้นทางหรือปลายทาง" });
        if (fromAcc.studentId === toAcc.studentId) return respond({ success: false, message: "ไม่สามารถโอนเข้าบัญชีเดียวกันได้" });
        if (amt <= 0 || fromAcc.balance < amt) return respond({ success: false, message: "ยอดเงินไม่เพียงพอ" });
        const fromAfter = fromAcc.balance - amt;
        const toAfter = toAcc.balance + amt;
        await sb.from(fromAcc.table).update({ balance: fromAfter }).eq(fromAcc.idCol, fromAcc.studentId);
        await sb.from(toAcc.table).update({ balance: toAfter }).eq(toAcc.idCol, toAcc.studentId);
        const txId = `TRF-${Date.now()}`;
        await sb.from("wallet_transactions").insert([
          {
            id: `${txId}-OUT`,
            account_id: fromAcc.studentId,
            account_type: fromAcc.table === "students" ? "student" : "teacher",
            account_name: fromAcc.fullName,
            tx_type: "transfer_out",
            amount: amt,
            balance_before: fromAcc.balance,
            balance_after: fromAfter,
            note: `โอนให้ ${toAcc.studentId}`,
          },
          {
            id: `${txId}-IN`,
            account_id: toAcc.studentId,
            account_type: toAcc.table === "students" ? "student" : "teacher",
            account_name: toAcc.fullName,
            tx_type: "transfer_in",
            amount: amt,
            balance_before: toAcc.balance,
            balance_after: toAfter,
            note: `รับโอนจาก ${fromAcc.studentId}`,
          },
        ]);
        return respond({
          success: true,
          data: {
            txId,
            balanceAfter: fromAfter,
            source: { ...fromAcc, holderName: fromAcc.fullName, balanceAfter: fromAfter },
            target: { ...toAcc, holderName: toAcc.fullName, balanceAfter: toAfter },
          },
        });
      }

      case "apiGeneratePromptPayQR": {
        const p = (args[0] || {}) as Record<string, unknown>;
        return respond({
          success: true,
          data: {
            requestId: `REQ-${Date.now()}`,
            amount: Number(p.amount || 0),
            qrPayload: "",
            status: "PENDING",
          },
        });
      }

      case "apiCheckRequestStatus":
        return respond({ success: true, data: { status: "PENDING" } });

      default:
        return json({ ok: false, error: `Unknown topup action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
