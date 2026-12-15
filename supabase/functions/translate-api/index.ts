import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const THAI_RE = /[\u0E00-\u0E7F]/;

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function translateViaGemini(texts: string[], targetLang: "en" | "zh", apiKey: string): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const targetLabel = targetLang === "zh" ? "Simplified Chinese" : "English";
  const prompt = `Translate each Thai school-portal UI string in the JSON array below into concise, natural ${targetLabel}. Keep numbers, IDs, and punctuation intact. Return ONLY a JSON array of translated strings in the exact same order.\n\n${JSON.stringify(texts)}`;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
        }),
      },
      9000,
    );
    if (!res.ok) return result;
    const data = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed) && parsed.length === texts.length) {
      for (let i = 0; i < texts.length; i++) {
        const out = typeof parsed[i] === "string" ? parsed[i].trim() : "";
        if (out && out !== texts[i]) result.set(texts[i], out);
      }
    }
  } catch {
    // ignore
  }
  return result;
}

async function translateMyMemory(text: string, targetLang: "en" | "zh"): Promise<string | null> {
  const tl = targetLang === "zh" ? "zh-CN" : "en";
  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=th|${tl}&de=twotopcake@gmail.com`;
    const res = await fetchWithTimeout(
      mmUrl,
      { method: "GET", headers: { "Accept": "application/json" } },
      5000,
    );
    if (!res.ok) return null;
    const data = await res.json() as { responseData?: { translatedText?: string } };
    const txt = String(data?.responseData?.translatedText || "").trim();
    if (txt && txt !== text && !/MYMEMORY WARNING|INVALID/i.test(txt)) {
      return txt;
    }
  } catch {
    // ignore
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const sb = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (body.action === "saveCache") {
      const lang = body.lang === "zh" ? "zh" : body.lang === "en" ? "en" : null;
      const mapObj = body.translations && typeof body.translations === "object"
        ? (body.translations as Record<string, unknown>)
        : {};
      if (!lang) return respond({ success: false, error: "Invalid lang" }, 400);

      const nowIso = new Date().toISOString();
      const rows: Array<{ source_text: string; target_lang: string; translated_text: string; updated_at: string }> = [];
      for (const [k, v] of Object.entries(mapObj)) {
        const src = String(k || "").replace(/\s+/g, " ").trim();
        const dst = String(v || "").replace(/\s+/g, " ").trim();
        if (!src || !dst || src.length > 600 || dst.length > 600 || !THAI_RE.test(src) || src === dst) continue;
        rows.push({ source_text: src, target_lang: lang, translated_text: dst, updated_at: nowIso });
        if (rows.length >= 100) break;
      }
      if (rows.length > 0) {
        await sb.from("i18n_cache").upsert(rows, { onConflict: "source_text,target_lang" });
      }
      return respond({ success: true, savedCount: rows.length });
    }

    let langRaw = body.lang;
    let textsRaw = body.texts;

    if (body.action === "translateBatch" && Array.isArray(body.args)) {
      langRaw = body.args[0];
      textsRaw = body.args[1];
    }

    const lang = langRaw === "zh" ? "zh" : langRaw === "en" ? "en" : null;
    if (!lang) {
      return respond({ success: false, error: "Invalid target lang (expected 'en' or 'zh')" }, 400);
    }

    const rawList = Array.isArray(textsRaw) ? textsRaw : [];
    const uniqueTexts: string[] = [];
    const seen = new Set<string>();
    for (const item of rawList) {
      if (typeof item !== "string") continue;
      const clean = item.replace(/\s+/g, " ").trim();
      if (!clean || clean.length > 600 || !THAI_RE.test(clean) || seen.has(clean)) continue;
      seen.add(clean);
      uniqueTexts.push(clean);
      if (uniqueTexts.length >= 50) break;
    }

    if (uniqueTexts.length === 0) {
      return respond({ success: true, lang, translations: {}, cachedCount: 0, translatedCount: 0 });
    }

    const translations: Record<string, string> = {};
    const missing: string[] = [];

    const { data: cachedRows } = await sb
      .from("i18n_cache")
      .select("source_text, translated_text")
      .eq("target_lang", lang)
      .in("source_text", uniqueTexts);

    const cacheMap = new Map<string, string>();
    for (const row of cachedRows || []) {
      if (row && typeof row.source_text === "string" && typeof row.translated_text === "string") {
        cacheMap.set(row.source_text, row.translated_text);
      }
    }

    let cachedCount = 0;
    for (const txt of uniqueTexts) {
      const hit = cacheMap.get(txt);
      if (hit) {
        translations[txt] = hit;
        cachedCount++;
      } else {
        missing.push(txt);
      }
    }

    let translatedCount = 0;
    if (missing.length > 0) {
      const newlyTranslated = new Map<string, string>();
      const geminiKey = Deno.env.get("GEMINI_API_KEY") || "";
      if (geminiKey) {
        const gMap = await translateViaGemini(missing, lang, geminiKey);
        for (const [k, v] of gMap.entries()) newlyTranslated.set(k, v);
      }

      const stillMissing = missing.filter((m) => !newlyTranslated.has(m));
      for (let i = 0; i < stillMissing.length; i += 5) {
        const sub = stillMissing.slice(i, i + 5);
        const mmOuts = await Promise.all(sub.map((s) => translateMyMemory(s, lang)));
        for (let j = 0; j < sub.length; j++) {
          const out = mmOuts[j];
          if (out && out !== sub[j]) newlyTranslated.set(sub[j], out);
        }
      }

      const toUpsert: Array<{ source_text: string; target_lang: string; translated_text: string; updated_at: string }> = [];
      const nowIso = new Date().toISOString();
      for (const src of missing) {
        const out = newlyTranslated.get(src);
        if (out && out !== src) {
          translations[src] = out;
          translatedCount++;
          toUpsert.push({
            source_text: src,
            target_lang: lang,
            translated_text: out,
            updated_at: nowIso,
          });
        }
      }

      if (toUpsert.length > 0) {
        await sb.from("i18n_cache").upsert(toUpsert, { onConflict: "source_text,target_lang" });
      }
    }

    return respond({
      success: true,
      lang,
      translations,
      cachedCount,
      translatedCount,
    });
  } catch (err) {
    return respond({ success: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
