/* ============================================================================
   Sitabutr Bamrung School — Unified Auto-Detect Electronic Signature Engine
   Automatically detects signature blocks across all sub-apps & future pages,
   hydrates central executive/department-head signatures, and lets users sign
   directly on screen (mouse, touch, stylus) with transparent PNG export.
   ============================================================================ */
(function (global) {
  "use strict";
  if (global.SitabutrESign) return;

  var STYLE_ID = "sita-esign-styles";
  var isEnhancing = false;
  var scanTimer = null;

  function injectStyles() {
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
    var css = [
      ".sita-esign-slot{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:168px;min-height:46px;padding:4px 10px;margin:2px auto 3px;border:1.5px dashed #38bdf8;border-radius:10px;background:rgba(240,249,255,0.75);color:#0369a1;cursor:pointer;transition:all .15s;user-select:none;box-sizing:border-box;vertical-align:middle;}",
      ".sita-esign-slot:hover{background:#e0f2fe;border-color:#0284c7;transform:translateY(-1px);}",
      ".sita-esign-slot.has-sig{border-style:dashed;border-color:rgba(148,163,184,0.65);background:transparent;padding:2px 6px;}",
      ".sita-esign-slot.is-readonly{border:none !important;background:transparent !important;cursor:default !important;padding:0 !important;min-height:0 !important;pointer-events:none !important;transform:none !important;}",
      ".sita-esign-slot.is-readonly:not(.has-sig){display:none !important;}",
      ".sita-esign-hint{font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:5px;line-height:1.2;}",
      ".sita-esign-img{display:block;max-height:48px;max-width:190px;object-fit:contain;margin:0 auto;}",
      "html[data-theme='dark'] .sita-esign-slot{background:rgba(15,23,42,0.55);border-color:#38bdf8;color:#7dd3fc;}",
      "html[data-theme='dark'] .sita-esign-slot.has-sig{background:rgba(255,255,255,0.92);border-color:#94a3b8;}",
      ".sita-esign-backdrop{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.62);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;}",
      ".sita-esign-modal{width:min(540px,96vw);background:#ffffff;color:#0f172a;border-radius:18px;box-shadow:0 24px 56px rgba(15,23,42,0.32);border:1px solid #cbd5e1;overflow:hidden;font-family:var(--sita-font-ui,'Noto Sans Thai',sans-serif);}",
      ".sita-esign-mhead{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:#0f2b6c;color:#ffffff;}",
      ".sita-esign-mtitle{font-size:16px;font-weight:700;margin:0;display:flex;align-items:center;gap:8px;}",
      ".sita-esign-mclose{background:rgba(255,255,255,0.16);border:none;color:#ffffff;width:32px;height:32px;border-radius:8px;font-size:18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}",
      ".sita-esign-mbody{padding:16px 18px;}",
      ".sita-esign-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;}",
      ".sita-esign-colors{display:inline-flex;align-items:center;gap:8px;}",
      ".sita-esign-cbtn{width:26px;height:26px;border-radius:999px;border:2px solid #cbd5e1;cursor:pointer;transition:transform .12s;}",
      ".sita-esign-cbtn.active{border-color:#f59e0b;transform:scale(1.15);box-shadow:0 0 0 2px rgba(245,158,11,0.35);}",
      ".sita-esign-modal .sita-esign-tbtn{border:1px solid #cbd5e1 !important;background:#f8fafc !important;color:#0f172a !important;border-radius:8px;padding:6px 11px;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px;}",
      ".sita-esign-modal .sita-esign-tbtn:hover{background:#e2e8f0 !important;color:#0f172a !important;}",
      ".sita-esign-canvas-wrap{position:relative;border:2px dashed #94a3b8;border-radius:14px;background:#ffffff;overflow:hidden;}",
      ".sita-esign-canvas{display:block;width:100%;height:220px;touch-action:none;cursor:crosshair;}",
      ".sita-esign-guide{position:absolute;left:24px;right:24px;bottom:42px;border-bottom:1px dotted #cbd5e1;pointer-events:none;}",
      ".sita-esign-mfoot{display:flex;justify-content:flex-end;gap:10px;padding:12px 18px;background:#f8fafc;border-top:1px solid #e2e8f0;}",
      ".sita-esign-modal .sita-esign-btn-cancel{border:1px solid #cbd5e1 !important;background:#ffffff !important;color:#0f172a !important;border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer;}",
      ".sita-esign-modal .sita-esign-btn-cancel:hover{background:#f1f5f9 !important;color:#0f172a !important;}",
      ".sita-esign-modal .sita-esign-btn-save{border:none !important;background:#1d4ed8 !important;color:#ffffff !important;border-radius:10px;padding:9px 18px;font-weight:700;cursor:pointer;}",
      ".sita-esign-modal .sita-esign-btn-save:hover{background:#1e40af !important;color:#ffffff !important;}",
      "html[data-theme='dark'] .sita-esign-modal{background:#1e293b;color:#f8fafc;border-color:#334155;}",
      "html[data-theme='dark'] .sita-esign-mfoot{background:#0f172a;border-top-color:#334155;}",
      "html[data-theme='dark'] .sita-esign-modal .sita-esign-tbtn,html[data-theme='dark'] .sita-esign-modal .sita-esign-btn-cancel{background:#0f172a !important;color:#f8fafc !important;border-color:#475569 !important;}",
      "@media print{.sita-esign-slot{border:none !important;background:transparent !important;padding:0 !important;min-height:0 !important;margin:0 auto 2px !important;}.sita-esign-slot:not(.has-sig),.sita-esign-hint,.sita-esign-backdrop{display:none !important;}}"
    ].join("\n");
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function trimCanvasToPng(srcCanvas) {
    var w = srcCanvas.width;
    var h = srcCanvas.height;
    var ctx = srcCanvas.getContext("2d");
    var imgData = ctx.getImageData(0, 0, w, h).data;
    var minX = w, minY = h, maxX = -1, maxY = -1;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        if (imgData[(y * w + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return "";
    var pad = 10;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    var out = document.createElement("canvas");
    out.width = Math.max(1, maxX - minX + 1);
    out.height = Math.max(1, maxY - minY + 1);
    out.getContext("2d").drawImage(srcCanvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  }

  function openPad(opts) {
    injectStyles();
    var o = opts || {};
    var title = o.title || "ลงลายมือชื่ออิเล็กทรอนิกส์ (E-Signature)";
    var penColor = "#0f2b6c";
    var strokes = [];
    var currentStroke = null;

    var backdrop = document.createElement("div");
    backdrop.className = "sita-esign-backdrop";
    backdrop.setAttribute("data-esign-ignore", "1");
    backdrop.innerHTML =
      '<div class="sita-esign-modal" role="dialog" aria-modal="true">' +
        '<div class="sita-esign-mhead">' +
          '<h3 class="sita-esign-mtitle"><i class="fas fa-pen-nib"></i> <span>' + title.replace(/</g, "&lt;") + "</span></h3>" +
          '<button type="button" class="sita-esign-mclose" aria-label="ปิด">&times;</button>' +
        "</div>" +
        '<div class="sita-esign-mbody">' +
          '<div class="sita-esign-toolbar">' +
            '<div class="sita-esign-colors">' +
              '<span style="font-size:13px;font-weight:700;">สีหมึก:</span>' +
              '<button type="button" class="sita-esign-cbtn active" data-color="#0f2b6c" style="background:#0f2b6c;" title="น้ำเงินปากกา"></button>' +
              '<button type="button" class="sita-esign-cbtn" data-color="#000000" style="background:#000000;" title="ดำ"></button>' +
            "</div>" +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="sita-esign-tbtn" data-action="undo"><i class="fas fa-rotate-left"></i> ย้อนกลับ</button>' +
              '<button type="button" class="sita-esign-tbtn" data-action="clear"><i class="fas fa-eraser"></i> ล้าง/เซ็นใหม่</button>' +
            "</div>" +
          "</div>" +
          '<div class="sita-esign-canvas-wrap">' +
            '<canvas class="sita-esign-canvas"></canvas>' +
            '<div class="sita-esign-guide"></div>' +
          "</div>" +
          '<div style="font-size:12px;color:#64748b;margin-top:8px;">วาดลายเซ็นด้วยเมาส์, นิ้วมือ หรือปากกา Stylus บนหน้าจอ (บันทึกเป็น PNG พื้นหลังโปร่งใส)</div>' +
        "</div>" +
        '<div class="sita-esign-mfoot">' +
          '<button type="button" class="sita-esign-btn-cancel" data-action="cancel">ยกเลิก</button>' +
          '<button type="button" class="sita-esign-btn-save" data-action="save"><i class="fas fa-check"></i> ยืนยันลายเซ็น</button>' +
        "</div>" +
      "</div>";

    document.body.appendChild(backdrop);
    if (global.SitabutrI18n && typeof global.SitabutrI18n.translateTree === "function") {
      try { global.SitabutrI18n.translateTree(backdrop); } catch (_) {}
    }

    var canvas = backdrop.querySelector("canvas");
    var dpr = Math.max(1, Math.min(2, global.devicePixelRatio || 1));
    var rect = canvas.getBoundingClientRect();
    var cssW = rect.width || 480;
    var cssH = rect.height || 220;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    function redraw() {
      ctx.clearRect(0, 0, cssW, cssH);
      for (var i = 0; i < strokes.length; i++) {
        var st = strokes[i];
        if (!st.pts.length) continue;
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(st.pts[0].x, st.pts[0].y);
        if (st.pts.length === 1) {
          ctx.lineTo(st.pts[0].x + 0.1, st.pts[0].y + 0.1);
        } else {
          for (var j = 1; j < st.pts.length; j++) {
            ctx.lineTo(st.pts[j].x, st.pts[j].y);
          }
        }
        ctx.stroke();
      }
    }

    function getPos(ev) {
      var r = canvas.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    }

    canvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(ev.pointerId); } catch (_e) {}
      }
      currentStroke = { color: penColor, pts: [getPos(ev)] };
      strokes.push(currentStroke);
      redraw();
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (!currentStroke) return;
      ev.preventDefault();
      currentStroke.pts.push(getPos(ev));
      redraw();
    });

    function endStroke() {
      currentStroke = null;
    }
    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    backdrop.querySelectorAll(".sita-esign-cbtn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        backdrop.querySelectorAll(".sita-esign-cbtn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        penColor = btn.getAttribute("data-color") || "#0f2b6c";
      });
    });

    backdrop.querySelector('[data-action="undo"]').addEventListener("click", function () {
      strokes.pop();
      redraw();
    });
    backdrop.querySelector('[data-action="clear"]').addEventListener("click", function () {
      strokes = [];
      redraw();
    });

    function closeModal() {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }
    backdrop.querySelector(".sita-esign-mclose").addEventListener("click", closeModal);
    backdrop.querySelector('[data-action="cancel"]').addEventListener("click", closeModal);
    backdrop.addEventListener("click", function (ev) {
      if (ev.target === backdrop) closeModal();
    });

    backdrop.querySelector('[data-action="save"]').addEventListener("click", function () {
      var png = trimCanvasToPng(canvas);
      closeModal();
      if (typeof o.onSave === "function") o.onSave(png);
    });
  }

  function detectRoleKey(el) {
    var explicit = el.getAttribute("data-esign-role");
    if (explicit) return explicit;
    var box = el.closest(".print-sig-col, .sig-box, .duty-sign-block, .sita-wall-pdf-sign-col, td") || el.parentElement;
    var ctxText = (box ? box.innerText || box.textContent || "" : "") + " " + (el.innerText || el.textContent || "");
    if (/รองผู้อำนวยการ|Deputy Director/i.test(ctxText)) return "deputy_academic";
    if (/ผู้อำนวยการ|School Director|Director of/i.test(ctxText)) return "director";
    if (/หัวหน้างานวิชาการ|นายทะเบียน|หัวหน้าฝ่ายบริหารงานวิชาการ/.test(ctxText)) return "head_academic";
    if (/วัดผล|เจ้าหน้าที่วิชาการ/.test(ctxText)) return "academic_staff";
    if (/บริหารงานบุคคล|งบประมาณ/.test(ctxText)) return "head_personnel";
    if (/กิจการนักเรียน/.test(ctxText)) return "head_student_affairs";
    if (/บริหารงานทั่วไป|สื่อสารองค์กร/.test(ctxText)) return "head_general";
    if (/ปฐมวัย/.test(ctxText)) return "head_kindergarten";
    if (/พยาบาล/.test(ctxText)) return "head_nurse";
    if (/สวัสดิการ|การเงิน/.test(ctxText)) return "head_welfare";
    return "custom";
  }

  function applySlotImage(slot, dataUrl) {
    if (!slot) return;
    if (dataUrl && dataUrl.indexOf("data:image/") === 0) {
      slot.classList.add("has-sig");
      slot.innerHTML = '<img class="sita-esign-img" src="' + dataUrl.replace(/"/g, "&quot;") + '" alt="ลายเซ็นอิเล็กทรอนิกส์">';
      slot.title = slot.classList.contains("is-readonly") ? "ลายเซ็นจากฐานข้อมูลกลาง" : "คลิกเพื่อเซ็นชื่อใหม่";
    } else {
      slot.classList.remove("has-sig");
      if (slot.classList.contains("is-readonly")) {
        slot.innerHTML = "";
        slot.title = "";
      } else {
        slot.innerHTML = '<span class="sita-esign-hint"><i class="fas fa-pen-nib"></i> คลิกเพื่อเซ็นชื่อ</span>';
        slot.title = "คลิกเพื่อเซ็นผ่านหน้าจอ";
      }
    }
  }

  function hydrateSlotFromCentral(slot) {
    if (!slot || slot.getAttribute("data-user-signed") === "1") return;
    var roleKey = slot.getAttribute("data-esign-slot-role") || "custom";
    if (roleKey === "custom") return;
    if (global.SitabutrAPI && typeof global.SitabutrAPI.getSignatory === "function") {
      var sig = global.SitabutrAPI.getSignatory(roleKey, "");
      if (sig && sig.signatureData) {
        applySlotImage(slot, sig.signatureData);
      }
    }
  }

  function createSlotForTarget(targetEl, roleKey) {
    if (targetEl.getAttribute("data-esign-bound") === "1") return;
    var parentBlock = targetEl.closest(".print-sig-col, .sig-box, .duty-sign-block") || targetEl.parentElement;
    if (parentBlock && parentBlock.querySelector("canvas, .sita-esign-slot")) return;
    targetEl.setAttribute("data-esign-bound", "1");

    var isCentralReadonly = (roleKey !== "custom");
    var slot = document.createElement("div");
    slot.className = "sita-esign-slot" + (isCentralReadonly ? " is-readonly" : "");
    slot.setAttribute("data-esign-slot-role", roleKey);
    slot.setAttribute("data-esign-ignore", "1");
    applySlotImage(slot, "");
    hydrateSlotFromCentral(slot);

    if (!isCentralReadonly) {
      slot.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        openPad({
          title: "เซ็นลายมือชื่ออิเล็กทรอนิกส์",
          onSave: function (png) {
            if (png) {
              slot.setAttribute("data-user-signed", "1");
              applySlotImage(slot, png);
              if (targetEl.tagName === "INPUT") {
                targetEl.style.display = "none";
              }
            }
          }
        });
      });
    }

    if (targetEl.tagName === "INPUT") {
      targetEl.parentNode.insertBefore(slot, targetEl);
    } else {
      targetEl.parentNode.insertBefore(slot, targetEl);
    }
  }

  function scanAndEnhance(root) {
    if (isEnhancing || typeof document === "undefined" || !document.body) return;
    isEnhancing = true;
    try {
      injectStyles();
      var base = root || document.body;
      if (!base || (base.closest && base.closest("[data-esign-ignore='1'], #signatoriesBody"))) return;

      var explicit = base.querySelectorAll("[data-esign-role], .sig-line, input[placeholder*='ลายมือชื่อ']");
      for (var i = 0; i < explicit.length; i++) {
        var el = explicit[i];
        if (el.closest("[data-esign-ignore='1'], #signatoriesBody")) continue;
        createSlotForTarget(el, detectRoleKey(el));
      }

      var candidates = base.querySelectorAll("div, p, span");
      var sigRegex = /(?:ลงชื่อ|\(ลงชื่อ\)|Signed)\s*\.{5,}/;
      for (var j = 0; j < candidates.length; j++) {
        var c = candidates[j];
        if (c.getAttribute("data-esign-bound") === "1") continue;
        if (c.closest("[data-esign-ignore='1'], #signatoriesBody, script, style")) continue;
        if (c.children.length > 2) continue;
        var txt = (c.textContent || "").trim();
        if (txt.length <= 160 && sigRegex.test(txt)) {
          createSlotForTarget(c, detectRoleKey(c));
        }
      }
    } finally {
      isEnhancing = false;
    }
  }

  function hydrateAllSlots() {
    if (typeof document === "undefined") return;
    var slots = document.querySelectorAll(".sita-esign-slot");
    for (var i = 0; i < slots.length; i++) {
      hydrateSlotFromCentral(slots[i]);
    }
  }

  function boot() {
    scanAndEnhance(document.body);
    if (typeof MutationObserver !== "undefined" && document.body) {
      var obs = new MutationObserver(function () {
        if (isEnhancing) return;
        clearTimeout(scanTimer);
        scanTimer = setTimeout(function () { scanAndEnhance(document.body); }, 120);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
    global.addEventListener("sitabutr:school-settings-ready", hydrateAllSlots);
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }

  global.SitabutrESign = {
    openPad: openPad,
    scanAndEnhance: scanAndEnhance,
    hydrateAllSlots: hydrateAllSlots
  };
})(window);
