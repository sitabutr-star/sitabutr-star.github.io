(function () {
  "use strict";

  var PARENT_TOKEN_KEY = "sitabutr_parent_token_v1";
  var PARENT_STU_KEY = "sitabutr_parent_student_v1";
  var currentStudent = null;
  var deferredPrompt = null;

  function esc(v) {
    return window.SitabutrSecurity ? window.SitabutrSecurity.escapeHtml(v) : String(v || "");
  }

  function saveParentSession(stu, tok) {
    try {
      localStorage.setItem(PARENT_TOKEN_KEY, tok);
      localStorage.setItem(PARENT_STU_KEY, JSON.stringify(stu));
    } catch (_e) {}
  }

  function clearParentSession() {
    try {
      localStorage.removeItem(PARENT_TOKEN_KEY);
      localStorage.removeItem(PARENT_STU_KEY);
    } catch (_e) {}
  }

  function showDashboard(stu) {
    currentStudent = stu;
    document.getElementById("login-gate").style.display = "none";
    document.getElementById("parent-shell").style.display = "block";
    document.getElementById("nav-stu-name").textContent = stu.fullName || stu.studentId;
    document.getElementById("nav-stu-room").textContent = (stu.room || "-") + " • รหัส " + stu.studentId;
    loadTab("overview");
  }

  async function loadTab(tab) {
    document.querySelectorAll(".tab-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === tab);
    });
    var view = document.getElementById("dash-content");
    view.innerHTML = '<div class="panel-card">กำลังโหลดข้อมูล...</div>';
    if (!currentStudent) return;
    var sid = currentStudent.studentId;

    try {
      if (tab === "overview") {
        var [wallet, grades] = await Promise.all([
          window.SitabutrAPI.call("parent-api", "apiGetWallet", [sid]),
          window.SitabutrAPI.call("parent-api", "apiGetGrades", [sid])
        ]);
        view.innerHTML =
          '<div class="kpi-grid">' +
            '<div class="kpi-box"><div class="kpi-label">ชื่อ-สกุลนักเรียน</div><div class="kpi-val" style="font-size:1.1rem;">' + esc(currentStudent.fullName) + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">ระดับชั้น / ห้อง</div><div class="kpi-val">' + esc(currentStudent.room || "-") + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">ยอดเงินคงเหลือ (Smart Card)</div><div class="kpi-val" style="color:#0369a1;">' + Number(wallet.balance || 0).toFixed(2) + ' บาท</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">รายการเช็คชื่อล่าสุด</div><div class="kpi-val">' + ((grades.attendance || []).length) + ' รายการ</div></div>' +
          '</div>' +
          '<div class="panel-card"><h3 style="margin-top:0;">ข้อมูลบัตรประจำตัวและบัญชี</h3>' +
            '<p style="margin:0;color:#475569;">รหัสบัตร Mifare UID: <strong>' + esc(wallet.cardNumber || "-") + '</strong></p>' +
          '</div>';
      } else if (tab === "grades") {
        var g = await window.SitabutrAPI.call("parent-api", "apiGetGrades", [sid]);
        var rows = (g.grades || []).map(function (r) {
          return '<tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;">' + esc(r.subject_code || "-") + '</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">' + esc(r.total_score ?? "-") + '</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;">' + esc(r.grade || "-") + '</td></tr>';
        }).join("");
        view.innerHTML = '<div class="panel-card"><h3 style="margin-top:0;">ผลการเรียน (ปพ.6)</h3>' +
          (rows ? '<table style="width:100%;border-collapse:collapse;"><thead><tr style="background:#f8fafc;text-align:left;"><th style="padding:8px;">รหัสวิชา</th><th style="padding:8px;">คะแนนรวม</th><th style="padding:8px;">เกรด</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p style="color:#475569;">ยังไม่มีข้อมูลผลการเรียนในภาคเรียนนี้</p>') +
          '</div>';
      } else if (tab === "wallet") {
        var w = await window.SitabutrAPI.call("parent-api", "apiGetWallet", [sid]);
        var txs = (w.transactions || []).map(function (t) {
          return '<li style="padding:8px 0;border-bottom:1px solid #f1f5f9;">' + esc(t.tx_type || "-") + ': <strong>' + Number(t.amount || 0).toFixed(2) + ' บาท</strong> (' + esc(t.note || "-") + ')</li>';
        }).join("");
        view.innerHTML = '<div class="panel-card"><h3 style="margin-top:0;">กระเป๋าเงิน Smart Wallet</h3>' +
          '<p>ยอดเงินคงเหลือปัจจุบัน: <strong style="color:#0369a1;font-size:1.25rem;">' + Number(w.balance || 0).toFixed(2) + ' บาท</strong></p>' +
          '<h4>ประวัติรายการล่าสุด</h4><ul style="padding-left:18px;margin:0;">' + (txs || '<li style="color:#475569;">ยังไม่มีรายการเคลื่อนไหว</li>') + '</ul></div>';
      } else if (tab === "timetable") {
        var tt = await window.SitabutrAPI.call("parent-api", "apiGetTimetable", [sid, currentStudent.room]);
        view.innerHTML = '<div class="panel-card"><h3 style="margin-top:0;">ตารางเรียนห้อง ' + esc(tt.room || "-") + '</h3>' +
          '<p style="color:#475569;">จำนวนคาบเรียนที่บันทึกไว้: ' + ((tt.schedules || []).length) + ' รายการ</p></div>';
      } else if (tab === "pr") {
        var pr = await window.SitabutrAPI.call("parent-api", "apiGetAnnouncements", []);
        var list = (pr.announcements || []).map(function (a) {
          return '<div style="padding:12px 0;border-bottom:1px solid #e2e8f0;"><div style="font-weight:700;">' + esc(a.title || "ประกาศ") + '</div><div style="font-size:0.85rem;color:#475569;">' + esc(a.content || "") + '</div></div>';
        }).join("");
        view.innerHTML = '<div class="panel-card"><h3 style="margin-top:0;">ข่าวประชาสัมพันธ์โรงเรียน</h3>' + (list || '<p style="color:#475569;">ยังไม่มีประกาศในขณะนี้</p>') + '</div>';
      } else if (tab === "requests") {
        var reqs = await window.SitabutrAPI.call("parent-api", "apiGetDocRequests", [sid]);
        var reqList = (reqs.requests || []).map(function (r) {
          return '<li>' + esc(r.request_no) + ' — ' + esc(r.doc_type) + ' (' + esc(r.status) + ')</li>';
        }).join("");
        view.innerHTML = '<div class="panel-card"><h3 style="margin-top:0;">ยื่นคำร้องขอเอกสาร (ปพ.1 / ปพ.7)</h3>' +
          '<form id="doc-req-form" style="display:grid;gap:10px;max-width:460px;">' +
            '<select id="doc-type" style="padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit;"><option value="ปพ.7 (ใบรับรองการเป็นนักเรียน)">ปพ.7 (ใบรับรองการเป็นนักเรียน)</option><option value="ปพ.1 (ระเบียนแสดงผลการเรียน)">ปพ.1 (ระเบียนแสดงผลการเรียน)</option></select>' +
            '<input id="doc-purpose" type="text" placeholder="วัตถุประสงค์ในการนำไปใช้" required style="padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit;">' +
            '<button type="submit" class="bar-btn bar-btn-primary" style="justify-content:center;">ส่งคำร้องขอเอกสาร</button>' +
          '</form>' +
          '<div style="margin-top:16px;"><strong>ประวัติคำร้อง:</strong><ul>' + (reqList || '<li style="color:#475569;">ยังไม่มีคำร้อง</li>') + '</ul></div></div>';
        var form = document.getElementById("doc-req-form");
        if (form) {
          form.addEventListener("submit", async function (ev) {
            ev.preventDefault();
            var dt = document.getElementById("doc-type").value;
            var dp = document.getElementById("doc-purpose").value;
            await window.SitabutrAPI.call("parent-api", "apiSubmitDocRequest", [{ studentId: sid, docType: dt, purpose: dp, copies: 1 }]);
            loadTab("requests");
          });
        }
      }
    } catch (err) {
      view.innerHTML = '<div class="panel-card" style="color:#991b1b;">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
    }
  }

  document.getElementById("parent-login-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var sid = document.getElementById("p-student-id").value.trim();
    var pwd = document.getElementById("p-password").value.trim();
    var errBox = document.getElementById("p-login-error");
    var btn = document.getElementById("p-btn-submit");
    errBox.style.display = "none";
    btn.disabled = true;
    try {
      var res = await window.SitabutrAPI.call("parent-api", "apiLogin", [sid, pwd, true, { platform: navigator.platform || "Web" }]);
      if (res && res.success && res.token && res.student) {
        saveParentSession(res.student, res.token);
        showDashboard(res.student);
      } else {
        errBox.textContent = (res && res.message) || "เลขประจำตัวนักเรียนหรือรหัสผ่านไม่ถูกต้อง";
        errBox.style.display = "block";
      }
    } catch (err) {
      errBox.textContent = err.message || "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้";
      errBox.style.display = "block";
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("p-toggle-pwd").addEventListener("click", function () {
    var inp = document.getElementById("p-password");
    inp.type = inp.type === "password" ? "text" : "password";
  });

  document.getElementById("p-btn-logout").addEventListener("click", async function () {
    var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
    if (tok) { try { await window.SitabutrAPI.call("parent-api", "apiLogout", [tok]); } catch (_e) {} }
    clearParentSession();
    currentStudent = null;
    document.getElementById("parent-shell").style.display = "none";
    document.getElementById("login-gate").style.display = "flex";
    document.getElementById("p-password").value = "";
  });

  document.querySelectorAll(".tab-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      loadTab(b.getAttribute("data-tab"));
    });
  });

  // PWA Install Support
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var box = document.getElementById("p-pwa-native-box");
    if (box) box.style.display = "block";
  });
  window.triggerParentPwaInstall = async function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (_e) {}
    deferredPrompt = null;
    closeParentPwaModal();
  };
  window.openParentPwaModal = function () {
    if (deferredPrompt) { window.triggerParentPwaInstall(); return; }
    document.getElementById("p-pwa-modal").classList.add("open");
  };
  window.closeParentPwaModal = function () {
    document.getElementById("p-pwa-modal").classList.remove("open");
  };
  document.getElementById("p-btn-pwa").addEventListener("click", window.openParentPwaModal);
  document.getElementById("p-btn-nav-pwa").addEventListener("click", window.openParentPwaModal);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    });
  }

  // Restore Session
  (async function () {
    var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
    if (!tok) return;
    try {
      var v = await window.SitabutrAPI.call("parent-api", "apiVerifySession", [tok]);
      if (v && v.valid && v.student) {
        saveParentSession(v.student, tok);
        showDashboard(v.student);
      } else {
        clearParentSession();
      }
    } catch (_e) {}
  })();
})();
