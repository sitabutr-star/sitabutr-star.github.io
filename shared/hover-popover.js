(function (global) {
  "use strict";

  var popEl = null;
  var hideTimer = null;
  var currentTarget = null;

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensurePopEl() {
    if (popEl && document.body && document.body.contains(popEl)) return popEl;
    popEl = document.createElement("div");
    popEl.className = "sita-hover-popover";
    popEl.setAttribute("role", "tooltip");
    popEl.addEventListener("mouseenter", function () {
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    });
    popEl.addEventListener("mouseleave", function () {
      scheduleHide();
    });
    document.body.appendChild(popEl);
    return popEl;
  }

  function scheduleHide() {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (popEl) popEl.classList.remove("open");
      currentTarget = null;
    }, 220);
  }

  function positionPopover(target) {
    if (!popEl || !target) return;
    var rect = target.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    var vh = window.innerHeight || document.documentElement.clientHeight || 768;
    var pw = popEl.offsetWidth || 340;
    var ph = popEl.offsetHeight || 220;

    var left = rect.left;
    if (left + pw > vw - 12) left = Math.max(12, vw - pw - 12);
    if (left < 12) left = 12;

    var top = rect.bottom + 8;
    if (top + ph > vh - 12) {
      top = Math.max(12, rect.top - ph - 8);
    }
    popEl.style.left = left + "px";
    popEl.style.top = top + "px";
  }

  function showFor(target) {
    if (!target || !document.body) return;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    var title = target.getAttribute("data-hover-title") || "";
    var rawItems = target.getAttribute("data-hover-items") || "";
    var content = target.getAttribute("data-hover-content") || "";
    if (!title && !rawItems && !content) return;

    var el = ensurePopEl();
    var html = "";
    if (title) {
      html += '<div class="sita-hover-popover__title">' + escapeHtml(title) + "</div>";
    }
    if (rawItems) {
      try {
        var arr = JSON.parse(rawItems);
        if (Array.isArray(arr) && arr.length) {
          arr.forEach(function (it) {
            html += '<div class="sita-hover-popover__item">' + escapeHtml(it) + "</div>";
          });
        }
      } catch (_e) {
        html += '<div class="sita-hover-popover__item">' + escapeHtml(rawItems) + "</div>";
      }
    }
    if (content) {
      html += '<div class="sita-hover-popover__item">' + escapeHtml(content).replace(/\n/g, "<br>") + "</div>";
    }
    el.innerHTML = html;
    el.classList.add("open");
    currentTarget = target;
    positionPopover(target);
  }

  document.addEventListener("mouseover", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-hover-title],[data-hover-items],[data-hover-content]") : null;
    if (!t) return;
    showFor(t);
  });

  document.addEventListener("mouseout", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-hover-title],[data-hover-items],[data-hover-content]") : null;
    if (!t) return;
    if (e.relatedTarget && (t.contains(e.relatedTarget) || (popEl && popEl.contains(e.relatedTarget)))) return;
    scheduleHide();
  });

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-hover-title],[data-hover-items],[data-hover-content]") : null;
    if (t && e.pointerType === "touch") {
      if (currentTarget === t && popEl && popEl.classList.contains("open")) {
        popEl.classList.remove("open");
        currentTarget = null;
      } else {
        showFor(t);
      }
      return;
    }
    if (popEl && popEl.classList.contains("open") && (!t) && !(popEl.contains(e.target))) {
      popEl.classList.remove("open");
      currentTarget = null;
    }
  });

  global.SitabutrHoverPopover = {
    showFor: showFor,
    hide: function () {
      if (popEl) popEl.classList.remove("open");
      currentTarget = null;
    }
  };
})(window);
