(function (global) {
  "use strict";

  var TOKEN_KEY = "sitabutr_portal_token_v1";
  var USER_KEY = "sitabutr_portal_user_v1";

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeUrl(url) {
    var s = String(url || "").trim();
    if (!s) return "#";
    if (/^(https?:|mailto:|tel:|\/|\.\/|#)/i.test(s)) return s;
    return "#";
  }

  function getSessionToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
    } catch (_e) {
      return "";
    }
  }

  function getSessionUser() {
    try {
      var raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function setSession(user, token, remember) {
    try {
      clearSession();
      var store = remember ? localStorage : sessionStorage;
      if (token) store.setItem(TOKEN_KEY, String(token));
      if (user) store.setItem(USER_KEY, JSON.stringify(user));
    } catch (_e) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      // Purge user-scoped cached keys safely
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k !== "sitabutr_remembered_login_v1" && k !== "sitabutr_theme_v1" && k !== "sitabutr_lang_v1" && /^(sitabutr_|examAuthorDraft_|parent_)/i.test(k)) keys.push(k);
      }
      keys.forEach(function (k) { localStorage.removeItem(k); });
    } catch (_e) {}
  }

  global.SitabutrSecurity = {
    escapeHtml: escapeHtml,
    sanitizeUrl: sanitizeUrl,
    getSessionToken: getSessionToken,
    getSessionUser: getSessionUser,
    setSession: setSession,
    clearSession: clearSession
  };
})(window);
