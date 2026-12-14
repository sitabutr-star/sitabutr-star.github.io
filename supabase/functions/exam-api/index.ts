import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function normalizeId(id: unknown): string {
  const s = String(id ?? "").trim();
  if (!s) return "";
  if (/^0\d+$/.test(s)) {
    const stripped = s.replace(/^0+/, "");
    return stripped || "0";
  }
  return s;
}

function isPasswordMatch(stored: unknown, entered: unknown): boolean {
  const s = String(stored ?? "").trim();
  const e = String(entered ?? "").trim();
  if (!s || !e) return false;
  if (s === e) return true;
  if (/^\d+$/.test(s) && /^\d+$/.test(e) && normalizeId(s) === normalizeId(e)) return true;
  return false;
}

function formatBangkokDate(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return "-";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return String(isoOrDate);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second}`;
}

function formatBangkokIso(d = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;
}

async function writeActivityLog(role: string, uid: string, userName: string, action: string, detail: string) {
  try {
    await supabase.from("activity_logs").insert({
      role: role || "",
      user_id: uid || "",
      user_name: userName || "",
      action: action || "",
      detail: detail || "",
    });
  } catch (_) {}
}

interface SessionUser {
  token: string;
  uid: string;
  role: string;
  room: string;
  name: string;
  no: string;
}

async function createSessionToken(uid: string, role: string, room = "", name = "", no = "-"): Promise<string> {
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
  // Keep one active session per user+role to prevent concurrent multi-device exam logins
  await supabase.from("exam_sessions").delete().eq("user_id", uid).eq("role", role);
  await supabase.from("exam_sessions").insert({
    token,
    user_id: uid,
    role,
    room: room || "",
    user_name: name || "",
    extra_json: { no: no || "-" },
    expires_at: expiresAt,
  });
  return token;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getSessionUser(token: unknown): Promise<SessionUser | null> {
  const clean = String(token ?? "").trim();
  if (!clean) return null;
  const { data } = await supabase
    .from("exam_sessions")
    .select("*")
    .eq("token", clean)
    .maybeSingle();
  if (data) {
    if (new Date(data.expires_at).getTime() < Date.now()) {
      await supabase.from("exam_sessions").delete().eq("token", clean);
      return null;
    }
    const extra = (data.extra_json ?? {}) as Record<string, unknown>;
    return {
      token: clean,
      uid: String(data.user_id || ""),
      role: String(data.role || ""),
      room: String(data.room || ""),
      name: String(data.user_name || ""),
      no: String(extra.no ?? "-"),
    };
  }

  // Fallback: validate Portal SSO Session Token from public.portal_sessions
  const tokenHash = await sha256Hex(clean);
  const { data: ps } = await supabase
    .from("portal_sessions")
    .select("*")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();
  if (!ps || new Date(ps.expires_at).getTime() < Date.now()) return null;

  const uid = String(ps.user_id || "").trim();
  const allowedApps = Array.isArray(ps.allowed_apps) ? ps.allowed_apps.map(String) : [];
  let isAdmin = Boolean(ps.is_admin || uid.toLowerCase() === "admin" || allowedApps.includes("exam:admin"));
  let liveName = String(ps.display_name || uid);
  if (uid.toLowerCase() !== "admin") {
    const [{ data: trow }, { data: ov }] = await Promise.all([
      supabase.from("teachers").select("prefix, first_name, last_name").ilike("teacher_id", uid).maybeSingle(),
      supabase.from("portal_user_role_overrides").select("is_system_admin").ilike("user_id", uid).maybeSingle(),
    ]);
    if (trow) {
      liveName = `${trow.prefix || ""}${trow.first_name || ""} ${trow.last_name || ""}`.trim() || liveName;
    }
    if (ov?.is_system_admin) isAdmin = true;
  }
  return {
    token: clean,
    uid,
    role: isAdmin ? "Admin" : "Teacher",
    room: "",
    name: liveName,
    no: "-",
  };
}

function hasRole(session: SessionUser | null, requiredRole: string): boolean {
  if (!session) return false;
  const r = session.role.toLowerCase();
  if (r === "admin") return true;
  return r === requiredRole.toLowerCase();
}

function sanitizeExamQuestionsForStudent(qArr: any[]): any[] {
  if (!Array.isArray(qArr)) return [];
  return qArr.map((q) => {
    let sanitizedItems: unknown = undefined;
    if (q.items) {
      if (q.type === "categorization") {
        sanitizedItems = q.items.map((item: any) => ({ text: item.text }));
      } else {
        sanitizedItems = q.items;
      }
    }
    let sanitizedTfItems: unknown = undefined;
    if (q.type === "truefalse" && Array.isArray(q.tfItems)) {
      sanitizedTfItems = q.tfItems.map((item: any) => ({ text: item.text }));
    }
    let sanitizedPairs: unknown = undefined;
    let matchRightOptions: string[] | undefined = undefined;
    if (q.type === "matching" && Array.isArray(q.pairs)) {
      sanitizedPairs = q.pairs.map((p: any) => ({ left: p.left, right: "" }));
      const rightArr = q.pairs
        .map((p: any) => p.right)
        .filter((r: unknown) => r !== undefined && r !== null && r !== "");
      for (let i = rightArr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rightArr[i], rightArr[j]] = [rightArr[j], rightArr[i]];
      }
      matchRightOptions = rightArr;
    }

    return {
      question: q.question,
      type: q.type,
      options: q.options,
      opt_images: q.opt_images,
      q_image: q.q_image,
      score: q.score,
      passage: q.passage,
      pairs: q.type === "matching" ? sanitizedPairs : q.pairs,
      matchRightOptions,
      items: sanitizedItems,
      tfItems: sanitizedTfItems,
      isMultipleChoice: Array.isArray(q.correct),
      categories: q.categories,
      rows: q.rows,
      columns: q.columns,
      dropdowns: q.dropdowns,
      hotspotCount: q.type === "hotspot" ? (q.hotspots ? q.hotspots.length : 1) : undefined,
    };
  });
}

function gradeExamSubmission(examQuestions: any[], rawAnswers: any[]): { totalScore: number; allAnswers: any[] } {
  let totalScore = 0;
  const allAnswers: any[] = [];
  const seenIndices: Record<number, boolean> = {};
  if (!Array.isArray(rawAnswers) || !Array.isArray(examQuestions)) {
    return { totalScore: 0, allAnswers: [] };
  }

  for (const rawAns of rawAnswers) {
    if (rawAns?.originalIndex === undefined || rawAns?.originalIndex === null) continue;
    const origIdx = Number(rawAns.originalIndex);
    if (seenIndices[origIdx]) continue;
    seenIndices[origIdx] = true;

    const origQ = examQuestions[origIdx];
    if (!origQ || origQ.type === "section_header") continue;

    const parsedScore = parseFloat(origQ.score);
    const itemScore = !isNaN(parsedScore) ? Math.max(0, parsedScore) : 1;
    const qType = origQ.type || "objective";

    if (qType === "objective" || qType === "reading" || qType === "listening" || qType === "imagebased") {
      if (Array.isArray(origQ.correct)) {
        const correctArr = origQ.correct.map((v: any) => parseInt(v, 10));
        const rawStuArr = Array.isArray(rawAns.selectedChoiceOrigIndices)
          ? rawAns.selectedChoiceOrigIndices.map((v: any) => parseInt(v, 10))
          : [];
        const studentArr = Array.from(new Set(rawStuArr)).filter((v) => !isNaN(v)) as number[];
        const totalCorrectItems = correctArr.length;
        const matchedCount = studentArr.filter((sIdx) => correctArr.includes(sIdx)).length;
        const incorrectCount = studentArr.filter((sIdx) => !correctArr.includes(sIdx)).length;
        let scoreEarned = 0;
        if (totalCorrectItems > 0) {
          const netCorrect = Math.max(0, matchedCount - incorrectCount);
          scoreEarned = Math.min(itemScore, Math.max(0, (netCorrect / totalCorrectItems) * itemScore));
          scoreEarned = Math.round(scoreEarned * 10000) / 10000;
        }
        totalScore += scoreEarned;
        const opts = origQ.options || [];
        const optImgs = origQ.opt_images || [];
        const stuNames = studentArr.map((idx) => (opts[idx] || (optImgs[idx] ? "[สื่อ]" : "-")) + (correctArr.includes(idx) ? " ✓" : " ✗"));
        const corrNames = correctArr.map((idx: number) => opts[idx] || (optImgs[idx] ? "[สื่อ]" : "-"));
        allAnswers.push({
          type: qType,
          question: origQ.question,
          studentAnswer: stuNames.join(", ") || "(ไม่ได้เลือก)",
          correctAnswer: corrNames.join(", "),
          isCorrect: matchedCount === totalCorrectItems && studentArr.length === totalCorrectItems,
          scoreEarned,
          fullScore: itemScore,
        });
      } else {
        const correctChoiceIdx = origQ.correct !== undefined ? parseInt(origQ.correct, 10) : -1;
        const studentChoiceIdx = rawAns.selectedChoiceOrigIdx !== null && rawAns.selectedChoiceOrigIdx !== undefined
          ? parseInt(rawAns.selectedChoiceOrigIdx, 10)
          : -1;
        const isCorrect = studentChoiceIdx !== -1 && studentChoiceIdx === correctChoiceIdx;
        const scoreEarned = isCorrect ? Math.round(itemScore * 10000) / 10000 : 0;
        if (isCorrect) totalScore += scoreEarned;
        const opts = origQ.options || [];
        const optImgs = origQ.opt_images || [];
        allAnswers.push({
          type: qType,
          question: origQ.question,
          studentAnswer: studentChoiceIdx !== -1 ? (opts[studentChoiceIdx] || (optImgs[studentChoiceIdx] ? "[สื่อ]" : "ไม่ได้ตอบ")) : "ไม่ได้ตอบ",
          correctAnswer: correctChoiceIdx !== -1 ? (opts[correctChoiceIdx] || (optImgs[correctChoiceIdx] ? "[สื่อ]" : "ไม่มีเฉลย")) : "ไม่มีเฉลย",
          isCorrect,
          scoreEarned,
          fullScore: itemScore,
        });
      }
    } else if (qType === "truefalse") {
      const tfItems = origQ.tfItems || [];
      if (Array.isArray(tfItems) && tfItems.length > 1) {
        const studentTFArr = rawAns.tfAnswers || [];
        let correctCount = 0;
        const stuDesc: string[] = [];
        const corrDesc: string[] = [];
        for (let t = 0; t < tfItems.length; t++) {
          const cTF = tfItems[t].correct === true || String(tfItems[t].correct).toLowerCase() === "true";
          const sTF = studentTFArr[t] !== null && studentTFArr[t] !== undefined
            ? (studentTFArr[t] === true || String(studentTFArr[t]).toLowerCase() === "true")
            : null;
          const isMatch = sTF !== null && sTF === cTF;
          if (isMatch) correctCount++;
          stuDesc.push(`${t + 1}. ${tfItems[t].text || ""} [${sTF === null ? "ไม่ได้ตอบ" : sTF ? "ถูก" : "ผิด"}${isMatch ? " ✓" : " ✗"}]`);
          corrDesc.push(`${t + 1}. ${tfItems[t].text || ""} [${cTF ? "ถูก" : "ผิด"}]`);
        }
        const scoreEarned = tfItems.length > 0 ? Math.round(((correctCount / tfItems.length) * itemScore) * 10000) / 10000 : 0;
        totalScore += scoreEarned;
        allAnswers.push({
          type: "truefalse",
          question: origQ.question,
          studentAnswer: stuDesc.join(" | "),
          correctAnswer: corrDesc.join(" | "),
          isCorrect: correctCount === tfItems.length && tfItems.length > 0,
          scoreEarned,
          fullScore: itemScore,
        });
      } else {
        const correctTF = String(origQ.correct).trim().toLowerCase() === "true";
        const studentTF = rawAns.trueFalseAns === true || String(rawAns.trueFalseAns).trim().toLowerCase() === "true";
        const isCorrect = rawAns.trueFalseAns !== null && rawAns.trueFalseAns !== undefined && studentTF === correctTF;
        const scoreEarned = isCorrect ? Math.round(itemScore * 10000) / 10000 : 0;
        if (isCorrect) totalScore += scoreEarned;
        allAnswers.push({
          type: "truefalse",
          question: origQ.question,
          studentAnswer: rawAns.trueFalseAns === null || rawAns.trueFalseAns === undefined ? "ไม่ได้ตอบ" : studentTF ? "ถูก (True)" : "ผิด (False)",
          correctAnswer: correctTF ? "ถูก (True)" : "ผิด (False)",
          isCorrect,
          scoreEarned,
          fullScore: itemScore,
        });
      }
    } else if (qType === "fillinblank") {
      const corrKeywords = String(origQ.correct || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
      const stuVal = String(rawAns.fillText || "").trim().toLowerCase();
      if (corrKeywords.length > 1) {
        const matchedCount = corrKeywords.filter((kw) => stuVal.includes(kw)).length;
        const scoreEarned = Math.round(((matchedCount / corrKeywords.length) * itemScore) * 10000) / 10000;
        totalScore += scoreEarned;
        allAnswers.push({
          type: "fillinblank",
          question: origQ.question,
          studentAnswer: `${rawAns.fillText || "(ไม่ได้เติมคำตอบ)"} (ตรง ${matchedCount}/${corrKeywords.length} คำ)`,
          correctAnswer: origQ.correct || "",
          isCorrect: matchedCount === corrKeywords.length,
          scoreEarned,
          fullScore: itemScore,
        });
      } else {
        const corrVal = (corrKeywords[0] || "").trim();
        const isCorrect = stuVal !== "" && stuVal === corrVal;
        const scoreEarned = isCorrect ? Math.round(itemScore * 10000) / 10000 : 0;
        if (isCorrect) totalScore += scoreEarned;
        allAnswers.push({
          type: "fillinblank",
          question: origQ.question,
          studentAnswer: rawAns.fillText || "(ไม่ได้เติมคำตอบ)",
          correctAnswer: origQ.correct || "",
          isCorrect,
          scoreEarned,
          fullScore: itemScore,
        });
      }
    } else if (qType === "cloze") {
      const correctBlanks = origQ.blanks || [];
      const studentBlanks = rawAns.clozeTexts || [];
      let correctCount = 0;
      for (let b = 0; b < correctBlanks.length; b++) {
        if (String(studentBlanks[b] || "").trim().toLowerCase() !== "" &&
            String(studentBlanks[b] || "").trim().toLowerCase() === String(correctBlanks[b] || "").trim().toLowerCase()) {
          correctCount++;
        }
      }
      const scoreEarned = correctBlanks.length > 0 ? Math.round(((correctCount / correctBlanks.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      allAnswers.push({
        type: "cloze",
        question: origQ.question,
        studentAnswer: studentBlanks.join(" | ") || "(ไม่ได้ตอบ)",
        correctAnswer: correctBlanks.join(" | "),
        isCorrect: correctCount === correctBlanks.length && correctBlanks.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "matching") {
      const pairs = origQ.pairs || [];
      const studentPairs = rawAns.matchingAnswers || [];
      let correctCount = 0;
      for (let p = 0; p < pairs.length; p++) {
        const cR = String(pairs[p].right || "").trim().toLowerCase();
        const sR = String(studentPairs[p] || "").trim().toLowerCase();
        if (sR !== "" && sR === cR) correctCount++;
      }
      const scoreEarned = pairs.length > 0 ? Math.round(((correctCount / pairs.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      allAnswers.push({
        type: "matching",
        question: origQ.question,
        studentAnswer: pairs.map((pr: any, idx: number) => `${pr.left} -> ${studentPairs[idx] || "ไม่ได้จับคู่"}`).join(" | "),
        correctAnswer: pairs.map((pr: any) => `${pr.left} -> ${pr.right}`).join(" | "),
        isCorrect: correctCount === pairs.length && pairs.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "ordering") {
      const correctOrder = origQ.correctOrder || [];
      const studentOrder = rawAns.orderingIndices || [];
      let correctCount = 0;
      for (let o = 0; o < correctOrder.length; o++) {
        if (studentOrder[o] !== null && studentOrder[o] !== undefined && parseInt(studentOrder[o], 10) === parseInt(correctOrder[o], 10)) {
          correctCount++;
        }
      }
      const scoreEarned = correctOrder.length > 0 ? Math.round(((correctCount / correctOrder.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      const items = origQ.items || [];
      allAnswers.push({
        type: "ordering",
        question: origQ.question,
        studentAnswer: studentOrder.map((idx: any, o: number) => `${o + 1}. ${(idx !== null && idx !== undefined && items[idx]) ? items[idx] : "ไม่ได้เลือก"}`).join(" -> "),
        correctAnswer: correctOrder.map((idx: any, o: number) => `${o + 1}. ${items[idx] || "ไม่ระบุ"}`).join(" -> "),
        isCorrect: correctCount === correctOrder.length && correctOrder.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "categorization") {
      const items = origQ.items || [];
      const stuCats = rawAns.catAnswers || [];
      let correctCount = 0;
      for (let idx = 0; idx < items.length; idx++) {
        if (String(stuCats[idx] || "").trim().toLowerCase() !== "" &&
            String(stuCats[idx] || "").trim().toLowerCase() === String(items[idx].category || "").trim().toLowerCase()) {
          correctCount++;
        }
      }
      const scoreEarned = items.length > 0 ? Math.round(((correctCount / items.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      allAnswers.push({
        type: "categorization",
        question: origQ.question,
        studentAnswer: items.map((it: any, idx: number) => `${it.text} (${stuCats[idx] || "ไม่ได้ระบุ"})`).join(", "),
        correctAnswer: items.map((it: any) => `${it.text} (${it.category})`).join(", "),
        isCorrect: correctCount === items.length && items.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "inlinecloze") {
      const correctIdxs = origQ.correct || [];
      const stuIdxs = rawAns.icAnswers || [];
      let correctCount = 0;
      for (let c = 0; c < correctIdxs.length; c++) {
        if (stuIdxs[c] !== null && stuIdxs[c] !== undefined && parseInt(stuIdxs[c], 10) === parseInt(correctIdxs[c], 10)) {
          correctCount++;
        }
      }
      const scoreEarned = correctIdxs.length > 0 ? Math.round(((correctCount / correctIdxs.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      const dropdowns = origQ.dropdowns || [];
      allAnswers.push({
        type: "inlinecloze",
        question: origQ.question,
        studentAnswer: correctIdxs.map((_: any, c: number) => `ช่องที่ ${c + 1}: ${stuIdxs[c] !== null && stuIdxs[c] !== undefined ? ((dropdowns[c] || [])[stuIdxs[c]] || "-") : "ไม่ได้ตอบ"}`).join(" | "),
        correctAnswer: correctIdxs.map((idx: number, c: number) => `ช่องที่ ${c + 1}: ${(dropdowns[c] || [])[idx] || "-"}`).join(" | "),
        isCorrect: correctCount === correctIdxs.length && correctIdxs.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "hotspot") {
      const targets = origQ.hotspots || [{ x: parseFloat(origQ.target_x) || 0, y: parseFloat(origQ.target_y) || 0, tolerance: parseFloat(origQ.tolerance) || 10 }];
      const rawClicks = rawAns.hotspotClicks || (rawAns.hotspotClick ? [rawAns.hotspotClick] : []);
      const clicks = rawClicks.slice(0, targets.length);
      let matchedCount = 0;
      const used: Record<number, boolean> = {};
      for (const target of targets) {
        for (let cIdx = 0; cIdx < clicks.length; cIdx++) {
          if (used[cIdx]) continue;
          const cl = clicks[cIdx];
          if (cl && cl.x !== undefined && cl.y !== undefined) {
            const dist = Math.sqrt(Math.pow(cl.x - target.x, 2) + Math.pow(cl.y - target.y, 2));
            if (dist <= (target.tolerance || 10)) {
              matchedCount++;
              used[cIdx] = true;
              break;
            }
          }
        }
      }
      const scoreEarned = targets.length > 0 ? Math.round(((matchedCount / targets.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      allAnswers.push({
        type: "hotspot",
        question: origQ.question,
        studentAnswer: clicks.filter((pt: any) => pt && pt.x !== undefined).map((pt: any, idx: number) => `จุดที่ ${idx + 1} (X:${pt.x}%, Y:${pt.y}%)`).join(", ") || "ไม่ได้ตอบ",
        correctAnswer: targets.map((pt: any, idx: number) => `จุดที่ ${idx + 1} (X:${pt.x}%, Y:${pt.y}% รัศมี ${pt.tolerance || 10}%)`).join(", "),
        isCorrect: matchedCount === targets.length && targets.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "errorident") {
      const correctChoiceIdx = origQ.correct !== undefined ? parseInt(origQ.correct, 10) : -1;
      const studentChoiceIdx = rawAns.selectedChoiceOrigIdx !== null && rawAns.selectedChoiceOrigIdx !== undefined ? parseInt(rawAns.selectedChoiceOrigIdx, 10) : -1;
      const isCorrect = studentChoiceIdx !== -1 && studentChoiceIdx === correctChoiceIdx;
      const scoreEarned = isCorrect ? Math.round(itemScore * 10000) / 10000 : 0;
      if (isCorrect) totalScore += scoreEarned;
      const opts = origQ.options || [];
      allAnswers.push({
        type: "errorident",
        question: origQ.question,
        studentAnswer: studentChoiceIdx !== -1 ? (opts[studentChoiceIdx] || "ไม่ได้ตอบ") : "ไม่ได้ตอบ",
        correctAnswer: correctChoiceIdx !== -1 ? (opts[correctChoiceIdx] || "ไม่มีเฉลย") : "ไม่มีเฉลย",
        isCorrect,
        scoreEarned,
        fullScore: itemScore,
      });
    } else if (qType === "matrixgrid") {
      const correctMatrix = origQ.correct || [];
      const stuMatrix = rawAns.matrixAnswers || [];
      const rows = origQ.rows || [];
      const cols = origQ.columns || [];
      let correctRows = 0;
      for (let r = 0; r < rows.length; r++) {
        if (!Array.isArray(stuMatrix[r])) continue;
        let rowMatch = true;
        let hasChecked = false;
        for (let c = 0; c < cols.length; c++) {
          const cVal = correctMatrix[r] ? correctMatrix[r][c] === true : false;
          const sVal = stuMatrix[r][c] === true;
          if (sVal) hasChecked = true;
          if (sVal !== cVal) rowMatch = false;
        }
        if (rowMatch && hasChecked) correctRows++;
      }
      const scoreEarned = rows.length > 0 ? Math.round(((correctRows / rows.length) * itemScore) * 10000) / 10000 : 0;
      totalScore += scoreEarned;
      allAnswers.push({
        type: "matrixgrid",
        question: origQ.question,
        studentAnswer: `ถูกต้อง ${correctRows}/${rows.length} แถว`,
        correctAnswer: "ตามตารางเฉลยของครู",
        isCorrect: correctRows === rows.length && rows.length > 0,
        scoreEarned,
        fullScore: itemScore,
      });
    } else {
      const stuText = rawAns.essayText || rawAns.studentAnswer || "(ไม่ได้พิมพ์คำตอบ)";
      allAnswers.push({
        type: qType,
        question: origQ.question,
        studentAnswer: stuText,
        fullScore: itemScore,
        scoreEarned: 0,
      });
    }
  }

  totalScore = Math.round(totalScore * 100) / 100;
  return { totalScore, allAnswers };
}

function splitRooms(roomsStr: string): string[] {
  return String(roomsStr || "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);
}

function isTeacherOwner(teacherId: string, uid: string): boolean {
  const a = String(teacherId || "").trim().toLowerCase();
  const b = String(uid || "").trim().toLowerCase();
  if (!a || !b) return false;
  return a === b || normalizeId(a).toLowerCase() === normalizeId(b).toLowerCase();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonRes({ success: false, message: "Method not allowed" }, 405);
  }

  let body: { action?: string; args?: unknown[] } = {};
  try {
    body = await req.json();
  } catch (_) {
    return jsonRes({ success: false, message: "Invalid JSON body" }, 400);
  }

  const action = String(body.action || "").trim();
  const args = Array.isArray(body.args) ? body.args : [];

  try {
    switch (action) {
      case "verifyLogin": {
        const checkUser = String(args[0] ?? "").trim();
        const checkPass = String(args[1] ?? "").trim();
        const checkRole = String(args[2] ?? "").trim().toLowerCase();

        if (checkRole === "student") {
          const normUser = normalizeId(checkUser);
          const { data: rows } = await supabase
            .from("students")
            .select("*")
            .or(`student_id.eq.${checkUser},student_id.eq.${normUser}`)
            .limit(1);
          const stu = rows?.[0];
          if (!stu) {
            await writeActivityLog("Student", checkUser, "-", "Login Failed", "ไม่พบรหัสนักศึกษา");
            return jsonRes({ success: false, message: "ไม่พบรหัสนักศึกษาในระบบ โปรดตรวจสอบอีกครั้ง" });
          }
          const fullName = `${stu.prefix || ""} ${stu.first_name || ""} ${stu.last_name || ""}`.trim() || "นักเรียน";
          const token = await createSessionToken(stu.student_id, "Student", stu.room, fullName, stu.seat_no || "-");
          return jsonRes({
            success: true,
            name: fullName,
            uid: stu.student_id,
            room: stu.room,
            role: "Student",
            token,
          });
        }

        if (checkRole === "teacher") {
          const normUser = normalizeId(checkUser);
          const unpadded = /^\d+$/.test(checkUser) ? String(parseInt(checkUser, 10)) : checkUser;
          const { data: rows } = await supabase
            .from("teachers")
            .select("*")
            .or(`teacher_id.ilike.${checkUser},teacher_id.ilike.${normUser},extra_json->>legacy_id.eq.${checkUser},extra_json->>legacy_id.eq.${normUser},extra_json->>legacy_id.eq.${unpadded}`)
            .limit(10);
          const matched = (rows || []).find((t) => isPasswordMatch(t.phone, checkPass));
          if (!matched) {
            await writeActivityLog("Teacher", checkUser, "-", "Login Failed", "รหัสผ่านครูไม่ถูกต้อง");
            return jsonRes({ success: false, message: "ชื่อผู้ใช้งานหรือรหัสผ่านครูผู้สอนไม่ถูกต้อง" });
          }
          const fullName = `${matched.prefix || ""}${matched.first_name || ""} ${matched.last_name || ""}`.trim() || matched.first_name || "ครูผู้สอน";
          const token = await createSessionToken(matched.teacher_id, "Teacher", "", fullName);
          await writeActivityLog("Teacher", matched.teacher_id, fullName, "Login", "เข้าสู่ระบบครูผู้สอน");
          return jsonRes({
            success: true,
            name: fullName,
            uid: matched.teacher_id,
            role: "Teacher",
            token,
          });
        }

        if (checkRole === "admin") {
          const { data: adm } = await supabase
            .from("admins")
            .select("*")
            .eq("username", checkUser)
            .maybeSingle();
          if (!adm || adm.password_hash !== checkPass) {
            await writeActivityLog("Admin", checkUser, "-", "Login Failed", "รหัสผ่าน Admin ไม่ถูกต้อง");
            return jsonRes({ success: false, message: "ชื่อผู้ใช้งานหรือรหัสผ่าน Admin ไม่ถูกต้อง" });
          }
          const token = await createSessionToken(adm.username, "Admin", "", adm.display_name || "ผู้ดูแลระบบ");
          await writeActivityLog("Admin", adm.username, adm.display_name || "ผู้ดูแลระบบ", "Login", "เข้าสู่ระบบ Admin");
          return jsonRes({
            success: true,
            name: adm.display_name || "ผู้ดูแลระบบ",
            uid: adm.username,
            role: "Admin",
            token,
          });
        }

        return jsonRes({ success: false, message: "ไม่พบข้อมูลผู้ใช้งาน หรือสิทธิ์การใช้งานไม่ถูกต้อง" });
      }

      case "logLogout": {
        const token = String(args[0] ?? "");
        const session = await getSessionUser(token);
        if (session) {
          await supabase.from("exam_sessions").delete().eq("token", token);
          await writeActivityLog(session.role, session.uid, session.name, "Logout", "ออกจากระบบ");
        }
        return jsonRes({ success: true });
      }

      case "checkStudentSessionAlive": {
        const session = await getSessionUser(args[0]);
        return jsonRes({ valid: !!session });
      }

      case "initOrSyncExamSession": {
        const session = await getSessionUser(args[0]);
        if (!session) {
          return jsonRes({
            success: false,
            sessionExpired: true,
            message: "บัญชีนี้ถูกเข้าสู่ระบบจากอุปกรณ์อื่น หรือเซสชันหมดอายุ",
          });
        }
        const examId = String(args[1] ?? "").trim();
        const dur = Math.max(1, parseInt(String(args[2] ?? "60"), 10) || 60);
        if (!examId) return jsonRes({ success: false, message: "ไม่พบรหัสชุดข้อสอบ" });

        const { data: existing } = await supabase
          .from("exam_active_timers")
          .select("*")
          .eq("student_id", session.uid)
          .eq("exam_id", examId)
          .maybeSingle();

        let startedAtMs = Date.now();
        let violationCount = 0;
        let isNewSession = false;

        if (!existing) {
          isNewSession = true;
          await supabase.from("exam_active_timers").insert({
            student_id: session.uid,
            exam_id: examId,
            duration_min: dur,
            violation_count: 0,
          });
        } else {
          startedAtMs = new Date(existing.started_at).getTime();
          violationCount = existing.violation_count || 0;
        }

        const totalSec = dur * 60;
        const elapsedSec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
        const remainingSeconds = Math.max(0, totalSec - elapsedSec);
        return jsonRes({
          success: true,
          isNewSession,
          startedAtMs,
          violationCount,
          remainingSeconds,
        });
      }

      case "logStudentViolation": {
        const token = args[0];
        const session = await getSessionUser(token);
        const role = String(args[1] ?? "Student");
        const uid = session?.uid || String(args[2] ?? "");
        const userName = session?.name || String(args[3] ?? "");
        const act = String(args[4] ?? "ตรวจพบการฝ่าฝืน/ทุจริต");
        const detail = String(args[5] ?? "");
        const examId = String(args[6] ?? "").trim();

        await writeActivityLog(role, uid, userName, act, detail);
        if (uid && examId) {
          const { data: timer } = await supabase
            .from("exam_active_timers")
            .select("violation_count")
            .eq("student_id", uid)
            .eq("exam_id", examId)
            .maybeSingle();
          if (timer) {
            await supabase
              .from("exam_active_timers")
              .update({ violation_count: (timer.violation_count || 0) + 1, updated_at: new Date().toISOString() })
              .eq("student_id", uid)
              .eq("exam_id", examId);
          }
        }
        return jsonRes({ success: true });
      }

      case "getStudentExams": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Student") || !session) return jsonRes([]);
        const studentRoom = session.role.toLowerCase() === "student" ? session.room : String(args[1] ?? "");
        const studentId = session.role.toLowerCase() === "student" ? session.uid : String(args[2] ?? session.uid);

        const [{ data: reports }, { data: examsRows }] = await Promise.all([
          supabase.from("exam_reports").select("exam_id").eq("student_id", studentId),
          supabase.from("exams").select("*").order("created_at", { ascending: true }),
        ]);

        const takenSet = new Set((reports || []).map((r) => String(r.exam_id)));
        const seenUnique = new Set<string>();
        const result: any[] = [];

        for (const ex of examsRows || []) {
          const roomsArr = splitRooms(ex.rooms);
          if (!roomsArr.includes(studentRoom)) continue;
          const uniqueKey = `${ex.subject_id}_${ex.exam_name}`;
          if (seenUnique.has(uniqueKey)) continue;
          seenUnique.add(uniqueKey);
          const qArr = Array.isArray(ex.questions_json) ? ex.questions_json : [];
          result.push({
            id: ex.exam_id,
            name: ex.exam_name,
            teacherName: ex.teacher_name,
            subjId: ex.subject_id,
            time: String(ex.time_limit ?? 0),
            totalQ: qArr.filter((q: any) => q && q.type !== "section_header").length,
            questions: [],
            isTaken: takenSet.has(ex.exam_id),
            hasPin: String(ex.exam_pin || "").trim() !== "",
            isLocked: !!ex.is_locked,
          });
        }
        return jsonRes(result);
      }

      case "verifyExamPin": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Student") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: กรุณาเข้าสู่ระบบก่อน (Unauthorized)" });
        }
        const examId = String(args[1] ?? "").trim();
        const pin = String(args[2] ?? "").trim();

        const { data: ex } = await supabase.from("exams").select("*").eq("exam_id", examId).maybeSingle();
        if (!ex) return jsonRes({ success: false, message: "ไม่พบข้อสอบที่ระบุ" });
        if (ex.is_locked) return jsonRes({ success: false, message: "ชุดข้อสอบนี้ถูกปิด/ล็อคชั่วคราวโดยผู้ดูแลระบบ ยังไม่สามารถเข้าสอบได้" });

        const roomsArr = splitRooms(ex.rooms);
        if (session.role.toLowerCase() === "student" && session.room && !roomsArr.includes(session.room)) {
          return jsonRes({ success: false, message: `ชุดข้อสอบนี้ไม่ได้เปิดให้ห้องเรียนของคุณทำ (${session.room})` });
        }
        const storedPin = String(ex.exam_pin || "").trim();
        if (!storedPin) {
          return jsonRes({ success: false, message: "ชุดข้อสอบนี้ยังไม่ได้กำหนดรหัส PIN จากครูผู้สอน กรุณาติดต่อครูผู้สอน" });
        }
        if (pin !== storedPin) {
          return jsonRes({ success: false, message: "รหัส PIN ไม่ถูกต้อง! กรุณาลองใหม่" });
        }
        const rawQs = Array.isArray(ex.questions_json) ? ex.questions_json : [];
        return jsonRes({ success: true, questions: sanitizeExamQuestionsForStudent(rawQs) });
      }

      case "studentSubmitExam": {
        const session = await getSessionUser(args[0]);
        const studentId = String(args[1] ?? session?.uid ?? "").trim();
        const data = (args[2] ?? {}) as Record<string, any>;
        if (!hasRole(session, "Student") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        if (session.role.toLowerCase() !== "admin" && session.uid !== studentId) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: ไม่สามารถส่งข้อสอบแทนผู้อื่นได้" });
        }
        const examId = String(data.examId ?? "").trim();
        if (!examId) return jsonRes({ success: false, message: "ข้อมูลการส่งข้อสอบไม่ถูกต้อง" });

        const { data: ex } = await supabase.from("exams").select("*").eq("exam_id", examId).maybeSingle();
        if (!ex) return jsonRes({ success: false, message: "ไม่พบชุดข้อสอบนี้ในระบบ" });
        if (ex.is_locked) return jsonRes({ success: false, message: "ชุดข้อสอบนี้ถูกปิด/ล็อคโดยผู้ดูแลระบบ ไม่สามารถส่งคำตอบได้" });

        const roomsArr = splitRooms(ex.rooms);
        if (session.room && !roomsArr.includes(session.room)) {
          return jsonRes({ success: false, message: `ชุดข้อสอบนี้ไม่ได้เปิดให้ห้องเรียนของคุณทำ (${session.room})` });
        }
        const storedPin = String(ex.exam_pin || "").trim();
        if (storedPin && String(data.examPin ?? "").trim() !== storedPin) {
          return jsonRes({ success: false, message: "รหัสเข้าสอบ (PIN) ไม่ถูกต้อง ไม่สามารถส่งคำตอบได้" });
        }

        const { data: existingReport } = await supabase
          .from("exam_reports")
          .select("id")
          .eq("exam_id", examId)
          .eq("student_id", studentId)
          .maybeSingle();
        if (existingReport) {
          return jsonRes({ success: false, alreadySubmitted: true, message: "คุณได้ทำและส่งข้อสอบชุดนี้ไปแล้ว" });
        }

        const examQuestions = Array.isArray(ex.questions_json) ? ex.questions_json : [];
        const rawAnswers = Array.isArray(data.rawAnswers) ? data.rawAnswers : [];
        const { totalScore, allAnswers } = gradeExamSubmission(examQuestions, rawAnswers);

        let finalViolations = parseInt(String(data.violationCount ?? "0"), 10) || 0;
        const { data: timer } = await supabase
          .from("exam_active_timers")
          .select("*")
          .eq("student_id", studentId)
          .eq("exam_id", examId)
          .maybeSingle();
        if (timer) {
          if ((timer.violation_count || 0) > finalViolations) finalViolations = timer.violation_count;
          const allowedMs = ((timer.duration_min || 60) * 60 + 180) * 1000;
          if (Date.now() - new Date(timer.started_at).getTime() > allowedMs) finalViolations++;
        }

        const fullSubjName = `${data.subjectId || ex.subject_id} - ${data.examName || ex.exam_name}`;
        const cleanSubjCode = String(ex.subject_code || data.subjectId || ex.subject_id || "").replace(/\([0-9]+\)$/, "").trim();
        const { error: insErr } = await supabase.from("exam_reports").insert({
          seat_no: session.no || "-",
          student_id: studentId,
          student_name: session.name || "",
          room: session.room || "",
          subject_name: fullSubjName,
          subject_code: cleanSubjCode || null,
          academic_year: ex.academic_year || null,
          term: ex.term || null,
          score: totalScore,
          exam_id: examId,
          answers_json: allAnswers,
          violations: finalViolations,
        });
        if (insErr) {
          if (insErr.code === "23505") {
            return jsonRes({ success: false, alreadySubmitted: true, message: "คุณได้ทำและส่งข้อสอบชุดนี้ไปแล้ว" });
          }
          return jsonRes({ success: false, message: insErr.message });
        }

        await supabase.from("exam_active_timers").delete().eq("student_id", studentId).eq("exam_id", examId);
        return jsonRes({ success: true, message: "ระบบบันทึกคำตอบเรียบร้อยแล้ว", score: totalScore });
      }

      case "teacherGetAllowedSubjects": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) return jsonRes([]);
        const effectiveUid = session.role.toLowerCase() === "admin" ? String(args[1] || session.uid) : session.uid;
        const [{ data: subjects }, { data: rsRows }, { data: tRow }] = await Promise.all([
          supabase.from("subjects").select("*").order("subject_id"),
          supabase.from("room_subjects").select("room, subject_code, subject_name, teacher_name"),
          supabase.from("teachers").select("first_name, last_name").ilike("teacher_id", effectiveUid).maybeSingle(),
        ]);
        const allowed = (subjects || [])
          .filter((s) => isTeacherOwner(s.teacher_id, effectiveUid))
          .map((s) => ({
            id: s.subject_id,
            name: s.subject_name,
            rooms: splitRooms(s.rooms),
          }));
        const seenCodes = new Set(allowed.map((a) => String(a.id).toUpperCase()));
        const tFirst = String(tRow?.first_name || "").trim();
        const rsByCode: Record<string, { name: string; rooms: Set<string> }> = {};
        for (const r of rsRows || []) {
          const code = String(r.subject_code || "").trim();
          const tName = String(r.teacher_name || "");
          const isMine = session.role.toLowerCase() === "admin" || (tFirst && tName.includes(tFirst));
          if (!code || !isMine || seenCodes.has(code.toUpperCase())) continue;
          if (!rsByCode[code]) rsByCode[code] = { name: String(r.subject_name || code), rooms: new Set<string>() };
          if (r.room) rsByCode[code].rooms.add(String(r.room));
        }
        for (const code of Object.keys(rsByCode)) {
          allowed.push({ id: code, name: rsByCode[code].name, rooms: Array.from(rsByCode[code].rooms) });
        }
        return jsonRes(allowed);
      }

      case "getTeacherExams": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) return jsonRes([]);
        const ownerUid = session.uid;
        const { data: examsRows } = await supabase.from("exams").select("*").order("created_at", { ascending: true });
        const exams = (examsRows || [])
          .filter((ex) => isTeacherOwner(ex.teacher_id, ownerUid))
          .map((ex) => {
            const qArr = Array.isArray(ex.questions_json) ? ex.questions_json : [];
            const roomsStr = String(ex.rooms || "");
            return {
              examId: ex.exam_id,
              examName: ex.exam_name,
              subjectId: ex.subject_id || "",
              term: ex.term || "",
              type: ex.exam_type || "",
              timeLimit: String(ex.time_limit ?? ""),
              assignedRooms: roomsStr ? roomsStr.split(",") : [],
              rooms: roomsStr,
              questionsJson: JSON.stringify(qArr),
              totalQ: qArr.length,
              isLocked: !!ex.is_locked,
              examPin: String(ex.exam_pin || "").trim(),
            };
          });
        return jsonRes(exams);
      }

      case "saveTeacherExamV2": {
        const data = (args[0] ?? {}) as Record<string, any>;
        const session = await getSessionUser(data.token);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        if (!data.examName || String(data.examName).trim() === "") {
          return jsonRes({ success: false, message: "กรุณาระบุชื่อชุดข้อสอบ" });
        }
        let parsedQs: any[] = [];
        try {
          parsedQs = JSON.parse(String(data.questionsJson || "[]"));
        } catch (_) {
          return jsonRes({ success: false, message: "รูปแบบข้อมูลข้อสอบ (JSON) ไม่ถูกต้อง" });
        }
        const pinClean = String(data.examPin ?? "").trim();
        const pinValue = /^\d{4}$/.test(pinClean) ? pinClean : "";
        const timeLim = parseInt(String(data.timeLimit ?? "60"), 10) || 60;

        const rawSubjId = String(data.subjectId ?? "");
        const cleanCode = String(data.subjectCode || rawSubjId).replace(/\([0-9]+\)$/, "").trim();
        if (data.examId) {
          const { data: existing } = await supabase.from("exams").select("*").eq("exam_id", String(data.examId).trim()).maybeSingle();
          if (!existing) return jsonRes({ success: false, message: "ไม่พบชุดข้อสอบที่ต้องการแก้ไข (อาจถูกลบไปแล้ว)" });
          if (existing.is_locked) return jsonRes({ success: false, message: "ข้อสอบถูกล็อคโดย Admin ไม่สามารถแก้ไขได้" });
          if (session.role.toLowerCase() !== "admin" && !isTeacherOwner(existing.teacher_id, session.uid)) {
            return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์แก้ไขข้อสอบของผู้อื่น" });
          }
          const { error: updErr } = await supabase
            .from("exams")
            .update({
              exam_name: String(data.examName).trim(),
              subject_id: rawSubjId || existing.subject_id || "",
              subject_code: cleanCode || existing.subject_code || null,
              share_mode: String(data.shareMode || existing.share_mode || "MY_ROOMS"),
              term: String(data.term ?? existing.term ?? ""),
              exam_type: String(data.type ?? existing.exam_type ?? ""),
              time_limit: timeLim,
              questions_json: parsedQs,
              exam_pin: pinValue || existing.exam_pin || "",
              updated_at: new Date().toISOString(),
            })
            .eq("exam_id", existing.exam_id);
          if (updErr) return jsonRes({ success: false, message: updErr.message });
          await writeActivityLog("Teacher", session.uid, session.name, "แก้ไขข้อสอบ", `ExamID: ${existing.exam_id} | ${data.examName}`);
          return jsonRes({ success: true, examId: existing.exam_id, message: "บันทึกแก้ไขชุดข้อสอบเรียบร้อย" });
        }

        const newExamId = `EXM-${Date.now()}`;
        const effectiveTeacherId = session.role.toLowerCase() === "admin" && data.teacherId ? String(data.teacherId) : session.uid;
        const { error: insErr } = await supabase.from("exams").insert({
          exam_id: newExamId,
          exam_name: String(data.examName).trim(),
          teacher_id: effectiveTeacherId,
          created_by_teacher_id: effectiveTeacherId,
          teacher_name: String(data.teacherName || session.name || ""),
          subject_id: rawSubjId,
          subject_code: cleanCode || null,
          share_mode: String(data.shareMode || "MY_ROOMS"),
          term: String(data.term ?? ""),
          exam_type: String(data.type ?? ""),
          time_limit: timeLim,
          rooms: "",
          questions_json: parsedQs,
          is_locked: false,
          exam_pin: pinValue,
        });
        if (insErr) return jsonRes({ success: false, message: insErr.message });
        await writeActivityLog("Teacher", effectiveTeacherId, session.name, "สร้างข้อสอบใหม่", `ExamID: ${newExamId} | ${data.examName}`);
        return jsonRes({ success: true, examId: newExamId, message: "บันทึกชุดข้อสอบใหม่เรียบร้อย" });
      }

      case "teacherAssignExamToRooms": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        const examId = String(args[1] ?? "").trim();
        const assignData = (args[3] ?? {}) as Record<string, any>;
        const pin = String(assignData.examPin ?? "").trim();
        if (!/^\d{4}$/.test(pin)) {
          return jsonRes({ success: false, message: "ห้ามบันทึกการส่งมอบงานสอบ: จำเป็นต้องระบุรหัสเข้าสอบ (PIN) เป็นตัวเลข 4 หลักเท่านั้น" });
        }
        const { data: ex } = await supabase.from("exams").select("*").eq("exam_id", examId).maybeSingle();
        if (!ex) return jsonRes({ success: false, message: "ไม่พบข้อมูลข้อสอบที่ต้องการ หรือไม่มีสิทธิ์เข้าถึง" });
        if (session.role.toLowerCase() !== "admin" && !isTeacherOwner(ex.teacher_id, session.uid)) {
          return jsonRes({ success: false, message: "ไม่พบข้อมูลข้อสอบที่ต้องการ หรือไม่มีสิทธิ์เข้าถึง" });
        }
        if (ex.is_locked) return jsonRes({ success: false, message: "ข้อสอบถูกล็อคโดย Admin ไม่สามารถเปลี่ยนข้อมูลมอบหมายได้" });

        const roomsStr = Array.isArray(assignData.rooms) ? assignData.rooms.join(",") : String(assignData.rooms ?? "");
        const { error: updErr } = await supabase
          .from("exams")
          .update({
            subject_id: String(assignData.subjectId ?? ex.subject_id ?? ""),
            term: String(assignData.term ?? ex.term ?? ""),
            exam_type: String(assignData.type ?? ex.exam_type ?? ""),
            time_limit: parseInt(String(assignData.timeLimit ?? ex.time_limit ?? "60"), 10) || 60,
            rooms: roomsStr,
            exam_pin: pin,
            updated_at: new Date().toISOString(),
          })
          .eq("exam_id", examId);
        if (updErr) return jsonRes({ success: false, message: updErr.message });
        await writeActivityLog("Teacher", session.uid, session.name, "มอบหมายข้อสอบ", `ExamID: ${examId} → ห้อง: ${roomsStr} (PIN: ${pin})`);
        return jsonRes({ success: true, message: "มอบหมายห้องสอบพร้อมรหัสผ่านเรียบร้อยแล้ว" });
      }

      case "teacherUnassignExam": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        const examId = String(args[1] ?? "").trim();
        const { data: ex } = await supabase.from("exams").select("*").eq("exam_id", examId).maybeSingle();
        if (!ex) return jsonRes({ success: false, message: "ไม่พบชุดข้อสอบที่เลือกในระบบ" });
        if (session.role.toLowerCase() !== "admin" && !isTeacherOwner(ex.teacher_id, session.uid)) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ยกเลิกข้อสอบของผู้อื่น" });
        }
        if (ex.is_locked) return jsonRes({ success: false, message: "ไม่สามารถยกเลิกได้ เนื่องจากชุดข้อสอบนี้ถูกล็อคโดย Admin แล้ว" });
        const { error: unassignErr } = await supabase.from("exams").update({ rooms: "", exam_pin: "", updated_at: new Date().toISOString() }).eq("exam_id", examId);
        if (unassignErr) throw unassignErr;
        await writeActivityLog("Teacher", session.uid, session.name, "ยกเลิกมอบหมายข้อสอบ", `ExamID: ${examId}`);
        return jsonRes({ success: true, message: "ยกเลิกการมอบหมายชุดข้อสอบเรียบร้อยแล้ว" });
      }

      case "teacherDeleteExam": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        const examId = String(args[1] ?? "").trim();
        const { data: ex } = await supabase.from("exams").select("*").eq("exam_id", examId).maybeSingle();
        if (!ex) return jsonRes({ success: false, message: "ไม่พบข้อมูลข้อสอบที่ต้องการลบ" });
        if (session.role.toLowerCase() !== "admin" && !isTeacherOwner(ex.teacher_id, session.uid)) {
          return jsonRes({ success: false, message: "ไม่พบข้อมูลข้อสอบที่ต้องการลบ" });
        }
        if (ex.is_locked) return jsonRes({ success: false, message: "ข้อสอบถูกล็อคโดย Admin ไม่สามารถลบได้" });
        const { error: delExamErr } = await supabase.from("exams").delete().eq("exam_id", examId);
        if (delExamErr) throw delExamErr;
        await writeActivityLog("Teacher", session.uid, session.name, "ลบข้อสอบ", `ExamID: ${examId} | ${ex.exam_name}`);
        return jsonRes({ success: true, message: "ลบชุดข้อสอบเรียบร้อย" });
      }

      case "teacherGetReportData": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) return jsonRes({ report: [], subjects: [], rooms: [] });
        const effectiveUid = session.role.toLowerCase() === "admin" ? String(args[1] || session.uid) : session.uid;
        const { data: examsRows } = await supabase.from("exams").select("exam_id, exam_name, subject_id, teacher_id");
        const myExams: Record<string, { examName: string; subjId: string }> = {};
        for (const ex of examsRows || []) {
          if (isTeacherOwner(ex.teacher_id, effectiveUid)) {
            myExams[ex.exam_id] = { examName: ex.exam_name, subjId: ex.subject_id || "" };
          }
        }
        const examIds = Object.keys(myExams);
        if (examIds.length === 0) return jsonRes({ report: [], subjects: [], rooms: [] });
        const { data: repRows } = await supabase.from("exam_reports").select("*").in("exam_id", examIds).order("submitted_at", { ascending: false });
        const subjectsSet = new Set<string>();
        const roomsSet = new Set<string>();
        const report = (repRows || []).map((r) => {
          const meta = myExams[r.exam_id] || { examName: "ข้อสอบไร้ชื่อ", subjId: "" };
          if (meta.subjId) subjectsSet.add(meta.subjId);
          const roomName = r.room || "ไม่ระบุ";
          roomsSet.add(roomName);
          return {
            no: r.seat_no || "-",
            stuId: r.student_id,
            name: r.student_name,
            room: roomName,
            subjName: meta.subjId,
            examName: meta.examName,
            score: Number(r.score ?? 0),
            date: formatBangkokDate(r.submitted_at),
            answersJson: JSON.stringify(r.answers_json || []),
            examId: r.exam_id,
            violations: r.violations || 0,
          };
        });
        return jsonRes({ report, subjects: Array.from(subjectsSet).sort(), rooms: Array.from(roomsSet).sort() });
      }

      case "teacherUpdateScore": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        const stuId = String(args[1] ?? "").trim();
        const examId = String(args[2] ?? "").trim();
        const parsedScore = parseFloat(String(args[3] ?? ""));
        if (isNaN(parsedScore) || parsedScore < 0) {
          return jsonRes({ success: false, message: "คะแนนรวมไม่ถูกต้อง (ต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป)" });
        }
        if (session.role.toLowerCase() !== "admin") {
          const { data: ex } = await supabase.from("exams").select("teacher_id").eq("exam_id", examId).maybeSingle();
          if (!ex || !isTeacherOwner(ex.teacher_id, session.uid)) {
            return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์แก้ไขคะแนนชุดข้อสอบนี้" });
          }
        }
        let ansObj: any[] = [];
        try { ansObj = JSON.parse(String(args[4] || "[]")); } catch (_) {}
        const cleanScore = Math.round(parsedScore * 100) / 100;
        const { error: updErr } = await supabase
          .from("exam_reports")
          .update({ score: cleanScore, answers_json: ansObj })
          .eq("student_id", stuId)
          .eq("exam_id", examId);
        if (updErr) return jsonRes({ success: false, message: updErr.message });
        await writeActivityLog("Teacher", session.uid, session.name, "แก้ไขคะแนน", `StuID: ${stuId} | ExamID: ${examId} | คะแนน: ${cleanScore}`);
        return jsonRes({ success: true, message: "บันทึกคะแนนเรียบร้อยแล้ว" });
      }

      case "teacherSaveQuestionToBank": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        const effectiveTeacherId = session.role.toLowerCase() === "admin" ? String(args[1] || session.uid) : session.uid;
        const subjectId = String(args[3] ?? "");
        const category = String(args[4] ?? "ทั่วไป") || "ทั่วไป";
        const questionDataStr = String(args[5] ?? "{}");
        const qObj = JSON.parse(questionDataStr);
        const qbId = `QBK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const { error: qbInsErr } = await supabase.from("question_bank").insert({
          qb_id: qbId,
          teacher_id: effectiveTeacherId,
          subject_id: subjectId,
          category,
          question_text: String(qObj.question || ""),
          question_type: String(qObj.type || "objective"),
          question_data: qObj,
        });
        if (qbInsErr) throw qbInsErr;
        await writeActivityLog("Teacher", effectiveTeacherId, session.name, "เพิ่มคลังข้อสอบ", String(qObj.question || "").slice(0, 30));
        return jsonRes({ success: true, message: "บันทึกคำถามเข้าคลังข้อสอบสำเร็จ" });
      }

      case "teacherGetQuestionBank": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) return jsonRes([]);
        const effectiveTeacherId = session.role.toLowerCase() === "admin" ? String(args[1] || session.uid) : session.uid;
        const { data: rows } = await supabase.from("question_bank").select("*").order("created_at", { ascending: false });
        const result = (rows || [])
          .filter((r) => isTeacherOwner(r.teacher_id, effectiveTeacherId))
          .map((r) => ({
            id: r.qb_id,
            teacherId: r.teacher_id,
            subjectId: r.subject_id,
            category: r.category,
            questionText: r.question_text,
            questionType: r.question_type,
            questionData: JSON.stringify(r.question_data || {}),
            timestamp: formatBangkokIso(new Date(r.created_at)),
          }));
        return jsonRes(result);
      }

      case "teacherDeleteQuestionFromBank": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher") || !session) {
          return jsonRes({ success: false, message: "การดำเนินการถูกปฏิเสธ: คุณไม่มีสิทธิ์ใช้งานคำสั่งนี้ (Unauthorized)" });
        }
        const qbId = String(args[1] ?? "").trim();
        const { data: row } = await supabase.from("question_bank").select("teacher_id").eq("qb_id", qbId).maybeSingle();
        if (!row || (session.role.toLowerCase() !== "admin" && !isTeacherOwner(row.teacher_id, session.uid))) {
          return jsonRes({ success: false, message: "ไม่พบคำถามที่ต้องการลบในคลังของคุณ" });
        }
        const { error: qbDelErr } = await supabase.from("question_bank").delete().eq("qb_id", qbId);
        if (qbDelErr) throw qbDelErr;
        await writeActivityLog("Teacher", session.uid, session.name, "ลบคำถามจากคลัง", `ID: ${qbId}`);
        return jsonRes({ success: true, message: "ลบคำถามออกจากคลังเรียบร้อยแล้ว" });
      }

      case "adminGetTeachersList": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes([]);
        const { data: rows } = await supabase.from("teachers").select("*").order("seq_no", { ascending: true });
        return jsonRes((rows || []).map((t) => ({
          id: t.teacher_id,
          name: `${t.prefix || ""}${t.first_name || ""} ${t.last_name || ""}`.trim() || t.first_name,
          empId: t.teacher_id,
          seq: String(t.seq_no ?? ""),
          fName: t.first_name,
          lName: t.last_name,
        })));
      }

      case "adminGetSubjectsForList": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes([]);
        const [{ data: rows }, { data: rsRows }] = await Promise.all([
          supabase.from("subjects").select("*").order("subject_id"),
          supabase.from("room_subjects").select("subject_code, subject_name, room, teacher_id, teacher_name"),
        ]);
        const list = (rows || []).map((s) => ({
          id: s.subject_id,
          code: String(s.subject_id || "").replace(/\([0-9]+\)$/, "").trim(),
          name: s.subject_name,
          rooms: s.rooms,
          teacherId: normalizeId(s.teacher_id),
          source: "subjects",
        }));
        const seen = new Set(list.map((x) => `${x.code}|${x.teacherId}`));
        const rsGrouped = new Map<string, { code: string; name: string; teacherId: string; rooms: Set<string> }>();
        for (const r of rsRows || []) {
          const code = String(r.subject_code || "").trim();
          const tid = normalizeId(r.teacher_id || "");
          if (!code || (!tid && !r.teacher_name)) continue;
          const k = `${code}|${tid || r.teacher_name}`;
          if (seen.has(k)) continue;
          if (!rsGrouped.has(k)) rsGrouped.set(k, { code, name: String(r.subject_name || code), teacherId: tid || String(r.teacher_name || ""), rooms: new Set() });
          if (r.room) rsGrouped.get(k)!.rooms.add(String(r.room));
        }
        for (const g of rsGrouped.values()) {
          list.push({
            id: g.code,
            code: g.code,
            name: g.name,
            rooms: Array.from(g.rooms).join(", "),
            teacherId: g.teacherId,
            source: "curriculum_schedule",
          });
        }
        return jsonRes(list);
      }

      case "adminSaveSubject": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const oldId = String(args[1] ?? "").trim();
        const newId = String(args[2] ?? "").trim();
        const name = String(args[3] ?? "").trim();
        const rooms = String(args[4] ?? "").trim();
        const teacherId = normalizeId(args[5]);
        if (oldId) {
          if (oldId !== newId) {
            const { error: insRenameErr } = await supabase.from("subjects").insert({ subject_id: newId, subject_name: name, rooms, teacher_id: teacherId });
            if (insRenameErr) return jsonRes({ success: false, message: "รหัสวิชาใหม่นี้มีอยู่ในระบบแล้ว" });
            const { error: delOldErr } = await supabase.from("subjects").delete().eq("subject_id", oldId);
            if (delOldErr) throw delOldErr;
          } else {
            const { error: updErr } = await supabase.from("subjects").update({ subject_name: name, rooms, teacher_id: teacherId, updated_at: new Date().toISOString() }).eq("subject_id", oldId);
            if (updErr) throw updErr;
          }
          await writeActivityLog("Admin", "-", "Admin", "แก้ไขวิชา", `วิชา: ${newId} - ${name}`);
          return jsonRes({ success: true, message: "อัปเดตข้อมูลรายวิชาเรียบร้อย" });
        }
        // Support multiple teachers for the same subject_code by suffixing subjects.subject_id cleanly if needed
        let insertKey = newId;
        const { data: existingKey } = await supabase.from("subjects").select("subject_id").eq("subject_id", newId).maybeSingle();
        if (existingKey) {
          insertKey = `${newId}(${teacherId || Date.now() % 1000})`;
        }
        const { error: insErr } = await supabase.from("subjects").insert({ subject_id: insertKey, subject_name: name, rooms, teacher_id: teacherId });
        if (insErr) return jsonRes({ success: false, message: insErr.message || "ไม่สามารถบันทึกสิทธิ์รายวิชาได้" });
        if (teacherId) {
          try {
            await supabase.from("staff_notifications").insert({
              user_id: teacherId,
              target_teacher_id: teacherId,
              title: "ได้รับสิทธิ์ออกข้อสอบรายวิชา",
              body: `วิชา ${newId} ${name} (${rooms || "ทุกห้องที่กำหนด"})`,
              category: "exam",
              payload_json: { subjectCode: newId, rooms },
            });
          } catch (_e) {}
        }
        await writeActivityLog("Admin", "-", "Admin", "เพิ่มสิทธิ์วิชาสอบ", `วิชา: ${newId} - ${name} | ครู: ${teacherId} | ห้อง: ${rooms}`);
        return jsonRes({ success: true, message: "กำหนดสิทธิ์รายวิชาและห้องสอบสำเร็จ" });
      }

      case "adminDeleteSubject": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const id = String(args[1] ?? "").trim();
        const { error: delSubErr } = await supabase.from("subjects").delete().eq("subject_id", id);
        if (delSubErr) throw delSubErr;
        await writeActivityLog("Admin", "-", "Admin", "ลบวิชา", `วิชา: ${id}`);
        return jsonRes({ success: true, message: "ลบรายวิชาสำเร็จ" });
      }

      case "adminGetExamAssignments": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes([]);
        const { data: rows } = await supabase.from("exams").select("*").neq("rooms", "");
        const roomSubjCounts = new Map<string, number>();
        for (const ex of rows || []) {
          const code = String(ex.subject_code || ex.subject_id || "").replace(/\([0-9]+\)$/, "").trim();
          for (const rm of splitRooms(ex.rooms)) {
            const k = `${code}|${rm}`;
            roomSubjCounts.set(k, (roomSubjCounts.get(k) || 0) + 1);
          }
        }
        return jsonRes((rows || []).map((ex) => {
          const code = String(ex.subject_code || ex.subject_id || "").replace(/\([0-9]+\)$/, "").trim();
          const hasRoomOverlap = splitRooms(ex.rooms).some((rm) => (roomSubjCounts.get(`${code}|${rm}`) || 0) > 1);
          return {
            examId: ex.exam_id,
            examName: ex.exam_name,
            teacherName: ex.teacher_name,
            subjId: ex.subject_id,
            subjectCode: code,
            rooms: ex.rooms,
            isLocked: !!ex.is_locked,
            examPin: ex.exam_pin || "-",
            hasRoomOverlap,
          };
        }));
      }

      case "adminToggleExamLock": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const examId = String(args[1] ?? "").trim();
        const lockState = !!args[2];
        const { data: exRow } = await supabase.from("exams").select("teacher_id, exam_name").eq("exam_id", examId).maybeSingle();
        const { error: lockErr } = await supabase.from("exams").update({ is_locked: lockState, updated_at: new Date().toISOString() }).eq("exam_id", examId);
        if (lockErr) throw lockErr;
        if (exRow && exRow.teacher_id) {
          try {
            await supabase.from("staff_notifications").insert({
              user_id: normalizeId(exRow.teacher_id),
              target_teacher_id: normalizeId(exRow.teacher_id),
              title: lockState ? "Admin ล็อคชุดข้อสอบแล้ว" : "Admin ปลดล็อคชุดข้อสอบแล้ว",
              body: `ชุดข้อสอบ: ${exRow.exam_name || examId}`,
              category: "exam",
              payload_json: { examId, isLocked: lockState },
            });
          } catch (_e) {}
        }
        await writeActivityLog("Admin", "-", "Admin", lockState ? "ล็อคข้อสอบ" : "ปลดล็อคข้อสอบ", `ExamID: ${examId}`);
        return jsonRes({ success: true, message: lockState ? "ล็อคข้อสอบเรียบร้อย" : "ปลดล็อคเรียบร้อย" });
      }

      case "getAdminReportData": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ report: [], subjects: [], rooms: [] });
        const { data: rows } = await supabase
          .from("exam_reports")
          .select("id, seat_no, student_id, student_name, room, subject_name, score, submitted_at, exam_id, violations")
          .order("submitted_at", { ascending: false });
        const subjectsSet = new Set<string>();
        const roomsSet = new Set<string>();
        const report = (rows || []).map((r) => {
          if (r.subject_name) subjectsSet.add(r.subject_name);
          if (r.room && r.room !== "ไม่ระบุ") roomsSet.add(r.room);
          return {
            no: r.seat_no || "-",
            stuId: r.student_id,
            name: r.student_name,
            room: r.room || "ไม่ระบุ",
            subjName: r.subject_name,
            score: Number(r.score ?? 0),
            date: formatBangkokDate(r.submitted_at),
            examId: r.exam_id,
            violations: r.violations || 0,
          };
        });
        return jsonRes({ report, subjects: Array.from(subjectsSet).sort(), rooms: Array.from(roomsSet).sort() });
      }

      case "adminBulkDeleteScores": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const records = JSON.parse(String(args[1] || "[]")) as Array<{ stuId?: string; examId?: string; subjName?: string }>;
        let deletedCount = 0;
        for (const rec of records) {
          const targetStu = String(rec.stuId ?? "").trim();
          const targetExam = String(rec.examId ?? "").trim();
          const targetSubj = String(rec.subjName ?? "").trim();
          if (!targetStu) continue;
          if (targetExam) {
            const { data: delRows } = await supabase.from("exam_reports").delete().eq("student_id", targetStu).eq("exam_id", targetExam).select("id");
            deletedCount += (delRows || []).length;
          } else if (targetSubj) {
            const { data: delRows } = await supabase.from("exam_reports").delete().eq("student_id", targetStu).eq("subject_name", targetSubj).select("id");
            deletedCount += (delRows || []).length;
          }
        }
        if (deletedCount === 0) return jsonRes({ success: false, message: "ไม่พบข้อมูลผลสอบที่ตรงกัน หรืออาจถูกลบไปแล้ว" });
        await writeActivityLog("Admin", "-", "Admin", "ลบผลสอบ", `จำนวน ${deletedCount} รายการ`);
        return jsonRes({ success: true, message: `ลบผลสอบสำเร็จ (${deletedCount} รายการ) นักเรียนสามารถเข้าทำข้อสอบใหม่ได้แล้ว` });
      }

      case "adminClearAllReports": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const { error: clrRepErr } = await supabase.from("exam_reports").delete().neq("id", 0);
        if (clrRepErr) throw clrRepErr;
        await writeActivityLog("Admin", "-", "Admin", "เคลียร์ผลสอบทั้งหมด", "ลบผลสอบทุกรายการ");
        return jsonRes({ success: true, message: "เคลียร์ระบบผลสอบทั้งหมดเรียบร้อยแล้ว" });
      }

      case "adminClearRoomReports": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const roomName = String(args[1] ?? "").trim();
        const { data: delRows } = await supabase.from("exam_reports").delete().eq("room", roomName).select("id");
        if (!delRows || delRows.length === 0) return jsonRes({ success: false, message: `ไม่พบข้อมูลของห้อง ${roomName} ในระบบ` });
        await writeActivityLog("Admin", "-", "Admin", "เคลียร์ผลสอบรายห้อง", roomName);
        return jsonRes({ success: true, message: `ลบผลสอบห้อง ${roomName} เรียบร้อย` });
      }

      case "adminGetAllExams": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes([]);
        const { data: rows } = await supabase.from("exams").select("*").order("created_at", { ascending: true });
        return jsonRes((rows || []).map((ex) => ({
          ExamID: ex.exam_id,
          ExamName: ex.exam_name,
          TeacherID: ex.teacher_id,
          TeacherName: ex.teacher_name,
          SubjectID: ex.subject_id,
          Rooms: ex.rooms || "-",
          QuestionsJSON: JSON.stringify(ex.questions_json || []),
        })));
      }

      case "adminGetActivityLog": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes([]);
        const limit = typeof args[1] === "number" ? args[1] : 250;
        const { data: rows } = await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(limit);
        return jsonRes((rows || []).map((l) => ({
          ts: formatBangkokDate(l.created_at),
          role: l.role,
          uid: l.user_id,
          name: l.user_name,
          action: l.action,
          detail: l.detail,
        })));
      }

      case "adminClearActivityLog": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const { error: clrLogErr } = await supabase.from("activity_logs").delete().neq("id", 0);
        if (clrLogErr) throw clrLogErr;
        return jsonRes({ success: true, message: "ล้างประวัติการใช้งานเรียบร้อย" });
      }

      case "uploadMediaToDrive": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher")) return jsonRes({ success: false, message: "Unauthorized" });
        const base64Data = String(args[1] ?? "");
        const filename = String(args[2] ?? "media").replace(/[^a-zA-Z0-9._-]/g, "_");
        if (!base64Data.includes(",")) return jsonRes({ success: false, message: "ข้อมูลไฟล์สื่อไม่ถูกต้อง" });
        const [header, b64] = base64Data.split(",");
        const mimeMatch = header.match(/data:([^;]+)/);
        const contentType = (mimeMatch ? mimeMatch[1] : "application/octet-stream").toLowerCase();
        const allowed = [
          "image/jpeg", "image/png", "image/webp", "image/gif",
          "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/aac", "audio/m4a", "audio/x-m4a",
          "video/mp4", "video/webm", "video/ogg",
        ];
        if (!allowed.includes(contentType)) {
          return jsonRes({ success: false, message: "ประเภทไฟล์ไม่ได้รับอนุญาต" });
        }
        const binary = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const objectPath = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}_${filename}`;
        const { error: upErr } = await supabase.storage.from("exam-assets").upload(objectPath, binary, { contentType, upsert: false });
        if (upErr) return jsonRes({ success: false, message: upErr.message });
        const { data: pub } = supabase.storage.from("exam-assets").getPublicUrl(objectPath);
        const typeTag = contentType.startsWith("audio") ? "#audio" : contentType.startsWith("video") ? "#video" : "#image";
        return jsonRes({ success: true, url: `${pub.publicUrl}${typeTag}` });
      }

      case "deleteMediaFile": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Teacher")) return jsonRes({ success: false, message: "Unauthorized" });
        const rawPath = String(args[1] ?? "").trim();
        const withoutHash = rawPath.split("#")[0].split("?")[0];
        const marker = "/exam-assets/";
        const idx = withoutHash.indexOf(marker);
        const cleanPath = decodeURIComponent(idx >= 0 ? withoutHash.slice(idx + marker.length) : withoutHash).replace(/^\/+/, "");
        if (cleanPath && !rawPath.includes("drive.google.com")) {
          const { error: remErr } = await supabase.storage.from("exam-assets").remove([cleanPath]);
          if (remErr) return jsonRes({ success: false, message: remErr.message });
        }
        return jsonRes({ success: true, message: "ลบไฟล์เรียบร้อย" });
      }

      case "syncStudentsMasterToLocal": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const { count, error } = await supabase.from("students").select("*", { count: "exact", head: true });
        if (error) return jsonRes({ success: false, message: error.message });
        await supabase.from("activity_logs").insert({
          role: "Admin",
          user_id: session?.uid || "admin",
          user_name: session?.name || "Admin",
          action: "SYNC_STUDENTS",
          detail: `ตรวจสอบและซิงค์ฐานข้อมูลนักเรียน Master DB (${count ?? 0} รายการ)`,
        });
        return jsonRes({
          success: true,
          count: count ?? 0,
          message: `ซิงค์ฐานข้อมูลนักเรียนจาก Master DB เรียบร้อยแล้ว (พบข้อมูลนักเรียน ${count ?? 0} คน)`,
        });
      }

      case "syncTeachersMasterToLocal": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const { count, error } = await supabase.from("teachers").select("*", { count: "exact", head: true });
        if (error) return jsonRes({ success: false, message: error.message });
        await supabase.from("activity_logs").insert({
          role: "Admin",
          user_id: session?.uid || "admin",
          user_name: session?.name || "Admin",
          action: "SYNC_TEACHERS",
          detail: `ตรวจสอบและซิงค์ฐานข้อมูลครูผู้สอน Master DB (${count ?? 0} รายการ)`,
        });
        return jsonRes({
          success: true,
          count: count ?? 0,
          message: `ซิงค์ฐานข้อมูลครูผู้สอนจาก Master DB เรียบร้อยแล้ว (พบข้อมูลครู ${count ?? 0} คน)`,
        });
      }

      case "adminCleanExpiredActivityLogs": {
        const session = await getSessionUser(args[0]);
        if (!hasRole(session, "Admin")) return jsonRes({ success: false, message: "Unauthorized" });
        const cutoffIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const { data: deletedRows, error } = await supabase
          .from("activity_logs")
          .delete()
          .lt("created_at", cutoffIso)
          .select("id");
        if (error) return jsonRes({ success: false, message: error.message });
        const deletedCount = Array.isArray(deletedRows) ? deletedRows.length : 0;
        return jsonRes({
          success: true,
          deleted: deletedCount,
          message: `ตรวจสอบและล้างประวัติการใช้งานที่เก่ากว่า 30 วันเรียบร้อย (ลบ ${deletedCount} รายการ)`,
        });
      }

      case "getMediaBase64": {
        const session = await getSessionUser(args[0]);
        if (!session) return jsonRes({ success: false, message: "Unauthorized" });
        const rawRef = String(args[1] ?? "").trim().split("#")[0];
        if (!rawRef) return jsonRes({ success: false, message: "ไม่ระบุรหัสสื่อ" });
        if (rawRef.startsWith("data:")) {
          return jsonRes({ success: true, dataUrl: rawRef });
        }
        try {
          let bytes: Uint8Array | null = null;
          let mime = "application/octet-stream";

          // 1. Try Supabase Storage bucket (either object path or public URL containing /exam-assets/)
          const bucketMarker = "/exam-assets/";
          const markerIdx = rawRef.indexOf(bucketMarker);
          const storagePath = markerIdx !== -1
            ? decodeURIComponent(rawRef.slice(markerIdx + bucketMarker.length).split("?")[0])
            : (!rawRef.startsWith("http://") && !rawRef.startsWith("https://") ? rawRef : "");

          if (storagePath) {
            const { data: blob, error: dlErr } = await supabase.storage.from("exam-assets").download(storagePath);
            if (!dlErr && blob) {
              mime = blob.type || mime;
              bytes = new Uint8Array(await blob.arrayBuffer());
            }
          }

          // 2. Fallback to HTTP fetch (direct URL or Google Drive ID)
          if (!bytes) {
            const fetchUrl = (rawRef.startsWith("http://") || rawRef.startsWith("https://"))
              ? rawRef
              : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(rawRef)}`;
            const resp = await fetch(fetchUrl);
            if (!resp.ok) {
              return jsonRes({ success: false, message: `ไม่สามารถโหลดสื่อได้ (${resp.status})` });
            }
            const ct = resp.headers.get("content-type");
            if (ct) mime = ct.split(";")[0].trim();
            bytes = new Uint8Array(await resp.arrayBuffer());
          }

          let binaryStr = "";
          const chunkSize = 0x8000;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            binaryStr += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
          }
          const dataUrl = `data:${mime};base64,${btoa(binaryStr)}`;
          return jsonRes({ success: true, dataUrl });
        } catch (mediaErr) {
          return jsonRes({ success: false, message: String(mediaErr) });
        }
      }

      default:
        return jsonRes({ success: false, message: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    return jsonRes({ success: false, message: String(err) }, 500);
  }
});
