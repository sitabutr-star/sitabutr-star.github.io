(function (global) {
  "use strict";

  var SUPABASE_URL = "https://gpnbwowqvbwevxcooqte.supabase.co";
  var PUBLISHABLE_KEY = "sb_publishable_PRnc9R-9cTfW2YE-0p1T9w_2uDlE8vc";
  var DEFAULT_TIMEOUT_MS = 25000;
  var UPLOAD_TIMEOUT_MS = 60000;
  var RETRY_DELAYS_MS = [600, 1500, 3000];
  var inflightReads = Object.create(null);

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function isRetryableStatus(status) {
    return status === 429 || status === 502 || status === 503 || status === 504;
  }

  function isReadAction(action) {
    return /^(get|list|fetch|check|adminGet|teacherGet|apiGet|load|query|search|lookup|translate|verify|ping|heartbeat|testConnection)/i.test(String(action || ""));
  }

  var _shortReadCache = Object.create(null);
  var _SHORT_CACHE_TTL_MS = 20000;
  var _CACHEABLE_MASTER_ACTIONS = /^(getVapidPublicKey|getRoomsList|getTeachersList|getSubjectsList)$/i;

  function makeFriendlyError(err) {
    if (err && err.name === "AbortError") {
      return new Error("การเชื่อมต่อเซิร์ฟเวอร์ใช้เวลานานเกินกำหนด (Timeout) กรุณาลองใหม่อีกครั้ง");
    }
    return err instanceof Error ? err : new Error(String(err || "เกิดข้อผิดพลาดในการเชื่อมต่อ"));
  }

  async function fetchOnce(url, bodyStr, timeoutMs) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);
    try {
      var portalToken = "";
      try {
        portalToken = (global.SitabutrSecurity && global.SitabutrSecurity.getSessionToken()) ||
          localStorage.getItem("sitabutr_portal_token_v1") ||
          sessionStorage.getItem("sitabutr_portal_token_v1") || "";
      } catch (_e) {}
      var hdrs = {
        "Content-Type": "application/json",
        "apikey": PUBLISHABLE_KEY
      };
      if (portalToken) hdrs["x-sitabutr-token"] = portalToken;
      var resp = await fetch(url, {
        method: "POST",
        cache: "no-store",
        headers: hdrs,
        body: bodyStr,
        signal: ctrl.signal
      });
      var text = await resp.text();
      if (!resp.ok) {
        var httpErr = new Error("HTTP " + resp.status + ": " + text);
        httpErr.status = resp.status;
        throw httpErr;
      }
      var parsed = text ? JSON.parse(text) : null;
      if (parsed && typeof parsed === "object") {
        if (parsed.ok === false) {
          throw new Error(parsed.error || "เกิดข้อผิดพลาดจากเซิร์ฟเวอร์");
        }
        if (parsed.ok === true && Object.prototype.hasOwnProperty.call(parsed, "result")) {
          return parsed.result;
        }
      }
      return parsed;
    } finally {
      clearTimeout(timer);
    }
  }

  function summarizeAuditArgs(args) {
    try {
      if (!Array.isArray(args) || !args.length) return "";
      var parts = [];
      for (var i = 0; i < Math.min(args.length, 4); i++) {
        var v = args[i];
        if (v == null) continue;
        if (typeof v === "string") {
          if (v.length > 80 || v.indexOf("data:image") === 0 || /^[0-9a-f-]{36}$/i.test(v)) continue;
          parts.push(v);
        } else if (typeof v === "number" || typeof v === "boolean") {
          parts.push(String(v));
        } else if (typeof v === "object") {
          var keys = Object.keys(v).filter(function (k) {
            return !/password|pass|token|secret|descriptor|image|base64|photoData/i.test(k);
          }).slice(0, 5);
          if (keys.length) {
            var summaryObj = {};
            keys.forEach(function (k) {
              var val = v[k];
              if (typeof val === "string" && val.length > 60) val = val.slice(0, 60) + "...";
              summaryObj[k] = val;
            });
            parts.push(JSON.stringify(summaryObj));
          }
        }
      }
      return parts.join(" | ").slice(0, 500);
    } catch (_e) {
      return "";
    }
  }

  function emitCentralAuditLog(fnName, action, args) {
    try {
      var fn = String(fnName || "");
      var act = String(action || "");
      if (!act || isReadAction(act)) return;
      if (fn === "translate-api" || act === "sendTestPush") return;
      if (fn === "auth-api" && /^(logCentralActivity|login|logout|verifySession|registerPushSubscription|unregisterPushSubscription|markNotificationsRead)$/i.test(act)) {
        return;
      }
      var portalToken = "";
      try {
        portalToken = (global.SitabutrSecurity && global.SitabutrSecurity.getSessionToken()) ||
          localStorage.getItem("sitabutr_portal_token_v1") ||
          sessionStorage.getItem("sitabutr_portal_token_v1") || "";
      } catch (_e) {}
      if (!portalToken) return;
      var payload = {
        appSlug: fn.replace(/-api$/i, "") || "portal",
        moduleName: (typeof document !== "undefined" && document.title) ? document.title.slice(0, 80) : fn,
        action: act,
        detail: summarizeAuditArgs(args),
        metadata: { fn: fn, action: act, path: (global.location && global.location.pathname) || "" }
      };
      fetch(SUPABASE_URL + "/functions/v1/auth-api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": PUBLISHABLE_KEY,
          "x-sitabutr-token": portalToken
        },
        body: JSON.stringify({ action: "logCentralActivity", args: [portalToken, payload] })
      }).catch(function () {});
    } catch (_e) {}
  }

  async function call(fnName, action, args, opts) {
    opts = opts || {};
    var isUpload = /upload|media|photo/i.test(String(action || ""));
    var timeoutMs = opts.timeoutMs || (isUpload ? UPLOAD_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
    var maxRetries = typeof opts.retries === "number" ? opts.retries : 3;
    var url = SUPABASE_URL + "/functions/v1/" + encodeURIComponent(fnName);
    var bodyStr = JSON.stringify({ action: String(action), args: Array.isArray(args) ? args : [] });
    var actName = String(action || "");
    var isCacheableRead = _CACHEABLE_MASTER_ACTIONS.test(actName);
    var cacheKey = fnName + "::" + bodyStr;

    if (isCacheableRead && !opts.forceRefresh) {
      var hit = _shortReadCache[cacheKey];
      if (hit && Date.now() - hit.ts < _SHORT_CACHE_TTL_MS) {
        return Promise.resolve(hit.val);
      }
    }

    var execPromise = (async function () {
      var lastErr = null;
      for (var attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          var res = await fetchOnce(url, bodyStr, timeoutMs);
          if (isCacheableRead) {
            _shortReadCache[cacheKey] = { ts: Date.now(), val: res };
          } else if (!isReadAction(actName)) {
            _shortReadCache = Object.create(null);
          }
          emitCentralAuditLog(fnName, action, args);
          return res;
        } catch (err) {
          lastErr = err;
          var status = err && err.status;
          var shouldRetry = attempt < maxRetries && (!status || isRetryableStatus(status) || err.name === "AbortError");
          if (!shouldRetry) break;
          var jitter = Math.floor(Math.random() * 250);
          await sleep((RETRY_DELAYS_MS[attempt] || 3000) + jitter);
        }
      }
      throw makeFriendlyError(lastErr);
    })();

    return execPromise;
  }

  function installGasShim(fnName) {
    function makeRunner(successCb, failureCb, userObj) {
      return new Proxy({}, {
        get: function (_target, prop) {
          if (prop === "withSuccessHandler") {
            return function (fn) { return makeRunner(fn, failureCb, userObj); };
          }
          if (prop === "withFailureHandler") {
            return function (fn) { return makeRunner(successCb, fn, userObj); };
          }
          if (prop === "withUserObject") {
            return function (obj) { return makeRunner(successCb, failureCb, obj); };
          }
          return function () {
            var args = Array.prototype.slice.call(arguments);
            call(fnName, String(prop), args)
              .then(function (data) {
                if (typeof successCb === "function") successCb(data, userObj);
              })
              .catch(function (err) {
                if (typeof failureCb === "function") {
                  failureCb(err, userObj);
                } else if (typeof console !== "undefined" && console.error) {
                  console.error("[" + fnName + "]", prop, err);
                }
              });
          };
        }
      });
    }

    global.google = global.google || {};
    global.google.script = global.google.script || {};
    Object.defineProperty(global.google.script, "run", {
      get: function () { return makeRunner(null, null, undefined); },
      configurable: true
    });
  }

  var _centralTermsPromise = null;
  function getCentralAcademicTerm() {
    if (_centralTermsPromise) return _centralTermsPromise;
    _centralTermsPromise = call("documents-api", "getSchoolTerms", [])
      .then(function (res) {
        if (res && res.terms && res.terms.academicYear) return res.terms;
        return { academicYear: String(new Date().getFullYear() + 543), currentTerm: "1" };
      })
      .catch(function () {
        return { academicYear: String(new Date().getFullYear() + 543), currentTerm: "1" };
      });
    return _centralTermsPromise;
  }

  var _schoolSettingsCache = null;
  var _schoolSettingsPromise = null;
  function getSchoolSettings(forceRefresh) {
    if (_schoolSettingsCache && !forceRefresh) return Promise.resolve(_schoolSettingsCache);
    if (_schoolSettingsPromise && !forceRefresh) return _schoolSettingsPromise;
    _schoolSettingsPromise = call("auth-api", "getPublicSchoolSettings", [])
      .then(function (res) {
        if (res && res.settings) {
          _schoolSettingsCache = res.settings;
          try {
            global.dispatchEvent(new CustomEvent("sitabutr:school-settings-ready", { detail: res.settings }));
          } catch (_e) {}
          return res.settings;
        }
        return _schoolSettingsCache || { school_name: "โรงเรียนสีตบุตรบำรุง", signatories_json: {} };
      })
      .catch(function () {
        return _schoolSettingsCache || { school_name: "โรงเรียนสีตบุตรบำรุง", signatories_json: {} };
      });
    return _schoolSettingsPromise;
  }

  function getSignatory(roleKey, fallbackTitle) {
    var s = _schoolSettingsCache || {};
    var sigs = (s.signatories_json && typeof s.signatories_json === "object") ? s.signatories_json : {};
    var entry = (sigs[roleKey] && typeof sigs[roleKey] === "object") ? sigs[roleKey] : {};
    var name = String(entry.name || "").trim();
    var title = String(entry.title || "").trim();
    var signatureData = (typeof entry.signature_data === "string" && entry.signature_data.indexOf("data:image/") === 0)
      ? entry.signature_data
      : "";
    var signedAt = String(entry.signed_at || "").trim();
    if (!name) {
      if (roleKey === "director") name = String(s.director_name || "").trim();
      else if (roleKey === "deputy_academic") name = String(s.deputy_academic_name || "").trim();
      else if (roleKey === "head_academic") name = String(s.head_academic_name || "").trim();
    }
    if (!title && roleKey === "director") {
      title = String(s.director_title || "").trim();
    }
    if (!title) title = fallbackTitle || "";
    return {
      name: name,
      title: title,
      formattedName: name ? "(" + name + ")" : "(...........................................)",
      signatureData: signatureData,
      signedAt: signedAt
    };
  }

  function renderSignatureImg(roleKey) {
    var sig = getSignatory(roleKey, "");
    if (!sig.signatureData) return "";
    return '<img src="' + sig.signatureData.replace(/"/g, "&quot;") + '" alt="ลายเซ็นอิเล็กทรอนิกส์" style="height:44px;max-width:180px;object-fit:contain;display:block;margin:0 auto 2px;">';
  }

  // Auto-load shared/e-sign.js so every page gets Auto-Detect Electronic Signature automatically
  var _sbClientScriptSrc = "";
  try {
    if (document.currentScript && document.currentScript.src) {
      _sbClientScriptSrc = document.currentScript.src;
    }
  } catch (_e) {}

  try {
    setTimeout(function () {
      getSchoolSettings(false);
      if (typeof document !== "undefined" && !global.SitabutrESign && !document.querySelector('script[src*="e-sign.js"]')) {
        var base = _sbClientScriptSrc ? _sbClientScriptSrc.replace(/sb-client\.js(\?.*)?$/, "") : "./shared/";
        var es = document.createElement("script");
        es.src = base + "e-sign.js";
        es.async = true;
        (document.head || document.documentElement).appendChild(es);
      }
    }, 0);
  } catch (_e) {}

  global.SitabutrIO = {
    createSmartInterval: function (fn, ms) {
      return setInterval(function () {
        if (typeof document !== "undefined" && document.hidden) return;
        fn();
      }, ms);
    }
  };

  global.SitabutrAPI = {
    SUPABASE_URL: SUPABASE_URL,
    PUBLISHABLE_KEY: PUBLISHABLE_KEY,
    call: call,
    installGasShim: installGasShim,
    getCentralAcademicTerm: getCentralAcademicTerm,
    getSchoolSettings: getSchoolSettings,
    getSignatory: getSignatory,
    renderSignatureImg: renderSignatureImg
  };
})(window);
