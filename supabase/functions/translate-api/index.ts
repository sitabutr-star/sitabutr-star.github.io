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

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      signal: ac.signal,
      headers: {
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function translateSingle(text: string, targetLang: "en" | "zh"): Promise<string | null> {
  const tl = targetLang === "zh" ? "zh-CN" : "en";

  // 1. Primary: Google Translate GTX
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=th&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetchWithTimeout(gtxUrl, 5000);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = data[0]
          .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
          .join("")
          .trim();
        if (joined && joined !== text) return joined;
      }
    }
  } catch {
    // fall through to MyMemory
  }

  // 2. Fallback: MyMemory API
  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=th|${tl}`;
    const res = await fetchWithTimeout(mmUrl, 6000);
    if (res.ok) {
      const data = await res.json() as { responseData?: { translatedText?: string } };
      const txt = String(data?.responseData?.translatedText || "").trim();
      if (txt && txt !== text && !/MYMEMORY WARNING|INVALID/i.test(txt)) {
        return txt;
      }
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

    // Save client-resolved translations into central i18n_cache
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
        if (rows.length >= 50) break;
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
    const toUpsert: Array<{ source_text: string; target_lang: string; translated_text: string; updated_at: string }> = [];
    const nowIso = new Date().toISOString();

    for (let i = 0; i < missing.length; i += 5) {
      const chunk = missing.slice(i, i + 5);
      const results = await Promise.all(chunk.map((txt) => translateSingle(txt, lang)));
      for (let j = 0; j < chunk.length; j++) {
        const src = chunk[j];
        const out = results[j];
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
    }

    if (toUpsert.length > 0) {
      await sb.from("i18n_cache").upsert(toUpsert, { onConflict: "source_text,target_lang" });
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
