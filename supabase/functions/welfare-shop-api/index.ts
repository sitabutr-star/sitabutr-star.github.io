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

    const findAccount = async (q: string) => {
      const clean = String(q || "").trim();
      const { data: stu } = await sb
        .from("students")
        .select("student_id, prefix, first_name, last_name, room, card_number, balance")
        .or(`student_id.eq.${clean},card_number.eq.${clean}`)
        .maybeSingle();
      if (stu) {
        return {
          table: "students" as const,
          idCol: "student_id" as const,
          id: stu.student_id,
          name: `${stu.prefix || ""}${stu.first_name || ""} ${stu.last_name || ""}`.trim(),
          role: "นักเรียน",
          roomOrDept: stu.room || "",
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
          id: tea.teacher_id,
          name: `${tea.prefix || ""}${tea.first_name || ""} ${tea.last_name || ""}`.trim(),
          role: "ครู/บุคลากร",
          roomOrDept: tea.position || "",
          balance: Number(tea.balance || 0),
        };
      }
      return null;
    };

    switch (action) {
      case "apiGetDashboardRealtime": {
        const [{ data: shops }, { data: prods }, { data: txs }] = await Promise.all([
          sb.from("welfare_shops").select("*"),
          sb.from("welfare_products").select("*"),
          sb.from("wallet_transactions").select("*").order("created_at", { ascending: false }).limit(20),
        ]);
        const today = new Date().toISOString().slice(0, 10);
        const todaySales = (txs || [])
          .filter((t) => String(t.created_at).startsWith(today) && t.tx_type === "purchase")
          .reduce((a, b) => a + Number(b.amount || 0), 0);
        return respond({
          success: true,
          data: {
            totalShops: (shops || []).length,
            totalProducts: (prods || []).length,
            todaySales,
            recentTransactions: txs || [],
          },
        });
      }

      case "apiGetShops": {
        const { data, error } = await sb.from("welfare_shops").select("*").order("id");
        if (error) throw error;
        return respond({
          success: true,
          data: (data || []).map((s) => {
            const raw = (s.raw_json || {}) as Record<string, unknown>;
            const sid = String(raw.shopId || s.id || "");
            return {
              ...raw,
              id: s.id,
              shopId: sid,
              name: String(s.name || raw.name || ""),
              category: String(raw.category || "ทั่วไป"),
              ownerName: String(s.owner_name || raw.ownerName || ""),
              qrCode: String(s.qr_code || raw.qrCode || ""),
              qrCodeUrl: String(raw.qrCodeUrl || s.qr_code || ""),
              status: String(s.status || "active"),
            };
          }),
        });
      }

      case "apiSaveShop": {
        const s = (args[0] || {}) as Record<string, unknown>;
        const id = String(s.id || `SHOP-${Date.now()}`);
        const { error } = await sb.from("welfare_shops").upsert({
          id,
          name: String(s.name || ""),
          owner_name: String(s.ownerName || ""),
          qr_code: String(s.qrCode || ""),
          status: String(s.status || "active"),
          raw_json: { ...s, id },
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, data: { id, ...s } });
      }

      case "apiDeleteShop": {
        const id = String(args[0] || "");
        const { error } = await sb.from("welfare_shops").delete().eq("id", id);
        if (error) throw error;
        return respond({ success: true, data: { id } });
      }

      case "apiSaveShopQrToAll": {
        const qr = String(args[0] || "");
        const { error } = await sb.from("welfare_shops").update({ qr_code: qr, updated_at: new Date().toISOString() }).neq("id", "");
        if (error) throw error;
        return respond({ success: true, data: { qrCode: qr } });
      }

      case "apiGetProducts": {
        const { data, error } = await sb.from("welfare_products").select("*").order("id");
        if (error) throw error;
        return respond({ success: true, data: (data || []).map((p) => ({ ...(p.raw_json || {}), id: p.id, shopId: p.shop_id, sku: p.sku, name: p.name, price: Number(p.price), stock: p.stock, category: p.category, imageUrl: p.image_url })) });
      }

      case "apiSaveProduct": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const id = String(p.id || `PROD-${Date.now()}`);
        const { error } = await sb.from("welfare_products").upsert({
          id,
          shop_id: String(p.shopId || ""),
          sku: String(p.sku || id),
          name: String(p.name || ""),
          price: Number(p.price || 0),
          stock: Number(p.stock || 0),
          category: String(p.category || ""),
          image_url: String(p.imageUrl || ""),
          raw_json: { ...p, id },
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        return respond({ success: true, data: { id, ...p } });
      }

      case "apiDeleteProduct": {
        const id = String(args[0] || "");
        const { error } = await sb.from("welfare_products").delete().eq("id", id);
        if (error) throw error;
        return respond({ success: true, data: { id } });
      }

      case "apiUpdateProductStock": {
        const [id, stock] = args;
        const { error } = await sb.from("welfare_products").update({ stock: Number(stock || 0), updated_at: new Date().toISOString() }).eq("id", String(id));
        if (error) throw error;
        return respond({ success: true, data: { id, stock } });
      }

      case "apiGetCardInfo": {
        const acc = await findAccount(String(args[0] || ""));
        if (!acc) return respond({ success: false, error: "ไม่พบข้อมูลบัตร/รหัสนี้ในระบบ" });
        return respond({ success: true, data: acc });
      }

      case "apiProcessPosPayment": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const paymentMethod = String(p.paymentMethod || p.method || "WALLET").toUpperCase();
        const total = Number(p.totalAmount || p.amount || 0);
        if (total <= 0) return respond({ success: false, error: "ยอดชำระไม่ถูกต้อง" });

        let acc: Awaited<ReturnType<typeof findAccount>> = null;
        let after = 0;
        if (paymentMethod !== "PROMPTPAY_QR") {
          acc = await findAccount(String(p.cardId || p.cardUid || p.payerId || p.accountId || ""));
          if (!acc) return respond({ success: false, error: "ไม่พบบัญชี" });
          if (acc.balance < total) return respond({ success: false, error: "ยอดเงินคงเหลือไม่เพียงพอ" });
          after = acc.balance - total;
          await sb.from(acc.table).update({ balance: after }).eq(acc.idCol, acc.id);
        }

        // Deduct product stock if items array provided
        const items = Array.isArray(p.items) ? (p.items as Array<Record<string, unknown>>) : [];
        for (const it of items) {
          const pid = String(it.id || it.productId || "").trim();
          const qty = Math.max(1, Number(it.qty || it.quantity || 1));
          if (!pid) continue;
          const { data: prod } = await sb.from("welfare_products").select("stock").eq("id", pid).maybeSingle();
          if (prod) {
            await sb.from("welfare_products").update({ stock: Math.max(0, Number(prod.stock || 0) - qty) }).eq("id", pid);
          }
        }

        const txId = `POS-${Date.now()}`;
        await sb.from("wallet_transactions").insert({
          id: txId,
          account_id: acc ? acc.id : String(p.payerId || "GUEST"),
          account_type: acc ? (acc.table === "students" ? "student" : "teacher") : "guest",
          account_name: acc ? acc.name : "PromptPay Guest",
          tx_type: "purchase",
          amount: total,
          balance_before: acc ? acc.balance : 0,
          balance_after: after,
          shop_id: String(p.shopId || ""),
          items_json: items,
          operator: String(p.operator || "POS"),
        });
        if (acc && acc.table === "students") {
          await notifyParentsWithPush(sb, {
            studentIds: [acc.id],
            title: "🛒 แจ้งเตือนการใช้จ่ายร้านสวัสดิการ",
            body: `ชำระเงิน ${total.toLocaleString("th-TH")} บาท (${acc.name}) · คงเหลือ ${after.toLocaleString("th-TH")} บาท`,
            category: "wallet",
            url: "./?tab=wallet",
            tag: `parent-pos-${txId}`,
            payload: { txId, studentId: acc.id, amount: total, balanceAfter: after },
          });
        }
        return respond({
          success: true,
          totalAmount: total,
          remainingBalance: after,
          data: { txId, balanceAfter: after, totalAmount: total, remainingBalance: after },
        });
      }

      case "apiTopUpCard": {
        const isPosArgs = typeof args[0] === "string" || typeof args[0] === "number";
        const p = (isPosArgs ? { cardId: args[0], amount: args[1], operator: args[2] } : (args[0] || {})) as Record<string, unknown>;
        const acc = await findAccount(String(p.cardId || p.cardUid || p.payerId || p.accountId || ""));
        if (!acc) return respond({ success: false, error: "ไม่พบบัญชี" });
        const amt = Number(p.amount || 0);
        if (amt <= 0) return respond({ success: false, error: "จำนวนเงินไม่ถูกต้อง" });
        const after = acc.balance + amt;
        await sb.from(acc.table).update({ balance: after }).eq(acc.idCol, acc.id);
        const txId = `TOP-${Date.now()}`;
        await sb.from("wallet_transactions").insert({
          id: txId,
          account_id: acc.id,
          account_type: acc.table === "students" ? "student" : "teacher",
          account_name: acc.name,
          tx_type: "topup",
          amount: amt,
          balance_before: acc.balance,
          balance_after: after,
          operator: String(p.operator || "Welfare"),
        });
        return respond({
          success: true,
          amountAdded: amt,
          payerName: acc.name,
          newBalance: after,
          data: { txId, balanceAfter: after, newBalance: after, amountAdded: amt, payerName: acc.name },
        });
      }

      case "apiGetShopReports": {
        const { data, error } = await sb.from("wallet_transactions").select("*").order("created_at", { ascending: false }).limit(200);
        if (error) throw error;
        return respond({ success: true, data: data || [] });
      }

      default:
        return json({ ok: false, error: `Unknown welfare-shop action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
