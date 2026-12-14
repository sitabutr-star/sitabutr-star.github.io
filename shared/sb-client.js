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
    return /^(get|list|fetch|check|adminGet|teacherGet)/i.test(String(action || ""));
  }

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

  async function call(fnName, action, args, opts) {
    opts = opts || {};
    var isUpload = /upload|media|photo/i.test(String(action || ""));
    var timeoutMs = opts.timeoutMs || (isUpload ? UPLOAD_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
    var maxRetries = typeof opts.retries === "number" ? opts.retries : 3;
    var url = SUPABASE_URL + "/functions/v1/" + encodeURIComponent(fnName);
    var bodyStr = JSON.stringify({ action: String(action), args: Array.isArray(args) ? args : [] });

    // Zero-Cache: always hit DB directly (no in-RAM read dedupe/cache)
    var execPromise = (async function () {
      var lastErr = null;
      for (var attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await fetchOnce(url, bodyStr, timeoutMs);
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

  global.SitabutrAPI = {
    SUPABASE_URL: SUPABASE_URL,
    PUBLISHABLE_KEY: PUBLISHABLE_KEY,
    call: call,
    installGasShim: installGasShim,
    getCentralAcademicTerm: getCentralAcademicTerm
  };
})(window);
