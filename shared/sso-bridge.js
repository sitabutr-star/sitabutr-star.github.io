(function (global) {
  "use strict";

  var THEME_KEY = "sitabutr_theme_v1";

  function getUser() {
    try {
      if (global.SitabutrSecurity && typeof global.SitabutrSecurity.getUser === "function") {
        var u = global.SitabutrSecurity.getUser();
        if (u) return u;
      }
      if (global.parent && global.parent !== global && global.parent.SitabutrSecurity) {
        var pu = global.parent.SitabutrSecurity.getUser();
        if (pu) return pu;
      }
      var raw = sessionStorage.getItem("sitabutr_portal_user_v1") || localStorage.getItem("sitabutr_portal_user_v1");
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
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
