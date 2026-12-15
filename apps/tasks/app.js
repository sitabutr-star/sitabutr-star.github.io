/**
 * Teacher Task Assignment Management System - Frontend Controller
 * Enterprise Architecture: Client State, Real-time Charts, Batch APIs, Toast Engine
 * Bulletproof Engine: 100% Clean String Concatenation, Zero Nested Backticks, Fail-Safe
 */

// ==========================================
// 1. STATE & GLOBAL VARIABLES
// ==========================================
var appState = {
  activeTab: 'dashboard',
  tasks: [],
  teachers: [],
  submissions: [],
  portalSubmissions: [],   // C3 Fix: Teacher portal submission history
  portalTasks: [],
  portalActiveFilter: '',
  portalSubTab: 'assigned-to-me',
  assignerTasks: [],
  assignerSubmissions: [],
  pendingNewSubmissionsAlert: [],
  stats: {},
  chartInstance: null,
  pagination: {
    page: 1,
    limit: 15,
    totalPages: 1,
    totalRecords: 0
  },
  currentViewingTask: null,
  loggedTeacher: null,
  submissionAnalytics: [],
  subAnalyticsFilter: 'all'
};

// Immediate early binding to window
window.appState = appState;
window.switchTab = switchTab;
window.openModal = openModal;
window.closeModal = closeModal;
window.closeAllModals = closeAllModals;
window.showToast = showToast;
window.syncSheetData = syncSheetData;

// Global Error Boundary & Button Auto-Recovery Watcher
window.addEventListener('error', function(event) {
  console.error('[Global Error Boundary]:', event.error || event.message);
  try {
    var loadingBtns = document.querySelectorAll('.btn-loading, button:disabled');
    for (var i = 0; i < loadingBtns.length; i++) {
      var b = loadingBtns[i];
      if (b.id !== 'btnHeaderHome') {
        b.classList.remove('btn-loading');
        b.disabled = false;
        if (b.dataset.originalHtml) {
          b.innerHTML = b.dataset.originalHtml;
          delete b.dataset.originalHtml;
        }
      }
    }
    var spinIcon = document.getElementById('iconQuickRefresh');
    if (spinIcon) spinIcon.classList.remove('fa-spin');
  } catch (e) {}
});

window.addEventListener('unhandledrejection', function(event) {
  console.error('[Global Unhandled Rejection]:', event.reason);
  try {
    var loadingBtns2 = document.querySelectorAll('.btn-loading, button:disabled');
    for (var j = 0; j < loadingBtns2.length; j++) {
      var b2 = loadingBtns2[j];
      b2.classList.remove('btn-loading');
      b2.disabled = false;
      if (b2.dataset.originalHtml) {
        b2.innerHTML = b2.dataset.originalHtml;
        delete b2.dataset.originalHtml;
      }
    }
  } catch (e) {}
});

// Embedded Staff Data (Loaded dynamically via Backend getTeachers API)
var INITIAL_STAFF_DATA = [];

// ==========================================
// 2. INITIALIZATION (Fail-Safe)
// ==========================================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

function initApp() {
  try {
    // Initialize DD/MM/YYYY Date Pickers
    initDatePickers();

    // Restore Saved Teacher Session from LocalStorage (M4: 8-hour session TTL)
    try {
      var savedTeacherJson = localStorage.getItem('sittabut_logged_teacher');
      if (savedTeacherJson) {
        var savedTeacherObj = JSON.parse(savedTeacherJson);
        // M4 Session Expiry: Invalidate sessions older than 8 hours (1 working day)
        var SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
        var loginTimestamp = savedTeacherObj && savedTeacherObj.loginTimestamp ? Number(savedTeacherObj.loginTimestamp) : 0;
        var sessionAge = Date.now() - loginTimestamp;
        if (loginTimestamp > 0 && sessionAge > SESSION_TTL_MS) {
          localStorage.removeItem('sittabut_logged_teacher');
          console.log('[Session] Expired session cleared after ' + Math.round(sessionAge / 3600000) + ' hours');
        } else {
          appState.loggedTeacher = savedTeacherObj;
        }
      }
    } catch (e) {}

    // Load Dashboard Data & Teachers
    refreshDashboardData(false);
    populateAssignerOptions();
    renderTaskTemplatePills();
    loadTeachers();

    // Start Real-time Live Background Sync Engine
    startRealtimeSyncEngine();
  } catch (err) {
    console.error('initApp Error:', err);
  }
}

// ==========================================
// 3. FAIL-SAFE BUTTON & INTERACTION ENGINE
// ==========================================
function setButtonLoading(btn, isLoading, originalHtml, loadingText) {
  if (!btn) return;
  try {
    if (isLoading) {
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = originalHtml || btn.innerHTML;
      }
      btn.disabled = true;
      btn.classList.add('btn-loading');
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + (loadingText || 'กำลังประมวลผล...');

      // 12-Second Safety Auto-Recovery Timeout
      if (btn.dataset.loadingTimer) {
        clearTimeout(Number(btn.dataset.loadingTimer));
      }
      var timer = setTimeout(function() {
        setButtonLoading(btn, false);
      }, 12000);
      btn.dataset.loadingTimer = String(timer);
    } else {
      if (btn.dataset.loadingTimer) {
        clearTimeout(Number(btn.dataset.loadingTimer));
        delete btn.dataset.loadingTimer;
      }
      btn.classList.remove('btn-loading');
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        delete btn.dataset.originalHtml;
      }
      btn.disabled = false;
    }
  } catch (e) {
    console.warn('setButtonLoading error:', e);
    btn.disabled = false;
  }
}

function updateProgressDisplay(val) {
  var display = document.getElementById('quickProgressValueDisplay');
  if (display) {
    display.textContent = val;
  }
}

// ==========================================
// 4. TAB NAVIGATION
// ==========================================
function switchTab(tabId) {
  if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) {
    tabId = 'submit-portal';
  }
  appState.activeTab = tabId;

  // Update Views
  var views = document.querySelectorAll('.tab-view');
  for (var i = 0; i < views.length; i++) {
    views[i].style.display = 'none';
    views[i].classList.remove('active');
  }

  var activeView = document.getElementById('view-' + tabId);
  if (activeView) {
    activeView.style.display = 'block';
    activeView.classList.add('active');
  }

  // Smooth scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // On-demand tab actions
  if (tabId === 'tasks') {
    fetchTasksList();
  } else if (tabId === 'submit-portal') {
    if (appState.loggedTeacher) {
      renderLoggedInTeacherPortal();
    } else {
      renderTeacherLoginCard();
    }
  } else if (tabId === 'assign-task') {
    populateAssignerOptions();
    renderTaskTemplatePills();
    if (!appState.teachers || appState.teachers.length === 0) {
      loadTeachers();
    }
  } else if (tabId === 'teachers' && appState.teachers.length === 0) {
    loadTeachers();
  } else if (tabId === 'dashboard') {
    if (!appState.submissionAnalytics || appState.submissionAnalytics.length === 0) {
      loadSubmissionAnalytics();
    }
  }
}

// ==========================================
// 5. DATA FETCHING & DASHBOARD RENDERING
// ==========================================
function refreshDashboardData(forceRefresh) {
  if (forceRefresh) {
    showToast('กำลังซิงค์ข้อมูลล่าสุด...', 'info');
  }

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    if (forceRefresh) {
      google.script.run
        .withSuccessHandler(function() {
          fetchDashboardCore();
        })
        .withFailureHandler(handleGasError)
        .clearSystemCache();
    } else {
      fetchDashboardCore();
    }
  } else {
    // Local / Dev Mock Data
    renderMockDashboard();
  }
}

function fetchDashboardCore() {
  google.script.run
    .withSuccessHandler(function(res) {
      if (res && res.success) {
        appState.stats = res.stats || {};
        appState.tasks = res.recentTasks || [];
        appState.submissionAnalytics = res.submissionAnalytics || [];
        renderDashboardStats(res.stats);
        renderRecentTasksTable(res.recentTasks);
        renderWorkloadChart(res.stats);
        if (Array.isArray(res.submissionAnalytics) && res.submissionAnalytics.length > 0) {
          renderSubmissionAnalytics(res.submissionAnalytics);
        } else {
          loadSubmissionAnalytics();
        }
        showToast('ข้อมูลอัปเดตเรียบร้อยแล้ว', 'success');
      } else {
        renderRecentTasksTable([]);
        showToast('ไม่สามารถดึงข้อมูล: ' + (res ? res.message : 'Unknown error'), 'error');
      }
    })
    .withFailureHandler(function(err) {
      handleGasError(err);
      renderRecentTasksTable([]);
    })
    .getInitialDashboardData();
}

function renderDashboardStats(stats) {
  if (!stats) return;
  var totalEl = document.getElementById('statTotalTasks');
  var pendingEl = document.getElementById('statPendingTasks');
  var compEl = document.getElementById('statCompletedTasks');
  var urgEl = document.getElementById('statUrgentTasks');
  var rateEl = document.getElementById('statCompletedRate');
  var dbStatusEl = document.getElementById('statActiveDb');

  var total = stats.totalTasks || 0;
  var pending = stats.pending || 0;
  var inProg = stats.inProgress || 0;
  var completed = stats.completed || 0;
  var urgent = (stats.urgent || 0) + (stats.needsRevision || 0);
  var teachersCount = stats.totalTeachers || (appState.teachers ? appState.teachers.length : 98);

  if (totalEl) totalEl.innerText = total.toLocaleString();
  if (pendingEl) {
    pendingEl.innerText = (pending + inProg).toLocaleString() + ' งาน';
  }
  if (compEl) {
    compEl.innerText = completed.toLocaleString() + ' งาน';
  }
  if (urgEl) {
    urgEl.innerText = urgent.toLocaleString() + ' งาน';
  }
  if (rateEl) {
    var rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    rateEl.innerHTML = '<i class="fa-solid fa-chart-line"></i> สำเร็จ ' + rate + '%';
  }
  if (dbStatusEl) {
    dbStatusEl.innerText = teachersCount + ' ท่าน';
  }
}


// ==========================================
// SMART COLLAPSIBLE ASSIGNEE DISPLAY HELPER
// ==========================================
function formatAssigneeDisplayHtml(assigneeNamesStr, taskId) {
  if (!assigneeNamesStr || String(assigneeNamesStr).trim() === '' || assigneeNamesStr === '-') {
    return '<span style="color: #94A3B8;">-</span>';
  }
  
  var rawStr = String(assigneeNamesStr).trim();
  var names = rawStr.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  
  if (names.length === 0) return '<span style="color: #94A3B8;">-</span>';
  
  var safeDomId = 'assignees_more_' + String(taskId || Math.random().toString(36).substring(2, 9)).replace(/[^a-zA-Z0-9_-]/g, '_');

  // If all or large group (>= 50 people or total staff)
  var totalStaff = (appState.teachers && appState.teachers.length > 0) ? appState.teachers.length : 98;
  if (names.length >= 50 || names.length >= totalStaff * 0.7) {
    return '<div class="assignee-collapse-container">' +
      '<button type="button" class="badge btn-all-assignees-badge" style="cursor: pointer; background: #EEF2FF; color: #4338CA; border: 1.5px solid #C7D2FE; font-weight: 700; padding: 5px 12px; font-size: 12px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px;" onclick=\x27toggleAssigneesExpand("' + safeDomId + '", this, ' + names.length + ')\x27 title="คลิกเพื่อดูรายชื่อทั้งหมด">' +
        '<i class="fa-solid fa-users"></i> คณะครูและบุคลากรทั้งหมด (' + names.length + ' ท่าน) <i class="fa-solid fa-chevron-down" style="font-size: 10px; margin-left: 2px;"></i>' +
      '</button>' +
      '<div id="' + safeDomId + '" style="display: none; margin-top: 6px; padding: 8px 10px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; max-height: 160px; overflow-y: auto;">' +
        '<div style="font-weight: 600; color: #1E40AF; font-size: 11.5px; margin-bottom: 4px;"><i class="fa-solid fa-user-group text-primary"></i> รายชื่อผู้รับผิดชอบทั้งหมด (' + names.length + ' ท่าน):</div>' +
        '<div style="display: flex; flex-wrap: wrap; gap: 4px;">' +
          names.map(function(n) {
            return '<span style="background: #FFFFFF; color: #1E293B; padding: 2px 8px; border-radius: 6px; font-size: 11.5px; border: 1px solid #CBD5E1;">' + escapeHtml(n) + '</span>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }
  
  if (names.length <= 2) {
    return escapeHtml(names.join(', '));
  }
  
  // 3 or more names: Show first 2 + collapsible toggle badge
  var firstTwo = names.slice(0, 2).map(escapeHtml).join(', ');
  var restCount = names.length - 2;
  
  return '<div class="assignee-collapse-container">' +
    '<span>' + firstTwo + '</span>' +
    '<button type="button" class="btn-more-assignees" onclick=\x27toggleAssigneesExpand("' + safeDomId + '", this, ' + restCount + ')\x27 title="คลิกเพื่อดูรายชื่อทั้งหมด">' +
      '+ อีก ' + restCount + ' ท่าน <i class="fa-solid fa-chevron-down"></i>' +
    '</button>' +
    '<div id="' + safeDomId + '" style="display: none; margin-top: 6px; padding: 8px 10px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; max-height: 160px; overflow-y: auto;">' +
      '<div style="font-weight: 600; color: #1E40AF; font-size: 11.5px; margin-bottom: 4px;"><i class="fa-solid fa-user-group text-primary"></i> รายชื่อผู้รับผิดชอบทั้งหมด (' + names.length + ' ท่าน):</div>' +
      '<div style="display: flex; flex-wrap: wrap; gap: 4px;">' +
        names.map(function(n) {
          return '<span style="background: #FFFFFF; color: #1E293B; padding: 2px 8px; border-radius: 6px; font-size: 11.5px; border: 1px solid #CBD5E1;">' + escapeHtml(n) + '</span>';
        }).join('') +
      '</div>' +
    '</div>' +
  '</div>';
}

function toggleAssigneesExpand(boxId, btn, count) {
  var box = document.getElementById(boxId);
  if (!box) return;
  var isBadge = btn && btn.classList.contains('btn-all-assignees-badge');
  if (box.style.display === 'none' || !box.style.display) {
    box.style.display = 'block';
    if (btn) {
      if (isBadge) {
        btn.innerHTML = '<i class="fa-solid fa-users"></i> คณะครูและบุคลากรทั้งหมด (' + count + ' ท่าน) <i class="fa-solid fa-chevron-up" style="font-size: 10px; margin-left: 2px;"></i>';
      } else {
        btn.innerHTML = 'ย่อกลับ <i class="fa-solid fa-chevron-up"></i>';
      }
    }
  } else {
    box.style.display = 'none';
    if (btn) {
      if (isBadge) {
        btn.innerHTML = '<i class="fa-solid fa-users"></i> คณะครูและบุคลากรทั้งหมด (' + count + ' ท่าน) <i class="fa-solid fa-chevron-down" style="font-size: 10px; margin-left: 2px;"></i>';
      } else {
        btn.innerHTML = '+ อีก ' + count + ' ท่าน <i class="fa-solid fa-chevron-down"></i>';
      }
    }
  }
}
window.formatAssigneeDisplayHtml = formatAssigneeDisplayHtml;
window.toggleAssigneesExpand = toggleAssigneesExpand;

function formatAssignerName(assignedBy) {
  if (!assignedBy) return 'ผู้ดูแลระบบ';
  var str = String(assignedBy).trim();
  if (str === 'แอดมิน' || str.toLowerCase() === 'admin' || str === 'ผู้ดูแลระบบ') return 'ผู้ดูแลระบบ';

  // 1. Try to extract empId from start of string, e.g. "00129 - ..."
  var idMatch = str.match(/^(\d{1,5})\s*[-:]\s*(.+)$/);
  var extractedId = idMatch ? idMatch[1] : null;
  var remainingText = idMatch ? idMatch[2].trim() : str;

  // 2. If we have empId, try finding teacher in appState.teachers or INITIAL_STAFF_DATA
  if (extractedId) {
    var teachersList = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : (window.INITIAL_STAFF_DATA || []);
    var fmtId = format5DigitId(extractedId);
    var found = teachersList.find(function(t) {
      return format5DigitId(String(t.empId || '')) === fmtId || String(t.empId || '').trim() === extractedId;
    });
    if (found) {
      var teacherFullName = found.fullName || ((found.prefix || '') + (found.firstName || '') + ' ' + (found.lastName || ''));
      if (teacherFullName && teacherFullName.trim()) {
        return teacherFullName.trim();
      }
    }
  }

  // 3. Clean remainingText: strip trailing parentheses like (วิชาการ), (ผู้อำนวยการ), (ร้านอาหารโรงเรียน)
  remainingText = remainingText.replace(/\s*\([^)]*\)\s*$/, '').trim();

  // 4. If remainingText still has ID prefix, strip it
  if (remainingText.indexOf(' - ') !== -1) {
    var p = remainingText.split(' - ');
    if (/^\d+$/.test(p[0].trim())) {
      remainingText = p.slice(1).join(' - ').trim();
    }
  }

  // 5. Match against master teacher directory to retrieve pure name
  var allTeachers = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : (window.INITIAL_STAFF_DATA || []);
  var rNorm = remainingText.replace(/\s+/g, '');
  if (rNorm) {
    var matched = allTeachers.find(function(t) {
      var tNorm = (t.fullName || ((t.prefix || '') + (t.firstName || '') + ' ' + (t.lastName || ''))).replace(/\s+/g, '');
      return tNorm && (tNorm.indexOf(rNorm) !== -1 || rNorm.indexOf(tNorm) !== -1);
    });
    if (matched) {
      var mFullName = matched.fullName || ((matched.prefix || '') + (matched.firstName || '') + ' ' + (matched.lastName || ''));
      if (mFullName && mFullName.trim()) return mFullName.trim();
    }
  }

  return (remainingText || 'ผู้ดูแลระบบ').replace(/\s+/g, ' ').trim();
}
window.formatAssignerName = formatAssignerName;

function renderRecentTasksTable(tasks) {
  var tbody = document.getElementById('tableRecentTasksBody');
  if (!tbody) return;

  if (!tasks || tasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fa-solid fa-folder-open empty-state-icon"></i><p>ไม่มีภาระงานในระบบในขณะนี้</p></td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var safeId = escapeHtml(t.taskId);
    var assignerName = formatAssignerName(t.assignedBy);

    html += '<tr>' +
      '<td><strong>' + safeId + '</strong></td>' +
      '<td>' +
        '<div style="font-weight: 600; color: #1E3A8A;">' + escapeHtml(t.title) + '</div>' +
        '<small style="color: #64748B;">' + escapeHtml(t.category) + '</small>' +
      '</td>' +
      '<td style="white-space: nowrap;"><div style="font-weight: 600; color: #1E3A8A; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px;" title="' + escapeHtml(t.assignedBy || 'ผู้ดูแลระบบ') + '"><i class="fa-solid fa-user-tie text-primary" style="flex-shrink: 0;"></i><span>' + escapeHtml(assignerName) + '</span></div></td>' +
      '<td>' + formatAssigneeDisplayHtml(t.assigneeNames, t.taskId) + '</td>' +
      '<td>' + formatThaiDate(t.dueDate) + '</td>' +
      '<td><span class="badge badge-priority-' + escapeHtml(t.priority) + '">' + escapeHtml(t.priority) + '</span></td>' +
      '<td><span class="badge badge-status-' + escapeHtml(t.status) + '">' + escapeHtml(t.status) + '</span></td>' +
      '<td style="text-align: center;">' +
        '<button type="button" class="btn btn-secondary btn-sm" onclick=\x27openTaskDetails("' + safeId + '")\x27>' +
          '<i class="fa-solid fa-eye"></i> ดู' +
        '</button>' +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
}

function renderWorkloadChart(stats) {
  try {
    if (typeof Chart === 'undefined') {
      console.warn('Chart.js not yet loaded, retrying shortly');
      setTimeout(function() { renderWorkloadChart(stats); }, 500);
      return;
    }

    stats = stats || appState.stats || {};
    var deptCounts = stats.departmentsCount || {};
    var deptLabels = Object.keys(deptCounts);
    var deptData = Object.values(deptCounts);

    if (deptLabels.length === 0) {
      deptLabels = ['กลุ่มสาระฯ ภาษาไทย', 'กลุ่มสาระฯ คณิตศาสตร์', 'กลุ่มสาระฯ วิทยาศาสตร์', 'กลุ่มสาระฯ ภาษาต่างประเทศ', 'แผนกปฐมวัย', 'ฝ่ายบริหาร'];
      deptData = [3, 4, 5, 4, 3, 2];
    }

    // 1. Render Department Workload Chart (Bar)
    var ctxDept = document.getElementById('chartDepartmentWorkload');
    if (ctxDept) {
      if (appState.chartInstance) {
        try { appState.chartInstance.destroy(); } catch (e) {}
      }

      var barColors = [
        'rgba(37, 99, 235, 0.85)',
        'rgba(79, 70, 229, 0.85)',
        'rgba(14, 165, 233, 0.85)',
        'rgba(16, 185, 129, 0.85)',
        'rgba(245, 158, 11, 0.85)',
        'rgba(139, 92, 246, 0.85)',
        'rgba(236, 72, 153, 0.85)',
        'rgba(20, 184, 166, 0.85)',
        'rgba(234, 88, 12, 0.85)',
        'rgba(99, 102, 241, 0.85)'
      ];

      appState.chartInstance = new Chart(ctxDept, {
        type: 'bar',
        data: {
          labels: deptLabels,
          datasets: [{
            label: 'จำนวนภาระงาน (งาน)',
            data: deptData,
            backgroundColor: deptLabels.map(function(_, idx) { return barColors[idx % barColors.length]; }),
            borderColor: deptLabels.map(function(_, idx) { return barColors[idx % barColors.length].replace('0.85', '1'); }),
            borderWidth: 1.5,
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1E293B',
              padding: 10,
              titleFont: { family: 'Prompt', size: 13, weight: 'bold' },
              bodyFont: { family: 'Prompt', size: 12 },
              cornerRadius: 8
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, font: { family: 'Prompt', size: 11 } },
              grid: { color: '#F1F5F9' }
            },
            x: {
              ticks: {
                font: { family: 'Prompt', size: 10.5 },
                maxRotation: 45,
                minRotation: 0,
                autoSkip: false
              },
              grid: { display: false }
            }
          }
        }
      });
    }

    // 2. Render Task Status Doughnut Chart
    var ctxStatus = document.getElementById('chartTaskStatusDoughnut');
    if (ctxStatus) {
      if (appState.chartStatusInstance) {
        try { appState.chartStatusInstance.destroy(); } catch (e) {}
      }

      var completed = stats.completed || 0;
      var inProgress = stats.inProgress || 0;
      var pending = stats.pending || 0;
      var needsRevision = stats.needsRevision || 0;
      var total = stats.totalTasks || (completed + inProgress + pending + needsRevision);

      var statusData = [completed, inProgress, pending, needsRevision];
      if (total === 0) {
        statusData = [1, 0, 0, 0];
      }

      appState.chartStatusInstance = new Chart(ctxStatus, {
        type: 'doughnut',
        data: {
          labels: ['เสร็จสมบูรณ์', 'กำลังดำเนินการ', 'รอดำเนินการ', 'ต้องปรับปรุง'],
          datasets: [{
            data: statusData,
            backgroundColor: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444'],
            hoverBackgroundColor: ['#059669', '#2563EB', '#D97706', '#DC2626'],
            borderWidth: 2,
            borderColor: '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                boxWidth: 12,
                padding: 14,
                font: { family: 'Prompt', size: 11.5, weight: '500' }
              }
            },
            tooltip: {
              backgroundColor: '#1E293B',
              padding: 10,
              titleFont: { family: 'Prompt', size: 13 },
              bodyFont: { family: 'Prompt', size: 12 },
              cornerRadius: 8
            }
          }
        }
      });
    }

    // 3. Render Task Priority Chart
    var ctxPriority = document.getElementById('chartTaskPriority');
    if (ctxPriority) {
      if (appState.chartPriorityInstance) {
        try { appState.chartPriorityInstance.destroy(); } catch (e) {}
      }

      var pCounts = stats.prioritiesCount || {};
      var urgentMax = pCounts['ด่วนที่สุด'] || 0;
      var urgentHigh = pCounts['ด่วนมาก'] || 0;
      var urgentMed = pCounts['ด่วน'] || 0;
      var urgentNormal = pCounts['ปกติ'] || (stats.totalTasks ? Math.max(0, stats.totalTasks - (urgentMax + urgentHigh + urgentMed)) : 0);

      var priLabels = ['ด่วนที่สุด', 'ด่วนมาก', 'ด่วน', 'ปกติ'];
      var priData = [urgentMax, urgentHigh, urgentMed, urgentNormal];
      if (urgentMax + urgentHigh + urgentMed + urgentNormal === 0) {
        priData = [0, 0, 1, 3];
      }

      appState.chartPriorityInstance = new Chart(ctxPriority, {
        type: 'doughnut',
        data: {
          labels: priLabels,
          datasets: [{
            data: priData,
            backgroundColor: ['#DC2626', '#EA580C', '#F59E0B', '#3B82F6'],
            hoverBackgroundColor: ['#B91C1C', '#C2410C', '#D97706', '#1D4ED8'],
            borderWidth: 2,
            borderColor: '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                boxWidth: 12,
                padding: 14,
                font: { family: 'Prompt', size: 11.5, weight: '500' }
              }
            },
            tooltip: {
              backgroundColor: '#1E293B',
              padding: 10,
              titleFont: { family: 'Prompt', size: 13 },
              bodyFont: { family: 'Prompt', size: 12 },
              cornerRadius: 8
            }
          }
        }
      });
    }

    // 4. Render Department Workload Ranking List
    var rankContainer = document.getElementById('departmentProgressCardsContainer');
    if (rankContainer) {
      var sortedDepts = [];
      for (var d in deptCounts) {
        if (d && d !== 'ทั่วไป') {
          sortedDepts.push({ name: d, count: deptCounts[d] });
        }
      }
      sortedDepts.sort(function(a, b) { return b.count - a.count; });

      if (sortedDepts.length === 0) {
        sortedDepts = [
          { name: 'กลุ่มสาระฯ วิทยาศาสตร์และเทคโนโลยี', count: 5 },
          { name: 'กลุ่มสาระฯ คณิตศาสตร์', count: 4 },
          { name: 'กลุ่มสาระฯ ภาษาไทย', count: 3 },
          { name: 'กลุ่มสาระฯ ภาษาต่างประเทศ', count: 3 },
          { name: 'ฝ่ายบริหารงานวิชาการ', count: 2 }
        ];
      }

      var maxCount = sortedDepts[0] ? sortedDepts[0].count : 1;
      var rankHtml = '';
      for (var r = 0; r < Math.min(6, sortedDepts.length); r++) {
        var item = sortedDepts[r];
        var pct = maxCount > 0 ? Math.round((item.count / maxCount) * 100) : 0;
        var rankBadgeColor = r === 0 ? '#FEF3C7; color:#B45309; border:1px solid #FDE68A;' : (r === 1 ? '#E2E8F0; color:#475569;' : '#F1F5F9; color:#64748B;');

        rankHtml += '<div class="dept-ranking-row">' +
          '<div style="display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0;">' +
            '<span class="badge" style="background:' + rankBadgeColor + ' font-size: 11px; font-weight: 700; width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%;">' + (r + 1) + '</span>' +
            '<div style="flex: 1; min-width: 0;">' +
              '<div style="font-weight: 600; color: #1E293B; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">' + escapeHtml(item.name) + '</div>' +
              '<div style="width: 100%; height: 5px; background: #E2E8F0; border-radius: 3px; margin-top: 4px; overflow: hidden;">' +
                '<div style="width:' + pct + '%; height: 100%; background: linear-gradient(90deg, #3B82F6, #8B5CF6); border-radius: 3px;"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div style="text-align: right; margin-left: 12px;">' +
            '<span class="badge" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-weight: 700; font-size: 12px;">' + item.count + ' งาน</span>' +
          '</div>' +
        '</div>';
      }
      rankContainer.innerHTML = rankHtml;
    }

  } catch (err) {
    console.warn('renderWorkloadChart Error:', err);
  }
}

// ==========================================
// 5.5 SUBMISSION TRACKING ANALYTICS (คนส่งงาน vs คนไม่ส่งงาน)
// ==========================================
function loadSubmissionAnalytics() {
  var container = document.getElementById('submissionAnalyticsListContainer');
  if (container && (!appState.submissionAnalytics || appState.submissionAnalytics.length === 0)) {
    container.innerHTML = '<div style="text-align: center; padding: 48px 20px; background: #FFFFFF; border-radius: 16px; border: 1.5px dashed #CBD5E1;">' +
      '<i class="fa-solid fa-spinner fa-spin" style="font-size: 32px; color: #2563EB; margin-bottom: 12px;"></i>' +
      '<p style="margin: 0; color: #64748B; font-weight: 500;">กำลังโหลดรายงานการส่งงานตามรหัสงานและชื่องาน...</p>' +
      '</div>';
  }

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success && res.tasks) {
          appState.submissionAnalytics = res.tasks;
          renderSubmissionAnalytics(res.tasks);
        } else {
          renderSubmissionAnalytics([]);
        }
      })
      .withFailureHandler(function(err) {
        console.warn('loadSubmissionAnalytics error:', err);
        renderSubmissionAnalytics([]);
      })
      .getSubmissionAnalyticsByTasks();
  } else {
    // Local / Dev Fallback Mock
    var mockData = [
      {
        taskId: 'TSK-2026-001',
        title: 'จัดทำแผนการจัดการเรียนรู้ ภาคเรียนที่ 1',
        dueDate: '15/05/2026',
        status: 'กำลังดำเนินการ',
        assignedBy: 'ผู้อำนวยการ',
        totalAssignees: 3,
        submittedCount: 2,
        notSubmittedCount: 1,
        percent: 67,
        submittedList: [
          { empId: '00101', cleanEmpId: '00101', name: 'ครูสมศรี มีสุข', submissionDate: '10/05/2026 14:30', fileUrl: 'https://drive.google.com', statusApproval: 'ส่งงานแล้ว', notes: 'ส่งแผนครบถ้วน' },
          { empId: '00102', cleanEmpId: '00102', name: 'ครูสมชาย รักเรียน', submissionDate: '11/05/2026 09:15', fileUrl: 'https://drive.google.com', statusApproval: 'อนุมัติแล้ว', notes: 'ตรวจเรียบร้อย' }
        ],
        notSubmittedList: [
          { empId: '00103', cleanEmpId: '00103', name: 'ครูวิชัย ใจดี', position: 'ครู ค.ศ.2', department: 'กลุ่มสาระฯ วิทยาศาสตร์', phone: '0812345678' }
        ]
      }
    ];
    appState.submissionAnalytics = mockData;
    renderSubmissionAnalytics(mockData);
  }
}

function refreshSubmissionAnalytics() {
  var container = document.getElementById('submissionAnalyticsListContainer');
  if (container) {
    container.innerHTML = '<div style="text-align: center; padding: 48px 20px; background: #FFFFFF; border-radius: 16px; border: 1.5px dashed #CBD5E1;">' +
      '<i class="fa-solid fa-spinner fa-spin" style="font-size: 32px; color: #2563EB; margin-bottom: 12px;"></i>' +
      '<p style="margin: 0; color: #64748B; font-weight: 500;">กำลังรีเฟรชข้อมูลรายงานการส่งงาน...</p>' +
      '</div>';
  }

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success && res.tasks) {
          appState.submissionAnalytics = res.tasks;
          renderSubmissionAnalytics(res.tasks);
          showToast('รีเฟรชข้อมูลการส่งงานสำเร็จ (' + res.tasks.length + ' งาน)', 'success');
        } else {
          renderSubmissionAnalytics([]);
          showToast('ไม่พบข้อมูลการส่งงาน', 'warning');
        }
      })
      .withFailureHandler(function(err) {
        handleGasError(err);
        renderSubmissionAnalytics([]);
      })
      .getSubmissionAnalyticsByTasks();
  } else {
    loadSubmissionAnalytics();
  }
}

function renderSubmissionAnalytics(tasks) {
  tasks = tasks || appState.submissionAnalytics || [];
  appState.submissionAnalytics = tasks;

  // Calculate Summary Counters
  var total = tasks.length;
  var incomplete = 0;
  var completed = 0;

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    if (t.notSubmittedCount > 0) {
      incomplete++;
    } else {
      completed++;
    }
  }

  var elAll = document.getElementById('countSubAnalyticsAll');
  if (elAll) elAll.textContent = total;
  var elInc = document.getElementById('countSubAnalyticsIncomplete');
  if (elInc) elInc.textContent = incomplete;
  var elCom = document.getElementById('countSubAnalyticsCompleted');
  if (elCom) elCom.textContent = completed;

  filterSubmissionAnalytics();
}

function setSubAnalyticsFilter(btn, filter) {
  appState.subAnalyticsFilter = filter || 'all';

  var btns = document.querySelectorAll('.btn-sub-filter');
  for (var i = 0; i < btns.length; i++) {
    btns[i].classList.remove('active');
  }
  if (btn) btn.classList.add('active');

  filterSubmissionAnalytics();
}

function filterSubmissionAnalytics() {
  var container = document.getElementById('submissionAnalyticsListContainer');
  if (!container) return;

  var tasks = appState.submissionAnalytics || [];
  if (tasks.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 48px 20px; background: #FFFFFF; border-radius: 16px; border: 1.5px dashed #CBD5E1;">' +
      '<i class="fa-solid fa-folder-open" style="font-size: 38px; color: #94A3B8; margin-bottom: 12px;"></i>' +
      '<p style="margin: 0; color: #64748B; font-weight: 600; font-size: 15px;">ยังไม่มีข้อมูลภาระงานในระบบ</p>' +
      '<p style="margin: 4px 0 0; color: #94A3B8; font-size: 13px;">เริ่มมอบหมายงานใหม่เพื่อติดตามสถานะการส่งงานได้ทันที</p>' +
      '</div>';
    return;
  }

  var searchInput = document.getElementById('searchSubmissionAnalyticsInput');
  var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  var currentFilter = appState.subAnalyticsFilter || 'all';

  var filtered = tasks.filter(function(task) {
    // 1. Text Search Filter (Task ID, Title, or Assigner Name)
    var matchQuery = true;
    if (query) {
      var tId = String(task.taskId || '').toLowerCase();
      var tTitle = String(task.title || '').toLowerCase();
      var tAssignedBy = String(task.assignedBy || '').toLowerCase();
      var tAssignedByFormatted = String(formatAssignerName(task.assignedBy) || '').toLowerCase();
      matchQuery = (tId.indexOf(query) !== -1) || 
                   (tTitle.indexOf(query) !== -1) || 
                   (tAssignedBy.indexOf(query) !== -1) || 
                   (tAssignedByFormatted.indexOf(query) !== -1);
    }

    // 2. Status Filter
    var matchStatus = true;
    if (currentFilter === 'incomplete') {
      matchStatus = (task.notSubmittedCount > 0);
    } else if (currentFilter === 'completed') {
      matchStatus = (task.notSubmittedCount === 0);
    }

    return matchQuery && matchStatus;
  });

  if (filtered.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 40px 20px; background: #FFFFFF; border-radius: 16px; border: 1.5px dashed #CBD5E1;">' +
      '<i class="fa-solid fa-magnifying-glass" style="font-size: 32px; color: #94A3B8; margin-bottom: 10px;"></i>' +
      '<p style="margin: 0; color: #64748B; font-weight: 600;">ไม่พบรายการงานที่ตรงกับเงื่อนไขการค้นหา</p>' +
      '<p style="margin: 4px 0 0; color: #94A3B8; font-size: 13px;">ลองค้นหาด้วยคำอื่น หรือเลือกตัวกรอง "ทั้งหมด"</p>' +
      '</div>';
    return;
  }

  var html = '';
  for (var k = 0; k < filtered.length; k++) {
    var task = filtered[k];
    var safeTaskId = escapeHtml(task.taskId || '');
    var safeTitle = escapeHtml(task.title || '');
    var safeDueDate = escapeHtml(task.dueDate || '-');
    var safeAssignedBy = escapeHtml(formatAssignerName(task.assignedBy));
    var percent = Number(task.percent) || 0;
    var isFull = (task.notSubmittedCount === 0 && task.totalAssignees > 0);

    html += '<div class="sub-analytics-task-card" id="taskCard_' + safeTaskId + '">' +
      // Header Card
      '<div class="sub-analytics-header" onclick="toggleTaskSubDetail(\'' + safeTaskId + '\')">' +
        '<div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 10px;">' +
          '<div>' +
            '<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;">' +
              '<span class="badge" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-weight: 700; font-size: 12.5px; padding: 3px 9px; border-radius: 6px;">' +
                '<i class="fa-solid fa-hashtag"></i> รหัสงาน: ' + safeTaskId +
              '</span>' +
              (safeDueDate && safeDueDate !== '-' ? '<span style="font-size: 12px; color: #64748B;"><i class="fa-regular fa-calendar-check text-primary"></i> กำหนดส่ง: <strong>' + safeDueDate + '</strong></span>' : '') +
              (safeAssignedBy ? '<span style="font-size: 12px; color: #64748B;"><i class="fa-solid fa-user-tie text-secondary"></i> มอบหมายโดย: ' + safeAssignedBy + '</span>' : '') +
            '</div>' +
            '<h3 style="margin: 0; font-size: 16.5px; font-weight: 700; color: #0F172A; line-height: 1.4;">' +
              safeTitle +
            '</h3>' +
          '</div>' +

          // Badges: ผู้รับผิดชอบ, คนส่งงาน, คนไม่ส่งงาน
          '<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;" onclick="event.stopPropagation()">' +
            '<span class="badge" style="background: #F1F5F9; color: #475569; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 8px;" title="จำนวนผู้รับผิดชอบทั้งหมด">' +
              '<i class="fa-solid fa-users"></i> ทั้งหมด: <strong>' + task.totalAssignees + '</strong> ท่าน' +
            '</span>' +
            '<span class="badge" style="background: #DCFCE7; color: #15803D; font-size: 12px; font-weight: 700; padding: 6px 10px; border-radius: 8px; border: 1px solid #BBF7D0;" title="ส่งงานแล้ว">' +
              '<i class="fa-solid fa-circle-check"></i> ส่งงานแล้ว: <strong>' + task.submittedCount + '</strong> ท่าน' +
            '</span>' +
            (task.notSubmittedCount > 0 ?
              '<span class="badge" style="background: #FEE2E2; color: #B91C1C; font-size: 12px; font-weight: 700; padding: 6px 10px; border-radius: 8px; border: 1px solid #FECACA;" title="ยังไม่ส่งงาน">' +
                '<i class="fa-solid fa-clock"></i> ยังไม่ส่ง: <strong>' + task.notSubmittedCount + '</strong> ท่าน' +
              '</span>' :
              '<span class="badge" style="background: #ECFDF5; color: #047857; font-size: 12px; font-weight: 700; padding: 6px 10px; border-radius: 8px; border: 1px solid #A7F3D0;">' +
                '<i class="fa-solid fa-check-double"></i> ส่งครบ 100%' +
              '</span>'
            ) +
          '</div>' +
        '</div>' +

        // Progress Bar
        '<div style="margin-top: 8px; display: flex; align-items: center; gap: 12px;">' +
          '<div style="flex: 1; height: 8px; background: #E2E8F0; border-radius: 999px; overflow: hidden; position: relative;">' +
            '<div style="height: 100%; width: ' + percent + '%; background: ' + (isFull ? 'linear-gradient(90deg, #10B981, #059669)' : 'linear-gradient(90deg, #3B82F6, #2563EB)') + '; border-radius: 999px; transition: width 0.3s ease;"></div>' +
          '</div>' +
          '<span style="font-size: 12px; font-weight: 700; color: ' + (isFull ? '#059669' : '#2563EB') + '; min-width: 40px; text-align: right;">' + percent + '%</span>' +
        '</div>' +

        // Action Toolbar
        '<div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px; padding-top: 10px; border-top: 1px dashed #E2E8F0;" onclick="event.stopPropagation()">' +
          '<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">' +
            '<button type="button" class="btn btn-sm btn-outline-primary" onclick="toggleTaskSubDetail(\'' + safeTaskId + '\')" style="border-radius: 8px; font-size: 12px; font-weight: 600; padding: 5px 12px;">' +
              '<i id="subDetailIcon_' + safeTaskId + '" class="fa-solid fa-chevron-down"></i> ดูรายชื่อคนส่ง / ยังไม่ส่ง' +
            '</button>' +
            (task.notSubmittedCount > 0 ?
              '<button type="button" class="btn btn-sm" onclick="copyNotSubmittedTeachers(\'' + safeTaskId + '\')" style="background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; border-radius: 8px; font-size: 12px; font-weight: 600; padding: 5px 12px;" title="คัดลอกรายชื่อครูที่ยังไม่ส่งงานเพื่อติดตาม">' +
                '<i class="fa-regular fa-copy"></i> คัดลอกรายชื่อคนยังไม่ส่ง' +
              '</button>' : '') +
          '</div>' +
          '<div style="display: flex; gap: 6px; align-items: center;">' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" onclick="openTaskSubmissionsReport(\'' + safeTaskId + '\')" style="border-radius: 8px; font-size: 12px; padding: 5px 10px;" title="ดูรายงานสรุปแบบพิมพ์">' +
              '<i class="fa-solid fa-print"></i> พิมพ์รายงาน' +
            '</button>' +
            '<button type="button" class="btn btn-sm btn-outline-primary" onclick="openTaskDetails(\'' + safeTaskId + '\')" style="border-radius: 8px; font-size: 12px; padding: 5px 10px;" title="ดูรายละเอียดงานเต็ม">' +
              '<i class="fa-solid fa-eye"></i> รายละเอียดงาน' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Collapsible Detail Panel (2 Columns: ส่งงานแล้ว vs ยังไม่ส่งงาน)
      '<div id="subDetail_' + safeTaskId + '" class="sub-analytics-detail" style="display: none;">' +
        '<div class="sub-analytics-grid-2col">' +

          // Col 1: คนส่งงานแล้ว
          '<div class="sub-column-box submitted-box">' +
            '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #BBF7D0;">' +
              '<div style="font-weight: 700; color: #166534; font-size: 14px; display: flex; align-items: center; gap: 6px;">' +
                '<i class="fa-solid fa-circle-check" style="color: #16A34A;"></i> ผู้ที่ส่งงานแล้ว' +
              '</div>' +
              '<span class="badge" style="background: #DCFCE7; color: #15803D; font-weight: 700; font-size: 11.5px; border-radius: 6px; padding: 2px 8px;">' +
                task.submittedCount + ' ท่าน' +
              '</span>' +
            '</div>' +
            (task.submittedList && task.submittedList.length > 0 ?
              '<div class="table-responsive" style="max-height: 280px; overflow-y: auto;">' +
                '<table class="custom-table" style="font-size: 12.5px; width: 100%; margin: 0;">' +
                  '<thead>' +
                    '<tr style="background: #F0FDF4;">' +
                      '<th style="width: 35px; padding: 6px 8px;">#</th>' +
                      '<th style="padding: 6px 8px;">รหัส</th>' +
                      '<th style="padding: 6px 8px;">ชื่อ-นามสกุล</th>' +
                      '<th style="padding: 6px 8px;">วันที่ส่ง</th>' +
                      '<th style="padding: 6px 8px; text-align: center;">เอกสาร / ผลงาน</th>' +
                    '</tr>' +
                  '</thead>' +
                  '<tbody>' +
                    (function() {
                      var seenSubNames = {};
                      var uniqueSubs = [];
                      (task.submittedList || []).forEach(function(s) {
                        var norm = normalizeThaiName(s.name || s.empId || '');
                        if (!norm || !seenSubNames[norm]) {
                          if (norm) seenSubNames[norm] = true;
                          uniqueSubs.push(s);
                        }
                      });
                      return uniqueSubs.map(function(sub, sIdx) {
                        var cleanId = escapeHtml(sub.cleanEmpId || sub.empId || '');
                        var sName = escapeHtml(sub.name || '-');
                        var sDate = escapeHtml(sub.submissionDate || '-');
                        var urls = (sub.fileUrls && sub.fileUrls.length > 0) ? sub.fileUrls : parseFileUrlsFrontend(sub.fileUrl);
                        var sFile = '';
                        if (urls.length === 0) {
                          sFile = '<span style="color: #94A3B8; font-size: 11px;">ไม่มีไฟล์แนบ</span>';
                        } else if (urls.length === 1) {
                          var u = urls[0];
                          sFile = '<div style="display: inline-flex; gap: 4px; align-items: center; justify-content: center;">' +
                            '<button type="button" class="btn btn-sm" onclick=\'openPdfViewer("' + escapeHtml(u) + '", "' + escapeHtml(sName + ' - ' + task.title) + '")\' style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; padding: 2px 8px; font-size: 11px; border-radius: 5px; display: inline-flex; align-items: center; gap: 4px; cursor: pointer;" title="เปิดดูเอกสาร"><i class="fa-solid fa-eye"></i> ดูไฟล์</button>' +
                            '<a href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="background: #F8FAFC; color: #475569; border: 1px solid #CBD5E1; padding: 2px 7px; font-size: 11px; border-radius: 5px; text-decoration: none; display: inline-flex; align-items: center;" title="เปิดในแท็บใหม่ (Google Drive)"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>' +
                          '</div>';
                        } else {
                          sFile = '<div style="display: inline-flex; flex-wrap: wrap; gap: 4px; align-items: center; justify-content: center;">';
                          for (var fi = 0; fi < urls.length; fi++) {
                            var uf = urls[fi];
                            sFile += '<button type="button" class="btn btn-sm" onclick=\'openPdfViewer("' + escapeHtml(uf) + '", "' + escapeHtml(sName + ' - ' + task.title + ' (' + (fi+1) + '/' + urls.length + ')') + '")\' style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; padding: 2px 6px; font-size: 10.5px; border-radius: 5px; display: inline-flex; align-items: center; gap: 3px; cursor: pointer;"><i class="fa-solid fa-file"></i> ไฟล์ ' + (fi + 1) + '</button>';
                          }
                          sFile += '</div>';
                        }
                        return '<tr>' +
                          '<td style="padding: 6px 8px; color: #64748B;">' + (sIdx + 1) + '</td>' +
                          '<td style="padding: 6px 8px; font-weight: 600; color: #1E40AF;">' + cleanId + '</td>' +
                          '<td style="padding: 6px 8px; font-weight: 600; color: #0F172A;">' + sName + '</td>' +
                          '<td style="padding: 6px 8px; color: #475569; font-size: 11.5px;">' + sDate + '</td>' +
                          '<td style="padding: 6px 8px; text-align: center;">' + sFile + '</td>' +
                        '</tr>';
                      }).join('');
                    })() +
                  '</tbody>' +
                '</table>' +
              '</div>' :
              '<div style="text-align: center; color: #94A3B8; padding: 24px 10px; font-size: 13px;">' +
                '<i class="fa-regular fa-hourglass" style="font-size: 24px; color: #CBD5E1; margin-bottom: 6px; display: block;"></i>' +
                'ยังไม่มีผู้ส่งงานในรายการนี้' +
              '</div>'
            ) +
          '</div>' +

          // Col 2: คนยังไม่ส่งงาน
          '<div class="sub-column-box not-submitted-box">' +
            '<div style="display: justify; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #FECACA;">' +
              '<div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">' +
                '<div style="font-weight: 700; color: #991B1B; font-size: 14px; display: flex; align-items: center; gap: 6px;">' +
                  '<i class="fa-solid fa-clock" style="color: #DC2626;"></i> ผู้ที่ยังไม่ส่งงาน' +
                '</div>' +
                '<span class="badge" style="background: #FEE2E2; color: #B91C1C; font-weight: 700; font-size: 11.5px; border-radius: 6px; padding: 2px 8px;">' +
                  task.notSubmittedCount + ' ท่าน' +
                '</span>' +
              '</div>' +
            '</div>' +
            (task.notSubmittedList && task.notSubmittedList.length > 0 ?
              '<div class="table-responsive" style="max-height: 280px; overflow-y: auto;">' +
                '<table class="custom-table" style="font-size: 12.5px; width: 100%; margin: 0;">' +
                  '<thead>' +
                    '<tr style="background: #FEF2F2;">' +
                      '<th style="width: 35px; padding: 6px 8px;">#</th>' +
                      '<th style="padding: 6px 8px;">รหัส</th>' +
                      '<th style="padding: 6px 8px;">ชื่อ-นามสกุล</th>' +
                      '<th style="padding: 6px 8px;">ตำแหน่ง</th>' +
                      '<th style="padding: 6px 8px; text-align: center;">สถานะ</th>' +
                    '</tr>' +
                  '</thead>' +
                  '<tbody>' +
                    (function() {
                      var seenSubNames = {};
                      (task.submittedList || []).forEach(function(s) {
                        var norm = normalizeThaiName(s.name || s.empId || '');
                        if (norm) seenSubNames[norm] = true;
                      });
                      var seenNotNames = {};
                      var uniqueNotSubs = [];
                      (task.notSubmittedList || []).forEach(function(ns) {
                        var norm = normalizeThaiName(ns.name || ns.empId || '');
                        if (!norm || (!seenSubNames[norm] && !seenNotNames[norm])) {
                          if (norm) seenNotNames[norm] = true;
                          uniqueNotSubs.push(ns);
                        }
                      });
                      return uniqueNotSubs.map(function(ns, nsIdx) {
                        var cleanId = escapeHtml(ns.cleanEmpId || ns.empId || '');
                        var nsName = escapeHtml(ns.name || '-');
                        var nsPos = escapeHtml(ns.position || ns.department || 'ครูผู้สอน');
                        return '<tr>' +
                          '<td style="padding: 6px 8px; color: #64748B;">' + (nsIdx + 1) + '</td>' +
                          '<td style="padding: 6px 8px; font-weight: 600; color: #B91C1C;">' + cleanId + '</td>' +
                          '<td style="padding: 6px 8px; font-weight: 600; color: #0F172A;">' + nsName + '</td>' +
                          '<td style="padding: 6px 8px; color: #475569; font-size: 11.5px;">' + nsPos + '</td>' +
                          '<td style="padding: 6px 8px; text-align: center;"><span class="badge" style="background: #FEE2E2; color: #B91C1C; font-size: 11px; padding: 2px 7px; border-radius: 5px; font-weight: 600;">ยังไม่ส่ง</span></td>' +
                        '</tr>';
                      }).join('');
                    })() +
                  '</tbody>' +
                '</table>' +
              '</div>' :
              '<div style="text-align: center; color: #15803D; padding: 24px 10px; font-size: 13px; font-weight: 600;">' +
                '<i class="fa-solid fa-circle-check" style="font-size: 28px; color: #16A34A; margin-bottom: 6px; display: block;"></i>' +
                'ผู้รับผิดชอบทุกคนส่งงานครบถ้วนแล้ว 100%' +
              '</div>'
            ) +
          '</div>' +

        '</div>' +
      '</div>' +
    '</div>';
  }

  container.innerHTML = html;
}

function toggleTaskSubDetail(taskId) {
  var panel = document.getElementById('subDetail_' + taskId);
  var icon = document.getElementById('subDetailIcon_' + taskId);
  if (!panel) return;

  if (panel.style.display === 'none' || !panel.style.display) {
    panel.style.display = 'block';
    if (icon) {
      icon.classList.remove('fa-chevron-down');
      icon.classList.add('fa-chevron-up');
    }
  } else {
    panel.style.display = 'none';
    if (icon) {
      icon.classList.remove('fa-chevron-up');
      icon.classList.add('fa-chevron-down');
    }
  }
}

function copyNotSubmittedTeachers(taskId) {
  var tasks = appState.submissionAnalytics || [];
  var task = tasks.find(function(t) { return String(t.taskId) === String(taskId); });
  if (!task || !task.notSubmittedList || task.notSubmittedList.length === 0) {
    showToast('ไม่มีรายชื่อผู้ค้างส่งงานในรายการนี้', 'info');
    return;
  }

  var lines = [];
  lines.push('รายชื่อผู้ยังไม่ส่งงาน');
  lines.push('รหัสงาน: ' + task.taskId);
  lines.push('ชื่องาน: ' + task.title);
  if (task.dueDate) lines.push('กำหนดส่ง: ' + task.dueDate);
  lines.push('จำนวนที่ยังไม่ส่ง: ' + task.notSubmittedList.length + ' ท่าน');
  lines.push('----------------------------------------');

  for (var i = 0; i < task.notSubmittedList.length; i++) {
    var teacher = task.notSubmittedList[i];
    var idStr = teacher.cleanEmpId ? ('(' + teacher.cleanEmpId + ') ') : '';
    var posStr = teacher.position ? (' - ' + teacher.position) : '';
    lines.push((i + 1) + '. ' + idStr + teacher.name + posStr);
  }
  lines.push('----------------------------------------');
  lines.push('โรงเรียนสีตบุตรบำรุง');

  var copyText = lines.join('\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(copyText).then(function() {
      showToast('คัดลอกรายชื่อ ' + task.notSubmittedList.length + ' ท่าน เรียบร้อยแล้ว', 'success');
    }).catch(function() {
      fallbackCopyText(copyText, task.notSubmittedList.length);
    });
  } else {
    fallbackCopyText(copyText, task.notSubmittedList.length);
  }
}

function fallbackCopyText(text, count) {
  var textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-9999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand('copy');
    showToast('คัดลอกรายชื่อ ' + count + ' ท่าน เรียบร้อยแล้ว', 'success');
  } catch (err) {
    showToast('ไม่สามารถคัดลอกได้อัตโนมัติ', 'error');
  }
  document.body.removeChild(textArea);
}

// ==========================================
// 6. TEACHERS DIRECTORY & SEEDING
// ==========================================
function loadTeachers() {
  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success && res.teachers && res.teachers.length > 0) {
          appState.teachers = res.teachers;
        } else {
          appState.teachers = INITIAL_STAFF_DATA;
        }
        populateTeacherCheckboxes();
        populateAssignerOptions();

        if (appState.loggedTeacher) {
          var fresh = appState.teachers.find(function(t) { return t.empId === appState.loggedTeacher.empId; });
          if (fresh) appState.loggedTeacher = fresh;
        }
      })
      .withFailureHandler(function() {
        appState.teachers = INITIAL_STAFF_DATA;
        populateTeacherCheckboxes();
        populateAssignerOptions();
      })
      .getTeachers();
  } else {
    appState.teachers = INITIAL_STAFF_DATA;
    populateTeacherCheckboxes();
    populateAssignerOptions();
  }
}

function populateTeacherCheckboxes() {
  var container = document.getElementById('teacherCheckboxesList');
  if (!container) return;

  if (!appState.teachers || appState.teachers.length === 0) {
    container.innerHTML = '<p style="color: #94A3B8; font-size: 13px;">ไม่มีรายชื่อครูในระบบ</p>';
    return;
  }

  var knownPrefixes = ['นาย', 'นาง', 'นางสาว', 'น.ส.', 'ดร.', 'ว่าที่ร้อยตรี', 'miss', 'mr.', 'mrs.', 'ms.'];

  var html = '';
  for (var i = 0; i < appState.teachers.length; i++) {
    var t = appState.teachers[i];
    var name = t.fullName || ((t.prefix || '') + (t.firstName || '') + ' ' + (t.lastName || ''));
    var empId = t.empId || format5DigitId(i + 1);
    var dept = t.department || t.position || 'กลุ่มสาระการเรียนรู้/ทั่วไป';
    if (knownPrefixes.indexOf(dept.toLowerCase()) !== -1) {
      dept = 'กลุ่มสาระการเรียนรู้/ทั่วไป';
    }

    html += '<label style="display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; padding: 6px 8px; border-radius: 8px; background: #fff; border: 1px solid #E2E8F0;" class="teacher-chk-item" data-name="' + escapeHtml(name.toLowerCase()) + '" data-id="' + escapeHtml(empId.toLowerCase()) + '" data-dept="' + escapeHtml(dept) + '">' +
      '<input type="checkbox" name="assignedTeachers" value="' + escapeHtml(empId) + '" data-name="' + escapeHtml(name) + '" onchange="updateSelectedTeachersCount()" style="accent-color: #2563EB;">' +
      '<span style="display:flex; flex-direction:column; line-height:1.2;">' +
        '<span style="font-weight:600; color:#1E3A8A;">' + escapeHtml(name) + '</span>' +
        '<small style="color:#64748B;">รหัส: <strong style="color:#2563EB;">' + escapeHtml(empId) + '</strong> | ' + escapeHtml(dept) + '</small>' +
      '</span>' +
    '</label>';
  }
  container.innerHTML = html;
  updateSelectedTeachersCount();
  populateTaskDepartmentDropdown();
}

function populateTaskDepartmentDropdown() {
  var select = document.getElementById('selectTaskDepartment');
  var filterDeptEl = document.getElementById('filterTaskDept');
  var teachers = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : [];
  if (teachers.length === 0) return;

  var deptCounts = {};
  for (var i = 0; i < teachers.length; i++) {
    var d = (teachers[i].department || teachers[i].position || '').trim();
    if (d && d !== 'ทั่วไป') {
      deptCounts[d] = (deptCounts[d] || 0) + 1;
    }
  }

  var uniqueDepts = Object.keys(deptCounts).sort();
  if (uniqueDepts.length === 0) return;

  if (select) {
    var curVal = select.value;
    var html = '<option value="">-- ทั้งหมดทุกกลุ่มงาน / ฝ่าย (แสดงครูทุกคน) --</option>';
    for (var j = 0; j < uniqueDepts.length; j++) {
      var dName = uniqueDepts[j];
      var cnt = deptCounts[dName];
      html += '<option value="' + escapeHtml(dName) + '">' + escapeHtml(dName) + ' (' + cnt + ' ท่าน)</option>';
    }
    select.innerHTML = html;
    if (curVal) select.value = curVal;
  }

  if (filterDeptEl) {
    var curFilter = filterDeptEl.value;
    var fHtml = '<option value="">ทุกฝ่าย / กลุ่มสาระฯ (ทั้งหมด)</option>';
    for (var k = 0; k < uniqueDepts.length; k++) {
      var fdName = uniqueDepts[k];
      fHtml += '<option value="' + escapeHtml(fdName) + '">' + escapeHtml(fdName) + '</option>';
    }
    filterDeptEl.innerHTML = fHtml;
    if (curFilter) filterDeptEl.value = curFilter;
  }
}

function updateSelectedTeachersCount() {
  var count = document.querySelectorAll('input[name="assignedTeachers"]:checked').length;
  var badge = document.getElementById('selectedTeachersCountBadge');
  if (badge) {
    badge.innerText = 'เลือกแล้ว: ' + count + ' ท่าน';
  }
}


function formatToDDMMYYYY(d) {
  if (!d) return '';
  var dt = (d instanceof Date) ? d : new Date(d);
  if (isNaN(dt.getTime())) {
    var s = String(d).trim().split('T')[0];
    var parts = s.split(s.indexOf('/') !== -1 ? '/' : '-');
    if (parts.length === 3) {
      var p0 = parseInt(parts[0], 10);
      var p1 = parseInt(parts[1], 10);
      var p2 = parseInt(parts[2], 10);
      var day, m, y;
      if (parts[0].length === 4 || p0 > 1000) {
        y = p0; m = p1; day = p2;
      } else {
        day = p0; m = p1; y = p2;
      }
      var dd = (day < 10 ? '0' : '') + day;
      var mm = (m < 10 ? '0' : '') + m;
      return dd + '/' + mm + '/' + y;
    }
    return String(d);
  }
  var day = dt.getDate();
  var month = dt.getMonth() + 1;
  var year = dt.getFullYear();
  var dd = (day < 10 ? '0' : '') + day;
  var mm = (month < 10 ? '0' : '') + month;
  return dd + '/' + mm + '/' + year;
}

function normalizeDateValue(val) {
  if (!val) return '';
  var s = String(val).trim().split('T')[0];
  var del = s.indexOf('/') !== -1 ? '/' : (s.indexOf('-') !== -1 ? '-' : null);
  if (!del) return val;
  var parts = s.split(del);
  if (parts.length === 3) {
    var p0 = parseInt(parts[0], 10);
    var p1 = parseInt(parts[1], 10);
    var p2 = parseInt(parts[2], 10);
    var y, m, d;
    if (parts[0].length === 4 || p0 > 1000) {
      // YYYY-MM-DD
      y = p0;
      m = p1;
      d = p2;
    } else {
      // DD/MM/YYYY
      d = p0;
      m = p1;
      y = p2;
    }
    if (y > 2400) y -= 543;
    var mm = (m < 10 ? '0' : '') + m;
    var dd = (d < 10 ? '0' : '') + d;
    return y + '-' + mm + '-' + dd;
  }
  return val;
}

function initDatePickers() {
  var today = new Date();
  var nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  
  var todayStr = formatToDDMMYYYY(today);
  var nextWeekStr = formatToDDMMYYYY(nextWeek);

  var startInput = document.getElementById('inputStartDate');
  var dueInput = document.getElementById('inputDueDate');

  if (startInput && !startInput.value) startInput.value = todayStr;
  if (dueInput && !dueInput.value) dueInput.value = nextWeekStr;

  if (typeof flatpickr !== 'undefined') {
    flatpickr("#inputStartDate", {
      dateFormat: "d/m/Y",
      allowInput: true,
      defaultDate: startInput ? (startInput.value || todayStr) : todayStr,
      locale: (typeof flatpickr.l10ns !== 'undefined' && flatpickr.l10ns.th) ? flatpickr.l10ns.th : 'default',
      onChange: function() {
        updateDateDisplayBadges();
      }
    });

    flatpickr("#inputDueDate", {
      dateFormat: "d/m/Y",
      allowInput: true,
      defaultDate: dueInput ? (dueInput.value || nextWeekStr) : nextWeekStr,
      locale: (typeof flatpickr.l10ns !== 'undefined' && flatpickr.l10ns.th) ? flatpickr.l10ns.th : 'default',
      onChange: function() {
        updateDateDisplayBadges();
      }
    });
  }

  updateDateDisplayBadges();
}

function updateDateDisplayBadges() {
  var startInput = document.getElementById('inputStartDate');
  var dueInput = document.getElementById('inputDueDate');
  var startBadge = document.getElementById('startDateThaiBadge');
  var dueBadge = document.getElementById('dueDateThaiBadge');

  if (startInput && startBadge) {
    if (startInput.value) {
      startBadge.innerText = ' ' + formatThaiDate(startInput.value);
    } else {
      startBadge.innerText = '';
    }
  }

  if (dueInput && dueBadge) {
    if (dueInput.value) {
      dueBadge.innerText = ' ' + formatThaiDate(dueInput.value);
    } else {
      dueBadge.innerText = '';
    }
  }
}

function handleAssignerLiveSearch() {
  var searchInput = document.getElementById('searchAssignerInput');
  var dropdown = document.getElementById('assignerDropdownResults');
  if (!dropdown) return;

  var q = (searchInput ? searchInput.value : '').trim().toLowerCase();
  var teachers = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : INITIAL_STAFF_DATA;

  var matches = [];
  for (var i = 0; i < teachers.length; i++) {
    var t = teachers[i];
    var empId = String(t.empId || '');
    var name = String(t.fullName || ((t.prefix || '') + (t.firstName || '') + ' ' + (t.lastName || '')));
    var dept = String(t.department || 'ทั่วไป');

    if (!q) {
      matches.push(t);
    } else {
      if (empId.toLowerCase().indexOf(q) !== -1 ||
          name.toLowerCase().indexOf(q) !== -1 ||
          dept.toLowerCase().indexOf(q) !== -1) {
        matches.push(t);
      }
    }
  }

  if (matches.length === 0) {
    dropdown.innerHTML = '<div style="padding: 12px; color: #94A3B8; text-align: center; font-size: 13px;">' +
      '<i class="fa-solid fa-circle-exclamation"></i> ไม่พบรายชื่อที่ตรงกับ "' + escapeHtml(q) + '"' +
    '</div>';
  } else {
    var html = '';
    for (var j = 0; j < Math.min(50, matches.length); j++) {
      var mt = matches[j];
      var safeId = escapeHtml(mt.empId || '');
      var safeName = escapeHtml(mt.fullName || ((mt.prefix || '') + (mt.firstName || '') + ' ' + (mt.lastName || '')));
      var safeDept = escapeHtml(mt.department || 'ทั่วไป');

      html += '<div class="assigner-dropdown-item" onclick=\x27selectAssignerTeacher("' + safeId + '")\x27>' +
        '<div style="display: flex; align-items: center; gap: 10px;">' +
          '<span class="badge" style="background: #2563EB; color: #FFF; font-weight: 700; font-size: 12px;">' + safeId + '</span>' +
          '<div>' +
            '<div style="font-weight: 600; color: #1E3A8A; font-size: 13.5px;">' + safeName + '</div>' +
            '<small style="color: #64748B;">' + safeDept + '</small>' +
          '</div>' +
        '</div>' +
        '<i class="fa-solid fa-check text-primary" style="opacity: 0.7;"></i>' +
      '</div>';
    }
    dropdown.innerHTML = html;
  }

  dropdown.style.display = 'block';
}

function selectAssignerTeacher(empId) {
  var select = document.getElementById('selectTaskAssigner');
  var dropdown = document.getElementById('assignerDropdownResults');
  var nameText = document.getElementById('selectedAssignerNameText');
  var searchInput = document.getElementById('searchAssignerInput');

  var teachers = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : INITIAL_STAFF_DATA;
  var target = teachers.find(function(t) { return String(t.empId || '').trim() === String(empId).trim(); });

  if (select) {
    select.value = empId;
    if (!select.value && target) {
      var opt = document.createElement('option');
      opt.value = target.empId;
      opt.text = target.empId + ' - ' + target.fullName;
      opt.selected = true;
      select.appendChild(opt);
    }
  }

  if (target && nameText) {
    nameText.innerHTML = '<span class="badge" style="background: #2563EB; color: #FFF; margin-right: 6px;">' + escapeHtml(target.empId) + '</span> ' +
      escapeHtml(target.fullName) + ' <small style="color: #64748B;">(' + escapeHtml(target.department || 'ทั่วไป') + ')</small>';
  }

  if (searchInput) searchInput.value = '';
  if (dropdown) dropdown.style.display = 'none';

  if (target) {
    showToast('เลือกผู้มอบหมายงาน: ' + target.fullName, 'info');
  }
}

function clearSelectedAssigner(focus) {
  var select = document.getElementById('selectTaskAssigner');
  var nameText = document.getElementById('selectedAssignerNameText');
  if (select) select.value = '';
  if (nameText) {
    nameText.innerHTML = '<span style="color: #64748B; font-weight: normal;">ยังไม่ได้เลือก (กรุณาค้นหารหัส หรือชื่อผู้มอบหมาย)</span>';
  }
  if (focus) {
    focusAssignerSearch();
  }
}

function focusAssignerSearch() {
  var searchInput = document.getElementById('searchAssignerInput');
  if (searchInput) {
    searchInput.focus();
    handleAssignerLiveSearch();
  }
}

function filterAssignerOptions() {
  handleAssignerLiveSearch();
}

function populateAssignerOptions(filterText) {
  var select = document.getElementById('selectTaskAssigner');
  if (!select) return;

  var teachers = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : INITIAL_STAFF_DATA;
  var countText = (teachers.length > 0) ? ' (' + teachers.length + ' ท่าน)' : '';
  var html = '<option value="">-- กรุณาเลือกผู้มอบหมายงาน / ผู้สร้างงาน' + countText + ' --</option>';

  for (var i = 0; i < teachers.length; i++) {
    var t = teachers[i];
    var empId = escapeHtml(t.empId || '');
    var name = escapeHtml(t.fullName || ((t.prefix || '') + (t.firstName || '') + ' ' + (t.lastName || '')));
    var dept = escapeHtml(t.department || 'ทั่วไป');
    html += '<option value="' + empId + '">' + empId + ' - ' + name + ' (' + dept + ')</option>';
  }
  select.innerHTML = html;

  if (!select.value) {
    clearSelectedAssigner(false);
  }
}

function filterTeachersByDepartment() {
  var dept = (document.getElementById('selectTaskDepartment').value || '').trim();
  var items = document.querySelectorAll('.teacher-chk-item');
  items.forEach(function(el) {
    var itemDept = el.getAttribute('data-dept') || '';
    if (!dept || itemDept.indexOf(dept) !== -1 || dept.indexOf(itemDept) !== -1) {
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  });
}

function selectTeachersBySelectedDepartment() {
  var dept = (document.getElementById('selectTaskDepartment').value || '').trim();
  if (!dept) {
    showToast('กรุณาเลือกกลุ่มสาระฯ / ฝ่ายงานที่ต้องการก่อน', 'warning');
    return;
  }

  var count = 0;
  var items = document.querySelectorAll('.teacher-chk-item');
  items.forEach(function(el) {
    var itemDept = el.getAttribute('data-dept') || '';
    var chk = el.querySelector('input[name="assignedTeachers"]');
    if (itemDept.indexOf(dept) !== -1 || dept.indexOf(itemDept) !== -1) {
      el.style.display = 'flex';
      if (chk) {
        chk.checked = true;
        count++;
      }
    }
  });

  updateSelectedTeachersCount();
  showToast('เลือกครูใน ' + dept + ' ทั้งหมด ' + count + ' ท่านเรียบร้อยแล้ว', 'success');
}

function filterTeacherCheckboxes() {
  var q = (document.getElementById('searchTeacherAssign').value || '').trim().toLowerCase();
  var items = document.querySelectorAll('.teacher-chk-item');
  items.forEach(function(el) {
    var name = (el.getAttribute('data-name') || '').toLowerCase();
    var id = (el.getAttribute('data-id') || '').toLowerCase();
    var dept = (el.getAttribute('data-dept') || '').toLowerCase();

    if (!q || name.indexOf(q) !== -1 || id.indexOf(q) !== -1 || dept.indexOf(q) !== -1) {
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  });
}

function toggleSelectAllTeachers(select) {
  var chks = document.querySelectorAll('input[name="assignedTeachers"]');
  chks.forEach(function(chk) {
    var parent = chk.closest('.teacher-chk-item');
    if (parent && parent.style.display !== 'none') {
      chk.checked = select;
    }
  });
  updateSelectedTeachersCount();
}

// ==========================================
// 7. TASK CRUD & WORKFLOW
// ==========================================
function handleFormAssignTask(e) {
  if (e) e.preventDefault();
  var btn = document.getElementById('btnSubmitTask');

  try {
    var selectedChks = Array.from(document.querySelectorAll('input[name="assignedTeachers"]:checked'));
    if (selectedChks.length === 0) {
      showToast('กรุณาเลือกครู/บุคลากรผู้รับผิดชอบงานอย่างน้อย 1 ท่าน', 'warning');
      return;
    }

    setButtonLoading(btn, true, null, 'กำลังบันทึกและมอบหมายงาน...');

    var assigneeIds = selectedChks.map(function(c) { return c.value; }).join(',');
    var assigneeNames = selectedChks.map(function(c) { return c.getAttribute('data-name'); }).join(', ');

    var assignerEl = document.getElementById('selectTaskAssigner');
    var assignerId = assignerEl ? assignerEl.value : '';
    if (!assignerId) {
      showToast('กรุณาระบุผู้มอบหมายงาน / ผู้สร้างภาระงาน', 'warning');
      focusAssignerSearch();
      setButtonLoading(btn, false);
      return;
    }

    var targetAssignerTeacher = (appState.teachers || []).find(function(t) { return String(t.empId || '').trim() === String(assignerId).trim(); });
    var assignerName = targetAssignerTeacher ? (targetAssignerTeacher.fullName || ((targetAssignerTeacher.prefix || '') + (targetAssignerTeacher.firstName || '') + ' ' + (targetAssignerTeacher.lastName || ''))) : '';
    if (!assignerName) {
      assignerName = (assignerEl && assignerEl.options[assignerEl.selectedIndex]) ? assignerEl.options[assignerEl.selectedIndex].text : 'ผู้มอบหมายงาน';
      assignerName = assignerName.replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (assignerName.indexOf(' - ') !== -1) {
        assignerName = assignerName.split(' - ').slice(1).join(' - ').trim();
      }
    }

    var editTaskId = (document.getElementById('inputEditTaskId').value || '').trim();
    var existingTask = editTaskId ? (appState.assignerTasks.concat(appState.tasks || [], appState.portalTasks || []).find(function(t) { return t.taskId === editTaskId; })) : null;
    var currentStatus = existingTask ? (existingTask.rawStatus || existingTask.status || 'รอดำเนินการ') : 'รอดำเนินการ';

    var taskData = {
      taskId: editTaskId,
      title: document.getElementById('inputTaskTitle').value,
      category: document.getElementById('selectTaskCategory').value,
      priority: document.getElementById('selectTaskPriority').value,
      department: document.getElementById('selectTaskDepartment').value || 'ทั่วไป',
      assigneeIds: assigneeIds,
      assigneeNames: assigneeNames,
      startDate: normalizeDateValue(document.getElementById('inputStartDate').value),
      dueDate: normalizeDateValue(document.getElementById('inputDueDate').value),
      description: document.getElementById('inputTaskDesc').value,
      attachments: document.getElementById('inputTaskAttachment').value,
      status: currentStatus,
      progress: existingTask ? (existingTask.progress || 0) : 0,
      assignerId: assignerId,
      assignerName: assignerName,
      assignedBy: format5DigitId(assignerId) + ' - ' + assignerName
    };

    var fileInput = document.getElementById('inputTaskAttachmentFile');
    if (fileInput && fileInput.files.length > 0) {
      var file = fileInput.files[0];
      if (file.size > 15 * 1024 * 1024) {
        setButtonLoading(btn, false);
        showToast('ไฟล์มีขนาดใหญ่เกินไป (จำกัดไม่เกิน 15 MB) กรุณาเลือกไฟล์ใหม่', 'warning');
        return;
      }
      var cleanName = file.name || '';
      var ext = cleanName.lastIndexOf('.') !== -1 ? cleanName.substring(cleanName.lastIndexOf('.') + 1).toLowerCase() : '';
      var allowedExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'txt', 'zip', 'rar'];
      if (ext && allowedExtensions.indexOf(ext) === -1) {
        setButtonLoading(btn, false);
        showToast('ประเภทไฟล์ไม่ได้รับอนุญาต (รองรับเฉพาะ PDF, Word, Excel, PowerPoint, รูปภาพ, ZIP)', 'warning');
        return;
      }
      showToast('กำลังอัปโหลดไฟล์คำสั่งเข้าสู่ Google Drive...', 'info');

      var reader = new FileReader();
      reader.onload = function(evt) {
        taskData.fileBase64 = evt.target.result;
        taskData.fileName = file.name;
        taskData.fileType = file.type;
        sendTaskSaveToBackend(taskData, btn);
      };
      reader.onerror = function() {
        setButtonLoading(btn, false);
        showToast('เกิดข้อผิดพลาดในการอ่านไฟล์คำสั่ง', 'error');
      };
      reader.readAsDataURL(file);
    } else {
      showToast('กำลังบันทึกข้อมูลลงฐานข้อมูลกลาง...', 'info');
      sendTaskSaveToBackend(taskData, btn);
    }
  } catch (err) {
    console.error('handleFormAssignTask Error:', err);
    setButtonLoading(btn, false);
    showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
  }
}

function sendTaskSaveToBackend(taskData, btn) {
  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        setButtonLoading(btn, false);
        if (res && res.success) {
          showToast(res.message, 'success');
          resetAssignForm();
          switchTab('tasks');
          refreshDashboardData(true);
        } else {
          showToast('บันทึกไม่สำเร็จ: ' + (res ? res.message : 'Error'), 'error');
        }
      })
      .withFailureHandler(function(err) {
        setButtonLoading(btn, false);
        handleGasError(err);
      })
      .saveTask(taskData);
  } else {
    setTimeout(function() {
      setButtonLoading(btn, false);
      showToast('บันทึกสำเร็จ (Mock Mode)', 'success');
      resetAssignForm();
      switchTab('tasks');
    }, 500);
  }
}

function resetAssignForm() {
  document.getElementById('inputEditTaskId').value = '';
  document.getElementById('inputTaskTitle').value = '';
  document.getElementById('inputTaskDesc').value = '';
  document.getElementById('inputTaskAttachment').value = '';
  var fileInput = document.getElementById('inputTaskAttachmentFile');
  if (fileInput) fileInput.value = '';
  toggleSelectAllTeachers(false);
  clearSelectedAssigner(false);

  var today = new Date();
  var nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  var startInput = document.getElementById('inputStartDate');
  var dueInput = document.getElementById('inputDueDate');
  if (startInput) {
    startInput.value = formatToDDMMYYYY(today);
    if (startInput._flatpickr) startInput._flatpickr.setDate(today);
  }
  if (dueInput) {
    dueInput.value = formatToDDMMYYYY(nextWeek);
    if (dueInput._flatpickr) dueInput._flatpickr.setDate(nextWeek);
  }
  updateDateDisplayBadges();
}

// ==========================================
// 6.5 TASK TEMPLATES & RECURRING TASKS ENGINE
// ==========================================
var DEFAULT_TASK_TEMPLATES = [
  {
    id: 'tpl_lesson_plan',
    title: 'จัดทำและส่งแผนการจัดการเรียนรู้ ประจำภาคเรียน',
    icon: 'fa-book-open',
    category: 'งานสอน/วิชาการ',
    priority: 'ด่วน',
    department: '',
    description: '1. จัดทำแผนการจัดการเรียนรู้ตามโครงสร้างรายวิชาและมาตรฐานตัวชี้วัด\n2. จัดส่งไฟล์แผนการสอนฉบับสมบูรณ์ (PDF หรือ Word)\n3. บันทึกผลการตรวจรับรองจากหัวหน้ากลุ่มสาระการเรียนรู้'
  },
  {
    id: 'tpl_pp5',
    title: 'ส่งแบบบันทึกผลการเรียนและเช็คเวลาเรียน (ปพ.5)',
    icon: 'fa-chart-pie',
    category: 'งานสอน/วิชาการ',
    priority: 'ด่วนมาก',
    department: '',
    description: '1. ตรวจสอบการบันทึกเวลาเรียน คะแนนเก็บระหว่างภาค คะแนนสอบ และการประเมินคุณลักษณะอันพึงประสงค์\n2. จัดส่งไฟล์เล่ม ปพ.5 ส่งฝ่ายทะเบียนและประเมินผลการเรียนรู้\n3. แนบหลักฐานเอกสาร ปพ.5 ฉบับสมบูรณ์'
  },
  {
    id: 'tpl_exam',
    title: 'จัดทำและส่งต้นฉบับข้อสอบ พร้อมตารางวิเคราะห์ข้อสอบ',
    icon: 'fa-file-lines',
    category: 'งานสอน/วิชาการ',
    priority: 'ด่วน',
    department: '',
    description: '1. จัดทำต้นฉบับข้อสอบ (กลางภาค/ปลายภาค) พร้อมเฉลยคำตอบ\n2. แนบตารางวิเคราะห์ข้อสอบตามมาตรฐานตัวชี้วัด (Test Blueprint)\n3. ส่งหัวหน้ากลุ่มสาระฯ ตรวจสอบความถูกต้องก่อนส่งอัดสำเนา'
  },
  {
    id: 'tpl_daily_duty',
    title: 'รายงานผลการปฏิบัติหน้าที่ครูเวรประจำวันและเวรรักษาความปลอดภัย',
    icon: 'fa-shield-halved',
    category: 'เวรประจำวัน/พิเศษ',
    priority: 'ปกติ',
    department: '',
    description: '1. ปฏิบัติหน้าที่ตรวจดูแลความเรียบร้อยหน้าประตูโรงเรียน รับนักเรียนช่วงเช้า และส่งนักเรียนช่วงเย็น\n2. ตรวจสอบความเรียบร้อยของอาคารสถานที่ บันทึกเหตุการณ์ประจำวัน\n3. รายงานและแนบภาพถ่ายการปฏิบัติหน้าที่'
  },
  {
    id: 'tpl_project_report',
    title: 'รายงานผลการดำเนินงานโครงการ / กิจกรรมตามแผนปฏิบัติการประจำปี',
    icon: 'fa-flag-checkered',
    category: 'กิจกรรม/โครงการ',
    priority: 'ปกติ',
    department: '',
    description: '1. ดำเนินโครงการ/กิจกรรมตามวัตถุประสงค์และตัวชี้วัดความสำเร็จ\n2. สรุปประเมินความพึงพอใจและผลการใช้งบประมาณ\n3. แนบรูปถ่ายกิจกรรมและเล่มรายงานสรุปผลการดำเนินงาน (PDF)'
  }
];

function getStoredTaskTemplates() {
  try {
    var stored = localStorage.getItem('sittabut_custom_task_templates');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {}
  return [];
}

function getAllTaskTemplates() {
  var custom = getStoredTaskTemplates();
  return DEFAULT_TASK_TEMPLATES.concat(custom);
}

function renderTaskTemplatePills() {
  var container = document.getElementById('templatePillsContainer');
  if (!container) return;

  var allTemplates = getAllTaskTemplates();
  var html = '';

  for (var i = 0; i < allTemplates.length; i++) {
    var tpl = allTemplates[i];
    var isCustom = (tpl.id && String(tpl.id).indexOf('custom_') === 0);
    var iconClass = tpl.icon || (isCustom ? 'fa-bookmark' : 'fa-wand-magic-sparkles');
    var customClass = isCustom ? ' custom-tpl' : '';

    html += '<button type="button" class="template-pill' + customClass + '" onclick=\x27applyTaskTemplate("' + escapeHtml(tpl.id) + '")\x27 title="คลิกเพื่อนำแม่แบบนี้มาใช้">' +
      '<i class="fa-solid ' + iconClass + '"></i> ' +
      escapeHtml(tpl.title) +
    '</button>';
  }

  container.innerHTML = html;
}

function applyTaskTemplate(tplId) {
  var allTemplates = getAllTaskTemplates();
  var tpl = allTemplates.find(function(t) { return t.id === tplId; });
  if (!tpl) return;

  var titleEl = document.getElementById('inputTaskTitle');
  var catEl = document.getElementById('selectTaskCategory');
  var priEl = document.getElementById('selectTaskPriority');
  var descEl = document.getElementById('inputTaskDesc');
  var deptEl = document.getElementById('selectTaskDepartment');

  if (titleEl) titleEl.value = tpl.title || '';
  if (catEl && tpl.category) catEl.value = tpl.category;
  if (priEl && tpl.priority) priEl.value = tpl.priority;
  if (descEl) descEl.value = tpl.description || '';
  if (deptEl && tpl.department) {
    deptEl.value = tpl.department;
    selectTeachersBySelectedDepartment();
  }

  showToast('นำแม่แบบ "' + tpl.title + '" มาใช้งานเรียบร้อยแล้ว', 'success');
}

function saveCurrentFormAsTemplate() {
  var title = (document.getElementById('inputTaskTitle').value || '').trim();
  var category = document.getElementById('selectTaskCategory').value;
  var priority = document.getElementById('selectTaskPriority').value;
  var description = document.getElementById('inputTaskDesc').value;
  var department = document.getElementById('selectTaskDepartment').value;

  if (!title) {
    showToast('กรุณาระบุชื่องานที่ต้องการบันทึกเป็นแม่แบบ', 'warning');
    return;
  }

  var newTemplate = {
    id: 'custom_' + Date.now(),
    title: title,
    icon: 'fa-bookmark',
    category: category,
    priority: priority,
    department: department,
    description: description,
    createdAt: new Date().toISOString()
  };

  try {
    var custom = getStoredTaskTemplates();
    custom.push(newTemplate);
    localStorage.setItem('sittabut_custom_task_templates', JSON.stringify(custom));
    renderTaskTemplatePills();
    showToast('บันทึกแม่แบบ "' + title + '" สำเร็จแล้ว', 'success');
  } catch (e) {
    showToast('เกิดข้อผิดพลาดในการบันทึกแม่แบบ', 'error');
  }
}

function deleteCustomTemplate(tplId) {
  showConfirmDialog({
    title: 'ยืนยันการลบแม่แบบภาระงาน',
    message: 'คุณต้องการลบแม่แบบภาระงานนี้ใช่หรือไม่?',
    confirmText: 'ลบแม่แบบ',
    cancelText: 'ยกเลิก',
    isDanger: true,
    icon: 'fa-trash-can',
    onConfirm: function() {
      try {
        var custom = getStoredTaskTemplates();
        var filtered = custom.filter(function(t) { return t.id !== tplId; });
        localStorage.setItem('sittabut_custom_task_templates', JSON.stringify(filtered));
        renderTaskTemplatePills();
        renderManageTemplatesList();
        showToast('ลบแม่แบบเรียบร้อยแล้ว', 'info');
      } catch (e) {
        showToast('ไม่สามารถลบแม่แบบได้', 'error');
      }
    }
  });
}

function openManageTemplatesModal() {
  renderManageTemplatesList();
  toggleCreateTemplateForm(false);
  openModal('modalManageTemplates');
}

function openCreateTemplateInModal() {
  openManageTemplatesModal();
  toggleCreateTemplateForm(true);
}

function toggleCreateTemplateForm(forceState) {
  var box = document.getElementById('createTemplateFormBox');
  var txt = document.getElementById('textToggleCreateTpl');
  var btn = document.getElementById('btnToggleCreateTplForm');
  if (!box) return;

  var willShow = (forceState !== undefined) ? forceState : (box.style.display === 'none');
  box.style.display = willShow ? 'block' : 'none';
  if (txt) txt.innerText = willShow ? 'ปิดฟอร์มสร้างแม่แบบ' : 'สร้างแม่แบบใหม่';
  if (btn) {
    if (willShow) {
      btn.classList.remove('btn-primary');
      btn.classList.add('btn-secondary');
    } else {
      btn.classList.remove('btn-secondary');
      btn.classList.add('btn-primary');
    }
  }

  if (willShow) {
    var titleIn = document.getElementById('tplInputTitle');
    if (titleIn) setTimeout(function() { titleIn.focus(); }, 150);
  }
}

function handleSaveNewTemplateFromModal(event) {
  if (event && event.preventDefault) event.preventDefault();

  var title = (document.getElementById('tplInputTitle').value || '').trim();
  var category = document.getElementById('tplSelectCategory').value;
  var priority = document.getElementById('tplSelectPriority').value;
  var department = document.getElementById('tplSelectDept').value;
  var icon = document.getElementById('tplSelectIcon').value || 'fa-bookmark';
  var description = document.getElementById('tplInputDesc').value;

  if (!title) {
    showToast('กรุณาระบุชื่องาน / แม่แบบ', 'warning');
    return;
  }

  var newTemplate = {
    id: 'custom_' + Date.now(),
    title: title,
    icon: icon,
    category: category,
    priority: priority,
    department: department,
    description: description,
    createdAt: new Date().toISOString()
  };

  try {
    var custom = getStoredTaskTemplates();
    custom.push(newTemplate);
    localStorage.setItem('sittabut_custom_task_templates', JSON.stringify(custom));
    renderTaskTemplatePills();
    renderManageTemplatesList();
    toggleCreateTemplateForm(false);
    
    // Reset form
    var form = document.getElementById('formCreateCustomTemplate');
    if (form) form.reset();

    showToast('สร้างแม่แบบ "' + title + '" เรียบร้อยแล้ว', 'success');
  } catch (e) {
    showToast('เกิดข้อผิดพลาดในการบันทึกแม่แบบ', 'error');
  }
}

function renderManageTemplatesList() {
  var listEl = document.getElementById('manageTemplatesList');
  if (!listEl) return;

  var allTemplates = getAllTaskTemplates();
  var html = '';

  for (var i = 0; i < allTemplates.length; i++) {
    var tpl = allTemplates[i];
    var isCustom = (tpl.id && String(tpl.id).indexOf('custom_') === 0);
    var iconClass = tpl.icon || (isCustom ? 'fa-bookmark' : 'fa-wand-magic-sparkles');
    var badgeType = isCustom ? '<span class="badge" style="background:#DBEAFE; color:#1D4ED8;">กำหนดเอง</span>' : '<span class="badge" style="background:#DCFCE7; color:#15803D;">มาตรฐาน</span>';

    var deleteBtn = isCustom ? '<button type="button" class="btn btn-outline-danger btn-sm" onclick=\x27deleteCustomTemplate("' + escapeHtml(tpl.id) + '")\x27 title="ลบแม่แบบนี้"><i class="fa-solid fa-trash"></i></button>' : '';

    html += '<div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">' +
      '<div style="flex: 1;">' +
        '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">' +
          '<i class="fa-solid ' + iconClass + ' text-primary"></i> ' +
          '<strong style="color: #1E3A8A; font-size: 14px;">' + escapeHtml(tpl.title) + '</strong> ' +
          badgeType +
        '</div>' +
        '<div style="font-size: 12px; color: #64748B;">' +
          'หมวดหมู่: ' + escapeHtml(tpl.category || '-') + ' | ความสำคัญ: ' + escapeHtml(tpl.priority || '-') +
        '</div>' +
      '</div>' +
      '<div style="display: flex; gap: 6px;">' +
        '<button type="button" class="btn btn-outline-primary btn-sm" onclick=\x27closeModal("modalManageTemplates"); applyTaskTemplate("' + escapeHtml(tpl.id) + '")\x27 title="นำไปใช้">' +
          '<i class="fa-solid fa-arrow-right-to-bracket"></i> ใช้แม่แบบ' +
        '</button>' +
        deleteBtn +
      '</div>' +
    '</div>';
  }

  listEl.innerHTML = html;
}

// ==========================================
// 6.6 GOOGLE CALENDAR INTEGRATION ENGINE
// ==========================================
function generateGoogleCalendarUrl(task) {
  if (!task) return 'https://calendar.google.com';

  var title = encodeURIComponent('กำหนดส่งงาน: ' + (task.title || task.taskId));
  
  var dStr = String(task.dueDate || '').split('T')[0].split('/').join('-');
  var parts = dStr.split('-');
  var y, m, d;
  if (parts.length === 3) {
    y = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10);
    d = parseInt(parts[2], 10);
    if (y > 2400) y -= 543;
  } else {
    var dt = new Date(task.dueDate);
    y = dt.getFullYear();
    m = dt.getMonth() + 1;
    d = dt.getDate();
  }

  if (isNaN(y) || isNaN(m) || isNaN(d)) {
    var now = new Date();
    y = now.getFullYear();
    m = now.getMonth() + 1;
    d = now.getDate() + 7;
  }

  var yyyy = String(y);
  var mm = (m < 10 ? '0' : '') + m;
  var dd = (d < 10 ? '0' : '') + d;
  
  var startDateFormatted = yyyy + mm + dd;
  
  var nextDay = new Date(y, m - 1, d + 1);
  var ny = nextDay.getFullYear();
  var nm = nextDay.getMonth() + 1;
  var nd = nextDay.getDate();
  var endDateFormatted = String(ny) + (nm < 10 ? '0' : '') + nm + (nd < 10 ? '0' : '') + nd;

  var dateParam = startDateFormatted + '/' + endDateFormatted;

  var detailsText = 'ภาระงาน: ' + (task.title || '-') + '\n' +
    '🆔 รหัสงาน: ' + (task.taskId || '-') + '\n' +
    ' หมวดหมู่: ' + (task.category || '-') + '\n' +
    ' ระดับความสำคัญ: ' + (task.priority || '-') + '\n' +
    ' ผู้มอบหมาย: ' + (task.assignedBy || task.assignerName || '-') + '\n' +
    ' ผู้รับผิดชอบ: ' + (task.assigneeNames || '-') + '\n' +
    '⏰ กำหนดส่ง: ' + formatThaiDate(task.dueDate, true) + '\n' +
    'รายละเอียด: ' + (task.description || '-') + '\n\n' +
    ' ระบบบริหารจัดการและมอบหมายงานครู โรงเรียนสีตบุตรบำรุง';

  var details = encodeURIComponent(detailsText);
  var location = encodeURIComponent('โรงเรียนสีตบุตรบำรุง');

  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + title +
         '&dates=' + dateParam +
         '&details=' + details +
         '&location=' + location;
}

function openTaskInGoogleCalendar(taskId) {
  var targetId = String(taskId || '').trim();
  var task = null;
  if (appState.currentViewingTask && String(appState.currentViewingTask.taskId).trim() === targetId) {
    task = appState.currentViewingTask;
  } else if (appState.tasks && appState.tasks.length > 0) {
    task = appState.tasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }
  if (!task && appState.portalTasks) {
    task = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }
  if (!task && appState.assignerTasks) {
    task = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }

  if (!task) {
    showToast('ไม่พบข้อมูลงานสำหรับเปิดใน Google Calendar', 'warning');
    return;
  }

  var calUrl = generateGoogleCalendarUrl(task);
  window.open(calUrl, '_blank');
}

function openCurrentTaskInGoogleCalendar() {
  if (appState.currentViewingTask) {
    var calUrl = generateGoogleCalendarUrl(appState.currentViewingTask);
    window.open(calUrl, '_blank');
  } else {
    showToast('ไม่พบข้อมูลภาระงาน', 'warning');
  }
}

function fetchTasksList(page) {
  page = page || 1;
  var params = {
    page: page,
    limit: appState.pagination.limit,
    search: document.getElementById('inputTaskSearch').value,
    status: document.getElementById('filterTaskStatus').value,
    priority: document.getElementById('filterTaskPriority').value,
    department: document.getElementById('filterTaskDept').value
  };

  var tbody = document.getElementById('tableAllTasksBody');
  if (tbody) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fa-solid fa-spinner fa-spin empty-state-icon"></i><p>กำลังค้นหาข้อมูล...</p></td></tr>';
  }

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          appState.tasks = res.data || [];
          appState.pagination = res.pagination || appState.pagination;
          renderAllTasksTable(res.data, res.pagination);
        } else {
          renderAllTasksTable([], { currentPage: 1, totalPages: 1, totalRecords: 0 });
        }
      })
      .withFailureHandler(function(err) {
        handleGasError(err);
        renderAllTasksTable([], { currentPage: 1, totalPages: 1, totalRecords: 0 });
      })
      .getTasks(params);
  } else {
    renderAllTasksTable([], { currentPage: 1, totalPages: 1, totalRecords: 0 });
  }
}

function handleSearchTasks() {
  fetchTasksList(1);
}

function renderAllTasksTable(tasks, pagination) {
  var tbody = document.getElementById('tableAllTasksBody');
  if (!tbody) return;

  if (!tasks || tasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fa-solid fa-clipboard-check empty-state-icon"></i><p>ไม่พบรายการภาระงานตามเงื่อนไขที่ค้นหา</p></td></tr>';
    renderPaginationControls(pagination);
    return;
  }

  var html = '';
  var logged = appState.loggedTeacher;
  var loggedEmpId = logged ? (logged.empId || '') : '';
  var cleanLoggedId = loggedEmpId ? format5DigitId(loggedEmpId) : '';
  var loggedName = logged ? (logged.fullName || '') : '';

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var safeId = escapeHtml(t.taskId);
    var prog = Number(t.progress) || 0;
    var byStr = String(t.assignedBy || '');

    var isCreator = false;
    if (loggedEmpId) {
      var byNorm = byStr.replace(/\s+/g, '').toLowerCase();
      var nameNorm = (loggedName || '').replace(/\s+/g, '').toLowerCase();
      var cleanNorm = (cleanLoggedId || '').toLowerCase();
      var rawNorm = (loggedEmpId || '').toLowerCase();
      if (byStr.indexOf(cleanLoggedId) !== -1 || byStr.indexOf(loggedEmpId) !== -1 || 
          (cleanNorm && byNorm.indexOf(cleanNorm) !== -1) ||
          (rawNorm && byNorm.indexOf(rawNorm) !== -1) ||
          (nameNorm && byNorm.indexOf(nameNorm) !== -1)) {
        isCreator = true;
      }
    }

    var deleteBtnHtml = '';
    if (isCreator) {
      deleteBtnHtml = '<button type="button" class="btn btn-secondary btn-sm" style="color: #EF4444;" title="ลบภาระงาน (คุณคือผู้สร้างงานนี้)" onclick=\x27deleteTaskConfirm("' + safeId + '", this)\x27>' +
        '<i class="fa-solid fa-trash"></i>' +
      '</button>';
    } else {
      deleteBtnHtml = '<button type="button" class="btn btn-secondary btn-sm" style="color: #94A3B8; opacity: 0.6;" title="เฉพาะผู้สร้างงาน (' + escapeHtml(byStr || 'ผู้มอบหมาย') + ') เท่านั้นที่สามารถลบได้" onclick=\x27deleteTaskConfirm("' + safeId + '", this)\x27>' +
        '<i class="fa-solid fa-lock"></i>' +
      '</button>';
    }

    var assigneeArr = Array.isArray(t.assigneeNames) ? t.assigneeNames : String(t.assigneeNames || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean);
    var taskHoverItems = escapeHtml(JSON.stringify([
      'รหัสงาน: ' + (t.taskId || '-'),
      'ผู้มอบหมาย: ' + (t.assignedBy || '-'),
      'กำหนดส่ง: ' + (t.dueDate || '-'),
      'ความคืบหน้า: ' + prog + '%',
      'ผู้รับมอบหมาย (' + assigneeArr.length + '):'
    ].concat(assigneeArr.slice(0, 40))));

    html += '<tr>' +
      '<td><strong>' + safeId + '</strong></td>' +
      '<td data-hover-title="' + escapeHtml(t.title || safeId) + '" data-hover-items="' + taskHoverItems + '" style="cursor:help;">' +
        '<div style="font-weight: 700; color: #1E3A8A;">' + escapeHtml(t.title) + '</div>' +
        '<small style="color: #64748B;"><i class="fa-solid fa-tag"></i> ' + escapeHtml(t.category) + ' | <span class="badge badge-priority-' + escapeHtml(t.priority) + '">' + escapeHtml(t.priority) + '</span></small>' +
      '</td>' +
      '<td>' + escapeHtml(t.department || '-') + '</td>' +
      '<td>' + formatAssigneeDisplayHtml(t.assigneeNames, t.taskId) + '</td>' +
      '<td>' + formatThaiDate(t.dueDate) + '</td>' +
      '<td><span class="badge badge-status-' + escapeHtml(t.status) + '">' + escapeHtml(t.status) + '</span></td>' +
      '<td style="text-align: center; white-space: nowrap;">' +
        '<button type="button" class="btn btn-secondary btn-sm" title="ดูรายละเอียด" onclick=\x27openTaskDetails("' + safeId + '")\x27>' +
          '<i class="fa-solid fa-eye"></i>' +
        '</button> ' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color: #0284C7;" title="คำแนะนำและข้อคิดเห็นจากผู้มอบหมายงาน" onclick=\x27openAssignerGuidanceModal("' + safeId + '")\x27>' +
          '<i class="fa-solid fa-comment-dots"></i>' +
        '</button> ' +
        deleteBtnHtml +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
  renderPaginationControls(pagination);
}

function renderPaginationControls(pagination) {
  var container = document.getElementById('paginationTasksContainer');
  if (!container || !pagination) return;

  var prevDisabled = (pagination.currentPage <= 1) ? 'disabled' : '';
  var nextDisabled = (pagination.currentPage >= pagination.totalPages) ? 'disabled' : '';

  container.innerHTML = '<span style="font-size: 13px; color: #64748B;">' +
    'แสดงหน้า ' + (pagination.currentPage || 1) + ' จาก ' + (pagination.totalPages || 1) + ' (ทั้งหมด ' + (pagination.totalRecords || 0) + ' รายการ)' +
  '</span>' +
  '<div style="display: flex; gap: 6px;">' +
    '<button type="button" class="btn btn-secondary btn-sm" ' + prevDisabled + ' onclick="fetchTasksList(' + (pagination.currentPage - 1) + ')">' +
      '<i class="fa-solid fa-chevron-left"></i> ก่อนหน้า' +
    '</button>' +
    '<button type="button" class="btn btn-secondary btn-sm" ' + nextDisabled + ' onclick="fetchTasksList(' + (pagination.currentPage + 1) + ')">' +
      'ถัดไป <i class="fa-solid fa-chevron-right"></i>' +
    '</button>' +
  '</div>';
}

function openTaskDetails(taskId) {
  var targetId = String(taskId || '').trim();
  var task = (appState.tasks && appState.tasks.find(function(t) { return String(t.taskId).trim() === targetId; })) || 
             (appState.portalTasks && appState.portalTasks.find(function(t) { return String(t.taskId).trim() === targetId; })) ||
             (appState.assignerTasks && appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === targetId; })) ||
             (appState.submissionAnalytics && appState.submissionAnalytics.find(function(t) { return String(t.taskId).trim() === targetId; }));
  
  if (!task && appState.submissions && appState.submissions.length > 0) {
    var sub = appState.submissions.find(function(s) { return String(s.taskId).trim() === targetId; });
    if (sub) {
      task = {
        taskId: sub.taskId,
        title: 'ภาระงานรหัส ' + sub.taskId,
        category: 'ทั่วไป',
        priority: 'ปกติ',
        department: '-',
        assigneeNames: sub.teacherName || '-',
        dueDate: sub.submissionDate || '',
        startDate: '',
        status: sub.statusApproval || 'ส่งงานแล้ว',
        description: sub.notes || '',
        attachments: sub.fileUrl || '',
        progress: 100
      };
    }
  }

  if (!task) {
    showToast('กำลังโหลดข้อมูลรายละเอียดภาระงาน...', 'info');
    return;
  }

  appState.currentViewingTask = task;

  var content = document.getElementById('modalTaskDetailsContent');
  if (content) {
    var attachHtml = '';
    if (task.attachments) {
      attachHtml = '<div style="margin-bottom: 16px;">' +
        '<h4 style="margin: 0 0 6px 0; color: #1E3A8A;"><i class="fa-solid fa-paperclip"></i> เอกสารแนบ / คำสั่งมอบหมายงาน</h4>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick=\x27openPdfViewer("' + escapeHtml(task.attachments) + '", "' + escapeHtml(task.title) + '")\x27>' +
          '<i class="fa-solid fa-file-pdf"></i> เปิดดูเอกสารคำสั่ง (PDF Viewer)' +
        '</button>' +
      '</div>';
    }

    var rawG = String(task.feedback || task.guidance || '').trim();
    var guidanceText = (!/^\d+(\.\d+)?%?$/.test(rawG)) ? rawG : '';
    var guidanceBox = '';
    if (guidanceText) {
      guidanceBox = '<div style="background: #F0FDF4; border: 1.5px solid #BBF7D0; border-radius: 12px; padding: 14px 16px; margin-bottom: 16px;">' +
        '<div style="font-weight: 700; color: #166534; font-size: 14px; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">' +
          '<i class="fa-solid fa-comment-dots text-success"></i> คำแนะนำและข้อคิดเห็นจากผู้มอบหมายงาน (' + escapeHtml(task.assignedBy || 'ผู้มอบหมาย') + ')' +
        '</div>' +
        '<div style="color: #14532D; font-size: 13.5px; white-space: pre-line; padding-left: 20px;">' + escapeHtml(guidanceText) + '</div>' +
      '</div>';
    }

    content.innerHTML = '<div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">' +
      '<div>' +
        '<h2 style="margin: 0 0 6px 0; color: #1E3A8A; font-size: 20px;">' + escapeHtml(task.title) + '</h2>' +
        '<span style="color: #64748B; font-size: 13px;">รหัสงาน: <strong>' + escapeHtml(task.taskId) + '</strong></span>' +
      '</div>' +
      '<span class="badge badge-priority-' + escapeHtml(task.priority) + '">' + escapeHtml(task.priority) + '</span>' +
    '</div>' +
    '<div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; margin-bottom: 18px;">' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 14px;">' +
        '<div><strong>ประเภทภาระงาน:</strong> ' + escapeHtml(task.category) + '</div>' +
        '<div><strong>กลุ่มสาระ/ฝ่าย:</strong> ' + escapeHtml(task.department || '-') + '</div>' +
        '<div><strong>วันที่มอบหมาย:</strong> ' + formatThaiDate(task.startDate, true) + '</div>' +
        (isTaskOverdueFrontend(task.dueDate) && task.status !== 'เสร็จสมบูรณ์' && task.status !== 'ส่งงานแล้ว' ?
          '<div><strong>กำหนดส่งงาน:</strong> <span style="color: #DC2626; font-weight: 700;"><i class="fa-solid fa-clock"></i> หมดเวลาส่ง (' + formatThaiDate(task.dueDate, true) + ')</span></div>' +
          '<div><strong>สถานะ:</strong> <span class="badge task-detail-status-badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700;"><i class="fa-solid fa-clock"></i> หมดเวลาส่ง</span></div>' :
          '<div><strong>กำหนดส่งงาน:</strong> <span style="color: #DC2626; font-weight: 600;">' + formatThaiDate(task.dueDate, true) + '</span></div>' +
          '<div><strong>สถานะ:</strong> <span class="badge badge-status-' + escapeHtml(task.status) + ' task-detail-status-badge">' + escapeHtml(task.status) + '</span></div>'
        ) +
        '<div><strong>ผู้มอบหมายงาน:</strong> ' + escapeHtml(task.assignedBy || 'ผู้ดูแลระบบ') + '</div>' +
      '</div>' +
    '</div>' +
    guidanceBox +
    '<div style="margin-bottom: 16px;">' +
      '<h4 style="margin: 0 0 6px 0; color: #1E3A8A;"><i class="fa-solid fa-align-left"></i> รายละเอียดและคำสั่ง</h4>' +
      '<p style="margin: 0; color: #475569; white-space: pre-line; background: #FFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px;">' + escapeHtml(task.description || 'ไม่มีรายละเอียดเพิ่มเติม') + '</p>' +
    '</div>' +
    attachHtml +
    '<div style="margin-top: 14px; padding-top: 14px; border-top: 1px solid #E2E8F0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">' +
      '<button type="button" class="btn-calendar" onclick="openCurrentTaskInGoogleCalendar()">' +
        '<i class="fa-regular fa-calendar-plus"></i> บันทึกกำหนดส่งลง Google Calendar' +
      '</button>' +
      '<button type="button" class="btn btn-outline-primary btn-sm" onclick=\x27openAssignerGuidanceModal("' + escapeHtml(task.taskId) + '")\x27>' +
        '<i class="fa-solid fa-comment-dots"></i> ให้คำแนะนำ / อัปเดตสถานะ' +
      '</button>' +
    '</div>';
  }

  openModal('modalTaskDetails');
  loadTaskSubmissionsProgress(task.taskId);
}

appState.currentViewingTaskSubmissions = null;
appState.currentAssigneeProgressFilter = '';

function loadTaskSubmissionsProgress(taskId) {
  var targetTaskId = taskId || (appState.currentViewingTask ? appState.currentViewingTask.taskId : '');
  var tableEl = document.getElementById('taskSubmissionsProgressTableContainer');
  var statsEl = document.getElementById('taskSubmissionsProgressStats');
  var searchBox = document.getElementById('taskSubmissionsProgressSearchBox');

  if (statsEl) statsEl.innerHTML = '';
  if (searchBox) searchBox.style.display = 'none';
  if (tableEl) {
    tableEl.innerHTML = '<div style="background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 10px; padding: 16px; text-align: center; color: #64748B; font-size: 13px;">' +
      '<i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดข้อมูลการส่งงานของผู้รับผิดชอบ...' +
    '</div>';
  }

  var currentTask = appState.currentViewingTask;
  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          renderTaskSubmissionsProgress(res);
        } else {
          renderTaskSubmissionsProgress(buildMockTaskSubmissions(currentTask));
        }
      })
      .withFailureHandler(function(err) {
        console.warn('Failed to load task submissions progress from server:', err);
        renderTaskSubmissionsProgress(buildMockTaskSubmissions(currentTask));
      })
      .getTaskSubmissions(targetTaskId);
  } else {
    renderTaskSubmissionsProgress(buildMockTaskSubmissions(currentTask));
  }
}

function updateModalTaskDetailStatusBadge(newStatus) {
  var badge = document.querySelector('#modalTaskDetailsContent .task-detail-status-badge');
  if (badge && newStatus) {
    badge.className = 'badge badge-status-' + newStatus + ' task-detail-status-badge';
    badge.removeAttribute('style');
    badge.innerHTML = escapeHtml(newStatus);
  }
}
window.updateModalTaskDetailStatusBadge = updateModalTaskDetailStatusBadge;

function refreshTaskSubmissionsProgress(taskId) {
  var targetTaskId = taskId || (appState.currentViewingTask ? appState.currentViewingTask.taskId : '');
  var tableEl = document.getElementById('taskSubmissionsProgressTableContainer');
  if (tableEl) {
    tableEl.innerHTML = '<div style="background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 10px; padding: 12px; text-align: center; color: #64748B; font-size: 13px;">' +
      '<i class="fa-solid fa-spinner fa-spin"></i> กำลังอัปเดตข้อมูล...' +
    '</div>';
  }
  loadTaskSubmissionsProgress(targetTaskId);
}

function buildMockTaskSubmissions(currentTask) {
  if (!currentTask) return { success: false };
  var taskId = '';
  if (typeof currentTask === 'string') {
    taskId = currentTask.trim();
    currentTask = (appState.tasks && appState.tasks.find(function(t) { return String(t.taskId || '').trim() === taskId; })) ||
                  (appState.submissionAnalytics && appState.submissionAnalytics.find(function(t) { return String(t.taskId || '').trim() === taskId; })) ||
                  (appState.portalTasks && appState.portalTasks.find(function(t) { return String(t.taskId || '').trim() === taskId; })) ||
                  (appState.assignerTasks && appState.assignerTasks.find(function(t) { return String(t.taskId || '').trim() === taskId; })) ||
                  { taskId: taskId };
  } else {
    taskId = String(currentTask.taskId || '').trim();
  }
  var aIds = String(currentTask.assigneeIds || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  var aNames = String(currentTask.assigneeNames || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);

  var allSubmissions = [].concat(appState.submissions || [], appState.assignerSubmissions || []);
  var subMap = {};
  var subNameMap = {};
  for (var s = 0; s < allSubmissions.length; s++) {
    var sub = allSubmissions[s];
    if (String(sub.taskId || '').trim() === taskId) {
      var sEmpId = String(sub.empId || '').trim();
      subMap[sEmpId] = sub;
      subMap[sEmpId.toLowerCase()] = sub;
      subMap[format5DigitId(sEmpId)] = sub;
      subMap[format5DigitId(sEmpId).toLowerCase()] = sub;
      if (sub.teacherName) {
        subNameMap[normalizeThaiName(sub.teacherName)] = sub;
      }
    }
  }

  var assignees = [];
  var submitted = 0;
  var approved = 0;
  var revision = 0;
  var pending = 0;

  for (var i = 0; i < aIds.length; i++) {
    var id = aIds[i];
    var cleanId = format5DigitId(id);
    var name = aNames[i] || id;
    var normName = normalizeThaiName(name);
    var matchedSub = subMap[id] || subMap[id.toLowerCase()] || subMap[cleanId] || subMap[cleanId.toLowerCase()] || (normName ? subNameMap[normName] : null);

    if (matchedSub && matchedSub.statusApproval !== 'ยังไม่ส่งงาน') {
      submitted++;
      var st = matchedSub.statusApproval || 'รอตรวจสอบ';
      if (st === 'อนุมัติแล้ว' || st === 'เสร็จสมบูรณ์') approved++;
      else if (st === 'ต้องแก้ไข' || st === 'ขอให้ปรับปรุง') revision++;
      else pending++;

      assignees.push({
        empId: id,
        cleanEmpId: cleanId,
        name: name || matchedSub.teacherName,
        submitted: true,
        submissionId: matchedSub.submissionId || ('SUB-' + id),
        submissionDate: matchedSub.submissionDate || '',
        notes: matchedSub.notes || '',
        fileUrl: matchedSub.fileUrl || '',
        statusApproval: st,
        evaluatorFeedback: matchedSub.evaluatorFeedback || ''
      });
    } else {
      assignees.push({
        empId: id,
        cleanEmpId: cleanId,
        name: name,
        submitted: false,
        submissionId: matchedSub ? (matchedSub.submissionId || '') : '',
        submissionDate: '',
        notes: '',
        fileUrl: '',
        statusApproval: 'ยังไม่ส่งงาน',
        evaluatorFeedback: matchedSub ? (matchedSub.evaluatorFeedback || '') : ''
      });
    }
  }

  var total = aIds.length;
  return {
    success: true,
    taskId: taskId,
    title: currentTask.title,
    overallStatus: currentTask.status,
    totalAssignees: total,
    submittedCount: submitted,
    approvedCount: approved,
    revisionCount: revision,
    pendingReviewCount: pending,
    percentSubmitted: total > 0 ? Math.round((submitted / total) * 100) : 0,
    assignees: assignees
  };
}

function renderTaskSubmissionsProgress(res) {
  var statsEl = document.getElementById('taskSubmissionsProgressStats');
  var searchBox = document.getElementById('taskSubmissionsProgressSearchBox');
  var tableEl = document.getElementById('taskSubmissionsProgressTableContainer');
  var searchInput = document.getElementById('searchAssigneesProgressInput');

  if (!tableEl) return;

  if (!res || !res.success || !res.assignees || res.assignees.length === 0) {
    if (statsEl) statsEl.innerHTML = '';
    if (searchBox) searchBox.style.display = 'none';
    var fallbackNames = (appState.currentViewingTask && appState.currentViewingTask.assigneeNames) ? appState.currentViewingTask.assigneeNames : '-';
    tableEl.innerHTML = '<div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px 14px; font-size: 13.5px; color: #334155;">' +
      escapeHtml(fallbackNames) +
    '</div>';
    return;
  }

  appState.currentViewingTaskSubmissions = res;
  appState.currentAssigneeProgressFilter = '';
  if (searchInput) searchInput.value = '';
  if (res && res.overallStatus) {
    if (appState.currentViewingTask) appState.currentViewingTask.status = res.overallStatus;
    updateModalTaskDetailStatusBadge(res.overallStatus);
  }

  var total = res.totalAssignees || 0;
  var submitted = res.submittedCount || 0;
  var approved = res.approvedCount || 0;
  var pendingReview = res.pendingReviewCount || 0;
  var revision = res.revisionCount || 0;
  var notSubmitted = Math.max(0, total - submitted);
  var percent = res.percentSubmitted || (total > 0 ? Math.round((submitted / total) * 100) : 0);

  var barColor = percent === 100 ? '#10B981' : (percent > 0 ? '#3B82F6' : '#94A3B8');

  if (statsEl) {
    statsEl.innerHTML = '<div style="background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 12px; padding: 14px; margin-bottom: 12px;">' +
      '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">' +
        '<div style="font-weight: 700; color: #1E3A8A; font-size: 13.5px;">' +
          '<i class="fa-solid fa-chart-pie text-primary"></i> ส่งงานแล้ว <strong>' + submitted + '</strong> จาก <strong>' + total + '</strong> ท่าน (' + percent + '%)' +
        '</div>' +
        '<div style="font-size: 12px; color: #475569; display: flex; gap: 10px; flex-wrap: wrap;">' +
          '<span style="color: #059669;"><i class="fa-solid fa-circle-check"></i> อนุมัติแล้ว: <strong>' + approved + '</strong></span>' +
          '<span style="color: #D97706;"><i class="fa-solid fa-hourglass-half"></i> รอตรวจ: <strong>' + pendingReview + '</strong></span>' +
          (revision > 0 ? '<span style="color: #DC2626;"><i class="fa-solid fa-triangle-exclamation"></i> ให้ปรับปรุง: <strong>' + revision + '</strong></span>' : '') +
          '<span style="color: #64748B;"><i class="fa-solid fa-circle-xmark"></i> ยังไม่ส่ง: <strong>' + notSubmitted + '</strong></span>' +
        '</div>' +
      '</div>' +
      '<div style="width: 100%; height: 8px; background: #E2E8F0; border-radius: 4px; overflow: hidden;">' +
        '<div style="width: ' + percent + '%; height: 100%; background: ' + barColor + '; border-radius: 4px; transition: width 0.4s ease;"></div>' +
      '</div>' +
    '</div>';
  }

  // Show Search Bar if more than 1 assignee
  if (searchBox) {
    searchBox.style.display = total > 1 ? 'block' : 'none';
    var countAll = document.getElementById('countAssigneeFilterAll');
    var countSub = document.getElementById('countAssigneeFilterSubmitted');
    var countNot = document.getElementById('countAssigneeFilterNotSubmitted');
    if (countAll) countAll.innerText = total;
    if (countSub) countSub.innerText = submitted;
    if (countNot) countNot.innerText = notSubmitted;
  }

  renderAssigneesProgressTableRows(res.assignees, res.title);
}

function filterAssigneesProgressByStatus(btnElement, statusFilter) {
  appState.currentAssigneeProgressFilter = statusFilter || '';
  var buttons = document.querySelectorAll('#taskSubmissionsProgressSearchBox .btn-secondary');
  buttons.forEach(function(b) { b.classList.remove('active'); });
  if (btnElement) {
    btnElement.classList.add('active');
  }
  filterAssigneesProgressTable();
}

function filterAssigneesProgressTable() {
  if (!appState.currentViewingTaskSubmissions) return;
  var allAssignees = appState.currentViewingTaskSubmissions.assignees || [];
  var query = (document.getElementById('searchAssigneesProgressInput') ? document.getElementById('searchAssigneesProgressInput').value : '').trim().toLowerCase();
  var filterStatus = appState.currentAssigneeProgressFilter || '';

  var filtered = allAssignees.filter(function(a) {
    var matchQuery = true;
    if (query) {
      var nameLower = (a.name || '').toLowerCase();
      var idLower = (a.empId || '').toLowerCase();
      var cleanIdLower = (a.cleanEmpId || '').toLowerCase();
      matchQuery = nameLower.indexOf(query) !== -1 || idLower.indexOf(query) !== -1 || cleanIdLower.indexOf(query) !== -1;
    }

    var matchStatus = true;
    if (filterStatus === 'ส่งแล้ว') {
      matchStatus = a.submitted === true;
    } else if (filterStatus === 'ยังไม่ส่ง') {
      matchStatus = a.submitted !== true;
    }

    return matchQuery && matchStatus;
  });

  renderAssigneesProgressTableRows(filtered, appState.currentViewingTaskSubmissions.title);
}

function renderAssigneesProgressTableRows(assigneesList, taskTitle) {
  var tableEl = document.getElementById('taskSubmissionsProgressTableContainer');
  if (!tableEl) return;

  if (!assigneesList || assigneesList.length === 0) {
    tableEl.innerHTML = '<div style="background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 14px; text-align: center; color: #92400E; font-size: 13.5px;">' +
      '<i class="fa-solid fa-magnifying-glass"></i> ไม่พบรายชื่อครูที่ตรงกับเงื่อนไขการค้นหา' +
    '</div>';
    return;
  }

  var html = '<div class="table-responsive" style="max-height: 280px; overflow-y: auto; border: 1px solid #E2E8F0; border-radius: 10px;">' +
    '<table class="custom-table" style="font-size: 13px; margin: 0; min-width: 580px;">' +
      '<thead style="position: sticky; top: 0; background: #F1F5F9; z-index: 2;">' +
        '<tr>' +
          '<th style="width: 26%;">ผู้รับผิดชอบ</th>' +
          '<th style="width: 14%;">สถานะส่งงาน</th>' +
          '<th style="width: 15%;">วันที่ส่ง</th>' +
          '<th style="width: 15%;">ไฟล์แนบ</th>' +
          '<th style="width: 18%;">หมายเหตุ</th>' +
          '<th style="width: 12%; text-align: center;">จัดการ</th>' +
        '</tr>' +
      '</thead>' +
      '<tbody>';

  var curTaskId = (appState.currentViewingTaskSubmissions && appState.currentViewingTaskSubmissions.taskId) ||
                  (appState.currentViewingTask && appState.currentViewingTask.taskId) || '';

  for (var i = 0; i < assigneesList.length; i++) {
    var a = assigneesList[i];
    var safeName = escapeHtml(a.name || a.empId);
    var safeEmpId = escapeHtml(a.empId);

    var statusBadge = '';
    if (a.submitted) {
      if (a.statusApproval === 'อนุมัติแล้ว' || a.statusApproval === 'เสร็จสมบูรณ์') {
        statusBadge = '<span class="badge" style="background:#ECFDF5; color:#059669; border:1px solid #A7F3D0;"><i class="fa-solid fa-circle-check"></i> อนุมัติแล้ว</span>';
      } else if (a.statusApproval === 'ต้องแก้ไข' || a.statusApproval === 'ขอให้ปรับปรุง') {
        statusBadge = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA;"><i class="fa-solid fa-triangle-exclamation"></i> ให้ปรับปรุง</span>';
      } else {
        statusBadge = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A;"><i class="fa-solid fa-clock"></i> รอตรวจสอบ</span>';
      }
    } else {
      if (a.evaluatorFeedback) {
        statusBadge = '<span class="badge" style="background:#EFF6FF; color:#2563EB; border:1px solid #BFDBFE;" title="' + escapeHtml(a.evaluatorFeedback) + '"><i class="fa-solid fa-envelope"></i> มีข้อความถึงครู</span>';
      } else {
        statusBadge = '<span class="badge" style="background:#F1F5F9; color:#64748B; border:1px solid #CBD5E1;"><i class="fa-regular fa-clock"></i> ยังไม่ส่ง</span>';
      }
    }

    var fileBtn = renderFileLinks(a.fileUrl, escapeHtml(taskTitle || 'ไฟล์ผลงาน') + ' - ' + safeName);

    var actionBtn = '-';
    if (a.submitted && a.submissionId) {
      actionBtn = '<button type="button" class="btn btn-primary btn-sm" style="font-size: 11px; padding: 3px 8px;" title="ตรวจงาน" onclick=\x27openReviewSubmissionModal("' + escapeHtml(a.submissionId) + '", "' + escapeHtml(a.statusApproval || 'รอตรวจสอบ') + '", "' + escapeHtml(a.evaluatorFeedback || '') + '", "' + escapeHtml(curTaskId) + '", "' + safeEmpId + '", "' + safeName + '")\x27>' +
        '<i class="fa-solid fa-clipboard-check"></i> ตรวจ' +
      '</button>';
    } else {
      actionBtn = '<button type="button" class="btn btn-outline-secondary btn-sm" style="font-size: 11px; padding: 3px 8px;" title="ส่งข้อความ/ข้อเสนอแนะถึงผู้รับมอบหมาย" onclick=\x27openDirectMessageModal("' + escapeHtml(curTaskId) + '", "' + safeEmpId + '", "' + safeName + '", "' + escapeHtml(a.evaluatorFeedback || '') + '")\x27>' +
        '<i class="fa-solid fa-comment-dots"></i> ข้อความ' +
      '</button>';
    }

    var dateStr = (a.submitted && a.submissionDate) ? formatThaiDate(a.submissionDate, true) : '<span style="color: #94A3B8;">-</span>';

    var notesDisplay = '<span style="color: #94A3B8;">-</span>';
    if (a.notes && String(a.notes).trim()) {
      notesDisplay = '<span style="color: #0369A1; background: #F0F9FF; border: 1px solid #BAE6FD; padding: 2px 6px; border-radius: 6px; font-size: 11.5px; display: inline-block; max-width: 180px; word-break: break-word; line-height: 1.3;" title="' + escapeHtml(a.notes) + '">' +
        '<i class="fa-solid fa-comment-dots" style="color: #0284C7;"></i> ' + escapeHtml(a.notes) +
      '</span>';
    }

    html += '<tr>' +
      '<td>' +
        '<div style="font-weight: 600; color: #1E293B;">' + safeName + '</div>' +
        '<small style="color: #64748B;">รหัส: ' + safeEmpId + '</small>' +
      '</td>' +
      '<td>' + statusBadge + '</td>' +
      '<td>' + dateStr + '</td>' +
      '<td>' + fileBtn + '</td>' +
      '<td>' + notesDisplay + '</td>' +
      '<td style="text-align: center;">' + actionBtn + '</td>' +
    '</tr>';
  }

  html += '</tbody></table></div>';
  tableEl.innerHTML = html;
}

// ==========================================
// Task Submissions Multi-Part ZIP & Drive Hub (แยกโฟลเดอร์ตามชื่อครู)
// ==========================================

function downloadCurrentTaskSubmissionsZip(btnElement) {
  var taskId = (appState.currentViewingTask && appState.currentViewingTask.taskId) ||
               (appState.currentViewingTaskSubmissions && appState.currentViewingTaskSubmissions.taskId) ||
               appState.currentDownloadTaskId || '';
  if (!taskId) {
    showToast('กรุณาเลือกภาระงานที่ต้องการส่งออกโฟลเดอร์', 'warning');
    return;
  }
  exportAndOpenDriveFolder(btnElement, taskId);
}

function downloadTaskSubmissionsZipById(taskId, btnElement) {
  var targetTaskId = String(taskId || '').trim();
  if (!targetTaskId) {
    showToast('ไม่พบรหัสภาระงาน', 'warning');
    return;
  }
  exportAndOpenDriveFolder(btnElement, targetTaskId);
}

function cancelDownloadModalOperation(closeModalWindow) {
  appState.isDownloadCancelled = true;

  // Clear in-flight listeners
  if (appState.downloadInFlight) {
    appState.downloadInFlight = {};
  }

  // Restore Batch button
  var btnBatch = document.getElementById('btnDownloadAllPartsBatch');
  if (btnBatch) {
    setButtonLoading(btnBatch, false);
    btnBatch.innerHTML = '<i class="fa-solid fa-bolt" style="color: #059669;"></i> ดาวน์โหลดทุก Part ต่อเนื่อง';
  }

  // Restore Save All button
  var btnSaveAll = document.getElementById('btnSaveAllPartsToPC');
  if (btnSaveAll) {
    setButtonLoading(btnSaveAll, false);
  }

  // Restore Part cards
  var partCards = document.querySelectorAll('.download-card-preparing');
  for (var i = 0; i < partCards.length; i++) {
    partCards[i].classList.remove('download-card-preparing');
  }

  // Update progress status text
  var progressStatus = document.getElementById('downloadModalProgressStatusText');
  if (progressStatus) {
    progressStatus.innerHTML = '<i class="fa-solid fa-ban" style="color: #DC2626;"></i> ยกเลิกการดาวน์โหลดแล้ว';
  }
  var progressDetail = document.getElementById('downloadModalProgressDetailText');
  if (progressDetail) {
    progressDetail.textContent = 'หยุดการดาวน์โหลดชั่วคราว สามารถเลือกดาวน์โหลดแยก Part หรือเปิด Drive แทนได้';
  }

  // Hide batch cancel button
  var btnCancelBatch = document.getElementById('btnCancelDownloadBatch');
  if (btnCancelBatch) {
    btnCancelBatch.style.display = 'none';
  }

  var loadingBox = document.getElementById('downloadModalLoading');
  var isInitialLoading = loadingBox && loadingBox.style.display === 'block';

  if (closeModalWindow || isInitialLoading) {
    closeModal('modalTaskSubmissionsDownload');
  }

  showToast('ยกเลิกการดาวน์โหลดเรียบร้อยแล้ว', 'info');
}

function openTaskSubmissionsDownloadModal(taskId) {
  var targetTaskId = String(taskId || '').trim();
  if (!targetTaskId) return;

  appState.currentDownloadTaskId = targetTaskId;
  appState.currentDownloadInfo = null;
  appState.isDownloadCancelled = false;

  var modal = document.getElementById('modalTaskSubmissionsDownload');
  var loadingBox = document.getElementById('downloadModalLoading');
  var contentBox = document.getElementById('downloadModalContent');
  var taskIdEl = document.getElementById('downloadModalTaskId');
  var titleEl = document.getElementById('downloadModalTaskTitle');
  var subCountEl = document.getElementById('downloadModalSubmittersCount');
  var filesCountEl = document.getElementById('downloadModalFilesCount');
  var notesCountEl = document.getElementById('downloadModalNotesCount');
  var partsList = document.getElementById('downloadModalPartsList');
  var btnBatch = document.getElementById('btnDownloadAllPartsBatch');
  var singleContainer = document.getElementById('downloadModalSingleZipContainer');
  var btnCancelBatch = document.getElementById('btnCancelDownloadBatch');

  if (taskIdEl) taskIdEl.textContent = targetTaskId;
  if (titleEl) titleEl.textContent = 'กำลังโหลดข้อมูลงาน...';
  if (subCountEl) subCountEl.textContent = '...';
  if (filesCountEl) filesCountEl.textContent = '...';
  if (notesCountEl) notesCountEl.textContent = '...';
  if (partsList) partsList.innerHTML = '';
  if (loadingBox) loadingBox.style.display = 'block';
  if (contentBox) contentBox.style.display = 'none';
  if (btnBatch) btnBatch.style.display = 'none';
  if (singleContainer) singleContainer.style.display = 'none';
  if (btnCancelBatch) btnCancelBatch.style.display = 'none';

  var progressHub = document.getElementById('downloadModalGlobalProgressHub');
  if (progressHub) progressHub.style.display = 'none';
  var btnSaveAll = document.getElementById('btnSaveAllPartsToPC');
  if (btnSaveAll) btnSaveAll.style.display = 'none';

  openModal('modalTaskSubmissionsDownload');

  var reqId = (appState.loggedTeacher && appState.loggedTeacher.empId) || '';
  var reqName = (appState.loggedTeacher && appState.loggedTeacher.fullName) || '';

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== targetTaskId) return;
        if (loadingBox) loadingBox.style.display = 'none';
        if (contentBox) contentBox.style.display = 'block';

        if (res && res.success) {
          appState.currentDownloadInfo = res;
          renderTaskSubmissionsDownloadModal(res);
        } else {
          showToast(res ? res.message : 'ไม่สามารถดึงข้อมูลผลงานได้', 'warning');
          closeModal('modalTaskSubmissionsDownload');
        }
      })
      .withFailureHandler(function(err) {
        if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== targetTaskId) return;
        if (loadingBox) loadingBox.style.display = 'none';
        if (contentBox) contentBox.style.display = 'block';
        handleGasError(err);
      })
      .getTaskSubmissionsDownloadInfo(targetTaskId, reqId, reqName, 10);
  } else {
    // Mock for offline / test environments
    setTimeout(function() {
      if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== targetTaskId) return;
      if (loadingBox) loadingBox.style.display = 'none';
      if (contentBox) contentBox.style.display = 'block';
      var mockRes = {
        success: true,
        taskId: targetTaskId,
        taskTitle: 'รายงานผลการปฏิบัติงานภาคเรียนที่ 1/2569 (จำลอง)',
        totalSubmitters: 24,
        totalFiles: 38,
        totalNotes: 5,
        totalParts: 3,
        canSingleZip: false,
        parts: [
          { partIndex: 1, range: '1 - 10', teachersCount: 10, fileCount: 15, notesCount: 2, partNotes: [{ teacher: 'ครูสมศรี ใจดี', note: 'ส่งแผนการสอนหน่วยที่ 1-3 ครบถ้วนค่ะ' }, { teacher: 'ครูสมศักดิ์ ขยัน', note: 'แนบไฟล์ฉบับปรับปรุงเพิ่มเติมครับ' }], teacherNames: ['ครูสมศรี ใจดี', 'ครูสมศักดิ์ ขยัน', 'ครูวิชัย มุ่งมั่น'] },
          { partIndex: 2, range: '11 - 20', teachersCount: 10, fileCount: 16, notesCount: 1, partNotes: [{ teacher: 'ครูรัตนา สดใส', note: 'รายงานผลการจัดการเรียนรู้ภาคเรียนที่ 1' }], teacherNames: ['ครูรัตนา สดใส', 'ครูมานะ อดทน', 'ครูมณี เก่งกาจ'] },
          { partIndex: 3, range: '21 - 24', teachersCount: 4, fileCount: 7, notesCount: 0, partNotes: [], teacherNames: ['ครูนภา พัฒนา', 'ครูสายฝน ร่มเย็น'] }
        ]
      };
      appState.currentDownloadInfo = mockRes;
      renderTaskSubmissionsDownloadModal(mockRes);
    }, 400);
  }
}

function renderTaskSubmissionsDownloadModal(info) {
  var taskIdEl = document.getElementById('downloadModalTaskId');
  var titleEl = document.getElementById('downloadModalTaskTitle');
  var subCountEl = document.getElementById('downloadModalSubmittersCount');
  var filesCountEl = document.getElementById('downloadModalFilesCount');
  var notesCountEl = document.getElementById('downloadModalNotesCount');
  var partsList = document.getElementById('downloadModalPartsList');
  var btnBatch = document.getElementById('btnDownloadAllPartsBatch');
  var singleContainer = document.getElementById('downloadModalSingleZipContainer');

  if (taskIdEl) taskIdEl.textContent = info.taskId || '';
  if (titleEl) titleEl.textContent = info.taskTitle || 'ภาระงาน';
  if (subCountEl) subCountEl.textContent = info.totalSubmitters || 0;
  if (filesCountEl) filesCountEl.textContent = info.totalFiles || 0;
  if (notesCountEl) notesCountEl.textContent = info.totalNotes || 0;

  if (partsList) {
    var partsHtml = '';
    if (info.parts && info.parts.length > 0) {
      for (var p = 0; p < info.parts.length; p++) {
        var part = info.parts[p];
        var teacherNamesStr = (part.teacherNames && part.teacherNames.length > 0) ? part.teacherNames.join(', ') : '';
        var previewNames = (part.teacherNames && part.teacherNames.length > 0) ? part.teacherNames.slice(0, 3).join(', ') : '';
        if (part.teacherNames && part.teacherNames.length > 3) {
          previewNames += ' และอีก ' + (part.teacherNames.length - 3) + ' ท่าน';
        }

        var notesHtml = '';
        if (part.notesCount && part.notesCount > 0 && part.partNotes && part.partNotes.length > 0) {
          notesHtml = '<div style="margin-top: 8px; padding: 6px 10px; background: #FFFBEB; border-radius: 8px; font-size: 11.5px; color: #92400E; border: 1px dashed #FDE68A; line-height: 1.4;">' +
            '<div style="font-weight: 700; color: #B45309; margin-bottom: 2px;"><i class="fa-solid fa-comment-dots"></i> หมายเหตุจากผู้ส่ง (' + part.notesCount + ' ข้อความ):</div>' +
            part.partNotes.map(function(pn) {
              return '<div style="margin-top: 2px;">• <strong>' + escapeHtml(pn.teacher) + ':</strong> <em>"' + escapeHtml(pn.note) + '"</em></div>';
            }).join('') +
          '</div>';
        }

        partsHtml += '<div id="downloadPartCard_' + part.partIndex + '" style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; box-shadow: 0 1px 3px rgba(0,0,0,0.03); transition: all 0.3s ease;">' +
          '<div style="flex: 1; min-width: 200px;">' +
            '<div style="display: flex; align-items: center; gap: 8px;">' +
              '<span id="downloadPartBadge_' + part.partIndex + '" style="background: #ECFDF5; color: #047857; font-weight: 700; font-size: 11.5px; padding: 3px 8px; border-radius: 6px; border: 1px solid #A7F3D0;">Part ' + part.partIndex + '</span>' +
              '<span style="font-size: 13.5px; font-weight: 600; color: #1E293B;">ครูคนที่ ' + part.range + ' (' + part.teachersCount + ' ท่าน)</span>' +
            '</div>' +
            '<div style="font-size: 12px; color: #64748B; margin-top: 4px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">' +
              '<span style="color: #059669; font-weight: 600;"><i class="fa-solid fa-file"></i> ' + part.fileCount + ' ไฟล์</span> • ' +
              (part.notesCount > 0 ? ('<span style="color: #B45309; font-weight: 600;"><i class="fa-solid fa-comment-dots"></i> ' + part.notesCount + ' หมายเหตุ</span> • ') : '') +
              '<span style="color: #475569;" title="' + escapeHtml(teacherNamesStr) + '">' + escapeHtml(previewNames) + '</span>' +
            '</div>' +
            notesHtml +
          '</div>' +
          '<div>' +
            '<button type="button" id="downloadPartBtn_' + part.partIndex + '" class="btn btn-sm btn-success" style="background: #059669; color: #FFFFFF; border: none; font-weight: 600; font-size: 12px; padding: 6px 14px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; box-shadow: 0 2px 4px rgba(5, 150, 105, 0.2);" onclick="downloadSpecificTaskPart(' + part.partIndex + ', this)">' +
              '<i class="fa-solid fa-file-zipper"></i> ดาวน์โหลด Part ' + part.partIndex +
            '</button>' +
          '</div>' +
        '</div>';
      }
    } else {
      partsHtml = '<div style="text-align: center; color: #64748B; padding: 20px;">ไม่พบรายการไฟล์สำหรับภาระงานนี้</div>';
    }
    partsList.innerHTML = partsHtml;
  }

  if (btnBatch) {
    btnBatch.style.display = (info.totalParts && info.totalParts > 1) ? 'inline-flex' : 'none';
  }

  if (singleContainer) {
    singleContainer.style.display = (info.canSingleZip || (info.totalSubmitters <= 10)) ? 'block' : 'none';
  }

  // เริ่มต้นระบบเตรียมไฟล์ล่วงหน้าใน Background ทันที เพื่อให้ผู้ใช้กดเซฟลงเครื่องได้ทีเดียว
  if (info.parts && info.parts.length > 0) {
    startPreloadSubmissionsParts(info);
  }
}

function fetchTaskPartWithCache(taskId, pIndex, callback) {
  var cacheKey = taskId + '_part_' + pIndex;
  if (!appState.downloadPreloadCache) appState.downloadPreloadCache = {};
  if (!appState.downloadInFlight) appState.downloadInFlight = {};

  if (appState.downloadPreloadCache[cacheKey]) {
    if (typeof callback === 'function') {
      callback(true, appState.downloadPreloadCache[cacheKey]);
    }
    return;
  }

  if (appState.downloadInFlight[cacheKey]) {
    if (typeof callback === 'function') {
      appState.downloadInFlight[cacheKey].push(callback);
    }
    return;
  }

  appState.downloadInFlight[cacheKey] = [];
  if (typeof callback === 'function') {
    appState.downloadInFlight[cacheKey].push(callback);
  }

  var reqId = (appState.loggedTeacher && appState.loggedTeacher.empId) || '';
  var reqName = (appState.loggedTeacher && appState.loggedTeacher.fullName) || '';

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        var listeners = appState.downloadInFlight[cacheKey] || [];
        delete appState.downloadInFlight[cacheKey];
        if (res && res.success) {
          appState.downloadPreloadCache[cacheKey] = res;
          markPartAsReadyInUI(pIndex, res);
          for (var i = 0; i < listeners.length; i++) {
            try { listeners[i](true, res); } catch (e) { console.error(e); }
          }
        } else {
          for (var j = 0; j < listeners.length; j++) {
            try { listeners[j](false, res); } catch (e) { console.error(e); }
          }
        }
      })
      .withFailureHandler(function(err) {
        var listeners = appState.downloadInFlight[cacheKey] || [];
        delete appState.downloadInFlight[cacheKey];
        handleGasError(err);
        for (var k = 0; k < listeners.length; k++) {
          try { listeners[k](false, err); } catch (e) { console.error(e); }
        }
      })
      .downloadTaskSubmissionsZip(taskId, reqId, reqName, pIndex, 10);
  } else {
    setTimeout(function() {
      var mockRes = {
        success: true,
        mode: 'direct_zip',
        fileName: 'mock_task_' + taskId + '_Part_' + pIndex + '.zip',
        base64: 'UEsDBBQAAAAIA...'
      };
      var listeners = appState.downloadInFlight[cacheKey] || [];
      delete appState.downloadInFlight[cacheKey];
      appState.downloadPreloadCache[cacheKey] = mockRes;
      markPartAsReadyInUI(pIndex, mockRes);
      for (var m = 0; m < listeners.length; m++) {
        try { listeners[m](true, mockRes); } catch (e) { console.error(e); }
      }
    }, 600);
  }
}

function startPreloadSubmissionsParts(info) {
  if (!info || !info.parts || info.parts.length === 0) return;
  var taskId = info.taskId;
  var totalParts = info.parts.length;

  if (!appState.downloadPreloadCache) {
    appState.downloadPreloadCache = {};
  }
  if (!appState.downloadInFlight) {
    appState.downloadInFlight = {};
  }

  var progressHub = document.getElementById('downloadModalGlobalProgressHub');
  var progressBar = document.getElementById('downloadModalGlobalProgressBar');
  var progressPercent = document.getElementById('downloadModalProgressPercentText');
  var progressStatus = document.getElementById('downloadModalProgressStatusText');
  var progressDetail = document.getElementById('downloadModalProgressDetailText');
  var btnSaveAll = document.getElementById('btnSaveAllPartsToPC');
  var btnBatch = document.getElementById('btnDownloadAllPartsBatch');

  if (progressHub) progressHub.style.display = 'block';

  var fullCacheKey = taskId + '_part_0';

  function onFullZipReady(res) {
    if (progressStatus) {
      progressStatus.innerHTML = '<i class="fa-solid fa-circle-check" style="color: #059669;"></i> รวมทุก Part พร้อมบันทึกแล้ว 100%!';
    }
    if (progressBar) progressBar.style.width = '100%';
    if (progressPercent) progressPercent.textContent = '100%';
    if (progressDetail) {
      progressDetail.textContent = 'ไฟล์รวมทุก Part พร้อมแล้ว (' + (info.totalFiles || 0) + ' ไฟล์) บันทึกลงเครื่องได้ในคลิกเดียว';
    }
    if (btnSaveAll) {
      btnSaveAll.style.display = 'inline-flex';
      btnSaveAll.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกทุก Part ลงเครื่องทีเดียว (Save All)';
    }
    if (btnBatch) {
      btnBatch.style.display = 'none';
    }
    for (var p = 1; p <= totalParts; p++) {
      markPartAsReadyInUI(p, res);
    }
    showToast('ไฟล์รวมทุก Part พร้อมแล้ว! สามารถกด "บันทึกทุก Part ลงเครื่องทีเดียว" ได้ทันทีครับ', 'success');
  }

  // หากเตรียมไฟล์รวม Part 0 ไว้แล้ว
  if (appState.downloadPreloadCache[fullCacheKey]) {
    onFullZipReady(appState.downloadPreloadCache[fullCacheKey]);
    return;
  }

  // Preload Part 0 ในเบื้องหลัง
  if (progressStatus) {
    progressStatus.innerHTML = '<i class="fa-solid fa-bolt" style="color: #059669;"></i> กำลังเตรียมไฟล์รวมทุก Part ในเบื้องหลัง...';
  }
  if (progressBar) progressBar.style.width = '40%';
  if (progressPercent) progressPercent.textContent = '40%';

  // ตั้งค่า Badge ของทุก Part ให้แสดงสถานะเตรียมไฟล์
  for (var pi = 1; pi <= totalParts; pi++) {
    var partBadge = document.getElementById('downloadPartBadge_' + pi);
    if (partBadge) {
      partBadge.style.background = '#FEF3C7';
      partBadge.style.color = '#B45309';
      partBadge.style.borderColor = '#FDE68A';
      partBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> เตรียมไฟล์...';
    }
  }

  fetchTaskPartWithCache(taskId, 0, function(success, res) {
    if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== taskId) return;
    if (success && res && (res.mode === 'direct_url' || res.mode === 'direct_zip')) {
      onFullZipReady(res);
    } else {
      // หากไฟล์รวมใหญ่เกิน 28MB (mode: drive_folder) หรือเกิดข้อผิดพลาด ให้สลับไปโหลดแยกทีละ Part
      preloadIndividualPartsSequentially(info);
    }
  });
}

function preloadIndividualPartsSequentially(info) {
  var taskId = info.taskId;
  var totalParts = info.parts.length;
  var readyCount = 0;
  var progressBar = document.getElementById('downloadModalGlobalProgressBar');
  var progressPercent = document.getElementById('downloadModalProgressPercentText');
  var progressStatus = document.getElementById('downloadModalProgressStatusText');
  var progressDetail = document.getElementById('downloadModalProgressDetailText');
  var btnSaveAll = document.getElementById('btnSaveAllPartsToPC');
  var btnBatch = document.getElementById('btnDownloadAllPartsBatch');

  function updatePartProgressUI() {
    var pct = Math.round((readyCount / totalParts) * 100);
    if (progressBar) progressBar.style.width = pct + '%';
    if (progressPercent) progressPercent.textContent = pct + '%';
    if (progressDetail) {
      progressDetail.textContent = 'เตรียมไฟล์พร้อมแล้ว ' + readyCount + ' จาก ' + totalParts + ' Part (พร้อมบันทึกลงเครื่องทันที)';
    }
  }

  function onAllIndividualPartsReady() {
    if (progressStatus) {
      progressStatus.innerHTML = '<i class="fa-solid fa-circle-check" style="color: #059669;"></i> ทุก Part เตรียมพร้อมแล้ว 100%!';
    }
    if (btnSaveAll) {
      btnSaveAll.style.display = 'inline-flex';
      btnSaveAll.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกทุก Part ลงเครื่องทีเดียว (Save All)';
    }
    if (btnBatch) {
      btnBatch.style.display = 'none';
    }
    showToast('ทุก Part เตรียมไฟล์พร้อมแล้ว! สามารถกดบันทึกลงเครื่องได้ทันทีครับ', 'success');
  }

  for (var i = 0; i < totalParts; i++) {
    var p = info.parts[i];
    var cacheKey = taskId + '_part_' + p.partIndex;
    if (appState.downloadPreloadCache[cacheKey]) {
      readyCount++;
      markPartAsReadyInUI(p.partIndex, appState.downloadPreloadCache[cacheKey]);
    }
  }

  updatePartProgressUI();

  if (readyCount === totalParts) {
    onAllIndividualPartsReady();
    return;
  }

  var nextIdx = 1;
  function processNext(pIndex) {
    if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== taskId) return;
    if (pIndex > totalParts) return;

    fetchTaskPartWithCache(taskId, pIndex, function(success, res) {
      if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== taskId) return;
      if (success && res) {
        readyCount++;
        markPartAsReadyInUI(pIndex, res);
        updatePartProgressUI();
        if (readyCount === totalParts) {
          onAllIndividualPartsReady();
        }
      }
      if (nextIdx <= totalParts) {
        processNext(nextIdx++);
      }
    });
  }

  if (nextIdx <= totalParts) {
    processNext(nextIdx++);
  }
}


function markPartAsReadyInUI(pIndex, res) {
  var partBadge = document.getElementById('downloadPartBadge_' + pIndex);
  if (partBadge) {
    partBadge.style.background = '#ECFDF5';
    partBadge.style.color = '#047857';
    partBadge.style.borderColor = '#A7F3D0';
    partBadge.innerHTML = '<i class="fa-solid fa-bolt"></i> พร้อมโหลดทันที';
  }
  var partBtn = document.getElementById('downloadPartBtn_' + pIndex);
  if (partBtn) {
    partBtn.style.background = '#059669';
    partBtn.innerHTML = '<i class="fa-solid fa-download"></i> โหลดทันที (0 วิ)';
  }
}

function markPartAsDownloadedInUI(pIndex) {
  var partBadge = document.getElementById('downloadPartBadge_' + pIndex);
  if (partBadge) {
    partBadge.style.background = '#F0FDF4';
    partBadge.style.color = '#15803D';
    partBadge.style.borderColor = '#86EFAC';
    partBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> บันทึกแล้ว ';
  }
  var partBtn = document.getElementById('downloadPartBtn_' + pIndex);
  if (partBtn) {
    partBtn.style.background = '#10B981';
    partBtn.innerHTML = '<i class="fa-solid fa-check"></i> บันทึกแล้ว (กดโหลดซ้ำ)';
  }
}

function triggerSinglePartDownload(res) {
  if (!res) return false;
  try {
    if (res.mode === 'direct_url' && res.downloadUrl) {
      triggerDirectUrlDownload(res.downloadUrl, res.fileName);
      return true;
    } else if (res.mode === 'direct_zip' && res.base64) {
      triggerBrowserZipDownload(res.base64, res.fileName);
      return true;
    } else if (res.mode === 'drive_folder' && res.folderUrl) {
      window.open(res.folderUrl, '_blank');
      return true;
    }
  } catch (e) {
    console.error('triggerSinglePartDownload error:', e);
  }
  return false;
}

function saveAllPartsToMachineNow() {
  var info = appState.currentDownloadInfo;
  if (!info || !info.parts || info.parts.length === 0) {
    showToast('ไม่พบรายการ Part สำหรับบันทึก', 'warning');
    return;
  }

  var taskId = info.taskId;
  var totalParts = info.parts.length;
  var btnSaveAll = document.getElementById('btnSaveAllPartsToPC');
  var btnCancelBatch = document.getElementById('btnCancelDownloadBatch');
  var fullCacheKey = taskId + '_part_0';

  // Strategy 1: ตรวจสอบว่าไฟล์รวมทุก Part (Part 0) เตรียมพร้อมแล้วใน Preload Cache หรือไม่
  var fullRes = appState.downloadPreloadCache && appState.downloadPreloadCache[fullCacheKey];
  if (fullRes && (fullRes.mode === 'direct_url' || fullRes.mode === 'direct_zip')) {
    // 1-Click Zero-Defect: ดาวน์โหลดไฟล์รวมสมบูรณ์แบบ 100% รวมทุก Part ทุกคนในคลิกเดียว
    triggerSinglePartDownload(fullRes);
    for (var p = 1; p <= totalParts; p++) {
      markPartAsDownloadedInUI(p);
    }
    showToast('บันทึกผลงานรวมทุก Part ครบ 100% ลงเครื่องเรียบร้อยแล้ว!', 'success');
    if (btnSaveAll) {
      btnSaveAll.innerHTML = '<i class="fa-solid fa-circle-check"></i> บันทึกครบทุก Part แล้ว (กดโหลดซ้ำ)';
    }
    return;
  }

  // Strategy 2: หากมีเพียง 1 Part
  if (totalParts === 1) {
    var p1Res = appState.downloadPreloadCache && appState.downloadPreloadCache[taskId + '_part_1'];
    if (p1Res) {
      triggerSinglePartDownload(p1Res);
      markPartAsDownloadedInUI(1);
      showToast('บันทึกผลงานลงเครื่องเรียบร้อยแล้ว!', 'success');
      if (btnSaveAll) {
        btnSaveAll.innerHTML = '<i class="fa-solid fa-circle-check"></i> บันทึกแล้ว (กดโหลดซ้ำ)';
      }
      return;
    }
  }

  // Strategy 3: หากไฟล์รวมใหญ่เกิน 28MB (> 28MB) ให้ใช้ Interactive Stepper ป้องกันเบราว์เซอร์บล็อก
  if (fullRes && fullRes.mode === 'drive_folder') {
    executeNextPartInteractiveStep(info, btnSaveAll);
    return;
  }

  // Strategy 4: หากไฟล์รวมยังโหลดไม่เสร็จ ให้ดึง Part 0 ทันที
  setButtonLoading(btnSaveAll, true, null, 'กำลังรวบรวมไฟล์ทุก Part...');
  if (btnCancelBatch) btnCancelBatch.style.display = 'inline-flex';
  showToast(' กำลังจัดเตรียมไฟล์ ZIP รวมทุก Part เพื่อดาวน์โหลดในคลิกเดียว...', 'info');

  fetchTaskPartWithCache(taskId, 0, function(success, res) {
    setButtonLoading(btnSaveAll, false);
    if (btnCancelBatch) btnCancelBatch.style.display = 'none';
    if (appState.isDownloadCancelled || appState.currentDownloadTaskId !== taskId) return;

    if (success && res) {
      if (res.mode === 'direct_url' || res.mode === 'direct_zip') {
        triggerSinglePartDownload(res);
        for (var p = 1; p <= totalParts; p++) {
          markPartAsDownloadedInUI(p);
        }
        showToast('' + (res.message || 'บันทึกไฟล์รวมทุก Part ครบ 100% เรียบร้อยแล้ว!'), 'success');
        if (btnSaveAll) {
          btnSaveAll.innerHTML = '<i class="fa-solid fa-circle-check"></i> บันทึกครบทุก Part แล้ว (กดโหลดซ้ำ)';
        }
      } else if (res.mode === 'drive_folder' && res.folderUrl) {
        window.open(res.folderUrl, '_blank');
        showToast(' ไฟล์รวมมีขนาดใหญ่เกินกว่าจะดาวน์โหลดเป็น ZIP ก้อนเดียว ระบบเปิดโฟลเดอร์บน Google Drive ให้เรียบร้อยแล้วครับ', 'info');
      }
    } else {
      executeNextPartInteractiveStep(info, btnSaveAll);
    }
  });
}

function executeNextPartInteractiveStep(info, btnElement) {
  var taskId = info.taskId;
  var totalParts = info.parts.length;
  var nextPartToSave = 1;

  for (var s = 1; s <= totalParts; s++) {
    var sBadge = document.getElementById('downloadPartBadge_' + s);
    if (!sBadge || sBadge.innerText.indexOf('บันทึกแล้ว') === -1) {
      nextPartToSave = s;
      break;
    }
  }

  var cachedPart = appState.downloadPreloadCache && appState.downloadPreloadCache[taskId + '_part_' + nextPartToSave];
  if (cachedPart) {
    triggerSinglePartDownload(cachedPart);
    markPartAsDownloadedInUI(nextPartToSave);
    var remaining = totalParts - nextPartToSave;
    if (remaining > 0) {
      var nextP = nextPartToSave + 1;
      if (btnElement) {
        btnElement.innerHTML = '<i class="fa-solid fa-cloud-arrow-down"></i>  บันทึก Part ' + nextP + ' ต่อทันที (คลิกเลย 0 วิ)';
        btnElement.style.background = '#059669';
        btnElement.style.color = '#FFFFFF';
      }
      showToast(' บันทึก Part ' + nextPartToSave + ' สำเร็จ! กรุณาคลิกปุ่มเพื่อบันทึก Part ' + nextP + ' ต่อได้ทันที 0 วินาที หรือคลิก "เปิดศูนย์ดาวน์โหลด (แท็บใหม่)" ด้านบนครับ', 'info');
    } else {
      if (btnElement) {
        btnElement.innerHTML = '<i class="fa-solid fa-circle-check"></i> บันทึกครบทุก ' + totalParts + ' Part แล้ว (กดโหลดซ้ำ)';
      }
      showToast('บันทึกครบทุก Part เรียบร้อยแล้ว 100%!', 'success');
    }
  } else {
    downloadSpecificTaskPart(nextPartToSave, btnElement, function(success) {
      if (success) {
        var remainingAfter = totalParts - nextPartToSave;
        if (remainingAfter > 0 && btnElement) {
          var nextP2 = nextPartToSave + 1;
          btnElement.innerHTML = '<i class="fa-solid fa-cloud-arrow-down"></i>  บันทึก Part ' + nextP2 + ' ต่อทันที (คลิกเลย 0 วิ)';
          btnElement.style.background = '#059669';
          btnElement.style.color = '#FFFFFF';
          showToast(' บันทึก Part ' + nextPartToSave + ' สำเร็จ! กรุณาคลิกปุ่มเพื่อบันทึก Part ' + nextP2 + ' ต่อได้ทันทีครับ', 'info');
        }
      }
    });
  }
}

function downloadSpecificTaskPart(partIndex, btnElement, onCompleteCallback) {
  var taskId = appState.currentDownloadTaskId;
  if (!taskId) {
    showToast('ไม่พบรหัสภาระงาน', 'warning');
    if (typeof onCompleteCallback === 'function') onCompleteCallback(false);
    return;
  }

  var pIdx = parseInt(partIndex, 10) || 0;
  var cacheKey = taskId + '_part_' + pIdx;

  // หากเตรียมไฟล์ไว้ใน Preload Cache แล้ว ให้บันทึกทันที 0 วินาที
  if (pIdx > 0 && appState.downloadPreloadCache && appState.downloadPreloadCache[cacheKey]) {
    var cachedRes = appState.downloadPreloadCache[cacheKey];
    triggerSinglePartDownload(cachedRes);
    showToast('บันทึกไฟล์ Part ' + pIdx + ' เรียบร้อยแล้ว (โหลดทันที)', 'success');
    markPartAsDownloadedInUI(pIdx);
    if (typeof onCompleteCallback === 'function') onCompleteCallback(true, cachedRes);
    return;
  }

  var loadingText = pIdx > 0 ? ('กำลังเตรียม Part ' + pIdx + '...') : 'กำลังรวบรวมไฟล์ ZIP...';
  setButtonLoading(btnElement, true, null, loadingText);
  showToast(pIdx > 0 ? (' กำลังเตรียมไฟล์ ZIP Part ' + pIdx + '...') : ' กำลังรวบรวมไฟล์ ZIP...', 'info');

  fetchTaskPartWithCache(taskId, pIdx, function(success, res) {
    setButtonLoading(btnElement, false);
    if (success && res) {
      triggerSinglePartDownload(res);
      if (pIdx > 0) markPartAsDownloadedInUI(pIdx);
      showToast('' + (res.message || ('ดาวน์โหลดไฟล์ ' + (pIdx > 0 ? ('Part ' + pIdx) : 'ZIP รวม') + ' สำเร็จ')), 'success');
      if (typeof onCompleteCallback === 'function') onCompleteCallback(true, res);
    } else {
      showToast(res && res.message ? res.message : 'เกิดข้อผิดพลาดในการดาวน์โหลด', 'error');
      if (typeof onCompleteCallback === 'function') onCompleteCallback(false, null);
    }
  });
}

function triggerDirectUrlDownload(url, fileName) {
  try {
    var iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    iframe.src = url;
    document.body.appendChild(iframe);
    setTimeout(function() {
      if (iframe && iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 60000);
  } catch (eIframe) {
    var link = document.createElement('a');
    link.href = url;
    if (fileName) link.setAttribute('download', fileName);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    setTimeout(function() {
      if (link && link.parentNode) link.parentNode.removeChild(link);
    }, 2000);
  }
}

function triggerBrowserZipDownload(base64Data, fileName) {
  var byteCharacters = atob(base64Data);
  var byteNumbers = new Array(byteCharacters.length);
  for (var i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  var byteArray = new Uint8Array(byteNumbers);
  var blob = new Blob([byteArray], { type: 'application/zip' });
  var link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(function() {
    window.URL.revokeObjectURL(link.href);
  }, 3000);
}

function downloadAllPartsSequentially() {
  var info = appState.currentDownloadInfo;
  if (!info || !info.parts || info.parts.length === 0) {
    showToast('ไม่พบรายการ Part สำหรับดาวน์โหลด', 'warning');
    return;
  }

  var taskId = info.taskId;
  var totalParts = info.parts.length;
  var btnBatch = document.getElementById('btnDownloadAllPartsBatch');
  var fullCacheKey = taskId + '_part_0';

  if (totalParts === 1) {
    downloadSpecificTaskPart(1, btnBatch);
    return;
  }

  // Strategy 1: ตรวจสอบไฟล์รวม Part 0 หากพร้อมแล้วดาวน์โหลด 100% ในคลิกเดียว
  var fullRes = appState.downloadPreloadCache && appState.downloadPreloadCache[fullCacheKey];
  if (fullRes && (fullRes.mode === 'direct_url' || fullRes.mode === 'direct_zip')) {
    triggerSinglePartDownload(fullRes);
    for (var p = 1; p <= totalParts; p++) {
      markPartAsDownloadedInUI(p);
    }
    showToast('ดาวน์โหลดผลงานรวมทุก Part ครบ 100% เรียบร้อยแล้ว!', 'success');
    return;
  }

  // Strategy 2: ใช้ Interactive Stepper ป้องกัน Chromium Sandbox บล็อกการดาวน์โหลดอัตโนมัติ
  executeNextPartInteractiveStep(info, btnBatch);
}

function openStandaloneMultiPartDownloadHub() {
  var info = appState.currentDownloadInfo;
  if (!info || !info.taskId) {
    showToast('กรุณาเปิดหน้าต่างดาวน์โหลดภาระงานก่อน', 'warning');
    return;
  }

  var taskId = info.taskId;
  var taskTitle = info.taskTitle || taskId;
  var assignedBy = info.assignedBy || 'ผู้มอบหมายงาน';
  var parts = info.parts || [];
  var totalParts = parts.length > 0 ? parts.length : 1;
  var totalFiles = info.totalFiles || 0;
  var totalSubmitters = info.totalSubmitters || 0;
  var driveFolderUrl = info.driveFolderUrl || '';

  // สร้างรายการการ์ด Part ในหน้าต่างแยก
  var partsHtml = '';
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    var pIndex = p.partIndex || (i + 1);
    var cacheKey = taskId + '_part_' + pIndex;
    var cached = appState.downloadPreloadCache && appState.downloadPreloadCache[cacheKey];
    var dlUrl = (cached && cached.downloadUrl) ? cached.downloadUrl : '';
    var fileName = (cached && cached.fileName) ? cached.fileName : ('[' + taskId + ']_Part_' + pIndex + '.zip');
    var isReady = !!dlUrl;

    partsHtml += '<div class="part-card" id="part-card-' + pIndex + '">' +
      '<div class="part-header">' +
        '<div class="part-title">' +
          '<span class="part-number">Part ' + pIndex + '</span>' +
          '<span class="part-meta">ครู ' + (p.teachersCount || 0) + ' ท่าน (' + (p.filesCount || 0) + ' ไฟล์)</span>' +
        '</div>' +
        '<span id="part-status-' + pIndex + '" class="status-badge ' + (isReady ? 'status-ready' : 'status-waiting') + '">' +
          (isReady ? 'พร้อมดาวน์โหลด' : 'กำลังเตรียมไฟล์...') +
        '</span>' +
      '</div>' +
      '<div class="part-actions">' +
        '<a href="' + (dlUrl || '#') + '" data-download-url="' + dlUrl + '" data-filename="' + escapeHtml(fileName) + '" class="btn-download part-download-link ' + (isReady ? '' : 'btn-disabled') + '" id="part-btn-' + pIndex + '" target="_blank" rel="noopener noreferrer" onclick="recordPartDownloaded(' + pIndex + ')">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>' +
          ' บันทึก Part ' + pIndex + ' (ZIP)' +
        '</a>' +
        (dlUrl ? '<button type="button" class="btn-copy" onclick="copyDownloadUrl(\'' + dlUrl + '\', this)">คัดลอกลิงก์</button>' : '') +
      '</div>' +
    '</div>';
  }

  var driveBtnHtml = driveFolderUrl ? 
    '<a href="' + driveFolderUrl + '" target="_blank" class="btn-drive" rel="noopener noreferrer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg> เปิดโฟลเดอร์ Google Drive รวมทุกไฟล์</a>' : '';

  var fullHtml = '<!DOCTYPE html>' +
    '<html lang="th">' +
    '<head>' +
      '<meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>ศูนย์ดาวน์โหลดภาระงาน: ' + escapeHtml(taskTitle) + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">' +
      '<style>' +
        '* { box-sizing: border-box; margin: 0; padding: 0; }' +
        'body { font-family: "Sarabun", -apple-system, BlinkMacSystemFont, sans-serif; background: #F1F5F9; color: #1E293B; line-height: 1.6; padding: 24px 16px; }' +
        '.container { max-width: 840px; margin: 0 auto; background: #FFFFFF; border-radius: 18px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1); overflow: hidden; border: 1px solid #E2E8F0; }' +
        '.hero-header { background: linear-gradient(135deg, #065F46 0%, #059669 50%, #10B981 100%); color: #FFFFFF; padding: 28px 24px; text-align: left; }' +
        '.hero-title { font-family: "Prompt", sans-serif; font-size: 22px; font-weight: 700; margin-bottom: 8px; display: flex; align-items: center; gap: 10px; }' +
        '.hero-subtitle { font-size: 14px; opacity: 0.95; margin-bottom: 16px; }' +
        '.badge-group { display: flex; gap: 8px; flex-wrap: wrap; }' +
        '.hero-badge { background: rgba(255,255,255,0.2); backdrop-filter: blur(4px); color: #FFF; padding: 4px 12px; border-radius: 20px; font-size: 12.5px; font-weight: 600; }' +
        '.body-content { padding: 24px; }' +
        '.master-bar { background: #ECFDF5; border: 1.5px solid #A7F3D0; border-radius: 14px; padding: 18px; margin-bottom: 24px; display: flex; flex-direction: column; gap: 12px; }' +
        '.master-desc { font-size: 13.5px; color: #065F46; }' +
        '.master-actions { display: flex; gap: 10px; flex-wrap: wrap; }' +
        '.btn-master { background: #059669; color: #FFF; border: none; padding: 12px 24px; border-radius: 10px; font-family: "Prompt", sans-serif; font-size: 14px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(5,150,105,0.3); transition: all 0.2s; }' +
        '.btn-master:hover { background: #047857; transform: translateY(-1px); }' +
        '.btn-drive { background: #2563EB; color: #FFF; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-family: "Prompt", sans-serif; font-size: 13.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; transition: all 0.2s; }' +
        '.btn-drive:hover { background: #1D4ED8; }' +
        '.parts-container { display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; }' +
        '.part-card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; transition: all 0.2s; }' +
        '.part-card:hover { border-color: #CBD5E1; background: #F1F5F9; }' +
        '.part-header { display: flex; flex-direction: column; gap: 4px; }' +
        '.part-title { display: flex; align-items: center; gap: 10px; }' +
        '.part-number { font-family: "Prompt", sans-serif; font-size: 15px; font-weight: 700; color: #0F172A; }' +
        '.part-meta { font-size: 13px; color: #64748B; }' +
        '.status-badge { font-size: 12px; padding: 3px 10px; border-radius: 12px; font-weight: 600; width: fit-content; }' +
        '.status-ready { background: #D1FAE5; color: #065F46; }' +
        '.status-waiting { background: #FEF3C7; color: #92400E; }' +
        '.status-downloading { background: #DBEAFE; color: #1E40AF; }' +
        '.status-success { background: #D1FAE5; color: #065F46; }' +
        '.part-actions { display: flex; gap: 8px; align-items: center; }' +
        '.btn-download { background: #059669; color: #FFF; text-decoration: none; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; transition: all 0.2s; }' +
        '.btn-download:hover { background: #047857; }' +
        '.btn-disabled { opacity: 0.5; pointer-events: none; background: #94A3B8; }' +
        '.btn-copy { background: #FFFFFF; border: 1px solid #CBD5E1; color: #475569; padding: 7px 12px; border-radius: 8px; font-size: 12.5px; cursor: pointer; }' +
        '.btn-copy:hover { background: #E2E8F0; }' +
        '.info-box { background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 12px; padding: 14px 18px; font-size: 12.5px; color: #1E40AF; display: flex; align-items: flex-start; gap: 10px; line-height: 1.5; }' +
        '@media (max-width: 640px) {' +
          '.part-card { flex-direction: column; align-items: flex-start; }' +
          '.part-actions { width: 100%; justify-content: flex-start; }' +
        '}' +
      '</style>' +
    '</head>' +
    '<body>' +
      '<div class="container">' +
        '<div class="hero-header">' +
          '<div class="hero-title">' +
            '<span> ศูนย์ดาวน์โหลดไฟล์ผลงาน (Top-Level Station)</span>' +
          '</div>' +
          '<div class="hero-subtitle">' +
            'ภาระงาน: <strong>' + escapeHtml(taskTitle) + '</strong> (' + escapeHtml(taskId) + ')' +
          '</div>' +
          '<div class="badge-group">' +
            '<span class="hero-badge"> ' + totalParts + ' Parts</span>' +
            '<span class="hero-badge"> ครู ' + totalSubmitters + ' ท่าน</span>' +
            '<span class="hero-badge"> ' + totalFiles + ' ไฟล์</span>' +
            '<span class="hero-badge"> ' + escapeHtml(assignedBy) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="body-content">' +
          '<div class="master-bar">' +
            '<div class="master-desc">' +
              '<strong> แนะนำ:</strong> หน้านี้เปิดในแท็บแยกของเบราว์เซอร์โดยตรง (Top-Level Window) ปราศจากการบล็อกของ iframe sandbox ท่านสามารถคลิกปุ่มด้านล่างเพื่อเริ่มดาวน์โหลดทุก Part ลงเครื่องได้ทันทีครับ' +
            '</div>' +
            '<div class="master-actions">' +
              '<button type="button" id="btnMasterDownloadAll" class="btn-master" onclick="downloadAllPartsNow()">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>' +
                ' ดาวน์โหลดทุก Part พร้อมกัน (ดาวน์โหลดทีเดียว)' +
              '</button>' +
              driveBtnHtml +
            '</div>' +
          '</div>' +
          '<div class="parts-container">' +
            partsHtml +
          '</div>' +
          '<div class="info-box">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0; margin-top: 2px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>' +
            '<div>' +
              '<strong>หมายเหตุ:</strong> เมื่อคลิกปุ่มดาวน์โหลดทุก Part หากเบราว์เซอร์ (Chrome / Edge) แสดงข้อความถามว่า <em>"อนุญาตให้ดาวน์โหลดหลายไฟล์พร้อมกันหรือไม่ (Allow site to download multiple files?)"</em> กรุณากด <strong>"อนุญาต (Allow)"</strong> เพียงครั้งเดียว ระบบจะบันทึกทุก Part ลงในโฟลเดอร์ Downloads บนเครื่องของท่านทันทีครับ' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<' + 'script>' +
        'function recordPartDownloaded(partNum) {' +
          'var b = document.getElementById("part-status-" + partNum);' +
          'if (b) { b.className = "status-badge status-success"; b.innerHTML = "ดาวน์โหลดแล้ว"; }' +
        '}\n' +
        'function copyDownloadUrl(url, btn) {' +
          'navigator.clipboard.writeText(url).then(function() {' +
            'var old = btn.innerText;' +
            'btn.innerText = "คัดลอกแล้ว!";' +
            'setTimeout(function() { btn.innerText = old; }, 2000);' +
          '});' +
        '}\n' +
        'function downloadAllPartsNow() {' +
          'var links = document.querySelectorAll(".part-download-link");' +
          'if (!links || links.length === 0) return;' +
          'var btn = document.querySelector("#btnMasterDownloadAll");' +
          'btn.disabled = true;' +
          'btn.innerHTML = "กำลังดาวน์โหลดทุก Part... (หากเบราว์เซอร์ถาม ให้กด อนุญาต/Allow)";' +
          'var idx = 0;' +
          'function next() {' +
            'if (idx >= links.length) {' +
              'btn.innerHTML = "สั่งดาวน์โหลดครบทุก Part เรียบร้อยแล้ว!";' +
              'btn.style.background = "#059669";' +
              'btn.disabled = false;' +
              'return;' +
            '}' +
            'var a = links[idx];' +
            'var url = a.getAttribute("data-download-url");' +
            'var name = a.getAttribute("data-filename");' +
            'var pNum = idx + 1;' +
            'var b = document.getElementById("part-status-" + pNum);' +
            'if (b) { b.className = "status-badge status-downloading"; b.innerHTML = "กำลังโหลด..."; }' +
            'if (url && url !== "#") {' +
              'var tempA = document.createElement("a");' +
              'tempA.href = url;' +
              'if (name) tempA.setAttribute("download", name);' +
              'tempA.target = "_blank";' +
              'tempA.rel = "noopener noreferrer";' +
              'document.body.appendChild(tempA);' +
              'tempA.click();' +
              'setTimeout(function() {' +
                'if (tempA.parentNode) tempA.parentNode.removeChild(tempA);' +
                'recordPartDownloaded(pNum);' +
              '}, 800);' +
            '}' +
            'idx++;' +
            'setTimeout(next, 700);' +
          '}' +
          'next();' +
        '}' +
      '<' + '/script>' +
    '</body>' +
    '</html>';

  var blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  var blobUrl = window.URL.createObjectURL(blob);
  var win = window.open(blobUrl, '_blank');
  if (!win) {
    var a = document.createElement('a');
    a.href = blobUrl;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    setTimeout(function() { document.body.removeChild(a); }, 2000);
  }
  showToast(' เปิดศูนย์ดาวน์โหลดทุก Part ในแท็บใหม่เรียบร้อยแล้ว', 'success');
}

function openUrlInNewTabSafely(url) {
  if (!url) return;
  try {
    var win = window.open(url, '_blank');
    if (!win) {
      var a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      setTimeout(function() {
        if (a && a.parentNode) a.parentNode.removeChild(a);
      }, 2000);
    }
  } catch (eWin) {
    var a2 = document.createElement('a');
    a2.href = url;
    a2.target = '_blank';
    a2.rel = 'noopener noreferrer';
    document.body.appendChild(a2);
    a2.click();
    setTimeout(function() {
      if (a2 && a2.parentNode) a2.parentNode.removeChild(a2);
    }, 2000);
  }
}

function showDriveFolderReadyModal(folderUrl, folderName, taskId, totalFiles) {
  var idEl = document.getElementById('driveReadyTaskId');
  var titleEl = document.getElementById('driveReadyTaskTitle');
  var summaryEl = document.getElementById('driveReadySummaryText');
  var linkEl = document.getElementById('btnDriveReadyDirectLink');

  if (idEl) idEl.textContent = taskId || '';
  if (titleEl) titleEl.textContent = folderName || ('ภาระงาน ' + taskId);
  if (summaryEl) {
    var fileCountText = (typeof totalFiles === 'number' && totalFiles > 0) ? (' (รวบรวมได้ ' + totalFiles + ' ไฟล์)') : '';
    summaryEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> จัดเตรียมโฟลเดอร์เรียบร้อยแล้ว' + fileCountText;
  }
  if (linkEl) {
    linkEl.href = folderUrl || '#';
  }

  openModal('modalDriveFolderReady');
}

function copyDriveReadyLink() {
  var linkEl = document.getElementById('btnDriveReadyDirectLink');
  var url = linkEl ? linkEl.href : '';
  if (!url || url === '#' || url.indexOf('http') === -1) {
    showToast('ไม่พบลิงก์โฟลเดอร์', 'warning');
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function() {
      showToast('คัดลอกลิงก์โฟลเดอร์ Google Drive เรียบร้อยแล้ว', 'success');
    }).catch(function() {
      showToast('ลิงก์: ' + url, 'info');
    });
  } else {
    showToast('ลิงก์: ' + url, 'info');
  }
}

function exportAndOpenDriveFolder(btnElement, optTaskId) {
  var taskId = String(optTaskId || appState.currentDownloadTaskId || (appState.currentViewingTask && appState.currentViewingTask.taskId) || (appState.currentViewingTaskSubmissions && appState.currentViewingTaskSubmissions.taskId) || '').trim();
  if (!taskId) {
    showToast('ไม่พบรหัสภาระงาน', 'warning');
    return;
  }
  appState.currentDownloadTaskId = taskId;

  var reqId = (appState.loggedTeacher && appState.loggedTeacher.empId) || '';
  var reqName = (appState.loggedTeacher && appState.loggedTeacher.fullName) || '';

  var isIconOnly = btnElement && btnElement.innerText.trim() === '';
  var loadText = isIconOnly ? '' : 'กำลังจัดเตรียม Drive...';
  setButtonLoading(btnElement, true, null, loadText);
  showToast(' กำลังจัดเตรียมโฟลเดอร์ Google Drive ความเร็วสูง...', 'info');

  // Guard 1: Synchronously open blank tab within user click gesture to eliminate popup blocker
  var preOpenedTab = null;
  try {
    preOpenedTab = window.open('', '_blank');
    if (preOpenedTab) {
      preOpenedTab.document.write(
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>กำลังเปิด Google Drive...</title>' +
        '<link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">' +
        '</head><body style="font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;display:flex;align-items:center;justify-content:center;min-height:85vh;margin:0;background:#F8FAFC;color:#1E293B;">' +
        '<div style="background:#FFF;border:1px solid #E2E8F0;border-radius:18px;padding:32px 36px;text-align:center;box-shadow:0 10px 25px rgba(0,0,0,0.06);max-width:440px;width:90%;">' +
        '<div style="font-size:42px;margin-bottom:12px;"></div>' +
        '<h3 style="margin:0 0 8px 0;color:#1E3A8A;font-size:17px;font-weight:700;">กำลังเปิด Google Drive...</h3>' +
        '<p style="margin:0 0 16px 0;color:#64748B;font-size:13px;line-height:1.5;">ระบบจัดเตรียมโฟลเดอร์ผลงานเรียบร้อยแล้ว<br>กำลังนำท่านเข้าสู่ Google Drive ในสักครู่ครับ</p>' +
        '<div style="display:inline-block;width:26px;height:26px;border:3px solid #E2E8F0;border-top-color:#2563EB;border-radius:50%;animation:spin 0.8s linear infinite;"></div>' +
        '</div><style>@keyframes spin{to{transform:rotate(360deg)}}</style></body></html>'
      );
    }
  } catch (eTab) {
    preOpenedTab = null;
  }

  function handleDriveFolderReady(res) {
    if (res && res.success && res.folderUrl) {
      var folderUrl = res.folderUrl;
      var folderName = res.folderName || ('ภาระงาน ' + taskId);

      // Attempt navigation on pre-opened tab immediately
      var redirectedSuccessfully = false;
      if (preOpenedTab && !preOpenedTab.closed) {
        try {
          preOpenedTab.location.href = folderUrl;
          redirectedSuccessfully = true;
        } catch (eNav) {
          redirectedSuccessfully = false;
        }
      }

      if (!redirectedSuccessfully) {
        openUrlInNewTabSafely(folderUrl);
      }

      // Guard 2: Always display Drive Folder Ready modal in parent window for 100% guaranteed access
      showDriveFolderReadyModal(folderUrl, folderName, taskId, res.totalFiles);

      if (res.isQuick) {
        var summaryEl = document.getElementById('driveReadySummaryText');
        if (summaryEl) {
          summaryEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> เปิดโฟลเดอร์สำเร็จ กำลังซิงค์ไฟล์ผลงาน...';
        }
        showToast(' เปิดโฟลเดอร์ Google Drive สำเร็จ กำลังซิงค์ไฟล์ผลงาน...', 'info');

        // Phase 2: Asynchronously sync all submissions into Google Drive subfolders
        if (typeof google !== 'undefined' && google.script && google.script.run) {
          google.script.run
            .withSuccessHandler(function(syncRes) {
              setButtonLoading(btnElement, false);
              if (syncRes && syncRes.success) {
                var total = syncRes.totalFiles || 0;
                var summEl = document.getElementById('driveReadySummaryText');
                if (summEl) {
                  summEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> ซิงค์ไฟล์ผลงานทั้งหมดเรียบร้อยแล้ว (รวบรวมได้ ' + total + ' ไฟล์)';
                }
                showToast('ซิงค์ไฟล์ผลงานทั้งหมดบน Google Drive เรียบร้อยแล้ว (' + total + ' ไฟล์)', 'success');
              }
            })
            .withFailureHandler(function(syncErr) {
              setButtonLoading(btnElement, false);
              console.warn('Background sync warning:', syncErr);
            })
            .syncTaskSubmissionsToDriveFolder(taskId, reqId, reqName);
        } else {
          setButtonLoading(btnElement, false);
        }
      } else {
        setButtonLoading(btnElement, false);
        showToast('' + (res.message || 'เปิดโฟลเดอร์ผลงานบน Google Drive สำเร็จ'), 'success');
      }
    } else {
      setButtonLoading(btnElement, false);
      if (preOpenedTab && !preOpenedTab.closed) {
        try { preOpenedTab.close(); } catch (eC) {}
      }
      showToast(res ? res.message : 'ไม่สามารถสร้างโฟลเดอร์บน Google Drive ได้', 'error');
    }
  }

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        handleDriveFolderReady(res);
      })
      .withFailureHandler(function(err) {
        setButtonLoading(btnElement, false);
        if (preOpenedTab && !preOpenedTab.closed) {
          try { preOpenedTab.close(); } catch (eFail) {}
        }
        handleGasError(err);
      })
      .exportTaskSubmissionsToDriveFolder(taskId, reqId, reqName, { quickRedirect: true });
  } else {
    setTimeout(function() {
      var mockRes = {
        success: true,
        mode: 'drive_folder',
        isQuick: true,
        folderUrl: 'https://drive.google.com/drive/folders/mock_folder_' + taskId,
        folderName: '[' + taskId + '] รายงานผลการปฏิบัติงาน (จำลอง)',
        totalFiles: 12,
        message: 'เปิดโฟลเดอร์ Google Drive สำเร็จ'
      };
      handleDriveFolderReady(mockRes);
      setTimeout(function() {
        setButtonLoading(btnElement, false);
        var summaryEl = document.getElementById('driveReadySummaryText');
        if (summaryEl) {
          summaryEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> ซิงค์ไฟล์ผลงานทั้งหมดเรียบร้อยแล้ว (รวบรวมได้ 12 ไฟล์)';
        }
      }, 600);
    }, 350);
  }
}

function downloadSingleFullZip(btnElement) {
  downloadSpecificTaskPart(0, btnElement);
}

// ==========================================
// A4 Task Submissions Report Module (ขนาด A4 ระยะขอบ 1 ซม.)
// ==========================================

function openTaskSubmissionsReport(targetTaskId) {
  var reqId = String(targetTaskId || '').trim();
  var task = null;

  if (reqId) {
    if (appState.submissionAnalytics && appState.submissionAnalytics.length > 0) {
      task = appState.submissionAnalytics.find(function(t) {
        return String(t.taskId || '').trim() === reqId;
      });
    }
    if (!task && appState.tasks && appState.tasks.length > 0) {
      task = appState.tasks.find(function(t) {
        return String(t.taskId || '').trim() === reqId;
      });
    }
    if (!task && appState.portalTasks && appState.portalTasks.length > 0) {
      task = appState.portalTasks.find(function(t) {
        return String(t.taskId || '').trim() === reqId;
      });
    }
    if (!task && appState.assignerTasks && appState.assignerTasks.length > 0) {
      task = appState.assignerTasks.find(function(t) {
        return String(t.taskId || '').trim() === reqId;
      });
    }
  }

  if (!task) {
    task = appState.currentViewingTask;
  }

  if (!task) {
    showToast('กรุณาเลือกภาระงานก่อนออกรายงาน', 'warning');
    return;
  }

  appState.currentViewingTask = task;

  var submittedList = [];
  var notSubmittedList = [];

  if (Array.isArray(task.submittedList) && Array.isArray(task.notSubmittedList)) {
    submittedList = task.submittedList.slice();
    notSubmittedList = task.notSubmittedList.slice();
  } else {
    var analyticsTask = null;
    if (appState.submissionAnalytics && appState.submissionAnalytics.length > 0) {
      analyticsTask = appState.submissionAnalytics.find(function(t) {
        return String(t.taskId || '').trim() === String(task.taskId || '').trim();
      });
    }

    if (analyticsTask && Array.isArray(analyticsTask.submittedList) && Array.isArray(analyticsTask.notSubmittedList)) {
      submittedList = analyticsTask.submittedList.slice();
      notSubmittedList = analyticsTask.notSubmittedList.slice();
    } else {
      var res = appState.currentViewingTaskSubmissions;
      if (!res || String(res.taskId || '').trim() !== String(task.taskId || '').trim()) {
        res = buildMockTaskSubmissions(task);
      }

      var allAssignees = (res && res.assignees) ? res.assignees : [];
      if (allAssignees.length === 0 && (task.assigneeIds || task.assigneeNames)) {
        res = buildMockTaskSubmissions(task);
        allAssignees = (res && res.assignees) ? res.assignees : [];
      }

      for (var i = 0; i < allAssignees.length; i++) {
        var a = allAssignees[i];
        if (a.submitted) {
          submittedList.push(a);
        } else {
          notSubmittedList.push(a);
        }
      }
    }
  }

  var totalCount = submittedList.length + notSubmittedList.length;
  var submittedCount = submittedList.length;
  var notSubmittedCount = notSubmittedList.length;
  var submittedPercent = totalCount > 0 ? Math.round((submittedCount / totalCount) * 100) : 0;
  var notSubmittedPercent = totalCount > 0 ? (100 - submittedPercent) : 0;

  var approvedCount = 0;
  var pendingCount = 0;
  var revisionCount = 0;

  for (var s = 0; s < submittedList.length; s++) {
    var st = submittedList[s].statusApproval;
    if (st === 'อนุมัติแล้ว' || st === 'เสร็จสมบูรณ์') {
      approvedCount++;
    } else if (st === 'ต้องแก้ไข' || st === 'ขอให้ปรับปรุง') {
      revisionCount++;
    } else {
      pendingCount++;
    }
  }

  // Thai Date formatting for report print time
  var now = new Date();
  var thaiYear = now.getFullYear() + 543;
  var thaiMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var printDateStr = now.getDate() + ' ' + thaiMonths[now.getMonth()] + ' ' + thaiYear;
  var printTimeStr = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);

  var assignerDisplay = task.assignedBy ? formatAssignerName(task.assignedBy) : 'ผู้บริหาร / ผู้มอบหมาย';

  // School logo URL
  var schoolLogoUrl = '../../assets/school-logo.png';
  var appLogoEl = document.getElementById('appLogoImg');
  if (appLogoEl && appLogoEl.src && appLogoEl.src.indexOf('http') !== -1) {
    schoolLogoUrl = appLogoEl.src;
  }

  // Build Table 1 Rows (Submitted)
  var submittedRowsHtml = '';
  if (submittedList.length === 0) {
    submittedRowsHtml = '<tr><td colspan="7" style="text-align: center; padding: 12px; color: #64748B; background: #FFF;">ยังไม่มีผู้ส่งงาน</td></tr>';
  } else {
    for (var subIdx = 0; subIdx < submittedList.length; subIdx++) {
      var item = submittedList[subIdx];
      var safeName = escapeHtml(item.name || item.empId);
      var safeId = escapeHtml(item.cleanEmpId || item.empId);
      var subDate = item.submissionDate ? formatThaiDate(item.submissionDate, true) : '-';

      var statusBadgeText = '';
      if (item.statusApproval === 'อนุมัติแล้ว' || item.statusApproval === 'เสร็จสมบูรณ์') {
        statusBadgeText = '<span style="color: #059669; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> อนุมัติแล้ว</span>';
      } else if (item.statusApproval === 'ต้องแก้ไข' || item.statusApproval === 'ขอให้ปรับปรุง') {
        statusBadgeText = '<span style="color: #DC2626; font-weight: 600;"><i class="fa-solid fa-triangle-exclamation"></i> ให้ปรับปรุง</span>';
      } else {
        statusBadgeText = '<span style="color: #D97706; font-weight: 600;"><i class="fa-solid fa-clock"></i> รอตรวจสอบ</span>';
      }

      var filesLabel = '<span style="color: #94A3B8;">-</span>';
      if (item.fileUrls && item.fileUrls.length > 0) {
        filesLabel = '<button type="button" class="btn btn-sm btn-outline-primary" style="font-size: 11px; padding: 2px 8px; border-radius: 6px;" onclick="openPdfViewer(\'' + escapeHtml(item.fileUrls[0]) + '\', \'' + escapeHtml(item.name || 'ไฟล์ผลงาน') + '\')"><i class="fa-solid fa-paperclip"></i> แนบแล้ว (' + item.fileUrls.length + ' ไฟล์)</button>';
      } else if (item.fileUrl) {
        var urls = parseFileUrlsFrontend(item.fileUrl);
        if (urls.length > 0) {
          filesLabel = '<button type="button" class="btn btn-sm btn-outline-primary" style="font-size: 11px; padding: 2px 8px; border-radius: 6px;" onclick="openPdfViewer(\'' + escapeHtml(urls[0]) + '\', \'' + escapeHtml(item.name || 'ไฟล์ผลงาน') + '\')"><i class="fa-solid fa-paperclip"></i> แนบแล้ว (' + urls.length + ' ไฟล์)</button>';
        }
      }

      var itemNote = (item.notes && String(item.notes).trim()) ? escapeHtml(item.notes) : '<span style="color: #94A3B8;">-</span>';

      var rowBg = subIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      submittedRowsHtml += '<tr style="background: ' + rowBg + '; border-bottom: 1px solid #E2E8F0;">' +
        '<td style="padding: 6px 8px; text-align: center;">' + (subIdx + 1) + '</td>' +
        '<td style="padding: 6px 8px; text-align: center; font-family: monospace; font-weight: 600;">' + safeId + '</td>' +
        '<td style="padding: 6px 8px; font-weight: 600; color: #1E293B;">' + safeName + '</td>' +
        '<td style="padding: 6px 8px; text-align: center; color: #334155;">' + subDate + '</td>' +
        '<td style="padding: 6px 8px; text-align: center;">' + filesLabel + '</td>' +
        '<td style="padding: 6px 8px; text-align: left; font-size: 11px; color: #475569;">' + itemNote + '</td>' +
        '<td style="padding: 6px 8px; text-align: center;">' + statusBadgeText + '</td>' +
      '</tr>';
    }
  }

  // Build Table 2 Rows (Not Submitted - removed redundant note column)
  var notSubmittedRowsHtml = '';
  if (notSubmittedList.length === 0) {
    notSubmittedRowsHtml = '<tr><td colspan="4" style="text-align: center; padding: 12px; color: #059669; font-weight: 600; background: #FFF;"><i class="fa-solid fa-circle-check"></i> ส่งงานครบถ้วนทุกคน (100%)</td></tr>';
  } else {
    for (var notIdx = 0; notIdx < notSubmittedList.length; notIdx++) {
      var nItem = notSubmittedList[notIdx];
      var nSafeName = escapeHtml(nItem.name || nItem.empId);
      var nSafeId = escapeHtml(nItem.cleanEmpId || nItem.empId);

      var nRowBg = notIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      notSubmittedRowsHtml += '<tr style="background: ' + nRowBg + '; border-bottom: 1px solid #E2E8F0;">' +
        '<td style="padding: 6px 8px; text-align: center;">' + (notIdx + 1) + '</td>' +
        '<td style="padding: 6px 8px; text-align: center; font-family: monospace; font-weight: 600;">' + nSafeId + '</td>' +
        '<td style="padding: 6px 8px; font-weight: 600; color: #1E293B;">' + nSafeName + '</td>' +
        '<td style="padding: 6px 8px; text-align: center;"><span style="color: #DC2626; font-weight: 600;"><i class="fa-regular fa-clock"></i> ยังไม่ส่งงาน</span></td>' +
      '</tr>';
    }
  }

  // Construct Clean Document HTML
  var reportHtml =
    // Clean Header with School Logo
    '<div class="report-header-block" style="text-align: center; border-bottom: 2px solid #1E3A8A; padding-bottom: 10px; margin-bottom: 12px;">' +
      '<img src="' + escapeHtml(schoolLogoUrl) + '" alt="ตราโรงเรียนสีตบุตรบำรุง" style="height: 60px; width: auto; object-fit: contain; margin-bottom: 4px;">' +
      '<div style="font-size: 18px; font-weight: 700; color: #1E3A8A; font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; line-height: 1.3;">' +
        'โรงเรียนสีตบุตรบำรุง' +
      '</div>' +
      '<div style="font-size: 15px; font-weight: 700; color: #0F172A; margin-top: 2px;">' +
        'รายงานสรุปการส่งงานและการติดตามภาระงาน' +
      '</div>' +
      '<div style="font-size: 11px; color: #64748B; margin-top: 2px;">' +
        'ข้อมูล ณ วันที่ ' + printDateStr + ' เวลา ' + printTimeStr + ' น.' +
      '</div>' +
    '</div>' +

    // Compact Task Details info box
    '<div class="report-task-info" style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 12px;">' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; row-gap: 4px; column-gap: 14px;">' +
        '<div><strong style="color: #475569;">รหัสงาน:</strong> <span style="font-weight: 700; color: #1E3A8A;">' + escapeHtml(task.taskId) + '</span></div>' +
        '<div><strong style="color: #475569;">สถานะ:</strong> <span style="font-weight: 600;">' + escapeHtml(task.status) + '</span></div>' +
        '<div style="grid-column: span 2;"><strong style="color: #475569;">ชื่องาน:</strong> <span style="font-weight: 700; color: #0F172A;">' + escapeHtml(task.title) + '</span></div>' +
        '<div><strong style="color: #475569;">ผู้มอบหมาย:</strong> <span style="font-weight: 600; color: #1E293B;">' + escapeHtml(assignerDisplay) + '</span></div>' +
        '<div><strong style="color: #475569;">กำหนดส่ง:</strong> <span style="color: #DC2626; font-weight: 700;">' + formatThaiDate(task.dueDate, true) + '</span></div>' +
      '</div>' +
    '</div>' +

    // Concise Summary Metrics
    '<div class="report-summary-metrics" style="margin-bottom: 12px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">' +
      '<div style="border: 1px solid #CBD5E1; background: #FFFFFF; border-radius: 6px; padding: 6px 10px; text-align: center;">' +
        '<div style="font-size: 11px; color: #64748B;">มอบหมายทั้งหมด</div>' +
        '<div style="font-size: 18px; font-weight: 700; color: #1E293B;">' + totalCount + ' <span style="font-size: 11px; font-weight: normal; color: #64748B;">คน</span></div>' +
      '</div>' +
      '<div style="border: 1px solid #86EFAC; background: #F0FDF4; border-radius: 6px; padding: 6px 10px; text-align: center;">' +
        '<div style="font-size: 11px; color: #166534;">ส่งงานแล้ว</div>' +
        '<div style="font-size: 18px; font-weight: 700; color: #15803D;">' + submittedCount + ' <span style="font-size: 11px; font-weight: normal; color: #166534;">คน (' + submittedPercent + '%)</span></div>' +
      '</div>' +
      '<div style="border: 1px solid #FECACA; background: #FEF2F2; border-radius: 6px; padding: 6px 10px; text-align: center;">' +
        '<div style="font-size: 11px; color: #991B1B;">ยังไม่ส่งงาน</div>' +
        '<div style="font-size: 18px; font-weight: 700; color: #DC2626;">' + notSubmittedCount + ' <span style="font-size: 11px; font-weight: normal; color: #991B1B;">คน (' + notSubmittedPercent + '%)</span></div>' +
      '</div>' +
    '</div>' +

    // Table 1: Submitted Teachers
    '<div style="margin-bottom: 16px;">' +
      '<div style="margin-bottom: 6px;">' +
        '<h4 style="margin: 0; font-size: 13px; font-weight: 700; color: #166534;">' +
          '1. รายชื่อผู้ส่งงานแล้ว (' + submittedCount + ' คน)' +
        '</h4>' +
      '</div>' +
      '<table style="width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #CBD5E1;">' +
        '<thead>' +
          '<tr style="background: #DCFCE7; border-bottom: 1.5px solid #86EFAC; color: #14532D;">' +
            '<th style="padding: 6px 8px; text-align: center; width: 40px;">ลำดับ</th>' +
            '<th style="padding: 6px 8px; text-align: center; width: 65px;">รหัส</th>' +
            '<th style="padding: 6px 8px; text-align: left;">ชื่อ - นามสกุล</th>' +
            '<th style="padding: 6px 8px; text-align: center; width: 110px;">วันที่ส่งงาน</th>' +
            '<th style="padding: 6px 8px; text-align: center; width: 110px;">ไฟล์แนบ</th>' +
            '<th style="padding: 6px 8px; text-align: left; width: 130px;">หมายเหตุ</th>' +
            '<th style="padding: 6px 8px; text-align: center; width: 85px;">สถานะ</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + submittedRowsHtml + '</tbody>' +
      '</table>' +
    '</div>' +

    // Table 2: Not Submitted Teachers
    '<div style="margin-bottom: 16px;">' +
      '<div style="margin-bottom: 6px;">' +
        '<h4 style="margin: 0; font-size: 13px; font-weight: 700; color: #991B1B;">' +
          '2. รายชื่อผู้ที่ยังไม่ส่งงาน (' + notSubmittedCount + ' คน)' +
        '</h4>' +
      '</div>' +
      '<table style="width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #CBD5E1;">' +
        '<thead>' +
          '<tr style="background: #FEE2E2; border-bottom: 1.5px solid #FCA5A5; color: #7F1D1D;">' +
            '<th style="padding: 6px 8px; text-align: center; width: 40px;">ลำดับ</th>' +
            '<th style="padding: 6px 8px; text-align: center; width: 65px;">รหัส</th>' +
            '<th style="padding: 6px 8px; text-align: left;">ชื่อ - นามสกุล</th>' +
            '<th style="padding: 6px 8px; text-align: center; width: 120px;">สถานะ</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + notSubmittedRowsHtml + '</tbody>' +
      '</table>' +
    '</div>';

  var area = document.getElementById('reportPrintableArea');
  if (area) {
    area.innerHTML = reportHtml;
  }

  openModal('modalTaskSubmissionsReport');
}
window.openTaskSubmissionsReport = openTaskSubmissionsReport;

function printCurrentReportDocument() {
  window.print();
}
window.printCurrentReportDocument = printCurrentReportDocument;

function openReportInNewWindow() {
  var area = document.getElementById('reportPrintableArea');
  if (!area) return;
  var reportHtml = area.innerHTML;
  var title = (appState.currentViewingTask && appState.currentViewingTask.title) ? appState.currentViewingTask.title : 'รายงานการส่งงาน';

  var printWin = window.open('', '_blank', 'width=950,height=850,menubar=no,toolbar=no,location=no,status=no');
  if (!printWin) {
    showToast('เบราว์เซอร์บล็อกป๊อปอัป กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้', 'warning');
    return;
  }

  var doc = printWin.document;
  doc.open();
  doc.write('<!DOCTYPE html>' +
    '<html><head><meta charset="UTF-8"><title>' + escapeHtml(title) + ' - รายงานการส่งงาน</title>' +
    '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">' +
    '<style>' +
    '@page { size: A4 portrait; margin: 8mm; }' +
    'body { font-family: "Sarabun", "Prompt", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 20px; background: #64748B; color: #1E293B; }' +
    '.a4-paper { width: 210mm; min-height: 297mm; height: auto; padding: 10mm; margin: 0 auto; background: #FFF; box-shadow: 0 4px 20px rgba(0,0,0,0.15); box-sizing: border-box; }' +
    '.top-bar { max-width: 210mm; margin: 0 auto 12px auto; display: flex; justify-content: space-between; align-items: center; }' +
    '.btn-print { background: #DC2626; color: #FFF; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 13px; display: inline-flex; align-items: center; gap: 6px; }' +
    '.btn-close { background: #E2E8F0; color: #334155; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 13px; }' +
    '@media print {' +
    '  body { background: #FFF !important; padding: 0 !important; }' +
    '  .no-print { display: none !important; }' +
    '  .a4-paper { width: 100% !important; min-height: auto !important; height: auto !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; }' +
    '  table { width: 100% !important; border-collapse: collapse !important; page-break-inside: auto !important; break-inside: auto !important; }' +
    '  thead { display: table-header-group !important; }' +
    '  tbody { display: table-row-group !important; }' +
    '  tr { page-break-inside: avoid !important; break-inside: avoid !important; }' +
    '  .report-header-block, .report-task-info, .report-summary-metrics { page-break-inside: avoid !important; break-inside: avoid !important; }' +
    '  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }' +
    '}' +
    '</style></head><body>' +
    '<div class="top-bar no-print">' +
    '  <button class="btn-print" onclick="window.print()"><i class="fa-solid fa-print"></i> พิมพ์ / บันทึก PDF (A4)</button>' +
    '  <button class="btn-close" onclick="window.close()">ปิดหน้าต่าง</button>' +
    '</div>' +
    '<div class="a4-paper">' + reportHtml + '</div>' +
    '</body></html>'
  );
  doc.close();
}
window.openReportInNewWindow = openReportInNewWindow;

function openPdfViewer(url, title) {
  if (!url) {
    showToast('ไม่พบไฟล์เอกสารแนบ', 'warning');
    return;
  }

  var cleanUrl = cleanDriveViewUrl(url);
  if (!cleanUrl || (!/^https?:\/\//i.test(cleanUrl) && !/^blob:/i.test(cleanUrl))) {
    showToast('ที่อยู่ไฟล์ไม่ถูกต้องหรือมีความเสี่ยงด้านความปลอดภัย', 'error');
    return;
  }

  var lowerUrl = (cleanUrl || '').toLowerCase();
  var isImage = lowerUrl.indexOf('.jpg') !== -1 || lowerUrl.indexOf('.jpeg') !== -1 ||
                lowerUrl.indexOf('.png') !== -1 || lowerUrl.indexOf('.gif') !== -1 ||
                lowerUrl.indexOf('.webp') !== -1;

  var fileId = '';
  var m = cleanUrl.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (m && m[1]) {
    fileId = m[1];
  } else {
    var m2 = cleanUrl.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (m2 && m2[1]) {
      fileId = m2[1];
    }
  }

  var directViewUrl = fileId ? ('https://drive.google.com/file/d/' + fileId + '/view?usp=sharing') : cleanUrl;
  var downloadUrl = fileId ? ('https://drive.google.com/uc?export=download&id=' + fileId) : cleanUrl;
  var imageUrl = fileId ? ('https://lh3.googleusercontent.com/d/' + fileId) : cleanUrl;

  var titleEl = document.getElementById('pdfViewerTitle');
  var frame = document.getElementById('pdfViewerFrame');
  var frameWrap = document.getElementById('pdfViewerFrameWrap');
  var dlBtn = document.getElementById('btnPdfDownload');
  var extBtn = document.getElementById('btnPdfOpenExternal');
  var imgContainer = document.getElementById('pdfViewerImageContainer');
  var imgEl = document.getElementById('pdfViewerImage');
  var loadingEl = document.getElementById('pdfViewerLoading');
  var canvasContainer = document.getElementById('pdfViewerCanvasContainer');
  var docContainer = document.getElementById('pdfViewerDocContainer');
  var docNameEl = document.getElementById('docViewerFileName');
  var docIconEl = document.getElementById('docViewerIconWrap');
  var docOpenMain = document.getElementById('btnDocViewerOpenMain');
  var docDlMain = document.getElementById('btnDocViewerDownloadMain');

  var displayTitle = title || (isImage ? 'รูปภาพหลักฐาน / เอกสาร' : 'เอกสารแนบ / คำสั่งมอบหมายงาน');
  var iconHtml = isImage ? '<i class="fa-solid fa-file-image text-success"></i> ' : '<i class="fa-solid fa-file-pdf text-danger"></i> ';
  if (titleEl) titleEl.innerHTML = iconHtml + escapeHtml(displayTitle);

  // Update header and footer action buttons
  if (dlBtn) dlBtn.href = downloadUrl;
  if (extBtn) extBtn.href = directViewUrl;
  if (docOpenMain) docOpenMain.href = directViewUrl;
  if (docDlMain) docDlMain.href = downloadUrl;
  if (docNameEl) docNameEl.textContent = displayTitle;

  // Crucial: Clear iframe src and keep frame hidden to eliminate Google Drive frame-ancestors CSP errors permanently
  if (frame) {
    frame.src = '';
    frame.style.display = 'none';
  }
  if (frameWrap) frameWrap.style.display = 'none';

  // Store active URLs for print/actions
  window._pdfViewerActiveUrl = directViewUrl;
  window._pdfViewerActiveImageUrl = isImage ? imageUrl : '';

  if (isImage) {
    // 1. IMAGE MODE: Display directly in modal via lh3.googleusercontent CDN (Zero CSP issue)
    if (loadingEl) loadingEl.style.display = 'none';
    if (canvasContainer) { canvasContainer.innerHTML = ''; canvasContainer.style.display = 'none'; }
    if (docContainer) docContainer.style.display = 'none';
    if (imgContainer) imgContainer.style.display = 'block';
    if (imgEl) {
      imgEl.src = imageUrl;
      imgEl.alt = displayTitle;
    }
  } else if (fileId || lowerUrl.indexOf('.pdf') !== -1) {
    // 2. PDF / GOOGLE DRIVE DOCUMENT MODE: In-App Native Canvas Rendering via PDF.js (Zero iframe, Zero CSP issue)
    if (imgContainer) imgContainer.style.display = 'none';
    if (docContainer) docContainer.style.display = 'none';
    if (canvasContainer) { canvasContainer.innerHTML = ''; canvasContainer.style.display = 'none'; }
    if (loadingEl) loadingEl.style.display = 'block';

    if (fileId && typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler(function(res) {
          if (res && res.success && res.base64) {
            renderPdfInModal(res.base64, res.name || displayTitle);
          } else {
            // If file is too large (> 15MB) or cannot be converted to PDF, show clean doc card
            if (loadingEl) loadingEl.style.display = 'none';
            if (docContainer) docContainer.style.display = 'block';
            if (res && res.message) showToast(res.message, 'info');
          }
        })
        .withFailureHandler(function(err) {
          console.warn('Could not load PDF blob from Drive:', err);
          if (loadingEl) loadingEl.style.display = 'none';
          if (docContainer) docContainer.style.display = 'block';
        })
        .getGoogleDriveFileBlob(fileId);
    } else {
      // Offline fallback: display doc container
      if (loadingEl) loadingEl.style.display = 'none';
      if (docContainer) docContainer.style.display = 'block';
    }
  } else {
    // 3. OTHER DOCUMENT TYPES (Word, Excel, etc.): Show clean Document card inside modal
    if (loadingEl) loadingEl.style.display = 'none';
    if (imgContainer) imgContainer.style.display = 'none';
    if (canvasContainer) { canvasContainer.innerHTML = ''; canvasContainer.style.display = 'none'; }
    if (docContainer) docContainer.style.display = 'block';
    if (docIconEl) {
      var isExcel = lowerUrl.indexOf('.xls') !== -1;
      var isWord = lowerUrl.indexOf('.doc') !== -1;
      if (isExcel) {
        docIconEl.innerHTML = '<i class="fa-solid fa-file-excel" style="color: #16A34A;"></i>';
      } else if (isWord) {
        docIconEl.innerHTML = '<i class="fa-solid fa-file-word" style="color: #2563EB;"></i>';
      } else {
        docIconEl.innerHTML = '<i class="fa-solid fa-file-lines" style="color: #DC2626;"></i>';
      }
    }
  }

  openModal('modalPdfViewer');
}

/**
 * Render PDF pages onto HTML5 canvas elements inside the modal window
 * Matches the exact A4 document sheet styling without iframes or CSP restrictions
 */
function renderPdfInModal(base64Data, filename) {
  var canvasContainer = document.getElementById('pdfViewerCanvasContainer');
  var loadingEl = document.getElementById('pdfViewerLoading');
  var docContainer = document.getElementById('pdfViewerDocContainer');

  if (typeof pdfjsLib === 'undefined') {
    if (loadingEl) loadingEl.style.display = 'none';
    if (docContainer) docContainer.style.display = 'block';
    return;
  }

  try {
    var raw = window.atob(base64Data);
    var rawLength = raw.length;
    var array = new Uint8Array(new ArrayBuffer(rawLength));
    for (var i = 0; i < rawLength; i++) {
      array[i] = raw.charCodeAt(i);
    }

    if (canvasContainer) {
      canvasContainer.innerHTML = '';
      canvasContainer.style.display = 'flex';
    }

    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    } catch (eWk) {}

    pdfjsLib.getDocument({ data: array }).promise.then(function(pdf) {
      if (loadingEl) loadingEl.style.display = 'none';
      var numPages = pdf.numPages;

      for (var pageNum = 1; pageNum <= numPages; pageNum++) {
        (function(num) {
          pdf.getPage(num).then(function(page) {
            var scale = 1.4;
            var viewport = page.getViewport({ scale: scale });

            var pageWrapper = document.createElement('div');
            pageWrapper.className = 'a4-pdf-page-sheet';
            pageWrapper.style.background = '#FFFFFF';
            pageWrapper.style.padding = '12px';
            pageWrapper.style.margin = '0 auto 16px auto';
            pageWrapper.style.boxShadow = '0 10px 25px rgba(0,0,0,0.3)';
            pageWrapper.style.borderRadius = '6px';
            pageWrapper.style.maxWidth = '840px';
            pageWrapper.style.width = '100%';
            pageWrapper.style.boxSizing = 'border-box';
            pageWrapper.style.display = 'flex';
            pageWrapper.style.flexDirection = 'column';
            pageWrapper.style.alignItems = 'center';

            if (numPages > 1) {
              var pageBadge = document.createElement('div');
              pageBadge.style.fontSize = '11.5px';
              pageBadge.style.color = '#64748B';
              pageBadge.style.alignSelf = 'flex-end';
              pageBadge.style.marginBottom = '6px';
              pageBadge.style.fontWeight = '600';
              pageBadge.textContent = 'หน้า ' + num + ' จาก ' + numPages;
              pageWrapper.appendChild(pageBadge);
            }

            var canvas = document.createElement('canvas');
            canvas.style.maxWidth = '100%';
            canvas.style.height = 'auto';
            canvas.style.display = 'block';
            var ctx = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            pageWrapper.appendChild(canvas);
            if (canvasContainer) {
              canvasContainer.appendChild(pageWrapper);
            }

            page.render({
              canvasContext: ctx,
              viewport: viewport
            });
          });
        })(pageNum);
      }
    }).catch(function(err) {
      console.warn('PDF.js render error:', err);
      if (loadingEl) loadingEl.style.display = 'none';
      if (docContainer) docContainer.style.display = 'block';
    });
  } catch (ex) {
    console.warn('PDF base64 decode error:', ex);
    if (loadingEl) loadingEl.style.display = 'none';
    if (docContainer) docContainer.style.display = 'block';
  }
}

// Called when user clicks "พิมพ์เอกสาร" inside the PDF viewer modal
function printPdfViewerFile() {
  var canvasContainer = document.getElementById('pdfViewerCanvasContainer');
  var imgEl = document.getElementById('pdfViewerImage');
  var imgContainer = document.getElementById('pdfViewerImageContainer');

  // If viewing image: print image
  if (imgContainer && imgContainer.style.display !== 'none' && imgEl && imgEl.src) {
    var pWin = window.open('', '_blank');
    if (pWin) {
      pWin.document.write('<!DOCTYPE html><html><head><title>พิมพ์เอกสาร</title></head><body style="margin:0;display:flex;justify-content:center;align-items:center;padding:20px;"><img src="' + escapeHtml(imgEl.src) + '" style="max-width:100%;height:auto;" onload="window.print();window.close();"></body></html>');
      pWin.document.close();
      return;
    }
  }

  // If viewing PDF canvases: print all pages
  if (canvasContainer && canvasContainer.style.display !== 'none') {
    var canvases = canvasContainer.querySelectorAll('canvas');
    if (canvases.length > 0) {
      var pWin2 = window.open('', '_blank');
      if (pWin2) {
        var pDoc = pWin2.document;
        pDoc.open();
        var printContent = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>พิมพ์เอกสาร PDF</title><style>@page { size: A4 portrait; margin: 8mm; } body { margin: 0; padding: 0; text-align: center; } .page { page-break-after: always; break-after: page; margin-bottom: 20px; } img { max-width: 100%; height: auto; }</style></head><body>';
        for (var c = 0; c < canvases.length; c++) {
          printContent += '<div class="page"><img src="' + canvases[c].toDataURL('image/png') + '"></div>';
        }
        printContent += '<' + 'script>window.onload = function() { window.print(); window.close(); };<' + '/script></body></html>';
        pDoc.write(printContent);
        pDoc.close();
        return;
      }
    }
  }

  // Fallback
  var activeUrl = window._pdfViewerActiveUrl || '';
  if (activeUrl) {
    window.open(activeUrl, '_blank');
  } else {
    window.print();
  }
}
window.printPdfViewerFile = printPdfViewerFile;

function openAssignerGuidanceModal(taskId, status, feedback) {
  var targetId = String(taskId || '').trim();
  var task = null;
  if (appState.tasks) task = appState.tasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  if (!task && appState.assignerTasks) task = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  if (!task && appState.portalTasks) task = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === targetId; });

  var idEl = document.getElementById('updateProgressTaskId');
  var titleEl = document.getElementById('guidanceTaskTitleDisplay');
  var assigneeEl = document.getElementById('guidanceTaskAssigneeDisplay');
  var statusEl = document.getElementById('quickStatusSelect');
  var feedbackEl = document.getElementById('inputAssignerTaskFeedback');

  if (idEl) idEl.value = targetId;
  if (titleEl) titleEl.innerText = task ? ('ภาระงาน: ' + (task.title || task.taskId)) : ('รหัสงาน: ' + targetId);
  if (assigneeEl) assigneeEl.innerHTML = task ? ('<i class="fa-solid fa-user-check"></i> ผู้รับผิดชอบ: <strong>' + escapeHtml(task.assigneeNames || '-') + '</strong>') : '';
  if (statusEl) statusEl.value = status || (task ? task.status : 'รอดำเนินการ') || 'รอดำเนินการ';
  
  var existingFeedback = feedback !== undefined ? feedback : (task ? (task.feedback || task.guidance || '') : '');
  if (feedbackEl) feedbackEl.value = existingFeedback;

  openModal('modalUpdateProgress');
}

function openUpdateProgress(taskId, status, progress, feedback) {
  openAssignerGuidanceModal(taskId, status, feedback);
}

function handleConfirmUpdateProgress(e) {
  if (e) e.preventDefault();
  var btn = document.getElementById('btnSaveQuickProgress');

  if (!appState.loggedTeacher || !appState.loggedTeacher.empId) {
    showToast('ไม่อนุญาตให้อัปเดตคำแนะนำ: กรุณาเข้าสู่ระบบในแถบ "พอร์ทัลครู" ก่อนทำรายการ', 'warning');
    return;
  }

  try {
    setButtonLoading(btn, true, null, 'กำลังบันทึก...');

    var taskId = document.getElementById('updateProgressTaskId').value;
    var status = document.getElementById('quickStatusSelect').value;
    var feedbackEl = document.getElementById('inputAssignerTaskFeedback');
    var feedbackText = feedbackEl ? feedbackEl.value : '';

    showToast('กำลังบันทึกคำแนะนำและสถานะงาน...', 'info');

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler(function(res) {
          setButtonLoading(btn, false);
          if (res && res.success) {
            showToast(res.message || 'บันทึกคำแนะนำเรียบร้อยแล้ว', 'success');
            closeModal('modalUpdateProgress');
            fetchTasksList(appState.pagination.currentPage);
            if (appState.loggedTeacher) {
              loadTeacherAssignedTasks(appState.loggedTeacher.empId, false);
            }
            refreshDashboardData(false);
          } else {
            showToast('บันทึกไม่สำเร็จ: ' + (res ? res.message : ''), 'error');
          }
        })
        .withFailureHandler(function(err) {
          setButtonLoading(btn, false);
          handleGasError(err);
        })
        .updateTaskGuidance(taskId, status, feedbackText, appState.loggedTeacher ? appState.loggedTeacher.empId : '');
    } else {
      setTimeout(function() {
        setButtonLoading(btn, false);
        closeModal('modalUpdateProgress');
        showToast('บันทึกคำแนะนำเรียบร้อย (Mock)', 'success');
      }, 500);
    }
  } catch (err) {
    setButtonLoading(btn, false);
    console.error('handleConfirmUpdateProgress Error:', err);
  }
}

function deleteTaskConfirm(taskId, btnElement) {
  var logged = appState.loggedTeacher;
  if (!logged || !logged.empId) {
    showToast('ไม่อนุญาตให้ลบ: เฉพาะผู้สร้างงานท่านนี้เท่านั้นที่สามารถลบได้ (กรุณาเข้าสู่ระบบในแถบ "พอร์ทัลครู" ก่อน)', 'warning');
    return;
  }

  // Find task in local state to verify creator
  var task = null;
  var isFromAssignerTab = false;
  if (appState.assignerTasks && appState.assignerTasks.length > 0) {
    task = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
    if (task) isFromAssignerTab = true;
  }
  if (!task && appState.tasks) task = appState.tasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
  if (!task && appState.portalTasks) task = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });

  if (!isFromAssignerTab && task && task.assignedBy) {
    var cleanId = format5DigitId(logged.empId);
    var rawId = String(logged.empId);
    var byStr = String(task.assignedBy);
    var byNorm = byStr.replace(/\s+/g, '').toLowerCase();
    var nameNorm = (logged.fullName || '').replace(/\s+/g, '').toLowerCase();
    var fnNorm = (logged.firstName || '').replace(/\s+/g, '').toLowerCase();

    var matched = (byStr.indexOf(cleanId) !== -1) ||
                  (byStr.indexOf(rawId) !== -1) ||
                  (nameNorm && byNorm.indexOf(nameNorm) !== -1) ||
                  (fnNorm && fnNorm.length >= 3 && byNorm.indexOf(fnNorm) !== -1);

    if (!matched) {
      showToast('ท่านไม่มีสิทธิ์ลบภาระงานนี้: ภาระงานนี้สร้างโดย "' + task.assignedBy + '" (เฉพาะผู้สร้างงานเท่านั้นที่มีสิทธิ์ลบ)', 'error');
      return;
    }
  }

  showConfirmDialog({
    title: 'ยืนยันการลบภาระงาน',
    message: 'คุณต้องการลบภาระงานรหัส <strong style="color: #1E3A8A;">' + escapeHtml(taskId) + '</strong> (' + escapeHtml(task ? task.title : 'ภาระงาน') + ') ใช่หรือไม่?',
    extraDetail: '<i class="fa-solid fa-triangle-exclamation text-danger"></i> <strong>คำเตือน:</strong> ไฟล์คำสั่งมอบหมายงานและไฟล์ผลงานของครูทุกคนใน Google Drive จะถูกย้ายลงถังขยะทันที',
    confirmText: 'ลบภาระงาน',
    cancelText: 'ยกเลิก',
    isDanger: true,
    icon: 'fa-trash-can',
    onConfirm: function() {
      executeDeleteTask(taskId, btnElement, logged);
    }
  });
}

function executeDeleteTask(taskId, btnElement, logged) {
  if (btnElement) setButtonLoading(btnElement, true, null, 'กำลังลบ...');
  showToast('กำลังตรวจสอบสิทธิ์ผู้สร้างงานและลบข้อมูล...', 'info');

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (btnElement) setButtonLoading(btnElement, false);
        if (res && res.success) {
          showToast(res.message, 'success');
          // Instantly update assignerTasks in memory
          if (appState.assignerTasks && appState.assignerTasks.length > 0) {
            appState.assignerTasks = appState.assignerTasks.filter(function(t) { return String(t.taskId).trim() !== String(taskId).trim(); });
            renderAssignerTasksTable(appState.assignerTasks);
            var countEl = document.getElementById('countSubTabAssignedByMe');
            if (countEl) countEl.innerText = appState.assignerTasks.length;
          }
          fetchTasksList(appState.pagination.currentPage);
          if (appState.loggedTeacher) {
            loadTeacherAssignedTasks(appState.loggedTeacher.empId, false);
          }
          refreshDashboardData(false);
          closeModal('modalTaskDetails');
        } else {
          showToast('ไม่สามารถลบงานได้: ' + (res ? res.message : ''), 'error');
        }
      })
      .withFailureHandler(function(err) {
        if (btnElement) setButtonLoading(btnElement, false);
        handleGasError(err);
      })
      .deleteTask(taskId, logged.empId, logged.fullName);
  } else {
    setTimeout(function() {
      if (btnElement) setButtonLoading(btnElement, false);
      if (appState.assignerTasks && appState.assignerTasks.length > 0) {
        appState.assignerTasks = appState.assignerTasks.filter(function(t) { return String(t.taskId).trim() !== String(taskId).trim(); });
        renderAssignerTasksTable(appState.assignerTasks);
      }
      showToast('ลบงานเรียบร้อย (Mock)', 'success');
    }, 500);
  }
}

// ==========================================
// 8. TEACHER PORTAL LOGIN & PERSONAL WORKSPACE
// ==========================================
function renderTeacherLoginCard() {
  var loginCard = document.getElementById('portalTeacherLoginCard');
  var loggedSection = document.getElementById('portalTeacherLoggedInSection');
  if (loginCard) loginCard.style.display = 'block';
  if (loggedSection) loggedSection.style.display = 'none';
}


function switchPortalSubTab(subTabId) {
  appState.portalSubTab = subTabId;

  var btnAssignedToMe = document.getElementById('btnPortalSubTabAssignedToMe');
  var btnAssignedByMe = document.getElementById('btnPortalSubTabAssignedByMe');
  var btnInbox = document.getElementById('btnPortalSubTabInbox');

  var viewAssignedToMe = document.getElementById('portalSubViewAssignedToMe');
  var viewAssignedByMe = document.getElementById('portalSubViewAssignedByMe');
  var viewInbox = document.getElementById('portalSubViewInbox');

  if (btnAssignedToMe) btnAssignedToMe.className = (subTabId === 'assigned-to-me') ? 'btn btn-primary' : 'btn btn-outline-primary';
  if (btnAssignedByMe) btnAssignedByMe.className = (subTabId === 'assigned-by-me') ? 'btn btn-primary' : 'btn btn-outline-primary';
  if (btnInbox) btnInbox.className = (subTabId === 'inbox') ? 'btn btn-primary' : 'btn btn-outline-primary';

  if (viewAssignedToMe) viewAssignedToMe.style.display = (subTabId === 'assigned-to-me') ? 'block' : 'none';
  if (viewAssignedByMe) viewAssignedByMe.style.display = (subTabId === 'assigned-by-me') ? 'block' : 'none';
  if (viewInbox) viewInbox.style.display = (subTabId === 'inbox') ? 'block' : 'none';

  if (subTabId === 'assigned-by-me') {
    renderAssignerTasksTable(appState.assignerTasks || []);
  } else if (subTabId === 'inbox') {
    renderAssignerSubmissionsInbox(appState.assignerSubmissions || []);
  }
}

function checkAndShowAssignerNotifications(submissions, teacher) {
  if (!submissions || submissions.length === 0 || !teacher) return;
  var pendingSubs = submissions.filter(function(s) {
    return s.statusApproval === 'รอตรวจสอบ';
  });

  if (pendingSubs.length > 0) {
    appState.pendingNewSubmissionsAlert = pendingSubs;
    var activeModal = document.querySelector('.modal-overlay.show, .modal-overlay.active');
    if (activeModal && activeModal.id !== 'modalNewSubmissionsAlert') return;
    var seenKey = 'sita_seen_assigner_subs_' + String(teacher.empId || '');
    var sig = pendingSubs.map(function(s) { return s.submissionId || s.taskId; }).sort().join(',');
    try {
      if (sessionStorage.getItem(seenKey) === sig) return;
      sessionStorage.setItem(seenKey, sig);
    } catch (_e) {}
    renderAndOpenNewSubmissionsAlert(pendingSubs, teacher);
  }
}

function renderAndOpenNewSubmissionsAlert(newSubmissions, teacher) {
  var teacherName = teacher ? (teacher.fullName || (teacher.prefix + teacher.firstName + ' ' + teacher.lastName)) : 'คุณครู';
  var tNameEl = document.getElementById('newSubmissionsTeacherName');
  var sTextEl = document.getElementById('newSubmissionsSummaryText');
  var listEl = document.getElementById('newSubmissionsAlertList');

  if (tNameEl) tNameEl.innerText = 'สวัสดีคุณครูผู้มอบหมายงาน ' + teacherName;
  if (sTextEl) sTextEl.innerHTML = 'มีครูส่งผลงานเข้ามาในภาระงานที่คุณสร้างทั้งหมด <strong style="color:#1D4ED8; font-size:15px;">' + newSubmissions.length + ' รายการ</strong> (รอการตรวจและให้คำแนะนำ):';

  if (listEl) {
    var html = '';
    for (var i = 0; i < newSubmissions.length; i++) {
      var sub = newSubmissions[i];
      var safeSubId = escapeHtml(sub.submissionId);
      var safeTaskId = escapeHtml(sub.taskId);
      var safeTeacherName = escapeHtml(sub.teacherName);
      var safeNotes = escapeHtml(sub.notes || '-');
      var safeTaskTitle = escapeHtml(sub.taskTitle || sub.taskId);

      var fileBtn = renderFileLinks(sub.fileUrl, safeTaskTitle + ' - ' + safeTeacherName) + ' ';

      html += '<div style="background: #FFFFFF; border: 1.5px solid #BFDBFE; border-radius: 12px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">' +
        '<div style="flex: 1;">' +
          '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">' +
            '<strong style="color: #1E3A8A; font-size: 15px;">' + safeTaskTitle + '</strong>' +
            '<span class="badge" style="background:#EFF6FF; color:#1D4ED8; border:1px solid #DBEAFE; font-weight:700;"><i class="fa-solid fa-user-check"></i> ' + safeTeacherName + '</span>' +
          '</div>' +
          '<div style="font-size: 13px; color: #64748B; display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">' +
            '<span><i class="fa-solid fa-clock"></i> ส่งเมื่อ: <strong>' + formatThaiDate(sub.submissionDate, true) + '</strong></span>' +
            '<span><i class="fa-solid fa-comment-dots"></i> สรุป: ' + safeNotes + '</span>' +
          '</div>' +
        '</div>' +
        '<div style="display: flex; gap: 6px; flex-wrap: wrap;">' +
          fileBtn +
          '<button type="button" class="btn btn-primary btn-sm" onclick=\x27closeModal("modalNewSubmissionsAlert"); openReviewSubmissionModal("' + safeSubId + '", "' + escapeHtml(sub.statusApproval) + '", "' + escapeHtml(sub.evaluatorFeedback) + '")\x27>' +
            '<i class="fa-solid fa-clipboard-check"></i> ตรวจงานทันที' +
          '</button>' +
        '</div>' +
      '</div>';
    }
    listEl.innerHTML = html;
  }

  openModal('modalNewSubmissionsAlert');
}

function renderAssignerTasksTable(tasks) {
  var tbody = document.getElementById('portalAssignerTasksBody');
  if (!tbody) return;

  if (!tasks || tasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><i class="fa-solid fa-folder-open empty-state-icon"></i><p>ท่านยังไม่ได้สร้างภาระงานมอบหมายให้ผู้อื่น</p></td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var safeId = escapeHtml(t.taskId);
    var prog = Number(t.progress) || 0;

    var assigneeArr = Array.isArray(t.assigneeNames) ? t.assigneeNames : String(t.assigneeNames || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean);
    var taskHoverItems = escapeHtml(JSON.stringify([
      'รหัสงาน: ' + (t.taskId || '-'),
      'ผู้มอบหมาย: ' + (t.assignedBy || '-'),
      'กำหนดส่ง: ' + (t.dueDate || '-'),
      'ความคืบหน้า: ' + prog + '%',
      'ผู้รับมอบหมาย (' + assigneeArr.length + '):'
    ].concat(assigneeArr.slice(0, 40))));

    html += '<tr>' +
      '<td><strong>' + safeId + '</strong></td>' +
      '<td data-hover-title="' + escapeHtml(t.title || safeId) + '" data-hover-items="' + taskHoverItems + '" style="cursor:help;">' +
        '<div style="font-weight: 700; color: #1E3A8A;">' + escapeHtml(t.title) + '</div>' +
        '<small style="color: #64748B;"><i class="fa-solid fa-tag"></i> ' + escapeHtml(t.category) + ' | <span class="badge badge-priority-' + escapeHtml(t.priority) + '">' + escapeHtml(t.priority) + '</span></small>' +
      '</td>' +
      '<td>' + formatAssigneeDisplayHtml(t.assigneeNames, t.taskId) + '</td>' +
      '<td>' + formatThaiDate(t.dueDate) + '</td>' +
      '<td><span class="badge badge-status-' + escapeHtml(t.status) + '">' + escapeHtml(t.status) + '</span></td>' +
      '<td style="text-align: center; white-space: nowrap;">' +
        '<button type="button" class="btn btn-secondary btn-sm" title="ดูรายละเอียด" onclick=\x27openTaskDetails("' + safeId + '")\x27>' +
          '<i class="fa-solid fa-eye"></i>' +
        '<!-- Download button uses fa-file-zipper / fa-google-drive -->' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color: #2563EB;" title="โฟลเดอร์ผลงานบน Google Drive (เปิดดูงาน/ดาวน์โหลด ZIP รวม)" onclick=\x27downloadTaskSubmissionsZipById("' + safeId + '", this)\x27>' +
          '<i class="fa-brands fa-google-drive"></i>' +
        '</button> ' +
        '<button type="button" class="btn btn-secondary btn-sm" title="แก้ไขงาน" style="color: #2563EB;" onclick=\x27openEditTaskForm("' + safeId + '")\x27>' +
          '<i class="fa-solid fa-pen-to-square"></i>' +
        '</button> ' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color: #0284C7;" title="คำแนะนำและข้อคิดเห็นถึงผู้ปฏิบัติงาน" onclick=\x27openAssignerGuidanceModal("' + safeId + '")\x27>' +
          '<i class="fa-solid fa-comment-dots"></i>' +
        '</button> ' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color: #EF4444;" title="ลบงาน (เฉพาะผู้สร้าง)" onclick=\x27deleteTaskConfirm("' + safeId + '", this)\x27>' +
          '<i class="fa-solid fa-trash"></i>' +
        '</button>' +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
}

function openEditTaskForm(taskId) {
  var targetId = String(taskId || '').trim();
  var task = null;
  if (appState.assignerTasks && appState.assignerTasks.length > 0) {
    task = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }
  if (!task && appState.tasks && appState.tasks.length > 0) {
    task = appState.tasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }
  if (!task && appState.portalTasks && appState.portalTasks.length > 0) {
    task = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }

  if (!task) {
    showToast('ไม่พบข้อมูลภาระงานที่ต้องการแก้ไข', 'error');
    return;
  }

  // Assigner / Creator Permission Verification
  if (appState.loggedTeacher && appState.loggedTeacher.empId && task.assignedBy) {
    var loggedEmpId = format5DigitId(appState.loggedTeacher.empId);
    var loggedRawId = String(appState.loggedTeacher.empId);
    var byStr = String(task.assignedBy);
    var byNorm = byStr.replace(/\s+/g, '').toLowerCase();
    var nameNorm = (appState.loggedTeacher.fullName || '').replace(/\s+/g, '').toLowerCase();
    var fnNorm = (appState.loggedTeacher.firstName || '').replace(/\s+/g, '').toLowerCase();

    var isOwner = (loggedEmpId.toLowerCase() === 'admin') ||
                  (byStr === 'ผู้ดูแลระบบ') ||
                  (byStr.indexOf(loggedEmpId) !== -1) ||
                  (byStr.indexOf(loggedRawId) !== -1) ||
                  (nameNorm && byNorm.indexOf(nameNorm) !== -1) ||
                  (fnNorm && fnNorm.length >= 3 && byNorm.indexOf(fnNorm) !== -1);

    if (!isOwner) {
      showToast('ท่านไม่มีสิทธิ์แก้ไขภาระงานนี้: ภาระงานนี้สร้างโดย "' + task.assignedBy + '" (เฉพาะผู้สร้างงานเท่านั้นที่มีสิทธิ์แก้ไข)', 'error');
      return;
    }
  }

  // Switch to assign-task tab
  switchTab('assign-task');

  // Fill in form fields
  var editIdEl = document.getElementById('inputEditTaskId');
  var titleEl = document.getElementById('inputTaskTitle');
  var catEl = document.getElementById('selectTaskCategory');
  var prioEl = document.getElementById('selectTaskPriority');
  var deptEl = document.getElementById('selectTaskDepartment');
  var startEl = document.getElementById('inputStartDate');
  var dueEl = document.getElementById('inputDueDate');
  var descEl = document.getElementById('inputTaskDesc');
  var attachEl = document.getElementById('inputTaskAttachment');
  var submitBtn = document.getElementById('btnSubmitTask');

  if (editIdEl) editIdEl.value = task.taskId;
  if (titleEl) titleEl.value = task.title || '';
  if (catEl) catEl.value = task.category || 'งานสอน/วิชาการ';
  if (prioEl) prioEl.value = task.priority || 'ปกติ';
  if (deptEl) deptEl.value = task.department || '';
  if (descEl) descEl.value = task.description || '';
  if (attachEl) attachEl.value = task.attachments || '';

  if (startEl && task.startDate) {
    var sDate = new Date(task.startDate);
    if (!isNaN(sDate.getTime())) {
      startEl.value = formatToDDMMYYYY(sDate);
      if (startEl._flatpickr) startEl._flatpickr.setDate(sDate);
    }
  }
  if (dueEl && task.dueDate) {
    var dDate = new Date(task.dueDate);
    if (!isNaN(dDate.getTime())) {
      dueEl.value = formatToDDMMYYYY(dDate);
      if (dueEl._flatpickr) dueEl._flatpickr.setDate(dDate);
    }
  }
  updateDateDisplayBadges();

  // Pre-select Assigner in search box
  if (task.assignedBy) {
    var parts = task.assignedBy.split('-');
    var possibleId = parts[0].trim();
    if (possibleId) {
      selectAssignerTeacher(possibleId);
    }
  }

  // Pre-check Assigned Teachers
  var chks = document.querySelectorAll('input[name="assignedTeachers"]');
  if (chks.length === 0) {
    populateTeacherCheckboxes();
    chks = document.querySelectorAll('input[name="assignedTeachers"]');
  }

  // Clear any existing search/filter so all teachers are visible when pre-checking
  var searchInput = document.getElementById('searchTeacherAssign');
  if (searchInput) searchInput.value = '';
  var items = document.querySelectorAll('.teacher-chk-item');
  items.forEach(function(el) { el.style.display = 'flex'; });

  toggleSelectAllTeachers(false);
  if (task.assigneeIds) {
    var targetIds = String(task.assigneeIds).split(',').map(function(id) { return id.trim().toLowerCase(); });
    chks.forEach(function(chk) {
      var val = String(chk.value || '').trim().toLowerCase();
      var cleanVal = format5DigitId(val).toLowerCase();
      if (targetIds.indexOf(val) !== -1 || targetIds.indexOf(cleanVal) !== -1) {
        chk.checked = true;
      }
    });
    updateSelectedTeachersCount();
  }

  if (submitBtn) {
    submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกการแก้ไขภาระงาน (' + escapeHtml(task.taskId) + ')';
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast('โหลดข้อมูลภาระงาน ' + task.taskId + ' สำหรับแก้ไขเรียบร้อยแล้ว', 'info');
}

function renderAssignerSubmissionsInbox(submissions, shouldRebuildFilter) {
  var tbody = document.getElementById('portalAssignerInboxBody');
  if (!tbody) return;

  var taskFilterSelect = document.getElementById('selectInboxTaskFilter');
  if (taskFilterSelect && shouldRebuildFilter !== false) {
    var allSubs = appState.assignerSubmissions || submissions || [];
    var uniqueTasks = {};
    for (var u = 0; u < allSubs.length; u++) {
      var sItem = allSubs[u];
      if (sItem.taskId) {
        uniqueTasks[sItem.taskId] = sItem.taskTitle || sItem.taskId;
      }
    }

    var currentVal = taskFilterSelect.value;
    var opts = '<option value="">-- กรองดูทุกภาระงาน (' + allSubs.length + ' รายการ) --</option>';
    var taskIds = Object.keys(uniqueTasks);
    for (var k = 0; k < taskIds.length; k++) {
      var tid = taskIds[k];
      var tName = uniqueTasks[tid];
      var isSel = (tid === currentVal) ? 'selected' : '';
      opts += '<option value="' + escapeHtml(tid) + '" ' + isSel + '>' + escapeHtml(tName) + ' (' + escapeHtml(tid) + ')</option>';
    }
    taskFilterSelect.innerHTML = opts;
  }

  if (!submissions || submissions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fa-solid fa-inbox empty-state-icon" style="color: #10B981;"></i><p>ไม่มีผลงานที่รอการตรวจสอบในขณะนี้</p></td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < submissions.length; i++) {
    var sub = submissions[i];
    var safeSubId = escapeHtml(sub.submissionId);
    var safeTaskId = escapeHtml(sub.taskId);
    var safeTaskTitle = escapeHtml(sub.taskTitle || sub.taskId);
    var safeTeacher = escapeHtml(sub.teacherName);
    var safeEmpId = escapeHtml(sub.empId || '');
    var safeNotes = escapeHtml(sub.notes || '-');
    var status = sub.statusApproval || 'รอตรวจสอบ';

    var statusBadge = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A;">รอตรวจสอบ</span>';
    if (status === 'อนุมัติแล้ว' || status === 'เสร็จสมบูรณ์') {
      statusBadge = '<span class="badge" style="background:#ECFDF5; color:#059669; border:1px solid #A7F3D0;"><i class="fa-solid fa-circle-check"></i> อนุมัติแล้ว</span>';
    } else if (status === 'ต้องแก้ไข' || status === 'ขอให้ปรับปรุง') {
      statusBadge = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA;"><i class="fa-solid fa-triangle-exclamation"></i> ต้องแก้ไข</span>';
    }

    var fileLinkHtml = renderFileLinks(sub.fileUrl, safeTaskTitle + ' - ' + safeTeacher);

    html += '<tr>' +
      '<td><strong>' + safeSubId + '</strong></td>' +
      '<td>' +
        '<div style="font-weight: 700; color: #1E3A8A;">' + safeTaskTitle + '</div>' +
        '<small style="color: #64748B;">รหัสงาน: ' + safeTaskId + '</small>' +
      '</td>' +
      '<td><i class="fa-solid fa-user-check text-primary"></i> ' + safeTeacher + '</td>' +
      '<td>' + formatThaiDate(sub.submissionDate, true) + '</td>' +
      '<td>' + safeNotes + '</td>' +
      '<td>' + fileLinkHtml + '</td>' +
      '<td>' + statusBadge + '</td>' +
      '<td style="text-align: center; white-space: nowrap;">' +
        '<button type="button" class="btn btn-primary btn-sm" title="ตรวจงานและให้คำแนะนำ" onclick=\x27openReviewSubmissionModal("' + safeSubId + '", "' + escapeHtml(status) + '", "' + escapeHtml(sub.evaluatorFeedback || '') + '", "' + safeTaskId + '", "' + safeEmpId + '", "' + safeTeacher + '")\x27>' +
          '<i class="fa-solid fa-clipboard-check"></i> ตรวจงาน' +
        '</button> ' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color: #EF4444;" title="ลบผลงานนี้" onclick=\x27deleteSubmissionConfirm("' + safeSubId + '")\x27>' +
          '<i class="fa-solid fa-trash"></i>' +
        '</button>' +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
}

function filterAssignerInboxByTask() {
  var select = document.getElementById('selectInboxTaskFilter');
  var selectedTaskId = select ? (select.value || '').trim() : '';
  var allSubmissions = appState.assignerSubmissions || [];

  if (!selectedTaskId) {
    renderAssignerSubmissionsInbox(allSubmissions, false);
  } else {
    var filtered = allSubmissions.filter(function(s) {
      return String(s.taskId).trim() === selectedTaskId;
    });
    renderAssignerSubmissionsInbox(filtered, false);
  }
}

function renderLoggedInTeacherPortal() {
  var teacher = appState.loggedTeacher;
  if (!teacher) {
    renderTeacherLoginCard();
    return;
  }

  var loginCard = document.getElementById('portalTeacherLoginCard');
  var loggedSection = document.getElementById('portalTeacherLoggedInSection');
  if (loginCard) loginCard.style.display = 'none';
  if (loggedSection) loggedSection.style.display = 'block';

  // Fill Profile Data
  var nameEl = document.getElementById('portalProfileTeacherName');
  var idEl = document.getElementById('portalProfileTeacherId');
  var deptEl = document.getElementById('portalProfileTeacherDept');
  var posEl = document.getElementById('portalProfileTeacherPos');
  var phoneEl = document.getElementById('portalProfileTeacherPhone');

  if (nameEl) nameEl.innerText = teacher.fullName || (teacher.prefix + teacher.firstName + ' ' + teacher.lastName);
  if (idEl) idEl.innerText = teacher.empId || '-';
  if (deptEl) deptEl.innerText = teacher.department || 'ทั่วไป';
  if (posEl) posEl.innerText = teacher.position || 'ครู';
  if (phoneEl) phoneEl.innerText = teacher.phone || '-';

  appState._portalTasksLoaded = false;
  appState._portalSubmissionsLoaded = false;
  appState._assignerSubmissionsLoaded = false;
  appState._isInitialLoginPending = true;

  populateAssignerOptions();
  loadTeacherAssignedTasks(teacher.empId, true);
  fetchSubmissions(teacher.empId);

  // Fallback: If network takes more than 1.8s, trigger smart notifications safely with whatever is loaded
  setTimeout(function() {
    if (appState._isInitialLoginPending) {
      appState._isInitialLoginPending = false;
      checkAndShowSmartNotifications(appState.portalTasks || [], appState.loggedTeacher, appState.assignerSubmissions || []);
    }
  }, 1800);
}

function tryTriggerInitialLoginSmartNotifications() {
  if (appState._isInitialLoginPending && appState._portalTasksLoaded && appState._portalSubmissionsLoaded && appState._assignerSubmissionsLoaded) {
    appState._isInitialLoginPending = false;
    checkAndShowSmartNotifications(appState.portalTasks || [], appState.loggedTeacher, appState.assignerSubmissions || []);
  }
}

var KNOWN_EMP_ALIASES = {
  'FD010': ['00008', '8', '0008', 'FD10'],
  '00008': ['FD010', 'FD10'],
  '8': ['FD010', 'FD10'],
  '0008': ['FD010', 'FD10'],
  'FD10': ['00008', '8', '0008'],
  'SB019': ['00009', '9', '0009', 'SB19'],
  'SB19': ['00009', '9', '0009', 'SB019'],
  '00009': ['SB019', 'SB19'],
  '9': ['SB019', 'SB19'],
  '0009': ['SB019', 'SB19']
};

function cleanDriveViewUrl(url) {
  if (!url) return '';
  var s = String(url).trim();
  if (s.charAt(0) === '[') {
    try {
      var arr = JSON.parse(s);
      if (Array.isArray(arr) && arr.length > 0) {
        s = String(arr[0] || '').trim();
      }
    } catch (e) {
      s = s.replace(/^[\["\s']+|[\]"\s']+$/g, '');
    }
  } else {
    s = s.replace(/^["']+|["']+$/g, '');
  }

  var fileId = '';
  var m = s.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (m && m[1]) {
    fileId = m[1];
  } else {
    var m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (m2 && m2[1]) {
      fileId = m2[1];
    }
  }

  if (fileId) {
    return 'https://drive.google.com/file/d/' + fileId + '/view?usp=sharing';
  }

  return s;
}

function getEmpIdAliases(empId) {
  if (!empId && empId !== 0) return [];
  var s = String(empId).trim();
  var upper = s.toUpperCase();
  var aliases = [s];
  if (aliases.indexOf(upper) === -1) aliases.push(upper);
  var clean = format5DigitId(s);
  if (clean && aliases.indexOf(clean) === -1) aliases.push(clean);
  if (/^\d+$/.test(s)) {
    var rawNum = String(parseInt(s, 10));
    if (aliases.indexOf(rawNum) === -1) aliases.push(rawNum);
  }
  if (KNOWN_EMP_ALIASES[upper]) {
    KNOWN_EMP_ALIASES[upper].forEach(function(a) {
      if (aliases.indexOf(a) === -1) aliases.push(a);
    });
  }
  if (KNOWN_EMP_ALIASES[clean]) {
    KNOWN_EMP_ALIASES[clean].forEach(function(a) {
      if (aliases.indexOf(a) === -1) aliases.push(a);
    });
  }
  return aliases;
}

function format5DigitId(id) {
  if (!id && id !== 0) return '';
  var s = String(id).trim();
  if (s === '002') return '002';
  if (/^[a-z]{1,4}\d+$/i.test(s)) return s.toUpperCase();
  if (/^[0-9]+$/.test(s) && s.length < 5) {
    while (s.length < 5) s = '0' + s;
  }
  return s;
}

function isSameEmpId(id1, id2) {
  if (!id1 && id1 !== 0) return false;
  if (!id2 && id2 !== 0) return false;
  var s1 = String(id1).trim();
  var s2 = String(id2).trim();
  if (s1.toLowerCase() === s2.toLowerCase()) return true;

  // Known Alias Check (FD010 <-> 00008)
  var a1 = getEmpIdAliases(s1);
  var a2 = getEmpIdAliases(s2);
  for (var i = 0; i < a1.length; i++) {
    for (var j = 0; j < a2.length; j++) {
      if (a1[i].toLowerCase() === a2[j].toLowerCase()) return true;
    }
  }

  var f1 = format5DigitId(s1).toLowerCase();
  var f2 = format5DigitId(s2).toLowerCase();
  if (f1 === f2 || f1 === s2.toLowerCase() || s1.toLowerCase() === f2) return true;
  if (/^\d+$/.test(s1) && /^\d+$/.test(s2)) {
    if (parseInt(s1, 10) === parseInt(s2, 10)) return true;
  }
  return false;
}

function format10DigitPhone(phone) {
  if (!phone && phone !== 0) return '';
  var s = String(phone).replace(/[^0-9]/g, '');
  if (s.length === 9) {
    s = '0' + s;
  }
  return s;
}

/**
 * ตัดคำนำหน้านาม ช่องว่าง และอักขระพิเศษออก เพื่อเปรียบเทียบชื่อ-นามสกุลแบบบริสุทธิ์ 100%
 */
function normalizeThaiName(name) {
  if (!name && name !== 0) return '';
  var s = String(name).trim().toLowerCase();
  var prefixes = [
    'ว่าที่ร้อยตรีหญิง', 'ว่าที่ร้อยตรี', 'ว่าที่ ร.ต.หญิง', 'ว่าที่ ร.ต.', 'ว่าที่ร.ต.',
    'นางสาว', 'น.ส.', 'นส.', 'นาง', 'นาย',
    'ดร.', 'อาจารย์', 'อ.', 'ครู',
    'mr.', 'mrs.', 'ms.', 'miss', 'dr.'
  ];
  for (var i = 0; i < prefixes.length; i++) {
    var p = prefixes[i];
    if (s.indexOf(p) === 0) {
      s = s.substring(p.length).trim();
      break;
    }
  }
  s = s.replace(/\s+/g, '');
  s = s.replace(/[\.\-_,()]/g, '');
  return s;
}

function handleTeacherPortalLogin(e) {
  if (e) e.preventDefault();
  var btn = document.getElementById('btnLoginTeacher');

  try {
    var empIdRaw = (document.getElementById('loginEmpIdInput').value || '').trim();
    var phoneRaw = (document.getElementById('loginPhoneInput').value || '').trim();
    var isNumberInput = /^\d+$/.test(empIdRaw);
    var empId = isNumberInput ? format5DigitId(empIdRaw) : empIdRaw;
    var phone = format10DigitPhone(phoneRaw);
    var remember = document.getElementById('chkRememberLogin').checked;

    if (!empIdRaw) {
      showToast('กรุณาระบุรหัสประจำตัว หรือ ชื่อ-นามสกุลครู/บุคลากร', 'warning');
      return;
    }

    setButtonLoading(btn, true, null, 'กำลังเข้าสู่ระบบ...');
    showToast('กำลังตรวจสอบข้อมูลการเข้าสู่ระบบ...', 'info');

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler(function(res) {
          setButtonLoading(btn, false);
          if (res && res.success && res.teacher) {
            appState.loggedTeacher = res.teacher;
            if (remember) {
              try {
                var sessionPayload = Object.assign({}, res.teacher, { loginTimestamp: Date.now() });
                localStorage.setItem('sittabut_logged_teacher', JSON.stringify(sessionPayload));
              } catch (e) {}
            }
            showToast(res.message, 'success');
            renderLoggedInTeacherPortal();
          } else {
            showToast(res ? res.message : 'รหัสประจำตัว/ชื่อ-นามสกุล หรือเบอร์โทรศัพท์ไม่ถูกต้อง', 'error');
          }
        })
        .withFailureHandler(function(err) {
          setButtonLoading(btn, false);
          handleGasError(err);
        })
        .verifyTeacherLogin(empIdRaw, phone);
    } else {
      var normInputName = normalizeThaiName(empIdRaw);
      var match = (appState.teachers || []).find(function(t) {
        if (isSameEmpId(t.empId, empIdRaw)) return true;
        if (normInputName) {
          var nF = normalizeThaiName(t.fullName);
          var nC = normalizeThaiName((t.firstName || '') + (t.lastName || ''));
          if (nF === normInputName || nC === normInputName) return true;
          if (normInputName.length >= 4 && (nF.indexOf(normInputName) !== -1 || normInputName.indexOf(nF) !== -1)) return true;
        }
        return false;
      });
      
      setTimeout(function() {
        setButtonLoading(btn, false);
        if (match) {
          appState.loggedTeacher = match;
          if (remember) {
            try {
              var mockSessionPayload = Object.assign({}, match, { loginTimestamp: Date.now() });
              localStorage.setItem('sittabut_logged_teacher', JSON.stringify(mockSessionPayload));
            } catch (e) {}
          }
          showToast('เข้าสู่ระบบสำเร็จ (ยินดีต้อนรับ ' + match.fullName + ')', 'success');
          renderLoggedInTeacherPortal();
        } else {
          showToast('ไม่พบข้อมูล ' + empIdRaw + ' ในระบบ', 'error');
        }
      }, 500);
    }
  } catch (err) {
    setButtonLoading(btn, false);
    console.error('handleTeacherPortalLogin Error:', err);
  }
}

function logoutTeacherPortal() {
  appState.loggedTeacher = null;
  appState.portalTasks = [];
  try {
    localStorage.removeItem('sittabut_logged_teacher');
  } catch (e) {}

  var idInput = document.getElementById('loginEmpIdInput');
  var phoneInput = document.getElementById('loginPhoneInput');
  if (idInput) idInput.value = '';
  if (phoneInput) phoneInput.value = '';
  
  showToast('ออกจากระบบเรียบร้อยแล้ว', 'info');
  renderTeacherLoginCard();
}

function loadTeacherAssignedTasks(empId, isInitialLogin) {
  var tbody = document.getElementById('portalTeacherTasksBody');
  if (!tbody) return;

  if (!appState.portalTasks || appState.portalTasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><i class="fa-solid fa-spinner fa-spin empty-state-icon"></i><p>กำลังค้นหารายการภาระงานและกล่องตรวจผลงาน...</p></td></tr>';
  }

  var teacher = appState.loggedTeacher;
  var teacherName = teacher ? (teacher.fullName || ((teacher.prefix || '') + (teacher.firstName || '') + ' ' + (teacher.lastName || ''))) : '';

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    // 1. Fetch Tasks Assigned TO this Teacher
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          appState.portalTasks = res.data || [];
          appState._portalTasksLoaded = true;
          updatePersonalKpi(res.data || []);
          filterPortalTasksByTab();
          var countEl = document.getElementById('countSubTabAssignedToMe');
          if (countEl) countEl.innerText = (res.data || []).length;

          // Real-time Guidance Notification Check (แสดงเฉพาะเมื่อไม่ใช่รอบล็อกอินแรกเริ่ม เพื่อไม่ให้เปิดป๊อปอัปทับซ้อน)
          if (!isInitialLogin) {
            checkAndShowGuidanceNotifications(res.data || [], appState.loggedTeacher);
          }

          if (isInitialLogin) {
            tryTriggerInitialLoginSmartNotifications();
          }
        } else {
          appState.portalTasks = [];
          appState._portalTasksLoaded = true;
          updatePersonalKpi([]);
          renderPortalTeacherTasks([]);
          if (isInitialLogin) {
            tryTriggerInitialLoginSmartNotifications();
          }
        }
      })
      .withFailureHandler(function(err) {
        handleGasError(err);
        appState.portalTasks = [];
        appState._portalTasksLoaded = true;
        updatePersonalKpi([]);
        renderPortalTeacherTasks([]);
        if (isInitialLogin) {
          tryTriggerInitialLoginSmartNotifications();
        }
      })
      .getTasks({ teacherId: empId, teacherName: teacherName, limit: 500 });

    // 2. Fetch Tasks Created/Assigned BY this Teacher (Assigner Workspace)
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          appState.assignerTasks = res.data || [];
          renderAssignerTasksTable(res.data || []);
          var countEl = document.getElementById('countSubTabAssignedByMe');
          if (countEl) countEl.innerText = (res.data || []).length;
        } else {
          appState.assignerTasks = [];
          renderAssignerTasksTable([]);
        }
      })
      .withFailureHandler(function(err) {
        console.warn('Cannot load assigner tasks:', err);
        appState.assignerTasks = [];
        renderAssignerTasksTable([]);
      })
      .getTasks({ assignerId: empId, assignerName: teacherName, limit: 500 });

    // 3. Fetch Submissions Inbox for Tasks Created BY this Teacher
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          appState.assignerSubmissions = res.data || [];
          appState._assignerSubmissionsLoaded = true;
          renderAssignerSubmissionsInbox(res.data || []);
          
          var pendingCount = (res.data || []).filter(function(s) { return s.statusApproval === 'รอตรวจสอบ'; }).length;
          var inboxBadge = document.getElementById('countSubTabInbox');
          if (inboxBadge) inboxBadge.innerText = pendingCount > 0 ? pendingCount : (res.data || []).length;

          if (isInitialLogin) {
            tryTriggerInitialLoginSmartNotifications();
          } else {
            checkAndShowAssignerNotifications(res.data || [], appState.loggedTeacher);
          }
        } else {
          appState.assignerSubmissions = [];
          appState._assignerSubmissionsLoaded = true;
          renderAssignerSubmissionsInbox([]);
          if (isInitialLogin) {
            tryTriggerInitialLoginSmartNotifications();
          }
        }
      })
      .withFailureHandler(function(err) {
        console.warn('Cannot load assigner submissions:', err);
        appState.assignerSubmissions = [];
        appState._assignerSubmissionsLoaded = true;
        renderAssignerSubmissionsInbox([]);
        if (isInitialLogin) {
          tryTriggerInitialLoginSmartNotifications();
        }
      })
      .getSubmissions(null, empId, null, teacherName);

  } else {
    appState.portalTasks = [];
    appState.assignerTasks = [];
    appState.assignerSubmissions = [];
    updatePersonalKpi([]);
    renderPortalTeacherTasks([]);
    renderAssignerTasksTable([]);
    renderAssignerSubmissionsInbox([]);
  }
}

/**
 * ตรวจสอบอย่างละเอียดว่าครูคนดังกล่าวได้ส่งงานสำหรับภาระงานนี้แล้วหรือไม่
 * รองรับทั้งกรณีงานเดี่ยวและงานที่มีผู้รับมอบหมายหลายคน (Multi-Assignee)
 * หากผู้มอบหมายสั่ง 'ต้องแก้ไข' หรือ 'ขอให้ปรับปรุง' จะถือว่ายังต้องส่งงานใหม่ (return false)
 */
function hasTeacherSubmittedTask(task, teacher) {
  if (!task) return false;

  // 1. ตรวจสอบสถานะคำสั่งแก้ไข หากสั่งให้แก้ไข ถือว่ายังต้องส่งงานใหม่
  var st = String(task.status || '').trim();
  if (st === 'ต้องแก้ไข' || st === 'ขอให้ปรับปรุง') return false;

  // 2. ถ้า Backend ได้ระบุ flag hasSubmitted สำหรับครูคนนี้ไว้แล้ว
  if (task.hasSubmitted === true) return true;

  // 3. ตรวจสอบสถานะงานโดยตรง
  if (st === 'ส่งงานแล้ว' || st === 'เสร็จสมบูรณ์' || st === 'อนุมัติแล้ว') return true;

  // 4. ตรวจสอบจากประวัติการส่งงานใน Client-side State (appState.submissions & appState.portalSubmissions)
  var curTeacher = teacher || (typeof appState !== 'undefined' ? appState.loggedTeacher : null);
  var allSubs = [];
  if (typeof appState !== 'undefined') {
    if (Array.isArray(appState.submissions)) allSubs = allSubs.concat(appState.submissions);
    if (Array.isArray(appState.portalSubmissions)) allSubs = allSubs.concat(appState.portalSubmissions);
  }

  if (allSubs.length > 0 && curTeacher) {
    var tEmpId = curTeacher.empId ? String(curTeacher.empId).trim() : '';
    var tName = curTeacher.fullName || ((curTeacher.prefix || '') + (curTeacher.firstName || '') + ' ' + (curTeacher.lastName || '')) || '';
    var normTName = typeof normalizeThaiName === 'function' ? normalizeThaiName(tName) : tName.replace(/\s+/g, '').toLowerCase();
    var tTaskId = String(task.taskId || '').trim().toLowerCase();
    var tTaskTitle = String(task.title || '').trim().toLowerCase();

    for (var s = 0; s < allSubs.length; s++) {
      var sub = allSubs[s];
      var sTaskId = String(sub.taskId || '').trim().toLowerCase();
      var sTaskTitle = String(sub.taskTitle || sub.title || '').trim().toLowerCase();

      var taskMatch = (tTaskId && sTaskId && tTaskId === sTaskId);
      if (!taskMatch && tTaskTitle && sTaskTitle && tTaskTitle === sTaskTitle) {
        taskMatch = true;
      }

      if (taskMatch) {
        var sEmpId = String(sub.empId || '').trim();
        var sName = String(sub.teacherName || '');
        var normSName = typeof normalizeThaiName === 'function' ? normalizeThaiName(sName) : sName.replace(/\s+/g, '').toLowerCase();

        var idMatch = false;
        if (tEmpId && sEmpId) {
          if (typeof isSameEmpId === 'function') {
            idMatch = isSameEmpId(tEmpId, sEmpId);
          } else {
            idMatch = (tEmpId.toLowerCase() === sEmpId.toLowerCase());
          }
        }

        var nameMatch = false;
        if (normTName && normSName) {
          nameMatch = (normSName === normTName || (normTName.length >= 4 && (normSName.indexOf(normTName) !== -1 || normTName.indexOf(normSName) !== -1)));
        }

        if (idMatch || nameMatch) {
          var apprv = String(sub.statusApproval || '').trim();
          if (apprv === 'ต้องแก้ไข' || apprv === 'ขอให้ปรับปรุง') {
            return false;
          }
          return true;
        }
      }
    }
  }

  return false;
}
window.hasTeacherSubmittedTask = hasTeacherSubmittedTask;

function checkAndShowGuidanceNotifications(tasks, teacher) {
  if (appState._isInitialLoginPending) return; // Unified Login Hub handles initial notifications
  if (!tasks || tasks.length === 0 || !teacher || !teacher.empId) return;
  var activeModal = document.querySelector('.modal-overlay.show');
  if (activeModal) return;

  // RC2 Fix: use in-memory seenMap (reset per session) instead of localStorage
  // เดิม localStorage ทำให้ครูไม่เห็น guidance ใหม่จากผู้มอบหมายหลัง dismiss ครั้งแรก
  if (!appState._seenGuidanceMap) appState._seenGuidanceMap = {};
  var seenMap = appState._seenGuidanceMap;

  var newGuidanceTasks = [];
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    // งานที่หมดเวลาส่ง ไม่ต้องแสดงขึ้นมาใน Smart Notifications จนกว่าจะมีการขยายเวลา
    if (isTaskOverdueFrontend(t.dueDate) && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'ส่งงานแล้ว') {
      continue;
    }
    // งานที่ส่งงานแล้วหรือเสร็จสมบูรณ์แล้ว ไม่ต้อง pop-up แจ้งเตือน ยกเว้นกรณีที่ผู้มอบหมายสั่งให้ 'ต้องแก้ไข'
    var isSubmitted = (t.status === 'ส่งงานแล้ว' || t.status === 'เสร็จสมบูรณ์' || t.status === 'อนุมัติแล้ว' || hasTeacherSubmittedTask(t, teacher));
    if (isSubmitted && t.status !== 'ต้องแก้ไข' && t.status !== 'ขอให้ปรับปรุง') {
      continue;
    }
    var guidanceText = (t.feedback || t.guidance || '').trim();
    if (guidanceText && !/^\d+(\.\d+)?%?$/.test(guidanceText)) {
      if (!seenMap[t.taskId] || seenMap[t.taskId] !== guidanceText) {
        newGuidanceTasks.push(t);
      }
    }
  }

  if (newGuidanceTasks.length > 0) {
    renderAndOpenNewTasksAlert(newGuidanceTasks, teacher, 0);
  }
}

function checkAndShowSmartNotifications(tasks, teacher, optAssignerSubs) {
  if (!teacher) return;
  tasks = tasks || [];
  var assignerSubs = optAssignerSubs || appState.assignerSubmissions || [];

  var now = new Date();
  now.setHours(0, 0, 0, 0);

  var urgentTasks = [];
  var notifyTasks = [];

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];

    // สถานะ: หมดเวลาส่ง -> ไม่ต้องแสดงขึ้นมาในศูนย์แจ้งเตือนภาระงานและคำแนะนำ (Smart Notifications)
    // จนกว่าครูผู้มอบหมายงานจะทำการขยายเวลา จึงจะกลับมาแสดงอีกครั้ง
    var isOverdue = isTaskOverdueFrontend(t.dueDate);
    if (isOverdue && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'ส่งงานแล้ว') {
      continue;
    }

    var isSubmitted = hasTeacherSubmittedTask(t, teacher);

    var rawG = String(t.feedback || t.guidance || '').trim();
    var hasGuidance = rawG && !/^\d+(\.\d+)?%?$/.test(rawG);

    // แจ้งเตือนเฉพาะงานที่ยังไม่เสร็จ (รอดำเนินการ / กำลังดำเนินการ) หรืองานที่ส่งแล้วแต่สั่ง 'ต้องแก้ไข'
    // หรืองานที่มีคำแนะนำใหม่จากผู้มอบหมายงาน (ยกเว้นงานที่ส่งแล้วหรือเสร็จแล้วที่ไม่มีคำสั่งให้แก้ไข)
    var isIncomplete = (!isSubmitted && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'อนุมัติแล้ว' && t.status !== 'ส่งงานแล้ว');
    var isRevisionRequired = (t.status === 'ต้องแก้ไข' || t.status === 'ขอให้ปรับปรุง');
    if (isIncomplete || isRevisionRequired || (hasGuidance && !isSubmitted && t.status !== 'ส่งงานแล้ว' && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'อนุมัติแล้ว')) {
      notifyTasks.push(t);
    }

    //  Deadline urgency: แจ้งเตือนภาระงานใกล้ถึงกำหนดส่ง (0 - 3 วันก่อนครบกำหนด)
    // เงื่อนไขสำคัญ: ถ้าผู้ส่งงานคนนั้นส่งงานนั้นแล้ว (isSubmitted) ไม่ต้องแจ้งเตือนภาระงานใกล้กำหนดส่งงานนั้นแล้ว
    if (!isSubmitted && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'อนุมัติแล้ว' && t.status !== 'ส่งงานแล้ว' && !isOverdue && t.dueDate) {
      var diffDays = getTaskDueDiffDays(t.dueDate);
      if (diffDays !== null && diffDays >= 0 && diffDays <= 3) {
        urgentTasks.push({
          task: t,
          diffDays: diffDays
        });
      }
    }
  }

  // ผู้มอบหมายงาน: ผลงานที่ส่งเข้ามาใหม่ รอการตรวจสอบ
  var pendingSubs = [];
  if (assignerSubs && assignerSubs.length > 0) {
    pendingSubs = assignerSubs.filter(function(s) {
      return s.statusApproval === 'รอตรวจสอบ';
    });
  }

  appState.pendingUrgentTasksAlert = urgentTasks;
  appState.pendingNewSubmissionsAlert = pendingSubs;

  // รวมทุกการแจ้งเตือนไว้ในศูนย์แจ้งเตือนเดียว (Unified Smart Hub) 0 Pop-up ซ้อนทับ!
  if (notifyTasks.length > 0 || pendingSubs.length > 0 || urgentTasks.length > 0) {
    renderAndOpenNewTasksAlert(notifyTasks, teacher, urgentTasks, pendingSubs);
  }
}

function handleDismissNewTasksAlert() {
  closeModal('modalNewTasksAlert');
  var teacher = appState.loggedTeacher;
  if (teacher && teacher.empId && appState.portalTasks) {
    // RC2 Fix: update in-memory seenMap (matches the fix in checkAndShowGuidanceNotifications)
    if (!appState._seenGuidanceMap) appState._seenGuidanceMap = {};
    (appState.portalTasks || []).forEach(function(t) {
      var g = (t.feedback || t.guidance || '').trim();
      if (g && !/^\d+(\.\d+)?%?$/.test(g)) appState._seenGuidanceMap[t.taskId] = g;
    });
  }
  // ไม่ต้องเปิด modalDeadlineAlertPopup ซ้อนทับ เพราะรวมข้อมูลทุกอย่างไว้ใน Unified Hub ครบถ้วนแล้ว
}

var handleDismissGuidanceAlert = handleDismissNewTasksAlert;

function renderAndOpenNewTasksAlert(newTasks, teacher, urgentTasksOrCount, optPendingSubs) {
  var teacherName = teacher ? (teacher.fullName || (teacher.prefix + teacher.firstName + ' ' + teacher.lastName)) : 'คุณครู';
  var tNameEl = document.getElementById('newTasksTeacherName');
  var sTextEl = document.getElementById('newTasksSummaryText');
  var listEl = document.getElementById('newTasksAlertList');

  newTasks = newTasks || [];
  var urgentTasks = Array.isArray(urgentTasksOrCount) ? urgentTasksOrCount : (appState.pendingUrgentTasksAlert || []);
  var urgentCount = Array.isArray(urgentTasksOrCount) ? urgentTasksOrCount.length : (Number(urgentTasksOrCount) || 0);
  var pendingSubs = Array.isArray(optPendingSubs) ? optPendingSubs : (appState.pendingNewSubmissionsAlert || []);

  if (tNameEl) tNameEl.innerText = 'สวัสดีคุณครู ' + teacherName;

  var summaryParts = [];
  if (pendingSubs.length > 0) {
    summaryParts.push('มีผลงานรอตรวจ <strong style="color:#1D4ED8; font-size:14.5px;">' + pendingSubs.length + ' รายการ</strong>');
  }
  if (newTasks.length > 0) {
    summaryParts.push('ภาระงานที่ต้องดำเนินการ <strong style="color:#0284C7; font-size:14.5px;">' + newTasks.length + ' รายการ</strong>');
  }
  if (urgentCount > 0) {
    summaryParts.push('งานใกล้ครบกำหนดส่ง <strong style="color:#DC2626; font-size:14.5px;">' + urgentCount + ' รายการ</strong>');
  }

  if (sTextEl) {
    if (summaryParts.length > 0) {
      sTextEl.innerHTML = 'ศูนย์รวมการแจ้งเตือน: ' + summaryParts.join(' | ') + ' ดังนี้:';
    } else {
      sTextEl.innerHTML = 'ยินดีต้อนรับเข้าสู่ระบบมอบหมายงานโรงเรียนสีตบุตรบำรุง';
    }
  }

  if (listEl) {
    var html = '';

    // =========================================================================
    // SECTION 1: สำหรับบทบาทผู้มอบหมายงาน (ผลงานที่ส่งเข้ามาใหม่ รอการตรวจสอบ)
    // =========================================================================
    if (pendingSubs.length > 0) {
      html += '<div style="background: #F0F9FF; border: 1.5px solid #0284C7; border-radius: 14px; padding: 14px 16px; margin-bottom: 8px;">' +
        '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 6px;">' +
          '<div style="font-weight: 800; color: #0369A1; font-size: 14px; display: flex; align-items: center; gap: 8px;">' +
            '<i class="fa-solid fa-inbox text-primary"></i> ผลงานที่ส่งเข้ามาใหม่ รอคุณครูตรวจประเมิน (' + pendingSubs.length + ' รายการ)' +
          '</div>' +
          '<span class="badge" style="background: #E0F2FE; color: #0369A1; font-weight: 700; font-size: 11px;">บทบาท: ผู้มอบหมายงาน</span>' +
        '</div>' +
        '<div style="display: flex; flex-direction: column; gap: 10px;">';

      for (var sIdx = 0; sIdx < pendingSubs.length; sIdx++) {
        var sub = pendingSubs[sIdx];
        var safeSubId = escapeHtml(sub.submissionId);
        var safeTaskId = escapeHtml(sub.taskId);
        var safeTeacherName = escapeHtml(sub.teacherName);
        var safeNotes = escapeHtml(sub.notes || '-');
        var safeTaskTitle = escapeHtml(sub.taskTitle || sub.taskId);
        var fileBtn = renderFileLinks(sub.fileUrl, safeTaskTitle + ' - ' + safeTeacherName) + ' ';

        html += '<div style="background: #FFFFFF; border: 1px solid #BAE6FD; border-radius: 10px; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">' +
          '<div style="flex: 1; min-width: 220px;">' +
            '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">' +
              '<strong style="color: #0C4A6E; font-size: 14px;">' + safeTaskTitle + '</strong>' +
              '<span class="badge" style="background:#EFF6FF; color:#1D4ED8; border:1px solid #DBEAFE; font-weight:700;"><i class="fa-solid fa-user-check"></i> ' + safeTeacherName + '</span>' +
            '</div>' +
            '<div style="font-size: 12.5px; color: #64748B; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">' +
              '<span><i class="fa-solid fa-clock"></i> ส่งเมื่อ: <strong>' + formatThaiDate(sub.submissionDate, true) + '</strong></span>' +
              '<span><i class="fa-solid fa-comment-dots"></i> บันทึก: ' + safeNotes + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">' +
            fileBtn +
            '<button type="button" class="btn btn-primary btn-sm" onclick=\x27closeModal("modalNewTasksAlert"); openReviewSubmissionModal("' + safeSubId + '", "' + escapeHtml(sub.statusApproval) + '", "' + escapeHtml(sub.evaluatorFeedback) + '")\x27>' +
              '<i class="fa-solid fa-clipboard-check"></i> ตรวจงานทันที' +
            '</button>' +
          '</div>' +
        '</div>';
      }

      html += '</div></div>';
    }

    // =========================================================================
    // SECTION 2: ภาระงานใกล้ถึงกำหนดส่ง (Urgent Deadlines ภายใน 3 วัน)
    // =========================================================================
    if (urgentTasks && urgentTasks.length > 0) {
      html += '<div style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: 14px; padding: 14px 16px; margin-bottom: 8px;">' +
        '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 6px;">' +
          '<div style="font-weight: 800; color: #92400E; font-size: 14px; display: flex; align-items: center; gap: 8px;">' +
            '<i class="fa-solid fa-triangle-exclamation text-warning"></i> ภาระงานใกล้ถึงกำหนดส่ง (ภายใน 3 วัน) (' + urgentTasks.length + ' รายการ)' +
          '</div>' +
          '<span class="badge" style="background: #FEF3C7; color: #92400E; font-weight: 700; font-size: 11px;">เร่งรัดดำเนินการ</span>' +
        '</div>' +
        '<div style="display: flex; flex-direction: column; gap: 10px;">';

      for (var uIdx = 0; uIdx < urgentTasks.length; uIdx++) {
        var uItem = urgentTasks[uIdx];
        var uTask = uItem.task || uItem;
        var diff = (uItem.diffDays !== undefined) ? uItem.diffDays : getTaskDueDiffDays(uTask.dueDate);
        var uSafeTaskId = escapeHtml(uTask.taskId);

        var urgencyText = 'เหลือเวลา ' + diff + ' วัน';
        if (diff === 0) urgencyText = 'ครบกำหนดส่งวันนี้!';
        else if (diff === 1) urgencyText = 'เหลือเวลาส่งพรุ่งนี้!';

        html += '<div style="background: #FFFFFF; border: 1px solid #FDE68A; border-radius: 10px; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">' +
          '<div style="flex: 1; min-width: 220px;">' +
            '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">' +
              '<strong style="color: #78350F; font-size: 14px;">' + escapeHtml(uTask.title) + '</strong>' +
              '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700;"><i class="fa-solid fa-clock"></i> ' + urgencyText + '</span>' +
            '</div>' +
            '<div style="font-size: 12.5px; color: #64748B; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">' +
              '<span><i class="fa-solid fa-calendar-day"></i> กำหนดส่ง: <strong style="color:#DC2626;">' + formatThaiDate(uTask.dueDate) + '</strong></span>' +
              '<span><i class="fa-solid fa-user-tie"></i> มอบหมายโดย: ' + escapeHtml(uTask.assignedBy || 'ผู้ดูแลระบบ') + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">' +
            '<button type="button" class="btn btn-warning btn-sm" onclick=\x27closeModal("modalNewTasksAlert"); openSubmitWorkDialog("' + uSafeTaskId + '")\x27 style="font-weight: 700;">' +
              '<i class="fa-solid fa-cloud-arrow-up"></i> ส่งงานด่วน' +
            '</button>' +
          '</div>' +
        '</div>';
      }

      html += '</div></div>';
    }

    // =========================================================================
    // SECTION 3: ภาระงานที่ต้องส่ง / คำแนะนำ (สำหรับบทบาทผู้รับมอบหมายงาน)
    // =========================================================================
    if (newTasks.length > 0) {
      if (pendingSubs.length > 0 || (urgentTasks && urgentTasks.length > 0)) {
        html += '<div style="font-weight: 800; color: #1E3A8A; font-size: 14px; margin: 10px 0 6px 2px; display: flex; align-items: center; gap: 8px;">' +
          '<i class="fa-solid fa-list-check text-primary"></i> ภาระงานและคำแนะนำที่คุณครูต้องดำเนินการ (' + newTasks.length + ' รายการ)' +
        '</div>';
      }

      var priorityOrder = { 'ด่วนที่สุด': 1, 'ด่วนมาก': 2, 'ด่วน': 3, 'ปกติ': 4 };
      newTasks.sort(function(a, b) { return (priorityOrder[a.priority] || 9) - (priorityOrder[b.priority] || 9); });

      for (var j = 0; j < newTasks.length; j++) {
        var nt = newTasks[j];
        var safeTaskId = escapeHtml(nt.taskId);
        var isSubmitted = (nt.status === 'ส่งงานแล้ว' || nt.status === 'เสร็จสมบูรณ์' || nt.status === 'อนุมัติแล้ว' || hasTeacherSubmittedTask(nt, teacher));
        var cardClass = isSubmitted ? 'card-status-submitted' : ('card-priority-' + escapeHtml(nt.priority));

        var priorityIcon = 'fa-circle-check';
        if (nt.priority === 'ด่วนที่สุด') priorityIcon = 'fa-fire';
        else if (nt.priority === 'ด่วนมาก') priorityIcon = 'fa-bolt';
        else if (nt.priority === 'ด่วน') priorityIcon = 'fa-clock-rotate-left';

        var pdfBtnHtml = '';
        if (nt.attachments) {
          pdfBtnHtml = '<button type="button" class="btn btn-outline-primary btn-sm" title="เปิดดูเอกสารคำสั่ง" onclick=\x27closeModal("modalNewTasksAlert"); openPdfViewer("' + escapeHtml(nt.attachments) + '", "' + escapeHtml(nt.title) + '")\x27>' +
            '<i class="fa-solid fa-file-pdf"></i> คำสั่ง' +
          '</button> ';
        }

        var guidanceHtml = '';
        var gText = String(nt.feedback || nt.guidance || '').trim();
        if (gText && !/^\d+(\.\d+)?%?$/.test(gText)) {
          guidanceHtml = '<div style="background: #F0FDF4; border: 1.5px solid #86EFAC; border-radius: 10px; padding: 10px 14px; margin-top: 10px; color: #14532D; font-size: 13.5px; line-height: 1.5;">' +
            '<div style="font-weight: 700; color: #166534; font-size: 12.5px; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">' +
              '<i class="fa-solid fa-comment-dots text-success"></i> คำแนะนำจากผู้มอบหมายงาน (' + escapeHtml(nt.assignedBy || 'ผู้มอบหมายงาน') + '):' +
            '</div>' +
            '<div style="white-space: pre-line; padding-left: 18px; font-weight: 500;">' + escapeHtml(gText) + '</div>' +
          '</div>';
        }

        var statusBadgeHtml = '';
        if (isSubmitted && nt.status !== 'เสร็จสมบูรณ์' && nt.status !== 'อนุมัติแล้ว') {
          statusBadgeHtml = '<span class="badge badge-status-ส่งงานแล้ว"><i class="fa-solid fa-circle-check text-success"></i> ส่งงานแล้ว</span>';
        } else if (isTaskOverdueFrontend(nt.dueDate) && !isSubmitted) {
          statusBadgeHtml = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700;"><i class="fa-solid fa-clock"></i> หมดเวลาส่ง</span>';
        } else if (nt.status === 'ส่งงานแล้ว') {
          statusBadgeHtml = '<span class="badge badge-status-ส่งงานแล้ว"><i class="fa-solid fa-circle-check text-success"></i> ส่งงานแล้ว</span>';
        } else if (nt.status === 'เสร็จสมบูรณ์' || nt.status === 'อนุมัติแล้ว') {
          statusBadgeHtml = '<span class="badge badge-status-เสร็จสมบูรณ์"><i class="fa-solid fa-circle-check text-success"></i> ' + escapeHtml(nt.status) + '</span>';
        } else if (nt.status) {
          statusBadgeHtml = '<span class="badge badge-status-' + escapeHtml(nt.status) + '">' + escapeHtml(nt.status) + '</span>';
        }

        var dueDateInfoHtml = '';
        if (isSubmitted) {
          dueDateInfoHtml = '<span><i class="fa-solid fa-calendar-check text-success"></i> กำหนดส่ง: <strong style="color: #059669;">' + formatThaiDate(nt.dueDate) + ' (ส่งงานเรียบร้อย)</strong></span>';
        } else if (isTaskOverdueFrontend(nt.dueDate)) {
          dueDateInfoHtml = '<span><i class="fa-solid fa-clock text-danger"></i> สถานะ: <strong style="color: #DC2626;">หมดเวลาส่ง</strong> (' + formatThaiDate(nt.dueDate) + ')</span>';
        } else {
          dueDateInfoHtml = '<span><i class="fa-solid fa-calendar-day"></i> กำหนดส่ง: <strong style="color: #DC2626;">' + formatThaiDate(nt.dueDate) + '</strong></span>';
        }

        var actionBtnHtml = '';
        if (isTaskOverdueFrontend(nt.dueDate) && !isSubmitted) {
          actionBtnHtml = '<button type="button" class="btn btn-secondary btn-sm" style="background: #64748B; border-color: #64748B; color: #FFF; cursor: pointer;" onclick=\x27showOverdueLockPopup("' + safeTaskId + '")\x27 title="ภาระงานนี้เลยกำหนดส่งแล้ว (คลิกเพื่อดูรายละเอียดและวิธีปลดล็อค)"><i class="fa-solid fa-lock"></i> ปิดรับส่งงาน (เกินกำหนด)</button>';
        } else if (isSubmitted && nt.status !== 'เสร็จสมบูรณ์' && nt.status !== 'อนุมัติแล้ว') {
          actionBtnHtml = '<button type="button" class="btn btn-outline-success btn-sm" style="font-weight: 700; border-color: #10B981; color: #047857; background: #ECFDF5;" onclick=\x27closeModal("modalNewTasksAlert"); openSubmitWorkDialog("' + safeTaskId + '")\x27 title="ส่งงานแล้ว - คลิกเพื่อส่งงานเพิ่มเติมหรือแก้ไข">' +
            '<i class="fa-solid fa-circle-check text-success"></i> ส่งแล้ว (ส่งเพิ่ม/แก้ไข)' +
          '</button>';
        } else if (nt.status === 'ส่งงานแล้ว') {
          actionBtnHtml = '<button type="button" class="btn btn-outline-success btn-sm" style="font-weight: 700; border-color: #10B981; color: #047857; background: #ECFDF5;" onclick=\x27closeModal("modalNewTasksAlert"); openSubmitWorkDialog("' + safeTaskId + '")\x27 title="ส่งงานแล้ว - คลิกเพื่อส่งงานเพิ่มเติมหรือแก้ไข">' +
            '<i class="fa-solid fa-circle-check text-success"></i> ส่งแล้ว (ส่งเพิ่ม/แก้ไข)' +
          '</button>';
        } else if (nt.status === 'เสร็จสมบูรณ์' || nt.status === 'อนุมัติแล้ว') {
          actionBtnHtml = '<button type="button" class="btn btn-success btn-sm" disabled style="opacity: 0.9; font-weight: 700; background: #059669; border-color: #059669; color: #FFF;">' +
            '<i class="fa-solid fa-circle-check"></i> เสร็จสมบูรณ์' +
          '</button>';
        } else {
          actionBtnHtml = '<button type="button" class="btn btn-primary btn-sm" onclick=\x27closeModal("modalNewTasksAlert"); openSubmitWorkDialog("' + safeTaskId + '")\x27>' +
            '<i class="fa-solid fa-cloud-arrow-up"></i> ส่งงาน' +
          '</button>';
        }

        html += '<div class="' + cardClass + '" style="border-radius: 12px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">' +
          '<div style="flex: 1;">' +
            '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">' +
              '<strong style="color: #1E3A8A; font-size: 15px;">' + escapeHtml(nt.title) + '</strong>' +
              '<span class="badge badge-priority-' + escapeHtml(nt.priority) + '">' +
                '<i class="fa-solid ' + priorityIcon + '"></i> ' + escapeHtml(nt.priority) +
              '</span>' +
              statusBadgeHtml +
            '</div>' +
            '<div style="font-size: 13px; color: #64748B; display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">' +
              '<span><i class="fa-solid fa-tag"></i> ' + escapeHtml(nt.category) + '</span>' +
              '<span><i class="fa-solid fa-user-tie"></i> มอบหมายโดย: <strong>' + escapeHtml(nt.assignedBy || 'ผู้ดูแลระบบ') + '</strong></span>' +
              dueDateInfoHtml +
            '</div>' +
            guidanceHtml +
          '</div>' +
          '<div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: flex-start;">' +
            '<button type="button" class="btn btn-secondary btn-sm" title="ดูรายละเอียด" onclick=\x27closeModal("modalNewTasksAlert"); openTaskDetails("' + safeTaskId + '")\x27>' +
              '<i class="fa-solid fa-eye"></i> รายละเอียด' +
            '</button> ' +
            pdfBtnHtml +
            actionBtnHtml +
          '</div>' +
        '</div>';
      }
    }

    listEl.innerHTML = html;
  }

  openModal('modalNewTasksAlert');
}

var renderAndOpenGuidanceAlert = renderAndOpenNewTasksAlert;

function renderAndOpenDeadlineAlert(urgentTasks, teacher) {
  var curTeacher = teacher || (typeof appState !== 'undefined' ? appState.loggedTeacher : null);

  // กรองภาระงานที่ครูคนนี้ส่งงานแล้วออก ไม่ต้องแจ้งเตือนภาระงานใกล้กำหนดส่งงานนั้นแล้ว
  var validUrgentTasks = (urgentTasks || []).filter(function(item) {
    var ut = item.task || item;
    return !hasTeacherSubmittedTask(ut, curTeacher);
  });

  if (validUrgentTasks.length === 0) {
    closeModal('modalDeadlineAlertPopup');
    return;
  }
  urgentTasks = validUrgentTasks;

  var teacherName = curTeacher ? (curTeacher.fullName || (curTeacher.prefix + curTeacher.firstName + ' ' + curTeacher.lastName)) : 'คุณครู';
  var teacherNameEl = document.getElementById('deadlineAlertTeacherName');
  var summaryEl = document.getElementById('deadlineAlertSummaryText');
  var listEl2 = document.getElementById('deadlineAlertTasksList');

  if (teacherNameEl) teacherNameEl.innerText = 'สวัสดีคุณครู ' + teacherName;
  if (summaryEl) summaryEl.innerHTML = 'คุณมีภาระงานที่อยู่ในช่วง <strong style="color:#DC2626;">3 วันสุดท้ายก่อนครบกำหนดส่ง</strong> หรือเกินกำหนด ทั้งหมด <strong style="color:#DC2626; font-size:15px;">' + urgentTasks.length + ' รายการ</strong>:';

  if (listEl2) {
    var html2 = '';
    for (var k = 0; k < urgentTasks.length; k++) {
      var item = urgentTasks[k];
      var ut = item.task;
      var safeUtId = escapeHtml(ut.taskId);
      var days = item.diffDays;
      var badgeHtml = '';

      if (days < 0) {
        badgeHtml = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700;"><i class="fa-solid fa-triangle-exclamation"></i> เกินกำหนด ' + Math.abs(days) + ' วัน</span>';
      } else if (days === 0) {
        badgeHtml = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700; animation: ringBell 2s infinite;"><i class="fa-solid fa-clock"></i> ครบกำหนดส่งวันนี้! (ส่งได้ถึง 23:59 น.)</span>';
      } else if (days === 1) {
        badgeHtml = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A; font-weight:700;"><i class="fa-solid fa-hourglass-half"></i> พรุ่งนี้ครบกำหนด (เหลือ 1 วัน)</span>';
      } else if (days === 2) {
        badgeHtml = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A; font-weight:700;"><i class="fa-solid fa-hourglass-half"></i> เหลืออีก 2 วัน (3 วันสุดท้าย)</span>';
      } else {
        badgeHtml = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A; font-weight:700;"><i class="fa-solid fa-hourglass-half"></i> เหลืออีก 3 วัน (3 วันสุดท้าย)</span>';
      }

      html2 += '<div class="card-priority-' + escapeHtml(ut.priority) + '" style="border-radius: 12px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">' +
        '<div style="flex: 1;">' +
          '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">' +
            '<strong style="color: #1E3A8A; font-size: 15px;">' + escapeHtml(ut.title) + '</strong>' +
            '<span class="badge badge-priority-' + escapeHtml(ut.priority) + '">' + escapeHtml(ut.priority) + '</span>' +
          '</div>' +
          '<div style="font-size: 13px; color: #64748B; display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">' +
            '<span><i class="fa-solid fa-calendar-day"></i> กำหนดส่ง: <strong>' + formatThaiDate(ut.dueDate) + '</strong></span>' +
            '<span>' + badgeHtml + '</span>' +
          '</div>' +
        '</div>' +
        '<div>' +
          (days < 0 || isTaskOverdueFrontend(ut.dueDate) ?
            '<button type="button" class="btn btn-secondary btn-sm" style="background: #64748B; border-color: #64748B; color: #FFF; cursor: pointer;" onclick=\x27showOverdueLockPopup("' + safeUtId + '")\x27 title="เลยกำหนดส่งแล้ว (คลิกเพื่อดูรายละเอียดและวิธีปลดล็อค)"><i class="fa-solid fa-lock"></i> ปิดรับส่งงาน (เกินกำหนด)</button>' :
            '<button type="button" class="btn btn-primary btn-sm" onclick=\x27triggerSubmitFromAlert("' + safeUtId + '")\x27><i class="fa-solid fa-cloud-arrow-up"></i> ส่งงานทันที (ถึง 23:59 น.)</button>'
          ) +
        '</div>' +
      '</div>';
    }
    listEl2.innerHTML = html2;
  }

  openModal('modalDeadlineAlertPopup');
}

function triggerSubmitFromAlert(taskId) {
  closeModal('modalDeadlineAlertPopup');
  openSubmitWorkDialog(taskId);
}

function showOverdueLockPopup(taskId) {
  var targetId = String(taskId || '').trim();
  var task = null;
  if (appState.tasks && appState.tasks.length > 0) {
    task = appState.tasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }
  if (!task && appState.portalTasks && appState.portalTasks.length > 0) {
    task = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }
  if (!task && appState.assignerTasks && appState.assignerTasks.length > 0) {
    task = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === targetId; });
  }

  var title = task ? task.title : ('ภาระงาน ' + targetId);
  var dueStr = task ? (formatThaiDate(task.dueDate) + ' (ปิดรับงานเวลา 23:59:59 น. ของวันครบกำหนด)') : 'เลยกำหนดส่งแล้ว';
  var assignedBy = (task && task.assignedBy) ? task.assignedBy : 'ผู้มอบหมายงาน / ผู้ดูแลระบบ';

  var titleEl = document.getElementById('overdueLockTaskTitle');
  var idEl = document.getElementById('overdueLockTaskId');
  var dueEl = document.getElementById('overdueLockTaskDueDate');
  var byEl = document.getElementById('overdueLockTaskAssignedBy');
  var assignerNameText = document.getElementById('overdueLockAssignerNameText');
  var actionsEl = document.getElementById('overdueLockModalActions');

  if (titleEl) titleEl.innerText = title;
  if (idEl) idEl.innerText = targetId;
  if (dueEl) dueEl.innerText = dueStr;
  if (byEl) byEl.innerText = assignedBy;
  if (assignerNameText) assignerNameText.innerText = assignedBy;

  // Check if logged-in user is the owner / assigner of this task
  var isOwner = false;
  if (appState.loggedTeacher && appState.loggedTeacher.empId && task && task.assignedBy) {
    var loggedEmpId = format5DigitId(appState.loggedTeacher.empId);
    var loggedRawId = String(appState.loggedTeacher.empId);
    var byStr = String(task.assignedBy);
    var byNorm = byStr.replace(/\s+/g, '').toLowerCase();
    var nameNorm = (appState.loggedTeacher.fullName || '').replace(/\s+/g, '').toLowerCase();
    var fnNorm = (appState.loggedTeacher.firstName || '').replace(/\s+/g, '').toLowerCase();

    isOwner = (loggedEmpId.toLowerCase() === 'admin') ||
              (byStr === 'ผู้ดูแลระบบ') ||
              (byStr.indexOf(loggedEmpId) !== -1) ||
              (byStr.indexOf(loggedRawId) !== -1) ||
              (nameNorm && byNorm.indexOf(nameNorm) !== -1) ||
              (fnNorm && fnNorm.length >= 3 && byNorm.indexOf(fnNorm) !== -1);
  }

  if (actionsEl) {
    if (isOwner) {
      actionsEl.innerHTML = '<button type="button" class="btn btn-warning" onclick=\x27closeModal("modalOverdueLockAlert"); openEditTaskForm("' + escapeHtml(targetId) + '")\x27>' +
        '<i class="fa-solid fa-clock-rotate-left"></i> ขยายเวลากำหนดส่ง (สำหรับผู้มอบหมาย)' +
      '</button>';
    } else {
      actionsEl.innerHTML = '<button type="button" class="btn btn-primary" onclick="closeModal(\'modalOverdueLockAlert\')">' +
        '<i class="fa-solid fa-check"></i> รับทราบ' +
      '</button>';
    }
  }

  closeModal('modalSubmitWork');
  closeModal('modalDeadlineAlertPopup');
  closeModal('modalNewTasksAlert');
  closeModal('modalAssignerFeedback');
  openModal('modalOverdueLockAlert');
}
window.showOverdueLockPopup = showOverdueLockPopup;

function updatePersonalKpi(tasks) {
  var total = tasks.length;
  var pending = 0;
  var inProg = 0;
  var sub = 0;
  var done = 0;

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    if (t.status === 'รอดำเนินการ') pending++;
    else if (t.status === 'กำลังดำเนินการ' || t.status === 'ขอให้ปรับปรุง' || t.status === 'ต้องแก้ไข') inProg++;
    else if (t.status === 'ส่งงานแล้ว') sub++;
    else if (t.status === 'เสร็จสมบูรณ์') done++;
  }

  var totalEl = document.getElementById('personalStatTotal');
  var pendEl = document.getElementById('personalStatPending');
  var doneEl = document.getElementById('personalStatDone');

  if (totalEl) totalEl.innerText = total;
  if (pendEl) pendEl.innerText = (pending + inProg);
  if (doneEl) doneEl.innerText = (sub + done);

  // Tab Badge Counters
  var countAll = document.getElementById('portalCountAll');
  var countPending = document.getElementById('portalCountPending');
  var countProgress = document.getElementById('portalCountProgress');
  var countSubmitted = document.getElementById('portalCountSubmitted');
  var countDone = document.getElementById('portalCountDone');

  if (countAll) countAll.innerText = total;
  if (countPending) countPending.innerText = pending;
  if (countProgress) countProgress.innerText = inProg;
  if (countSubmitted) countSubmitted.innerText = sub;
  if (countDone) countDone.innerText = done;
}

function changePortalFilterTab(btn, status) {
  appState.portalActiveFilter = status;
  var allBtns = document.querySelectorAll('.portal-filter-btn');
  for (var i = 0; i < allBtns.length; i++) {
    allBtns[i].classList.remove('active');
  }
  if (btn) btn.classList.add('active');
  filterPortalTasksByTab();
}

function filterPortalTasksByTab() {
  var q = (document.getElementById('inputPortalTaskSearch') ? document.getElementById('inputPortalTaskSearch').value : '').trim().toLowerCase();
  var filter = appState.portalActiveFilter;

  var filtered = appState.portalTasks.filter(function(t) {
    if (filter) {
      if (filter === 'กำลังดำเนินการ') {
        if (t.status !== 'กำลังดำเนินการ' && t.status !== 'ขอให้ปรับปรุง' && t.status !== 'ต้องแก้ไข') return false;
      } else if (t.status !== filter) {
        return false;
      }
    }
    if (q) {
      var match = (t.title || '').toLowerCase().indexOf(q) !== -1 ||
                  (t.taskId || '').toLowerCase().indexOf(q) !== -1 ||
                  (t.category || '').toLowerCase().indexOf(q) !== -1;
      if (!match) return false;
    }
    return true;
  });

  renderPortalTeacherTasks(filtered);
}

function renderPortalTeacherTasks(tasks) {
  var tbody = document.getElementById('portalTeacherTasksBody');
  if (!tbody) return;

  if (!tasks || tasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><i class="fa-solid fa-circle-check empty-state-icon" style="color: #10B981;"></i><p>ไม่มีภาระงานในหมวดหมู่นี้</p></td></tr>';
    return;
  }

  var html = '';
  var now = new Date();

  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var safeTaskId = escapeHtml(t.taskId);
    var prog = Number(t.progress) || 0;
    
    var countdownBadge = '';
    var isOverdue = false;
    var isSubmittedForMe = hasTeacherSubmittedTask(t, appState.loggedTeacher);
    if (t.dueDate) {
      isOverdue = isTaskOverdueFrontend(t.dueDate);
      var diffDays = getTaskDueDiffDays(t.dueDate);
      
      if (isSubmittedForMe || t.status === 'เสร็จสมบูรณ์' || t.status === 'ส่งงานแล้ว') {
        countdownBadge = '<small style="color: #10B981; font-weight:600;"><i class="fa-solid fa-check"></i> ส่งแล้ว</small>';
      } else if (isOverdue) {
        countdownBadge = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700;"><i class="fa-solid fa-clock"></i> หมดเวลาส่ง</span>';
      } else if (diffDays === 0) {
        countdownBadge = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700; animation: ringBell 2s infinite;"><i class="fa-solid fa-clock"></i> ครบกำหนดส่งวันนี้! (ถึง 23:59 น.)</span>';
      } else if (diffDays === 1) {
        countdownBadge = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A; font-weight:700;"><i class="fa-solid fa-hourglass-half"></i> พรุ่งนี้ครบกำหนด (เหลือ 1 วัน)</span>';
      } else if (diffDays !== null && diffDays <= 3) {
        countdownBadge = '<span class="badge" style="background:#FFFBEB; color:#D97706; border:1px solid #FDE68A; font-weight:700;"><i class="fa-solid fa-hourglass-half"></i> อีก ' + diffDays + ' วัน (3 วันสุดท้าย)</span>';
      } else if (diffDays !== null) {
        countdownBadge = '<span class="badge" style="background:#EFF6FF; color:#2563EB; border:1px solid #DBEAFE;"><i class="fa-solid fa-calendar"></i> อีก ' + diffDays + ' วัน</span>';
      }
    }

    var allTeacherSubs = (appState.portalSubmissions || []).concat(appState.submissions || []);
    var matchingSub = allTeacherSubs.find(function(s) {
      return String(s.taskId).trim() === String(t.taskId).trim() && s.evaluatorFeedback && s.evaluatorFeedback.trim() !== '';
    });

    var feedbackBtnCol = '';
    var feedbackActionBtn = '';
    if (matchingSub) {
      var safeSubId = escapeHtml(matchingSub.submissionId);
      feedbackBtnCol = '<div style="margin-top: 4px;">' +
        '<button type="button" class="btn btn-warning btn-sm" style="font-size: 11px; padding: 2px 6px;" title="คลิกเพื่ออ่านข้อเสนอแนะ" onclick=\x27openAssignerFeedbackModal("' + safeSubId + '")\x27>' +
          '<i class="fa-solid fa-comment-dots"></i> มีข้อเสนอแนะ' +
        '</button>' +
      '</div>';
      feedbackActionBtn = '<button type="button" class="btn btn-warning btn-sm" title="ดูข้อเสนอแนะจากผู้มอบหมายงาน" onclick=\x27openAssignerFeedbackModal("' + safeSubId + '")\x27>' +
        '<i class="fa-solid fa-comment-dots"></i> ข้อความ' +
      '</button> ';
    }

    var pdfBtn = '';
    if (t.attachments) {
      pdfBtn = '<button type="button" class="btn btn-outline-primary btn-sm" title="เปิดดูเอกสารคำสั่ง" onclick=\x27openPdfViewer("' + escapeHtml(t.attachments) + '", "' + escapeHtml(t.title) + '")\x27>' +
        '<i class="fa-solid fa-file-pdf"></i> คำสั่ง (PDF)' +
      '</button> ';
    }

    var submitActionBtn = '';
    if (isSubmittedForMe && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'อนุมัติแล้ว') {
      submitActionBtn = '<button type="button" class="btn btn-outline-success btn-sm" style="font-weight: 700; border-color: #10B981; color: #047857; background: #ECFDF5;" onclick=\x27openSubmitWorkDialog("' + safeTaskId + '")\x27 title="ส่งงานแล้ว - คลิกเพื่อดูหรือส่งงานเพิ่มเติม/แก้ไข">' +
        '<i class="fa-solid fa-circle-check text-success"></i> ส่งแล้ว (ส่งเพิ่ม/แก้ไข)' +
      '</button>';
    } else if (isOverdue && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'ส่งงานแล้ว') {
      submitActionBtn = '<button type="button" class="btn btn-secondary btn-sm" style="background: #64748B; border-color: #64748B; color: #FFF; cursor: pointer;" onclick=\x27showOverdueLockPopup("' + safeTaskId + '")\x27 title="เลยกำหนดส่งแล้ว (คลิกเพื่อดูรายละเอียดและวิธีปลดล็อค)"><i class="fa-solid fa-lock"></i> ปิดรับส่งงาน (เกินกำหนด)</button>';
    } else if (t.status === 'ส่งงานแล้ว') {
      submitActionBtn = '<button type="button" class="btn btn-outline-success btn-sm" style="font-weight: 700; border-color: #10B981; color: #047857; background: #ECFDF5;" onclick=\x27openSubmitWorkDialog("' + safeTaskId + '")\x27 title="ส่งงานแล้ว - คลิกเพื่อดูหรือส่งงานเพิ่มเติม/แก้ไข">' +
        '<i class="fa-solid fa-circle-check text-success"></i> ส่งแล้ว (ส่งเพิ่ม/แก้ไข)' +
      '</button>';
    } else if (t.status === 'เสร็จสมบูรณ์' || t.status === 'อนุมัติแล้ว') {
      submitActionBtn = '<button type="button" class="btn btn-success btn-sm" disabled style="opacity: 0.9; font-weight: 700; background: #059669; border-color: #059669; color: #FFF;">' +
        '<i class="fa-solid fa-circle-check"></i> เสร็จสมบูรณ์' +
      '</button>';
    } else {
      submitActionBtn = '<button type="button" class="btn btn-primary btn-sm" onclick=\x27openSubmitWorkDialog("' + safeTaskId + '")\x27>' +
        '<i class="fa-solid fa-cloud-arrow-up"></i> ส่งงาน / รายงานผล' +
      '</button>';
    }

    var statusBadgeColumn = '';
    if (isSubmittedForMe && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'อนุมัติแล้ว') {
      statusBadgeColumn = '<span class="badge badge-status-ส่งงานแล้ว"><i class="fa-solid fa-circle-check text-success"></i> ส่งงานแล้ว</span>';
    } else if (isOverdue && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'ส่งงานแล้ว') {
      statusBadgeColumn = '<span class="badge" style="background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; font-weight:700;"><i class="fa-solid fa-clock"></i> หมดเวลาส่ง</span>';
    } else if (t.status === 'ส่งงานแล้ว') {
      statusBadgeColumn = '<span class="badge badge-status-ส่งงานแล้ว"><i class="fa-solid fa-circle-check text-success"></i> ส่งงานแล้ว</span>';
    } else if (t.status === 'เสร็จสมบูรณ์' || t.status === 'อนุมัติแล้ว') {
      statusBadgeColumn = '<span class="badge badge-status-เสร็จสมบูรณ์"><i class="fa-solid fa-circle-check text-success"></i> ' + escapeHtml(t.status) + '</span>';
    } else {
      statusBadgeColumn = '<span class="badge badge-status-' + escapeHtml(t.status) + '">' + escapeHtml(t.status) + '</span>';
    }

    html += '<tr>' +
      '<td><strong>' + safeTaskId + '</strong></td>' +
      '<td>' +
        '<div style="font-weight: 700; color: #1E3A8A; font-size:15px;">' + escapeHtml(t.title) + '</div>' +
        '<small style="color: #64748B;"><i class="fa-solid fa-tag"></i> ' + escapeHtml(t.category) + ' | <i class="fa-solid fa-building"></i> ' + escapeHtml(t.department || '-') + '</small>' +
      '</td>' +
      '<td>' +
        '<div style="font-weight:600; color:' + (isOverdue && !isSubmittedForMe && t.status !== 'เสร็จสมบูรณ์' && t.status !== 'ส่งงานแล้ว' ? '#DC2626' : (isSubmittedForMe || t.status === 'ส่งงานแล้ว' || t.status === 'เสร็จสมบูรณ์' || t.status === 'อนุมัติแล้ว' ? '#059669' : '#334155')) + ';">' + formatThaiDate(t.dueDate) + '</div>' +
        '<div style="margin-top: 4px;">' + countdownBadge + '</div>' +
      '</td>' +
      '<td><span class="badge badge-priority-' + escapeHtml(t.priority) + '">' + escapeHtml(t.priority) + '</span></td>' +
      '<td>' +
        statusBadgeColumn +
        feedbackBtnCol +
      '</td>' +
      '<td style="text-align: center; white-space: nowrap;">' +
        '<button type="button" class="btn btn-secondary btn-sm" title="ดูรายละเอียด" onclick=\x27openTaskDetails("' + safeTaskId + '")\x27>' +
          '<i class="fa-solid fa-eye"></i> รายละเอียด' +
        '</button> ' +
        pdfBtn +
        feedbackActionBtn +
        submitActionBtn +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
}

function fetchSubmissions(empId) {
  var tbody = document.getElementById('portalSubmissionsHistoryBody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fa-solid fa-spinner fa-spin empty-state-icon"></i><p>กำลังโหลดประวัติการส่งงาน...</p></td></tr>';

  var teacher = appState.loggedTeacher;
  var teacherName = teacher ? (teacher.fullName || ((teacher.prefix || '') + (teacher.firstName || '') + ' ' + (teacher.lastName || ''))) : '';

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          appState.submissions = res.data || [];
          appState.portalSubmissions = res.data || []; // C3 Fix: also populate portalSubmissions for resubmit detection
          appState._portalSubmissionsLoaded = true;
          renderPortalSubmissionsHistory(res.data || []);

          // Re-render portal tasks now that submissions are loaded
          if (appState.portalTasks && appState.portalTasks.length > 0) {
            renderPortalTeacherTasks(appState.portalTasks);
          }

          // กรองงานที่ส่งแล้วออกจาก pendingUrgentTasksAlert
          if (appState.pendingUrgentTasksAlert && appState.pendingUrgentTasksAlert.length > 0) {
            appState.pendingUrgentTasksAlert = appState.pendingUrgentTasksAlert.filter(function(item) {
              var ut = item.task || item;
              return !hasTeacherSubmittedTask(ut, appState.loggedTeacher);
            });
            // หาก modalDeadlineAlertPopup เปิดอยู่ และไม่มีงานที่ยังไม่ได้ส่งเหลืออยู่ ให้ปิดทันที
            var modalDeadline = document.getElementById('modalDeadlineAlertPopup');
            if (modalDeadline && modalDeadline.classList.contains('show')) {
              if (appState.pendingUrgentTasksAlert.length === 0) {
                closeModal('modalDeadlineAlertPopup');
              } else {
                renderAndOpenDeadlineAlert(appState.pendingUrgentTasksAlert, appState.loggedTeacher);
              }
            }
          }

          tryTriggerInitialLoginSmartNotifications();
        }
      })
      .withFailureHandler(function() {
        appState._portalSubmissionsLoaded = true;
        renderPortalSubmissionsHistory([]);
        tryTriggerInitialLoginSmartNotifications();
      })
      .getSubmissions(empId || '', null, teacherName);
  } else {
    renderPortalSubmissionsHistory([]);
  }
}

function renderPortalSubmissionsHistory(list) {
  var tbody = document.getElementById('portalSubmissionsHistoryBody');
  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fa-solid fa-folder-open empty-state-icon"></i><p>ยังไม่มีประวัติการส่งงานในระบบ</p></td></tr>';
    return;
  }

  var html = '';
  var displayList = list.slice(0, 30);
  for (var i = 0; i < displayList.length; i++) {
    var sub = displayList[i];
    var safeSubId = escapeHtml(sub.submissionId);
    var hasFeedback = sub.evaluatorFeedback && sub.evaluatorFeedback.trim() !== '';
    var isRevision = (sub.statusApproval === 'ต้องแก้ไข' || sub.statusApproval === 'ขอให้ปรับปรุง');

    var fileBtn = renderFileLinks(sub.fileUrl, 'หลักฐานการส่งงาน - ' + escapeHtml(sub.teacherName));

    var feedbackBlock = '';
    if (hasFeedback) {
      feedbackBlock = '<div style="margin-top: 6px;">' +
        '<button type="button" class="btn btn-warning btn-sm" style="font-size: 11px; padding: 4px 8px;' + (isRevision ? ' animation: ringBell 2s infinite;' : '') + '" onclick=\x27openAssignerFeedbackModal("' + safeSubId + '")\x27>' +
          '<i class="fa-solid fa-comment-dots"></i> ข้อความจากผู้มอบหมายงาน' +
        '</button>' +
      '</div>';
    }

    html += '<tr>' +
      '<td><strong>' + safeSubId + '</strong></td>' +
      '<td>' +
        '<div style="font-weight: 600; color: #1E3A8A;">' + escapeHtml(sub.taskTitle || sub.taskId) + '</div>' +
        (sub.taskTitle ? '<div style="font-size: 11px; color: #64748B;">รหัส: ' + escapeHtml(sub.taskId) + '</div>' : '') +
      '</td>' +
      '<td style="font-weight: 600; color: #1E3A8A;">' + escapeHtml(sub.teacherName) + '</td>' +
      '<td>' + formatThaiDate(sub.submissionDate, true) + '</td>' +
      '<td>' + escapeHtml(sub.notes || '-') + '</td>' +
      '<td>' + fileBtn + '</td>' +
      '<td>' +
        '<span class="badge badge-status-' + escapeHtml(sub.statusApproval || 'ส่งงานแล้ว') + '">' + escapeHtml(sub.statusApproval || 'ส่งงานแล้ว') + '</span>' +
        feedbackBlock +
      '</td>' +
      '<td style="text-align: center; white-space: nowrap;">' +
        '<button type="button" class="btn btn-outline-primary btn-sm" title="ตรวจงานและให้ข้อเสนอแนะ" onclick=\x27openReviewSubmissionModal("' + safeSubId + '", "' + escapeHtml(sub.statusApproval || 'รอตรวจสอบ') + '", "' + escapeHtml(sub.evaluatorFeedback || '') + '", "' + escapeHtml(sub.taskId || '') + '", "' + escapeHtml(sub.empId || '') + '", "' + escapeHtml(sub.teacherName || '') + '")\x27>' +
          '<i class="fa-solid fa-clipboard-check"></i> ตรวจงาน' +
        '</button> ' +
        '<button type="button" class="btn btn-secondary btn-sm" style="color: #EF4444;" title="ลบการส่งงานและไฟล์ใน Drive" onclick=\x27deleteSubmissionConfirm("' + safeSubId + '", this)\x27>' +
          '<i class="fa-solid fa-trash"></i>' +
        '</button>' +
      '</td>' +
    '</tr>';
  }
  tbody.innerHTML = html;
}

function openAssignerFeedbackModal(submissionId) {
  var targetSubId = String(submissionId || '').trim();
  var sub = (appState.portalSubmissions || []).find(function(s) { return String(s.submissionId).trim() === targetSubId; });
  if (!sub) {
    sub = (appState.submissions || []).find(function(s) { return String(s.submissionId).trim() === targetSubId; });
  }
  if (!sub) {
    sub = (appState.assignerSubmissions || []).find(function(s) { return String(s.submissionId).trim() === targetSubId; });
  }
  if (!sub && appState.currentViewingTaskSubmissions && appState.currentViewingTaskSubmissions.assignees) {
    sub = appState.currentViewingTaskSubmissions.assignees.find(function(s) { return s.submissionId === submissionId; });
  }
  if (!sub) {
    showToast('ไม่พบข้อมูลการส่งงาน', 'warning');
    return;
  }

  var content = document.getElementById('modalAssignerFeedbackContent');
  var footer = document.getElementById('modalAssignerFeedbackFooter');
  var status = sub.statusApproval || 'รอตรวจสอบ';
  var isRevision = (status === 'ต้องแก้ไข' || status === 'ขอให้ปรับปรุง');
  var isApproved = (status === 'อนุมัติแล้ว' || status === 'เสร็จสมบูรณ์');

  if (content) {
    var bannerColor = isRevision ? '#FEF2F2' : (isApproved ? '#ECFDF5' : '#EFF6FF');
    var borderColor = isRevision ? '#FECACA' : (isApproved ? '#A7F3D0' : '#BFDBFE');
    var accentColor = isRevision ? '#DC2626' : (isApproved ? '#059669' : '#2563EB');
    var iconClass = isRevision ? 'fa-triangle-exclamation' : (isApproved ? 'fa-circle-check' : 'fa-comment-dots');

    content.innerHTML = '<div style="display: flex; flex-direction: column; gap: 16px;">' +
      '<div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; padding-bottom: 12px; border-bottom: 1px solid #F1F5F9;">' +
        '<div>' +
          '<div style="font-weight: 700; color: #1E3A8A; font-size: 15px;">' + escapeHtml(sub.taskTitle || sub.taskId) + '</div>' +
          '<div style="font-size: 12px; color: #64748B;">รหัสภาระงาน: <strong>' + escapeHtml(sub.taskId) + '</strong> | รหัสส่งงาน: <strong>' + escapeHtml(sub.submissionId) + '</strong></div>' +
        '</div>' +
        '<span class="badge badge-status-' + escapeHtml(status) + '" style="font-size: 12.5px; padding: 6px 14px; border-radius: 20px;">' +
          escapeHtml(status) +
        '</span>' +
      '</div>' +
      '<div style="background: ' + bannerColor + '; border: 1.5px solid ' + borderColor + '; border-left: 5px solid ' + accentColor + '; border-radius: 14px; padding: 18px 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">' +
        '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; color: ' + accentColor + '; font-weight: 700; font-size: 13.5px;">' +
          '<i class="fa-solid ' + iconClass + '"></i> ข้อความและคำแนะนำจากผู้มอบหมายงาน:' +
        '</div>' +
        '<p style="margin: 0; color: #1E293B; font-size: 14.5px; line-height: 1.7; white-space: pre-line; word-break: break-word;">' +
          escapeHtml(sub.evaluatorFeedback || 'ไม่มีข้อเสนอแนะเพิ่มเติมจากผู้มอบหมายงาน') +
        '</p>' +
      '</div>' +
      '<div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px 16px; font-size: 13px; color: #475569; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px;">' +
        '<div><i class="fa-solid fa-user text-primary" style="margin-right: 6px;"></i><strong>ผู้ส่งงาน:</strong> ' + escapeHtml(sub.teacherName) + '</div>' +
        '<div><i class="fa-solid fa-calendar-check text-primary" style="margin-right: 6px;"></i><strong>วันที่ส่ง:</strong> ' + formatThaiDate(sub.submissionDate, true) + '</div>' +
        (sub.notes ? '<div style="grid-column: 1 / -1; margin-top: 4px; padding-top: 8px; border-top: 1px dashed #E2E8F0;"><i class="fa-solid fa-note-sticky text-warning" style="margin-right: 6px;"></i><strong>บันทึกจากผู้ส่ง:</strong> ' + escapeHtml(sub.notes) + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  if (footer) {
    var targetTaskFeedback = null;
    if (appState.tasks) targetTaskFeedback = appState.tasks.find(function(t) { return String(t.taskId).trim() === String(sub.taskId).trim(); });
    if (!targetTaskFeedback && appState.portalTasks) targetTaskFeedback = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === String(sub.taskId).trim(); });
    if (!targetTaskFeedback && appState.assignerTasks) targetTaskFeedback = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === String(sub.taskId).trim(); });
    var isFeedbackOverdue = targetTaskFeedback && isTaskOverdueFrontend(targetTaskFeedback.dueDate);

    var resubmitBtn = '';
    if (isRevision) {
      if (isFeedbackOverdue) {
        resubmitBtn = '<button type="button" class="btn btn-secondary" style="background: #64748B; border-color: #64748B; color: #FFF; cursor: pointer;" onclick=\x27showOverdueLockPopup("' + escapeHtml(sub.taskId) + '")\x27 title="เลยกำหนดส่งแล้ว (คลิกเพื่อดูรายละเอียดและวิธีปลดล็อค)"><i class="fa-solid fa-lock"></i> ปิดรับส่งงาน (เกินกำหนด)</button>';
      } else {
        resubmitBtn = '<button type="button" class="btn btn-primary" onclick=\x27closeModal("modalAssignerFeedback"); openSubmitWorkDialog("' + escapeHtml(sub.taskId) + '")\x27><i class="fa-solid fa-cloud-arrow-up"></i> ส่งงานฉบับแก้ไข / ปรับปรุง</button>';
      }
    }

    footer.innerHTML = '<button type="button" class="btn btn-secondary" onclick=\x27closeModal("modalAssignerFeedback")\x27>ปิด</button>' +
      resubmitBtn;
  }

  openModal('modalAssignerFeedback');
}

function openReviewSubmissionModal(submissionId, status, feedback, optTaskId, optEmpId, optTeacherName) {
  if (document.getElementById('reviewSubmissionId')) document.getElementById('reviewSubmissionId').value = submissionId || '';
  if (document.getElementById('selectReviewStatus')) document.getElementById('selectReviewStatus').value = status || 'อนุมัติแล้ว';
  if (document.getElementById('inputReviewFeedback')) document.getElementById('inputReviewFeedback').value = feedback || '';
  if (document.getElementById('reviewTargetTaskId')) document.getElementById('reviewTargetTaskId').value = optTaskId || '';
  if (document.getElementById('reviewTargetEmpId')) document.getElementById('reviewTargetEmpId').value = optEmpId || '';
  if (document.getElementById('reviewTargetTeacherName')) document.getElementById('reviewTargetTeacherName').value = optTeacherName || '';
  var titleEl = document.getElementById('modalReviewSubmissionTitle');
  if (titleEl) {
    titleEl.innerHTML = '<i class="fa-solid fa-clipboard-check text-primary"></i> บันทึกผลการตรวจงานและข้อเสนอแนะ';
  }
  openModal('modalReviewSubmission');
}

function openDirectMessageModal(taskId, empId, teacherName, existingFeedback) {
  if (document.getElementById('reviewSubmissionId')) document.getElementById('reviewSubmissionId').value = '';
  if (document.getElementById('selectReviewStatus')) document.getElementById('selectReviewStatus').value = 'ยังไม่ส่งงาน';
  if (document.getElementById('inputReviewFeedback')) document.getElementById('inputReviewFeedback').value = existingFeedback || '';
  if (document.getElementById('reviewTargetTaskId')) document.getElementById('reviewTargetTaskId').value = taskId || '';
  if (document.getElementById('reviewTargetEmpId')) document.getElementById('reviewTargetEmpId').value = empId || '';
  if (document.getElementById('reviewTargetTeacherName')) document.getElementById('reviewTargetTeacherName').value = teacherName || '';
  var titleEl = document.getElementById('modalReviewSubmissionTitle');
  if (titleEl) {
    titleEl.innerHTML = '<i class="fa-solid fa-comment-dots text-primary"></i> ส่งข้อความถึงผู้รับมอบหมาย (' + escapeHtml(teacherName || empId) + ')';
  }
  openModal('modalReviewSubmission');
}

function handleConfirmReviewSubmission(e) {
  if (e) e.preventDefault();
  var btn = document.getElementById('btnSaveReviewSubmission');

  if (!appState.loggedTeacher || !appState.loggedTeacher.empId) {
    showToast('ไม่อนุญาตให้ตรวจงาน: กรุณาเข้าสู่ระบบในแถบ "พอร์ทัลครู" ก่อนทำรายการ', 'warning');
    return;
  }

  try {
    setButtonLoading(btn, true, null, 'กำลังบันทึก...');

    var submissionId = document.getElementById('reviewSubmissionId') ? document.getElementById('reviewSubmissionId').value : '';
    var status = document.getElementById('selectReviewStatus') ? document.getElementById('selectReviewStatus').value : '';
    var feedback = document.getElementById('inputReviewFeedback') ? document.getElementById('inputReviewFeedback').value : '';
    var optTaskId = document.getElementById('reviewTargetTaskId') ? document.getElementById('reviewTargetTaskId').value : '';
    var optEmpId = document.getElementById('reviewTargetEmpId') ? document.getElementById('reviewTargetEmpId').value : '';
    var optTeacherName = document.getElementById('reviewTargetTeacherName') ? document.getElementById('reviewTargetTeacherName').value : '';

    showToast('กำลังบันทึกผลการตรวจและข้อเสนอแนะ...', 'info');

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler(function(res) {
          setButtonLoading(btn, false);
          if (res && res.success) {
            showToast(res.message, 'success');
            closeModal('modalReviewSubmission');

            var subData = res.data || {};
            var updatedSubId = subData.submissionId || submissionId;
            var updatedTaskId = subData.taskId || optTaskId;
            var updatedStatus = subData.statusApproval || status;
            var updatedFeedback = subData.evaluatorFeedback || feedback;
            var updatedTaskStatus = subData.taskStatus || '';

            // 1. Optimistic Update for Assigner Submissions Inbox (กล่องตรวจผลงาน)
            if (appState.assignerSubmissions && appState.assignerSubmissions.length > 0) {
              for (var i = 0; i < appState.assignerSubmissions.length; i++) {
                var sItem = appState.assignerSubmissions[i];
                if ((updatedSubId && String(sItem.submissionId || '').trim() === String(updatedSubId).trim()) ||
                    (updatedTaskId && optEmpId && String(sItem.taskId || '').trim() === String(updatedTaskId).trim() && isSameEmpId(sItem.empId, optEmpId))) {
                  sItem.statusApproval = updatedStatus;
                  sItem.evaluatorFeedback = updatedFeedback;
                  break;
                }
              }
              renderAssignerSubmissionsInbox(appState.assignerSubmissions, false);
              var pendingCount = appState.assignerSubmissions.filter(function(s) { return s.statusApproval === 'รอตรวจสอบ'; }).length;
              var inboxBadge = document.getElementById('countSubTabInbox');
              if (inboxBadge) inboxBadge.innerText = pendingCount > 0 ? pendingCount : appState.assignerSubmissions.length;
            }

            // 2. Optimistic Update for Assigner Tasks (ภาระงานที่มอบหมาย)
            if (updatedTaskId && updatedTaskStatus) {
              if (appState.assignerTasks && appState.assignerTasks.length > 0) {
                var aTask = appState.assignerTasks.find(function(t) { return String(t.taskId || '').trim() === String(updatedTaskId).trim(); });
                if (aTask) aTask.status = updatedTaskStatus;
                renderAssignerTasksTable(appState.assignerTasks);
              }
              if (appState.portalTasks && appState.portalTasks.length > 0) {
                var pTask = appState.portalTasks.find(function(t) { return String(t.taskId || '').trim() === String(updatedTaskId).trim(); });
                if (pTask) pTask.status = updatedTaskStatus;
                renderPortalTeacherTasks(appState.portalTasks);
              }
              if (appState.tasks && appState.tasks.length > 0) {
                var mTask = appState.tasks.find(function(t) { return String(t.taskId || '').trim() === String(updatedTaskId).trim(); });
                if (mTask) mTask.status = updatedTaskStatus;
              }
              if (appState.currentViewingTask && String(appState.currentViewingTask.taskId || '').trim() === String(updatedTaskId).trim()) {
                appState.currentViewingTask.status = updatedTaskStatus;
                updateModalTaskDetailStatusBadge(updatedTaskStatus);
              }
            }

            // 3. If Task Details Modal is currently open or was viewing this task, refresh its assignees progress
            var isModalDetailsOpen = document.getElementById('modalTaskDetails') && document.getElementById('modalTaskDetails').classList.contains('show');
            if (isModalDetailsOpen && appState.currentViewingTask && appState.currentViewingTask.taskId) {
              refreshTaskSubmissionsProgress(appState.currentViewingTask.taskId);
            }

            // 4. Background Data Sync with Server
            if (appState.loggedTeacher) {
              fetchSubmissions(appState.loggedTeacher.empId);
              loadTeacherAssignedTasks(appState.loggedTeacher.empId, false);
            } else {
              fetchSubmissions();
            }
            fetchTasksList(appState.pagination.currentPage);
            refreshDashboardData(true);
          } else {
            showToast('บันทึกไม่สำเร็จ: ' + (res ? res.message : 'Error'), 'error');
          }
        })
        .withFailureHandler(function(err) {
          setButtonLoading(btn, false);
          handleGasError(err);
        })
        .reviewSubmission(submissionId, status, feedback, appState.loggedTeacher ? appState.loggedTeacher.empId : '', appState.loggedTeacher ? appState.loggedTeacher.fullName : '', optTaskId, optEmpId, optTeacherName);
    } else {
      setTimeout(function() {
        setButtonLoading(btn, false);
        showToast('บันทึกผลการตรวจงานเรียบร้อย (Mock)', 'success');
        closeModal('modalReviewSubmission');
        if (appState.currentViewingTask && appState.currentViewingTask.taskId) {
          openModal('modalTaskDetails');
          refreshTaskSubmissionsProgress(appState.currentViewingTask.taskId);
        }
      }, 500);
    }
  } catch (err) {
    setButtonLoading(btn, false);
    console.error('handleConfirmReviewSubmission Error:', err);
  }
}

function deleteSubmissionConfirm(submissionId, btnElement) {
  var cleanSubId = String(submissionId || '').trim();
  if (!cleanSubId) return;

  if (!appState.loggedTeacher || !appState.loggedTeacher.empId) {
    showToast('ไม่อนุญาตให้ลบ: กรุณาเข้าสู่ระบบในแถบ "พอร์ทัลครู" ก่อนทำรายการ', 'warning');
    return;
  }

  showConfirmDialog({
    title: 'ยืนยันการลบผลงาน',
    message: 'คุณต้องการลบผลงานรหัส <strong style="color: #1E3A8A;">' + escapeHtml(cleanSubId) + '</strong> ใช่หรือไม่?',
    extraDetail: '<i class="fa-solid fa-file-circle-xmark text-danger"></i> <strong>ผลกระทบ:</strong> ไฟล์หลักฐานใน Google Drive จะถูกย้ายลงถังขยะ และสถานะภาระงานจะถูกคำนวณปรับปรุงใหม่อัตโนมัติ',
    confirmText: 'ลบผลงาน',
    cancelText: 'ยกเลิก',
    isDanger: true,
    icon: 'fa-trash-can',
    onConfirm: function() {
      executeDeleteSubmission(cleanSubId, btnElement);
    }
  });
}

function executeDeleteSubmission(submissionId, btnElement) {
  if (btnElement) setButtonLoading(btnElement, true, null, 'กำลังลบ...');
  showToast('กำลังลบข้อมูลและไฟล์ใน Google Drive...', 'info');

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (btnElement) setButtonLoading(btnElement, false);
        if (res && res.success) {
          showToast(res.message, 'success');
          if (appState.loggedTeacher) {
            loadTeacherAssignedTasks(appState.loggedTeacher.empId);
            fetchSubmissions(appState.loggedTeacher.empId);
          } else {
            fetchSubmissions();
          }
          if (appState.currentViewingTask && appState.currentViewingTask.taskId) {
            refreshTaskSubmissionsProgress(appState.currentViewingTask.taskId);
          }
          fetchTasksList(appState.pagination.currentPage);
          refreshDashboardData(true);
        } else {
          showToast('ไม่สามารถลบได้: ' + (res ? res.message : ''), 'error');
        }
      })
      .withFailureHandler(function(err) {
        if (btnElement) setButtonLoading(btnElement, false);
        handleGasError(err);
      })
      .deleteSubmission(submissionId, appState.loggedTeacher ? appState.loggedTeacher.empId : '', appState.loggedTeacher ? appState.loggedTeacher.fullName : '');
  } else {
    setTimeout(function() {
      if (btnElement) setButtonLoading(btnElement, false);
      showToast('ลบรายการส่งงานเรียบร้อย (Mock)', 'success');
      if (appState.currentViewingTask && appState.currentViewingTask.taskId) {
        refreshTaskSubmissionsProgress(appState.currentViewingTask.taskId);
      }
    }, 500);
  }
}

function openSubmitWorkDialog(taskId) {
  if (!taskId && appState.currentViewingTask) {
    taskId = appState.currentViewingTask.taskId;
  }
  closeModal('modalTaskDetails');

  document.getElementById('submitTaskId').value = taskId || '';

  var targetTask = null;
  if (appState.tasks) targetTask = appState.tasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
  if (!targetTask && appState.portalTasks) targetTask = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
  if (!targetTask && appState.assignerTasks) targetTask = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });

  var isOverdue = targetTask && isTaskOverdueFrontend(targetTask.dueDate);
  if (isOverdue) {
    showOverdueLockPopup(taskId);
    return;
  }
  
  var select = document.getElementById('submitTeacherSelect');
  if (select) {
    if (!appState.teachers || appState.teachers.length === 0) {
      loadTeachers();
    }
    
    var logged = appState.loggedTeacher;
    var loggedEmpId = logged ? format5DigitId(logged.empId) : '';

    var assignedIds = targetTask && targetTask.assigneeIds ? targetTask.assigneeIds.split(',').map(function(s) { return format5DigitId(s.trim()); }) : [];

    var opts = '<option value="">-- เลือกครูผู้ส่งงาน --</option>';
    var tList = appState.teachers || [];
    var assignedOptions = [];
    var otherOptions = [];

    for (var i = 0; i < tList.length; i++) {
      var t = tList[i];
      var name = t.fullName || (t.prefix + t.firstName + ' ' + t.lastName);
      var curEmpId = format5DigitId(t.empId);
      var isSel = (logged && (curEmpId === loggedEmpId || String(t.empId) === String(logged.empId))) ? 'selected' : '';
      var optHtml = '<option value="' + escapeHtml(t.empId) + '" data-name="' + escapeHtml(name) + '" ' + isSel + '>' + escapeHtml(name) + ' (' + escapeHtml(t.department || 'ทั่วไป') + ')</option>';

      if (assignedIds.indexOf(curEmpId) !== -1 || assignedIds.length === 0) {
        assignedOptions.push(optHtml);
      } else {
        otherOptions.push(optHtml);
      }
    }

    if (assignedOptions.length > 0 && assignedIds.length > 0) {
      opts += '<optgroup label="⭐ ผู้รับผิดชอบในภาระงานนี้ (' + assignedOptions.length + ' ท่าน)">' + assignedOptions.join('') + '</optgroup>';
      if (otherOptions.length > 0) {
        opts += '<optgroup label="บุคลากรท่านอื่น">' + otherOptions.join('') + '</optgroup>';
      }
    } else {
      opts += assignedOptions.concat(otherOptions).join('');
    }

    select.innerHTML = opts;

    if (logged) {
      select.value = logged.empId;
      select.disabled = true; // Lock dropdown to prevent submitting as someone else!
    } else {
      select.disabled = isOverdue ? true : false;
    }
  }

  var notesInput = document.getElementById('submitNotes');
  var directUrlInput = document.getElementById('submitDirectUrl');
  var fileInput = document.getElementById('submitFileInput');
  if (notesInput) { notesInput.value = ''; notesInput.disabled = isOverdue ? true : false; }
  if (directUrlInput) { directUrlInput.value = ''; directUrlInput.disabled = isOverdue ? true : false; }
  if (fileInput) { fileInput.value = ''; fileInput.disabled = isOverdue ? true : false; }
  var filesPreview = document.getElementById('selectedFilesPreview');
  if (filesPreview) { filesPreview.style.display = 'none'; filesPreview.innerHTML = ''; }

  // Detect Resubmit: find existing submission for this teacher+task
  var empIdForCheck = (appState.loggedTeacher && appState.loggedTeacher.empId) ? appState.loggedTeacher.empId : '';
  var existingSub = null;
  var allSubs = (appState.submissions || []).concat(appState.portalSubmissions || []);
  if (empIdForCheck && taskId) {
    for (var esIdx = 0; esIdx < allSubs.length; esIdx++) {
      var esSub = allSubs[esIdx];
      if (String(esSub.taskId).trim() === String(taskId).trim() &&
          (String(esSub.empId || '').trim() === String(empIdForCheck).trim() ||
           format5DigitId(String(esSub.empId || '')) === format5DigitId(String(empIdForCheck)))) {
        existingSub = esSub;
        break;
      }
    }
  }

  // Update modal title and button to reflect resubmit mode OR overdue lock mode
  var modalTitle = document.getElementById('submitWorkModalTitle');
  var submitBtn = document.getElementById('btnConfirmSubmitWork');
  var resubmitBanner = document.getElementById('resubmitInfoBanner');
  var resubmitContainer = document.getElementById('resubmitModeContainer');

  if (isOverdue) {
    // OVERDUE LOCK MODE: Block submission completely
    if (modalTitle) modalTitle.innerHTML = '<i class="fa-solid fa-lock" style="color:#DC2626;"></i> ปิดรับการส่งงาน (เลยกำหนดส่งแล้ว)';
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fa-solid fa-lock"></i> ปิดรับการส่งงานแล้ว (เกินกำหนด)';
      submitBtn.disabled = true;
      submitBtn.style.opacity = '0.55';
      submitBtn.style.cursor = 'not-allowed';
    }
    if (resubmitContainer) { resubmitContainer.style.display = 'none'; }
    if (resubmitBanner) {
      var dueThai = targetTask ? formatThaiDate(targetTask.dueDate) : '-';
      var assignerName = (targetTask && targetTask.assignedBy) ? targetTask.assignedBy : 'ผู้มอบหมายงาน / ผู้ดูแลระบบ';
      resubmitBanner.innerHTML = '<div style="background:#FEF2F2;border:1.5px solid #FECACA;border-radius:12px;padding:14px 16px;margin-bottom:14px;color:#991B1B;font-size:13px;line-height:1.6;box-shadow:0 2px 6px rgba(220,38,38,0.06);">' +
        '<div style="font-weight:700;font-size:14.5px;color:#DC2626;margin-bottom:6px;display:flex;align-items:center;gap:8px;"><i class="fa-solid fa-triangle-exclamation"></i> ภาระงานนี้เลยกำหนดส่งแล้ว (' + dueThai + ')</div>' +
        '<div>ระบบได้ทำการล็อคและปิดรับการส่งงานตามนโยบายกำหนดเวลา (ปิดรับงานเมื่อสิ้นสุดวันครบกำหนดเวลา 23:59:59 น. ในช่วงเวลาเที่ยงคืนข้ามสู่วันใหม่) หากท่านมีความจำเป็นต้องส่งงานเพิ่มเติมหรือส่งล่าช้า กรุณาติดต่อ ' + escapeHtml(assignerName) + ' เพื่อขออนุมัติขยายระยะเวลากำหนดส่ง</div>' +
      '</div>';
      resubmitBanner.style.display = 'block';
    }
  } else if (existingSub && (existingSub.statusApproval === 'อนุมัติแล้ว' || existingSub.statusApproval === 'เสร็จสมบูรณ์')) {
    // Already approved — just inform
    if (modalTitle) modalTitle.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> ส่งผลงาน';
    if (submitBtn) {
      submitBtn.textContent = 'ส่งงาน';
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
    }
    if (resubmitContainer) { resubmitContainer.style.display = 'none'; }
    if (resubmitBanner) {
      resubmitBanner.innerHTML = '<div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:10px;padding:10px 14px;margin-bottom:12px;color:#065F46;font-size:13px;"><i class="fa-solid fa-circle-check"></i> <strong>งานนี้ได้รับการอนุมัติแล้ว</strong> — ไม่สามารถส่งงานซ้ำได้ หากต้องการแก้ไขกรุณาติดต่อผู้มอบหมายงาน</div>';
      resubmitBanner.style.display = 'block';
    }
  } else if (existingSub) {
    // Has existing submission — resubmit mode
    var prevStatusLabel = existingSub.statusApproval || 'รอตรวจสอบ';
    var prevStatusColor = prevStatusLabel === 'ต้องแก้ไข' ? '#DC2626' : '#D97706';
    var prevUrls = parseFileUrlsFrontend(existingSub.fileUrl);
    var prevCount = prevUrls.length;

    if (modalTitle) modalTitle.innerHTML = '<i class="fa-solid fa-rotate"></i> ส่งงานเพิ่มเติม / ส่งงานแก้ไข';
    if (submitBtn) {
      submitBtn.textContent = 'ยืนยันบันทึกการส่งงาน';
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
    }
    if (resubmitContainer) {
      resubmitContainer.style.display = 'block';
      var appendRadio = document.getElementById('resubmitModeAppend');
      if (appendRadio) appendRadio.checked = true;
    }
    if (resubmitBanner) {
      resubmitBanner.innerHTML = '<div style="background:#EFF6FF;border:1.5px solid #BFDBFE;border-radius:10px;padding:10px 14px;margin-bottom:12px;">' +
        '<div style="font-weight:700;color:#1E40AF;font-size:13px;margin-bottom:4px;"><i class="fa-solid fa-circle-info"></i> คุณเคยส่งงานนี้ไว้แล้ว' + (prevCount > 0 ? ' (มีไฟล์แนบเดิม ' + prevCount + ' ไฟล์)' : '') + '</div>' +
        '<div style="font-size:12px;color:#1E3A8A;">รหัสส่งงานเดิม: <strong>' + escapeHtml(existingSub.submissionId || '') + '</strong> | สถานะ: <strong style="color:' + prevStatusColor + ';">' + escapeHtml(prevStatusLabel) + '</strong></div>' +
      '</div>';
      resubmitBanner.style.display = 'block';
    }
    // Pre-fill previous notes
    if (existingSub.notes) {
      document.getElementById('submitNotes').value = existingSub.notes;
    }
  } else {
    // Fresh submission
    if (modalTitle) modalTitle.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> ส่งผลงาน';
    if (submitBtn) {
      submitBtn.textContent = 'ยืนยันส่งงาน';
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
    }
    if (resubmitContainer) { resubmitContainer.style.display = 'none'; }
    if (resubmitBanner) { resubmitBanner.style.display = 'none'; resubmitBanner.innerHTML = ''; }
  }

  openModal('modalSubmitWork');
}

// ==========================================
// MULTI-FILE PREVIEW HELPER
// ==========================================
function previewSelectedFiles(input) {
  var preview = document.getElementById('selectedFilesPreview');
  var submitBtn = document.getElementById('btnConfirmSubmitWork');
  if (!preview) return;

  if (!input.files || input.files.length === 0) {
    preview.style.display = 'none';
    preview.innerHTML = '';
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
      submitBtn.removeAttribute('title');
    }
    return;
  }

  var MAX_FILES = 20;
  var MAX_TOTAL_BYTES = 30 * 1024 * 1024; // 30 MB
  var MAX_SINGLE_BYTES = 15 * 1024 * 1024; // 15 MB
  var allowedExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'txt', 'zip', 'rar'];

  var filesCount = input.files.length;
  var totalSizeBytes = 0;
  for (var s = 0; s < filesCount; s++) {
    totalSizeBytes += input.files[s].size;
  }

  var totalSizeMb = (totalSizeBytes / (1024 * 1024)).toFixed(1);
  var maxTotalMb = (MAX_TOTAL_BYTES / (1024 * 1024)).toFixed(0);
  var totalSizePercent = Math.min(100, Math.round((totalSizeBytes / MAX_TOTAL_BYTES) * 100));

  var isCountExceeded = filesCount > MAX_FILES;
  var isTotalSizeExceeded = totalSizeBytes > MAX_TOTAL_BYTES;
  var hasIndividualError = false;

  var html = '';

  // 1. Overall Summary Metric Cards
  var countBadgeColor = isCountExceeded ? '#EF4444' : '#2563EB';
  var countBadgeBg = isCountExceeded ? '#FEE2E2' : '#EFF6FF';
  var sizeBadgeColor = isTotalSizeExceeded ? '#EF4444' : (totalSizeBytes > 20 * 1024 * 1024 ? '#D97706' : '#059669');
  var sizeBadgeBg = isTotalSizeExceeded ? '#FEE2E2' : (totalSizeBytes > 20 * 1024 * 1024 ? '#FEF3C7' : '#ECFDF5');

  html += '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">';
  html += '  <div style="font-weight:700;color:#1E3A8A;font-size:13px;"><i class="fa-solid fa-layer-group text-primary"></i> รายการไฟล์ที่เลือก:</div>';
  html += '  <div style="display:flex;gap:6px;font-size:11.5px;">';
  html += '    <span style="background:' + countBadgeBg + ';color:' + countBadgeColor + ';padding:2px 8px;border-radius:12px;font-weight:600;"><i class="fa-solid fa-file"></i> ' + filesCount + ' / ' + MAX_FILES + ' ไฟล์</span>';
  html += '    <span style="background:' + sizeBadgeBg + ';color:' + sizeBadgeColor + ';padding:2px 8px;border-radius:12px;font-weight:600;"><i class="fa-solid fa-hard-drive"></i> ' + totalSizeMb + ' / ' + maxTotalMb + ' MB</span>';
  html += '  </div>';
  html += '</div>';

  // 2. Total Size Progress Bar
  var barColor = isTotalSizeExceeded ? '#EF4444' : (totalSizeBytes > 20 * 1024 * 1024 ? '#F59E0B' : '#10B981');
  html += '<div style="width:100%;background:#E2E8F0;border-radius:4px;height:6px;overflow:hidden;margin-bottom:10px;">';
  html += '  <div style="background:' + barColor + ';width:' + totalSizePercent + '%;height:100%;transition:width 0.3s ease;"></div>';
  html += '</div>';

  // 3. Proactive Warning Banners
  if (isCountExceeded) {
    html += '<div style="margin-bottom:8px;padding:8px 12px;background:#FEF2F2;border:1px solid #FCA5A5;border-radius:8px;color:#991B1B;font-size:12px;display:flex;align-items:flex-start;gap:8px;">' +
      '<i class="fa-solid fa-triangle-exclamation" style="font-size:16px;margin-top:1px;flex-shrink:0;"></i>' +
      '<div><strong>จำนวนไฟล์เกินกำหนด:</strong> ระบบอนุญาตให้แนบได้สูงสุดไม่เกิน <strong>' + MAX_FILES + ' ไฟล์</strong> ต่อการส่งงาน (ขณะนี้เลือก ' + filesCount + ' ไฟล์) กรุณาลดจำนวนไฟล์ หรือบีบอัดเป็นไฟล์ ZIP เดียว</div>' +
      '</div>';
  }

  if (isTotalSizeExceeded) {
    html += '<div style="margin-bottom:8px;padding:8px 12px;background:#FEF2F2;border:1px solid #FCA5A5;border-radius:8px;color:#991B1B;font-size:12px;display:flex;align-items:flex-start;gap:8px;">' +
      '<i class="fa-solid fa-triangle-exclamation" style="font-size:16px;margin-top:1px;flex-shrink:0;"></i>' +
      '<div><strong>ขนาดไฟล์รวมเกินกำหนด:</strong> ขนาดรวมทุกไฟล์อยู่ที่ <strong>' + totalSizeMb + ' MB</strong> ซึ่งเกินเพดานปลอดภัยสูงสุด <strong>' + maxTotalMb + ' MB</strong> กรุณาลดขนาดไฟล์ หรือบีบอัดเป็นไฟล์ ZIP เพื่อป้องกันระบบขัดข้อง</div>' +
      '</div>';
  }

  // 4. Individual File List
  html += '<div style="display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto;padding-right:2px;">';
  var iconMap = { pdf: 'fa-file-pdf', doc: 'fa-file-word', docx: 'fa-file-word', xls: 'fa-file-excel', xlsx: 'fa-file-excel', ppt: 'fa-file-powerpoint', pptx: 'fa-file-powerpoint', zip: 'fa-file-zipper', rar: 'fa-file-zipper', jpg: 'fa-file-image', jpeg: 'fa-file-image', png: 'fa-file-image', gif: 'fa-file-image', webp: 'fa-file-image' };

  for (var p = 0; p < input.files.length; p++) {
    var f = input.files[p];
    var ext = f.name.lastIndexOf('.') !== -1 ? f.name.substring(f.name.lastIndexOf('.') + 1).toLowerCase() : '';
    var isAllowed = ext && (allowedExtensions.indexOf(ext) !== -1);
    var isTooBig = f.size > MAX_SINGLE_BYTES;
    var sizeStr = f.size < 1024 * 1024 ? Math.round(f.size / 1024) + ' KB' : (f.size / (1024 * 1024)).toFixed(1) + ' MB';
    var icon = iconMap[ext] || 'fa-file';
    var itemHasError = !isAllowed || isTooBig;
    if (itemHasError) hasIndividualError = true;

    var color = itemHasError ? '#DC2626' : '#2563EB';
    var bg = itemHasError ? '#FEF2F2' : '#EFF6FF';
    var warn = '';
    if (!isAllowed) warn = '<span style="color:#DC2626;font-size:11px;font-weight:600;"> ประเภทไฟล์ไม่รองรับ</span>';
    else if (isTooBig) warn = '<span style="color:#DC2626;font-size:11px;font-weight:600;"> เกิน 15 MB</span>';

    html += '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:' + bg + ';border-radius:8px;border:1px solid ' + (itemHasError ? '#FECACA' : '#BFDBFE') + ';">' +
      '<i class="fa-solid ' + icon + '" style="color:' + color + ';font-size:16px;flex-shrink:0;"></i>' +
      '<div style="flex:1;min-width:0;">' +
        '<div style="font-weight:600;color:#1E293B;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(f.name) + warn + '</div>' +
        '<div style="font-size:11px;color:#64748B;">' + sizeStr + '</div>' +
      '</div>' +
    '</div>';
  }
  html += '</div>';

  // 5. Success summary if everything is in safe zone
  var anyError = isCountExceeded || isTotalSizeExceeded || hasIndividualError;
  if (!anyError) {
    html += '<div style="margin-top:8px;padding:6px 10px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:8px;color:#065F46;font-size:11.5px;display:flex;align-items:center;gap:6px;">' +
      '<i class="fa-solid fa-circle-check text-success"></i> <span>ไฟล์ทั้งหมดอยู่ในเกณฑ์ปลอดภัย (พร้อมอัปโหลดเข้าสู่ Google Drive)</span>' +
      '</div>';
  }

  preview.innerHTML = html;
  preview.style.display = 'block';

  // 6. Real-time Button State Control
  if (submitBtn) {
    if (anyError) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = '0.5';
      submitBtn.style.cursor = 'not-allowed';
      submitBtn.title = 'กรุณาแก้ไขข้อผิดพลาดหรือลดขนาดไฟล์ก่อนส่งงาน';
    } else {
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
      submitBtn.removeAttribute('title');
    }
  }
}
window.previewSelectedFiles = previewSelectedFiles;

// ==========================================
// Frontend helper: Parse fileUrl JSON array or plain URL
// ==========================================
function parseFileUrlsFrontend(fileUrlStr) {
  if (!fileUrlStr) return [];
  var str = String(fileUrlStr).trim();
  var rawList = [];
  if (str.charAt(0) === '[') {
    try {
      var arr = JSON.parse(str);
      rawList = Array.isArray(arr) ? arr.filter(Boolean) : [str];
    } catch (e) {
      rawList = str.replace(/[\[\]"]/g, '').split(',').map(function(u) { return u.trim(); }).filter(Boolean);
    }
  } else if (str.indexOf(',') !== -1 && str.indexOf('http') !== -1) {
    rawList = str.split(',').map(function(u) { return u.trim(); }).filter(Boolean);
  } else {
    rawList = [str];
  }
  return rawList.map(function(u) { return cleanDriveViewUrl(u); }).filter(Boolean);
}

// ==========================================
// Render multi-file links (for inbox and portal)
// ==========================================
function renderFileLinks(fileUrlStr, labelPrefix) {
  var urls = parseFileUrlsFrontend(fileUrlStr);
  if (urls.length === 0) return '-';
  if (urls.length === 1) {
    return '<button type="button" class="btn btn-outline-primary btn-sm" onclick=\'openPdfViewer("' + escapeHtml(urls[0]) + '", "' + escapeHtml(labelPrefix || 'ไฟล์ผลงาน') + '")\'' + '><i class="fa-solid fa-file-lines"></i> ดูไฟล์</button>';
  }
  // Multiple files: render pill buttons
  var html = '<div style="display:flex;flex-wrap:wrap;gap:4px;">';
  for (var fi = 0; fi < urls.length; fi++) {
    html += '<button type="button" class="btn btn-outline-primary btn-sm" style="font-size:11px;padding:2px 8px;" onclick=\'openPdfViewer("' + escapeHtml(urls[fi]) + '", "' + escapeHtml(labelPrefix || 'ไฟล์ผลงาน') + ' (' + (fi + 1) + '/' + urls.length + ')")\'' + '>' +
      '<i class="fa-solid fa-file-lines"></i> ไฟล์ ' + (fi + 1) + '</button>';
  }
  html += '</div>';
  return html;
}
window.renderFileLinks = renderFileLinks;

function handleSubmitWorkForm(e) {
  if (e) e.preventDefault();
  var btn = document.getElementById('btnConfirmSubmitWork');

  try {
    var taskId = (document.getElementById('submitTaskId').value || '').trim();

    // Overdue Guard: Block submission if task is past deadline
    var targetTask = null;
    if (appState.tasks) targetTask = appState.tasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
    if (!targetTask && appState.portalTasks) targetTask = appState.portalTasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
    if (!targetTask && appState.assignerTasks) targetTask = appState.assignerTasks.find(function(t) { return String(t.taskId).trim() === String(taskId).trim(); });
    if (targetTask && isTaskOverdueFrontend(targetTask.dueDate)) {
      showOverdueLockPopup(taskId);
      return;
    }

    var teacherSelect = document.getElementById('submitTeacherSelect');
    var empId = (appState.loggedTeacher && appState.loggedTeacher.empId) ? appState.loggedTeacher.empId : (teacherSelect ? (teacherSelect.value || '').trim() : '');

    if (!empId) {
      showToast('กรุณาเลือกครู / ผู้ส่งงาน', 'warning');
      return;
    }

    var teacherName = '';
    if (appState.loggedTeacher && appState.loggedTeacher.empId) {
      teacherName = appState.loggedTeacher.fullName || (appState.loggedTeacher.prefix + appState.loggedTeacher.firstName + ' ' + appState.loggedTeacher.lastName);
    } else if (teacherSelect && teacherSelect.selectedIndex >= 0 && teacherSelect.options[teacherSelect.selectedIndex]) {
      var selectedOpt = teacherSelect.options[teacherSelect.selectedIndex];
      teacherName = selectedOpt.getAttribute('data-name') || selectedOpt.text.split('(')[0].trim();
    }

    var notes = (document.getElementById('submitNotes').value || '').trim();
    var directUrl = (document.getElementById('submitDirectUrl').value || '').trim();
    var fileInput = document.getElementById('submitFileInput');
    var selectedFiles = (fileInput && fileInput.files) ? Array.from(fileInput.files) : [];

    if (selectedFiles.length === 0 && !directUrl && !notes) {
      showToast('กรุณาแนบไฟล์ผลงาน หรือระบุลิงก์ หรือพิมพ์สรุปผลการดำเนินงาน', 'warning');
      return;
    }

    setButtonLoading(btn, true, null, 'กำลังส่งงาน...');

    var isResubmitMode = document.getElementById('resubmitModeContainer') && document.getElementById('resubmitModeContainer').style.display !== 'none';
    var uploadMode = 'replace';
    if (isResubmitMode) {
      var appendRadio = document.getElementById('resubmitModeAppend');
      if (appendRadio && appendRadio.checked) {
        uploadMode = 'append';
      }
    }

    var subData = {
      taskId: taskId,
      empId: empId,
      teacherName: teacherName,
      notes: notes,
      fileUrl: directUrl,
      uploadMode: uploadMode
    };

    // MULTI-FILE: Validate limits (Max 20 files, Max 15 MB per file, Max 30 MB total)
    var MAX_SUBMIT_FILES = 20;
    var MAX_TOTAL_FILES_BYTES = 30 * 1024 * 1024;
    var MAX_SINGLE_FILE_BYTES = 15 * 1024 * 1024;
    var allowedExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'txt', 'zip', 'rar'];

    if (selectedFiles.length > MAX_SUBMIT_FILES) {
      setButtonLoading(btn, false);
      showToast('จำนวนไฟล์เกินกำหนด: อนุญาตให้แนบได้สูงสุดไม่เกิน ' + MAX_SUBMIT_FILES + ' ไฟล์ต่อครั้ง (เลือกมา ' + selectedFiles.length + ' ไฟล์) กรุณาลดจำนวนไฟล์หรือบีบอัดเป็นไฟล์ ZIP', 'warning');
      return;
    }

    var totalBytes = 0;
    for (var vi = 0; vi < selectedFiles.length; vi++) {
      var vf = selectedFiles[vi];
      totalBytes += vf.size;
      if (vf.size > MAX_SINGLE_FILE_BYTES) {
        setButtonLoading(btn, false);
        showToast('ไฟล์ "' + vf.name + '" มีขนาดใหญ่เกินไป (จำกัดไม่เกิน 15 MB ต่อไฟล์)', 'warning');
        return;
      }
      var ext = vf.name.lastIndexOf('.') !== -1 ? vf.name.substring(vf.name.lastIndexOf('.') + 1).toLowerCase() : '';
      if (!ext || allowedExtensions.indexOf(ext) === -1) {
        setButtonLoading(btn, false);
        showToast('ไฟล์ "' + vf.name + '" ประเภทไม่ได้รับอนุญาต (รองรับเฉพาะ PDF, Word, Excel, PowerPoint, รูปภาพ, ZIP)', 'warning');
        return;
      }
    }

    if (totalBytes > MAX_TOTAL_FILES_BYTES) {
      setButtonLoading(btn, false);
      var totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
      showToast('ขนาดไฟล์รวมเกินกำหนด (' + totalMb + ' MB): ระบบจำกัดขนาดรวมทุกไฟล์ไม่เกิน 25 MB เพื่อป้องกันระบบขัดข้อง กรุณาลดขนาดไฟล์หรือบีบอัดเป็นไฟล์ ZIP', 'warning');
      return;
    }

    if (selectedFiles.length > 0) {
      showToast('กำลังอ่านและเตรียมอัปโหลด ' + selectedFiles.length + ' ไฟล์เข้า Google Drive...', 'info');

      // Read all files sequentially using recursive FileReader
      var fileDataArray = [];
      function readNextFile(index) {
        if (index >= selectedFiles.length) {
          // All files read — send to backend
          subData.files = fileDataArray;
          sendSubmissionToBackend(subData, btn);
          return;
        }
        var rf = selectedFiles[index];
        var reader = new FileReader();
        reader.onload = function(evt) {
          fileDataArray.push({
            fileBase64: evt.target.result,
            fileName: rf.name,
            fileType: rf.type || 'application/octet-stream'
          });
          readNextFile(index + 1);
        };
        reader.onerror = function() {
          setButtonLoading(btn, false);
          showToast('เกิดข้อผิดพลาดในการอ่านไฟล์ "' + rf.name + '"', 'error');
        };
        reader.readAsDataURL(rf);
      }
      readNextFile(0);
    } else {
      showToast('กำลังบันทึกการส่งงาน...', 'info');
      sendSubmissionToBackend(subData, btn);
    }
  } catch (err) {
    setButtonLoading(btn, false);
    console.error('handleSubmitWorkForm Error:', err);
    showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
  }
}

function sendSubmissionToBackend(subData, btn) {
  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        setButtonLoading(btn, false);
        if (res && res.success) {
          showToast(res.message || 'บันทึกการส่งงานเรียบร้อยแล้ว!', res.isResubmit ? 'info' : 'success');
          closeModal('modalSubmitWork');
          if (appState.pendingUrgentTasksAlert && appState.pendingUrgentTasksAlert.length > 0) {
            appState.pendingUrgentTasksAlert = appState.pendingUrgentTasksAlert.filter(function(item) {
              var ut = item.task || item;
              return String(ut.taskId || '').trim() !== String(subData.taskId || '').trim();
            });
          }
          if (appState.loggedTeacher) {
            loadTeacherAssignedTasks(appState.loggedTeacher.empId);
            fetchSubmissions(appState.loggedTeacher.empId);
          } else {
            fetchSubmissions();
          }
          refreshDashboardData(true);
        } else {
          showToast('เกิดข้อผิดพลาด: ' + (res ? res.message : 'Error'), 'error');
        }
      })
      .withFailureHandler(function(err) {
        setButtonLoading(btn, false);
        handleGasError(err);
      })
      .submitTaskWork(subData);
  } else {
    setTimeout(function() {
      setButtonLoading(btn, false);
      showToast('ส่งงานสำเร็จ (Mock Mode)', 'success');
      closeModal('modalSubmitWork');
    }, 600);
  }
}

// ==========================================
// 9. QUICK ACTIONS & SYNC UTILS
// ==========================================
function syncSheetData(silent) {
  var icon = document.getElementById('iconQuickRefresh');
  if (icon && icon.classList.contains('fa-spin')) return;
  if (icon) icon.classList.add('fa-spin');

  var spinTimer = setTimeout(function() {
    if (icon) icon.classList.remove('fa-spin');
  }, 12000);

  if (!silent) {
    showToast('กำลังเชื่อมต่อและซิงค์ฐานข้อมูลแบบ Real-time...', 'info');
  }

  if (typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        clearTimeout(spinTimer);
        if (icon) icon.classList.remove('fa-spin');
        if (res && res.success) {
          var statusText = document.getElementById('dbConnectionStatusText');
          if (statusText) statusText.innerText = 'Real-time (' + (res.timestamp || 'สด') + ')';
          
          if (res.dashboard) {
            appState.stats = res.dashboard.stats || {};
            appState.tasks = res.dashboard.recentTasks || [];
            renderDashboardStats(appState.stats);
            renderRecentTasksTable(appState.tasks);
          }

          if (res.teachers && res.teachers.length > 0) {
            var listEl = document.getElementById('teacherCheckboxesList');
            var isEmpty = !listEl || !listEl.children || listEl.children.length === 0;
            appState.teachers = res.teachers;
            if (isEmpty) {
              populateTeacherCheckboxes();
            }
          }

          if (res.submissions) {
            appState.submissions = res.submissions;
            if (appState.activeTab === 'submit-portal') {
              renderPortalSubmissionsHistory(res.submissions);
            }
          }

          if (res.personalTasks) {
            appState.portalTasks = res.personalTasks;
            updatePersonalKpi(res.personalTasks);
            filterPortalTasksByTab();
            // RC3 Fix: re-check guidance notifications every sync cycle (not only at login)
            if (appState.loggedTeacher) {
              checkAndShowGuidanceNotifications(res.personalTasks, appState.loggedTeacher);
            }
          } else if (appState.loggedTeacher) {
            loadTeacherAssignedTasks(appState.loggedTeacher.empId, false);
          }

          if (appState.activeTab === 'tasks') {
            fetchTasksList(appState.pagination.currentPage);
          }

          if (!silent) {
            showToast('ซิงค์ข้อมูลสดจากฐานข้อมูลกลาง เรียบร้อยแล้ว (อัปเดต ' + res.timestamp + ')', 'success');
          }
        } else {
          if (!silent) {
            showToast('ไม่สามารถซิงค์ข้อมูลได้', 'error');
          }
        }
      })
      .withFailureHandler(function(err) {
        clearTimeout(spinTimer);
        if (icon) icon.classList.remove('fa-spin');
        handleGasError(err);
      })
      .forceSyncBackend(appState.loggedTeacher ? appState.loggedTeacher.empId : '', !silent);
  } else {
    setTimeout(function() {
      clearTimeout(spinTimer);
      if (icon) icon.classList.remove('fa-spin');
      if (!silent) showToast('ซิงค์ข้อมูลสำเร็จ (Mock Mode)', 'success');
    }, 1000);
  }
}

function startRealtimeSyncEngine() {
  // M2 Fix: isSyncing flag prevents concurrent sync calls from overlapping
  // syncSheetData() already guards with spin-icon check; this adds an extra layer
  var isSyncing = false;

  function safeSyncSheetData() {
    if (isSyncing || document.hidden) return;
    var spinIcon = document.getElementById('iconQuickRefresh');
    if (spinIcon && spinIcon.classList.contains('fa-spin')) return; // Already syncing
    isSyncing = true;
    syncSheetData(true);
    // Auto-release after 15s safety timeout in case of failure
    setTimeout(function() { isSyncing = false; }, 15000);
  }

  // Also hook into syncSheetData success to release flag
  var _origSyncSheetData = window.syncSheetData;
  if (_origSyncSheetData) {
    window.syncSheetData = function(silent) {
      isSyncing = true;
      _origSyncSheetData(silent);
    };
  }

  setInterval(function() {
    if (!document.hidden) {
      isSyncing = false; // Release before each interval attempt
      safeSyncSheetData();
    }
  }, 60000);

  var lastSyncTime = Date.now();
  window.addEventListener('focus', function() {
    var now = Date.now();
    if (now - lastSyncTime > 30000) {
      lastSyncTime = now;
      isSyncing = false;
      safeSyncSheetData();
    }
  });

  document.addEventListener('visibilitychange', function() {
    if (!document.hidden) {
      var now = Date.now();
      if (now - lastSyncTime > 30000) {
        lastSyncTime = now;
        isSyncing = false;
        safeSyncSheetData();
      }
    }
  });

  document.addEventListener('click', function(e) {
    if (e.target && e.target.classList && e.target.classList.contains('modal-overlay')) {
      closeModal(e.target.id);
    }
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });
}

// ==========================================
// 10. UI MODAL & TOAST HELPERS
// ==========================================
function openModal(modalId) {
  var existingModals = document.querySelectorAll('.modal-overlay.show');
  existingModals.forEach(function(existing) {
    if (existing.id !== modalId) {
      existing.classList.remove('show');
      existing.removeAttribute('style');
    }
  });
  var el = document.getElementById(modalId);
  if (el) {
    el.removeAttribute('style');
    el.classList.add('show');
    el.style.display = 'flex';
    el.style.visibility = 'visible';
    el.style.opacity = '1';
  }
}

function closeModal(modalId) {
  var el = document.getElementById(modalId);
  if (el) {
    el.classList.remove('show');
    el.removeAttribute('style');
    // Clear iframe src when closing PDF viewer to stop background loading
    if (modalId === 'modalPdfViewer') {
      var frame = document.getElementById('pdfViewerFrame');
      if (frame) frame.src = '';
      window._pdfViewerActiveUrl = '';
    }
    if (modalId === 'modalTaskSubmissionsDownload' && !appState.isDownloadCancelled) {
      cancelDownloadModalOperation(false);
    }
  }
}

function closeAllModals() {
  if (!appState.isDownloadCancelled && appState.currentDownloadTaskId) {
    cancelDownloadModalOperation(false);
  }
  var modals = document.querySelectorAll('.modal-overlay');
  modals.forEach(function(el) {
    el.classList.remove('show');
    el.removeAttribute('style');
  });
}

var confirmDialogCallback = null;

function showConfirmDialog(options) {
  options = options || {};
  var title = options.title || 'ยืนยันการทำรายการ';
  var message = options.message || 'คุณต้องการดำเนินการต่อหรือไม่?';
  var confirmText = options.confirmText || 'ยืนยัน';
  var cancelText = options.cancelText || 'ยกเลิก';
  var isDanger = options.isDanger !== false;
  var icon = options.icon || (isDanger ? 'fa-trash-can' : 'fa-circle-question');
  var extraDetail = options.extraDetail || '';

  var titleEl = document.getElementById('confirmDialogTitle');
  var msgEl = document.getElementById('confirmDialogMessage');
  var iconEl = document.getElementById('confirmDialogIcon');
  var iconBox = document.getElementById('confirmDialogIconContainer');
  var btnConfirm = document.getElementById('btnConfirmAction');
  var btnCancel = document.getElementById('btnConfirmCancel');
  var extraEl = document.getElementById('confirmDialogExtraDetail');

  if (titleEl) titleEl.innerText = title;
  if (msgEl) msgEl.innerHTML = message;
  if (iconEl) iconEl.className = 'fa-solid ' + icon;

  if (iconBox) {
    if (isDanger) {
      iconBox.style.background = '#FEF2F2';
      iconBox.style.color = '#EF4444';
      iconBox.style.boxShadow = '0 0 0 10px rgba(239, 68, 68, 0.1)';
    } else {
      iconBox.style.background = '#EFF6FF';
      iconBox.style.color = '#3B82F6';
      iconBox.style.boxShadow = '0 0 0 10px rgba(59, 130, 246, 0.1)';
    }
  }

  if (btnConfirm) {
    btnConfirm.innerText = confirmText;
    btnConfirm.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';
  }

  if (btnCancel) {
    btnCancel.innerText = cancelText;
  }

  if (extraEl) {
    if (extraDetail) {
      extraEl.innerHTML = extraDetail;
      extraEl.style.display = 'block';
    } else {
      extraEl.style.display = 'none';
    }
  }

  confirmDialogCallback = options.onConfirm || null;
  openModal('modalCustomConfirm');
}

function closeConfirmDialog(isConfirmed) {
  closeModal('modalCustomConfirm');
  if (isConfirmed && typeof confirmDialogCallback === 'function') {
    var cb = confirmDialogCallback;
    confirmDialogCallback = null;
    cb();
  } else {
    confirmDialogCallback = null;
  }
}

function showToast(message, type, duration) {
  type = type || 'info';
  duration = duration || 3000;
  var container = document.getElementById('toastContainer');
  if (!container) return;

  var toast = document.createElement('div');
  toast.className = 'toast toast-' + type;

  var configMap = {
    success: {
      icon: '<i class="fa-solid fa-circle-check"></i>',
      title: 'ดำเนินการสำเร็จ'
    },
    error: {
      icon: '<i class="fa-solid fa-circle-exmark"></i>',
      title: 'เกิดข้อผิดพลาด'
    },
    warning: {
      icon: '<i class="fa-solid fa-triangle-exclamation"></i>',
      title: 'แจ้งเตือนระบบ'
    },
    info: {
      icon: '<i class="fa-solid fa-circle-info"></i>',
      title: 'ข้อมูลระบบ'
    }
  };

  var cfg = configMap[type] || configMap.info;

  toast.innerHTML = '' +
    '<div class="toast-icon-wrap">' + cfg.icon + '</div>' +
    '<div class="toast-content-wrap">' +
      '<div class="toast-title">' +
        '<span>' + cfg.title + '</span>' +
        '<button type="button" class="toast-close-btn" title="ปิดการแจ้งเตือน" onclick="this.closest(\x27.toast\x27).remove();">' +
          '<i class="fa-solid fa-xmark"></i>' +
        '</button>' +
      '</div>' +
      '<div class="toast-message">' + escapeHtml(message) + '</div>' +
    '</div>' +
    '<div class="toast-progress" style="animation-duration: ' + (duration / 1000) + 's;"></div>';

  container.appendChild(toast);

  // Trigger smooth entrance
  requestAnimationFrame(function() {
    toast.classList.add('show');
  });

  // Auto remove timer
  var dismissTimer = setTimeout(function() {
    toast.classList.remove('show');
    toast.classList.add('hide');
    setTimeout(function() {
      if (toast.parentNode) toast.remove();
    }, 280);
  }, duration);

  toast.addEventListener('mouseenter', function() {
    clearTimeout(dismissTimer);
    var p = toast.querySelector('.toast-progress');
    if (p) p.style.animationPlayState = 'paused';
  });

  toast.addEventListener('mouseleave', function() {
    var p = toast.querySelector('.toast-progress');
    if (p) p.style.animationPlayState = 'running';
    dismissTimer = setTimeout(function() {
      toast.classList.remove('show');
      toast.classList.add('hide');
      setTimeout(function() {
        if (toast.parentNode) toast.remove();
      }, 280);
    }, 2000);
  });
}

function handleGasError(err) {
  console.error('Server Error:', err);
  showToast('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์: ' + (err ? err.message || err.toString() : 'Unknown'), 'error');
}

function formatThaiDate(val, isFull) {
  if (!val) return '-';
  try {
    var d;
    if (val instanceof Date) {
      d = val;
    } else {
      var s = String(val).trim().split('T')[0];
      var del = s.indexOf('/') !== -1 ? '/' : (s.indexOf('-') !== -1 ? '-' : null);
      if (del) {
        var parts = s.split(del);
        if (parts.length === 3) {
          var p0 = parseInt(parts[0], 10);
          var p1 = parseInt(parts[1], 10);
          var p2 = parseInt(parts[2], 10);
          var y, m, day;
          if (parts[0].length === 4 || p0 > 1000) {
            // Format: YYYY-MM-DD or YYYY/MM/DD
            y = p0;
            m = p1 - 1;
            day = p2;
          } else {
            // Format: DD/MM/YYYY or DD-MM-YYYY
            day = p0;
            m = p1 - 1;
            y = p2;
          }
          if (y > 2400) y -= 543;
          d = new Date(y, m, day);
        } else {
          d = new Date(val);
        }
      } else {
        d = new Date(val);
      }
    }
    
    if (isNaN(d.getTime())) return String(val);
    
    var dayNum = d.getDate();
    var monthNum = d.getMonth() + 1;
    var beYear = d.getFullYear() + 543;
    
    var dd = (dayNum < 10 ? '0' : '') + dayNum;
    var mm = (monthNum < 10 ? '0' : '') + monthNum;

    var thaiFullMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    
    if (isFull) {
      return dayNum + ' ' + thaiFullMonths[d.getMonth()] + ' ' + beYear;
    }

    return dd + '/' + mm + '/' + beYear;
  } catch (e) {
    return String(val);
  }
}

function isTaskOverdueFrontend(dueDateVal) {
  if (!dueDateVal) return false;
  try {
    var d;
    if (dueDateVal instanceof Date) {
      d = new Date(dueDateVal.getTime());
      d.setHours(23, 59, 59, 999);
    } else {
      var s = String(dueDateVal).trim().split('T')[0];
      var del = s.indexOf('/') !== -1 ? '/' : (s.indexOf('-') !== -1 ? '-' : null);
      if (del) {
        var parts = s.split(del);
        if (parts.length === 3) {
          var p0 = parseInt(parts[0], 10);
          var p1 = parseInt(parts[1], 10);
          var p2 = parseInt(parts[2], 10);
          var y, m, day;
          if (parts[0].length === 4 || p0 > 1000) {
            y = p0; m = p1 - 1; day = p2;
          } else {
            day = p0; m = p1 - 1; y = p2;
          }
          if (y > 2400) y -= 543;
          d = new Date(y, m, day, 23, 59, 59, 999);
        } else {
          d = new Date(dueDateVal);
          d.setHours(23, 59, 59, 999);
        }
      } else {
        d = new Date(dueDateVal);
        d.setHours(23, 59, 59, 999);
      }
    }
    if (isNaN(d.getTime())) return false;
    return (new Date()).getTime() > d.getTime();
  } catch (e) {
    return false;
  }
}
window.isTaskOverdueFrontend = isTaskOverdueFrontend;

function getTaskDueDiffDays(dueDateVal) {
  if (!dueDateVal) return null;
  try {
    var d;
    if (dueDateVal instanceof Date) {
      d = new Date(dueDateVal.getTime());
    } else {
      var s = String(dueDateVal).trim().split('T')[0];
      var del = s.indexOf('/') !== -1 ? '/' : (s.indexOf('-') !== -1 ? '-' : null);
      if (del) {
        var parts = s.split(del);
        if (parts.length === 3) {
          var p0 = parseInt(parts[0], 10);
          var p1 = parseInt(parts[1], 10);
          var p2 = parseInt(parts[2], 10);
          var y, m, day;
          if (parts[0].length === 4 || p0 > 1000) {
            y = p0; m = p1 - 1; day = p2;
          } else {
            day = p0; m = p1 - 1; y = p2;
          }
          if (y > 2400) y -= 543;
          d = new Date(y, m, day);
        } else {
          d = new Date(dueDateVal);
        }
      } else {
        d = new Date(dueDateVal);
      }
    }
    if (isNaN(d.getTime())) return null;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var dueDay = new Date(d.getTime());
    dueDay.setHours(0, 0, 0, 0);
    var diffMs = dueDay.getTime() - today.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  } catch (e) {
    return null;
  }
}
window.getTaskDueDiffDays = getTaskDueDiffDays;

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderMockDashboard() {
  renderDashboardStats({
    totalTasks: 12,
    pending: 4,
    inProgress: 5,
    completed: 3,
    urgent: 2,
    departmentsCount: {
      'กลุ่มสาระฯ ภาษาไทย': 3,
      'กลุ่มสาระฯ คณิตศาสตร์': 4,
      'กลุ่มสาระฯ วิทยาศาสตร์และเทคโนโลยี': 5
    }
  });
}

// ==========================================
// GLOBAL FAIL-SAFE WINDOW ATTACHMENTS & ALIASES
// ==========================================
window.appState = appState;
window.switchTab = switchTab;
window.syncSheetData = syncSheetData;
window.refreshDashboardData = refreshDashboardData;
window.fetchDashboardCore = fetchDashboardCore;
window.renderDashboardStats = renderDashboardStats;
window.renderRecentTasksTable = renderRecentTasksTable;
window.renderWorkloadChart = renderWorkloadChart;
window.loadTeachers = loadTeachers;
window.populateTeacherCheckboxes = populateTeacherCheckboxes;
window.updateSelectedTeachersCount = updateSelectedTeachersCount;
window.filterTeachersByDepartment = filterTeachersByDepartment;
window.selectTeachersBySelectedDepartment = selectTeachersBySelectedDepartment;
window.populateTaskDepartmentDropdown = populateTaskDepartmentDropdown;
window.filterTeacherCheckboxes = filterTeacherCheckboxes;
window.toggleSelectAllTeachers = toggleSelectAllTeachers;
window.setButtonLoading = setButtonLoading;
window.updateProgressDisplay = updateProgressDisplay;
window.handleFormAssignTask = handleFormAssignTask;
window.sendTaskSaveToBackend = sendTaskSaveToBackend;
window.resetAssignForm = resetAssignForm;
window.handleSearchTasks = handleSearchTasks;
window.fetchTasksList = fetchTasksList;
window.renderAllTasksTable = renderAllTasksTable;
window.renderPaginationControls = renderPaginationControls;
window.openTaskDetails = openTaskDetails;
window.openTaskDetailsModal = openTaskDetails;
window.openPdfViewer = openPdfViewer;
window.closePdfViewer = closeAllModals;
window.openUpdateProgress = openUpdateProgress;
window.openAssignerGuidanceModal = openAssignerGuidanceModal;
window.handleConfirmUpdateProgress = handleConfirmUpdateProgress;
window.deleteTaskConfirm = deleteTaskConfirm;
window.renderTeacherLoginCard = renderTeacherLoginCard;
window.renderLoggedInTeacherPortal = renderLoggedInTeacherPortal;
window.handleTeacherPortalLogin = handleTeacherPortalLogin;
window.logoutTeacherPortal = logoutTeacherPortal;
window.loadTeacherAssignedTasks = loadTeacherAssignedTasks;
window.checkAndShowSmartNotifications = checkAndShowSmartNotifications;
window.checkAndShowGuidanceNotifications = checkAndShowGuidanceNotifications;
window.renderAndOpenGuidanceAlert = renderAndOpenGuidanceAlert;
window.handleDismissGuidanceAlert = handleDismissGuidanceAlert;
window.handleDismissNewTasksAlert = handleDismissNewTasksAlert;
window.renderAndOpenNewTasksAlert = renderAndOpenNewTasksAlert;
window.renderAndOpenDeadlineAlert = renderAndOpenDeadlineAlert;
window.triggerSubmitFromAlert = triggerSubmitFromAlert;
window.updatePersonalKpi = updatePersonalKpi;
window.changePortalFilterTab = changePortalFilterTab;
window.filterPortalTasksByTab = filterPortalTasksByTab;
window.filterPortalTasks = filterPortalTasksByTab;
window.renderPortalTeacherTasks = renderPortalTeacherTasks;
window.fetchSubmissions = fetchSubmissions;
window.renderPortalSubmissionsHistory = renderPortalSubmissionsHistory;
window.openAssignerFeedbackModal = openAssignerFeedbackModal;
window.openReviewSubmissionModal = openReviewSubmissionModal;
window.openDirectMessageModal = openDirectMessageModal;
window.openReviewModal = openReviewSubmissionModal;
window.handleConfirmReviewSubmission = handleConfirmReviewSubmission;
window.handleFormReviewSubmission = handleConfirmReviewSubmission;
window.deleteSubmissionConfirm = deleteSubmissionConfirm;
window.openSubmitWorkDialog = openSubmitWorkDialog;
window.handleSubmitWorkForm = handleSubmitWorkForm;
window.handleFormSubmitWork = handleSubmitWorkForm;
window.sendSubmissionToBackend = sendSubmissionToBackend;
window.populateAssignerOptions = populateAssignerOptions;
window.filterAssignerOptions = filterAssignerOptions;
window.handleAssignerLiveSearch = handleAssignerLiveSearch;
window.selectAssignerTeacher = selectAssignerTeacher;
window.clearSelectedAssigner = clearSelectedAssigner;
window.focusAssignerSearch = focusAssignerSearch;
window.updateDateDisplayBadges = updateDateDisplayBadges;
window.switchPortalSubTab = switchPortalSubTab;
window.renderAssignerTasksTable = renderAssignerTasksTable;
window.renderAssignerSubmissionsInbox = renderAssignerSubmissionsInbox;
window.checkAndShowAssignerNotifications = checkAndShowAssignerNotifications;
window.renderAndOpenNewSubmissionsAlert = renderAndOpenNewSubmissionsAlert;
window.startRealtimeSyncEngine = startRealtimeSyncEngine;
window.openModal = openModal;
window.closeModal = closeModal;
window.closeAllModals = closeAllModals;
window.showToast = showToast;
window.handleGasError = handleGasError;
window.escapeHtml = escapeHtml;
window.formatThaiDate = formatThaiDate;
window.formatToDDMMYYYY = formatToDDMMYYYY;
window.normalizeDateValue = normalizeDateValue;
window.initDatePickers = initDatePickers;
window.format5DigitId = format5DigitId;
window.format10DigitPhone = format10DigitPhone;
window.normalizeThaiName = normalizeThaiName;
window.renderTaskTemplatePills = renderTaskTemplatePills;
window.applyTaskTemplate = applyTaskTemplate;
window.saveCurrentFormAsTemplate = saveCurrentFormAsTemplate;
window.deleteCustomTemplate = deleteCustomTemplate;
window.openManageTemplatesModal = openManageTemplatesModal;
window.openCreateTemplateInModal = openCreateTemplateInModal;
window.toggleCreateTemplateForm = toggleCreateTemplateForm;
window.handleSaveNewTemplateFromModal = handleSaveNewTemplateFromModal;
window.renderManageTemplatesList = renderManageTemplatesList;
window.generateGoogleCalendarUrl = generateGoogleCalendarUrl;
window.openTaskInGoogleCalendar = openTaskInGoogleCalendar;
window.openCurrentTaskInGoogleCalendar = openCurrentTaskInGoogleCalendar;
window.openEditTaskForm = openEditTaskForm;
window.loadTaskSubmissionsProgress = loadTaskSubmissionsProgress;
window.refreshTaskSubmissionsProgress = refreshTaskSubmissionsProgress;
window.renderTaskSubmissionsProgress = renderTaskSubmissionsProgress;
window.filterAssigneesProgressByStatus = filterAssigneesProgressByStatus;
window.filterAssigneesProgressTable = filterAssigneesProgressTable;
window.renderAssigneesProgressTableRows = renderAssigneesProgressTableRows;
window.filterAssignerInboxByTask = filterAssignerInboxByTask;
window.buildMockTaskSubmissions = buildMockTaskSubmissions;
window.showConfirmDialog = showConfirmDialog;
window.closeConfirmDialog = closeConfirmDialog;
window.isSameEmpId = isSameEmpId;
window.format5DigitId = format5DigitId;
window.loadSubmissionAnalytics = loadSubmissionAnalytics;
window.refreshSubmissionAnalytics = refreshSubmissionAnalytics;
window.renderSubmissionAnalytics = renderSubmissionAnalytics;
window.filterSubmissionAnalytics = filterSubmissionAnalytics;
window.setSubAnalyticsFilter = setSubAnalyticsFilter;
window.toggleTaskSubDetail = toggleTaskSubDetail;
window.copyNotSubmittedTeachers = copyNotSubmittedTeachers;
window.showOverdueLockPopup = showOverdueLockPopup;
window.hasTeacherSubmittedTask = hasTeacherSubmittedTask;
window.downloadCurrentTaskSubmissionsZip = downloadCurrentTaskSubmissionsZip;
window.downloadTaskSubmissionsZipById = downloadTaskSubmissionsZipById;
window.openTaskSubmissionsDownloadModal = openTaskSubmissionsDownloadModal;
window.downloadSpecificTaskPart = downloadSpecificTaskPart;
window.downloadAllPartsSequentially = downloadAllPartsSequentially;
window.exportAndOpenDriveFolder = exportAndOpenDriveFolder;
window.downloadSingleFullZip = downloadSingleFullZip;
window.triggerDirectUrlDownload = triggerDirectUrlDownload;
window.saveAllPartsToMachineNow = saveAllPartsToMachineNow;
window.startPreloadSubmissionsParts = startPreloadSubmissionsParts;
window.fetchTaskPartWithCache = fetchTaskPartWithCache;
window.triggerSinglePartDownload = triggerSinglePartDownload;
window.markPartAsDownloadedInUI = markPartAsDownloadedInUI;
window.cancelDownloadModalOperation = cancelDownloadModalOperation;
window.preloadIndividualPartsSequentially = preloadIndividualPartsSequentially;
window.executeNextPartInteractiveStep = executeNextPartInteractiveStep;
window.openStandaloneMultiPartDownloadHub = openStandaloneMultiPartDownloadHub;
window.showDriveFolderReadyModal = showDriveFolderReadyModal;
window.copyDriveReadyLink = copyDriveReadyLink;

// Portal Left-Sidebar Sub-Menu Integration
(function() {
  function applyTasksPortalView(view) {
    if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) {
      view = 'submit-portal';
    }
    if (!view) return;
    if (['dashboard', 'assign-task', 'tasks', 'submit-portal'].indexOf(view) !== -1 && typeof switchTab === 'function') {
      switchTab(view);
    }
  }
  window.addEventListener('sitabutr:nav', function(ev) {
    var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
    applyTasksPortalView(v);
  });
  document.addEventListener('DOMContentLoaded', function() {
    if (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') {
      var iv = window.SitabutrSSO.getView();
      if (!iv && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) iv = 'submit-portal';
      if (iv) setTimeout(function() { applyTasksPortalView(iv); }, 120);
    }
    if (window.SitabutrSSO && typeof window.SitabutrSSO.getUser === 'function') {
      var ssoUser = window.SitabutrSSO.getUser();
      if (ssoUser && !ssoUser.isGuest && ssoUser.uid) {
        var curUid = appState.loggedTeacher ? String(appState.loggedTeacher.empId || '').trim().toUpperCase() : '';
        if (!appState.loggedTeacher || curUid !== String(ssoUser.uid).trim().toUpperCase()) {
          appState.loggedTeacher = {
            empId: ssoUser.uid,
            fullName: ssoUser.name || ssoUser.uid,
            department: ssoUser.roleGroup || 'ครูและบุคลากรทางการศึกษา',
            position: ssoUser.roleGroup || 'ครู/บุคลากร',
            phone: '-',
            loginTimestamp: Date.now()
          };
          try { localStorage.setItem('sittabut_logged_teacher', JSON.stringify(appState.loggedTeacher)); } catch (_e) {}
          setTimeout(function() {
            if (typeof renderLoggedInTeacherPortal === 'function') renderLoggedInTeacherPortal();
          }, 180);
        }
        var assignerTries = 0;
        var assignerTimer = setInterval(function() {
          assignerTries++;
          var sel = document.getElementById('selectTaskAssigner');
          if (sel && sel.value) { clearInterval(assignerTimer); return; }
          var teachers = (appState.teachers && appState.teachers.length > 0) ? appState.teachers : [];
          if (teachers.length > 0 && typeof selectAssignerTeacher === 'function') {
            selectAssignerTeacher(ssoUser.uid);
            clearInterval(assignerTimer);
          } else if (assignerTries >= 12) {
            clearInterval(assignerTimer);
          }
        }, 400);
      }
    }
  });
})();
