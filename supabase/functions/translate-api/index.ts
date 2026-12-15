import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sitabutr-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const THAI_RE = /[\u0E00-\u0E7F]/;

// Traditional -> Simplified Chinese normalization map (prevents any 繁體 leaking from MT/cache)
const TRAD_TO_SIMP: Record<string, string> = {
  "體":"体","學":"学","國":"国","資":"资","訊":"讯","設":"设","計":"计","點":"点","擊":"击","請":"请",
  "選":"选","擇":"择","檔":"档","記":"记","錄":"录","報":"报","時":"时","醫":"医","課":"课","師":"师",
  "衛":"卫","簽":"签","號":"号","碼":"码","電":"电","話":"话","網":"网","頁":"页","統":"统","處":"处",
  "檢":"检","驗":"验","證":"证","權":"权","顯":"显","隱":"隐","編":"编","輯":"辑","儲":"储","確":"确",
  "認":"认","關":"关","閉":"闭","開":"开","啟":"启","動":"动","態":"态","際":"际","個":"个","們":"们",
  "這":"这","為":"为","與":"与","無":"无","從":"从","對":"对","於":"于","後":"后","發":"发","經":"经",
  "過":"过","進":"进","還":"还","會":"会","來":"来","裡":"里","麼":"么","書":"书","寫":"写","讀":"读",
  "說":"说","聽":"听","語":"语","問":"问","題":"题","試":"试","績":"绩","單":"单","級":"级","員":"员",
  "職":"职","樓":"楼","場":"场","館":"馆","圖":"图","實":"实","辦":"办","長":"长","結":"结","總":"总",
  "儀":"仪","曆":"历","審":"审","絕":"绝","連":"连","載":"载","傳":"传","複":"复","貼":"贴","篩":"筛",
  "詳":"详","狀":"状","類":"类","備":"备","標":"标","鏡":"镜","掃":"扫","識":"识","帳":"账","簡":"简",
  "錯":"错","敗":"败","暫":"暂","聯":"联","幫":"帮","節":"节","週":"周","圍":"围","歷":"历","誌":"志",
  "蹤":"踪","監":"监","護":"护","匯":"汇","預":"预","範":"范","邊":"边","蓋":"盖","據":"据","餘":"余",
  "費":"费","價":"价","優":"优","購":"购","訂":"订","評":"评","饋":"馈","議":"议","訴":"诉","郵":"邮",
  "駕":"驾","臉":"脸","紋":"纹","導":"导","線":"线","離":"离","溫":"温","濕":"湿","緊":"紧","藥":"药",
  "診":"诊","療":"疗","轉":"转","財":"财","稅":"税","獎":"奖","險":"险","調":"调","晉":"晋","懲":"惩",
  "揚":"扬","紀":"纪","規":"规","協":"协","約":"约","終":"终","續":"续","變":"变","違":"违","賠":"赔",
  "爭":"争","訟":"讼","測":"测","維":"维","運":"运","穩":"稳","靈":"灵","創":"创","專":"专","務":"务",
  "滿":"满","願":"愿","謝":"谢","歡":"欢","賀":"贺","慶":"庆","補":"补","畢":"毕","頒":"颁","談":"谈",
  "藝":"艺","賽":"赛","競":"竞","獲":"获","榮":"荣","緩":"缓","執":"执","舉":"举","訪":"访","餅":"饼",
  "達":"达","熱":"热","盤":"盘","視":"视","換":"换","縮":"缩","螢":"荧","彈":"弹","異":"异","條":"条",
  "斷":"断","瀏":"浏","裝":"装","機":"机","腦":"脑","攝":"摄","麥":"麦","鍵":"键","觸":"触","藍":"蓝",
  "庫":"库","欄":"栏","詢":"询","鎖":"锁","並":"并","遷":"迁","產":"产","雙":"双","隻":"只","數":"数",
  "間":"间","門":"门","區":"区","應":"应","該":"该","當":"当","現":"现","業":"业","義":"义","習":"习",
  "買":"买","賣":"卖","錢":"钱","銀":"银","組":"组","織":"织","構":"构","築":"筑","層":"层","屆":"届",
  "屬":"属","廣":"广","廳":"厅","廠":"厂","強":"强","歸":"归","漢":"汉","濾":"滤","濟":"济","營":"营",
  "燈":"灯","燒":"烧","愛":"爱","獨":"独","環":"环","畫":"画","盡":"尽","眾":"众","禮":"礼","稱":"称",
  "種":"种","積":"积","筆":"笔","紙":"纸","納":"纳","純":"纯","細":"细","給":"给","絲":"丝","綜":"综",
  "綠":"绿","綱":"纲","緒":"绪","練":"练","縣":"县","縱":"纵","繞":"绕","繪":"绘","繼":"继","纖":"纤",
  "罰":"罚","聰":"聪","聲":"声","肅":"肃","勝":"胜","臨":"临","興":"兴","製":"制","見":"见","覽":"览",
  "覺":"觉","觀":"观","討":"讨","讓":"让","訓":"训","講":"讲","許":"许","論":"论","詞":"词","誤":"误",
  "諸":"诸","誰":"谁","誼":"谊","謀":"谋","謂":"谓","譜":"谱","譯":"译","讚":"赞","貝":"贝","負":"负",
  "貢":"贡","貧":"贫","貨":"货","貫":"贯","責":"责","貴":"贵","貸":"贷","賞":"赏","賴":"赖","賺":"赚",
  "贈":"赠","贊":"赞","贏":"赢","趕":"赶","趨":"趋","躍":"跃","車":"车","軌":"轨","軍":"军","軟":"软",
  "較":"较","輔":"辅","輕":"轻","輛":"辆","輝":"辉","輩":"辈","輪":"轮","輸":"输","辭":"辞","遠":"远",
  "適":"适","遺":"遗","邁":"迈","邏":"逻","鄉":"乡","鄰":"邻","釋":"释","針":"针","鈔":"钞","鈕":"钮",
  "鉛":"铅","銅":"铜","銘":"铭","銷":"销","鋁":"铝","鋒":"锋","鋼":"钢","錦":"锦","錫":"锡","鍋":"锅",
  "鍾":"钟","鎮":"镇","鐵":"铁","鑑":"鉴","閃":"闪","閒":"闲","悶":"闷","閘":"闸","鬧":"闹","聞":"闻",
  "閱":"阅","闊":"阔","隊":"队","陽":"阳","陰":"阴","階":"阶","陸":"陆","陳":"陈","隨":"随","難":"难",
  "雲":"云","霧":"雾","靜":"静","響":"响","頂":"顶","項":"项","順":"顺","須":"须","頑":"顽","頓":"顿",
  "頗":"颇","領":"领","頭":"头","頻":"频","額":"额","顏":"颜","顧":"顾","風":"风","飛":"飞","飯":"饭",
  "飲":"饮","飾":"饰","飽":"饱","養":"养","馬":"马","駐":"驻","駛":"驶","騎":"骑","騙":"骗","驅":"驱",
  "驟":"骤","髮":"发","鬱":"郁","魚":"鱼","鮮":"鲜","鳥":"鸟","鳴":"鸣","雞":"鸡","鴨":"鸭","鹽":"盐",
  "麗":"丽","麵":"面","黨":"党","齊":"齐","齒":"齿","齡":"龄","龍":"龙","龜":"龟","繁":"简"
};

