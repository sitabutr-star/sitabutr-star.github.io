(function (global) {
  "use strict";

  var COOLDOWN_PREFIX = "sitabutr_form_cd_v1_";

  function validateThaiId(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.length !== 13) return false;
    if (/^(\d)\1{12}$/.test(digits)) return false;
    if (digits === "1234567890123") return false;
    var sum = 0;
    for (var i = 0; i < 12; i++) {
      sum += parseInt(digits.charAt(i), 10) * (13 - i);
    }
    var check = (11 - (sum % 11)) % 10;
    return check === parseInt(digits.charAt(12), 10);
  }

  function checkCooldown(formKey, seconds) {
    var sec = Number(seconds || 60);
    try {
      var last = Number(localStorage.getItem(COOLDOWN_PREFIX + formKey) || 0);
      var diff = (Date.now() - last) / 1000;
      if (last && diff < sec) {
        return { allowed: false, waitSeconds: Math.ceil(sec - diff) };
      }
    } catch (_e) {}
    return { allowed: true, waitSeconds: 0 };
  }

  function recordSubmit(formKey) {
    try {
      localStorage.setItem(COOLDOWN_PREFIX + formKey, String(Date.now()));
    } catch (_e) {}
  }

  function renderOverlay(title, message, requireCode, formKey) {
    var existing = document.getElementById("sitabutr-form-gate-overlay");
    if (existing) existing.remove();
    var ov = document.createElement("div");
    ov.id = "sitabutr-form-gate-overlay";
    ov.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.86);backdrop-filter:blur(6px);" +
      "display:flex;align-items:center;justify-content:center;padding:20px;font-family:'TH Sarabun New','Sarabun',sans-serif;";
    var card = document.createElement("div");
    card.style.cssText =
      "width:min(440px,100%);background:#ffffff;border-radius:18px;padding:26px 24px;text-align:center;" +
      "box-shadow:0 24px 60px rgba(0,0,0,0.35);color:#0f172a;";
    card.innerHTML =
      '<div style="width:58px;height:58px;border-radius:50%;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;background:#eff6ff;color:#1d4ed8;font-size:26px;">' +
        '<i class="fas ' + (requireCode ? "fa-key" : "fa-lock") + '"></i>' +
      "</div>" +
      '<h2 style="margin:0 0 8px;font-size:1.35rem;font-weight:800;">' + title + "</h2>" +
      '<p style="margin:0 0 16px;font-size:1.05rem;color:#475569;line-height:1.5;">' + message + "</p>";

    if (requireCode) {
      var inp = document.createElement("input");
      inp.type = "text";
      inp.placeholder = "กรอกรหัสเปิดฟอร์ม (Access Code)";
      inp.style.cssText =
        "width:100%;padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:1.1rem;text-align:center;margin-bottom:12px;box-sizing:border-box;";
      var err = document.createElement("div");
      err.style.cssText = "color:#dc2626;font-size:0.95rem;margin-bottom:10px;display:none;";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "ยืนยันรหัสเปิดฟอร์ม";
      btn.style.cssText =
        "width:100%;padding:11px;border:none;border-radius:10px;background:#1d4ed8;color:#ffffff;font-weight:700;font-size:1.05rem;cursor:pointer;";
      btn.onclick = async function () {
        var code = inp.value.trim();
        if (!code) { err.textContent = "กรุณากรอกรหัสเปิดฟอร์ม"; err.style.display = "block"; return; }
        btn.disabled = true;
        try {
          var res = await global.SitabutrAPI.call("auth-api", "verifyFormAccessCode", [formKey, code]);
          if (res && res.valid) {
            ov.remove();
          } else {
            err.textContent = "รหัสเปิดฟอร์มไม่ถูกต้อง กรุณาติดต่อเจ้าหน้าที่";
            err.style.display = "block";
          }
        } catch (_e) {
          err.textContent = "ไม่สามารถตรวจสอบรหัสได้";
          err.style.display = "block";
        } finally {
          btn.disabled = false;
        }
      };
      card.appendChild(inp);
      card.appendChild(err);
      card.appendChild(btn);
    } else {
      var backBtn = document.createElement("a");
      backBtn.href = "../../index.html";
      backBtn.textContent = "กลับหน้าหลักโรงเรียน";
      backBtn.style.cssText =
        "display:inline-block;padding:10px 22px;border-radius:10px;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:700;font-size:1.05rem;";
      card.appendChild(backBtn);
    }
    ov.appendChild(card);
    document.body.appendChild(ov);
  }

  async function initGate(formKey) {
    try {
      if (global.SitabutrSSO && !global.SitabutrSSO.isGuest() && global.SitabutrSSO.getToken()) {
        return;
      }
      if (!global.SitabutrAPI) return;
      var st = await global.SitabutrAPI.call("auth-api", "getFormGateStatus", [formKey]);
      if (!st) return;
      if (!st.isOpen) {
        renderOverlay("ปิดรับสมัครชั่วคราว", st.closedMessage || "ขณะนี้ปิดรับสมัคร กรุณาติดต่อห้องธุรการ", false, formKey);
      } else if (st.requiresCode) {
        renderOverlay("กรุณากรอกรหัสเปิดฟอร์ม", "กรอกรหัสที่ได้รับจากทางโรงเรียนเพื่อเข้ากรอกใบสมัคร", true, formKey);
      }
    } catch (_e) {}
  }

  global.SitabutrFormGate = {
    initGate: initGate,
    validateThaiId: validateThaiId,
    checkCooldown: checkCooldown,
    recordSubmit: recordSubmit
  };
})(window);
