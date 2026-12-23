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
    if (typeof window.initParentPushAndNotifs === "function") window.initParentPushAndNotifs();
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
    var pushEndpoint = "";
    try {
      if ("serviceWorker" in navigator) {
        var reg = await navigator.serviceWorker.getRegistration("./");
        var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          pushEndpoint = sub.endpoint || "";
          await sub.unsubscribe().catch(function () {});
        }
      }
    } catch (_e) {}
    if (window._parentNotifPollTimer) clearInterval(window._parentNotifPollTimer);
    if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
    if (tok) { try { await window.SitabutrAPI.call("parent-api", "apiLogout", [tok, pushEndpoint]); } catch (_e) {} }
    clearParentSession();
    currentStudent = null;
    if (typeof window._resetParentNotifState === "function") window._resetParentNotifState();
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

  // ================= PARENT PWA PUSH & NOTIFICATION DRAWER =================
  (function setupParentNotifications() {
    var drawerHtml =
      '<div id="parent-notif-backdrop" class="parent-notif-backdrop"></div>' +
      '<aside id="parent-notif-drawer" class="parent-notif-drawer" aria-label="การแจ้งเตือนของผู้ปกครอง">' +
        '<div class="parent-notif-head">' +
          '<div style="font-weight:700;font-size:1rem;"><i class="fas fa-bell" style="color:#facc15;margin-right:6px;"></i>แจ้งเตือนสำหรับผู้ปกครอง</div>' +
          '<button type="button" id="btn-close-parent-notif" class="modal-close" aria-label="ปิด"><i class="fas fa-times"></i></button>' +
        '</div>' +
        '<div class="parent-notif-controls">' +
          '<button type="button" id="btn-enable-parent-push" class="parent-push-btn">' +
            '<i class="fas fa-mobile-screen-button"></i> <span>เปิดรับแจ้งเตือนบนมือถือเครื่องนี้ (PWA Push)</span>' +
          '</button>' +
          '<button type="button" id="btn-test-parent-push" class="parent-push-btn parent-push-btn-secondary">' +
            '<i class="fas fa-paper-plane" style="color:#0284c7;"></i> <span>ทดสอบส่งแจ้งเตือนเข้าเครื่องนี้</span>' +
          '</button>' +
          '<div id="parent-push-status" style="font-size:0.84rem;">สถานะ: กำลังตรวจสอบ...</div>' +
          '<details id="parent-push-os-guide" style="font-size:0.8rem;background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:8px 10px;">' +
            '<summary style="cursor:pointer;font-weight:700;color:#0369a1;"><i class="fas fa-circle-info"></i> วิธีตั้งค่าให้แจ้งเตือนเข้าทุกโหมด (iOS / Android)</summary>' +
            '<div style="margin-top:6px;line-height:1.5;">' +
              '<div><strong>iPhone / iPad (iOS):</strong> กดปุ่ม <strong>แชร์ (Share)</strong> → <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong> แล้วเปิดแอปจากไอคอนหน้าจอ</div>' +
              '<div style="margin-top:4px;"><strong>Android:</strong> หากมือถือประหยัดแบตเข้มงวด (Xiaomi/OPPO/Vivo) ให้ตั้งค่าแบตเตอรี่ของ Chrome เป็น <strong>ไม่จำกัด (Unrestricted)</strong></div>' +
            '</div>' +
          '</details>' +
        '</div>' +
        '<div id="parent-notif-list" style="flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:10px;">' +
          '<div style="text-align:center;opacity:0.7;padding:24px 0;">ยังไม่มีการแจ้งเตือน</div>' +
        '</div>' +
      '</aside>' +
      '<div id="parent-notif-toast" class="parent-notif-toast" role="status" aria-live="polite"></div>';
    document.body.insertAdjacentHTML("beforeend", drawerHtml);

    var lastSeenNotifId = "";
    var toastTimer = null;

    function showParentToast(msg) {
      var t = document.getElementById("parent-notif-toast");
      if (!t) return;
      t.textContent = String(msg || "");
      t.classList.add("show");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { t.classList.remove("show"); }, 4200);
    }

    function urlBase64ToUint8Array(base64String) {
      var padding = "=".repeat((4 - (base64String.length % 4)) % 4);
      var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
      var rawData = window.atob(base64);
      var outputArray = new Uint8Array(rawData.length);
      for (var i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
      return outputArray;
    }

    function updateParentPushStatusText() {
      var el = document.getElementById("parent-push-status");
      var btn = document.getElementById("btn-enable-parent-push");
      if (!el) return;
      var isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
      var isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
      if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        el.textContent = isIos && !isStandalone
          ? "สำหรับ iPhone/iPad: กรุณากด แชร์ → เพิ่มไปยังหน้าจอโฮม (Add to Home Screen) ก่อนจึงจะรับ Push ได้"
          : "เบราว์เซอร์นี้ไม่รองรับ Web Push (ดูประวัติแจ้งเตือนในกระดิ่งนี้ได้)";
        if (btn) btn.style.display = "none";
        return;
      }
      if (Notification.permission === "granted") {
        el.innerHTML = '<span style="color:#15803d;font-weight:700;"><i class="fas fa-circle-check"></i> เปิดรับแจ้งเตือน PWA Push บนเครื่องนี้แล้ว</span>';
        if (btn) btn.style.display = "none";
      } else if (Notification.permission === "denied") {
        el.innerHTML = '<span style="color:#b91c1c;font-weight:600;">การแจ้งเตือนถูกปิดกั้นในเบราว์เซอร์ กรุณาอนุญาตในการตั้งค่า</span>';
      } else {
        el.textContent = "กดปุ่มด้านบนเพื่อรับแจ้งเตือนการเข้า-ออกโรงเรียน ห้องพยาบาล และกระเป๋าเงินทันที";
      }
    }

    async function syncParentPushSubscription(requestPermission) {
      try {
        var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
        if (!tok || !currentStudent) return false;
        if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
          updateParentPushStatusText();
          return false;
        }
        var perm = Notification.permission;
        if (perm === "default" && requestPermission) {
          perm = await Notification.requestPermission();
        }
        updateParentPushStatusText();
        if (perm !== "granted") return false;
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if (!sub) {
          var vapidRes = await window.SitabutrAPI.call("parent-api", "getVapidPublicKey", []);
          var pubKey = vapidRes && vapidRes.publicKey;
          if (!pubKey) return false;
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(pubKey),
          });
        }
        var label = (navigator.platform || "Device") + " • " + (window.innerWidth < 768 ? "Mobile" : "Desktop");
        var regRes = await window.SitabutrAPI.call("parent-api", "registerPushSubscription", [tok, sub.toJSON(), label, navigator.platform || "PWA"]);
        return Boolean(regRes && regRes.success !== false);
      } catch (_e) {
        return false;
      }
    }

    async function refreshParentNotifications(showNewToast) {
      try {
        var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
        if (!tok || !currentStudent) return;
        var res = await window.SitabutrAPI.call("parent-api", "getMyNotifications", [tok, 30]);
        if (!res || !res.success) return;
        var badge = document.getElementById("parent-notif-badge");
        var unread = Number(res.unreadCount || 0);
        if (badge) {
          badge.textContent = unread > 99 ? "99+" : String(unread);
          badge.style.display = unread > 0 ? "inline-flex" : "none";
        }
        if (navigator.setAppBadge && navigator.clearAppBadge) {
          if (unread > 0) navigator.setAppBadge(unread).catch(function () {});
          else navigator.clearAppBadge().catch(function () {});
        }
        var items = Array.isArray(res.notifications) ? res.notifications : [];
        if (items.length > 0 && showNewToast && lastSeenNotifId && items[0].id !== lastSeenNotifId) {
          showParentToast(items[0].title + " — " + items[0].body);
        }
        if (items.length > 0) lastSeenNotifId = items[0].id;
        var listEl = document.getElementById("parent-notif-list");
        if (listEl) {
          if (items.length === 0) {
            listEl.innerHTML = '<div style="text-align:center;opacity:0.7;padding:24px 0;">ยังไม่มีการแจ้งเตือน</div>';
          } else {
            var catLabels = {
              face_scan: "สแกนหน้า", attendance: "เวลาเรียน", nurse: "ห้องพยาบาล",
              wallet: "กระเป๋าเงิน", pr: "ประกาศ", test: "ทดสอบ"
            };
            listEl.innerHTML = items.map(function (n) {
              var dt = n.created_at ? new Date(n.created_at).toLocaleString("th-TH") : "";
              var bg = n.is_read ? "rgba(148,163,184,0.10)" : "rgba(2,132,199,0.10)";
              var catTxt = catLabels[n.category] || n.category || "แจ้งเตือน";
              return '<div style="padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;background:' + bg + ';">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:2px;">' +
                  '<span style="font-weight:700;font-size:0.94rem;">' + esc(n.title) + '</span>' +
                  '<span style="font-size:0.74rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#e0f2fe;color:#0369a1;white-space:nowrap;">' + esc(catTxt) + '</span>' +
                '</div>' +
                '<div style="font-size:0.88rem;margin-top:2px;">' + esc(n.body) + '</div>' +
                '<div style="font-size:0.76rem;opacity:0.75;margin-top:4px;">' + esc(dt) + '</div>' +
              '</div>';
            }).join("");
          }
        }
      } catch (_e) {}
    }

    function openParentNotifDrawer() {
      updateParentPushStatusText();
      document.getElementById("parent-notif-backdrop").classList.add("open");
      document.getElementById("parent-notif-drawer").classList.add("open");
      refreshParentNotifications(false);
      var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
      if (tok) {
        window.SitabutrAPI.call("parent-api", "markNotificationsRead", [tok]).then(function () {
          var b = document.getElementById("parent-notif-badge");
          if (b) b.style.display = "none";
          if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
        }).catch(function () {});
      }
    }
    function closeParentNotifDrawer() {
      document.getElementById("parent-notif-backdrop").classList.remove("open");
      document.getElementById("parent-notif-drawer").classList.remove("open");
    }

    var bellBtn = document.getElementById("btn-parent-notif");
    if (bellBtn) bellBtn.addEventListener("click", openParentNotifDrawer);
    document.getElementById("btn-close-parent-notif").addEventListener("click", closeParentNotifDrawer);
    document.getElementById("parent-notif-backdrop").addEventListener("click", closeParentNotifDrawer);

    document.getElementById("btn-enable-parent-push").addEventListener("click", function () {
      syncParentPushSubscription(true).then(function (ok) {
        if (ok) showParentToast("เปิดรับแจ้งเตือนบนมือถือเครื่องนี้ (PWA Push) เรียบร้อยแล้ว");
        else showParentToast("กรุณาอนุญาตการแจ้งเตือน (Notifications) ในเบราว์เซอร์ก่อน");
      });
    });

    document.getElementById("btn-test-parent-push").addEventListener("click", async function () {
      var btn = document.getElementById("btn-test-parent-push");
      var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
      if (!tok) return;
      var origHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>กำลังส่งทดสอบ...</span>';
      try {
        var ok = await syncParentPushSubscription(true);
        if (!ok) {
          showParentToast("กรุณาอนุญาตการแจ้งเตือน (Notifications) บนเครื่องนี้ก่อนทดสอบ");
          return;
        }
        var reg = await navigator.serviceWorker.ready;
        var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
        var res = await window.SitabutrAPI.call("parent-api", "sendTestPush", [tok, sub ? sub.endpoint : ""]);
        showParentToast((res && res.message) || (res && res.success ? "ส่งแจ้งเตือนทดสอบเรียบร้อยแล้ว" : "ไม่สามารถส่งแจ้งเตือนทดสอบได้"));
      } catch (_e) {
        showParentToast("เกิดข้อผิดพลาดในการทดสอบแจ้งเตือน");
      } finally {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", function (ev) {
        if (ev && ev.data && ev.data.type === "PUSH_SUB_CHANGED" && ev.data.subscription) {
          var tok = localStorage.getItem(PARENT_TOKEN_KEY) || "";
          if (!tok) return;
          var label = (navigator.platform || "Device") + " • " + (window.innerWidth < 768 ? "Mobile" : "Desktop");
          window.SitabutrAPI.call("parent-api", "registerPushSubscription", [tok, ev.data.subscription, label, navigator.platform || "PWA"]).catch(function () {});
        }
      });
    }

    window._resetParentNotifState = function () {
      lastSeenNotifId = "";
      var b = document.getElementById("parent-notif-badge");
      if (b) { b.textContent = "0"; b.style.display = "none"; }
      var l = document.getElementById("parent-notif-list");
      if (l) l.innerHTML = '<div style="text-align:center;opacity:0.7;padding:24px 0;">ยังไม่มีการแจ้งเตือน</div>';
    };

    window.initParentPushAndNotifs = function () {
      updateParentPushStatusText();
      syncParentPushSubscription(false);
      refreshParentNotifications(false);
      if (window._parentNotifPollTimer) clearInterval(window._parentNotifPollTimer);
      window._parentNotifPollTimer = setInterval(function () { if (!document.hidden) refreshParentNotifications(true); }, 120000);
    };
  })();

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
