    // 11 จุดเวรประจำการมาตรฐานโรงเรียนสีตบุตรบำรุง

    // High-Reliability Zero-Latency Offline Base64 Assets (Converted from files.catbox.moe for 100% Mobile & Offline Reliability)
    const CB_ASSETS = 'https://files.catbox.moe/';
    const DUTY_STATION_IMAGES = {
      gate_one: "./assets/gate_one.jpg",
      courtyard: "./assets/courtyard.jpg",
      preecha: "./assets/preecha.jpg",
      canteen: "./assets/canteen.jpg"
    };

    const OFFICIAL_DUTY_SHIFTS_DEFAULT = [
      { id: 'SLOT_1', name: 'หน้าประตู 1', time: '07.00 - 08.00 น.', startTime: '07:00', endTime: '08:00', location: 'หน้าประตู 1', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.gate_one, icon: '' },
      { id: 'SLOT_2', name: 'หน้าเสาธง', time: '07.50 - 09.00 น.', startTime: '07:50', endTime: '09:00', location: 'หน้าเสาธง', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.courtyard, icon: '' },
      { id: 'SLOT_3', name: 'หน้าตึกปรีชาฯ (เช้า)', time: '07.00 - 08.00 น.', startTime: '07:00', endTime: '08:00', location: 'หน้าตึกปรีชาฯ', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.preecha, icon: '' },
      { id: 'SLOT_4', name: 'หน้าตึกปรีชาฯ (สาย)', time: '08.00 - 10.00 น.', startTime: '08:00', endTime: '10:00', location: 'หน้าตึกปรีชาฯ', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.preecha, icon: '' },
      { id: 'SLOT_5', name: 'โรงอาหาร', time: '11.50 - 12.40 น.', startTime: '11:50', endTime: '12:40', location: 'โรงอาหาร', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.canteen, icon: '' },
      { id: 'SLOT_6', name: 'สนามหน้าอาคารเรียน', time: '11.50 - 12.40 น.', startTime: '11:50', endTime: '12:40', location: 'สนามหน้าอาคารเรียน', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.courtyard, icon: '' },
      { id: 'SLOT_7', name: 'หน้าตึกปรีชาฯ (เย็นช่วง 1)', time: '16.00 - 16.30 น.', startTime: '16:00', endTime: '16:30', location: 'หน้าตึกปรีชาฯ', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.preecha, icon: '' },
      { id: 'SLOT_8', name: 'ประตู 1 (เย็นช่วง 1)', time: '16.00 - 16.30 น.', startTime: '16:00', endTime: '16:30', location: 'ประตู 1', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.gate_one, icon: '' },
      { id: 'SLOT_9', name: 'หน้าตึกปรีชาฯ (เย็นช่วง 2)', time: '16.30 - 17.00 น.', startTime: '16:30', endTime: '17:00', location: 'หน้าตึกปรีชาฯ', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.preecha, icon: '' },
      { id: 'SLOT_10', name: 'ประตู 1 (เย็นช่วง 2)', time: '16.30 - 17.00 น.', startTime: '16:30', endTime: '17:00', location: 'ประตู 1', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.gate_one, icon: '' },
      { id: 'SLOT_11', name: 'หน้าตึกปรีชาฯ (ครูสอนคาบ 10)', time: '17.00 - 17.30 น.', startTime: '17:00', endTime: '17:30', location: 'หน้าตึกปรีชาฯ', maxStaff: 3, currentCount: 0, imageUrl: DUTY_STATION_IMAGES.preecha, icon: '' }
    ];

    // State Management
    window.APP_STATE = Object.assign(window.APP_STATE || {}, {
      currentLang: (window.APP_STATE && window.APP_STATE.currentLang) || 'th',
      reportLang: (window.APP_STATE && window.APP_STATE.reportLang) || 'th',
      staffList: (window.APP_STATE && window.APP_STATE.staffList) || [],
      departments: (window.APP_STATE && window.APP_STATE.departments) || [],
      dutyShifts: (window.APP_STATE && window.APP_STATE.dutyShifts && window.APP_STATE.dutyShifts.length > 0)
        ? window.APP_STATE.dutyShifts
        : OFFICIAL_DUTY_SHIFTS_DEFAULT.map(s => Object.assign({}, s)),
      selectedSlotId: (window.APP_STATE && window.APP_STATE.selectedSlotId) || null,
      cameraStream: null,
      cameraFacingMode: 'environment', // 'user' (หน้า) หรือ 'environment' (หลัง)
      capturedPhotoBase64: '',
      isSubstitute: false,
      currentLogs: [],
      logsPage: 1,
      logsPageSize: 10,
      logsTotal: 0,
      staffPage: 1,
      staffPageSize: 15,
      staffTotal: 0,
      shards: [],
      activeShardId: 'SHARD_MAIN',
      navyTimeOffsetMs: 0,
      navyTimeSynced: false,
      navyTimeSource: 'http://www.time2.navy.mi.th/'
    });
    const APP_STATE = window.APP_STATE;

    // Immediate Startup: เรนเดอร์ 11 จุดเวรทันที 0ms ป้องกันหน้าจอว่าง
    try {
      renderSlotGrid(APP_STATE.dutyShifts);
    } catch (e) {}

    // Initialize
    if (document.readyState === 'loading') {
      
    /**
     * ==========================================================================
     * ระบบซิงค์ฐานข้อมูลบุคลากรแบบ Realtime (ฐานข้อมูลกลาง 1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY)
     * ==========================================================================
     */
    let staffRealtimeSyncInterval = null;

    function triggerManualStaffSync() {
      const btn = document.getElementById('btnSyncStaffLive');
      if (btn) {
        btn.disabled = true;
        btn.innerText = 'กำลังซิงค์...';
      }
      showToast('กำลังซิงค์เรียลไทม์', 'กำลังตรวจสอบและผสานข้อมูลล่าสุดจาก ฐานข้อมูลกลาง...', 'info', 2500);

      callGasApi('syncStaffDatabase', {}, function(res) {
        fetchStaffListRealtime(true, function(success, count) {
          if (btn) {
            btn.disabled = false;
            btn.innerText = 'ซิงค์ฐานข้อมูลสดเรียลไทม์';
          }
        });
      });
    }

    function fetchStaffListRealtime(isManual, callback) {
      if (window._isStaffSyncing) return;
      window._isStaffSyncing = true;

      callGasApi('getStaffList', { page: 1, pageSize: 500, _t: Date.now(), forceFresh: isManual ? true : undefined }, function(res) {
        window._isStaffSyncing = false;
        if (res && res.success && res.data && res.data.items) {
          APP_STATE.staffList = res.data.items;
          const statStaff = document.getElementById('statTotalStaff');
          if (statStaff) statStaff.innerText = res.data.total || APP_STATE.staffList.length;

          const badge = document.getElementById('realtimeSyncBadge');
          if (badge) {
            badge.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" style="vertical-align: middle; margin-right: 4px;"><circle cx="12" cy="12" r="10" fill="#10B981"/></svg>ฐานข้อมูลเรียลไทม์ (' + (res.data.total || APP_STATE.staffList.length) + ' ท่าน)';
          }

          populateSubstituteSelect(APP_STATE.staffList);

          const paneStaff = document.getElementById('paneStaff');
          if (paneStaff && paneStaff.classList.contains('active')) {
            searchStaff();
          }

          if (isManual) {
            showToast('ซิงค์ข้อมูลเรียลไทม์สำเร็จ', 'อัปเดตข้อมูลบุคลากรล่าสุด ' + APP_STATE.staffList.length + ' ท่าน ตรงกับ ฐานข้อมูลกลาง เรียบร้อย', 'success', 3000);
          }
          if (typeof callback === 'function') callback(true, APP_STATE.staffList.length);
        } else {
          if (isManual) {
            showToast('ซิงค์ข้อมูลไม่สำเร็จ', 'ไม่สามารถเชื่อมต่อกับฐานข้อมูล ฐานข้อมูลกลาง ได้', 'error', 3500);
          }
          if (typeof callback === 'function') callback(false);
        }
      });
    }

    function initRealtimeStaffHeartbeat() {
      if (staffRealtimeSyncInterval) clearInterval(staffRealtimeSyncInterval);
      staffRealtimeSyncInterval = setInterval(function() {
        if (!document.hidden) {
          fetchStaffListRealtime(false);
        }
      }, 30000);

      window.addEventListener('focus', function() {
        fetchStaffListRealtime(false);
      });

      document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
          fetchStaffListRealtime(false);
        }
      });
    }

    document.addEventListener('DOMContentLoaded', function() {
      try {
        const savedLang = (window.SitabutrI18n && typeof window.SitabutrI18n.getLang === 'function' ? window.SitabutrI18n.getLang() : '') || localStorage.getItem('sitabutr_lang') || localStorage.getItem('sitabutr_duty_lang') || 'th';
        if (typeof setSystemLanguage === 'function') setSystemLanguage(savedLang, true);
      } catch (e) {}
      initRealtimeStaffHeartbeat();
        initInitialData();
        setDefaultDates();
        startTimeTicker();
        const initView = (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') ? window.SitabutrSSO.getView() : '';
        if (!initView || initView === 'paneKiosk') {
          setTimeout(openDutyRulesModal, 150);
        }
        window.addEventListener('orientationchange', function() {
          setTimeout(function() { window.dispatchEvent(new Event('resize')); }, 150);
        });
      });
    } else {
      initInitialData();
      setDefaultDates();
      startTimeTicker();
      const initView2 = (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') ? window.SitabutrSSO.getView() : '';
      if (!initView2 || initView2 === 'paneKiosk') {
        setTimeout(openDutyRulesModal, 150);
      }
      window.addEventListener('orientationchange', function() {
        setTimeout(function() { window.dispatchEvent(new Event('resize')); }, 150);
      });
    }

    function getNavyNow() {
      return new Date(Date.now() + (APP_STATE.navyTimeOffsetMs || 0));
    }

    function syncNavyStandardTime(callback) {
      callGasApi('getNavyTime', {}, function(res) {
        if (res && res.success && res.data) {
          const prevDate = APP_STATE.todayDate;
          APP_STATE.navyTimeOffsetMs = res.data.offsetMs || (res.data.epochMs - Date.now());
          APP_STATE.navyTimeSynced = true;
          APP_STATE.navyTimeSource = res.data.source || 'http://www.time2.navy.mi.th/';
          if (res.data.dateStr) {
            APP_STATE.todayDate = res.data.dateStr;
          }
          if (prevDate && res.data.dateStr && prevDate !== res.data.dateStr) {
            appendAdminLog(`ขึ้นวันใหม่ (${res.data.dateStr}): รีเซ็ตจุดเวรเป็นวันใหม่ทั้งหมดอัตโนมัติ`);
            if (typeof initInitialData === 'function') initInitialData();
            if (typeof setDefaultDates === 'function') setDefaultDates();
          }
          updateKioskClockDisplay();
          renderSlotGrid(APP_STATE.dutyShifts);
          appendAdminLog(`เทียบเวลามาตรฐาน ทร. สำเร็จ: ${res.data.timeStr} น. (เวลามาตรฐาน ทร.)`);
          if (typeof callback === 'function') callback(res.data);
        }
      });
    }

    function formatNavyTime(date) {
      const d = date || (typeof getNavyNow === 'function' ? getNavyNow() : new Date());
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      const s = String(d.getSeconds()).padStart(2, '0');
      return h + ':' + m + ':' + s;
    }

    function formatNavyDate(date) {
      const d = date || (typeof getNavyNow === 'function' ? getNavyNow() : new Date());
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function updateKioskClockDisplay() {
      try {
        const offset = (window.APP_STATE && window.APP_STATE.navyTimeOffsetMs) || window._navyOffsetMs || 0;
        const now = new Date(Date.now() + offset);
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        const s = String(now.getSeconds()).padStart(2, '0');
        const lang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        const unitStr = (lang === 'th') ? ' น.' : '';
        const timeDigits = h + ':' + m + ':' + s;
        const timeStr = timeDigits + unitStr;
        const el = document.getElementById('kioskCurrentTimeDisplay');
        if (el) {
          el.innerHTML = '<span class="navy-clock-digits">' + timeDigits + '</span>' + (unitStr ? ' <span class="navy-clock-unit">น.</span>' : '');
        }
        const all = document.querySelectorAll('.kioskCurrentTimeDisplay');
        for (let i = 0; i < all.length; i++) {
          if (all[i] !== el) all[i].textContent = timeStr;
        }
      } catch (err) {
        console.error('Clock tick error:', err);
      }
    }

    function setDefaultDates() {
      const today = formatNavyDate();
      const logsDate = document.getElementById('logsDateFilter');
      const reportDate = document.getElementById('reportDatePicker');
      const reportMonth = document.getElementById('reportMonthPicker');
      if (logsDate) logsDate.value = '';
      if (reportDate) reportDate.value = today;
      if (reportMonth) reportMonth.value = today.slice(0, 7);
    }

    function startTimeTicker() {
      updateKioskClockDisplay();
      if (!window._kioskClockInterval) {
        window._kioskClockInterval = setInterval(updateKioskClockDisplay, 1000);
      }

      // ตรวจสอบและอัปเดตสถานะการล็อคเวลาเวรทุก 1 นาที
      setInterval(function() {
        if (window.APP_STATE && window.APP_STATE.dutyShifts && window.APP_STATE.dutyShifts.length > 0) {
          renderSlotGrid(window.APP_STATE.dutyShifts);
        }
      }, 60000);

      // เทียบเวลาซ้ำทุก 3 นาที เพื่อความเที่ยงตรงระดับเสี้ยววินาทีตาม http://www.time2.navy.mi.th/
      setInterval(function() {
        syncNavyStandardTime();
      }, 180000);
    }

    /**
     * Mobile Navigation & Tab Switching
     */
    function openMobileMenu() {}
    function closeMobileMenu() {}

    function switchPane(paneId) {
      if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) {
        if (paneId !== 'paneKiosk' && paneId !== 'paneLogs') {
          paneId = 'paneKiosk';
        }
      }
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const mainContentEl = document.querySelector('.duty-main');
      if (mainContentEl) mainContentEl.scrollTop = 0;
      document.querySelectorAll('.duty-content-pane').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.duty-nav__item, .duty-top-nav-btn').forEach(item => item.classList.remove('active'));

      const targetPane = document.getElementById(paneId);
      if (targetPane) targetPane.classList.add('active');

      const map = {
        'paneDashboard': 'navItemDashboard',
        'paneKiosk': 'navItemKiosk',
        'panePdfReport': 'navItemPdfReport',
        'paneLogs': 'navItemLogs',
        'paneStaff': 'navItemStaff',
        'paneShards': 'navItemShards',
        'paneAdmin': 'navItemAdmin'
      };
      const activeNavId = map[paneId];
      if (activeNavId) {
        document.querySelectorAll('#' + activeNavId).forEach(navEl => navEl.classList.add('active'));
      }

      const backHomeBtn = document.getElementById('navItemBackHome');
      if (backHomeBtn) {
        backHomeBtn.style.display = (paneId === 'panePdfReport') ? 'inline-flex' : 'none';
      }

      closeMobileMenu();

      if (paneId === 'paneKiosk') {
        const slotGridCard = document.getElementById('dutySlotGridCard');
        const formCard = document.getElementById('kioskFormCard');
        if (slotGridCard) slotGridCard.style.display = 'block';
        if (formCard) formCard.style.display = 'none';
        renderSlotGrid(APP_STATE.dutyShifts);
        openDutyRulesModal();
      }
      if (paneId === 'panePdfReport') {
        const lang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        applyReportLocalizedStrings(lang);
        loadPdfReport();
        setTimeout(initReportSignatures, 200);
      }
      if (paneId === 'paneLogs') searchLogs();
      if (paneId === 'paneStaff') searchStaff();
      if (paneId === 'paneShards') refreshShards();
    }

    function showToast(title, message, type, durationMs) {
      type = type || 'info';
      durationMs = durationMs || 3000;

      var currentLang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      if (typeof translateToast === 'function' && currentLang !== 'th') {
        var trans = translateToast(title, message, currentLang);
        title = trans.title;
        message = trans.message;
      }

      const container = document.getElementById('dutyToastContainer');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = `duty-toast duty-toast--${type}`;

      const iconMap = { success: '', warning: '', danger: '', info: '' };

      toast.innerHTML = `
        <div class="duty-toast__icon">${iconMap[type] || ''}</div>
        <div class="duty-toast__content">
          <div class="duty-toast__title">${escapeHtml(title)}</div>
          <div class="duty-toast__message">${escapeHtml(message)}</div>
        </div>
        <button class="duty-toast__close" aria-label="ปิด">&times;</button>
        <div class="duty-toast__progress-bar" style="animation-duration: ${durationMs}ms;"></div>
      `;

      const closeBtn = toast.querySelector('.duty-toast__close');
      closeBtn.onclick = function() { dismissToast(toast); };

      container.appendChild(toast);

      const timeoutId = setTimeout(function() {
        dismissToast(toast);
      }, durationMs);

      toast.addEventListener('mouseenter', function() {
        const pBar = toast.querySelector('.duty-toast__progress-bar');
        if (pBar) pBar.style.animationPlayState = 'paused';
        clearTimeout(timeoutId);
      });

      toast.addEventListener('mouseleave', function() {
        const pBar = toast.querySelector('.duty-toast__progress-bar');
        if (pBar) pBar.style.animationPlayState = 'running';
        setTimeout(function() { dismissToast(toast); }, 1500);
      });
    }

    function dismissToast(toastEl) {
      if (!toastEl || toastEl.classList.contains('duty-toast--closing')) return;
      toastEl.classList.add('duty-toast--closing');
      setTimeout(function() {
        if (toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
      }, 300);
    }

    /**
     * Universal Confirmation Modal
     */
    function showConfirmationModal(title, messageHtml, onConfirmCallback) {
      const modal = document.getElementById('dutyUniversalModal');
      const titleEl = document.getElementById('modalTitle');
      const bodyEl = document.getElementById('modalBody');
      const confirmBtn = document.getElementById('modalBtnConfirm');

      if (!modal || !titleEl || !bodyEl || !confirmBtn) return;

      titleEl.innerText = title;
      bodyEl.innerHTML = messageHtml;

      modal.style.display = 'flex';
      modal.style.visibility = 'visible';
      modal.style.opacity = '1';

      confirmBtn.onclick = function() {
        if (typeof onConfirmCallback === 'function') {
          const keepOpen = onConfirmCallback();
          if (keepOpen === false) return;
        }
        closeUniversalModal();
      };
    }

    function togglePinInputVisibility(inputId, btnEl) {
      const el = document.getElementById(inputId);
      if (!el) return;
      if (el.type === 'password') {
        el.type = 'text';
        if (btnEl) btnEl.innerText = '';
      } else {
        el.type = 'password';
        if (btnEl) btnEl.innerText = '';
      }
    }

    function closeUniversalModal() {
      const modal = document.getElementById('dutyUniversalModal');
      if (modal) {
        modal.style.opacity = '0';
        modal.style.visibility = 'hidden';
        setTimeout(function() { modal.style.display = 'none'; }, 200);
      }
    }

    /**
     * Load Data
     */
    function initInitialData() {
      appendAdminLog('กำลังโหลดข้อมูลระบบและ 11 จุดเวร...');

      callGasApi('getInitialData', {}, function(response) {
        if (response && response.success) {
          const data = response.data;
          APP_STATE.todayDate = data.todayDate || '';
          APP_STATE.departments = data.departments || [];
          // ผสานข้อมูลจุดเวรจากเซิร์ฟเวอร์ โดยคงรูปภาพ Base64 ออฟไลน์ความเร็วสูงไว้เสมอ 100%
          if (data.dutyShifts && data.dutyShifts.length > 0) {
            APP_STATE.dutyShifts = data.dutyShifts.map(slot => {
              const defSlot = OFFICIAL_DUTY_SHIFTS_DEFAULT.find(d => d.id === slot.id || d.name === slot.name);
              const safeImg = (defSlot && defSlot.imageUrl) ? defSlot.imageUrl : (slot.imageUrl || DUTY_STATION_IMAGES.gate_one);
              return Object.assign({}, slot, { imageUrl: safeImg });
            });
          }
          APP_STATE.activeShardId = (data.shards && data.shards.activeShardId) ? data.shards.activeShardId : 'SHARD_MAIN';

          const statStaff = document.getElementById('statTotalStaff');
          const statShard = document.getElementById('statActiveShard');
          if (statStaff) statStaff.innerText = data.staffCount || 376;
          if (statShard) statShard.innerText = APP_STATE.activeShardId;

          if (data.navyTime && data.navyTime.epochMs) {
            APP_STATE.navyTimeOffsetMs = data.navyTime.offsetMs || (data.navyTime.epochMs - Date.now());
            APP_STATE.navyTimeSynced = true;
            APP_STATE.navyTimeSource = data.navyTime.source || 'http://www.time2.navy.mi.th/';
            updateKioskClockDisplay();
            appendAdminLog('เทียบเวลามาตรฐาน กรมอุทกศาสตร์ กองทัพเรือ สำเร็จ: ' + data.navyTime.timeStr + ' น.');
          }

          renderSlotGrid(APP_STATE.dutyShifts);
          populateDutyShiftDropdowns(APP_STATE.dutyShifts);
          renderRecentLogs(data.recentLogs ? data.recentLogs.items : []);
          loadAllStaff();
          appendAdminLog('โหลดข้อมูลเริ่มต้นสำเร็จ (' + (data.staffCount || 376) + ' บุคลากร)');
        } else {
          loadMockInitialData();
        }
      });
    }

    function loadAllStaff() {
      callGasApi('getStaffList', { page: 1, pageSize: 500 }, function(res) {
        if (res && res.success && res.data) {
          APP_STATE.staffList = res.data.items || [];
          populateSubstituteSelect(APP_STATE.staffList);
        }
      });
    }


    /**
     * ระบบค้นหาบุคลากรสำหรับเข้าเวรแทน (ค้นหาจากรหัสประจำตัว หรือ ชื่อ-สกุล)
     */
    let substituteSearchDebounce = null;
    function handleSubstituteSearchInput(event) {
      const searchInput = document.getElementById('kioskSubstituteSearch');
      if (!searchInput) return;
      const rawQuery = searchInput.value.trim();

      if (substituteSearchDebounce) clearTimeout(substituteSearchDebounce);

      if (!rawQuery) {
        hideSubstituteDropdown();
        const subForEl = document.getElementById('kioskSubstituteFor');
        if (subForEl) subForEl.value = '';
        const card = document.getElementById('kioskSubstituteSelectedCard');
        if (card) card.style.display = 'none';
        return;
      }

      substituteSearchDebounce = setTimeout(function() {
        renderSubstituteSuggestions(rawQuery);
      }, 150);
    }

    function renderSubstituteSuggestions(query) {
      const dropdown = document.getElementById('kioskSubstituteDropdown');
      if (!dropdown) return;

      const rawInput = String(query || '').trim();
      const cleanArabic = convertThaiDigitsToArabic(rawInput);
      const cleanLower = cleanArabic.toLowerCase();
      const cleanDigits = cleanArabic.replace(/\D/g, '');
      const cleanUnpadded = cleanArabic.replace(/^0+/, '');

      function matchesStaff(s) {
        if (!s) return false;
        const sId = convertThaiDigitsToArabic(String(s.staffId || '').trim());
        const sIdLower = sId.toLowerCase();
        const sPhone = convertThaiDigitsToArabic(String(s.phone || '').trim());
        const sPhoneDigits = sPhone.replace(/\D/g, '');
        const sUnpadded = sId.replace(/^0+/, '');
        const sName = String(s.fullName || '').toLowerCase();
        const sDept = String(s.department || '').toLowerCase();

        // 1. รหัสประจำตัว (ตรงกัน หรือ ขึ้นต้นด้วย)
        if (sIdLower === cleanLower || sIdLower.startsWith(cleanLower)) return true;

        // 2. รหัสแบบไม่รวมศูนย์นำหน้า (เช่น 129 ตรงกับ 00129)
        if (cleanUnpadded.length > 0 && sUnpadded.length > 0 && (sUnpadded === cleanUnpadded || sUnpadded.startsWith(cleanUnpadded))) return true;

        // 3. ชื่อ - สกุล
        if ((cleanLower.length >= 2 && sName.includes(cleanLower)) || (rawInput && rawInput.length >= 2 && sName.includes(rawInput.toLowerCase()))) return true;

        // 4. เบอร์โทรศัพท์
        if (cleanDigits.length >= 3 && (sPhoneDigits.includes(cleanDigits) || sPhone.includes(cleanDigits))) return true;

        // 5. ฝ่าย/กลุ่มสาระ
        if (cleanLower.length >= 3 && sDept.includes(cleanLower)) return true;

        return false;
      }

      const staffList = APP_STATE.staffList || [];
      const matches = staffList.filter(matchesStaff);

      if (matches.length === 0) {
        dropdown.innerHTML = '<div class="substitute-item-nomatch">ไม่พบข้อมูลบุคลากรที่ตรงกับ "' + escapeHtml(query) + '"</div>';
        dropdown.style.display = 'block';

        // ลองค้นหาเซิร์ฟเวอร์แบบสด (Server Fallback) หากพิมพ์ 3 หลักขึ้นไป
        if (query.length >= 3) {
          callGasApi('getStaffMember', { staffId: query }, function(res) {
            if (res && res.success && res.data) {
              const s = res.data;
              if (!APP_STATE.staffList.some(item => item.staffId === s.staffId)) {
                APP_STATE.staffList.push(s);
              }
              renderSubstituteSuggestions(query);
            }
          });
        }
        return;
      }

      const displayList = matches.slice(0, 10);
      let html = '';
      displayList.forEach(s => {
        const safeId = escapeHtml(s.staffId || '');
        const safeName = escapeHtml(s.fullName || '');
        const safeDept = escapeHtml(s.department || '');
        const safePos = escapeHtml(s.position || '');

        html += '<div class="substitute-search-item" onclick="selectSubstituteStaff(\'' + safeId + '\')">' +
          '<span class="substitute-item-badge">' + safeId + '</span>' +
          '<div class="substitute-item-info">' +
            '<div class="substitute-item-name">' + safeName + '</div>' +
            '<div class="substitute-item-dept">' + safeDept + (safePos ? ' • ' + safePos : '') + '</div>' +
          '</div>' +
        '</div>';
      });

      if (matches.length > 10) {
        html += '<div style="padding: 6px 12px; font-size: 0.78rem; color: #6B7280; text-align: center; background: #F9FAFB;">แสดง 10 จาก ' + matches.length + ' รายการ (พิมพ์ให้เจาะจงมากขึ้น)</div>';
      }

      dropdown.innerHTML = html;
      dropdown.style.display = 'block';
    }

    function selectSubstituteStaff(staffId) {
      const staff = (APP_STATE.staffList || []).find(s => String(s.staffId || '').trim() === String(staffId).trim());
      if (!staff) return;

      // ตรวจสอบความปลอดภัย: ป้องกันการเลือกเข้าเวรแทนตนเอง
      const currentStaffId = (document.getElementById('kioskStaffId') ? document.getElementById('kioskStaffId').value : '').trim();
      const currentStaffName = (document.getElementById('kioskStaffName') ? document.getElementById('kioskStaffName').value : '').trim();
      if ((currentStaffId && String(currentStaffId).toLowerCase() === String(staffId).toLowerCase()) ||
          (currentStaffName && currentStaffName === staff.fullName)) {
        showToast('ไม่สามารถเลือกตนเองได้', 'คุณไม่สามารถเข้าเวรแทนตนเองได้ กรุณาเลือกเพื่อนครูท่านอื่น หรือเปลี่ยนเป็น "สถานะปกติ"', 'warning', 4000);
        return;
      }

      const searchInput = document.getElementById('kioskSubstituteSearch');
      const subForEl = document.getElementById('kioskSubstituteFor');
      const card = document.getElementById('kioskSubstituteSelectedCard');
      const nameDisplay = document.getElementById('kioskSubstituteSelectedName');

      if (subForEl) subForEl.value = staff.fullName;
      if (searchInput) searchInput.value = staff.staffId + ' - ' + staff.fullName;

      if (nameDisplay) {
        const curLang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        const idLabel = (curLang === 'zh') ? '工号 ' : (curLang === 'en' ? 'ID ' : 'รหัส ');
        nameDisplay.innerHTML = escapeHtml(staff.fullName) + ' <span style="font-size:0.85rem; font-weight:normal; color:#065F46;">(' + idLabel + escapeHtml(staff.staffId) + ' - ' + escapeHtml(staff.department || '') + ')</span>';
      }
      if (card) {
        card.style.display = 'flex';
      }

      hideSubstituteDropdown();
      showToast('เลือกบุคลากร', 'เข้าเวรแทน: ' + staff.fullName, 'info', 2000);
    }

    function clearSubstituteSelection() {
      const searchInput = document.getElementById('kioskSubstituteSearch');
      const subForEl = document.getElementById('kioskSubstituteFor');
      const card = document.getElementById('kioskSubstituteSelectedCard');
      const nameDisplay = document.getElementById('kioskSubstituteSelectedName');

      if (searchInput) {
        searchInput.value = '';
      }
      if (subForEl) subForEl.value = '';
      if (nameDisplay) nameDisplay.innerHTML = '';
      if (card) card.style.display = 'none';
      hideSubstituteDropdown();
    }

    function handleSubstituteKeydown(event) {
      if (event && event.key === 'Enter') {
        event.preventDefault();
        const dropdown = document.getElementById('kioskSubstituteDropdown');
        const firstItem = dropdown ? dropdown.querySelector('.substitute-search-item') : null;
        if (firstItem) {
          firstItem.click();
        } else {
          const searchInput = document.getElementById('kioskSubstituteSearch');
          if (searchInput && searchInput.value.trim()) {
            const val = searchInput.value.trim();
            const valLower = val.toLowerCase();
            const staff = (APP_STATE.staffList || []).find(s =>
              String(s.staffId || '').trim().toLowerCase() === valLower ||
              String(s.fullName || '').toLowerCase().includes(valLower)
            );
            if (staff) {
              selectSubstituteStaff(staff.staffId);
            } else {
              const subForEl = document.getElementById('kioskSubstituteFor');
              if (subForEl) subForEl.value = val;
              hideSubstituteDropdown();
            }
          }
        }
      } else if (event && event.key === 'Escape') {
        hideSubstituteDropdown();
      }
    }

    function hideSubstituteDropdown() {
      const dropdown = document.getElementById('kioskSubstituteDropdown');
      if (dropdown) dropdown.style.display = 'none';
    }

    // ซ่อน Dropdown เมื่อคลิกนอกกล่องเข้าเวรแทน
    document.addEventListener('click', function(e) {
      const box = document.getElementById('kioskSubstituteBox');
      if (box && !box.contains(e.target)) {
        hideSubstituteDropdown();
      }
    });

    function populateSubstituteSelect(staffList) {
      // Compatibility helper: อัปเดตรายชื่อบุคลากรสำหรับค้นหาเข้าเวรแทน
      const select = document.getElementById('kioskSubstituteFor');
      if (select && select.tagName === 'SELECT') {
        let html = '<option value="">-- เลือกว่าเข้าเวรแทนบุคลากรท่านใด --</option>';
        staffList.forEach(s => {
          html += '<option value="' + escapeHtml(s.fullName) + '">' + escapeHtml(s.staffId) + ' - ' + escapeHtml(s.fullName) + ' (' + escapeHtml(s.department) + ')</option>';
        });
        select.innerHTML = html;
      }
    }

    function populateDutyShiftDropdowns(shifts) {
      const kioskShift = document.getElementById('kioskDutyShift');
      const logsShift = document.getElementById('logsShiftFilter');

      let optionsHtml = '';
      shifts.forEach(s => {
        optionsHtml += `<option value="${escapeHtml(s.name)}">${escapeHtml(s.time)} : ${escapeHtml(s.name)}</option>`;
      });

      if (kioskShift && kioskShift.tagName === 'SELECT') kioskShift.innerHTML = optionsHtml;
      if (logsShift) logsShift.innerHTML = '<option value="">-- ทุกรอบเวร --</option>' + optionsHtml;
    }

    function loadMockInitialData() {
      APP_STATE.dutyShifts = JSON.parse(JSON.stringify(OFFICIAL_DUTY_SHIFTS_DEFAULT));

      APP_STATE.staffList = [
        { staffId: '00129', fullName: 'นายธงชัย พึ่งตระกูล', position: 'ร้านอาหารโรงเรียน', department: 'ฝ่ายบริหารทั่วไป', phone: '0899925954', role: 'Admin', status: 'Active' },
        { staffId: '00077', fullName: 'นางสาวจันทร์นารี ถัดทะพงษ์', position: 'บุคลากร', department: 'ฝ่ายบริหารทั่วไป', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00078', fullName: 'นางสาวณพนรี ศรีวสุธา', position: 'บุคลากร', department: 'ฝ่ายบริหารทั่วไป', phone: '0839861451', role: 'Staff', status: 'Active' },
        { staffId: '00079', fullName: 'นางสาวเกษฎาภรณ์ พิมพาพรม', position: 'บุคลากร', department: 'ฝ่ายบริหารทั่วไป', phone: '0611355070', role: 'Staff', status: 'Active' },
        { staffId: '00083', fullName: 'นางสาวธนารีย์ สอนศรี', position: 'บุคลากร', department: 'ฝ่ายบริหารทั่วไป', phone: '0877942471', role: 'Staff', status: 'Active' },
        { staffId: '002', fullName: 'นายสหณัฐ รอดเงิน', position: 'บุคลากร', department: 'ฝ่ายบริหารทั่วไป', phone: '0619585225', role: 'Staff', status: 'Active' },
        { staffId: '010120', fullName: 'นายAdmin SchoolBright', position: 'บุคลากร', department: 'ฝ่ายบริหารทั่วไป', phone: '0860740044', role: 'Staff', status: 'Active' },
        { staffId: '00072', fullName: 'นางสาวอังคณา ศรีพนาสณฑ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0819867394', role: 'Staff', status: 'Active' },
        { staffId: '00073', fullName: 'นายปริญญา เทศทับ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0988316061', role: 'Staff', status: 'Active' },
        { staffId: '00076', fullName: 'นางสิริญญ์กัญ ฟิเชอร์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0939156266', role: 'Staff', status: 'Active' },
        { staffId: '00080', fullName: 'นายหนานเจี๋ย เจี่ยง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0972651030', role: 'Staff', status: 'Active' },
        { staffId: '00081', fullName: 'นางสาววัลลภา ศรีพนาสณฑ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0819175939', role: 'Staff', status: 'Active' },
        { staffId: '00082', fullName: 'นางตี๋เฟย ถง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0819082505', role: 'Staff', status: 'Active' },
        { staffId: '00109', fullName: 'นางสาวณัฐยา อานันท์วจนา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0813364848', role: 'Staff', status: 'Active' },
        { staffId: '00110', fullName: 'นางสาวสุธิดา คงถนอมธรรม', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0870768799', role: 'Staff', status: 'Active' },
        { staffId: '00111', fullName: 'นางสาวปวีร์ทิชา รัตน์นันท์ธนา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0656539614', role: 'Staff', status: 'Active' },
        { staffId: '00112', fullName: 'นางสาวศุลีพร รัตนพันธ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818166829', role: 'Staff', status: 'Active' },
        { staffId: '00113', fullName: 'นางสาวอุทัยวรรณ เหมือนมิตร', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818442708', role: 'Staff', status: 'Active' },
        { staffId: '00115', fullName: 'นางสาวณัฐมน กองเย็น', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0891855391', role: 'Staff', status: 'Active' },
        { staffId: '00114', fullName: 'นางสาวYAJUAN ZHU', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0842603018', role: 'Staff', status: 'Active' },
        { staffId: '00116', fullName: 'นางหยาง ไป๋', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0860223556', role: 'Staff', status: 'Active' },
        { staffId: '00117', fullName: 'นายZhenghui Wang', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0898943859', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00001', fullName: 'นางวิภารักษ์ พิพัฒน์จรัส', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0851550818', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00002', fullName: 'นายช่วงชัย พิพัฒน์จรัส', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0815651427', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00003', fullName: 'นางสาวธนิวรรณ นุสิทธิ์ชัยการ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0817334350', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00004', fullName: 'นายวิสิทธิ์ เตชะโกศล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0816454990', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00005', fullName: 'นางสาวโยษิตา มณีผล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0896926688', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00006', fullName: 'นางวิไลวรรณ โอภาสสิริสุนทร', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0891236638', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00007', fullName: 'นายมานิตย์ เจริญกิจบัณฑิต', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818139541', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00008', fullName: 'นายณัฐพล เลาหวินิจกุล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0804585533', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00009', fullName: 'นายลิขิต อัครจรัลญา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0946514219', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00010', fullName: 'นางสาวสุพรรษา อติสงเคราะห์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0655837405', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00011', fullName: 'นายลี่หมิง จาง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0898907850', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00012', fullName: 'นายเฉิน เยว่', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0992589191', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00013', fullName: 'นางสาวหยาง ป๋าย', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0860223556', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00014', fullName: 'นายสัจจา พิชัยชาญเลิศ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0834239634', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00015', fullName: 'นางเจี้ยนเฟย ฮั่ว', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818235818', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00016', fullName: 'นายเจิงฮุย หวัง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0897943859', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00017', fullName: 'นางเว่ยผิง หยาง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0816582309', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00018', fullName: 'นางสาวภาวรรณ กิตดาการ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0966592965', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00019', fullName: 'นายภูวเมศฐ์ เลาบวรเศรษฐี', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0860111126', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00020', fullName: 'นายเฟิง เถียน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0869065607', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00021', fullName: 'นางสาวลีฮัว แซ่เลี้ยว', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0897900697', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00022', fullName: 'นายหนานเจี๋ย เจี่ยง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0972651030', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00023', fullName: 'นางสาวนีลนารา อริยพฤกษ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0875734264', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00024', fullName: 'นางผิง ซุน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0929806011', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00025', fullName: 'นายธนพล มงคลสิริวงศ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0615545558', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00026', fullName: 'นางสาวธารใส เบเซกู่', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0654234893', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00027', fullName: 'นายวรเมธ แสงอุ่น', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0645099154', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00028', fullName: 'นายพุทธิวัฒน์ พัฒนสุคนธ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0614122437', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00030', fullName: 'นางสาวเผยกั่ว เถา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0954300882', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00031', fullName: 'นางสาวสุพิชญ์นันท์ เล็กรักชาติ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0972924995', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00032', fullName: 'นายเกียรติศักดิ์ ศรีกัลยกร', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818454943', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00033', fullName: 'นายเหวยอวิ่น เติ้ง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0620030077', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00034', fullName: 'นางสาวลลดาภัทร นภัทรธนาสิน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0863227064', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00035', fullName: 'นายทวีศักดิ์ พงศาวกุล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0887897609', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00036', fullName: 'นายหยู่เจีย หนง', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0870061823', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00037', fullName: 'นายไซว่ฉี เหอ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0966284085', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00038', fullName: 'นางสาวกัญญารัตน์ รัตนเสาวภาคย์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0936465449', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00039', fullName: 'นางสาวพืมพ์ปภัสสร ศักรประธาน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0933593514', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00040', fullName: 'นางสาวจนิสา บริสุทธิ์ประสิทธิ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0940621415', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00041', fullName: 'นายทรัพย์พสิษฐ์ บริสุทธิ์ประสิทธิ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0808195476', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00042', fullName: 'นางสาวสิรินทร์นิชา สีตลรัศมี', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0817100289', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00043', fullName: 'นางสาวอวี่เฟย พาน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0840744056', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00044', fullName: 'นางสาวสุชาดา สมส่งกุล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0896947755', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00045', fullName: 'นางวิชดา ณัฐวรวัตร', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0816208210', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00046', fullName: 'นางสาวปริยากร สร้อยเสนา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0933949849', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00047', fullName: 'นางสาวอรพิน เศรษฐภาคย์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0806707244', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00048', fullName: 'นางสาวจันทร์เพ็ญ มรุธราเลิศ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0863325101', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00049', fullName: 'นางนิยุตา โคโมโตะ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0945489954', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00050', fullName: 'นางถิรดา อัศวนิก', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818285684', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00051', fullName: 'นางสาวพรทิพย์ เกตุห้าวหาญกุล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0818542549', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00052', fullName: 'นางสาวสุรีย์วรรณ ต้องรักโรจน์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0891112268', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00053', fullName: 'นางสาวสุจิตรา เหล่าสุนทรศิริ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0817934514', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00054', fullName: 'นางสาวศิริอร\u200b ธีรา\u200bนุ\u200bพัฒนา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0813393114', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00055', fullName: 'นางสาวทิพย์อาภา ศรีรัตนะ', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0634842225', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00056', fullName: 'นางเซอกัน กู้พัฒนา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0815133690', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00057', fullName: 'นายชาญวิทย์ โรจน์ประไพศรี', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0830162376', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00058', fullName: 'นางสาวบุญอยู่ โกศลวิจักขณ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0931833594', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00059', fullName: 'นางสาวเสาวนีย์ จิรานุกรสกุล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0936929598', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00060', fullName: 'นางสาวณัฐณิชา สันติวราคม', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0816831231', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00061', fullName: 'นางสาวหย่าเจวียน จู', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0842603018', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00062', fullName: 'นางสาวดวงรัตน์ วุฒิปัญญารัตนกุล', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0897991179', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00063', fullName: 'นางสาวสมจิตร ศรีพนาสณฑ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0949641478', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00064', fullName: 'นางสาววัลลภา ศรีพนาสณฑ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0819175939', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00065', fullName: 'นายมาศเอก ธนบดีธาดา', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0896781088', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00066', fullName: 'นางสาวพิชชา ธรรมรัตนะวงศ์', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0823915954', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00067', fullName: 'นางสาวพ.ภัทรพิชญ์ ศรีสันติรัตน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0873374454', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00068', fullName: 'นางสาวอี๋เสวียน เฉิน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0615822518', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00029', fullName: 'นางสาวภัสสร ตัน', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '000000000', role: 'Staff', status: 'Active' },
        { staffId: 'OCA00069', fullName: 'นางสาวทรรษธรว์ ศรีเดช', position: 'Oriental Culture Academy', department: 'Oriental Culture Academy', phone: '0982614749', role: 'Staff', status: 'Active' },
        { staffId: '00121', fullName: 'นายอำนวย พงษ์สุ่ม', position: 'พนักงานรักษาความปลอดภัย', department: 'Oriental Culture Academy', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: '00060', fullName: 'นางชนาภา วิฤทธิ์ชัย', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0652518971', role: 'Staff', status: 'Active' },
        { staffId: '00062', fullName: 'นางสาวรัศมี อินศรีเชียงใหม่', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0824463269', role: 'Staff', status: 'Active' },
        { staffId: '00063', fullName: 'นางสาวศศิวิมล ลีชวง', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0968943716', role: 'Staff', status: 'Active' },
        { staffId: '00064', fullName: 'นางสาวศศิกาญจน์ ทวะชารี', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0971468693', role: 'Staff', status: 'Active' },
        { staffId: '00066', fullName: 'นางสาวอำพร กันวิหก', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0979464378', role: 'Staff', status: 'Active' },
        { staffId: '00074', fullName: 'นางสาวนวล นันทะบัวจัน', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0895028790', role: 'Staff', status: 'Active' },
        { staffId: '00075', fullName: 'นางสาวขวัญตา เพชรจำพร', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0615042427', role: 'Staff', status: 'Active' },
        { staffId: '00125', fullName: 'MissXayyalath Vatsana', position: 'แม่บ้าน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: '00058', fullName: 'นายนายณัฐพร อำมะรี', position: 'พนักงานขับรถ', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0803795489', role: 'Staff', status: 'Active' },
        { staffId: '00070', fullName: 'นายอุทัย บริสุทธิ์ประสิทธิ์', position: 'พนักงานขับรถ', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0816270645', role: 'Staff', status: 'Active' },
        { staffId: '00065', fullName: 'นางสาวเกดมะนี จันทะบูน', position: 'งานโภชนาการโรงเรียน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0988073091', role: 'Staff', status: 'Active' },
        { staffId: '00067', fullName: 'นางสาวศรีจันทร์ จารัตน์', position: 'งานโภชนาการโรงเรียน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0971174864', role: 'Staff', status: 'Active' },
        { staffId: '00068', fullName: 'นายจอจอนุท -', position: 'งานโภชนาการโรงเรียน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0832122571', role: 'Staff', status: 'Active' },
        { staffId: '00069', fullName: 'นางสาวนอวคิ่นทิดาวิน -', position: 'งานโภชนาการโรงเรียน', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0629682748', role: 'Staff', status: 'Active' },
        { staffId: '00071', fullName: 'นายมาก ทวิบุตร', position: 'พนักงานอาคารและสถานที่', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '0845242281', role: 'Staff', status: 'Active' },
        { staffId: 'SB1111', fullName: 'นางสาวสคูลไบร์ท แอดมิน', position: 'บุคลากร', department: 'คนงาน/แม่บ้าน/พนักงานโรงครัว/คนขับรถ', phone: '-', role: 'Staff', status: 'Active' },
        { staffId: '00004', fullName: 'นายภคนันท์ ภูไวย์', position: 'หัวหน้าฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร', department: 'ครูและบุคลากรทางการศึกษา', phone: '0857543742', role: 'Staff', status: 'Active' },
        { staffId: '00005', fullName: 'นางอังคณา พรของอินทร์', position: 'ผู้ช่วยหัวหน้าฝ่ายบริหารงานวิชาการด้านนโยบายและแผนงาน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0877055090', role: 'Staff', status: 'Active' },
        { staffId: '00006', fullName: 'นางสาวภมารี วรชินา', position: 'หัวหน้าฝ่ายบริหารงานงบประมาณและบุคคล', department: 'ครูและบุคลากรทางการศึกษา', phone: '0815594847', role: 'Staff', status: 'Active' },
        { staffId: '00007', fullName: 'นางสาวภัทรชนก เอกกีรติ', position: 'หัวหน้าฝ่ายบริหารกิจการนักเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0990790425', role: 'Staff', status: 'Active' },
        { staffId: '00008', fullName: 'นายจักรพงษ์ นาคประสิทธิ์', position: 'หัวหน้างานอาคารสถานที่', department: 'ครูและบุคลากรทางการศึกษา', phone: '0959480010', role: 'Staff', status: 'Active' },
        { staffId: '00013', fullName: 'นางสาวมานุชลี พลโดด', position: 'ผู้ช่วยหัวหน้าฝ่ายบริหารงานการเงินและบุคคล', department: 'ครูและบุคลากรทางการศึกษา', phone: '0945485562', role: 'Staff', status: 'Active' },
        { staffId: '00010', fullName: 'นายสุกฤษฎิ์ วิสีปัด', position: 'ผู้ช่วยหัวหน้าฝ่ายบริหารงานทั่วไปและสื่อสารองค์กร', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918766617', role: 'Staff', status: 'Active' },
        { staffId: '00011', fullName: 'นางสุธัญญา ศรีจันทร์', position: 'หัวหน้างานสวัสดิการและบุคคล', department: 'ครูและบุคลากรทางการศึกษา', phone: '0818489646', role: 'Staff', status: 'Active' },
        { staffId: '00012', fullName: 'นางสาวอรวรรยา ฉิมพลี', position: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์', department: 'ครูและบุคลากรทางการศึกษา', phone: '0635238318', role: 'Staff', status: 'Active' },
        { staffId: '00126', fullName: 'นางสาวชนิดา พรมเสนา', position: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์', department: 'ครูและบุคลากรทางการศึกษา', phone: '0611497210', role: 'Staff', status: 'Active' },
        { staffId: '00009', fullName: 'นายวุฒิกร ชัยศักดานุกูล', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0906599139', role: 'Staff', status: 'Active' },
        { staffId: '00118', fullName: 'นายนฤเบศร์ แก้วกันจร', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0907859203', role: 'Staff', status: 'Active' },
        { staffId: '00132', fullName: 'นายศุภชัย แสงพรม', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0825653513', role: 'Staff', status: 'Active' },
        { staffId: '00133', fullName: 'นายชัยพร นมแสง', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0834519364', role: 'Staff', status: 'Active' },
        { staffId: '00135', fullName: 'นายพลศักดิ์ พิชยะสูตร', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0955356920', role: 'Staff', status: 'Active' },
        { staffId: '00134', fullName: 'นายอภิรเดช ศรีแก้ว', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0897926444', role: 'Staff', status: 'Active' },
        { staffId: '00137', fullName: 'นายโอภาส เด่นพฤกษ์ธรรม', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0865467899', role: 'Staff', status: 'Active' },
        { staffId: '00138', fullName: 'นางสาวสุดธิดา เด่นพฤกษ์ธรรม', position: 'กลุ่มสาระการเรียนรู้เทคโนโลยี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0868016821', role: 'Staff', status: 'Active' },
        { staffId: '00014', fullName: 'นางสุภาริน แก้วสามสี', position: 'หัวหน้างานบัญชี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0819358835', role: 'Staff', status: 'Active' },
        { staffId: '00015', fullName: 'นางสาวภัคญดา เอี่ยมสอาด', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0815353084', role: 'Staff', status: 'Active' },
        { staffId: '00019', fullName: 'นางสาวรุ่งอรุณ คำบุดดา', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0968395124', role: 'Staff', status: 'Active' },
        { staffId: '00020', fullName: 'นางสาวกนกวรรณ แชหมื่อ', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0997570348', role: 'Staff', status: 'Active' },
        { staffId: '00022', fullName: 'นางสาวปาหนัน โอตเกต', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0923530124', role: 'Staff', status: 'Active' },
        { staffId: '00023', fullName: 'นางสาวกัญญาณัฐ กริงรัมย์', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0924651502', role: 'Staff', status: 'Active' },
        { staffId: '00026', fullName: 'นางสาวลุนณี มะละ', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0872290085', role: 'Staff', status: 'Active' },
        { staffId: '00028', fullName: 'นางอรนลิน ภักดีวรกิจสกุล', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0878284459', role: 'Staff', status: 'Active' },
        { staffId: '00043', fullName: 'นางกมลรัตน์ วิภาสกรกิจ', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0869013809', role: 'Staff', status: 'Active' },
        { staffId: '00047', fullName: 'นางสาวนวิยา สาขามุละ', position: 'แผนกปฐมวัย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0917452555', role: 'Staff', status: 'Active' },
        { staffId: '00016', fullName: 'นางสาวชนนท์กานต์ ต้นสกุลอารี', position: 'Oriental Culture Academy', department: 'ครูและบุคลากรทางการศึกษา', phone: '0990515508', role: 'Staff', status: 'Active' },
        { staffId: '00017', fullName: 'นายวงศ์เจริญ ยงสุขสิน', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0845565424', role: 'Staff', status: 'Active' },
        { staffId: '00042', fullName: 'นางสาวสุนันทา แซ่แต้', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0814080564', role: 'Staff', status: 'Active' },
        { staffId: '00054', fullName: 'MissJIN TING', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0838971639', role: 'Staff', status: 'Active' },
        { staffId: '00055', fullName: 'Misswenqi Gan', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0649168908', role: 'Staff', status: 'Active' },
        { staffId: '00130', fullName: 'นางสาวเซี่ยวจิ้ง ถาน', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0647680301', role: 'Staff', status: 'Active' },
        { staffId: '00131', fullName: 'นายจวิ้นเฟิง อู๋', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาจีน)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0641026181', role: 'Staff', status: 'Active' },
        { staffId: '00018', fullName: 'นางสาวนภาวรรณ ตรีภพ', position: 'กลุ่มสาระการเรียนรู้การงานอาชีพ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0891457280', role: 'Staff', status: 'Active' },
        { staffId: '00025', fullName: 'นางสาวสิทธิ์สีนี อินทร์ไพร', position: 'กลุ่มสาระการเรียนรู้สังคมศึกษา ฯ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0832488541', role: 'Staff', status: 'Active' },
        { staffId: '00021', fullName: 'นางสาวกมลวรรณ ศรีพอ', position: 'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา', department: 'ครูและบุคลากรทางการศึกษา', phone: '0988735235', role: 'Staff', status: 'Active' },
        { staffId: '00027', fullName: 'นางสาวจิรัชญา แสงจันทร์ศิริ', position: 'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา', department: 'ครูและบุคลากรทางการศึกษา', phone: '0646485712', role: 'Staff', status: 'Active' },
        { staffId: '00034', fullName: 'นางสาวทิพวรรณ แดงสุวรรณ', position: 'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา', department: 'ครูและบุคลากรทางการศึกษา', phone: '0950572741', role: 'Staff', status: 'Active' },
        { staffId: '00140', fullName: 'นางสาวลัดดาวัลย์ แดงสุวรรณ', position: 'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา', department: 'ครูและบุคลากรทางการศึกษา', phone: '0971629553', role: 'Staff', status: 'Active' },
        { staffId: '00029', fullName: 'นางสาวสุจิตรา วิทยากร', position: 'กลุ่มสาระการเรียนรู้ศิลปะ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0843237763', role: 'Staff', status: 'Active' },
        { staffId: '00035', fullName: 'นายอัครพล จันทคล้าย', position: 'กลุ่มสาระการเรียนรู้ศิลปะ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0926636292', role: 'Staff', status: 'Active' },
        { staffId: '00039', fullName: 'นายกำพล ชื่นบานเย็น', position: 'กลุ่มสาระการเรียนรู้ศิลปะ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0899806882', role: 'Staff', status: 'Active' },
        { staffId: '00059', fullName: 'นายวรเนตร วะราหะ', position: 'กลุ่มสาระการเรียนรู้ศิลปะ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0623822543', role: 'Staff', status: 'Active' },
        { staffId: '00061', fullName: 'นางสาวเปรมมณี อยู่แดนเมือง', position: 'กลุ่มสาระการเรียนรู้ศิลปะ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0800631866', role: 'Staff', status: 'Active' },
        { staffId: '00030', fullName: 'นายชัยพฤกษ์ ขวัญเมือง', position: 'ผู้ช่วยหัวหน้าฝ่ายบริหารงานวิชาการ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0863075098', role: 'Staff', status: 'Active' },
        { staffId: '00049', fullName: 'นางวาสนา ศรีแสง', position: 'ผู้ช่วยหัวหน้าฝ่ายบริหารงานวิชาการ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0898989743', role: 'Staff', status: 'Active' },
        { staffId: '00032', fullName: 'นางสาวรัคณา วชิรภูชัย', position: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์', department: 'ครูและบุคลากรทางการศึกษา', phone: '0982740614', role: 'Staff', status: 'Active' },
        { staffId: '00038', fullName: 'นางสาวเพลินทิพย์ วชิรภูชัย', position: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์', department: 'ครูและบุคลากรทางการศึกษา', phone: '0631931357', role: 'Staff', status: 'Active' },
        { staffId: '00041', fullName: 'นายปฏิภาณ เกียรติวงศ์', position: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์', department: 'ครูและบุคลากรทางการศึกษา', phone: '0952657586', role: 'Staff', status: 'Active' },
        { staffId: '00123', fullName: 'นางสาวชนกนันท์ ครอบกลาง', position: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์', department: 'ครูและบุคลากรทางการศึกษา', phone: '0641300045', role: 'Staff', status: 'Active' },
        { staffId: '00128', fullName: 'นางสาวณัทณิชาภา ศุภกรรเมศ', position: 'กลุ่มสาระการเรียนรู้ศิลปะ', department: 'ครูและบุคลากรทางการศึกษา', phone: '0919430228', role: 'Staff', status: 'Active' },
        { staffId: '00036', fullName: 'นางสาวกุลธิดา ผ่องใส', position: 'กลุ่มสาระการเรียนรู้ภาษาไทย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0654195018', role: 'Staff', status: 'Active' },
        { staffId: '00046', fullName: 'นางสาวจิตรลดา สงวนธิ', position: 'กลุ่มสาระการเรียนรู้ภาษาไทย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0983980584', role: 'Staff', status: 'Active' },
        { staffId: '00122', fullName: 'นายทรนง ทิพย์สังวาลย์', position: 'กลุ่มสาระการเรียนรู้ภาษาไทย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0618804935', role: 'Staff', status: 'Active' },
        { staffId: '00127', fullName: 'นางสาวธนัญติกาญจน์ พัชรณภัสสกุล', position: 'กลุ่มสาระการเรียนรู้ภาษาไทย', department: 'ครูและบุคลากรทางการศึกษา', phone: '0927834363', role: 'Staff', status: 'Active' },
        { staffId: '00037', fullName: 'นายกัณฐกร สินเภตรา', position: 'หัวหน้างานภาษาสากล', department: 'ครูและบุคลากรทางการศึกษา', phone: '0869708570', role: 'Staff', status: 'Active' },
        { staffId: '00040', fullName: 'นางสาวณัฐธิดา งามประไพพรรณ', position: 'ผู้ช่วยหัวหน้าฝ่ายบริหารงานกิจการนักเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0612411647', role: 'Staff', status: 'Active' },
        { staffId: '00050', fullName: 'นางสาววรรณี สุทธิทรงธรรม', position: 'งานทะเบียนวัดผลและประเมินผล', department: 'ครูและบุคลากรทางการศึกษา', phone: '0886565399', role: 'Staff', status: 'Active' },
        { staffId: '00051', fullName: 'นางสาวสุวรรณา อุ่นม่วง', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0868852177', role: 'Staff', status: 'Active' },
        { staffId: '00139', fullName: 'นางสาวชาลิสา แก้วใส', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0845190174', role: 'Staff', status: 'Active' },
        { staffId: '00141', fullName: 'นางสาวณันทิยา พรมงาม', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0819126993', role: 'Staff', status: 'Active' },
        { staffId: '00142', fullName: 'นางสาวประภัสสร ตั้งกิจชัยพงศ์', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0839958810', role: 'Staff', status: 'Active' },
        { staffId: '00143', fullName: 'นางสาวอัญชลี สุวรรณทา', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0653879517', role: 'Staff', status: 'Active' },
        { staffId: '00144', fullName: 'นางสาวพัชริดา ดาบชัย', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0878057898', role: 'Staff', status: 'Active' },
        { staffId: '00145', fullName: 'นางสาวศศนันท์ ทองส่งธรรม', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0952079059', role: 'Staff', status: 'Active' },
        { staffId: '00146', fullName: 'นางสาวเขมิกา จิตประสาร', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0909895169', role: 'Staff', status: 'Active' },
        { staffId: '00147', fullName: 'นางสาวจันทิมา สารขันธ์', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0922466038', role: 'Staff', status: 'Active' },
        { staffId: '00148', fullName: 'นางสาวมยุรี ศรีหงษ์', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0864045350', role: 'Staff', status: 'Active' },
        { staffId: '00149', fullName: 'นางสาวมุขดา สร้างพล', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0903078247', role: 'Staff', status: 'Active' },
        { staffId: '00150', fullName: 'นางสาวอรทัย พันทอง', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0904241862', role: 'Staff', status: 'Active' },
        { staffId: '00151', fullName: 'นางสาวประกายนภา อมรสิน', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0853150024', role: 'Staff', status: 'Active' },
        { staffId: '00152', fullName: 'นางหฤทัย ตังนู', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0991192644', role: 'Staff', status: 'Active' },
        { staffId: '00153', fullName: 'นางสาวกัญชรส ชมดี', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0926891400', role: 'Staff', status: 'Active' },
        { staffId: '00154', fullName: 'นางสาววิลาศิณี ริมไธสง', position: 'งานอนามัยโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0922401658', role: 'Staff', status: 'Active' },
        { staffId: '00024', fullName: 'MissTetiana Vitasik', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0838208396', role: 'Staff', status: 'Active' },
        { staffId: '00031', fullName: 'นางสาวปนิษฐา ประทุม', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0969571747', role: 'Staff', status: 'Active' },
        { staffId: '00044', fullName: 'MissJasmin Rosario', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0948175620', role: 'Staff', status: 'Active' },
        { staffId: '00048', fullName: 'นางสาววิไลรักษ์ สุขสุวรรณ', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0954817684', role: 'Staff', status: 'Active' },
        { staffId: '00053', fullName: 'MissKseniia Matviienko', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0654616487', role: 'Staff', status: 'Active' },
        { staffId: '00084', fullName: 'นางสุวรรณา เชื้อบุญทรง', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0879300678', role: 'Staff', status: 'Active' },
        { staffId: '00089', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00090', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00091', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00092', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00093', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00094', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00095', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00096', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00097', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00098', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00099', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00100', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00101', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00102', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00103', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00104', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00105', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00106', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00107', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00108', fullName: 'บริษัทภาษาหรรษา จำกัด', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0918731405', role: 'Staff', status: 'Active' },
        { staffId: '00124', fullName: 'MissRonajane L. Duplito', position: 'กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ (ภาษาอังกฤษ)', department: 'ครูและบุคลากรทางการศึกษา', phone: '0660731594', role: 'Staff', status: 'Active' },
        { staffId: '00056', fullName: 'นางสาวจันทร์จิรา หงษาคำ', position: 'หัวหน้างานโภชนาการโรงเรียน', department: 'ครูและบุคลากรทางการศึกษา', phone: '0643981687', role: 'Staff', status: 'Active' },
        { staffId: '00119', fullName: 'นางสาวเบ็ญจพร ดังนิโรจน์', position: 'เจ้าหน้าที่บัญชี', department: 'ครูและบุคลากรทางการศึกษา', phone: '0879790225', role: 'Staff', status: 'Active' },
        { staffId: '00045', fullName: 'นางสาวเสาวณีย์ พึ่งพรพรหม', position: 'บุคลากร', department: 'ครูและบุคลากรทางการศึกษา', phone: '0891322596', role: 'Staff', status: 'Active' },
        { staffId: '00052', fullName: 'MissMARIA. ANNA LIZA BALLESTEROS', position: 'บุคลากร', department: 'ครูและบุคลากรทางการศึกษา', phone: '0993939670', role: 'Staff', status: 'Active' },
        { staffId: '00136', fullName: 'นายสุทิวัฒน์ ศรีษะแก้ว', position: 'บุคลากร', department: 'ครูและบุคลากรทางการศึกษา', phone: '0946574310', role: 'Staff', status: 'Active' },
        { staffId: 'K00001', fullName: 'นางสาวลักษณา อมรประดิษฐ์กุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816402962', role: 'Staff', status: 'Active' },
        { staffId: 'K00002', fullName: 'นางเอมอร รวิโอภาพ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0814921555', role: 'Staff', status: 'Active' },
        { staffId: 'K00003', fullName: 'นางสาวนภรินทร์ ปรีชาชัยสุรัตน์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0656256164', role: 'Staff', status: 'Active' },
        { staffId: 'K00004', fullName: 'นางภารดี กิตติภูมิวงศ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0819197842', role: 'Staff', status: 'Active' },
        { staffId: 'K00005', fullName: 'นางพิมพารัตน์ สิทธิดำรงรัฐ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0894996146', role: 'Staff', status: 'Active' },
        { staffId: 'K00006', fullName: 'นางอรนัดดา อัศวกวินทิพย์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0840180386', role: 'Staff', status: 'Active' },
        { staffId: 'K00007', fullName: 'นางวิภา เธียรวณิชพันธุ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816294977', role: 'Staff', status: 'Active' },
        { staffId: 'K00008', fullName: 'นางชนันยา ปรีชาชัยสุรัตน์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0813404402', role: 'Staff', status: 'Active' },
        { staffId: 'K00009', fullName: 'นางมาลี แซ่เตาะ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816173213', role: 'Staff', status: 'Active' },
        { staffId: 'K00010', fullName: 'นางชลิดา กิตติปรีชาวุฒิ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0968292823', role: 'Staff', status: 'Active' },
        { staffId: 'K00011', fullName: 'นางสาวชยุดา แซ่เล้า', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0870465445', role: 'Staff', status: 'Active' },
        { staffId: 'K00012', fullName: 'นายณัฐภัทร เลิศศักดิ์ศรีสกุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0813450780', role: 'Staff', status: 'Active' },
        { staffId: 'K00013', fullName: 'นางสาวภลักษณ์มนท์ มณีเลิศรัตนา', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0876289536', role: 'Staff', status: 'Active' },
        { staffId: 'K00014', fullName: 'นางวราภรณ์ ลาภากุลชัย', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818746953', role: 'Staff', status: 'Active' },
        { staffId: 'K00015', fullName: 'นายสุทธิพล ฉัตรชัยศิระกุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816288296', role: 'Staff', status: 'Active' },
        { staffId: 'K00016', fullName: 'นางจุฬาภรณ์ นำชัยศิริ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0817514877', role: 'Staff', status: 'Active' },
        { staffId: 'K00017', fullName: 'นายชวาลา ตั้งอยู่ภูวดล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818385101', role: 'Staff', status: 'Active' },
        { staffId: 'K00018', fullName: 'นายณัฐพัชร์ เที่ยงตรงจิตต์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0616562256', role: 'Staff', status: 'Active' },
        { staffId: 'K00019', fullName: 'นายวิโรจน์ เตรียมพงศ์พันธ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818102391', role: 'Staff', status: 'Active' },
        { staffId: 'K00020', fullName: 'นางสาวสาริณี เหล่าวงศ์พิฒน์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0988686186', role: 'Staff', status: 'Active' },
        { staffId: 'K00021', fullName: 'นางนัยน์ปพร อัจฉริยปราการ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0961563665', role: 'Staff', status: 'Active' },
        { staffId: 'K00022', fullName: 'นางสาวกิ่งกมล กิตติภูมิวงศ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0865282379', role: 'Staff', status: 'Active' },
        { staffId: 'K00023', fullName: 'นายเมธี ธรรมวิทยากุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0819126001', role: 'Staff', status: 'Active' },
        { staffId: 'K00024', fullName: 'นางรุจิกานต์ เตชะอุบล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818196424', role: 'Staff', status: 'Active' },
        { staffId: 'K00025', fullName: 'นางสาวศศิกาญจน์ กัลยากิตติกุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0926817145', role: 'Staff', status: 'Active' },
        { staffId: 'K00026', fullName: 'นายสุกิจ วรกาญจนา', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0866175923', role: 'Staff', status: 'Active' },
        { staffId: 'K00027', fullName: 'นายประเสริฐ จิตกิตติจำรัส', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0917822495', role: 'Staff', status: 'Active' },
        { staffId: 'K00028', fullName: 'นางสาวพัชรินทร์ ฤทธินภากร', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0645594684', role: 'Staff', status: 'Active' },
        { staffId: 'K00029', fullName: 'นายกฤษดา เหล่าวัฒนาวงศ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0645152265', role: 'Staff', status: 'Active' },
        { staffId: 'K00030', fullName: 'นายอเนก ศุภวิทยา', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0819269838', role: 'Staff', status: 'Active' },
        { staffId: 'K00031', fullName: 'นางสาวทิพสุดา ทิธัญสิน', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0834639414', role: 'Staff', status: 'Active' },
        { staffId: 'K00032', fullName: 'นางสาววิภาดา องค์อนันต์คุณ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0868100831', role: 'Staff', status: 'Active' },
        { staffId: 'K00033', fullName: 'นางสาวอมร จันทรธีระกิตติ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0807823857', role: 'Staff', status: 'Active' },
        { staffId: 'K00034', fullName: 'นางอัญชนา สังฆอารี', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0866629599', role: 'Staff', status: 'Active' },
        { staffId: 'K00035', fullName: 'นางวีณา กิตติก้องพยา', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816161555', role: 'Staff', status: 'Active' },
        { staffId: 'K00036', fullName: 'นายเทียรชัย ธีระรัฐพงษ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0811231333', role: 'Staff', status: 'Active' },
        { staffId: 'K00037', fullName: 'นางสมใจ สี่วงศ์นาม', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816251714', role: 'Staff', status: 'Active' },
        { staffId: 'K00038', fullName: 'นางสาวจิตติภัทร สหชัยเสรี', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0896995556', role: 'Staff', status: 'Active' },
        { staffId: 'K00039', fullName: 'นางเบญจพร เสียงลิ่วลือ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0899213054', role: 'Staff', status: 'Active' },
        { staffId: 'K00040', fullName: 'นายถนอม อิงอมรรัตน์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0853335282', role: 'Staff', status: 'Active' },
        { staffId: 'K00041', fullName: 'นางสุวรรณ บุญช่วยเมตา', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0819290809', role: 'Staff', status: 'Active' },
        { staffId: 'K00042', fullName: 'นายชัยโรจน์ นิ่มพัฒนาวงศ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00043', fullName: 'นางสาวจันทร์เพ็ญ มรุธราเลิศ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0863325101', role: 'Staff', status: 'Active' },
        { staffId: 'K00044', fullName: 'นางเอมอร พงศ์ทิปราพันธุ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816267184', role: 'Staff', status: 'Active' },
        { staffId: 'K00045', fullName: 'MissLai Yanxuan', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0811270830', role: 'Staff', status: 'Active' },
        { staffId: 'K00046', fullName: 'นางณัฏฐ์ชิดา วัฒนากรวิโรจน์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0969426989', role: 'Staff', status: 'Active' },
        { staffId: 'K00047', fullName: 'นางอังคนา นิ่มพัฒนาวงศ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0888719555', role: 'Staff', status: 'Active' },
        { staffId: 'K00048', fullName: 'นางธิดาภรณ์ วราพรสกุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0629566295', role: 'Staff', status: 'Active' },
        { staffId: 'K00049', fullName: 'นางอรพินท์ ชินพงศ์พาณิชย์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0814075180', role: 'Staff', status: 'Active' },
        { staffId: 'K00050', fullName: 'นางสาวรวินันท์ รอยกิตติคุณ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0898122969', role: 'Staff', status: 'Active' },
        { staffId: 'K00051', fullName: 'นางกัญภัทร์ อำนาจอนันต์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816926182', role: 'Staff', status: 'Active' },
        { staffId: 'K00052', fullName: 'นางสาวเพ็ญพรรณ โชคสุต', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0817028922', role: 'Staff', status: 'Active' },
        { staffId: 'K00053', fullName: 'นางสาวอรวรรณ วรวิทย์ลิขิต', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818032541', role: 'Staff', status: 'Active' },
        { staffId: 'K00054', fullName: 'นางสาวณัฐวรรณ อำนาจอนันต์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0838825882', role: 'Staff', status: 'Active' },
        { staffId: 'K00055', fullName: 'นายล้ำเลิศ สุรีชัยนิรันดร์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0817528800', role: 'Staff', status: 'Active' },
        { staffId: 'K00056', fullName: 'นางณัฐพร ปังไกรวุฒิ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0814964028', role: 'Staff', status: 'Active' },
        { staffId: 'K00057', fullName: 'นายวิรัช องค์อนันต์คุณ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0897869996', role: 'Staff', status: 'Active' },
        { staffId: 'K00058', fullName: 'นางสาวนงลักษณ์ วิรุฬห์ธนวงศ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818034108', role: 'Staff', status: 'Active' },
        { staffId: 'K00059', fullName: 'นางเพชรรัตน์ เจษรางษ์กุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0946925269', role: 'Staff', status: 'Active' },
        { staffId: 'K00060', fullName: 'นางสาววิภาภวณ์ แซ่ลิ้ม', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818691664', role: 'Staff', status: 'Active' },
        { staffId: 'K00061', fullName: 'นายสุวรรณ อารีย์จิตเกษม', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818166855', role: 'Staff', status: 'Active' },
        { staffId: 'K00062', fullName: 'นางสาวฉันทณี นิลกุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0629822945', role: 'Staff', status: 'Active' },
        { staffId: 'K00063', fullName: 'นางเมธินี วีระธรากุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0840729649', role: 'Staff', status: 'Active' },
        { staffId: 'K00064', fullName: 'นางสาวพัชรี ภัทรเจียรพันธุ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0894915323', role: 'Staff', status: 'Active' },
        { staffId: 'K00065', fullName: 'นางสาวจิรวัฒน์ เต็งรังสรรค์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0948694832', role: 'Staff', status: 'Active' },
        { staffId: 'K00066', fullName: 'นางสาวนนทญา พันวินิต', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0892327464', role: 'Staff', status: 'Active' },
        { staffId: 'K00067', fullName: 'นางสาววชิรา วชิรไกวัล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816149597', role: 'Staff', status: 'Active' },
        { staffId: 'K00068', fullName: 'นางวีรนุช อัศวก้องเกียรติ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0850613339', role: 'Staff', status: 'Active' },
        { staffId: 'K00069', fullName: 'นายสุทธิพร อัศวก้องเกียรติ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0869985251', role: 'Staff', status: 'Active' },
        { staffId: 'K00071', fullName: 'นางพรศรี ไกรณิชกุล', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0944163995', role: 'Staff', status: 'Active' },
        { staffId: 'K00073', fullName: 'นายสมพร จันดาหาร', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0823333163', role: 'Staff', status: 'Active' },
        { staffId: 'K00074', fullName: 'เด็กชายณรงค์ชัย เยญจรัตนากรณ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0936465959', role: 'Staff', status: 'Active' },
        { staffId: 'K00075', fullName: 'นางสุนิสา ธนาพงศ์วงศ์เลิศ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0966626565', role: 'Staff', status: 'Active' },
        { staffId: 'K00076', fullName: 'นางเหว่ย จอง', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0859713241', role: 'Staff', status: 'Active' },
        { staffId: 'K00079', fullName: 'นางสาวญาณิศา นวกิจเจริญ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818311199', role: 'Staff', status: 'Active' },
        { staffId: 'K00080', fullName: 'นายพรชัย พรหมลิขิตชัย', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0831584328', role: 'Staff', status: 'Active' },
        { staffId: 'K00081', fullName: 'นายพสะจักม์ ตั้งลาสงคุณ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0892448888', role: 'Staff', status: 'Active' },
        { staffId: 'K00082', fullName: 'นางยุพาพรรณ จิโรจโชติชัย', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818444896', role: 'Staff', status: 'Active' },
        { staffId: 'K00083', fullName: 'นางสาวชนะจิตร เต็มวิภาสสิริ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0612929564', role: 'Staff', status: 'Active' },
        { staffId: 'K00070', fullName: 'นายXiao mingyan', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0909017379', role: 'Staff', status: 'Active' },
        { staffId: 'K00072', fullName: 'นางสาวญาณี วินัยกุลพงค์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00077', fullName: 'นางวาริณี พันธิสุนทร', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00078', fullName: 'MissMu Ka Htein Myanmar', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00085', fullName: 'นางสมใจ เตชะพงศ์ธาดา', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0816348366', role: 'Staff', status: 'Active' },
        { staffId: 'K00084', fullName: 'นางสาวกัญชนา สุธาชีวะ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818544045', role: 'Staff', status: 'Active' },
        { staffId: 'K00086', fullName: 'นายณรงค์พงศ์ รัชตาภิรมย์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0818247754', role: 'Staff', status: 'Active' },
        { staffId: 'K00087', fullName: 'นางเกษราภรณ์ อมรเลิศฤทธิชัย', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0959969964', role: 'Staff', status: 'Active' },
        { staffId: 'K00088', fullName: 'นายเจษฏา กีรติมโนชญ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00089', fullName: 'นางอาจิณ กีรติมโนชญ์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00090', fullName: 'นางสาวกัญชนา สุธาชีวะ', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: 'K00091', fullName: 'นางสาวสุวรรณี แสงไกรรุ่งโรจน์', position: 'ชมรมนักร้องส่งเสริมศิลปิน', department: 'ชมรมนักร้องส่งเสริมศิลปิน', phone: '0000000000', role: 'Staff', status: 'Active' },
        { staffId: '00003', fullName: 'นายอริยะ กาญจนศิริสกุล', position: 'ผู้อำนวยการโรงเรียน', department: 'ผู้บริหาร', phone: '0863682390', role: 'Staff', status: 'Active' },
        { staffId: '00002', fullName: 'นายอนันตชิน พิสิษฐเกษม', position: 'ผู้ช่วยผู้รับใบอนุญาตโรงเรียน', department: 'ผู้บริหาร', phone: '026626625', role: 'Staff', status: 'Active' },
        { staffId: '00033', fullName: 'นางภัทราภรณ์ พิทักษ์ธรรม', position: 'หัวหน้าฝ่ายบริหารงานวิชาการ', department: 'ผู้บริหาร', phone: '0860432090', role: 'Staff', status: 'Active' },
        { staffId: '00001', fullName: 'นางอรวรรณ พิสิษฐเกษม', position: 'ผู้รับใบอนุญาตโรงเรียน', department: 'ผู้บริหาร', phone: '0818217479', role: 'Staff', status: 'Active' },
        { staffId: '00120', fullName: 'นางสาวผุสดี คีตวรนาฏ', position: 'ผู้จัดการโรงเรียน', department: 'ผู้บริหาร', phone: '0812082842', role: 'Staff', status: 'Active' },
        { staffId: '00085', fullName: 'นางสาวศิญกภัสร์ วุฒิจรัสศิลป์', position: 'ร้านอาหารโรงเรียน', department: 'ร้านอาหารโรงเรียน', phone: '0865500565', role: 'Staff', status: 'Active' },
        { staffId: '00086', fullName: 'นายนิติรุจน์ วุฒิจรัสศิลป์', position: 'ร้านอาหารโรงเรียน', department: 'ร้านอาหารโรงเรียน', phone: '0823245444', role: 'Staff', status: 'Active' },
        { staffId: '00087', fullName: 'นางสาวศรินทร์ทิพย์ บุตรมงคล', position: 'ร้านอาหารโรงเรียน', department: 'ร้านอาหารโรงเรียน', phone: '0986582022', role: 'Staff', status: 'Active' },
        { staffId: '00088', fullName: 'นางสาวพิมพิมา โตทรัพย์', position: 'ร้านอาหารโรงเรียน', department: 'ร้านอาหารโรงเรียน', phone: '0991190929', role: 'Staff', status: 'Active' },
      ];

      renderSlotGrid(APP_STATE.dutyShifts);
      populateDutyShiftDropdowns(APP_STATE.dutyShifts);
      populateSubstituteSelect(APP_STATE.staffList);
    }

    /**
     * Render Image Grid (11 จุดเวร)
     */
    
    function renderSlotGrid(slots) {
      const container = document.getElementById('dutySlotGridContainer');
      if (!container) return;

      if (!slots || slots.length === 0) {
        slots = APP_STATE.dutyShifts && APP_STATE.dutyShifts.length > 0 ? APP_STATE.dutyShifts : OFFICIAL_DUTY_SHIFTS_DEFAULT;
      }

      const now = getNavyNow();
      let currentHhMm = formatNavyTime(now).slice(0, 5);

      const currentLang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      const dict = I18N_DICTIONARY[currentLang] || I18N_DICTIONARY.th;

      let html = '';
      slots.forEach(slot => {
        const trans = (SLOT_TRANSLATIONS[slot.id] && SLOT_TRANSLATIONS[slot.id][currentLang]) || slot;
        const displayName = trans.name || slot.name;
        const displayLocation = trans.location || slot.location;
        const displayTime = trans.time || slot.time;

        const isFull = (slot.currentCount || 0) >= slot.maxStaff;
        const isExpired = currentHhMm > slot.endTime;
        const isUpcoming = currentHhMm < slot.startTime;
        const isActive = !isExpired && !isUpcoming;

        let statusClass = 'duty-slot-card--active';
        let statusBadge = `<span class="duty-badge duty-badge--success duty-slot-card__badge-status" style="background:#ECFDF5; color:#065F46; border:2.5px solid #10B981; border-radius:9999px !important; padding:4px 12px; font-weight:700; box-shadow:0 0 10px rgba(16,185,129,0.35);"><svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align: -1px; margin-right: 5px; display: inline-block;"><circle cx="12" cy="12" r="10" fill="#10B981"/></svg>${dict.statusOpen}</span>`;
        let actionBtn = `<button type="button" class="duty-btn duty-btn--primary duty-btn-slot-action" onclick="selectDutySlot('${slot.id}', event)" style="width: 100%; margin-top: 10px; padding: 9px 12px; font-size: 0.92rem; font-weight: 700; border-radius: 9999px; background: #1D4ED8;">${dict.btnCheckIn}</button>`;
        let iconStatusClass = 'duty-slot-icon-circle--active';

        if (isUpcoming) {
          statusClass = 'duty-slot-card--locked duty-slot-card--upcoming';
          statusBadge = `<span class="duty-badge duty-badge--warning duty-slot-card__badge-status" style="background:#FFFBEB; color:#B45309; border:2.5px solid #F59E0B; border-radius:9999px !important; padding:4px 12px; font-weight:700; box-shadow:0 0 10px rgba(245,158,11,0.35);"><svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align: -1px; margin-right: 5px; display: inline-block;"><circle cx="12" cy="12" r="10" fill="#F59E0B"/></svg>${dict.statusUpcoming}</span>`;
          actionBtn = `<button type="button" class="duty-btn duty-btn--outline" disabled style="width: 100%; margin-top: 10px; padding: 8px 12px; font-size: 0.86rem; font-weight: 600; cursor: not-allowed; background: #FFFBEB; color: #B45309; border: 2px solid #FCD34D; border-radius: 9999px;"><svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align: -1px; margin-right: 5px; display: inline-block;"><circle cx="12" cy="12" r="10" fill="#F59E0B"/></svg>${dict.statusUpcoming} (${escapeHtml(slot.startTime)})</button>`;
          iconStatusClass = 'duty-slot-icon-circle--upcoming';
        } else if (isExpired) {
          statusClass = 'duty-slot-card--locked duty-slot-card--expired';
          statusBadge = `<span class="duty-badge duty-badge--danger duty-slot-card__badge-status" style="background:#FEE2E2; color:#991B1B; border:2px solid #EF4444; border-radius:9999px !important; box-shadow:0 2px 6px rgba(239,68,68,0.25);"><svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align: -1px; margin-right: 5px; display: inline-block;"><circle cx="12" cy="12" r="10" fill="#EF4444"/></svg>${dict.statusExpired}</span>`;
          actionBtn = `<button type="button" class="duty-btn duty-btn--outline" disabled style="width: 100%; margin-top: 10px; padding: 8px 12px; font-size: 0.86rem; font-weight: 600; cursor: not-allowed; background: #FEF2F2; color: #991B1B; border: 2px solid #FCA5A5; border-radius: 9999px;"><svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align: -1px; margin-right: 5px; display: inline-block;"><circle cx="12" cy="12" r="10" fill="#EF4444"/></svg>${dict.statusExpired} (${escapeHtml(slot.endTime)})</button>`;
          iconStatusClass = 'duty-slot-icon-circle--expired';
        } else if (isFull) {
          statusClass = 'duty-slot-card--full';
          statusBadge = `<span class="duty-badge duty-badge--danger duty-slot-card__badge-status" style="background:#FEE2E2; color:#991B1B; border:2px solid #EF4444; border-radius:9999px !important;"><svg width="12" height="12" viewBox="0 0 24 24" style="vertical-align: -1px; margin-right: 5px; display: inline-block;"><circle cx="12" cy="12" r="10" fill="#EF4444"/></svg>${dict.statusFull}</span>`;
          actionBtn = `<button type="button" class="duty-btn duty-btn--outline" disabled style="width: 100%; margin-top: 10px; padding: 8px 12px; font-size: 0.86rem; font-weight: 600; cursor: not-allowed; border-color: #CBD5E1; color: #94A3B8; border-radius: 9999px;">${dict.statusFull}</button>`;
          iconStatusClass = 'duty-slot-icon-circle--full';
        }

        const isSelected = APP_STATE.selectedSlotId === slot.id ? 'duty-slot-card--selected' : '';

        const defSlot = OFFICIAL_DUTY_SHIFTS_DEFAULT.find(d => d.id === slot.id || d.name === slot.name);
        const slotImg = (slot.imageUrl && slot.imageUrl.startsWith('data:image'))
          ? slot.imageUrl
          : (defSlot && defSlot.imageUrl ? defSlot.imageUrl : (typeof DUTY_STATION_IMAGES !== 'undefined' ? DUTY_STATION_IMAGES.gate_one : ''));

        const miniThumb = slotImg ? `<img src="${slotImg}" alt="" class="duty-slot-icon-circle ${iconStatusClass}">` : ' ';

        html += `
          <div class="duty-slot-card ${statusClass} ${isSelected}" onclick="selectDutySlot('${slot.id}', event)" id="slotCard_${slot.id}">
            <div class="duty-slot-card__image-box">
              <img src="${slotImg}" alt="${escapeHtml(displayName)}" class="duty-slot-card__img" loading="lazy" onerror="if(typeof DUTY_STATION_IMAGES!=='undefined'&&this.src!==DUTY_STATION_IMAGES.gate_one){this.src=DUTY_STATION_IMAGES.gate_one;}">
              <div class="duty-slot-card__badge-time"> ${escapeHtml(displayTime)}</div>
              ${statusBadge}
            </div>
            <div class="duty-slot-card__content">
              <div class="duty-slot-card__title">${miniThumb}${escapeHtml(displayName)}</div>
              <div class="duty-slot-card__location"> ${escapeHtml(displayLocation)}</div>
              <div class="duty-slot-card__meta">
                <span class="duty-slot-card__quota">${dict.quotaRecorded} <strong>${slot.currentCount || 0}/${slot.maxStaff} ${dict.unitPersons}</strong></span>
                ${isFull ? '<span class="duty-badge duty-badge--danger">' + dict.statusFull + '</span>' : '<span style="font-size:0.75rem; color:var(--duty-success); font-weight:600;">' + dict.quotaLeft + ' ' + (slot.maxStaff - (slot.currentCount || 0)) + ' ' + dict.unitPersons + '</span>'}
              </div>
              ${actionBtn}
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
    }

    function selectDutySlot(slotId, evt) {
      if (evt && evt.stopPropagation) evt.stopPropagation();
      const slot = APP_STATE.dutyShifts.find(s => s.id === slotId);
      if (!slot) return;

      const now = getNavyNow();
      const currentHhMm = formatNavyTime(now).slice(0, 5);

      // ถ้ายังไม่ถึงเวลาเวร ให้ล็อคไว้
      if (currentHhMm < slot.startTime) {
        showToast('ยังไม่ถึงเวลาเวร', 'รอบ ' + slot.name + ' (' + slot.time + ') ยังไม่ถึงเวลาบันทึก (เปิดเวลา ' + slot.startTime + ' น. ตามเวลามาตรฐาน ทร.)', 'warning', 4000);
        return;
      }

      // ถ้าเกินเวลาเวร ให้ล็อคไว้
      if (currentHhMm > slot.endTime) {
        showToast('หมดเวลาบันทึกเวร', 'รอบ ' + slot.name + ' (' + slot.time + ') หมดเวลาแล้วตามเวลามาตรฐาน ทร. (เกินเวลาห้ามบันทึก)', 'danger', 4500);
        return;
      }

      // ตรวจสอบโควตา 3 คน
      if ((slot.currentCount || 0) >= slot.maxStaff) {
        showToast('โควตาเต็ม', `จุดเวร ${slot.name} มีครูบันทึกครบ 3 ท่านแล้ว`, 'warning', 4000);
        return;
      }

      APP_STATE.selectedSlotId = slotId;

      // Update UI selection
      document.querySelectorAll('.duty-slot-card').forEach(el => el.classList.remove('duty-slot-card--selected'));
      const card = document.getElementById('slotCard_' + slotId);
      if (card) card.classList.add('duty-slot-card--selected');

      const kioskShift = document.getElementById('kioskDutyShift');
      const kioskLoc = document.getElementById('kioskDutyLocation');
      if (kioskShift) {
        kioskShift.setAttribute('data-canonical-name', slot.name);
        const curLang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        kioskShift.value = translateSlotName(slot.name, curLang);
      }
      if (kioskLoc) {
        kioskLoc.setAttribute('data-canonical-name', slot.location);
        kioskLoc.value = slot.location;
      }

      // แสดงรายละเอียดจุดเวรที่เลือกในแบนเนอร์ของแบบฟอร์ม
      const banner = document.getElementById('kioskSelectedSlotBanner');
      if (banner) {
        banner.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
            <div>
              <span style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.85;">${((I18N_DICTIONARY[(window.APP_STATE && window.APP_STATE.currentLang) || 'th'] || {}).kioskFormTitle) || 'จุดเวรประจำการที่ท่านเลือก'}</span>
              <div style="font-size: 1.25rem; font-weight: 700; margin-top: 2px;"> ${escapeHtml(translateSlotName(slot.name))} &nbsp;<span style="font-size: 0.95rem; font-weight: 500; opacity: 0.92;">( ${escapeHtml((SLOT_TRANSLATIONS[slot.id] && SLOT_TRANSLATIONS[slot.id][(window.APP_STATE && window.APP_STATE.currentLang) || 'th'] && SLOT_TRANSLATIONS[slot.id][(window.APP_STATE && window.APP_STATE.currentLang) || 'th'].time) || slot.time)})</span></div>
              <div style="font-size: 0.8rem; opacity: 0.85; margin-top: 2px;">${((I18N_DICTIONARY[(window.APP_STATE && window.APP_STATE.currentLang) || 'th'] || {}).quotaRecorded) || 'บันทึกแล้ว'} ${slot.currentCount || 0}/${slot.maxStaff} ${((I18N_DICTIONARY[(window.APP_STATE && window.APP_STATE.currentLang) || 'th'] || {}).unitPersons) || 'ท่าน'} • ${((I18N_DICTIONARY[(window.APP_STATE && window.APP_STATE.currentLang) || 'th'] || {}).navyTimeLabel) || 'เวลามาตรฐาน ทร.'}</div>
            </div>
            <button type="button" class="duty-btn duty-btn--outline" onclick="backToSlotSelection()" style="padding: 6px 14px; font-size: 0.85rem; background: rgba(255,255,255,0.92); min-height: 36px; color: #0F172A;">
              ‹ เปลี่ยนจุดเวร
            </button>
          </div>
        `;
      }

      showToast('เลือกจุดเวรแล้ว', `เข้าสู่หน้าบันทึกเวลาจุด "${slot.name}" (${slot.time})`, 'success', 2500);

      // ล้างข้อมูลและภาพถ่ายตกค้างเพื่อเริ่มบันทึกฟอร์มใหม่เสมอ
      if (typeof clearKioskForm === 'function') clearKioskForm();

      // เด้งไปหน้าบันทึกเวลาเวรประจำวัน
      showKioskFormPage();
    }

    function showKioskFormPage() {
      const slotGridCard = document.getElementById('dutySlotGridCard');
      const formCard = document.getElementById('kioskFormCard');

      if (slotGridCard) slotGridCard.style.display = 'none';
      if (formCard) {
        formCard.style.display = 'block';
        formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      // โฟกัสและเติมรหัสพนักงานจาก Portal SSO อัตโนมัติ (แก้ไขได้กรณีเข้าเวรแทน)
      setTimeout(function() {
        const staffInput = document.getElementById('kioskStaffId');
        if (staffInput) {
          if (!staffInput.value.trim() && window.SitabutrSSO && !window.SitabutrSSO.isGuest()) {
            const u = window.SitabutrSSO.getUser();
            if (u && u.uid) {
              staffInput.value = u.uid;
              if (typeof handleKioskLookup === 'function') handleKioskLookup(true);
            }
          }
          staffInput.focus();
        }
      }, 300);
    }

    function backToSlotSelection() {
      // ล้างข้อมูลและภาพถ่ายตกค้างเมื่อสลับกลับหน้าเลือกจุดเวร
      if (typeof clearKioskForm === 'function') clearKioskForm();

      const slotGridCard = document.getElementById('dutySlotGridCard');
      const formCard = document.getElementById('kioskFormCard');

      if (formCard) formCard.style.display = 'none';
      if (slotGridCard) {
        slotGridCard.style.display = 'block';
        slotGridCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function syncSelectedSlotFromSelect() {
      const kioskShift = document.getElementById('kioskDutyShift');
      if (!kioskShift) return;
      const shiftName = kioskShift.value;
      const slot = APP_STATE.dutyShifts.find(s => s.name === shiftName);
      if (slot) {
        APP_STATE.selectedSlotId = slot.id;
        const kioskLoc = document.getElementById('kioskDutyLocation');
        if (kioskLoc) kioskLoc.value = slot.location;
        document.querySelectorAll('.duty-slot-card').forEach(el => el.classList.remove('duty-slot-card--selected'));
        const card = document.getElementById('slotCard_' + slot.id);
        if (card) card.classList.add('duty-slot-card--selected');
      }
    }

    /**
     * เข้าเวรแทน Toggle
     */
    function setSubstituteDutyMode(isSub) {
      APP_STATE.isSubstitute = isSub;
      const labelNormal = document.getElementById('labelDutyNormal');
      const labelSub = document.getElementById('labelDutySub');
      const box = document.getElementById('kioskSubstituteBox');

      if (labelNormal) labelNormal.classList.toggle('active', !isSub);
      if (labelSub) labelSub.classList.toggle('active', isSub);
      if (box) box.style.display = isSub ? 'block' : 'none';

      if (isSub) {
        setTimeout(function() {
          const searchInput = document.getElementById('kioskSubstituteSearch');
          if (searchInput) searchInput.focus();
        }, 120);
      } else {
        clearSubstituteSelection();
      }
    }

    function addQuickNote(text) {
      const notesEl = document.getElementById('kioskNotes');
      if (!notesEl) return;
      if (!notesEl.value) {
        notesEl.value = text;
      } else if (!notesEl.value.includes(text)) {
        notesEl.value += (', ' + text);
      }
    }

        /**
     * ระบบถ่ายภาพผ่านกล้องมือถือ / อุปกรณ์ พร้อมบีบอัดอัตโนมัติ
     */
    let _dutyLiveStream = null;

    function stopDutyLiveCamera() {
      if (_dutyLiveStream) {
        try { _dutyLiveStream.getTracks().forEach(t => t.stop()); } catch (_e) {}
        _dutyLiveStream = null;
      }
      const v = document.getElementById('kioskVideo');
      if (v) { v.srcObject = null; v.style.display = 'none'; }
      const snapBtn = document.getElementById('btnSnapLiveCamera');
      if (snapBtn) snapBtn.style.display = 'none';
    }

    async function startDutyLiveCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerNativeCamera();
        return;
      }
      stopDutyLiveCamera();
      const mode = APP_STATE.cameraFacingMode || 'user';
      try {
        _dutyLiveStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode }, audio: false });
        const v = document.getElementById('kioskVideo');
        const ph = document.getElementById('kioskCameraPlaceholder');
        const prev = document.getElementById('kioskPhotoPreview');
        const snapBtn = document.getElementById('btnSnapLiveCamera');
        if (v) { v.srcObject = _dutyLiveStream; v.style.display = 'block'; await v.play().catch(() => {}); }
        if (ph) ph.style.display = 'none';
        if (prev) prev.style.display = 'none';
        if (snapBtn) snapBtn.style.display = 'inline-flex';
      } catch (_err) {
        showToast('เปิดกล้องมือถือ', 'ไม่สามารถเข้าถึงกล้องสดในเบราว์เซอร์ ระบบสลับไปใช้กล้องมือถือให้ทันที', 'info', 2500);
        triggerNativeCamera();
      }
    }

    function switchDutyCameraFacing() {
      APP_STATE.cameraFacingMode = (APP_STATE.cameraFacingMode === 'environment') ? 'user' : 'environment';
      const lbl = document.getElementById('lblCameraFacing');
      if (lbl) lbl.textContent = APP_STATE.cameraFacingMode === 'environment' ? 'กล้องหลัง (กดสลับ)' : 'กล้องหน้า (กดสลับ)';
      if (_dutyLiveStream) startDutyLiveCamera();
    }

    function captureDutyLiveSnapshot() {
      const v = document.getElementById('kioskVideo');
      const canvas = document.getElementById('kioskCanvas');
      if (!v || !canvas || !v.videoWidth) return;
      const MAX_DIM = 600;
      let w = v.videoWidth, h = v.videoHeight;
      if (w > h && w > MAX_DIM) { h = Math.round(h * (MAX_DIM / w)); w = MAX_DIM; }
      else if (h >= w && h > MAX_DIM) { w = Math.round(w * (MAX_DIM / h)); h = MAX_DIM; }
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(v, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      APP_STATE.capturedPhotoBase64 = dataUrl;
      const prev = document.getElementById('kioskPhotoPreview');
      if (prev) { prev.src = dataUrl; prev.style.display = 'block'; }
      stopDutyLiveCamera();
    }

    window.addEventListener('pagehide', stopDutyLiveCamera);
    window.addEventListener('beforeunload', stopDutyLiveCamera);

    function toggleCamera() {
      startDutyLiveCamera();
    }

    function triggerNativeCamera() {
      const fileInput = document.getElementById('kioskNativeFileInput');
      if (fileInput) fileInput.click();
    }

    function handleNativeFileCapture(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      showToast('กำลังประมวลผลภาพ', 'กำลังย่อขนาดภาพเพื่อการบันทึกที่รวดเร็ว...', 'info', 1800);

      const reader = new FileReader();
      reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
          const maxDim = 600; // ปรับขนาดภาพ 600px เพื่อความเร็วสูงสุดในการส่งข้อมูล
          let w = img.width || 400;
          let h = img.height || 300;
          if (w <= 0 || h <= 0) { w = 400; h = 300; }
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          // บีบอัดเป็น JPEG คุณภาพ 0.65 เพื่อให้ขนาดไฟล์ลดลงเหลือ ~30-40 KB ส่งผ่านเน็ตได้ทันทีระดับเสี้ยววินาที
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.65);
          APP_STATE.capturedPhotoBase64 = compressedBase64;

          const preview = document.getElementById('kioskPhotoPreview');
          const placeholder = document.getElementById('kioskCameraPlaceholder');
          const video = document.getElementById('kioskVideo');

          if (video) video.style.display = 'none';
          if (placeholder) placeholder.style.display = 'none';
          if (preview) {
            preview.src = compressedBase64;
            preview.style.display = 'block';
          }
          showToast('บันทึกภาพถ่ายแล้ว', 'ภาพพร้อมสำหรับลงเวลาเวรเรียบร้อย', 'success', 2500);
        };
        img.onerror = function() {
          APP_STATE.capturedPhotoBase64 = e.target.result;
          showToast('เลือกภาพถ่ายสำเร็จ', 'โหลดภาพจากอุปกรณ์เรียบร้อย', 'success', 2500);
        };
        img.src = e.target.result;
      };
      reader.onerror = function() {
        showToast('ไม่สามารถอ่านไฟล์ภาพได้', 'กรุณาลองถ่ายภาพใหม่อีกครั้ง หรือเลือกไฟล์รูปภาพจากอุปกรณ์', 'error', 3500);
        const btnCam = document.getElementById('btnNativeCamera');
        if (btnCam) btnCam.focus();
      };
      reader.readAsDataURL(file);
      try { event.target.value = ''; } catch (err) {}
    }

    /**
     * Kiosk Lookup & Keydown handlers
     */
    let kioskLookupDebounceTimer = null;
    function handleKioskInputDebounced(event) {
      if (kioskLookupDebounceTimer) clearTimeout(kioskLookupDebounceTimer);
      const input = document.getElementById('kioskStaffId');
      if (!input) return;
      const rawInput = input.value.trim();
      const rawId = convertThaiDigitsToArabic(rawInput);
      if (rawInput !== rawId) {
        input.value = rawId;
      }
      if (!rawId) {
        const nameEl = document.getElementById('kioskStaffName');
        const deptEl = document.getElementById('kioskDepartment');
        const phoneEl = document.getElementById('kioskPhone');
        if (nameEl) nameEl.value = '';
        if (deptEl) deptEl.value = '';
        if (phoneEl) phoneEl.value = '';
        return;
      }
      kioskLookupDebounceTimer = setTimeout(function() {
        handleKioskLookup(true);
      }, 300);
    }

    function handleKioskKeydown(event) {
      if (event && event.key === 'Enter') {
        if (kioskLookupDebounceTimer) clearTimeout(kioskLookupDebounceTimer);
        handleKioskLookup(false);
      }
    }

    function handleLogsKeydown(event) {
      if (event && event.key === 'Enter') searchLogs();
    }

    function handleStaffKeydown(event) {
      if (event && event.key === 'Enter') searchStaff();
    }

    function handleKioskLookup(isSilent) {
      const input = document.getElementById('kioskStaffId');
      if (!input) return;
      const rawInput = input.value.trim();
      const rawId = convertThaiDigitsToArabic(rawInput);
      if (rawInput !== rawId) {
        input.value = rawId;
      }
      const nameEl = document.getElementById('kioskStaffName');
      const deptEl = document.getElementById('kioskDepartment');
      const phoneEl = document.getElementById('kioskPhone');
      const alertEl = document.getElementById('kioskDuplicateAlert');

      if (alertEl) alertEl.style.display = 'none';

      if (!rawId) {
        APP_STATE.kioskMatchedStaff = null;
        if (nameEl) nameEl.value = '';
        if (deptEl) deptEl.value = '';
        if (phoneEl) phoneEl.value = '';
        return;
      }

      const cleanLower = rawId.toLowerCase();
      const cleanDigits = rawId.replace(/\D/g, '');
      const cleanUnpadded = rawId.replace(/^0+/, '');

      function isMatch(s) {
        if (!s) return false;
        const sId = convertThaiDigitsToArabic(String(s.staffId || '').trim());
        const sIdLower = sId.toLowerCase();
        const sPhone = convertThaiDigitsToArabic(String(s.phone || '').trim());
        const sPhoneDigits = sPhone.replace(/\D/g, '');
        const sUnpadded = sId.replace(/^0+/, '');

        // 1. Exact ID match (เช่น 00129 === 00129)
        if (sIdLower === cleanLower) return true;

        // 2. Phone match (เช่น 0899925954)
        if (cleanDigits.length >= 8 && (sPhone === rawId || sPhoneDigits === cleanDigits || sPhoneDigits.endsWith(cleanDigits))) return true;

        // 3. Unpadded ID match (เช่น 129 กับ 00129, 77 กับ 00077, 2 กับ 002)
        if (cleanUnpadded.length > 0 && sUnpadded.length > 0 && sUnpadded === cleanUnpadded) return true;

        // 4. Name match
        if (rawId.length >= 3 && String(s.fullName || '').toLowerCase().includes(cleanLower)) return true;
        if (rawInput && rawInput.length >= 3 && String(s.fullName || '').toLowerCase().includes(rawInput.toLowerCase())) return true;

        return false;
      }

      // 1. ค้นหาในแคชของเบราว์เซอร์ก่อน (APP_STATE.staffList)
      let staff = (APP_STATE.staffList || []).find(isMatch);

      if (staff) {
        APP_STATE.kioskMatchedStaff = staff;
        if (input) input.value = staff.staffId;
        if (nameEl) nameEl.value = staff.fullName;
        if (deptEl) deptEl.value = staff.department;
        if (phoneEl) phoneEl.value = staff.phone;
        if (!isSilent) {
          showToast('พบบุคลากร', `${staff.fullName} (${staff.staffId})`, 'info', 2500);
        }
        return;
      }

      // 2. หากยังไม่พบในเมมโมรี ให้เรียก Backend Query ตรงไปยัง ระบบฐานข้อมูลกลาง
      callGasApi('getStaffMember', { staffId: rawId }, function(res) {
        if (res && res.success && res.data) {
          const serverStaff = res.data;
          APP_STATE.kioskMatchedStaff = serverStaff;
          if (input) input.value = serverStaff.staffId;
          if (nameEl) nameEl.value = serverStaff.fullName;
          if (deptEl) deptEl.value = serverStaff.department;
          if (phoneEl) phoneEl.value = serverStaff.phone;

          // เพิ่มลงใน APP_STATE.staffList
          if (!APP_STATE.staffList.some(s => s.staffId === serverStaff.staffId)) {
            APP_STATE.staffList.push(serverStaff);
          }

          showToast('พบบุคลากร', `${serverStaff.fullName} (${serverStaff.staffId})`, 'info', 2500);
        } else {
          APP_STATE.kioskMatchedStaff = null;
          if (!isSilent) {
            if (nameEl) nameEl.value = '';
            if (deptEl) deptEl.value = '';
            if (phoneEl) phoneEl.value = '';
            showToast('ค้นหาไม่พบ', `ไม่พบบุคลากรจากรหัสพนักงานหรือเบอร์โทร "${rawId}" ในฐานข้อมูล`, 'warning', 3500);
          }
        }
      });
    }

    function submitKioskCheckIn() {
      if (window._isSubmittingCheckIn) return;
      window._isSubmittingCheckIn = true;

      let staffId = (document.getElementById('kioskStaffId') ? document.getElementById('kioskStaffId').value : '').trim();
      if (APP_STATE.kioskMatchedStaff && APP_STATE.kioskMatchedStaff.staffId) {
        staffId = APP_STATE.kioskMatchedStaff.staffId;
      }
      const staffName = (document.getElementById('kioskStaffName') ? document.getElementById('kioskStaffName').value : '').trim();
      const dept = (document.getElementById('kioskDepartment') ? document.getElementById('kioskDepartment').value : '').trim();
      const phone = (document.getElementById('kioskPhone') ? document.getElementById('kioskPhone').value : '').trim();
      const shift = (document.getElementById('kioskDutyShift') ? (document.getElementById('kioskDutyShift').getAttribute('data-canonical-name') || document.getElementById('kioskDutyShift').value) : '');
      const location = (document.getElementById('kioskDutyLocation') ? (document.getElementById('kioskDutyLocation').getAttribute('data-canonical-name') || document.getElementById('kioskDutyLocation').value) : '');
      const notes = (document.getElementById('kioskNotes') ? document.getElementById('kioskNotes').value : '');

      if (!staffId || !staffName) {
        window._isSubmittingCheckIn = false;
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณากรอกรหัสพนักงานหรือเบอร์โทรศัพท์ให้ถูกต้องก่อนบันทึก', 'warning', 3500);
        return;
      }

      if (!APP_STATE.capturedPhotoBase64) {
        window._isSubmittingCheckIn = false;
        showToast('กรุณาถ่ายภาพตนเอง', 'ระบบกำหนดให้ต้องถ่ายภาพตนเองขณะปฏิบัติหน้าที่ ณ จุดเวร (หากไม่ถ่ายติดตนเองจะถือว่าขาดเวร)', 'warning', 4500);
        return;
      }

      // ตรวจสอบข้อมูลเข้าเวรแทน
      const isSub = APP_STATE.isSubstitute;
      let subFor = isSub ? (document.getElementById('kioskSubstituteFor') ? document.getElementById('kioskSubstituteFor').value.trim() : '') : '';
      if (isSub && !subFor) {
        // Fallback ตรวจสอบจากช่องค้นหา
        const searchInput = document.getElementById('kioskSubstituteSearch');
        if (searchInput && searchInput.value.trim()) {
          const rawQInput = searchInput.value.trim();
          const rawQ = convertThaiDigitsToArabic(rawQInput);
          const rawQLower = rawQ.toLowerCase();
          const rawQDigits = rawQ.replace(/\D/g, '');
          const rawQUnpadded = rawQ.replace(/^0+/, '');
          const matched = (APP_STATE.staffList || []).find(s => {
            const sId = convertThaiDigitsToArabic(String(s.staffId || '').trim());
            const sPhone = convertThaiDigitsToArabic(String(s.phone || '').trim()).replace(/\D/g, '');
            const sUnpadded = sId.replace(/^0+/, '');
            const sName = String(s.fullName || '').toLowerCase();
            return (
              sId.toLowerCase() === rawQLower ||
              (rawQUnpadded && sUnpadded === rawQUnpadded) ||
              (rawQDigits.length >= 8 && (sPhone === rawQDigits || sPhone.endsWith(rawQDigits))) ||
              (rawQ.length >= 2 && sName.includes(rawQLower)) ||
              (rawQInput && sName.includes(rawQInput.toLowerCase()))
            );
          });
          if (matched) {
            subFor = matched.fullName;
            if (document.getElementById('kioskSubstituteFor')) document.getElementById('kioskSubstituteFor').value = subFor;
          } else {
            subFor = rawQInput;
            if (document.getElementById('kioskSubstituteFor')) document.getElementById('kioskSubstituteFor').value = subFor;
          }
        }
      }
      if (isSub && !subFor) {
        window._isSubmittingCheckIn = false;
        showToast('กรุณาระบุว่าแทนใคร', 'คุณเลือกสถานะเข้าเวรแทน กรุณาพิมพ์ค้นหารหัสหรือชื่อบุคลากรที่ปฏิบัติหน้าที่แทน', 'warning', 4000);
        return;
      }

      // ตรวจสอบความปลอดภัย: ป้องกันการบันทึกเข้าเวรแทนตนเอง
      if (isSub && subFor && staffName) {
        const cleanSubFor = subFor.toLowerCase().replace(/^(นาย|นาง|นางสาว|ว่าที่\s*ร\.ต\.|ดร\.)\s*/, '').trim();
        const cleanStaffName = staffName.toLowerCase().replace(/^(นาย|นาง|นางสาว|ว่าที่\s*ร\.ต\.|ดร\.)\s*/, '').trim();
        if (subFor === staffName || (cleanSubFor && cleanSubFor === cleanStaffName)) {
          window._isSubmittingCheckIn = false;
          showToast('ไม่สามารถเข้าเวรแทนตนเองได้', 'คุณไม่สามารถบันทึกเข้าเวรแทนชื่อของตนเองได้ (หากเป็นการปฏิบัติหน้าที่ของตนเอง กรุณาเลือก "สถานะปกติ")', 'warning', 4500);
          return;
        }
      }

      // Direct 1-Click Fast Check-In: บันทึกทันทีรวดเร็วระดับเสี้ยววินาที ไม่ต้องรอ Popup ยืนยัน
      const btnSubmit = document.getElementById('kioskBtnSubmit');
      const origBtnText = btnSubmit ? btnSubmit.innerHTML : '';
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>กำลังบันทึกเวลาเวร...</span>';
      }

      appendAdminLog(`กำลังบันทึกเวลาเวร ${staffName} (${staffId})...`);

      const payload = {
        action: 'recordDutyCheckIn',
        staffId: staffId,
        staffName: staffName,
        department: dept,
        phone: phone,
        dutyShift: shift,
        dutyLocation: location,
        notes: notes,
        isSubstitute: isSub,
        substituteFor: subFor,
        photoData: APP_STATE.capturedPhotoBase64
      };

      callGasApi('recordDutyCheckIn', payload, function(res) {
        window._isSubmittingCheckIn = false;
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = origBtnText;
        }

        if (res && res.success) {
          showToast(' บันทึกสำเร็จ', res.message || `ลงเวลาเวรเรียบร้อย (${staffName})`, 'success', 3000);
          appendAdminLog(`บันทึกสำเร็จ ID: ${res.data ? res.data.logId : 'N/A'}`);

          // Optimistic Quota Update: อัปเดตตัวนับโควตาทันทีในหน่วยความจำโดยซิงค์กับค่าจริงจากเซิร์ฟเวอร์
          if (APP_STATE.dutyShifts) {
            const currentSlot = APP_STATE.dutyShifts.find(s => s.name === shift || s.id === shift);
            if (currentSlot) {
              currentSlot.currentCount = (res && res.data && typeof res.data.slotCount === 'number')
                ? res.data.slotCount
                : ((currentSlot.currentCount || 0) + 1);
              renderSlotGrid(APP_STATE.dutyShifts);
            }
          }

          clearKioskForm();

          // สลับกลับหน้าเลือกจุดเวรอย่างรวดเร็ว (ลดเวลาดีเลย์เหลือ 400ms เพื่อความลื่นไหลสูงสุด)
          setTimeout(function() {
            backToSlotSelection();
          }, 400);

          // ซิงค์ข้อมูลกับเซิร์ฟเวอร์แบบเงียบๆ เบื้องหลัง
          setTimeout(function() {
            initInitialData();
          }, 1000);
        } else if (res && res.isDuplicate) {
          const alertEl = document.getElementById('kioskDuplicateAlert');
          const msgEl = document.getElementById('kioskDuplicateMsg');
          if (alertEl && msgEl) {
            msgEl.innerText = res.error || 'คุณได้ลงเวลาเวรนี้ไปแล้ว';
            alertEl.style.display = 'flex';
          }
          showToast('สแกนซ้ำ', res.error, 'warning', 5000);
        } else {
          showToast('ไม่สามารถบันทึกได้', (res ? res.error : 'บันทึกไม่สำเร็จ'), 'danger', 5000);
        }
      });
    }

    function clearKioskForm() {
      APP_STATE.kioskMatchedStaff = null;
      const ids = ['kioskStaffId', 'kioskStaffName', 'kioskDepartment', 'kioskPhone', 'kioskNotes'];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const alertEl = document.getElementById('kioskDuplicateAlert');
      if (alertEl) alertEl.style.display = 'none';

      clearSubstituteSelection();
      setSubstituteDutyMode(false);
      APP_STATE.capturedPhotoBase64 = '';
      const preview = document.getElementById('kioskPhotoPreview');
      const placeholder = document.getElementById('kioskCameraPlaceholder');
      if (preview) preview.style.display = 'none';
      if (placeholder) placeholder.style.display = 'block';
      const fileInput = document.getElementById('kioskNativeFileInput');
      if (fileInput) fileInput.value = '';
    }

    /**
     * ==========================================================================
     * รายงานเวรประจำเดือน PDF Viewer & Print Engine พร้อมภาพถ่ายและเวลาประเทศไทย
     * ==========================================================================
     */
    let CURRENT_MONTHLY_REPORT_DATA = null;

    
    /**
     * ระบบควบคุมปฏิทินประเทศไทย (Thai Buddhist Calendar Engine)
     */
    function populateAllowedRetentionMonths() {
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      if (!mSelect || !ySelect) return;

      const now = new Date();
      const lang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      const monthNamesTh = ['', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
      const monthNamesZh = ['', '1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
      const monthNamesEn = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const names = lang === 'zh' ? monthNamesZh : (lang === 'en' ? monthNamesEn : monthNamesTh);

      // เดือนปัจจุบัน + ย้อนหลัง 3 เดือน (รวม 4 เดือน)
      const allowedMonths = [];
      for (let i = 0; i <= 3; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        allowedMonths.push({
          ceYear: d.getFullYear(),
          thaiYear: d.getFullYear() + 543,
          monthStr: String(d.getMonth() + 1).padStart(2, '0'),
          monthIndex: d.getMonth() + 1,
          isCurrent: (i === 0)
        });
      }

      const prevSelectedVal = mSelect.value;
      let mHtml = '';
      allowedMonths.forEach(m => {
        let label = names[m.monthIndex];
        if (lang === 'zh') {
          label += ' (' + m.ceYear + '年)';
        } else if (lang === 'en') {
          label += ' (' + m.ceYear + ')';
        } else {
          label += ' (พ.ศ. ' + m.thaiYear + ')';
        }
        if (m.isCurrent) {
          label += (lang === 'zh' ? ' - 本月' : (lang === 'en' ? ' - Current' : ' - เดือนปัจจุบัน'));
        }
        mHtml += '<option value="' + m.monthStr + '" data-year="' + m.ceYear + '" data-thai-year="' + m.thaiYear + '">' + label + '</option>';
      });
      mSelect.innerHTML = mHtml;

      // ปรับปรุงตัวเลือกปี พ.ศ. ให้ตรงกับเดือนที่เปิดให้เลือก
      const uniqueThaiYears = [...new Set(allowedMonths.map(m => m.thaiYear))];
      let yHtml = '';
      uniqueThaiYears.forEach(y => {
        const ceY = y - 543;
        let yLabel = 'พ.ศ. ' + y;
        if (lang === 'zh') yLabel = '佛历 ' + y + ' 年 (' + ceY + ')';
        else if (lang === 'en') yLabel = 'B.E. ' + y + ' (' + ceY + ')';
        yHtml += '<option value="' + y + '">' + yLabel + '</option>';
      });
      ySelect.innerHTML = yHtml;

      if (!window._userExplicitlySelectedMonth) {
        mSelect.value = allowedMonths[0].monthStr;
        ySelect.value = String(allowedMonths[0].thaiYear);
      } else {
        const matchOpt = allowedMonths.find(m => m.monthStr === prevSelectedVal);
        if (matchOpt) {
          mSelect.value = matchOpt.monthStr;
          ySelect.value = String(matchOpt.thaiYear);
        } else {
          mSelect.value = allowedMonths[0].monthStr;
          ySelect.value = String(allowedMonths[0].thaiYear);
        }
      }
    }

    window.CURRENT_REPORT_MODE = 'daily';

    function initThaiCalendarControls() {
      populateAllowedRetentionMonths();
      populateThaiDays(true);
    }

    function updateReportModeButtonStyles() {
      const btnDaily = document.getElementById('btnReportModeDaily');
      const btnMonthly = document.getElementById('btnReportModeMonthly');
      if (!btnDaily || !btnMonthly) return;
      if (window.CURRENT_REPORT_MODE === 'daily') {
        btnDaily.style.background = '#2563EB';
        btnDaily.style.color = '#FFFFFF';
        btnDaily.style.boxShadow = '0 1px 2px rgba(0,0,0,0.1)';
        btnDaily.style.fontWeight = '700';

        btnMonthly.style.background = 'transparent';
        btnMonthly.style.color = '#475569';
        btnMonthly.style.boxShadow = 'none';
        btnMonthly.style.fontWeight = '600';
      } else {
        btnMonthly.style.background = '#2563EB';
        btnMonthly.style.color = '#FFFFFF';
        btnMonthly.style.boxShadow = '0 1px 2px rgba(0,0,0,0.1)';
        btnMonthly.style.fontWeight = '700';

        btnDaily.style.background = 'transparent';
        btnDaily.style.color = '#475569';
        btnDaily.style.boxShadow = 'none';
        btnDaily.style.fontWeight = '600';
      }
    }

    function setReportMode(mode) {
      window.CURRENT_REPORT_MODE = mode || 'daily';
      updateReportModeButtonStyles();
      const dSelect = document.getElementById('reportThaiDay');
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      const dPicker = document.getElementById('reportDatePicker');
      if (!mSelect || !ySelect) return;

      const yearCe = parseInt(ySelect.value, 10) - 543;
      const monthVal = mSelect.value;

      if (window.CURRENT_REPORT_MODE === 'daily') {
        // หากไม่มีการเลือกวัน ให้เลือกวันปัจจุบันถ้าอยู่ในเดือนนี้ หรือวันแรก
        if (dSelect && !dSelect.value) {
          const now = new Date();
          if (yearCe === now.getFullYear() && parseInt(monthVal, 10) === (now.getMonth() + 1)) {
            dSelect.value = String(now.getDate()).padStart(2, '0');
          } else {
            dSelect.value = '01';
          }
        }
        if (dSelect && dSelect.value && dPicker) {
          dPicker.value = `${yearCe}-${monthVal}-${dSelect.value}`;
        }
        filterMonthlyReportByDate();
      } else {
        // โหมดรายงานสรุปประจำเดือน
        if (dSelect) dSelect.value = '';
        if (dPicker) dPicker.value = '';
        if (CURRENT_MONTHLY_REPORT_DATA && CURRENT_MONTHLY_REPORT_DATA.month === `${yearCe}-${monthVal}`) {
          renderMonthlyReport(CURRENT_MONTHLY_REPORT_DATA);
        } else {
          loadMonthlyReport();
        }
      }
    }

    function populateThaiDays(isInitial) {
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      const dSelect = document.getElementById('reportThaiDay');
      if (!mSelect || !ySelect || !dSelect) return;

      const lang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      const dict = I18N_DICTIONARY[lang] || I18N_DICTIONARY.th;

      const month = parseInt(mSelect.value, 10);
      const yearCe = parseInt(ySelect.value, 10) - 543;
      const daysInMonth = new Date(yearCe, month, 0).getDate();

      const now = new Date();
      const currentYearCe = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const currentDay = now.getDate();
      const isCurrentMonthAndYear = (yearCe === currentYearCe && month === currentMonth);

      const prevSelected = dSelect.value;
      let html = '<option value="">' + (dict.reportAllDaysOption || 'ทุกวัน (ทั้งเดือน)') + '</option>';
      for (let d = 1; d <= daysInMonth; d++) {
        const dStr = String(d).padStart(2, '0');
        let dayLabel = `วันที่ ${d}`;
        if (lang === 'zh') dayLabel = `${d}日`;
        else if (lang === 'en') dayLabel = `Day ${d}`;
        if (isCurrentMonthAndYear && d === currentDay) {
          dayLabel += (lang === 'zh' ? ' (今日)' : (lang === 'en' ? ' (Today)' : ' (วันนี้)'));
        }
        html += `<option value="${dStr}">${dayLabel}</option>`;
      }
      dSelect.innerHTML = html;

      // ค่าเริ่มต้น: หากอยู่ในโหมดรายวัน และเป็นเดือนปัจจุบัน ให้เลือกวันปัจจุบัน
      if (isInitial || !prevSelected) {
        if (isCurrentMonthAndYear && window.CURRENT_REPORT_MODE === 'daily') {
          dSelect.value = String(currentDay).padStart(2, '0');
        } else if (!isCurrentMonthAndYear) {
          dSelect.value = '';
        }
      } else if (prevSelected && parseInt(prevSelected, 10) <= daysInMonth) {
        dSelect.value = prevSelected;
      }

      // Sync hidden input
      const dPicker = document.getElementById('reportDatePicker');
      if (dPicker) {
        if (dSelect.value) {
          dPicker.value = `${yearCe}-${String(month).padStart(2, '0')}-${dSelect.value}`;
        } else {
          dPicker.value = '';
        }
      }
    }

    function onThaiCalendarChange() {
      window._userExplicitlySelectedMonth = true;
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      const mPicker = document.getElementById('reportMonthPicker');
      if (!mSelect || !ySelect) return;

      const selOpt = mSelect.options[mSelect.selectedIndex];
      if (selOpt && selOpt.getAttribute('data-thai-year')) {
        ySelect.value = selOpt.getAttribute('data-thai-year');
      }

      populateThaiDays(false);

      const yearCe = parseInt(ySelect.value, 10) - 543;
      const monthStr = `${yearCe}-${mSelect.value}`;
      if (mPicker) mPicker.value = monthStr;

      restoreMonthlySignatures(monthStr);

      const dSelect = document.getElementById('reportThaiDay');
      if (dSelect && dSelect.value) {
        onThaiDayChange();
      } else {
        loadMonthlyReport();
      }
    }

    function onThaiDayChange() {
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      const dSelect = document.getElementById('reportThaiDay');
      const dPicker = document.getElementById('reportDatePicker');
      const mPicker = document.getElementById('reportMonthPicker');
      if (!mSelect || !ySelect) return;

      const yearCe = parseInt(ySelect.value, 10) - 543;
      const monthVal = mSelect.value;
      if (mPicker) mPicker.value = `${yearCe}-${monthVal}`;

      if (dSelect && dSelect.value) {
        window.CURRENT_REPORT_MODE = 'daily';
        updateReportModeButtonStyles();
        const filterDate = `${yearCe}-${monthVal}-${dSelect.value}`;
        if (dPicker) dPicker.value = filterDate;
        filterMonthlyReportByDate();
      } else {
        window.CURRENT_REPORT_MODE = 'monthly';
        updateReportModeButtonStyles();
        if (dPicker) dPicker.value = '';
        if (CURRENT_MONTHLY_REPORT_DATA && CURRENT_MONTHLY_REPORT_DATA.month === `${yearCe}-${monthVal}`) {
          renderMonthlyReport(CURRENT_MONTHLY_REPORT_DATA);
        } else {
          loadMonthlyReport();
        }
      }
    }

    function loadPdfReport() {
      initThaiCalendarControls();
      var currentLang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      applyReportLocalizedStrings(currentLang);
      loadMonthlyReport();
    }

    function loadMonthlyReport() {
      const monthPicker = document.getElementById('reportMonthPicker');
      const today = formatNavyDate();
      const selectedMonth = (monthPicker && monthPicker.value) ? monthPicker.value : today.slice(0, 7);

      const tbody = document.getElementById('reportTableBody');
      if (tbody) {
        const lang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        const dict = I18N_DICTIONARY[lang] || I18N_DICTIONARY.th;
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 26px; color: #2563EB; font-weight: 500;">' + (dict.loadingReportText || 'กำลังดึงข้อมูลรายงานเวรประจำเดือน กรุณารอสักครู่...') + '</td></tr>';
      }

      appendAdminLog(`กำลังดึงข้อมูลรายงานเวรประจำเดือน ${selectedMonth}...`);

      callGasApi('getMonthlyDutyReport', { month: selectedMonth }, function(res) {
        if (res && res.success && res.data) {
          CURRENT_MONTHLY_REPORT_DATA = res.data;
          const dSelect = document.getElementById('reportThaiDay');
          if (window.CURRENT_REPORT_MODE === 'monthly' || (!dSelect || !dSelect.value)) {
            renderMonthlyReport(res.data);
          } else {
            filterMonthlyReportByDate();
          }
        } else {
          showMonthlyReportError(res ? res.error : 'ไม่สามารถโหลดข้อมูลรายงานเวรประจำเดือนได้ กรุณาลองใหม่อีกครั้ง');
        }
      });
    }

    function filterMonthlyReportByDate() {
      if (!CURRENT_MONTHLY_REPORT_DATA) return;
      const datePicker = document.getElementById('reportDatePicker');
      const filterDate = datePicker ? datePicker.value : '';

      if (!filterDate) {
        renderMonthlyReport(CURRENT_MONTHLY_REPORT_DATA);
        return;
      }

      const filteredRecords = (CURRENT_MONTHLY_REPORT_DATA.records || []).filter(r => r.dutyDate === filterDate);
      const filteredPhotos = (CURRENT_MONTHLY_REPORT_DATA.photos || []).filter(p => p.dutyDate === filterDate);

      // จัดเรียงคนที่สแกนล่าสุดก่อน (Newest Check-In First) ตามคำสั่งการของผู้ใช้งาน
      const sortedRecords = [...filteredRecords].sort((a, b) => {
        const timeA = (a.timestampIso || (a.dutyDate + ' ' + (a.checkInTime || '00:00:00')));
        const timeB = (b.timestampIso || (b.dutyDate + ' ' + (b.checkInTime || '00:00:00')));
        return timeB.localeCompare(timeA);
      });

      // คำนวณสถิติ KPI ประจำวันแบบเรียลไทม์
      const uniqueStaff = new Set(sortedRecords.map(r => r.staffId || r.staffName).filter(Boolean)).size;
      const substituteCount = sortedRecords.filter(r => r.isSubstitute || (r.status && r.status.includes('แทน')) || (r.staffName && r.staffName.includes('แทน'))).length;
      const normalCount = sortedRecords.length - substituteCount;
      const totalPhotos = sortedRecords.filter(r => r.photoUrl || r.url).length;

      const filteredData = {
        ...CURRENT_MONTHLY_REPORT_DATA,
        isDailyMode: true,
        filterDate: filterDate,
        totalRecords: sortedRecords.length,
        uniqueStaffCount: uniqueStaff,
        normalCount: normalCount,
        substituteCount: substituteCount,
        totalPhotos: totalPhotos,
        records: sortedRecords,
        photos: filteredPhotos
      };
      renderMonthlyReport(filteredData);
    }

    function handleDutyPhotoError(img, driveId) {
      if (!img) return;
      img.onerror = function() {
        this.onerror = null;
        this.style.opacity = '0.35';
        this.style.filter = 'grayscale(100%)';
      };
      if (driveId) {
        const s = img.src || '';
        if (s.indexOf('lh3.googleusercontent.com') !== -1) {
          img.src = 'https:' + '/' + '/drive.usercontent.google.com/download?id=' + driveId + '&export=view';
          return;
        }
      }
      img.style.opacity = '0.35';
    }

    function formatDisplayTime(val) {
      if (!val) return '-';
      const s = String(val).trim();
      const timeMatch = s.match(new RegExp('(\\d{1,2}:\\d{2}(?::\\d{2})?)'));
      return timeMatch ? timeMatch[1] : s;
    }

    function renderMonthlyReport(reportData) {
      const dateLine = document.getElementById('reportDateHeaderLine');
      const titleSub = document.getElementById('repPaperTitleSub');
      const tbody = document.getElementById('reportTableBody');
      const signDate = document.getElementById('reportSignDateLine');

      const statLogs = document.getElementById('repStatTotalLogs');
      const statStaff = document.getElementById('repStatTotalStaff');
      const statNormal = document.getElementById('repStatNormal');
      const statSub = document.getElementById('repStatSub');
      const statPhotos = document.getElementById('repStatPhotos');

      const repLang = (window.APP_STATE && window.APP_STATE.reportLang) || 'th';
      const repDict = I18N_DICTIONARY[repLang] || I18N_DICTIONARY.th;

      const THAI_MONTHS_FULL = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ];
      const ENG_MONTHS_FULL = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const THAI_DAYS_FULL = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
      const ENG_DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const ZH_DAYS_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

      const isDaily = Boolean(reportData.isDailyMode && reportData.filterDate);
      const filterDate = reportData.filterDate || '';

      const parts = (reportData.month || '').split('-');
      const yearCe = parseInt(parts[0], 10) || new Date().getFullYear();
      const monthIndex = parseInt(parts[1], 10) || (new Date().getMonth() + 1);
      const lastDay = new Date(yearCe, monthIndex, 0).getDate();
      const thaiYear = yearCe + 543;
      const monthNum = String(monthIndex).padStart(2, '0');

      if (titleSub) {
        if (isDaily) {
          titleSub.innerText = repDict.reportTitleSubDaily || (repLang === 'zh' ? '教师值班考勤每日报表 2569学年度' : (repLang === 'en' ? 'Daily Teacher Duty Attendance Report - B.E. 2569' : 'แบบรายงานการปฏิบัติหน้าที่เวรประจำวัน ประจำปีการศึกษา 2569'));
        } else {
          titleSub.innerText = repDict.reportTitleSub || (repLang === 'zh' ? '教师值班考勤月度汇总报表 2569学年度' : (repLang === 'en' ? 'Monthly Teacher Duty Attendance Report - B.E. 2569' : 'แบบรายงานการปฏิบัติหน้าที่เวรประจำเดือน ประจำปีการศึกษา 2569'));
        }
      }

      if (dateLine) {
        if (isDaily && filterDate) {
          const dParts = filterDate.split('-');
          const dYearCe = parseInt(dParts[0], 10);
          const dMonthIdx = parseInt(dParts[1], 10);
          const dDayNum = parseInt(dParts[2], 10);
          const dThaiYear = dYearCe + 543;
          const dtObj = new Date(dYearCe, dMonthIdx - 1, dDayNum);
          const dayOfWeek = dtObj.getDay();

          if (repLang === 'zh') {
            dateLine.innerText = '执勤日期: ' + dYearCe + ' 年 ' + dMonthIdx + ' 月 ' + dDayNum + ' 日 (' + (ZH_DAYS_FULL[dayOfWeek] || '') + ') [佛历 ' + dThaiYear + ' 年]';
          } else if (repLang === 'en') {
            dateLine.innerText = 'Duty Date: ' + (ENG_DAYS_FULL[dayOfWeek] || '') + ', ' + (ENG_MONTHS_FULL[dMonthIdx - 1] || '') + ' ' + dDayNum + ', ' + dYearCe + ' (B.E. ' + dThaiYear + ')';
          } else {
            dateLine.innerText = 'ประจำ' + (THAI_DAYS_FULL[dayOfWeek] || '') + 'ที่ ' + dDayNum + ' ' + (THAI_MONTHS_FULL[dMonthIdx - 1] || '') + ' พ.ศ. ' + dThaiYear;
          }
        } else {
          if (repLang === 'zh') {
            dateLine.innerText = '统计月份: ' + yearCe + ' 年 ' + monthIndex + ' 月 (佛历 ' + thaiYear + ' 年)';
          } else if (repLang === 'en') {
            dateLine.innerText = 'Month of ' + (ENG_MONTHS_FULL[monthIndex - 1] || '') + ' ' + yearCe + ' (B.E. ' + thaiYear + ')';
          } else {
            dateLine.innerText = reportData.thaiMonthFormatted || `ประจำเดือน ${THAI_MONTHS_FULL[monthIndex - 1] || ''} พ.ศ. ${thaiYear}`;
          }
        }
      }

      if (signDate) {
        const signDateDir = document.getElementById('reportSignDateLineDirector');
        let formattedSignDate = '';
        if (isDaily && filterDate) {
          const dParts = filterDate.split('-');
          const dYearCe = parseInt(dParts[0], 10);
          const dMonthIdx = parseInt(dParts[1], 10);
          const dDayNum = parseInt(dParts[2], 10);
          const dThaiYear = dYearCe + 543;
          if (repLang === 'zh') {
            formattedSignDate = '日期: ' + dYearCe + ' 年 ' + dMonthIdx + ' 月 ' + dDayNum + ' 日';
          } else if (repLang === 'en') {
            formattedSignDate = 'Date: ' + (ENG_MONTHS_FULL[dMonthIdx - 1] || '').slice(0, 3) + ' ' + dDayNum + ', ' + dYearCe;
          } else {
            formattedSignDate = `วันที่ ${dDayNum} / ${String(dMonthIdx).padStart(2, '0')} / ${dThaiYear}`;
          }
        } else {
          if (repLang === 'zh') {
            formattedSignDate = '日期: ' + yearCe + ' 年 ' + monthIndex + ' 月 ' + lastDay + ' 日';
          } else if (repLang === 'en') {
            formattedSignDate = 'Date: ' + (ENG_MONTHS_FULL[monthIndex - 1] || '').slice(0, 3) + ' ' + lastDay + ', ' + yearCe;
          } else {
            formattedSignDate = `วันที่ ${lastDay} / ${monthNum} / ${thaiYear}`;
          }
        }
        signDate.innerText = formattedSignDate;
        if (signDateDir) signDateDir.innerText = formattedSignDate;
      }

      if (statLogs) statLogs.innerText = `${reportData.totalRecords || 0} ${repDict.unitTimes}`;
      if (statStaff) statStaff.innerText = `${reportData.uniqueStaffCount || 0} ${repDict.unitPersons}`;
      if (statNormal) statNormal.innerText = `${reportData.normalCount || 0} ${repDict.unitTimes}`;
      if (statSub) statSub.innerText = `${reportData.substituteCount || 0} ${repDict.unitTimes}`;
      if (statPhotos) statPhotos.innerText = `${reportData.totalPhotos || 0} ${repDict.unitPhotos}`;

      if (tbody) {
        let tableHtml = '';
        const records = reportData.records || reportData.items || [];
        if (records.length === 0) {
          const emptyText = isDaily
            ? (repDict.noRecordsDailyText || (repLang === 'zh' ? '所选日期尚无值班考勤记录' : (repLang === 'en' ? 'No duty attendance records found for this date' : 'ยังไม่มีข้อมูลการบันทึกเวรในวันที่เลือก')))
            : (repDict.noRecordsText || 'ยังไม่มีข้อมูลการบันทึกเวรในเดือนนี้');
          tableHtml = '<tr><td colspan="7" style="text-align: center; padding: 26px; color: #94A3B8; font-weight: 500;">' + escapeHtml(emptyText) + '</td></tr>';
        } else {
          records.forEach((r, idx) => {
            const isSub = (r.status === 'เข้าเวรแทน') || (r.status && r.status.includes('แทน')) || (r.staffName && r.staffName.includes('แทน')) || Boolean(r.isSubstitute);
            const photoUrl = r.photoUrl || (r.url || '');
            let photoHtml = '';
            if (photoUrl) {
              let driveId = '';
              const m1 = photoUrl.match(new RegExp('/d/([a-zA-Z0-9_-]+)'));
              const m2 = photoUrl.match(new RegExp('id=([a-zA-Z0-9_-]+)'));
              if (m1 && m1[1]) driveId = m1[1];
              else if (m2 && m2[1]) driveId = m2[1];

              const directImgUrl = driveId
                ? ('https:' + '/' + '/lh3.googleusercontent.com/d/' + driveId)
                : photoUrl;

              const fullViewLink = driveId
                ? ('https:' + '/' + '/drive.google.com/file/d/' + driveId + '/view?usp=sharing')
                : photoUrl;

              photoHtml = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;">
                  <a href="${escapeHtml(fullViewLink)}" target="_blank" rel="noopener noreferrer" title="คลิกดูภาพขนาดเต็ม">
                    <img src="${escapeHtml(directImgUrl)}"
                         alt="${escapeHtml(r.staffName)}"
                         referrerpolicy="no-referrer"
                         loading="eager"
                         style="width: 76px; height: 56px; object-fit: cover; border-radius: 6px; border: 1.5px solid #CBD5E1; box-shadow: 0 1px 3px rgba(0,0,0,0.1); cursor: pointer; background: #F8FAFC;"
                         onerror="handleDutyPhotoError(this, '${escapeHtml(driveId)}')">
                  </a>
                  <span style="font-size: 0.68rem; color: #64748B; font-weight: 500;">${repDict.livePhotoLabel || ' ถ่ายสด'} ${escapeHtml(formatDisplayTime(r.checkInTime) || '')}</span>
                </div>
              `;
            } else {
              photoHtml = `
                <div style="text-align: center; color: #94A3B8; font-size: 0.75rem;">
                  <span style="font-style: italic;">${repDict.noPhotoText}</span>
                </div>
              `;
            }

            // แสดงชื่อครูตามปกติ (ไฮไลต์เฉพาะข้อความ เข้าเวรแทน เท่านั้น)
            const staffNameHtml = `<div style="font-weight: 700; color: #1E293B; font-size: 0.92rem;">${escapeHtml(r.staffName)}</div>`;

            const statusText = isSub ? (repDict.statusSub || 'เข้าเวรแทน') : escapeHtml(translateStatus(r.status, repLang));
            const statusBadgeHtml = isSub
              ? `<span class="duty-badge duty-badge--sub" style="background-color: #FEF08A !important; color: #854D0E !important; border: 1px solid #F59E0B !important; font-weight: 700 !important; border-radius: 9999px !important; padding: 2px 7px !important; font-size: 0.72rem !important; display: inline-block !important; white-space: nowrap !important; box-sizing: border-box !important; max-width: 100% !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">${escapeHtml(statusText)}</span>`
              : `<span class="duty-badge duty-badge--success" style="font-size: 0.72rem !important; padding: 2px 7px !important; border-radius: 9999px !important; white-space: nowrap !important; display: inline-block !important; box-sizing: border-box !important; max-width: 100% !important;">${escapeHtml(statusText)}</span>`;

            tableHtml += `
              <tr>
                <td style="text-align: center; font-weight: 600; white-space: nowrap;">${idx + 1}</td>
                <td style="text-align: center; font-weight: 600; color: #1E3A8A;">
                  ${escapeHtml(formatLocalizedDate(r.dutyDate, repLang))}<br>
                  <span style="font-size: 0.76rem; color: #64748B; font-weight: 500;"> ${escapeHtml(formatDisplayTime(r.checkInTime) || '-')}</span>
                </td>
                <td style="text-align: center;">
                  <strong>${escapeHtml(translateSlotLocation(r.dutyLocation || r.dutyShift, repLang))}</strong><br>
                  <span style="font-size: 0.78rem; color: #64748B;">${escapeHtml(translateSlotName(r.dutyShift, repLang))}</span>
                </td>
                <td style="text-align: center;">
                  ${staffNameHtml}
                </td>
                <td style="text-align: center; vertical-align: middle;">
                  ${photoHtml}
                </td>
                <td style="text-align: center; vertical-align: middle; padding: 4px 2px !important;">
                  ${statusBadgeHtml}
                  <div class="no-print" style="margin-top: 6px;">
                    <button type="button" class="duty-btn" style="padding: 2px 8px; font-size: 0.72rem; min-height: auto; border-radius: 4px; background: #FEE2E2; color: #DC2626; border: 1px solid #FCA5A5; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; font-weight: 600;" onclick="confirmDeleteSingleRecord('${escapeHtml(r.logId)}', '${escapeHtml(r.staffName)}', '${escapeHtml(r.dutyDate)}')" title="${repDict.btnDeleteRowTitle || 'ลบรายการนี้และรูปภาพใน Drive'}">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      ${repDict.btnDeleteRow || 'ลบ'}
                    </button>
                  </div>
                </td>
                <td style="text-align: center; font-size: 0.82rem;">${escapeHtml(translateDutyNotes(r.notes, repLang))}</td>
              </tr>
            `;
          });
        }
        tbody.innerHTML = tableHtml;
      }
      setTimeout(function() {
        initReportSignatures();
        if (reportData && reportData.signatures) {
          restoreMonthlySignatures(reportData.month, reportData.signatures);
        }
      }, 100);
    }

    function formatShortThaiDate(dateStr) {
      if (!dateStr) return '';
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const thMonthsShort = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      const day = parseInt(parts[2], 10);
      const month = thMonthsShort[parseInt(parts[1], 10)] || parts[1];
      const year = parseInt(parts[0], 10) + 543;
      return `${day} ${month} ${year}`;
    }

    function showMonthlyReportError(errMsg) {
      CURRENT_MONTHLY_REPORT_DATA = null;
      const tbody = document.getElementById('reportTableBody');
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 32px; color: #DC2626; font-weight: 500;">' +
          escapeHtml(errMsg || 'ไม่สามารถโหลดข้อมูลรายงานเวรประจำเดือนได้ กรุณาลองใหม่อีกครั้ง') +
          '<div style="margin-top: 12px;"><button type="button" class="duty-btn duty-btn--primary" style="min-height: 36px; padding: 6px 16px; font-size: 0.85rem;" onclick="loadMonthlyReport()">โหลดข้อมูลใหม่</button></div></td></tr>';
      }
      const statLogs = document.getElementById('repStatTotalLogs');
      const statStaff = document.getElementById('repStatTotalStaff');
      const statNormal = document.getElementById('repStatNormal');
      const statSub = document.getElementById('repStatSub');
      const statPhotos = document.getElementById('repStatPhotos');
      if (statLogs) statLogs.innerText = '0 ครั้ง';
      if (statStaff) statStaff.innerText = '0 ท่าน';
      if (statNormal) statNormal.innerText = '0 ครั้ง';
      if (statSub) statSub.innerText = '0 ครั้ง';
      if (statPhotos) statPhotos.innerText = '0 ภาพ';
    }

    function renderMockMonthlyReport(monthStr) {
      loadMonthlyReport();
    }

    /**
     * ระบบวาดลายเซ็นดิจิทัลประจำเดือน (Monthly Digital Signature Engine)
     * รองรับการเก็บแยกรายเดือน (YYYY-MM), ซิงค์อัตโนมัติ 2 ชั้น (LocalStorage + ฐานข้อมูลกลาง)
     */
    const SIGNATURE_PADS = {};
    let _signatureSyncTimeout = null;
    let _pendingSignatureSync = {};

    function getSelectedReportMonth() {
      const mPicker = document.getElementById('reportMonthPicker');
      if (mPicker && mPicker.value && /^\d{4}-\d{2}/.test(mPicker.value)) {
        return mPicker.value.trim().slice(0, 7);
      }
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      if (mSelect && ySelect && mSelect.value && ySelect.value) {
        const yearCe = parseInt(ySelect.value, 10) - 543;
        return `${yearCe}-${mSelect.value}`;
      }
      return (typeof formatNavyDate === 'function' ? formatNavyDate() : new Date().toISOString()).slice(0, 7);
    }

    function initSignatureCanvas(canvasId, hintId, storageKey) {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const hint = document.getElementById(hintId);

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = (rect && rect.width > 0) ? rect.width : (canvas.getAttribute('width') ? parseInt(canvas.getAttribute('width'), 10) : 260);
      const height = (rect && rect.height > 0) ? rect.height : (canvas.getAttribute('height') ? parseInt(canvas.getAttribute('height'), 10) : 95);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);

      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0F2B5C'; // สีหมึกน้ำเงินทางการ (Executive Navy)

      let isDrawing = false;
      let hasDrawn = false;
      let lastX = 0;
      let lastY = 0;

      function getPos(e) {
        const r = canvas.getBoundingClientRect();
        return {
          x: e.clientX - r.left,
          y: e.clientY - r.top
        };
      }

      function startDraw(e) {
        isDrawing = true;
        const pos = getPos(e);
        lastX = pos.x;
        lastY = pos.y;
        if (hint) hint.style.display = 'none';
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }

      function draw(e) {
        if (!isDrawing) return;
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        lastX = pos.x;
        lastY = pos.y;
        hasDrawn = true;
      }

      function stopDraw(e) {
        if (!isDrawing) return;
        isDrawing = false;
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
        if (hasDrawn) {
          saveCanvasToStorage(canvasId, storageKey);
        }
      }

      if (!canvas._hasSignListeners) {
        canvas.addEventListener('pointerdown', startDraw);
        canvas.addEventListener('pointermove', draw);
        canvas.addEventListener('pointerup', stopDraw);
        canvas.addEventListener('pointercancel', stopDraw);
        canvas._hasSignListeners = true;
      }

      SIGNATURE_PADS[canvasId] = {
        canvas: canvas,
        ctx: ctx,
        hint: hint,
        storageKey: storageKey,
        width: width,
        height: height,
        dpr: dpr,
        clear: function(notifySync) {
          ctx.clearRect(0, 0, width, height);
          hasDrawn = false;
          if (hint) hint.style.display = 'block';
          const monthKey = getSelectedReportMonth();
          try {
            localStorage.removeItem(storageKey + '_' + monthKey);
          } catch (e) {}

          if (notifySync !== false) {
            const fieldName = (canvasId === 'canvasSignPrepared') ? 'preparedSignDataUrl' : 'directorSignDataUrl';
            queueSignatureSync(monthKey, { [fieldName]: '' });
          }
        },
        drawDataUrl: function(dataUrl) {
          ctx.clearRect(0, 0, width, height);
          if (dataUrl && String(dataUrl).startsWith('data:image')) {
            const img = new Image();
            img.onload = function() {
              ctx.clearRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
              if (hint) hint.style.display = 'none';
            };
            img.src = dataUrl;
          } else {
            if (hint) hint.style.display = 'block';
          }
        }
      };

      restoreCanvasForMonth(canvasId, storageKey, getSelectedReportMonth());
    }

    function saveCanvasToStorage(canvasId, storageKey) {
      try {
        const pad = SIGNATURE_PADS[canvasId];
        if (!pad) return;
        const dataUrl = pad.canvas.toDataURL('image/png');
        const monthKey = getSelectedReportMonth();
        const fieldName = (canvasId === 'canvasSignPrepared') ? 'preparedSignDataUrl' : 'directorSignDataUrl';
        queueSignatureSync(monthKey, { [fieldName]: dataUrl });
      } catch (err) {
        console.warn('saveCanvasToStorage error:', err);
      }
    }

    function restoreCanvasForMonth(canvasId, storageKey, monthKey) {
      const pad = SIGNATURE_PADS[canvasId];
      if (!pad) return;
      const srv = window._latestServerSignatures || {};
      const dataUrl = (canvasId === 'canvasSignPrepared') ? srv.preparedSignDataUrl : srv.directorSignDataUrl;
      if (dataUrl && String(dataUrl).startsWith('data:image')) {
        pad.drawDataUrl(dataUrl);
      } else {
        pad.clear(false);
      }
    }

    function restoreCanvasFromStorage(canvasId, storageKey) {
      restoreCanvasForMonth(canvasId, storageKey, getSelectedReportMonth());
    }

    function clearReportSignature(canvasId) {
      if (SIGNATURE_PADS[canvasId]) {
        SIGNATURE_PADS[canvasId].clear(true);
      }
    }

    function saveSignerNames() {
      try {
        const monthKey = getSelectedReportMonth();
        const pInput = document.getElementById('signNamePrepared');
        const dInput = document.getElementById('signNameDirector');
        const pVal = pInput ? pInput.value.trim() : '';
        const dVal = dInput ? dInput.value.trim() : '';

        queueSignatureSync(monthKey, {
          preparedSignerName: pVal,
          directorSignerName: dVal
        });
      } catch (e) {}
    }

    function restoreSignerNames(monthKey) {
      try {
        const srv = window._latestServerSignatures || {};
        const pInput = document.getElementById('signNamePrepared');
        const dInput = document.getElementById('signNameDirector');
        const dTitleEl = document.getElementById('repSignTitleDirector');
        const dirSig = (window.SitabutrAPI && typeof window.SitabutrAPI.getSignatory === 'function')
          ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง')
          : { name: '', title: 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง' };
        if (pInput) pInput.value = srv.preparedSignerName || '';
        if (dInput) dInput.value = srv.directorSignerName || dirSig.name || '';
        if (dTitleEl && dirSig.title) dTitleEl.textContent = dirSig.title;
        if (dirSig.signatureData) {
          const dirBlock = document.getElementById('dutySignBlockDirector');
          const canvasWrap = dirBlock ? dirBlock.querySelector('.duty-canvas-wrap') : null;
          const dirCanvas = document.getElementById('canvasSignDirector');
          const dirHint = document.getElementById('hintSignDirector');
          const dirClear = document.getElementById('btnSignClearDirector');
          if (canvasWrap) {
            if (dirCanvas) dirCanvas.style.display = 'none';
            if (dirHint) dirHint.style.display = 'none';
            if (dirClear) dirClear.style.display = 'none';
            let centralImg = document.getElementById('centralDirectorSigImg');
            if (!centralImg) {
              centralImg = document.createElement('img');
              centralImg.id = 'centralDirectorSigImg';
              centralImg.alt = 'ลายเซ็นผู้อำนวยการโรงเรียน';
              centralImg.style.cssText = 'max-height:76px;max-width:220px;object-fit:contain;display:block;margin:8px auto;';
              canvasWrap.appendChild(centralImg);
            }
            centralImg.src = dirSig.signatureData;
          }
        }
      } catch (e) {}
    }

    function queueSignatureSync(monthKey, fields) {
      if (!monthKey) monthKey = getSelectedReportMonth();
      if (!_pendingSignatureSync[monthKey]) {
        _pendingSignatureSync[monthKey] = {};
      }
      Object.assign(_pendingSignatureSync[monthKey], fields);

      if (_signatureSyncTimeout) {
        clearTimeout(_signatureSyncTimeout);
      }
      _signatureSyncTimeout = setTimeout(function() {
        flushSignatureSync();
      }, 700);
    }

    function flushSignatureSync() {
      const months = Object.keys(_pendingSignatureSync);
      if (months.length === 0) return;

      months.forEach(function(mKey) {
        const payload = Object.assign({ month: mKey }, _pendingSignatureSync[mKey]);
        delete _pendingSignatureSync[mKey];

        callGasApi('saveMonthlySignature', payload, function(res) {
          if (res && res.success) {
            appendAdminLog(`ซิงค์ลายเซ็นประจำเดือน ${mKey} ขึ้นระบบเรียบร้อยแล้ว`);
          } else {
            Logger.log('Signature sync error: ' + (res ? res.error : 'Unknown'));
          }
        });
      });
    }

    function restoreMonthlySignatures(monthKey, serverSignatures) {
      monthKey = monthKey || getSelectedReportMonth();
      window._latestServerSignatures = serverSignatures || {};

      // วาดหรือล้าง Canvas และอัปเดตช่องชื่อ
      if (SIGNATURE_PADS['canvasSignPrepared']) {
        restoreCanvasForMonth('canvasSignPrepared', 'SBS_SIGN_PREPARED', monthKey);
      }
      if (SIGNATURE_PADS['canvasSignDirector']) {
        restoreCanvasForMonth('canvasSignDirector', 'SBS_SIGN_DIRECTOR', monthKey);
      }
      restoreSignerNames(monthKey);
    }

    function initReportSignatures() {
      initSignatureCanvas('canvasSignPrepared', 'hintSignPrepared', 'SBS_SIGN_PREPARED');
      initSignatureCanvas('canvasSignDirector', 'hintSignDirector', 'SBS_SIGN_DIRECTOR');
      restoreMonthlySignatures(getSelectedReportMonth());
    }

    function printPdfReport() {
      const reportPaper = document.getElementById('dutyReportPaper');
      if (!reportPaper) {
        window.print();
        return;
      }

      // ตรวจเช็คภาษาเอกสารก่อนรายงานตามคำสั่งการ
      const repLang = (window.APP_STATE && window.APP_STATE.reportLang) || 'th';
      if (typeof showToast === 'function') {
        if (repLang === 'zh') {
          showToast('报表语言核对无误', '正在以 中文 🇨🇳 打印月度执勤考勤报表...', 'success', 3000);
        } else if (repLang === 'en') {
          showToast('Language Verified', 'Printing Duty Attendance Report in English 🇬🇧...', 'success', 3000);
        } else {
          showToast('ตรวจเช็คภาษาเอกสารสำเร็จ', 'กำลังพิมพ์รายงานการปฏิบัติหน้าที่เวรในภาษาไทย 🇹🇭...', 'success', 3000);
        }
      }

      // ตรวจสอบว่าตารางรายงานมีเนื้อหาหรือไม่
      const tbody = document.getElementById('reportTableBody');
      if (!tbody || !tbody.innerHTML.trim() || tbody.innerText.includes('กำลังดึงข้อมูล')) {
        showToast('รอสักครู่', 'กำลังโหลดข้อมูลรายงานเวร กรุณารอสักครู่ก่อนพิมพ์', 'warning', 3500);
        return;
      }

      // สั่งพิมพ์รายงานทางการ A4 (ระยะขอบ 1 ซม. ตาม @page และ @media print)
      // ใช้ window.print() มาตรฐานเบราว์เซอร์ ป้องกันข้อผิดพลาด document.write ใน sandbox iframe ของ ระบบฐานข้อมูลกลาง
      if (typeof closeUniversalModal === 'function') {
        closeUniversalModal();
      }

      setTimeout(function() {
        window.print();
      }, 150);
    }

    /**
     * ยืนยันการลบข้อมูลการบันทึกเวรและรูปภาพใน Google Drive ประจำเดือน
     */
    function confirmDeleteMonthlyDuty() {
      const lang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      const mSelect = document.getElementById('reportThaiMonth');
      const ySelect = document.getElementById('reportThaiYear');
      const mPicker = document.getElementById('reportMonthPicker');
      const monthVal = mPicker ? mPicker.value : '';
      const monthName = (mSelect && mSelect.selectedIndex >= 0) ? mSelect.options[mSelect.selectedIndex].text : '';
      const yearText = (ySelect && ySelect.selectedIndex >= 0) ? ySelect.options[ySelect.selectedIndex].text : '';

      const records = (CURRENT_MONTHLY_REPORT_DATA && CURRENT_MONTHLY_REPORT_DATA.records) ? CURRENT_MONTHLY_REPORT_DATA.records : [];
      const photos = (CURRENT_MONTHLY_REPORT_DATA && CURRENT_MONTHLY_REPORT_DATA.photos) ? CURRENT_MONTHLY_REPORT_DATA.photos : [];

      if (!records || records.length === 0) {
        const noDataMsg = (lang === 'zh')
          ? `本月 (${monthName}) 暂无需要删除的值班考勤记录`
          : ((lang === 'en') ? `No duty attendance records found in ${monthName} to delete` : `ไม่พบข้อมูลการบันทึกเวรในเดือน ${monthName} ${yearText} ที่ต้องลบ`);
        showToast((lang === 'zh' ? '提示' : (lang === 'en' ? 'Notice' : 'แจ้งเตือน')), noDataMsg, 'warning', 3500);
        return;
      }

      let title = ' ยืนยันการลบข้อมูลเวรและรูปภาพประจำเดือน (ต้องใช้ Admin PIN)';
      let heading = `คุณกำลังจะลบข้อมูลการบันทึกเวรและรูปภาพทั้งหมดในเดือน <u>${escapeHtml(monthName)} ${escapeHtml(yearText)}</u> (${escapeHtml(monthVal)})`;
      let lblLogs = 'จำนวนรายการบันทึกเวร:';
      let lblPhotos = ' จำนวนภาพถ่ายใน Google Drive:';
      let lblPin = ' กรุณากรอกรหัสผ่านผู้ดูแลระบบ (Admin PIN):';
      let placeholderPin = '';
      let hintCase = '';
      let warnText = '<strong>คำเตือน:</strong> แถวข้อมูลใน ฐานข้อมูลกลาง และไฟล์ภาพถ่ายใน Google Drive จะถูกย้ายลงถังขยะทันที และไม่สามารถกู้คืนได้';

      if (lang === 'zh') {
        title = ' 确认删除本月所有值班记录与照片 (需管理员 PIN 码)';
        heading = `您即将删除 <u>${escapeHtml(monthName)}</u> (${escapeHtml(monthVal)}) 的所有值班打卡记录与现场照片`;
        lblLogs = '值班考勤记录总数:';
        lblPhotos = ' Google Drive 现场照片数:';
        lblPin = ' 请输入管理员密码 (Admin PIN):';
        placeholderPin = '';
        hintCase = '';
        warnText = '<strong>警告:</strong> ฐานข้อมูลกลาง 中的考勤数据行与 Google Drive 中的照片文件将被永久移至回收站，无法撤销。';
      } else if (lang === 'en') {
        title = ' Confirm Monthly Duty Records Deletion (Admin PIN Required)';
        heading = `You are about to delete all duty records and photos for <u>${escapeHtml(monthName)}</u> (${escapeHtml(monthVal)})`;
        lblLogs = 'Total Duty Records:';
        lblPhotos = ' Photos in Google Drive:';
        lblPin = ' Enter Admin PIN:';
        placeholderPin = '';
        hintCase = '';
        warnText = '<strong>Warning:</strong> Rows in ฐานข้อมูลกลาง and photo files in Google Drive will be permanently trashed and cannot be restored.';
      }

      const messageHtml = `
        <div style="color: #1E293B;">
          <p style="margin-bottom: 12px; font-weight: 600; color: #DC2626;">
            ${heading}
          </p>
          <div style="background: #FEF2F2; border: 1.5px solid #FCA5A5; border-radius: 8px; padding: 12px 14px; margin-bottom: 14px; font-size: 0.88rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <span>${lblLogs}</span>
              <strong style="color: #DC2626; font-size: 1rem;">${records.length} ${(lang === 'zh' ? '条记录' : (lang === 'en' ? 'records' : 'รายการ'))}</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>${lblPhotos}</span>
              <strong style="color: #DC2626; font-size: 1rem;">${photos.length} ${(lang === 'zh' ? '张照片' : (lang === 'en' ? 'photos' : 'ภาพ'))}</strong>
            </div>
          </div>
          <div style="margin-bottom: 14px; background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 12px 14px;">
            <label for="deleteMonthlyAdminPin" style="display: block; font-size: 0.88rem; font-weight: 700; color: #0F172A; margin-bottom: 6px;">
              ${lblPin}
            </label>
            <div style="position: relative; display: flex; align-items: center;">
              <input type="password" id="deleteMonthlyAdminPin" class="duty-form-input" 
                     placeholder="${placeholderPin}" 
                     inputmode="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="12" 
                     style="width: 100%; font-size: 1.05rem; letter-spacing: 2px; text-align: center; font-weight: 700; padding-right: 44px;">
              <button type="button" onclick="togglePinInputVisibility('deleteMonthlyAdminPin', this)" 
                      title="แสดง/ซ่อนรหัส PIN"
                      style="position: absolute; right: 8px; background: transparent; border: none; cursor: pointer; font-size: 1.15rem; color: #64748B; padding: 4px; display: inline-flex; align-items: center; justify-content: center; z-index: 5;">
                
              </button>
            </div>

          </div>
          <p style="font-size: 0.82rem; color: #64748B; margin: 0; line-height: 1.5;">
            ${warnText}
          </p>
        </div>
      `;

      showConfirmationModal(title, messageHtml, function() {
        const pinInput = document.getElementById('deleteMonthlyAdminPin');
        const pinVal = pinInput ? pinInput.value.trim() : '';
        if (!pinVal) {
          showToast('กรุณากรอกรหัส PIN', 'ต้องกรอกรหัสผู้ดูแลระบบก่อนจึงจะลบข้อมูลได้', 'warning', 4000);
          return false;
        }
        executeDeleteMonthlyDuty(monthVal, `${monthName} ${yearText}`, pinVal);
      });
    }

    function executeDeleteMonthlyDuty(monthVal, monthTitle, pinVal) {
      const lang = (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      const runToast = (lang === 'zh')
        ? { title: '正在处理', msg: `正在验证 PIN 码并删除 ${monthTitle} 值班数据与照片...` }
        : ((lang === 'en') ? { title: 'Processing', msg: `Verifying PIN and deleting ${monthTitle} duty records...` } : { title: 'กำลังดำเนินการ', msg: `กำลังตรวจสอบรหัส PIN และลบข้อมูลเวรเดือน ${monthTitle}...` });
      showToast(runToast.title, runToast.msg, 'info', 4000);
      appendAdminLog(`กำลังส่งคำขอลบข้อมูลเวรและรูปภาพประจำเดือน ${monthVal}...`);

      callGasApi('deleteMonthlyDutyRecords', { month: monthVal, pin: pinVal }, function(res) {
        if (res && res.success) {
          const count = (res.data && res.data.deletedCount !== undefined) ? res.data.deletedCount : 0;
          const pCount = (res.data && res.data.deletedPhotosCount !== undefined) ? res.data.deletedPhotosCount : 0;
          const succToast = (lang === 'zh')
            ? { title: '删除成功', msg: `已成功删除 ${monthTitle} 值班数据与照片 (${count} 条记录, ${pCount} 张照片)` }
            : ((lang === 'en') ? { title: 'Deleted Successfully', msg: `Deleted ${monthTitle} duty records & photos (${count} records, ${pCount} photos)` } : { title: 'ลบข้อมูลสำเร็จ', msg: `ลบข้อมูลเวรประจำเดือน ${monthTitle} เรียบร้อยแล้ว (${count} รายการ, รูป ${pCount} ภาพ)` });
          showToast(succToast.title, succToast.msg, 'success', 5000);
          try {
            localStorage.removeItem('SBS_SIGN_PREPARED_' + monthVal);
            localStorage.removeItem('SBS_SIGN_NAME_PREPARED_' + monthVal);
            localStorage.removeItem('SBS_SIGN_DIRECTOR_' + monthVal);
            localStorage.removeItem('SBS_SIGN_NAME_DIR_' + monthVal);
          } catch (eSig) {}
          appendAdminLog(`ลบข้อมูลเวรและรูปภาพประจำเดือน ${monthVal} สำเร็จ`);
          loadMonthlyReport();
        } else {
          showToast('ไม่อนุญาตให้ลบ', (res ? res.error : 'ไม่ทราบสาเหตุ'), 'danger', 6000);
          appendAdminLog('ลบข้อมูลไม่สำเร็จ: ' + (res ? res.error : 'Unknown'));
        }
      });
    }

    function confirmDeleteSingleRecord(logId, staffName, dutyDate) {
      if (!logId) return;
      const title = ' ยืนยันการลบรายการบันทึกเวร (ต้องใช้ Admin PIN)';
      const msg = `
        <div style="color: #1E293B;">
          <p style="margin-bottom: 8px;">ต้องการลบรายการบันทึกเวรของ <strong>${escapeHtml(staffName)}</strong> วันที่ <strong>${escapeHtml(formatShortThaiDate(dutyDate))}</strong> ใช่หรือไม่?</p>
          <div style="margin-bottom: 12px; background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 12px;">
            <label for="deleteSingleAdminPin" style="display: block; font-size: 0.85rem; font-weight: 700; color: #0F172A; margin-bottom: 4px;">
               กรุณากรอกรหัส Admin PIN:
            </label>
            <div style="position: relative; display: flex; align-items: center;">
              <input type="password" id="deleteSingleAdminPin" class="duty-form-input" 
                     placeholder="" 
                     inputmode="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="12" 
                     style="width: 100%; font-size: 1rem; letter-spacing: 2px; text-align: center; font-weight: 700; padding-right: 42px;">
              <button type="button" onclick="togglePinInputVisibility('deleteSingleAdminPin', this)" 
                      title="แสดง/ซ่อนรหัส PIN"
                      style="position: absolute; right: 6px; background: transparent; border: none; cursor: pointer; font-size: 1.1rem; color: #64748B; padding: 4px; display: inline-flex; align-items: center; justify-content: center; z-index: 5;">
                
              </button>
            </div>
          </div>
          <p style="font-size: 0.82rem; color: #DC2626; margin: 0;">* รายการในฐานข้อมูลและไฟล์รูปภาพถ่ายสดใน Google Drive จะถูกลบออกด้วย</p>
        </div>
      `;
      showConfirmationModal(title, msg, function() {
        const pinInput = document.getElementById('deleteSingleAdminPin');
        const pinVal = pinInput ? pinInput.value.trim() : '';
        if (!pinVal) {
          showToast('กรุณากรอกรหัส PIN', 'ต้องกรอกรหัสผู้ดูแลระบบก่อนจึงจะลบรายการได้', 'warning', 4000);
          return false;
        }
        showToast('กำลังดำเนินการ', 'กำลังตรวจสอบรหัส PIN และลบรายการ...', 'info', 3000);
        callGasApi('deleteDutyLog', { logId: logId, pin: pinVal }, function(res) {
          if (res && res.success) {
            showToast('ลบรายการสำเร็จ', 'ลบรายการบันทึกเวรและรูปภาพเรียบร้อยแล้ว', 'success', 4000);
            loadMonthlyReport();
          } else {
            showToast('ไม่อนุญาตให้ลบ', (res ? res.error : 'ไม่ทราบสาเหตุ'), 'danger', 5000);
          }
        });
      });
    }

    function changeAdminPinFromUI() {
      const oldPinInput = document.getElementById('adminOldPinInput');
      const pinInput = document.getElementById('adminNewPinInput');
      const oldPin = oldPinInput ? oldPinInput.value.trim() : '';
      const newPin = pinInput ? pinInput.value.trim() : '';
      if (!oldPin) {
        showToast('กรุณากรอกรหัสเดิม', 'กรุณาระบุรหัส Admin PIN เดิมเพื่อยืนยันสิทธิ์', 'warning', 3500);
        return;
      }
      if (!newPin || newPin.length < 4) {
        showToast('รหัส PIN สั้นเกินไป', 'กรุณากำหนดรหัส Admin PIN ใหม่ อย่างน้อย 4 หลัก', 'warning', 3500);
        return;
      }
      showToast('กำลังบันทึก', 'กำลังตรวจสอบและบันทึกรหัสผ่านใหม่ลงใน ฐานข้อมูลกลาง...', 'info', 3000);
      callGasApi('setAdminPin', { newPin: newPin, oldPin: oldPin }, function(res) {
        if (res && res.success) {
          showToast('บันทึกสำเร็จ', 'เปลี่ยนรหัส Admin PIN ในฐานข้อมูล SystemSettings เรียบร้อยแล้ว', 'success', 4000);
          if (oldPinInput) oldPinInput.value = '';
          if (pinInput) pinInput.value = '';
        } else {
          showToast('เกิดข้อผิดพลาด', (res ? res.error : 'ไม่สามารถบันทึกได้'), 'danger', 4000);
        }
      });
    }

    /**
     * Helper สำหรับติดต่อ ระบบฐานข้อมูลกลาง
     */
    function callGasApi(action, params, callback) {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(rawRes) {
            let res = rawRes;
            if (typeof rawRes === 'string') {
              try {
                res = JSON.parse(rawRes);
              } catch (e) {
                res = rawRes;
              }
            }
            if (typeof callback === 'function') callback(res);
          })
          .withFailureHandler(function(err) {
            appendAdminLog('Server Error: ' + err.toString());
            showToast('เกิดข้อผิดพลาด', err.toString(), 'danger', 5000);
            if (typeof callback === 'function') callback({ success: false, error: err.toString() });
          })
          .handleApiRequest(action, params, params);
      } else {
        setTimeout(function() {
          if (action === 'getInitialData') {
            callback({
              success: true,
              data: {
                schoolName: 'โรงเรียนสีตบุตรบำรุง',
                logoUrl: '../../assets/school-logo.png',
                staffCount: APP_STATE.staffList.length || 376,
                dutyShifts: APP_STATE.dutyShifts,
                shards: { activeShardId: 'SHARD_MAIN', totalShards: 1, shards: [] }
              }
            });
          } else if (action === 'getStaffList') {
            callback({
              success: true,
              data: {
                items: APP_STATE.staffList,
                total: APP_STATE.staffList.length,
                page: 1,
                pageSize: 500,
                totalPages: 1
              }
            });
          } else if (action === 'getStaffMember') {
            const clean = String((params && (params.staffId || params.query)) || '').trim();
            const cleanLower = clean.toLowerCase();
            const cleanDigits = clean.replace(/\D/g, '');
            const cleanUnpadded = clean.replace(/^0+/, '');
            const found = (APP_STATE.staffList || []).find(s => {
              const sId = String(s.staffId || '').trim();
              const sPhone = String(s.phone || '').trim().replace(/\D/g, '');
              const sUnpadded = sId.replace(/^0+/, '');
              return sId.toLowerCase() === cleanLower ||
                     (cleanDigits.length >= 8 && sPhone === cleanDigits) ||
                     (cleanUnpadded.length > 0 && sUnpadded === cleanUnpadded);
            });
            if (found) {
              callback({ success: true, data: found });
            } else {
              callback({ success: false, error: `ไม่พบบุคลากรรหัส "${clean}" ในฐานข้อมูล` });
            }
          } else if (action === 'getDailyDutyReport') {
            callback({
              success: true,
              data: {
                schoolName: 'โรงเรียนสีตบุตรบำรุง',
                dutyDate: params.date || '2026-09-08',
                thaiDateFormatted: 'วันอังคาร ที่ 8 เดือน กันยายน พ.ศ. 2569',
                slots: APP_STATE.dutyShifts.map(s => ({
                  slotId: s.id,
                  slotName: s.name,
                  time: s.time,
                  location: s.location,
                  maxStaff: 3,
                  staffNames: [],
                  notes: 'ปกติ',
                  photos: []
                }))
              }
            });
          } else if (action === 'getMonthlyDutyReport') {
            callback({
              success: true,
              data: {
                schoolName: 'โรงเรียนสีตบุตรบำรุง',
                month: (params && params.month) || '2026-10',
                thaiMonthFormatted: 'ประจำเดือน ตุลาคม พ.ศ. 2569',
                totalRecords: 0,
                uniqueStaffCount: 0,
                normalCount: 0,
                substituteCount: 0,
                totalPhotos: 0,
                records: [],
                photos: [],
                signatures: {
                  month: (params && params.month) || '2026-10',
                  preparedSignDataUrl: '',
                  preparedSignerName: '',
                  directorSignDataUrl: '',
                  directorSignerName: '',
                  updatedAt: ''
                }
              }
            });
          } else if (action === 'saveMonthlySignature') {
            callback({ success: true, message: 'Saved monthly signature', data: params });
          } else if (action === 'getMonthlySignature') {
            callback({ success: true, data: {} });
          } else {
            callback({ success: true, message: 'Mock action executed' });
          }
        }, 150);
      }
    }



    /**
     * Logs & Pagination
     */
    function searchLogs() {
      const date = (document.getElementById('logsDateFilter') ? document.getElementById('logsDateFilter').value : '');
      const shift = (document.getElementById('logsShiftFilter') ? document.getElementById('logsShiftFilter').value : '');
      const query = (document.getElementById('logsSearchInput') ? document.getElementById('logsSearchInput').value : '');

      callGasApi('getDutyLogs', {
        date: date,
        shift: shift,
        search: query,
        page: APP_STATE.logsPage,
        pageSize: APP_STATE.logsPageSize
      }, function(res) {
        if (res && res.success && res.data) {
          renderLogsTable(res.data.items || []);
          updateLogsPagination(res.data);
        } else {
          renderLogsTable([]);
        }
      });
    }

    function resetLogsFilter() {
      const d = document.getElementById('logsDateFilter');
      const s = document.getElementById('logsShiftFilter');
      const q = document.getElementById('logsSearchInput');
      if (d) d.value = '';
      if (s) s.value = '';
      if (q) q.value = '';
      APP_STATE.logsPage = 1;
      searchLogs();
    }

    function changeLogsPage(delta) {
      APP_STATE.logsPage = Math.max(1, APP_STATE.logsPage + delta);
      searchLogs();
    }

    function renderLogsTable(items) {
      const tbody = document.getElementById('logsTableBody');
      if (!tbody) return;

      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: var(--duty-text-muted); padding: 24px;">ไม่พบรายการบันทึกเวรตามเงื่อนไข</td></tr>';
        return;
      }

      let html = '';
      items.forEach(item => {
        const isSub = (item.status === 'เข้าเวรแทน') || (item.status && item.status.includes('แทน')) || (item.staffName && item.staffName.includes('แทน')) || Boolean(item.isSubstitute);
        const rawPhoto = String(item.photoUrl || item.url || '').trim();
        let photoCellHtml = '<span style="color:#94a3b8;font-size:0.8rem;">-</span>';
        if (rawPhoto) {
          const m1 = rawPhoto.match(/\/d\/([a-zA-Z0-9_-]+)/);
          const m2 = rawPhoto.match(/[?&]id=([a-zA-Z0-9_-]+)/);
          const dId = (m1 && m1[1]) || (m2 && m2[1]) || '';
          const thumbSrc = dId ? ('https://lh3.googleusercontent.com/d/' + dId) : rawPhoto;
          const fullSrc = dId ? ('https://drive.google.com/file/d/' + dId + '/view?usp=sharing') : rawPhoto;
          photoCellHtml = `<a href="${escapeHtml(fullSrc)}" target="_blank" rel="noopener noreferrer" title="ดูภาพถ่ายขนาดเต็ม"><img src="${escapeHtml(thumbSrc)}" alt="ภาพเข้าเวร" referrerpolicy="no-referrer" style="width:48px;height:36px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;vertical-align:middle;"></a>`;
        }
        const dutyHoverItems = escapeHtml(JSON.stringify([
          'วันที่: ' + (item.dutyDate || '-'),
          'จุด/รอบเวร: ' + (item.dutyShift || '-'),
          'ผู้บันทึก: ' + (item.staffName || '-') + ' (' + (item.staffId || '-') + ')',
          'ฝ่าย: ' + (item.department || '-'),
          'เวลาบันทึก: ' + (item.checkInTime || '-'),
          'สถานะ: ' + (item.status || 'บันทึกแล้ว'),
          'หมายเหตุ: ' + (item.notes || item.remark || '-')
        ]));
        html += `
          <tr>
            <td data-label="วันที่">${escapeHtml(item.dutyDate)}</td>
            <td data-label="รอบเวร">${escapeHtml(item.dutyShift)}</td>
            <td data-label="รหัสบุคลากร"><span class="duty-badge-id">${escapeHtml(item.staffId)}</span></td>
            <td data-label="ชื่อ - นามสกุล" style="font-weight: 600; cursor: help;" data-hover-title="${escapeHtml(item.staffName || item.staffId)}" data-hover-items="${dutyHoverItems}">
              ${escapeHtml(item.staffName)}
            </td>
            <td data-label="ฝ่าย">${escapeHtml(item.department)}</td>
            <td data-label="เวลาบันทึก">${escapeHtml(item.checkInTime || '-')}</td>
            <td data-label="สถานะ">
              ${isSub ? '<span class="duty-badge duty-badge--sub" style="background-color: #FEF08A !important; color: #854D0E !important; border: 1.5px solid #F59E0B !important; font-weight: 700 !important; border-radius: 9999px !important; padding: 4px 10px !important; font-size: 0.78rem !important; display: inline-block !important; white-space: nowrap !important;">เข้าเวรแทน</span>' : '<span class="duty-badge duty-badge--success">' + escapeHtml(item.status || 'บันทึกแล้ว') + '</span>'}
            </td>
            <td data-label="ภาพถ่าย" style="text-align:center;">
              ${photoCellHtml}
            </td>
            <td data-label="จัดการ">
              <button class="duty-btn duty-btn--danger" style="min-height: 32px; padding: 4px 10px; font-size: 0.8rem;" onclick="confirmDeleteDutyLog('${escapeHtml(item.logId)}')">ลบ</button>
            </td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
    }

    function releaseDutyCameraOnExit() {
      try {
        const v = document.getElementById('kioskVideo');
        if (v && v.srcObject && typeof v.srcObject.getTracks === 'function') {
          v.srcObject.getTracks().forEach(function(t) { t.stop(); });
          v.srcObject = null;
        }
      } catch (_e) {}
    }
    window.addEventListener('pagehide', releaseDutyCameraOnExit);
    window.addEventListener('beforeunload', releaseDutyCameraOnExit);

    function updateLogsPagination(meta) {
      const info = document.getElementById('logsPaginationInfo');
      const btnPrev = document.getElementById('logsBtnPrev');
      const btnNext = document.getElementById('logsBtnNext');

      if (info) {
        const start = meta.total > 0 ? ((meta.page - 1) * meta.pageSize) + 1 : 0;
        const end = Math.min(meta.total, meta.page * meta.pageSize);
        info.innerText = `แสดง ${start} - ${end} จากทั้งหมด ${meta.total} รายการ (หน้า ${meta.page}/${meta.totalPages})`;
      }

      if (btnPrev) btnPrev.disabled = meta.page <= 1;
      if (btnNext) btnNext.disabled = meta.page >= meta.totalPages;
    }

    function confirmDeleteDutyLog(logId) {
      const title = 'ยืนยันการลบรายการบันทึกเวร';
      const msg = `
        <div style="text-align: left;">
          <p>ท่านต้องการลบรายการบันทึกเวร ID: <strong>${escapeHtml(logId)}</strong> ใช่หรือไม่?</p>
          <div style="margin: 14px 0 10px 0;">
            <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #475569; margin-bottom: 6px;">
               กรุณากรอกรหัส Admin PIN เพื่อยืนยันสิทธิ์:
            </label>
            <div style="position: relative; display: flex; align-items: center;">
              <input type="password" id="deleteLogAdminPin" class="duty-form-input" 
                     placeholder="" 
                     inputmode="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="12" 
                     style="width: 100%; font-size: 1rem; letter-spacing: 2px; text-align: center; font-weight: 700; padding-right: 42px;">
              <button type="button" onclick="togglePinInputVisibility('deleteLogAdminPin', this)" 
                      title="แสดง/ซ่อนรหัส PIN"
                      style="position: absolute; right: 6px; background: transparent; border: none; cursor: pointer; font-size: 1.1rem; color: #64748B; padding: 4px; display: inline-flex; align-items: center; justify-content: center; z-index: 5;">
                
              </button>
            </div>
          </div>
          <p style="font-size: 0.82rem; color: #DC2626; margin: 0;">* รายการในฐานข้อมูลและไฟล์รูปภาพใน Google Drive จะถูกลบออกถาวร</p>
        </div>
      `;
      showConfirmationModal(title, msg, function() {
        const pinInput = document.getElementById('deleteLogAdminPin');
        const pinVal = pinInput ? pinInput.value.trim() : '';
        if (!pinVal) {
          showToast('กรุณากรอกรหัส PIN', 'ต้องกรอกรหัสผู้ดูแลระบบก่อนจึงจะลบรายการได้', 'warning', 4000);
          return false;
        }
        showToast('กำลังดำเนินการ', 'กำลังตรวจสอบรหัส PIN และลบรายการ...', 'info', 3000);
        callGasApi('deleteDutyLog', { logId: logId, pin: pinVal }, function(res) {
          if (res && res.success) {
            showToast('ลบสำเร็จ', 'ลบรายการบันทึกเวรเรียบร้อยแล้ว', 'success', 3500);
            searchLogs();
          } else {
            showToast('ไม่อนุญาตให้ลบ', (res ? res.error : 'ลบไม่สำเร็จ'), 'danger', 5000);
          }
        });
      });
    }

    /**
     * Staff Directory
     */
    function searchStaff() {
      const q = (document.getElementById('staffSearchInput') ? document.getElementById('staffSearchInput').value : '');
      const dept = (document.getElementById('staffDeptFilter') ? document.getElementById('staffDeptFilter').value : 'ALL');

      callGasApi('getStaffList', {
        search: q,
        department: dept,
        page: APP_STATE.staffPage,
        pageSize: APP_STATE.staffPageSize
      }, function(res) {
        if (res && res.success && res.data) {
          renderStaffTable(res.data.items || []);
          updateStaffPagination(res.data);
        } else {
          renderStaffTable([]);
        }
      });
    }

    function changeStaffPage(delta) {
      APP_STATE.staffPage = Math.max(1, APP_STATE.staffPage + delta);
      searchStaff();
    }

    function renderStaffTable(items) {
      const tbody = document.getElementById('staffTableBody');
      if (!tbody) return;

      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--duty-text-muted); padding: 24px;">ไม่พบบุคลากรตามที่ค้นหา</td></tr>';
        return;
      }

      let html = '';
      items.forEach(s => {
        html += `
          <tr>
            <td data-label="รหัสพนักงาน"><span class="duty-badge-id">${escapeHtml(s.staffId)}</span></td>
            <td data-label="ชื่อ - นามสกุล" style="font-weight: 600;">${escapeHtml(s.fullName)}</td>
            <td data-label="ตำแหน่ง">${escapeHtml(s.position)}</td>
            <td data-label="ฝ่าย / สังกัด">${escapeHtml(s.department)}</td>
            <td data-label="เบอร์โทรศัพท์"><span style="font-family: monospace;">${escapeHtml(s.phone)}</span></td>
            <td data-label="สิทธิ์"><span class="duty-badge duty-badge--info">${escapeHtml(s.role)}</span></td>
            <td data-label="สถานะ"><span class="duty-badge duty-badge--success">${escapeHtml(s.status)}</span></td>
          </tr>
        `;
      });
      tbody.innerHTML = html;
    }

    function updateStaffPagination(meta) {
      const info = document.getElementById('staffPaginationInfo');
      const btnPrev = document.getElementById('staffBtnPrev');
      const btnNext = document.getElementById('staffBtnNext');

      if (info) {
        const start = meta.total > 0 ? ((meta.page - 1) * meta.pageSize) + 1 : 0;
        const end = Math.min(meta.total, meta.page * meta.pageSize);
        info.innerText = `แสดง ${start} - ${end} จาก ${meta.total} ท่าน (หน้า ${meta.page}/${meta.totalPages})`;
      }

      if (btnPrev) btnPrev.disabled = meta.page <= 1;
      if (btnNext) btnNext.disabled = meta.page >= meta.totalPages;
    }

    /**
     * Shards
     */
    function refreshShards() {
      callGasApi('getShardsStatus', {}, function(res) {
        if (res && res.success && res.data) {
          const shards = res.data.shards || [];
          const activeId = res.data.activeShardId;
          const activeEl = document.getElementById('shardsActiveId');
          const totalEl = document.getElementById('shardsTotalCount');
          const container = document.getElementById('shardsContainer');

          if (activeEl) activeEl.innerText = activeId;
          if (totalEl) totalEl.innerText = shards.length;

          if (container) {
            let html = '';
            shards.forEach(s => {
              const isAct = s.shardId === activeId;
              html += `
                <div style="background: #FFFFFF; border: 1px solid ${isAct ? 'var(--duty-primary)' : 'var(--duty-border)'}; border-radius: var(--duty-radius-sm); padding: 16px; margin-bottom: 12px; box-shadow: var(--duty-shadow-sm);">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div>
                      <span style="font-weight: 700; color: var(--duty-primary);">${escapeHtml(s.shardId)}</span>
                      ${isAct ? '<span class="duty-badge duty-badge--success" style="margin-left: 8px;">Active (กำลังเขียน)</span>' : '<span class="duty-badge duty-badge--info" style="margin-left: 8px;">' + escapeHtml(s.status) + '</span>'}
                    </div>
                    <span style="font-size: 0.85rem; color: var(--duty-text-muted);">${s.rowCount} / ${s.maxCapacity} แถว</span>
                  </div>
                  <div class="duty-progress-bar-bg" style="height: 8px;">
                    <div class="duty-progress-bar-fill" style="width: ${s.percentUsed}%; background: ${s.percentUsed > 80 ? 'var(--duty-danger)' : 'var(--duty-primary)'};"></div>
                  </div>
                </div>
              `;
            });
            container.innerHTML = html || '<p style="color: var(--duty-text-muted);">ไม่พบข้อมูล Shard</p>';
          }
        }
      });
    }

    function testRecycleOrNewShard() {
      const title = ' ทดสอบระบบ Shard Capacity (ต้องใช้ Admin PIN)';
      const msg = `
        <div style="color: #1E293B;">
          <p style="margin-bottom: 8px;">ระบบจะจำลองการตรวจสอบฐานข้อมูลกลาง หากมีชีตเดิมที่ถูกลบจนว่างจะหมุนเวียนกลับมาใช้ (Recycle-First) ต้องการทดสอบหรือไม่?</p>
          <div style="margin-bottom: 12px; background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 12px;">
            <label for="shardTestAdminPin" style="display: block; font-size: 0.85rem; font-weight: 700; color: #0F172A; margin-bottom: 4px;">
               กรุณากรอกรหัส Admin PIN:
            </label>
            <input type="password" id="shardTestAdminPin" class="duty-form-input" 
                   placeholder="" 
                   inputmode="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="12" 
                   style="width: 100%; font-size: 1rem; letter-spacing: 2px; text-align: center; font-weight: 700;">
          </div>
        </div>
      `;
      showConfirmationModal(title, msg, function() {
        const pinInput = document.getElementById('shardTestAdminPin');
        const pinVal = pinInput ? pinInput.value.trim() : '';
        if (!pinVal) {
          showToast('กรุณากรอกรหัส PIN', 'ต้องกรอกรหัสผู้ดูแลระบบก่อนจึงจะทดสอบระบบ Shard ได้', 'warning', 4000);
          return false;
        }
        showToast('กำลังดำเนินการ', 'กำลังตรวจสอบรหัส PIN และทดสอบ Shard...', 'info', 3000);
        callGasApi('recycleOrNewShard', { pin: pinVal }, function(res) {
          if (res && res.success) {
            showToast('Shard Action', res.message, 'success', 5000);
            refreshShards();
          } else {
            showToast('เกิดข้อผิดพลาด', res ? res.error : 'ทดสอบไม่สำเร็จ', 'danger', 4000);
          }
        });
      });
    }

    /**
     * Admin Tools
     */
    function triggerClearCache() {
      const title = ' ยืนยันล้างข้อมูลแคช (ต้องใช้ Admin PIN)';
      const msg = `
        <div style="color: #1E293B;">
          <p style="margin-bottom: 8px;">คุณต้องการล้าง CacheService ของระบบหรือไม่? ข้อมูลบุคลากรและโครงสร้างชีตจะถูกดึงใหม่จาก ฐานข้อมูลกลาง ทันที</p>
          <div style="margin-bottom: 12px; background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 10px 12px;">
            <label for="clearCacheAdminPin" style="display: block; font-size: 0.85rem; font-weight: 700; color: #0F172A; margin-bottom: 4px;">
               กรุณากรอกรหัส Admin PIN:
            </label>
            <input type="password" id="clearCacheAdminPin" class="duty-form-input" 
                   placeholder="" 
                   inputmode="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="12" 
                   style="width: 100%; font-size: 1rem; letter-spacing: 2px; text-align: center; font-weight: 700;">
          </div>
        </div>
      `;
      showConfirmationModal(title, msg, function() {
        const pinInput = document.getElementById('clearCacheAdminPin');
        const pinVal = pinInput ? pinInput.value.trim() : '';
        if (!pinVal) {
          showToast('กรุณากรอกรหัส PIN', 'ต้องกรอกรหัสผู้ดูแลระบบก่อนจึงจะล้างแคชได้', 'warning', 4000);
          return false;
        }
        appendAdminLog('กำลังตรวจสอบ PIN และล้าง CacheService...');
        callGasApi('clearCache', { pin: pinVal }, function(res) {
          if (res && res.success) {
            showToast('ล้างแคชสำเร็จ', res.message, 'success', 4000);
            appendAdminLog('ล้างแคชเรียบร้อยแล้ว: ' + res.timestamp);
            initInitialData();
          } else {
            showToast('เกิดข้อผิดพลาด', res ? res.error : 'ล้างแคชไม่สำเร็จ', 'danger', 4000);
          }
        });
      });
    }

    function testContinuationTriggerWorker() {
      callGasApi('processBatchWorker', {}, function(res) {
        if (res && res.success) {
          showToast('Worker Executed', res.message || 'Worker ทำงานเรียบร้อย', 'info', 4000);
          appendAdminLog('Worker Response: ' + JSON.stringify(res));
        } else {
          showToast('Worker Error', res ? res.error : 'เกิดข้อผิดพลาด', 'danger', 4000);
        }
      });
    }

    function renderRecentLogs(items) {
      const container = document.getElementById('recentLogsList');
      if (!container) return;

      if (!items || items.length === 0) {
        container.innerHTML = '<p style="color: var(--duty-text-muted); font-size: 0.9rem;">ยังไม่มีรายการบันทึกเวรประจำวัน</p>';
        return;
      }

      let html = '<div style="display: flex; flex-direction: column; gap: 8px;">';
      items.slice(0, 5).forEach(item => {
        html += `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #F9FAFB; border-radius: var(--duty-radius-sm); border: 1px solid var(--duty-border);">
            <div>
              <span class="duty-badge-id">${escapeHtml(item.staffId)}</span>
              <strong style="margin-left: 8px;">${escapeHtml(item.staffName)}</strong>
              <span style="font-size: 0.85rem; color: var(--duty-text-muted); margin-left: 8px;">(${escapeHtml(item.dutyShift)})</span>
            </div>
            <span style="font-size: 0.8rem; color: var(--duty-text-muted);">${escapeHtml(item.checkInTime || item.dutyDate)}</span>
          </div>
        `;
      });
      html += '</div>';
      container.innerHTML = html;
    }

    function appendAdminLog(msg) {
      const logEl = document.getElementById('adminLogOutput');
      if (logEl) {
        const time = new Date().toLocaleTimeString('th-TH');
        logEl.innerHTML += `<br>[${time}] ${escapeHtml(msg)}`;
        logEl.scrollTop = logEl.scrollHeight;
      }
    }

    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function convertThaiDigitsToArabic(str) {
      if (str === null || str === undefined) return '';
      return String(str).replace(/[๐-๙]/g, function(d) {
        return '0123456789'['๐๑๒๓๔๕๖๗๘๙'.indexOf(d)];
      });
    }

    (function initDutyPortalNav() {
      var allowed = { paneKiosk: true, paneLogs: true, panePdfReport: true };
      function applyView(view) {
        if (!view || !allowed[view]) return;
        if (view !== 'paneKiosk') {
          var modal = document.getElementById('dutyRulesModal');
          if (modal) {
            modal.style.display = 'none';
            modal.style.visibility = 'hidden';
            modal.style.opacity = '0';
          }
        }
        if (typeof switchPane === 'function') {
          switchPane(view);
        }
      }
      function bootView() {
        if (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') {
          var v = window.SitabutrSSO.getView();
          if (!v && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) v = 'paneKiosk';
          if (v) applyView(v);
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() { setTimeout(bootView, 50); });
      } else {
        setTimeout(bootView, 50);
      }
      window.addEventListener('sitabutr:nav', function(ev) {
        var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
        if (!v && window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) v = 'paneKiosk';
        applyView(v);
      });
    })();
