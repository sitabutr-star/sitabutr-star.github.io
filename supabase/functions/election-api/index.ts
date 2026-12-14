import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

    const getCandidatesList = async () => {
      const [{ data: cands, error }, { data: votes }] = await Promise.all([
        sb.from("election_candidates").select("*").order("candidate_no", { ascending: true }),
        sb.from("election_votes").select("candidate_id"),
      ]);
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const v of votes || []) {
        const k = String(v.candidate_id || "").trim();
        if (k) counts[k] = (counts[k] || 0) + 1;
      }
      return (cands || []).map((c) => {
        const numStr = String(c.candidate_no);
        return {
          number: numStr,
          name: c.name,
          image: c.photo_url || "",
          score: counts[numStr] || 0,
        };
      });
    };

    switch (action) {
      case "getCandidates":
        return respond(await getCandidatesList());

      case "refreshStudentCache":
      case "warmElectionCaches":
        return respond({ success: true });

      case "verifyAdminPin": {
        const pin = String(args[0] || "").trim();
        const { data } = await sb.from("election_settings").select("value").eq("key", "ADMIN_PIN").maybeSingle();
        const expected = String(data?.value || "1729");
        return respond({ success: pin === expected, valid: pin === expected });
      }

      case "checkLogin": {
        const rawInput = String(args[0] || "").trim();
        const clean = rawInput.replace(/[^a-zA-Z0-9]/g, "").replace(/^0+/, "");
        if (!clean) return respond({ success: false, message: "กรุณากรอกรหัสนักเรียน หรือ สแกนบัตร" });

        const { data: stus } = await sb
          .from("students")
          .select("student_id, prefix, first_name, last_name, room, card_number, national_id");
        const stu = (stus || []).find((s) => {
          const sid = String(s.student_id || "").replace(/^0+/, "");
          const cid = String(s.card_number || "").replace(/^0+/, "");
          const nid = String(s.national_id || "").replace(/^0+/, "");
          return sid === clean || (cid && cid === clean) || (nid && nid === clean);
        });
        if (!stu) return respond({ success: false, message: `ไม่พบข้อมูลในระบบ (รหัสที่อ่านได้: ${rawInput})` });

        const { data: voted } = await sb
          .from("election_votes")
          .select("id")
          .eq("student_id", String(stu.student_id))
          .maybeSingle();
        if (voted) return respond({ success: false, message: "คุณได้ใช้สิทธิ์ลงคะแนนไปแล้ว" });

        const candidates = await getCandidatesList();
        return respond({
          success: true,
          studentId: stu.student_id,
          fullName: `${stu.prefix || ""}${stu.first_name || ""} ${stu.last_name || ""}`.trim(),
          prefix: stu.prefix || "",
          firstName: stu.first_name || "",
          lastName: stu.last_name || "",
          candidates,
        });
      }

      case "submitVote": {
        const sid = String(args[0] || "").trim();
        const candNo = String(args[1] || "").trim();
        if (!sid || !candNo) return respond({ success: false, message: "ข้อมูลไม่ครบถ้วน" });
        const { data: existing } = await sb.from("election_votes").select("id").eq("student_id", sid).maybeSingle();
        if (existing) return respond({ success: false, message: "คุณได้ใช้สิทธิ์ลงคะแนนไปแล้ว" });

        const { error } = await sb.from("election_votes").insert({
          id: `VOTE-${Date.now()}-${sid}`,
          student_id: sid,
          candidate_id: candNo,
          vote_type: candNo === "0" ? "abstain" : "candidate",
        });
        if (error) throw error;
        return respond({ success: true, message: "บันทึกคะแนนเรียบร้อยแล้ว" });
      }

      case "saveCandidate": {
        const p = (args[0] || {}) as Record<string, unknown>;
        const num = parseInt(String(p.number || "1"), 10) || 1;
        const orig = p.originalNumber ? String(p.originalNumber) : "";
        if (p.mode === "edit" && orig && orig !== String(num)) {
          await sb.from("election_candidates").delete().eq("id", orig);
        }
        const photo = p.base64Image ? String(p.base64Image) : String(p.image || "");
        const { error } = await sb.from("election_candidates").upsert({
          id: String(num),
          candidate_no: num,
          name: String(p.name || ""),
          photo_url: photo,
          raw_json: p,
        });
        if (error) throw error;
        return respond({ success: true, candidates: await getCandidatesList() });
      }

      case "deleteCandidate": {
        const num = String(args[0] || "").trim();
        const { error } = await sb.from("election_candidates").delete().eq("id", num);
        if (error) throw error;
        return respond({ success: true, candidates: await getCandidatesList() });
      }

      case "resetAllVotes": {
        const { error } = await sb.from("election_votes").delete().neq("id", "");
        if (error) throw error;
        return respond({ success: true, message: "รีเซ็ตคะแนนเรียบร้อยแล้ว" });
      }

      case "resetElectionRound": {
        const opts = (args[0] || {}) as Record<string, unknown>;
        const keepAbstain = opts.keepAbstain !== false;
        const { error: vErr } = await sb.from("election_votes").delete().neq("id", "");
        if (vErr) throw vErr;
        if (keepAbstain) {
          const { error: cErr } = await sb.from("election_candidates").delete().neq("candidate_no", 0);
          if (cErr) throw cErr;
        } else {
          const { error: cErr } = await sb.from("election_candidates").delete().neq("id", "");
          if (cErr) throw cErr;
        }
        return respond({ success: true, candidates: await getCandidatesList(), message: "ล้างรอบการเลือกตั้งเรียบร้อยแล้ว" });
      }

      default:
        return json({ ok: false, error: `Unknown election action: ${action}` }, 400);
    }
  } catch (err) {
    const msg =
      err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : JSON.stringify(err);
    return json({ ok: false, error: msg }, 500);
  }
});
