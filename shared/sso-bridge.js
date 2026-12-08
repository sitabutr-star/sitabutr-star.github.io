(function (global) {
  "use strict";

  var THEME_KEY = "sitabutr_theme_v1";

  var TOKEN_KEY = "sitabutr_portal_token_v1";
  var USER_KEY = "sitabutr_portal_user_v1";

  function getUser() {
    try {
      if (global.SitabutrSecurity && typeof global.SitabutrSecurity.getSessionUser === "function") {
        var u = global.SitabutrSecurity.getSessionUser();
        if (u) return u;
      }
      if (global.parent && global.parent !== global && global.parent.SitabutrSecurity && typeof global.parent.SitabutrSecurity.getSessionUser === "function") {
        var pu = global.parent.SitabutrSecurity.getSessionUser();
        if (pu) return pu;
      }
      var raw = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function getToken() {
    try {
      if (global.SitabutrSecurity && typeof global.SitabutrSecurity.getSessionToken === "function") {
        var t = global.SitabutrSecurity.getSessionToken();
        if (t) return t;
      }
      if (global.parent && global.parent !== global && global.parent.SitabutrSecurity && typeof global.parent.SitabutrSecurity.getSessionToken === "function") {
        var pt = global.parent.SitabutrSecurity.getSessionToken();
        if (pt) return pt;
      }
      return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
    } catch (_e) {
      return "";
    }
  }

  function getMode() {
    try {
      var sp = new URLSearchParams(global.location.search || "");
      return (sp.get("mode") || "").trim().toLowerCase();
    } catch (_e) {
      return "";
    }
  }

  function applyTheme(theme) {
    var t = theme === "dark" ? "dark" : "light";
    try { localStorage.setItem(THEME_KEY, t); } catch (_e) {}
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", t);
    }
    return t;
  }

  function getTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch (_e) {
      return "light";
    }
  }

  // Apply saved theme immediately inside sub-apps
  applyTheme(getTheme());

  global.addEventListener("message", function (ev) {
    if (!ev || !ev.data || typeof ev.data !== "object") return;
    if (ev.data.type === "SITABUTR_THEME") {
      applyTheme(ev.data.theme);
    } else if (ev.data.type === "SITABUTR_LANG" && global.SitabutrI18n) {
      global.SitabutrI18n.setLang(ev.data.lang, false);
    }
  });

  global.SitabutrSSO = {
    getUser: getUser,
    getToken: getToken,
    getMode: getMode,
    isAdmin: function () {
      var u = getUser();
      return Boolean(u && (u.isAdmin || u.isSystemAdmin));
    },
    isGuest: function () {
      var u = getUser();
      return Boolean(!u || u.isGuest);
    },
    getTheme: getTheme,
    applyTheme: applyTheme
  };
})(window);
