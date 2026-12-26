    (function () {
      var DEFAULT_STUDENT_APPS = ["exam", "election"];
      var REMEMBER_LOGIN_KEY = "sitabutr_remembered_login_v1";

      function restoreRememberedLogin() {
        try {
          var raw = localStorage.getItem(REMEMBER_LOGIN_KEY);
          if (!raw) return;
          var parsed = JSON.parse(raw);
          var uEl = document.getElementById("login-username");
          var pEl = document.getElementById("login-password");
          var rEl = document.getElementById("login-remember");
          if (uEl && parsed.u) uEl.value = parsed.u;
          if (pEl && parsed.p) pEl.value = parsed.p;
          if (rEl) rEl.checked = true;
        } catch (_e) {}
      }
      var currentUser = null;
      var currentQuery = "";
      var activeAppSlug = "";
      var activeAppRole = "";
      var activeAppRoute = "";
      var deferredPrompt = null;
      var rbacData = null;

      function showToast(msg) {
        var c = document.getElementById("toast-container");
        if (!c) return;
        var item = document.createElement("div");
        item.className = "toast-item";
        item.innerHTML = '<i class="fas fa-info-circle"></i><span>' + window.SitabutrSecurity.escapeHtml(msg) + '</span>';
        c.appendChild(item);
        setTimeout(function () {
          item.style.opacity = "0";
          item.style.transform = "translateX(120%)";
          setTimeout(function () {
            if (item.parentNode) item.parentNode.removeChild(item);
          }, 220);
        }, 3000);
      }
      window.showPortalToast = showToast;

      function updateSidebarVisibility() {
        var allowed = new Set((currentUser && currentUser.allowedApps) || DEFAULT_STUDENT_APPS);
        var q = currentQuery.trim().toLowerCase();
        var groups = document.querySelectorAll("#portal-nav .nav-group");
        var totalVisible = 0;

        var isSysAdmin = Boolean(currentUser && (currentUser.isAdmin || currentUser.isSystemAdmin));
        var isGuestUser = Boolean(currentUser && currentUser.isGuest);
        var dashItem = document.querySelector('#portal-nav .nav-item[data-app="dashboard"]');
        if (dashItem) {
          var dMatch = !isGuestUser && (!q || "หน้าหลัก dashboard แดชบอร์ด ภาพรวม".indexOf(q) !== -1);
          dashItem.style.display = dMatch ? "flex" : "none";
          if (dMatch) totalVisible++;
        }
        groups.forEach(function (grp) {
          var grpKey = grp.getAttribute("data-group");
          if (isGuestUser && (grpKey === "budget" || grpKey === "teacher")) {
            grp.style.display = "none";
            return;
          }
          var items = grp.querySelectorAll(".nav-item");
          var grpVisible = 0;
          items.forEach(function (item) {
            if (item.id === "nav-system-control" || item.id === "nav-audit-log") {
              item.style.display = isSysAdmin ? "flex" : "none";
              if (isSysAdmin) { grpVisible++; totalVisible++; }
              return;
            }
            if (isGuestUser && item.getAttribute("data-staff-only") === "true") {
              item.style.display = "none";
              return;
            }
            var appId = item.getAttribute("data-app");
            if (!appId) return;
            var isSelfService = !isGuestUser && (item.getAttribute("data-self-service") === "true" || appId === "my-profile");
            var isAllowed = (isSysAdmin || isSelfService) ? true : allowed.has(appId);
            if (!isAllowed) {
              item.style.display = "none";
              return;
            }
            var label = (item.querySelector(".nav-label") && item.querySelector(".nav-label").textContent || "").toLowerCase();
            var title = (item.getAttribute("data-title") || "").toLowerCase();
            var kw = (item.getAttribute("data-keywords") || "").toLowerCase();
            var matchQ = !q || label.indexOf(q) !== -1 || title.indexOf(q) !== -1 || kw.indexOf(q) !== -1;
            item.style.display = matchQ ? "flex" : "none";
            if (matchQ) {
              grpVisible++;
              totalVisible++;
            }
          });
          grp.style.display = grpVisible > 0 ? "block" : "none";
          if (q && grpVisible > 0) grp.classList.remove("collapsed");
        });

        document.getElementById("empty-state").style.display = totalVisible === 0 ? "block" : "none";
      }

      function syncDynamicSidebarMenus(menuRegistry) {
        if (!Array.isArray(menuRegistry)) return;
        menuRegistry.forEach(function (m) {
          var key = m.menu_key || m.id;
          if (!key) return;
          var existing = document.querySelector('#portal-nav .nav-item[data-app="' + key + '"]');
          if (existing) {
            if (m.route_url && !existing.getAttribute("data-route")) existing.setAttribute("data-route", m.route_url);
            return;
          }
          var grp = document.querySelector('#portal-nav .nav-group[data-group="' + (m.category || "general") + '"] .nav-group-items');
          if (!grp) grp = document.querySelector('#portal-nav .nav-group[data-group="general"] .nav-group-items');
          if (!grp) return;
          var a = document.createElement("a");
          a.href = "#" + key;
          a.className = "nav-item";
          a.setAttribute("data-app", key);
          a.setAttribute("data-title", m.title || key);
          a.setAttribute("data-route", m.route_url || ("./apps/" + key + "/index.html"));
          a.setAttribute("title", m.title || key);
          a.innerHTML = '<span class="nav-icon ' + window.SitabutrSecurity.escapeHtml(m.color_class || "ic-blue") + '"><i class="fas ' + window.SitabutrSecurity.escapeHtml(m.icon || "fa-cube") + '"></i></span><span class="nav-label">' + window.SitabutrSecurity.escapeHtml(m.title || key) + "</span>";
          grp.appendChild(a);
        });
      }

      var dashCharts = {};
      var lastDashSummary = null;

      var sitaDataLabelsPlugin = {
        id: "sitaDataLabels",
        afterDatasetsDraw: function (chart) {
          var ctx = chart.ctx;
          var isDark = document.documentElement.getAttribute("data-theme") === "dark";
          var labelColor = isDark ? "#f8fafc" : "#0f172a";
          var type = chart.config.type;
          var isHorizontal = chart.options && chart.options.indexAxis === "y";
          ctx.save();
          ctx.font = "700 12px 'Noto Sans Thai', sans-serif";
          ctx.textBaseline = "middle";

          if (type === "doughnut" || type === "pie") {
            var ds0 = chart.data.datasets[0];
            var meta0 = chart.getDatasetMeta(0);
            var total = (ds0.data || []).reduce(function (a, b) { return a + Number(b || 0); }, 0);
            meta0.data.forEach(function (arc, idx) {
              var val = Number(ds0.data[idx] || 0);
              if (!val || !total) return;
              var pct = Math.round((val / total) * 100);
              if (pct < 5) return;
              var pos = arc.tooltipPosition();
              ctx.fillStyle = "#ffffff";
              ctx.textAlign = "center";
              ctx.fillText(val + " (" + pct + "%)", pos.x, pos.y);
            });
          } else {
            chart.data.datasets.forEach(function (ds, dsIdx) {
              var meta = chart.getDatasetMeta(dsIdx);
              if (!meta || meta.hidden) return;
              meta.data.forEach(function (el, idx) {
                var val = ds.data[idx];
                if (val === null || val === undefined) return;
                ctx.fillStyle = labelColor;
                if (isHorizontal) {
                  ctx.textAlign = "left";
                  ctx.fillText(String(val), el.x + 6, el.y);
                } else {
                  ctx.textAlign = "center";
                  ctx.fillText(String(val), el.x, el.y - 9);
                }
              });
            });
          }
          ctx.restore();
        }
      };

      function renderDashboardCharts(res) {
        if (!res || typeof Chart === "undefined") return;
        lastDashSummary = res;
        var isDark = document.documentElement.getAttribute("data-theme") === "dark";
        var textColor = isDark ? "#e2e8f0" : "#334155";
        var gridColor = isDark ? "rgba(148,163,184,0.18)" : "rgba(148,163,184,0.25)";

        Object.keys(dashCharts).forEach(function (k) {
          if (dashCharts[k]) { dashCharts[k].destroy(); dashCharts[k] = null; }
        });

        var roomData = (res.students && res.students.byRoom) || [];
        var c1 = document.getElementById("chart-students-room");
        if (c1) {
          dashCharts.students = new Chart(c1.getContext("2d"), {
            type: "bar",
            plugins: [sitaDataLabelsPlugin],
            data: {
              labels: roomData.map(function (r) { return r.room; }),
              datasets: [{
                label: "จำนวนนักเรียน (คน)",
                data: roomData.map(function (r) { return r.count; }),
                backgroundColor: "#0284c7",
                borderRadius: 6
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              layout: { padding: { top: 20 } },
              plugins: { legend: { display: false } },
              scales: {
                x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
                y: { beginAtZero: true, grace: "15%", ticks: { color: textColor }, grid: { color: gridColor } }
              }
            }
          });
        }

        var trI18n = function (s) {
          return (window.SitabutrI18n && typeof window.SitabutrI18n.translateText === "function") ? window.SitabutrI18n.translateText(s) : s;
        };
        window.__lastDashRes = res;
        var levelData = (res.students && res.students.byLevel) || [];
        var cLvl = document.getElementById("chart-students-level");
        if (cLvl) {
          dashCharts.levels = new Chart(cLvl.getContext("2d"), {
            type: "doughnut",
            plugins: [sitaDataLabelsPlugin],
            data: {
              labels: levelData.map(function (l) { return trI18n(l.level) + " (" + l.count + ")"; }),
              datasets: [{
                data: levelData.map(function (l) { return l.count; }),
                backgroundColor: ["#f59e0b", "#10b981", "#0284c7", "#6366f1"],
                borderWidth: 2,
                borderColor: isDark ? "#1e293b" : "#ffffff"
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "bottom", labels: { color: textColor, boxWidth: 12, font: { size: 12 } } } }
            }
          });
        }

        var gc = (res.staff && res.staff.groupCounts) || {};
        var gKeys = Object.keys(gc).sort(function (a, b) { return gc[b] - gc[a]; });
        var c2 = document.getElementById("chart-staff-groups");
        if (c2) {
          dashCharts.staff = new Chart(c2.getContext("2d"), {
            type: "doughnut",
            plugins: [sitaDataLabelsPlugin],
            data: {
              labels: gKeys.map(function (k) { return trI18n(k) + " (" + gc[k] + ")"; }),
              datasets: [{
                data: gKeys.map(function (k) { return gc[k]; }),
                backgroundColor: ["#0284c7", "#10b981", "#6366f1", "#f59e0b"],
                borderWidth: 2,
                borderColor: isDark ? "#1e293b" : "#ffffff"
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "bottom", labels: { color: textColor, boxWidth: 12, font: { size: 12 } } } }
            }
          });
        }

        var nurseRooms = res.nurseTopRooms || [];
        var cNurse = document.getElementById("chart-nurse-rooms");
        if (cNurse) {
          dashCharts.nurseRooms = new Chart(cNurse.getContext("2d"), {
            type: "bar",
            plugins: [sitaDataLabelsPlugin],
            data: {
              labels: nurseRooms.map(function (r) { return r.room; }),
              datasets: [{
                label: "จำนวนครั้งที่เข้าห้องพยาบาล",
                data: nurseRooms.map(function (r) { return r.count; }),
                backgroundColor: "#ef4444",
                borderRadius: 6
              }]
            },
            options: {
              indexAxis: "y",
              responsive: true,
              maintainAspectRatio: false,
              layout: { padding: { right: 34 } },
              plugins: { legend: { display: false } },
              scales: {
                x: { beginAtZero: true, grace: "15%", ticks: { color: textColor }, grid: { color: gridColor } },
                y: { ticks: { color: textColor, font: { size: 12 } }, grid: { display: false } }
              }
            }
          });
        }

      }

      if (typeof MutationObserver !== "undefined") {
        new MutationObserver(function () {
          if (lastDashSummary && document.getElementById("portal-dashboard").style.display === "block") {
            renderDashboardCharts(lastDashSummary);
          }
        }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      }

      function updateDashboardTodayDate() {
        var el = document.getElementById("dash-today-date");
        if (!el) return;
        try {
          var lang = (window.SitabutrI18n && window.SitabutrI18n.getLang && window.SitabutrI18n.getLang()) || "th";
          var loc = lang === "en" ? "en-US" : (lang === "zh" ? "zh-CN" : "th-TH");
          el.textContent = new Date().toLocaleDateString(loc, { dateStyle: "full" });
        } catch (_e) {}
      }
      window.addEventListener("sitabutr:lang-changed", updateDashboardTodayDate);

      window.loadPortalDashboard = async function () {
        if (!currentUser) return;
        document.getElementById("dash-welcome-name").textContent = currentUser.name || "ผู้ใช้งาน";
        document.getElementById("dash-welcome-role").textContent = currentUser.roleGroup || (currentUser.isGuest ? "นักเรียน / บุคคลทั่วไป" : "บุคลากร");
        updateDashboardTodayDate();

        try {
          var res = await window.SitabutrAPI.call("auth-api", "getPortalDashboardSummary", []);
          if (!res || !res.success) return;
          document.getElementById("dash-kpi-students").textContent = String((res.students && res.students.active) || 0);
          document.getElementById("dash-kpi-rooms").textContent = "จำนวน " + ((res.students && res.students.rooms) || 0) + " ห้องเรียน";
          document.getElementById("dash-kpi-staff").textContent = String((res.staff && (res.staff.schoolTotal ?? res.staff.total)) || 0);
          document.getElementById("dash-kpi-applicants").textContent = "ครูและเจ้าหน้าที่สถานศึกษา";
          document.getElementById("dash-kpi-exams").textContent = String((res.exams && res.exams.totalExams) || 0);
          var ops = res.operations || {};
          document.getElementById("dash-kpi-subjects").textContent = (ops.curriculums || 0) + " หลักสูตร • " + (ops.scheduleWorkloads || 0) + " ภาระสอน";
          var totalOps = (ops.nurseVisits || 0) + (ops.dutyLogs || 0) + (ops.taskSubmissions || 0);
          var opsEl = document.getElementById("dash-kpi-ops");
          if (opsEl) opsEl.textContent = String(totalOps);
          var opsSub = document.getElementById("dash-kpi-ops-sub");
          if (opsSub) opsSub.textContent = "พยาบาล " + (ops.nurseVisits || 0) + " • เวร " + (ops.dutyLogs || 0);
          var kpiCards = document.querySelectorAll("#portal-dashboard .dash-kpi-card");
          if (kpiCards.length >= 4) {
            var roomItems = ((res.students && res.students.byRoom) || []).map(function (r) {
              return r.room + ": " + r.count + " คน";
            });
            if (!roomItems.length) roomItems = ["จำนวนห้องเรียน: " + ((res.students && res.students.rooms) || 0) + " ห้อง", "นักเรียนทั้งหมด: " + ((res.students && res.students.active) || 0) + " คน"];
            kpiCards[0].setAttribute("data-hover-title", "สรุปนักเรียนแยกตามห้องเรียน (" + ((res.students && res.students.rooms) || 0) + " ห้อง)");
            kpiCards[0].setAttribute("data-hover-items", JSON.stringify(roomItems));

            var gcMap = (res.staff && res.staff.groupCounts) || {};
            var staffItems = Object.keys(gcMap).sort(function (a, b) { return gcMap[b] - gcMap[a]; }).map(function (k) {
              return k + ": " + gcMap[k] + " คน";
            });
            if (!staffItems.length) staffItems = ["บุคลากรทั้งหมด: " + ((res.staff && (res.staff.schoolTotal ?? res.staff.total)) || 0) + " คน"];
            kpiCards[1].setAttribute("data-hover-title", "บุคลากรแยกตามกลุ่มงาน / ฝ่าย");
            kpiCards[1].setAttribute("data-hover-items", JSON.stringify(staffItems));

            kpiCards[2].setAttribute("data-hover-title", "สรุปงานวิชาการ & การสอบ");
            kpiCards[2].setAttribute("data-hover-items", JSON.stringify([
              "ชุดข้อสอบทั้งหมด: " + ((res.exams && res.exams.totalExams) || 0) + " ชุด",
              "ส่งข้อสอบออนไลน์: " + ((res.exams && res.exams.totalReports) || 0) + " ครั้ง",
              "โครงสร้างหลักสูตร: " + (ops.curriculums || 0) + " หลักสูตร",
              "ภาระการสอน: " + (ops.scheduleWorkloads || 0) + " รายวิชา/คาบ"
            ]));

            kpiCards[3].setAttribute("data-hover-title", "สรุปงานดูแลนักเรียน & ธุรการ");
            kpiCards[3].setAttribute("data-hover-items", JSON.stringify([
              "ห้องพยาบาล: " + (ops.nurseVisits || 0) + " ครั้ง",
              "บันทึกเวรประจำวัน: " + (ops.dutyLogs || 0) + " รายการ",
              "ส่งงานมอบหมาย: " + (ops.taskSubmissions || 0) + " รายการ",
              "คำขอลาออนไลน์: " + (ops.leaveRequests || 0) + " รายการ",
              "แผนนิเทศการสอน: " + (ops.supervisionPlans || 0) + " แผน"
            ]));
          }
          renderDashboardCharts(res);
        } catch (_e) {}
      };

      window.openPortalApp = function (slug, title, viewArg, routeArg, roleArg, clickedEl) {
        if (!currentUser) {
          showToast("กรุณาเข้าสู่ระบบก่อนใช้งาน");
          return;
        }
        var isSysAdmin = Boolean(currentUser.isAdmin || currentUser.isSystemAdmin);
        var isSelfServiceApp = !currentUser.isGuest && slug === "my-profile";
        if (slug !== "dashboard" && !isSysAdmin && !isSelfServiceApp && (currentUser.allowedApps || []).indexOf(slug) === -1) {
          showToast("บัญชีของคุณไม่มีสิทธิ์เข้าใช้งานระบบนี้");
          return;
        }
        roleArg = roleArg || (clickedEl && clickedEl.getAttribute("data-role")) || "";
        var sameApp = activeAppSlug === slug && slug !== "dashboard";
        var prevRoute = activeAppRoute;
        activeAppSlug = slug;
        activeAppRole = roleArg;
        var dashEl = document.getElementById("portal-dashboard");
        var frame = document.getElementById("app-viewport");
        var rbacView = document.getElementById("portal-rbac-view");
        if (rbacView) rbacView.style.display = "none";
        var lbl = document.getElementById("app-stage-title");
        var targetItem = clickedEl || null;
        if (!targetItem && viewArg && roleArg) {
          targetItem = document.querySelector('#portal-nav .nav-item[data-app="' + slug + '"][data-view="' + viewArg + '"][data-role="' + roleArg + '"]');
        }
        if (!targetItem && viewArg) {
          targetItem = document.querySelector('#portal-nav .nav-item[data-app="' + slug + '"][data-view="' + viewArg + '"]');
        }
        if (!targetItem && routeArg) {
          targetItem = document.querySelector('#portal-nav .nav-item[data-app="' + slug + '"][data-route="' + routeArg + '"]');
        }
        if (!targetItem && roleArg) {
          targetItem = document.querySelector('#portal-nav .nav-item[data-app="' + slug + '"][data-role="' + roleArg + '"]');
        }
        if (!targetItem) targetItem = document.querySelector('#portal-nav .nav-item[data-app="' + slug + '"]');
        lbl.textContent = title || (targetItem && targetItem.getAttribute("data-title")) || slug || "โรงเรียนสีตบุตรบำรุง";

        document.querySelectorAll("#portal-nav .nav-item").forEach(function (el) {
          var isMatch = targetItem
            ? (el === targetItem)
            : ((el.getAttribute("data-app") === slug) && (!viewArg || (el.getAttribute("data-view") || "") === viewArg) && (!routeArg || (el.getAttribute("data-route") || "") === routeArg) && (!roleArg || (el.getAttribute("data-role") || "") === roleArg));
          el.classList.toggle("active", isMatch);
        });
        if (targetItem) {
          var parentGrp = targetItem.closest(".nav-group");
          if (parentGrp) parentGrp.classList.remove("collapsed");
          var parentWrap = targetItem.closest(".nav-parent");
          document.querySelectorAll("#portal-nav .nav-parent.expanded").forEach(function (el) {
            if (el !== parentWrap) el.classList.remove("expanded");
          });
          if (parentWrap) parentWrap.classList.add("expanded");
        }

        if (slug === "dashboard") {
          activeAppRoute = "";
          if (dashEl) dashEl.style.display = "block";
          frame.style.display = "none";
          frame.removeAttribute("src");
          window.loadPortalDashboard();
          document.getElementById("portal-shell").classList.remove("drawer-open");
          try { history.replaceState({ sitabutrApp: "dashboard" }, "", "#dashboard"); } catch (_e) {}
          return;
        }

        if (dashEl) dashEl.style.display = "none";
        frame.style.display = "block";

        var url = routeArg || (targetItem && targetItem.getAttribute("data-route")) || ("./apps/" + encodeURIComponent(slug) + "/index.html");
        if (slug === "exam" && !routeArg) {
          url = "./apps/exam/index.html?mode=" + (viewArg || (currentUser.isGuest ? "student" : "teacher"));
        } else if (slug === "exam:admin" && !routeArg) {
          url = "./apps/exam/index.html?mode=admin";
        } else if (slug === "hr:apply" && !routeArg) {
          url = "./apps/hr/index.html?mode=apply";
        } else if (viewArg && url.indexOf("view=") === -1) {
          url += (url.indexOf("?") === -1 ? "?" : "&") + "view=" + encodeURIComponent(viewArg);
        }
        if (roleArg && !/[?&]role=/i.test(url)) {
          url += (url.indexOf("?") === -1 ? "?" : "&") + "role=" + encodeURIComponent(roleArg);
        }

        var nextBasePath = url.split("?")[0];
        var prevBasePath = (prevRoute || "").split("?")[0];
        // Zero-reload sub-menu switch when staying on the same HTML document
        if (sameApp && (!prevBasePath || nextBasePath === prevBasePath) && frame.contentWindow) {
          activeAppRoute = url;
          try {
            frame.contentWindow.postMessage({ type: "SITABUTR_NAV", app: slug, view: viewArg || "", role: roleArg }, "*");
            document.getElementById("portal-shell").classList.remove("drawer-open");
            return;
          } catch (_e) {}
        }

        activeAppRoute = url;
        frame.onload = function () {
          try {
            var curTheme = localStorage.getItem("sitabutr_theme_v1") || "light";
            frame.contentWindow.postMessage({ type: "SITABUTR_THEME", theme: curTheme }, "*");
            if (window.SitabutrI18n) {
              frame.contentWindow.postMessage({ type: "SITABUTR_LANG", lang: window.SitabutrI18n.getLang() }, "*");
            }
          } catch (_e) {}
        };
        frame.src = url;
        document.getElementById("portal-shell").classList.remove("drawer-open");
        try { history.replaceState({ sitabutrApp: slug }, "", "#" + encodeURIComponent(slug)); } catch (_e) {}
      };

      function applyRoleView(user, preferredSlug, menuRegistry) {
        currentUser = user;
        var isSysAdmin = Boolean(currentUser && (currentUser.isAdmin || currentUser.isSystemAdmin));
        document.getElementById("login-gate").style.display = "none";
        document.getElementById("portal-shell").style.display = "flex";

        var displayLabel = user.name || "ผู้ใช้งาน";
        document.getElementById("bar-user-name").textContent = displayLabel;
        var stUser = document.getElementById("stage-user-name");
        if (stUser) stUser.textContent = displayLabel;
        document.getElementById("bar-user-role").textContent = user.roleGroup || (user.isGuest ? "นักเรียน / บุคคลทั่วไป" : "บุคลากร");
        var btnAdminRbac = document.getElementById("btn-admin-rbac");
        if (btnAdminRbac) btnAdminRbac.style.display = isSysAdmin ? "inline-flex" : "none";
        var btnGasSync = document.getElementById("btn-admin-gas-sync");
        if (btnGasSync) btnGasSync.style.display = isSysAdmin ? "inline-flex" : "none";
        document.getElementById("btn-logout-label").textContent = user.isGuest ? "เข้าสู่ระบบบุคลากร" : "ออกจากระบบ";

        if (menuRegistry) syncDynamicSidebarMenus(menuRegistry);
        updateSidebarVisibility();

        var allowed = new Set(user.allowedApps || DEFAULT_STUDENT_APPS);
        if (user.isGuest) {
          var guestSlug = (preferredSlug && allowed.has(preferredSlug)) ? preferredSlug : "exam";
          if (guestSlug === "exam") {
            window.openPortalApp("exam", "ห้องสอบนักเรียน", "student", "./apps/exam/index.html?mode=student");
          } else {
            window.openPortalApp(guestSlug);
          }
          return;
        }
        var slugToOpen = preferredSlug && (preferredSlug === "dashboard" || isSysAdmin || allowed.has(preferredSlug)) ? preferredSlug : "";
        if (preferredSlug && window.openPortalHash && window.openPortalHash("#" + preferredSlug, true)) {
          return;
        }
        window.openPortalApp(slugToOpen || "dashboard");
      }

      window.openPortalHash = function (hashStr, silentFallback) {
        if (!currentUser) return false;
        var rawHash = String(hashStr || "").replace(/^#/, "").trim();
        if (!rawHash) {
          if (!silentFallback) window.openPortalApp("dashboard");
          return false;
        }
        var targetSlug = rawHash.split("?")[0];
        var navEl = document.querySelector('a.nav-item[href="#' + targetSlug + '"]') ||
          document.querySelector('a.nav-item[data-app="' + targetSlug + '"]');
        var appSlug = (navEl && navEl.getAttribute("data-app")) || targetSlug;
        var isSysAdmin = Boolean(currentUser && (currentUser.isAdmin || currentUser.isSystemAdmin));
        var allowed = new Set(currentUser.allowedApps || DEFAULT_STUDENT_APPS);
        if (appSlug === "dashboard") {
          window.openPortalApp("dashboard");
          return true;
        }
        if (!isSysAdmin && !allowed.has(appSlug)) {
          if (!silentFallback) window.openPortalApp("dashboard");
          return false;
        }
        if (navEl) {
          window.openPortalApp(
            appSlug,
            navEl.getAttribute("data-title") || "",
            navEl.getAttribute("data-view") || "",
            navEl.getAttribute("data-route") || "",
            navEl.getAttribute("data-role") || "",
          );
        } else {
          window.openPortalApp(appSlug);
        }
        return true;
      };

      window.addEventListener("hashchange", function () {
        if (currentUser && window.location.hash) {
          window.openPortalHash(window.location.hash, true);
        }
      });

      async function enterStudentMode(openAppSlug) {
        var allowed = DEFAULT_STUDENT_APPS;
        try {
          var cfg = await window.SitabutrAPI.call("auth-api", "getPublicMenuConfig", []);
          if (cfg && Array.isArray(cfg.allowedApps)) allowed = cfg.allowedApps;
        } catch (_e) {}
        applyRoleView({
          uid: "student-guest",
          name: "นักเรียน / บุคคลทั่วไป",
          roleGroup: "นักเรียน",
          isAdmin: false,
          isGuest: true,
          allowedApps: allowed
        }, openAppSlug);
      }

      async function bootstrapAuth() {
        var hashSlug = String(window.location.hash || "").replace(/^#/, "").trim();
        var token = window.SitabutrSecurity.getSessionToken();
        if (token) {
          try {
            var res = await window.SitabutrAPI.call("auth-api", "verifySession", [token]);
            if (res && res.valid && res.user) {
              window.SitabutrSecurity.setSession(res.user, token, Boolean(localStorage.getItem("sitabutr_portal_token_v1")));
              applyRoleView(res.user, hashSlug, res.menuRegistry);
              return;
            }
          } catch (_e) {}
          window.SitabutrSecurity.clearSession();
        }
        if (hashSlug && DEFAULT_STUDENT_APPS.indexOf(hashSlug) !== -1) {
          await enterStudentMode(hashSlug);
        }
      }

      // Login form handler
      document.getElementById("portal-login-form").addEventListener("submit", async function (e) {
        e.preventDefault();
        var u = document.getElementById("login-username").value.trim();
        var p = document.getElementById("login-password").value.trim();
        var remember = document.getElementById("login-remember").checked;
        var btn = document.getElementById("btn-login-submit");
        var errBox = document.getElementById("login-error-box");
        errBox.style.display = "none";
        btn.disabled = true;
        try {
          var res = await window.SitabutrAPI.call("auth-api", "login", [u, p]);
          if (res && res.success && res.token && res.user) {
            try {
              if (remember) {
                localStorage.setItem(REMEMBER_LOGIN_KEY, JSON.stringify({ u: u, p: p }));
              } else {
                localStorage.removeItem(REMEMBER_LOGIN_KEY);
              }
            } catch (_e) {}
            window.SitabutrSecurity.setSession(res.user, res.token, true);
            var hashSlug = String(window.location.hash || "").replace(/^#/, "").trim();
            applyRoleView(res.user, hashSlug, res.menuRegistry);
            if (typeof window.initStaffPushAndNotifs === "function") window.initStaffPushAndNotifs();
            showToast("เข้าสู่ระบบสำเร็จ: " + res.user.name);
          } else {
            errBox.textContent = (res && res.message) || "รหัสประจำตัวหรือเบอร์โทรศัพท์ไม่ถูกต้อง";
            errBox.style.display = "block";
          }
        } catch (err) {
          errBox.textContent = (err && err.message) || "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้";
          errBox.style.display = "block";
        } finally {
          btn.disabled = false;
        }
      });

      document.getElementById("btn-toggle-pwd").addEventListener("click", function () {
        var inp = document.getElementById("login-password");
        inp.type = inp.type === "password" ? "text" : "password";
      });

      document.getElementById("btn-student-access").addEventListener("click", function () {
        enterStudentMode("");
      });

      document.getElementById("btn-logout").addEventListener("click", async function () {
        var tok = window.SitabutrSecurity.getSessionToken();
        var pushEndpoint = "";
        try {
          if ("serviceWorker" in navigator) {
            var reg = await navigator.serviceWorker.ready;
            var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
            if (sub) {
              pushEndpoint = sub.endpoint || "";
              await sub.unsubscribe().catch(function () {});
            }
          }
        } catch (_e) {}
        if (window._staffNotifPollTimer) {
          clearInterval(window._staffNotifPollTimer);
          window._staffNotifPollTimer = null;
        }
        if (tok) {
          try { await window.SitabutrAPI.call("auth-api", "logout", [tok, pushEndpoint]); } catch (_e) {}
        }
        window.SitabutrSecurity.clearSession();
        try { localStorage.removeItem("sittabut_logged_teacher"); } catch (_e) {}
        if (window._resetStaffNotifState) window._resetStaffNotifState();
        currentUser = null;
        activeAppSlug = "";
        var frame = document.getElementById("app-viewport");
        if (frame) frame.src = "about:blank";
        var shell = document.getElementById("portal-shell");
        shell.classList.remove("drawer-open");
        shell.style.display = "none";
        document.getElementById("login-gate").style.display = "flex";
        document.getElementById("login-password").value = "";
        history.replaceState(null, "", "./");
      });

      // Sidebar toggle (Desktop collapse vs Mobile drawer)
      document.getElementById("btn-toggle-sidebar").addEventListener("click", function () {
        var shell = document.getElementById("portal-shell");
        if (window.innerWidth < 1024) {
          shell.classList.toggle("drawer-open");
        } else {
          shell.classList.toggle("sidebar-collapsed");
        }
      });
      document.getElementById("sidebar-backdrop").addEventListener("click", function () {
        document.getElementById("portal-shell").classList.remove("drawer-open");
      });
      window.addEventListener("resize", function () {
        var sh = document.getElementById("portal-shell");
        if (sh && window.innerWidth >= 1024) {
          sh.classList.remove("drawer-open");
        }
        if (window.Chart && window.Chart.instances) {
          try {
            Object.values(window.Chart.instances).forEach(function (inst) {
              if (inst && typeof inst.resize === "function") inst.resize();
            });
          } catch (_e) {}
        }
      });
      document.getElementById("btn-reload-app").addEventListener("click", function () {
        if (activeAppSlug === "dashboard") window.loadPortalDashboard();
        else if (activeAppSlug) window.openPortalApp(activeAppSlug);
      });

      // Group accordion & nav click
      document.querySelectorAll("#portal-nav .nav-group-header").forEach(function (hdr) {
        hdr.addEventListener("click", function () {
          var grp = hdr.closest(".nav-group");
          if (grp) grp.classList.toggle("collapsed");
        });
      });

      document.addEventListener("click", function (e) {
        var tog = e.target && e.target.closest ? e.target.closest("#portal-nav .sub-toggle") : null;
        if (tog) {
          e.preventDefault();
          e.stopPropagation();
          var pw = tog.closest(".nav-parent");
          if (pw) {
            var willExpand = !pw.classList.contains("expanded");
            if (willExpand) {
              document.querySelectorAll("#portal-nav .nav-parent.expanded").forEach(function (el) {
                if (el !== pw) el.classList.remove("expanded");
              });
            }
            pw.classList.toggle("expanded");
          }
          return;
        }
        var item = e.target && e.target.closest ? e.target.closest("#portal-nav a.nav-item[data-app]") : null;
        if (!item) return;
        e.preventDefault();
        window.openPortalApp(
          item.getAttribute("data-app"),
          item.getAttribute("data-title") || "",
          item.getAttribute("data-view") || "",
          item.getAttribute("data-route") || "",
          item.getAttribute("data-role") || "",
          item
        );
      });

      // Sidebar Search
      var searchInp = document.getElementById("portal-search");
      var clearBtn = document.getElementById("clear-search");
      searchInp.addEventListener("input", function (e) {
        currentQuery = e.target.value;
        clearBtn.style.display = currentQuery ? "block" : "none";
        updateSidebarVisibility();
      });
      clearBtn.addEventListener("click", function () {
        searchInp.value = "";
        currentQuery = "";
        clearBtn.style.display = "none";
        updateSidebarVisibility();
      });

      // Admin RBAC & System Control Console (Full-Page Workspace)
      async function openSystemControlModal() {
        if (!currentUser || (!currentUser.isAdmin && !currentUser.isSystemAdmin)) return;
        activeAppSlug = "system-control";
        var dashEl = document.getElementById("portal-dashboard");
        var frame = document.getElementById("app-viewport");
        var rbacView = document.getElementById("portal-rbac-view");
        var lbl = document.getElementById("app-stage-title");
        if (dashEl) dashEl.style.display = "none";
        if (frame) frame.style.display = "none";
        if (rbacView) rbacView.style.display = "block";
        if (lbl) lbl.textContent = "ควบคุมระบบและสิทธิ์";
        document.querySelectorAll("#portal-nav .nav-item").forEach(function (el) { el.classList.remove("active"); });
        var navEl = document.getElementById("nav-system-control");
        if (navEl) navEl.classList.add("active");
        var sh = document.getElementById("portal-shell");
        if (sh) sh.classList.remove("drawer-open");
        switchRbacTab("user");
        var tok = window.SitabutrSecurity.getSessionToken();
        try {
          rbacData = await window.SitabutrAPI.call("auth-api", "adminGetMatrix", [tok]);
          renderRbacUsers();
          loadFormGates();
        } catch (err) {
          showToast("โหลดข้อมูลสิทธิ์ไม่สำเร็จ: " + err.message);
        }
      }
      var btnAdminRbacEl = document.getElementById("btn-admin-rbac");
      if (btnAdminRbacEl) btnAdminRbacEl.addEventListener("click", openSystemControlModal);
      var navSysCtrl = document.getElementById("nav-system-control");
      if (navSysCtrl) {
        navSysCtrl.addEventListener("click", function (e) {
          e.preventDefault();
          openSystemControlModal();
        });
      }

      window.closeRbacModal = function () {
        var rbacView = document.getElementById("portal-rbac-view");
        if (rbacView) rbacView.style.display = "none";
        if (typeof window.openPortalApp === "function") {
          window.openPortalApp("dashboard", "แดชบอร์ดภาพรวม");
        }
      };

      function escapeHtml(s) {
        return String(s == null ? "" : s)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      async function callGasSyncApi(payload) {
        var tok = localStorage.getItem("sitabutr_portal_token_v1") || sessionStorage.getItem("sitabutr_portal_token_v1") || "";
        var resp = await fetch(window.SitabutrAPI.SUPABASE_URL + "/functions/v1/gas-sync-api", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": window.SitabutrAPI.PUBLISHABLE_KEY,
            "x-sitabutr-token": tok
          },
          body: JSON.stringify(payload || {})
        });
        return await resp.json();
      }

      async function loadGasSyncStatus() {
        var box = document.getElementById("gas-sync-status-list");
        var fb = document.getElementById("gas-sync-feedback");
        if (fb) fb.textContent = "";
        if (box) box.innerHTML = "กำลังโหลดสถานะการซิงค์...";
        try {
          var res = await callGasSyncApi({ action: "getSyncStatus" });
          if (!res || !res.success) {
            box.innerHTML = "<div style='color:#b91c1c;'>ไม่สามารถโหลดสถานะ: " + escapeHtml((res && res.error) || "Unknown") + "</div>";
            return;
          }
          var labels = { schedule: "1. ระบบจัดตารางสอน", duty: "2. ระบบบันทึกเวรประจำวัน", nurse: "3. ระบบห้องพยาบาล", exam: "4. ระบบสอบ Online" };
          var html = "";
          ["schedule", "duty", "nurse", "exam"].forEach(function (k) {
            var run = res.latestBySystem && res.latestBySystem[k];
            var timeStr = run ? new Date(run.created_at).toLocaleString("th-TH") : "ยังไม่เคยซิงค์ผ่านท่อซิงค์";
            var cntStr = run ? (run.rows_upserted + " รายการ (" + run.source_mode + ")") : "พร้อมรับข้อมูล";
            html += "<div style='padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;display:flex;justify-content:space-between;align-items:center;gap:8px;'>" +
              "<div><div style='font-weight:700;color:#0f172a;'>" + labels[k] + "</div>" +
              "<div style='font-size:0.8rem;color:#475569;'>ล่าสุด: " + escapeHtml(timeStr) + "</div></div>" +
              "<span style='font-size:0.78rem;font-weight:700;padding:4px 10px;border-radius:999px;background:#dcfce7;color:#166534;'>" + escapeHtml(cntStr) + "</span></div>";
          });
          if (!res.hasGoogleServiceAccount && fb) {
            fb.innerHTML = "<span style='color:#92400e;'>หมายเหตุ: หากต้องการกดซิงค์ตรงจากปุ่มนี้ ให้ตั้งค่า <code>GOOGLE_SA_JSON</code> (Read-Only) ใน Supabase Secrets หรือรัน <code>scripts/sync_gas_sheets.py --csv ...</code></span>";
          }
          box.innerHTML = html;
        } catch (err) {
          box.innerHTML = "<div style='color:#b91c1c;'>เกิดข้อผิดพลาด: " + escapeHtml(err.message) + "</div>";
        }
      }

      var gasAutoSyncTimer = null;
      window.toggleGasAutoSync = function (enabled) {
        try { localStorage.setItem("sitabutr_gas_autosync_v1", enabled ? "1" : "0"); } catch (_e) {}
        if (gasAutoSyncTimer) { clearInterval(gasAutoSyncTimer); gasAutoSyncTimer = null; }
        if (enabled) {
          gasAutoSyncTimer = setInterval(function () {
            if (!document.hidden && currentUser && (currentUser.isAdmin || currentUser.isSystemAdmin)) {
              callGasSyncApi({ action: "syncFromSheets", systems: ["schedule", "duty", "nurse"] }).catch(function () {});
            }
          }, 60 * 60 * 1000);
          showToast("เปิดระบบซิงค์อัตโนมัติทุก 60 นาทีแล้ว");
        } else {
          showToast("ปิดระบบซิงค์อัตโนมัติแล้ว");
        }
      };
      try {
        if (localStorage.getItem("sitabutr_gas_autosync_v1") === "1") {
          var chkAuto = document.getElementById("chk-gas-autosync");
          if (chkAuto) chkAuto.checked = true;
          gasAutoSyncTimer = setInterval(function () {
            if (!document.hidden && currentUser && (currentUser.isAdmin || currentUser.isSystemAdmin)) {
              callGasSyncApi({ action: "syncFromSheets", systems: ["schedule", "duty", "nurse"] }).catch(function () {});
            }
          }, 60 * 60 * 1000);
        }
      } catch (_e) {}

      window.openGasSyncModal = function () {
        document.getElementById("gas-sync-modal").classList.add("open");
        loadGasSyncStatus();
      };
      window.closeGasSyncModal = function () {
        document.getElementById("gas-sync-modal").classList.remove("open");
      };
      window.runGasSheetsSync = async function () {
        var btn = document.getElementById("btn-run-gas-sync");
        var fb = document.getElementById("gas-sync-feedback");
        if (btn) btn.disabled = true;
        if (fb) fb.innerHTML = "<span style='color:#1d4ed8;'>กำลังดึงข้อมูลจาก Google Sheets...</span>";
        try {
          var res = await callGasSyncApi({ action: "syncFromSheets", systems: ["schedule", "duty", "nurse"] });
          if (fb) {
            fb.innerHTML = res.success
              ? "<span style='color:#15803d;font-weight:700;'>" + escapeHtml(res.message) + "</span>"
              : "<span style='color:#b45309;font-weight:600;'>" + escapeHtml(res.message || res.error) + "</span>";
          }
          await loadGasSyncStatus();
        } catch (err) {
          if (fb) fb.innerHTML = "<span style='color:#b91c1c;'>" + escapeHtml(err.message) + "</span>";
        } finally {
          if (btn) btn.disabled = false;
        }
      };
      var btnGasSyncEl = document.getElementById("btn-admin-gas-sync");
      if (btnGasSyncEl) btnGasSyncEl.addEventListener("click", window.openGasSyncModal);

      window.switchRbacTab = function (tab) {
        ["user", "gates", "registry"].forEach(function (t) {
          var pane = document.getElementById("rbac-pane-" + t);
          var btn = document.getElementById("rbac-tab-" + t);
          if (pane) pane.style.display = t === tab ? "block" : "none";
          if (btn) btn.className = "bar-btn" + (t === tab ? " bar-btn-primary" : "");
        });
      };

      window.syncRegistryFromJson = async function () {
        var tok = window.SitabutrSecurity.getSessionToken();
        try {
          var r = await fetch("./shared/menu-registry.json", { cache: "no-store" });
          var items = await r.json();
          var res = await window.SitabutrAPI.call("auth-api", "syncMenuRegistry", [tok, items]);
          if (res && res.menuRegistry) {
            syncDynamicSidebarMenus(res.menuRegistry);
            updateSidebarVisibility();
          }
          rbacData = await window.SitabutrAPI.call("auth-api", "adminGetMatrix", [tok]);
          renderRbacUsers();
          showToast("ซิงค์ทะเบียนเมนูเข้าฐานข้อมูลเรียบร้อยแล้ว");
        } catch (err) {
          showToast("ซิงค์ไม่สำเร็จ: " + err.message);
        }
      };

      window.addSingleRegistryMenu = async function () {
        var tok = window.SitabutrSecurity.getSessionToken();
        var key = (document.getElementById("reg-new-key").value || "").trim();
        var title = (document.getElementById("reg-new-title").value || "").trim();
        var cat = document.getElementById("reg-new-cat").value;
        var route = (document.getElementById("reg-new-route").value || "").trim() || ("./apps/" + key + "/index.html");
        if (!key || !title) {
          showToast("กรุณากรอกรหัสเมนูและชื่อเมนู");
          return;
        }
        try {
          var res = await window.SitabutrAPI.call("auth-api", "syncMenuRegistry", [tok, [{
            menu_key: key,
            parent_app_id: key.indexOf(":") !== -1 ? key.split(":")[0] : null,
            title: title,
            category: cat,
            route_url: route
          }]]);
          if (res && res.menuRegistry) {
            syncDynamicSidebarMenus(res.menuRegistry);
            updateSidebarVisibility();
          }
          rbacData = await window.SitabutrAPI.call("auth-api", "adminGetMatrix", [tok]);
          renderRbacUsers();
          document.getElementById("reg-new-key").value = "";
          document.getElementById("reg-new-title").value = "";
          document.getElementById("reg-new-route").value = "";
          showToast("เพิ่มเมนู " + title + " เรียบร้อยแล้ว");
        } catch (err) {
          showToast("เพิ่มเมนูไม่สำเร็จ: " + err.message);
        }
      };

      window.toggleAllRbacUserMenus = function (state) {
        document.querySelectorAll(".ov-extra-cb").forEach(function (cb) {
          var row = cb.closest(".rbac-menu-row");
          if (!row || row.style.display !== "none") cb.checked = Boolean(state);
        });
      };

      async function loadFormGates() {
        var box = document.getElementById("rbac-gates-list");
        if (!box) return;
        var tok = window.SitabutrSecurity.getSessionToken();
        try {
          var res = await window.SitabutrAPI.call("auth-api", "adminGetFormGates", [tok]);
          var gates = (res && res.gates) || {};
          var defs = [
            { key: "admission", title: "1. ฟอร์มสมัครเรียนใหม่ (ผู้ปกครอง)", desc: "หากปิดไว้ หรือตั้งรหัสผ่าน นักเรียนที่สุ่มเข้าลิงก์จะไม่สามารถกรอกเล่นได้" },
            { key: "hr_apply", title: "2. ฟอร์มสมัครงานบุคลากร (ภายนอก)", desc: "เปิด/ปิด หรือกำหนดรหัสผ่านสำหรับผู้สมัครงานภายนอก" }
          ];
          box.innerHTML = defs.map(function (d) {
            var g = gates[d.key] || { isOpen: true, accessCode: "", closedMessage: "" };
            return '<div class="rbac-cat-card">' +
              '<div class="rbac-cat-title"><span>' + d.title + '</span>' +
              '<label class="rbac-switch"><input type="checkbox" id="gate-open-' + d.key + '" ' + (g.isOpen !== false ? "checked" : "") + '><span class="rbac-slider"></span></label></div>' +
              '<div style="font-size:0.86rem;color:#475569;margin-bottom:8px;">' + d.desc + '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<input type="text" id="gate-code-' + d.key + '" value="' + escapeHtml(g.accessCode || "") + '" placeholder="รหัสเปิดฟอร์ม (เว้นว่างถ้าไม่ใช้รหัส)" style="flex:1;min-width:200px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;">' +
              '<button type="button" class="bar-btn bar-btn-primary" onclick="saveFormGate(\'' + d.key + '\')"><i class="fas fa-save"></i> บันทึก</button>' +
              '</div></div>';
          }).join("");
        } catch (err) {
          box.innerHTML = '<div style="color:#dc2626;">โหลดไม่สำเร็จ: ' + escapeHtml(err.message) + '</div>';
        }
      }

      window.saveFormGate = async function (formKey) {
        var tok = window.SitabutrSecurity.getSessionToken();
        var isOpen = Boolean(document.getElementById("gate-open-" + formKey)?.checked);
        var code = (document.getElementById("gate-code-" + formKey)?.value || "").trim();
        var msg = formKey === "hr_apply"
          ? "ขณะนี้ปิดรับสมัครงานบุคลากร กรุณาติดต่อฝ่ายบุคคลโรงเรียนสีตบุตรบำรุง"
          : "ขณะนี้ปิดรับสมัครนักเรียนใหม่ กรุณาติดต่อห้องธุรการโรงเรียนสีตบุตรบำรุง";
        try {
          await window.SitabutrAPI.call("auth-api", "adminSaveFormGate", [tok, formKey, isOpen, code, msg]);
          showToast("บันทึกการตั้งค่าฟอร์มรับสมัครเรียบร้อยแล้ว");
        } catch (err) {
          showToast("บันทึกไม่สำเร็จ: " + err.message);
        }
      };

      function renderRbacUsers() {
        if (!rbacData) return;
        var permMap = {};
        (rbacData.matrix || []).forEach(function (m) {
          permMap[m.role_group + "::" + m.app_id] = Boolean(m.allowed);
        });
        var staffMap = {};
        (rbacData.staffList || []).forEach(function (s) {
          staffMap[String(s.uid || "").toUpperCase()] = s;
        });
        var ovMap = {};
        (rbacData.overrides || []).forEach(function (o) {
          ovMap[String(o.user_id || "").toUpperCase()] = o;
        });

        var catLabels = {
          academic: "ฝ่ายบริหารงานวิชาการ",
          student: "ฝ่ายบริการกิจการนักเรียน",
          budget: "ฝ่ายบริหารงานงบประมาณและบุคคล",
          general: "ฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร",
          welfare: "ร้านค้าสวัสดิการและอื่นๆ",
          kindergarten: "เตรียมอนุบาล / อนุบาล",
          control: "การควบคุมระบบ"
        };
        var appsDiv = document.getElementById("rbac-user-extra-apps");
        var groupsOrder = ["academic", "student", "budget", "general", "welfare", "kindergarten", "control"];
        var byCat = {};
        (rbacData.apps || []).forEach(function (a) {
          var c = a.category || "general";
          if (!byCat[c]) byCat[c] = [];
          byCat[c].push(a);
        });
        var html = "";
        groupsOrder.forEach(function (cat) {
          var list = byCat[cat];
          if (!list || !list.length) return;
          html += '<div class="rbac-cat-card" data-cat="' + cat + '"><div class="rbac-cat-title"><span>' + escapeHtml(catLabels[cat] || cat) + '</span><span style="font-size:0.82rem;color:#64748b;">' + list.length + ' เมนู</span></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;">';
          list.forEach(function (a) {
            html += '<label class="rbac-menu-row" data-title="' + escapeHtml((a.title || "").toLowerCase()) + '" style="cursor:pointer;">' +
              '<span style="font-size:0.92rem;font-weight:600;color:#0f172a;">' + escapeHtml(a.title) + '</span>' +
              '<span class="rbac-switch"><input type="checkbox" class="ov-extra-cb" value="' + escapeHtml(a.id) + '"><span class="rbac-slider"></span></span>' +
              '</label>';
          });
          html += '</div></div>';
        });
        appsDiv.innerHTML = html;

        var syncSelectedUserFields = function () {
          var uid = (document.getElementById("rbac-user-select").value || "").toUpperCase();
          var st = staffMap[uid] || {};
          var ov = ovMap[uid] || {};
          var effGroup = ov.role_group || st.roleGroup || "";
          var isSys = Boolean(ov.is_system_admin);
          document.getElementById("rbac-user-is-sysadmin").checked = isSys;
          var extraSet = new Set(Array.isArray(ov.extra_apps) ? ov.extra_apps : []);
          var deniedSet = new Set(Array.isArray(ov.denied_apps) ? ov.denied_apps : []);
          var onCount = 0;
          document.querySelectorAll(".ov-extra-cb").forEach(function (cb) {
            var baseAllowed = Boolean(permMap[effGroup + "::" + cb.value]);
            var effectiveAllowed = isSys || extraSet.has(cb.value) || (baseAllowed && !deniedSet.has(cb.value));
            cb.checked = effectiveAllowed;
            if (effectiveAllowed) onCount++;
          });
          var cardName = document.getElementById("rbac-card-name");
          var cardMeta = document.getElementById("rbac-card-meta");
          if (cardName) cardName.textContent = (st.uid || uid) + " — " + (st.name || "-");
          if (cardMeta) cardMeta.textContent = (effGroup || "บุคลากร") + " • เปิดใช้งาน " + onCount + " / " + (rbacData.apps || []).length + " เมนู";
        };

        var filterFn = function () {
          var q = (document.getElementById("rbac-user-search").value || "").toLowerCase();
          var sel = document.getElementById("rbac-user-select");
          var list = (rbacData.staffList || []).filter(function (s) {
            return !q || s.name.toLowerCase().indexOf(q) !== -1 || s.uid.toLowerCase().indexOf(q) !== -1;
          });
          list.sort(function (a, b) {
            var aSb = /^SB/i.test(String(a.uid || "")) ? 0 : 1;
            var bSb = /^SB/i.test(String(b.uid || "")) ? 0 : 1;
            if (aSb !== bSb) return aSb - bSb;
            return String(a.uid || "").localeCompare(String(b.uid || ""));
          });
          list = list.slice(0, 100);
          sel.innerHTML = list.map(function (s) {
            return '<option value="' + escapeHtml(s.uid) + '">' +
              escapeHtml(s.uid + " — " + s.name) + "</option>";
          }).join("");
          var myUid = currentUser && currentUser.uid ? String(currentUser.uid).toUpperCase() : "";
          if (myUid && list.some(function (s) { return String(s.uid || "").toUpperCase() === myUid; })) {
            sel.value = myUid;
          }
          syncSelectedUserFields();
        };
        document.getElementById("rbac-user-search").oninput = filterFn;
        document.getElementById("rbac-user-select").onchange = syncSelectedUserFields;
        var menuSearchEl = document.getElementById("rbac-menu-search");
        if (menuSearchEl) {
          menuSearchEl.oninput = function () {
            var mq = (menuSearchEl.value || "").toLowerCase().trim();
            document.querySelectorAll("#rbac-user-extra-apps .rbac-menu-row").forEach(function (row) {
              row.style.display = (!mq || (row.getAttribute("data-title") || "").indexOf(mq) !== -1) ? "flex" : "none";
            });
          };
        }
        filterFn();
      }

      window.saveUserOverride = async function () {
        var tok = window.SitabutrSecurity.getSessionToken();
        var uid = document.getElementById("rbac-user-select").value;
        var isSysAdminFlag = Boolean(document.getElementById("rbac-user-is-sysadmin").checked);
        var extra = [];
        var denied = [];
        document.querySelectorAll(".ov-extra-cb").forEach(function (cb) {
          if (cb.checked) extra.push(cb.value);
          else denied.push(cb.value);
        });
        try {
          await window.SitabutrAPI.call("auth-api", "adminSaveUserOverride", [tok, uid, null, extra, denied, isSysAdminFlag]);
          showToast("บันทึกสิทธิ์เฉพาะบุคคลเรียบร้อยแล้ว");
          rbacData = await window.SitabutrAPI.call("auth-api", "adminGetMatrix", [tok]);
          renderRbacUsers();
          await refreshLivePermissions();
        } catch (err) {
          showToast("บันทึกไม่สำเร็จ: " + err.message);
        }
      };

      async function refreshLivePermissions() {
        if (!currentUser || currentUser.isGuest) return;
        var tok = window.SitabutrSecurity.getSessionToken();
        if (!tok) return;
        try {
          var res = await window.SitabutrAPI.call("auth-api", "getMyPermissions", [tok]);
          if (res && res.valid && res.user) {
            currentUser = res.user;
            window.SitabutrSecurity.setSession(res.user, tok, Boolean(localStorage.getItem("sitabutr_portal_token_v1")));
            if (res.menuRegistry) syncDynamicSidebarMenus(res.menuRegistry);
            updateSidebarVisibility();
          }
        } catch (_e) {}
      }

      window.addEventListener("resize", function () {
        if (window.innerWidth >= 1024) {
          var sh = document.getElementById("portal-shell");
          if (sh) sh.classList.remove("drawer-open");
        }
      });
      window.addEventListener("focus", refreshLivePermissions);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") refreshLivePermissions();
      });
      setInterval(function () { if (!document.hidden) refreshLivePermissions(); }, 180000);

      if (window.SitabutrI18n) {
        window.SitabutrI18n.renderControls(document.getElementById("login-i18n-controls"));
        window.SitabutrI18n.renderControls(document.getElementById("topbar-i18n-controls"));
        window.addEventListener("sitabutr:lang-changed", function () {
          if (window.__lastDashRes && typeof renderDashboardCharts === "function") {
            try { renderDashboardCharts(window.__lastDashRes); } catch (_e) {}
          }
        });
      }

      // PWA Install Handling
      window.addEventListener("beforeinstallprompt", function (e) {
        e.preventDefault();
        deferredPrompt = e;
        var nativeBox = document.getElementById("pwa-native-box");
        if (nativeBox) nativeBox.style.display = "block";
      });

      window.triggerNativePwaInstall = async function () {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch (_e) {}
        deferredPrompt = null;
        closePwaModal();
      };

      window.openPwaModal = function () {
        if (deferredPrompt) {
          window.triggerNativePwaInstall();
          return;
        }
        document.getElementById("pwa-modal").classList.add("open");
      };
      window.closePwaModal = function () {
        document.getElementById("pwa-modal").classList.remove("open");
      };

      document.getElementById("btn-pwa-install").addEventListener("click", window.openPwaModal);
      document.getElementById("btn-login-pwa-guide").addEventListener("click", window.openPwaModal);

      if ("serviceWorker" in navigator) {
        window.addEventListener("load", function () {
          navigator.serviceWorker.register("./sw.js").then(function () {
            if (window.SitabutrSecurity && window.SitabutrSecurity.getSessionToken() && typeof window.initStaffPushAndNotifs === "function") {
              window.initStaffPushAndNotifs();
            }
          }).catch(function () {});
        });
      }

      // ================= STAFF PWA PUSH & NOTIFICATION DRAWER =================
      (function setupStaffNotifications() {
        var drawerHtml =
          '<div id="staff-notif-backdrop" class="staff-notif-backdrop"></div>' +
          '<aside id="staff-notif-drawer" class="staff-notif-drawer" aria-label="การแจ้งเตือนของเจ้าหน้าที่">' +
            '<div style="padding:16px 18px; border-bottom:1px solid #cbd5e1; display:flex; align-items:center; justify-content:space-between; gap:10px;">' +
              '<div style="font-weight:700; font-size:1.08rem;"><i class="fas fa-bell" style="color:#1d4ed8; margin-right:6px;"></i>แจ้งเตือนงานของฉัน (เฉพาะรหัสครู)</div>' +
              '<button type="button" id="btn-close-staff-notif" style="border:none; background:transparent; font-size:1.2rem; cursor:pointer; color:inherit;" aria-label="ปิด"><i class="fas fa-times"></i></button>' +
            '</div>' +
            '<div style="padding:14px 16px; border-bottom:1px solid #e2e8f0; display:flex; flex-direction:column; gap:8px;">' +
              '<button type="button" id="btn-enable-staff-push" class="btn-primary-login" style="padding:9px 14px; font-size:0.98rem; min-height:44px;">' +
                '<i class="fas fa-mobile-screen-button"></i> <span>เปิดรับแจ้งเตือนบนมือถือเครื่องนี้ (PWA Push)</span>' +
              '</button>' +
              '<button type="button" id="btn-test-staff-push" style="padding:8px 14px; font-size:0.92rem; min-height:44px; border-radius:10px; border:1px solid #0284c7; background:#f0f9ff; color:#0f172a; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:8px;">' +
                '<i class="fas fa-paper-plane" style="color:#0284c7;"></i> <span>ทดสอบส่งแจ้งเตือนเข้าเครื่องนี้</span>' +
              '</button>' +
              '<div id="staff-push-status" style="font-size:0.86rem; opacity:0.9;">สถานะ: กำลังตรวจสอบ...</div>' +
              '<details id="staff-push-os-guide" style="font-size:0.82rem; background:#f8fafc; color:#0f172a; border:1px solid #cbd5e1; border-radius:10px; padding:8px 10px;">' +
                '<summary style="cursor:pointer; font-weight:700; color:#0369a1;"><i class="fas fa-circle-info"></i> วิธีตั้งค่าให้แจ้งเตือนเข้าทุกโหมด (iOS / Android)</summary>' +
                '<div id="staff-push-os-guide-body" style="margin-top:6px; line-height:1.5;">' +
                  '<div><strong>iPhone / iPad (iOS):</strong> กดปุ่ม <strong>แชร์ (Share)</strong> → <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong> แล้วเปิดแอปจากไอคอนหน้าจอ</div>' +
                  '<div style="margin-top:4px;"><strong>Android:</strong> หากเครื่องประหยัดแบตเข้มงวด (Xiaomi/OPPO/Vivo) ให้ตั้งค่าแบตเตอรี่ของ Chrome เป็น <strong>ไม่จำกัด (Unrestricted)</strong></div>' +
                '</div>' +
              '</details>' +
            '</div>' +
            '<div id="staff-notif-list" style="flex:1; overflow-y:auto; padding:12px 16px; display:flex; flex-direction:column; gap:10px;">' +
              '<div style="text-align:center; opacity:0.7; padding:24px 0;">ยังไม่มีการแจ้งเตือน</div>' +
            '</div>' +
          '</aside>';
        document.body.insertAdjacentHTML("beforeend", drawerHtml);

        var lastSeenNotifId = "";

        function urlBase64ToUint8Array(base64String) {
          var padding = "=".repeat((4 - (base64String.length % 4)) % 4);
          var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
          var rawData = window.atob(base64);
          var outputArray = new Uint8Array(rawData.length);
          for (var i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
          return outputArray;
        }

        function updatePushStatusText() {
          var el = document.getElementById("staff-push-status");
          var btn = document.getElementById("btn-enable-staff-push");
          if (!el) return;
          var isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
          var isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
          if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
            el.textContent = isIos && !isStandalone
              ? "สำหรับ iPhone/iPad: กรุณากด แชร์ → เพิ่มไปยังหน้าจอโฮม (Add to Home Screen) ก่อนจึงจะรับ Push ได้"
              : "เบราว์เซอร์นี้ไม่รองรับ Web Push (แต่ดูแจ้งเตือนในกระดิ่งนี้ได้แบบเรียลไทม์)";
            if (btn) btn.style.display = "none";
            return;
          }
          if (Notification.permission === "granted") {
            el.innerHTML = '<span style="color:#16a34a; font-weight:700;"><i class="fas fa-circle-check"></i> เปิดรับแจ้งเตือน PWA Push บนเครื่องนี้แล้ว (ค้างล็อกอินจนกว่าจะออกจากระบบ)</span>';
            if (btn) btn.style.display = "none";
          } else if (Notification.permission === "denied") {
            el.innerHTML = '<span style="color:#dc2626; font-weight:600;">การแจ้งเตือนถูกปิดกั้นไว้ในตั้งค่าเบราว์เซอร์ กรุณาอนุญาตการแจ้งเตือน</span>';
          } else {
            el.textContent = "กดปุ่มด้านบนเพื่อรับแจ้งเตือนทุกเรื่องที่เกี่ยวกับรหัสครูของคุณแบบเรียลไทม์";
          }
        }

        async function syncPushSubscription(requestPermission) {
          try {
            var tok = window.SitabutrSecurity.getSessionToken();
            var usr = window.SitabutrSecurity.getSessionUser();
            if (!tok || !usr || usr.isGuest) return false;
            if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
              updatePushStatusText();
              return false;
            }
            var perm = Notification.permission;
            if (perm === "default" && requestPermission) {
              perm = await Notification.requestPermission();
            }
            updatePushStatusText();
            if (perm !== "granted") return false;
            var reg = await navigator.serviceWorker.ready;
            var sub = await reg.pushManager.getSubscription();
            if (!sub) {
              var vapidRes = await window.SitabutrAPI.call("auth-api", "getVapidPublicKey", []);
              var pubKey = vapidRes && vapidRes.publicKey;
              if (!pubKey) return false;
              sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(pubKey),
              });
            }
            var label = (navigator.platform || "Device") + " • " + (window.innerWidth < 768 ? "Mobile" : "Desktop");
            var regRes = await window.SitabutrAPI.call("auth-api", "registerPushSubscription", [tok, sub.toJSON(), label]);
            return Boolean(regRes && regRes.success !== false);
          } catch (_e) {
            return false;
          }
        }

        async function refreshStaffNotifications(showNewToast) {
          try {
            var tok = window.SitabutrSecurity.getSessionToken();
            var usr = window.SitabutrSecurity.getSessionUser();
            if (!tok || !usr || usr.isGuest) return;
            var res = await window.SitabutrAPI.call("auth-api", "getMyNotifications", [tok, 30]);
            if (!res || !res.success) return;
            var badge = document.getElementById("staff-notif-badge");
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
              showToast(items[0].title + " — " + items[0].body);
            }
            if (items.length > 0) lastSeenNotifId = items[0].id;
            var listEl = document.getElementById("staff-notif-list");
            if (listEl) {
              if (items.length === 0) {
                listEl.innerHTML = '<div style="text-align:center; opacity:0.7; padding:24px 0;">ยังไม่มีการแจ้งเตือนสำหรับรหัสประจำตัวของท่าน</div>';
              } else {
                var catLabels = {
                  attendance: "เข้างาน", schedule: "ตารางสอน", exam: "ระบบสอบ",
                  tasks: "มอบหมายงาน", leave: "ใบลา", supervision: "นิเทศฯ",
                  duty: "เวรประจำวัน", nurse: "ห้องพยาบาล", hr: "บุคลากร", pr: "ประชาสัมพันธ์"
                };
                listEl.innerHTML = items.map(function (n) {
                  var dt = n.created_at ? new Date(n.created_at).toLocaleString("th-TH") : "";
                  var bg = n.is_read ? "rgba(148,163,184,0.10)" : "rgba(59,130,246,0.14)";
                  var catTxt = catLabels[n.category] || n.category || "แจ้งเตือน";
                  var targetUrl = (n.payload_json && n.payload_json.url) ? String(n.payload_json.url) : "";
                  var hashPart = targetUrl.indexOf("#") !== -1 ? targetUrl.slice(targetUrl.indexOf("#")) : "";
                  return '<div class="staff-notif-item" data-notif-hash="' + window.SitabutrSecurity.escapeHtml(hashPart) + '" style="padding:10px 12px; border-radius:10px; border:1px solid rgba(148,163,184,0.3); background:' + bg + ';' + (hashPart ? 'cursor:pointer;' : '') + '">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:2px;">' +
                      '<span style="font-weight:700; font-size:0.98rem;">' + window.SitabutrSecurity.escapeHtml(n.title) + '</span>' +
                      '<span style="font-size:0.75rem;font-weight:700;padding:2px 7px;border-radius:999px;background:#e0f2fe;color:#0369a1;white-space:nowrap;">' + window.SitabutrSecurity.escapeHtml(catTxt) + '</span>' +
                    '</div>' +
                    '<div style="font-size:0.92rem; margin-top:2px;">' + window.SitabutrSecurity.escapeHtml(n.body) + '</div>' +
                    '<div style="font-size:0.78rem; opacity:0.7; margin-top:4px;">' + window.SitabutrSecurity.escapeHtml(dt) + '</div>' +
                  '</div>';
                }).join("");
                var notifItems = listEl.querySelectorAll(".staff-notif-item[data-notif-hash]");
                for (var ni = 0; ni < notifItems.length; ni++) {
                  notifItems[ni].addEventListener("click", function () {
                    var h = this.getAttribute("data-notif-hash");
                    if (h && window.openPortalHash) {
                      closeNotifDrawer();
                      window.openPortalHash(h, false);
                    }
                  });
                }
              }
            }
          } catch (_e) {}
        }

        function openNotifDrawer() {
          updatePushStatusText();
          document.getElementById("staff-notif-backdrop").classList.add("open");
          document.getElementById("staff-notif-drawer").classList.add("open");
          refreshStaffNotifications(false);
          var tok = window.SitabutrSecurity.getSessionToken();
          if (tok) {
            window.SitabutrAPI.call("auth-api", "markNotificationsRead", [tok]).then(function () {
              var b = document.getElementById("staff-notif-badge");
              if (b) b.style.display = "none";
              if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
            }).catch(function () {});
          }
        }
        function closeNotifDrawer() {
          document.getElementById("staff-notif-backdrop").classList.remove("open");
          document.getElementById("staff-notif-drawer").classList.remove("open");
        }

        document.getElementById("btn-staff-notif").addEventListener("click", openNotifDrawer);
        document.getElementById("btn-close-staff-notif").addEventListener("click", closeNotifDrawer);
        document.getElementById("staff-notif-backdrop").addEventListener("click", closeNotifDrawer);
        document.getElementById("btn-enable-staff-push").addEventListener("click", function () {
          syncPushSubscription(true).then(function (ok) {
            if (ok) showToast("เปิดรับแจ้งเตือนบนมือถือเครื่องนี้ (PWA Push) เรียบร้อยแล้ว");
            else showToast("กรุณาอนุญาตการแจ้งเตือน (Notifications) ในเบราว์เซอร์ก่อน");
          });
        });

        var testPushBtn = document.getElementById("btn-test-staff-push");
        if (testPushBtn) {
          testPushBtn.addEventListener("click", async function () {
            var tok = window.SitabutrSecurity.getSessionToken();
            if (!tok) return;
            var origHtml = testPushBtn.innerHTML;
            testPushBtn.disabled = true;
            testPushBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>กำลังส่งทดสอบ...</span>';
            try {
              var ok = await syncPushSubscription(true);
              if (!ok) {
                showToast("กรุณาอนุญาตการแจ้งเตือน (Notifications) บนเครื่องนี้ก่อนทดสอบ");
                return;
              }
              var reg = await navigator.serviceWorker.ready;
              var sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
              var res = await window.SitabutrAPI.call("auth-api", "sendTestPush", [tok, sub ? sub.endpoint : ""]);
              showToast((res && res.message) || (res && res.success ? "ส่งแจ้งเตือนทดสอบเรียบร้อยแล้ว" : "ไม่สามารถส่งแจ้งเตือนทดสอบได้"));
            } catch (_e) {
              showToast("เกิดข้อผิดพลาดในการทดสอบแจ้งเตือน");
            } finally {
              testPushBtn.disabled = false;
              testPushBtn.innerHTML = origHtml;
            }
          });
        }

        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.addEventListener("message", function (ev) {
            if (ev && ev.data && ev.data.type === "PUSH_SUB_CHANGED" && ev.data.subscription) {
              var tok = window.SitabutrSecurity.getSessionToken();
              if (!tok) return;
              var label = (navigator.platform || "Device") + " • " + (window.innerWidth < 768 ? "Mobile" : "Desktop");
              window.SitabutrAPI.call("auth-api", "registerPushSubscription", [tok, ev.data.subscription, label]).catch(function () {});
            }
          });
        }

        window._resetStaffNotifState = function () {
          lastSeenNotifId = null;
          var b = document.getElementById("staff-notif-badge");
          if (b) { b.textContent = "0"; b.style.display = "none"; }
          var l = document.getElementById("staff-notif-list");
          if (l) l.innerHTML = '<div style="text-align:center; opacity:0.7; padding:24px 0;">ยังไม่มีการแจ้งเตือนสำหรับรหัสประจำตัวของท่าน</div>';
        };

        window.initStaffPushAndNotifs = function () {
          updatePushStatusText();
          syncPushSubscription(false);
          refreshStaffNotifications(false);
          if (window._staffNotifPollTimer) clearInterval(window._staffNotifPollTimer);
          window._staffNotifPollTimer = setInterval(function () { if (!document.hidden) refreshStaffNotifications(true); }, 120000);
        };
      })();

      window.addEventListener("message", function (ev) {
        if (ev && ev.data && ev.data.type === "sitabutr:iframe-fullscreen") {
          var vp = document.getElementById("app-viewport");
          if (vp) vp.classList.toggle("portal-iframe-fullscreen", Boolean(ev.data.active));
        }
      });

      function updatePortalNavyClock() {
        var el = document.getElementById("portal-navy-time");
        if (!el) return;
        try {
          el.textContent = new Date().toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour12: false });
        } catch (_e) {
          el.textContent = new Date().toLocaleTimeString("th-TH", { hour12: false });
        }
      }
      updatePortalNavyClock();
      setInterval(updatePortalNavyClock, 1000);

      restoreRememberedLogin();
      bootstrapAuth();
    })();