function toSimplifiedChinese(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    out += TRAD_TO_SIMP[ch] || ch;
  }
  return out;
}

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
  const targetLabel = targetLang === "zh"
    ? "Simplified Chinese (简体中文, zh-CN; NEVER Traditional Chinese)"
    : "English";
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
        const rawOut = typeof parsed[i] === "string" ? parsed[i].trim() : "";
        const out = targetLang === "zh" ? toSimplifiedChinese(rawOut) : rawOut;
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
      1500,
    );
    if (!res.ok) return null;
    const data = await res.json() as { responseData?: { translatedText?: string } };
    const txt = String(data?.responseData?.translatedText || "").trim();
    if (txt && txt !== text && !/MYMEMORY WARNING|INVALID/i.test(txt)) {
      return targetLang === "zh" ? toSimplifiedChinese(txt) : txt;
    }
  } catch {
    // ignore
  }
  return null;
}

async function translateViaGtx(texts: string[], targetLang: "en" | "zh"): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const tl = targetLang === "zh" ? "zh-CN" : "en";
  for (let i = 0; i < texts.length; i += 10) {
    const sub = texts.slice(i, i + 10);
    try {
      const q = sub.join("\n");
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=th&tl=${tl}&dt=t&q=${encodeURIComponent(q)}`;
      const res = await fetchWithTimeout(url, { method: "GET" }, 1500);
      if (!res.ok) continue;
      const data = await res.json() as Array<Array<[string]>>;
      const joined = (Array.isArray(data?.[0]) ? data[0] : []).map((seg) => seg?.[0] || "").join("");
      const parts = joined.split("\n").map((s) => s.trim());
      if (parts.length === sub.length) {
        for (let j = 0; j < sub.length; j++) {
          const out = targetLang === "zh" ? toSimplifiedChinese(parts[j]) : parts[j];
          if (out && out !== sub[j]) result.set(sub[j], out);
        }
      }
    } catch {
      // ignore
    }
  }
  return result;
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
        let dst = String(v || "").replace(/\s+/g, " ").trim();
        if (lang === "zh") dst = toSimplifiedChinese(dst);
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
      if (uniqueTexts.length >= 300) break;
    }

    if (uniqueTexts.length === 0) {
      return respond({ success: true, lang, translations: {}, cachedCount: 0, translatedCount: 0 });
    }

    const translations: Record<string, string> = {};
    const missing: string[] = [];

    // Chunk .in() queries to <=20 items each so PostgREST GET URL never exceeds URI length limits
    const cacheMap = new Map<string, string>();
    const chunkPromises: Promise<void>[] = [];
    for (let i = 0; i < uniqueTexts.length; i += 20) {
      const sub = uniqueTexts.slice(i, i + 20);
      chunkPromises.push(
        sb
          .from("i18n_cache")
          .select("source_text, translated_text")
          .eq("target_lang", lang)
          .in("source_text", sub)
          .then(({ data: rows }) => {
            for (const row of rows || []) {
              if (row && typeof row.source_text === "string" && typeof row.translated_text === "string") {
                const val = lang === "zh" ? toSimplifiedChinese(row.translated_text) : row.translated_text;
                cacheMap.set(row.source_text, val);
              }
            }
          }) as unknown as Promise<void>
      );
    }
    await Promise.all(chunkPromises);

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
      const mtTargets = missing.slice(0, 10);
      const newlyTranslated = new Map<string, string>();
      const geminiKey = Deno.env.get("GEMINI_API_KEY") || "";
      if (geminiKey) {
        const gMap = await translateViaGemini(mtTargets, lang, geminiKey);
        for (const [k, v] of gMap.entries()) newlyTranslated.set(k, v);
      }

      const stillMissing = mtTargets.filter((m) => !newlyTranslated.has(m));
      if (stillMissing.length > 0) {
        const gtxMap = await translateViaGtx(stillMissing, lang);
        for (const [k, v] of gtxMap.entries()) newlyTranslated.set(k, v);
      }

      const mmMissing = mtTargets.filter((m) => !newlyTranslated.has(m)).slice(0, 5);
      if (mmMissing.length > 0) {
        const mmOuts = await Promise.all(mmMissing.map((s) => translateMyMemory(s, lang)));
        for (let j = 0; j < mmMissing.length; j++) {
          const out = mmOuts[j];
          if (out && out !== mmMissing[j]) newlyTranslated.set(mmMissing[j], out);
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
