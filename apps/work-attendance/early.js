    const SCHEDULE_DAY_LIST = [
      { key: 'MON', label: 'วันจันทร์ (Monday)', bg: '#fefce8', border: '#fde68a', text: '#854d0e', accent: '#ca8a04' },
      { key: 'TUE', label: 'วันอังคาร (Tuesday)', bg: '#fdf2f8', border: '#fbcfe8', text: '#9d174d', accent: '#db2777' },
      { key: 'WED', label: 'วันพุธ (Wednesday)', bg: '#f0fdf4', border: '#bbf7d0', text: '#166534', accent: '#16a34a' },
      { key: 'THU', label: 'วันพฤหัสบดี (Thursday)', bg: '#fff7ed', border: '#fed7aa', text: '#9a3412', accent: '#ea580c' },
      { key: 'FRI', label: 'วันศุกร์ (Friday)', bg: '#f0f9ff', border: '#bae6fd', text: '#075985', accent: '#0284c7' },
      { key: 'SAT', label: 'วันเสาร์ (Saturday)', bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af', accent: '#2563eb' },
      { key: 'SUN', label: 'วันอาทิตย์ (Sunday)', bg: '#faf5ff', border: '#e9d5ff', text: '#6b21a8', accent: '#7c3aed' }
    ];

    function calculateStatusForUser(userId, scanDate, userType, hasScannedInToday) {
      const cleanUserId = String(userId || '').trim();
      const isStudent = String(userType || '').toUpperCase() === 'STUDENT';
      let settings = null;

      if (isStudent) {
        if (window.APP_SCHEDULE_SETTINGS && window.APP_SCHEDULE_SETTINGS.student) {
          settings = window.APP_SCHEDULE_SETTINGS.student;
        } else {
          settings = { workDays: ['MON','TUE','WED','THU','FRI'], workInStart: '06:30', workInEnd: '08:00', lateTime: '08:15', workOutStart: '15:30', dayTimes: {} };
        }
      } else {
        if (window.APP_SCHEDULE_SETTINGS && window.APP_SCHEDULE_SETTINGS.individuals) {
          const indMap = window.APP_SCHEDULE_SETTINGS.individuals;
          if (indMap[cleanUserId]) {
            settings = indMap[cleanUserId];
          } else {
            const foundKey = Object.keys(indMap).find(k => k.trim().toUpperCase() === cleanUserId.toUpperCase());
            if (foundKey) settings = indMap[foundKey];
          }
        }
        if (!settings && window.APP_SCHEDULE_SETTINGS) {
          settings = window.APP_SCHEDULE_SETTINGS.global;
        }
        if (!settings) {
          settings = { workDays: ['MON','TUE','WED','THU','FRI'], workInStart: '07:00', workInEnd: '08:00', lateTime: '08:15', workOutStart: '16:30', dayTimes: {} };
        }
      }

      const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
      const currentDayName = dayNames[scanDate.getDay()];
      const currentMode = hasScannedInToday ? 'OUT' : 'IN';
      const workDays = settings.workDays || [];
      const _hDateStr = scanDate.getFullYear() + '-' + String(scanDate.getMonth()+1).padStart(2,'0') + '-' + String(scanDate.getDate()).padStart(2,'0');
      const _customHols = (window.APP_SCHEDULE_SETTINGS && window.APP_SCHEDULE_SETTINGS.customHolidays) || [];

      if (!workDays.includes(currentDayName) || _customHols.includes(_hDateStr)) {
        if (isStudent) {
          return {
            isHoliday: false,
            isOvertime: true,
            direction: currentMode,
            status: currentMode === 'IN' ? 'มาเรียนนอกวันปกติ' : 'ออกนอกวันเรียนปกติ',
            shiftText: 'นอกวันเรียนปกติของโรงเรียน'
          };
        }
        return {
          isHoliday: false,
          isOvertime: true,
          direction: currentMode,
          status: currentMode === 'IN' ? 'เข้าปฏิบัติงานนอกวันปกติ (OT)' : 'ออกปฏิบัติงานนอกวันปกติ (OT)',
          shiftText: 'ตารางงานวันนี้: ปฏิบัติงานนอกวันปกติ (OT)'
        };
      }

      const timeNum = scanDate.getHours() * 60 + scanDate.getMinutes();
      let lateTimeInput = settings.lateTime || '08:15';
      let workOutStartInput = settings.workOutStart || (isStudent ? '15:30' : '16:30');

      if (settings.dayTimes && settings.dayTimes[currentDayName] && settings.dayTimes[currentDayName].enabled) {
        const dt = settings.dayTimes[currentDayName];
        if (dt.lateTime) lateTimeInput = dt.lateTime;
        if (dt.workOutStart) workOutStartInput = dt.workOutStart;
      }

      const [lHour, lMin] = lateTimeInput.split(':').map(Number);
      const lateTimeNum = lHour * 60 + lMin;

      const [oHour, oMin] = workOutStartInput.split(':').map(Number);
      const workOutStartNum = oHour * 60 + oMin;

      let statusText = 'ตรงเวลา';
      if (currentMode === 'IN') {
        statusText = (timeNum > lateTimeNum) ? 'มาสาย' : 'เข้างานตรงเวลา';
      } else {
        statusText = (timeNum < workOutStartNum) ? 'ออกก่อนเวลา' : 'ออกงานปกติ';
      }

      const shiftText = isStudent
        ? 'เวลานักเรียนปกติ: เข้าไม่เกิน ' + lateTimeInput + ' น. / เลิกเรียน ' + workOutStartInput + ' น.'
        : 'ตารางงานของคุณวันนี้: เข้าไม่เกิน ' + lateTimeInput + ' น. / ออก ' + workOutStartInput + ' น.';

      return { isHoliday: false, isOvertime: false, direction: currentMode, status: statusText, shiftText };
    }


    // --- SCHEDULE SETTINGS LOGIC ---
    let GLOBAL_SCHEDULE_SETTINGS = { global: {}, individuals: {}, customHolidays: [] };
    let personnelList = [];
    let _toastTimer = null;
    let _autoSaveDebounceTimer = null;

    function showScheduleToast(title, msg, isSuccess = true, isLoading = false) {
      let toast = document.getElementById('scheduleSaveToast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'scheduleSaveToast';
        toast.style.cssText = 'position:fixed;top:16px;right:16px;z-index:99999;display:none;align-items:center;gap:10px;background:#0f172a;color:#ffffff;padding:12px 16px;border-radius:12px;border-left:4px solid #22c55e;box-shadow:0 10px 24px rgba(15,23,42,0.28);max-width:min(380px,calc(100vw - 32px));transition:opacity 0.22s ease,transform 0.22s ease;';
        toast.innerHTML = '<div id="scheduleSaveToastIcon" style="font-size:1.15rem;flex-shrink:0;"></div><div style="min-width:0;"><div id="scheduleSaveToastTitle" style="font-weight:700;font-size:0.95rem;"></div><div id="scheduleSaveToastMsg" style="font-size:0.85rem;color:#cbd5e1;word-break:break-word;"></div></div>';
        document.body.appendChild(toast);
      }
      const icon = document.getElementById('scheduleSaveToastIcon');
      const titleEl = document.getElementById('scheduleSaveToastTitle');
      const msgEl = document.getElementById('scheduleSaveToastMsg');
      if (!toast) return;

      if (_toastTimer) clearTimeout(_toastTimer);

      toast.style.display = 'flex';
      toast.style.borderLeftColor = isLoading ? '#3b82f6' : (isSuccess ? '#22c55e' : '#ef4444');
      
      if (isLoading) {
        icon.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="color: #3b82f6;"></i>';
      } else if (isSuccess) {
        icon.innerHTML = '<i class="fa-solid fa-circle-check" style="color: #22c55e;"></i>';
      } else {
        icon.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color: #ef4444;"></i>';
      }

      titleEl.textContent = title;
      msgEl.textContent = msg;

      requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
      });

      if (!isLoading) {
        _toastTimer = setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transform = 'translateX(120%)';
          setTimeout(() => {
            toast.style.display = 'none';
          }, 300);
        }, 3000);
      }
    }

    function _findIndividualSettings(targetId) {
      if (!GLOBAL_SCHEDULE_SETTINGS || !GLOBAL_SCHEDULE_SETTINGS.individuals) return null;
      const cleanId = String(targetId || '').trim();
      const indMap = GLOBAL_SCHEDULE_SETTINGS.individuals;
      if (indMap[cleanId]) return indMap[cleanId];
      const matchKey = Object.keys(indMap).find(k => String(k).trim().toUpperCase() === cleanId.toUpperCase());
      if (matchKey) return indMap[matchKey];
      return null;
    }

    function fetchScheduleSettings() {
      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(data) {
            GLOBAL_SCHEDULE_SETTINGS = data || { global: {}, individuals: {}, customHolidays: [] };
            if (!GLOBAL_SCHEDULE_SETTINGS.individuals) GLOBAL_SCHEDULE_SETTINGS.individuals = {};
            if (!GLOBAL_SCHEDULE_SETTINGS.global) GLOBAL_SCHEDULE_SETTINGS.global = {};
            if (!GLOBAL_SCHEDULE_SETTINGS.customHolidays) GLOBAL_SCHEDULE_SETTINGS.customHolidays = [];
            window.APP_SCHEDULE_SETTINGS = GLOBAL_SCHEDULE_SETTINGS;

            google.script.run
              .withSuccessHandler(function(list) {
                personnelList = list || [];
                populateScheduleTargetDropdown();
                loadScheduleForTarget();
                renderHolCalendar();
                loadPublicHolidaysFromCalendar();
              })
              .withFailureHandler(function(err) {
                populateScheduleTargetDropdown();
                loadScheduleForTarget();
                renderHolCalendar();
                loadPublicHolidaysFromCalendar();
              })
              .getPersonnelList();
          })
          .getWorkScheduleSettings();
      }
    }

    function renderCustomDayTimeCards() {
      const container = document.getElementById('customDayTimesContainer');
      if (!container || container.dataset.rendered === '1') return;
      container.dataset.rendered = '1';
      container.innerHTML = SCHEDULE_DAY_LIST.map(d => `
        <div class="day-time-card" id="card_dayTime_${d.key}" style="background:${d.bg}; border:1.5px solid ${d.border}; border-radius:12px; padding:12px 14px; transition:all 0.2s;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:700; color:${d.text}; font-size:0.92rem;">
              <input type="checkbox" id="chk_custom_${d.key}" onchange="toggleCustomDayTime('${d.key}')" style="width:16px; height:16px; accent-color:${d.accent}; cursor:pointer;">
              <span>${d.label} — กำหนดเวลาเข้า-ออกเฉพาะวัน</span>
            </label>
            <span id="badge_custom_${d.key}" style="font-size:0.78rem; font-weight:600; padding:2px 10px; border-radius:12px; background:#e2e8f0; color:#64748b;">ใช้เวลามาตรฐาน</span>
          </div>
          <div id="fields_custom_${d.key}" style="display:none; margin-top:10px; padding-top:10px; border-top:1px solid ${d.border};">
            <div class="responsive-grid-4" style="gap:10px;">
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:4px; color:${d.text};">เปิดรับสแกนเข้า:</label>
                <input type="time" id="dayTime_${d.key}_workInStart" value="07:00" onchange="autoSaveSchedule('เวลา${d.key}-เปิดสแกน')" style="width:100%; padding:8px; border-radius:8px; border:1px solid ${d.border}; background:#fff;">
              </div>
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:4px; color:${d.text};">เวลาเข้างานปกติ:</label>
                <input type="time" id="dayTime_${d.key}_workInEnd" value="08:00" onchange="autoSaveSchedule('เวลา${d.key}-เข้างาน')" style="width:100%; padding:8px; border-radius:8px; border:1px solid ${d.border}; background:#fff;">
              </div>
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:4px; color:${d.text};">เริ่มนับมาสาย:</label>
                <input type="time" id="dayTime_${d.key}_lateTime" value="08:15" onchange="autoSaveSchedule('เวลา${d.key}-นับสาย')" style="width:100%; padding:8px; border-radius:8px; border:1px solid ${d.border}; background:#fff;">
              </div>
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:4px; color:${d.text};">เริ่มสแกนออก:</label>
                <input type="time" id="dayTime_${d.key}_workOutStart" value="16:30" onchange="autoSaveSchedule('เวลา${d.key}-สแกนออก')" style="width:100%; padding:8px; border-radius:8px; border:1px solid ${d.border}; background:#fff;">
              </div>
            </div>
          </div>
        </div>
      `).join('');
    }

    function populateScheduleTargetDropdown(selectedId) {
      renderCustomDayTimeCards();
      const select = document.getElementById('scheduleTarget');
      if (!select) return;
      const currentSelected = String(selectedId || select.value || 'ALL').trim();

      select.innerHTML =
        '<option value="ALL">>> ค่าเริ่มต้นครูและบุคลากร (Global Staff Default) <<</option>' +
        '<option value="STUDENT_DEFAULT">>> ค่าเริ่มต้นสำหรับนักเรียน (เวลาเรียนปกติ) <<</option>';

      if (personnelList && personnelList.length > 0) {
        personnelList.forEach(p => {
          const opt = document.createElement('option');
          const pId = String(p.studentId || '').trim();
          opt.value = pId;
          const hasCustom = _findIndividualSettings(pId);
          opt.text = '[' + pId + '] ' + p.fullName + (p.classRoom ? ' — ' + p.classRoom : '') + (hasCustom ? ' ⭐ (มีตารางเฉพาะตัว)' : '');
          if (pId.toUpperCase() === currentSelected.toUpperCase()) {
            opt.selected = true;
          }
          select.add(opt);
        });
      }

      select.value = currentSelected;
    }

    function toggleCustomDayTime(dayKey) {
      const chk = document.getElementById('chk_custom_' + dayKey);
      const fields = document.getElementById('fields_custom_' + dayKey);
      const badge = document.getElementById('badge_custom_' + dayKey);
      if (!chk || !fields) return;

      const isEnabled = chk.checked;
      fields.style.display = isEnabled ? 'block' : 'none';
      if (badge) {
        if (isEnabled) {
          badge.style.background = '#dcfce7';
          badge.style.color = '#15803d';
          badge.textContent = '⭐ กำหนดเวลาพิเศษ';
        } else {
          badge.style.background = '#e2e8f0';
          badge.style.color = '#64748b';
          badge.textContent = 'ใช้เวลามาตรฐาน';
        }
      }
      autoSaveSchedule('เปิด/ปิดเวลาพิเศษวัน' + (dayKey === 'SUN' ? 'อาทิตย์' : (dayKey === 'SAT' ? 'เสาร์' : dayKey)));
    }

    function loadScheduleForTarget() {
      renderCustomDayTimeCards();
      const select = document.getElementById('scheduleTarget');
      if (!select) return;
      const targetId = String(select.value || 'ALL').trim();

      if (!GLOBAL_SCHEDULE_SETTINGS) {
        GLOBAL_SCHEDULE_SETTINGS = { global: {}, student: {}, individuals: {}, customHolidays: [] };
      }
      if (!GLOBAL_SCHEDULE_SETTINGS.individuals) GLOBAL_SCHEDULE_SETTINGS.individuals = {};
      if (!GLOBAL_SCHEDULE_SETTINGS.global) GLOBAL_SCHEDULE_SETTINGS.global = {};
      if (!GLOBAL_SCHEDULE_SETTINGS.student) GLOBAL_SCHEDULE_SETTINGS.student = { workDays: ['MON','TUE','WED','THU','FRI'], workInStart: '06:30', workInEnd: '08:00', lateTime: '08:15', workOutStart: '15:30', dayTimes: {} };

      const isStudentMode = (targetId === 'STUDENT_DEFAULT');
      const isIndividual = (targetId !== 'ALL' && !isStudentMode);
      const indSettings = isIndividual ? _findIndividualSettings(targetId) : null;
      const settings = isStudentMode
        ? GLOBAL_SCHEDULE_SETTINGS.student
        : (indSettings || GLOBAL_SCHEDULE_SETTINGS.global || {});

      // Update banner & reset button
      const targetBanner = document.getElementById('scheduleTargetBanner');
      const btnReset = document.getElementById('btnResetIndividual');
      if (btnReset) {
        btnReset.style.display = (isIndividual && indSettings) ? 'inline-flex' : 'none';
      }

      if (targetBanner) {
        if (targetId === 'ALL') {
          targetBanner.style.background = '#eff6ff';
          targetBanner.style.borderColor = '#bfdbfe';
          targetBanner.style.color = '#1e40af';
          targetBanner.innerHTML = '<i class="fa-solid fa-earth-americas"></i> <strong>โหมดค่าเริ่มต้นครูและบุคลากร (Global Staff Default):</strong> ใช้เป็นค่ามาตรฐานสำหรับครูที่ไม่ได้ตั้งเวลาเฉพาะตัว';
        } else if (isStudentMode) {
          targetBanner.style.background = '#f0f9ff';
          targetBanner.style.borderColor = '#bae6fd';
          targetBanner.style.color = '#0369a1';
          targetBanner.innerHTML = '<i class="fa-solid fa-user-graduate"></i> <strong>โหมดเวลานักเรียนปกติ (Student Schedule):</strong> แยกการตั้งค่าออกจากตารางทำงานของครูผู้สอน';
        } else {
          const person = (personnelList || []).find(p => p && p.studentId && String(p.studentId).trim().toUpperCase() === targetId.toUpperCase());
          const pName = person ? person.fullName + (person.classRoom ? ' (' + person.classRoom + ')' : '') : targetId;
          if (indSettings) {
            targetBanner.style.background = '#f0fdf4';
            targetBanner.style.borderColor = '#bbf7d0';
            targetBanner.style.color = '#15803d';
            targetBanner.innerHTML = '<i class="fa-solid fa-user-check"></i> <strong>กำหนดเวลาเฉพาะตัว:</strong> [' + targetId + '] ' + pName + ' <span style="background:#dcfce7; color:#166534; padding:2px 8px; border-radius:6px; font-size:0.8rem; margin-left:6px; font-weight:700;">⭐ มีการตั้งค่าเฉพาะตัวแล้ว</span>';
          } else {
            targetBanner.style.background = '#fffbeb';
            targetBanner.style.borderColor = '#fde68a';
            targetBanner.style.color = '#b45309';
            targetBanner.innerHTML = '<i class="fa-solid fa-user-pen"></i> <strong>กำลังตั้งเวลาเฉพาะตัวใหม่ให้:</strong> [' + targetId + '] ' + pName + ' <span style="font-size:0.8rem; opacity:0.9;">(ขณะนี้ใช้ค่าเริ่มต้นอยู่ เมื่อแก้ไขจะบันทึกอัตโนมัติ)</span>';
          }
        }
      }

      const rawDays = settings.workDays || ['MON','TUE','WED','THU','FRI'];
      const normalizedDays = (Array.isArray(rawDays) ? rawDays : []).map(d => String(d).trim().toUpperCase());

      document.getElementById('dayMon').checked = normalizedDays.includes('MON');
      document.getElementById('dayTue').checked = normalizedDays.includes('TUE');
      document.getElementById('dayWed').checked = normalizedDays.includes('WED');
      document.getElementById('dayThu').checked = normalizedDays.includes('THU');
      document.getElementById('dayFri').checked = normalizedDays.includes('FRI');
      document.getElementById('daySat').checked = normalizedDays.includes('SAT');
      document.getElementById('daySun').checked = normalizedDays.includes('SUN');

      document.getElementById('workInStart').value = settings.workInStart || (isStudentMode ? '06:30' : '07:00');
      document.getElementById('workInEnd').value = settings.workInEnd || '08:00';
      document.getElementById('lateTime').value = settings.lateTime || '08:15';
      document.getElementById('workOutStart').value = settings.workOutStart || (isStudentMode ? '15:30' : '16:30');

      const stuHintEl = document.getElementById('studentTimeRangeHint');
      if (stuHintEl) {
        if (isStudentMode) {
          const inS = document.getElementById('workInStart').value || '06:30';
          const lateT = document.getElementById('lateTime').value || '08:15';
          const outS = document.getElementById('workOutStart').value || '15:30';
          stuHintEl.style.display = 'block';
          stuHintEl.innerHTML = `<i class="fa-solid fa-user-check"></i> ช่วงสแกนนักเรียนปกติ: <strong>${inS} – ${lateT} น.</strong> (นำร่องเช็กชื่อเป็น "มา") | หลัง <strong>${lateT} น.</strong> = <strong>"มาสาย"</strong> | เลิกเรียน <strong>${outS} น.</strong>`;
        } else {
          stuHintEl.style.display = 'none';
        }
      }

      // Load custom per-day times (MON-SUN)
      const dayTimes = settings.dayTimes || {};
      SCHEDULE_DAY_LIST.forEach(dObj => {
        const dayKey = dObj.key;
        const dt = dayTimes[dayKey];
        const chk = document.getElementById('chk_custom_' + dayKey);
        const fields = document.getElementById('fields_custom_' + dayKey);
        const badge = document.getElementById('badge_custom_' + dayKey);
        if (chk && fields) {
          const isEnabled = !!(dt && dt.enabled);
          chk.checked = isEnabled;
          fields.style.display = isEnabled ? 'block' : 'none';
          if (badge) {
            badge.style.background = isEnabled ? '#dcfce7' : '#e2e8f0';
            badge.style.color = isEnabled ? '#15803d' : '#64748b';
            badge.textContent = isEnabled ? '⭐ กำหนดเวลาเฉพาะวัน' : 'ใช้เวลามาตรฐาน';
          }
          const inStartEl = document.getElementById('dayTime_' + dayKey + '_workInStart');
          const inEndEl = document.getElementById('dayTime_' + dayKey + '_workInEnd');
          const lateEl = document.getElementById('dayTime_' + dayKey + '_lateTime');
          const outStartEl = document.getElementById('dayTime_' + dayKey + '_workOutStart');
          if (inStartEl) inStartEl.value = (dt && dt.workInStart) || settings.workInStart || '07:00';
          if (inEndEl) inEndEl.value = (dt && dt.workInEnd) || settings.workInEnd || '08:00';
          if (lateEl) lateEl.value = (dt && dt.lateTime) || settings.lateTime || '08:15';
          if (outStartEl) outStartEl.value = (dt && dt.workOutStart) || settings.workOutStart || '16:30';
        }
      });
    }

    function autoSaveSchedule(sourceDesc) {
      const select = document.getElementById('scheduleTarget');
      if (!select) return;
      const targetId = String(select.value || 'ALL').trim();

      const days = [];
      if (document.getElementById('dayMon').checked) days.push('MON');
      if (document.getElementById('dayTue').checked) days.push('TUE');
      if (document.getElementById('dayWed').checked) days.push('WED');
      if (document.getElementById('dayThu').checked) days.push('THU');
      if (document.getElementById('dayFri').checked) days.push('FRI');
      if (document.getElementById('daySat').checked) days.push('SAT');
      if (document.getElementById('daySun').checked) days.push('SUN');

      // Collect custom per-day times (MON-SUN)
      const dayTimes = {};
      SCHEDULE_DAY_LIST.forEach(dObj => {
        const dayKey = dObj.key;
        const chk = document.getElementById('chk_custom_' + dayKey);
        if (chk && chk.checked) {
          dayTimes[dayKey] = {
            enabled: true,
            workInStart: document.getElementById('dayTime_' + dayKey + '_workInStart').value || '07:00',
            workInEnd: document.getElementById('dayTime_' + dayKey + '_workInEnd').value || '08:00',
            lateTime: document.getElementById('dayTime_' + dayKey + '_lateTime').value || '08:15',
            workOutStart: document.getElementById('dayTime_' + dayKey + '_workOutStart').value || '16:30'
          };
        }
      });

      const settingsObj = {
        workDays: days,
        workInStart: document.getElementById('workInStart').value || '07:00',
        workInEnd: document.getElementById('workInEnd').value || '08:00',
        lateTime: document.getElementById('lateTime').value || '08:15',
        workOutStart: document.getElementById('workOutStart').value || '16:30',
        dayTimes: dayTimes
      };

      if (!GLOBAL_SCHEDULE_SETTINGS) {
        GLOBAL_SCHEDULE_SETTINGS = { global: {}, student: {}, individuals: {}, customHolidays: [] };
      }
      if (!GLOBAL_SCHEDULE_SETTINGS.individuals) GLOBAL_SCHEDULE_SETTINGS.individuals = {};
      if (!GLOBAL_SCHEDULE_SETTINGS.global) GLOBAL_SCHEDULE_SETTINGS.global = {};

      if (targetId === 'ALL') {
        GLOBAL_SCHEDULE_SETTINGS.global = settingsObj;
      } else if (targetId === 'STUDENT_DEFAULT') {
        GLOBAL_SCHEDULE_SETTINGS.student = settingsObj;
      } else {
        GLOBAL_SCHEDULE_SETTINGS.individuals[targetId] = settingsObj;
      }

      window.APP_SCHEDULE_SETTINGS = GLOBAL_SCHEDULE_SETTINGS;

      // Update dropdown option label and reset button in real-time
      populateScheduleTargetDropdown(targetId);
      const btnReset = document.getElementById('btnResetIndividual');
      if (btnReset) {
        btnReset.style.display = (targetId !== 'ALL' && targetId !== 'STUDENT_DEFAULT') ? 'inline-flex' : 'none';
      }

      const person = (personnelList || []).find(p => p && p.studentId && String(p.studentId).trim().toUpperCase() === targetId.toUpperCase());
      const pName = person ? person.fullName : (targetId === 'ALL' ? 'ค่าเริ่มต้นครูและบุคลากร' : (targetId === 'STUDENT_DEFAULT' ? 'เวลานักเรียนปกติ' : targetId));

      const stuHintEl = document.getElementById('studentTimeRangeHint');
      if (stuHintEl && targetId === 'STUDENT_DEFAULT') {
        stuHintEl.style.display = 'block';
        stuHintEl.innerHTML = `<i class="fa-solid fa-user-check"></i> ช่วงสแกนนักเรียนปกติ: <strong>${settingsObj.workInStart} – ${settingsObj.lateTime} น.</strong> (นำร่องเช็กชื่อเป็น "มา") | หลัง <strong>${settingsObj.lateTime} น.</strong> = <strong>"มาสาย"</strong> | เลิกเรียน <strong>${settingsObj.workOutStart} น.</strong>`;
      }

      showScheduleToast('กำลังบันทึก...', 'อัปเดต ' + pName + (sourceDesc ? ' (' + sourceDesc + ')' : ''), true, true);

      if (_autoSaveDebounceTimer) clearTimeout(_autoSaveDebounceTimer);
      _autoSaveDebounceTimer = setTimeout(() => {
        if (typeof google !== 'undefined' && google.script) {
          google.script.run
            .withSuccessHandler(function(res) {
              showScheduleToast('บันทึกอัตโนมัติสำเร็จ ', 'อัปเดตตารางเวลาของ ' + pName + ' และซิงค์ลงฐานข้อมูลกลาง เรียบร้อยแล้ว', true, false);
            })
            .withFailureHandler(function(err) {
              showScheduleToast('เกิดข้อผิดพลาดในการบันทึก ', err.message, false, false);
            })
            .saveWorkScheduleSettings(GLOBAL_SCHEDULE_SETTINGS);
        } else {
          showScheduleToast('บันทึกอัตโนมัติสำเร็จ ', 'อัปเดตตารางเวลาของ ' + pName, true, false);
        }
      }, 400);
    }

    function resetIndividualSchedule() {
      const select = document.getElementById('scheduleTarget');
      if (!select) return;
      const targetId = String(select.value || 'ALL').trim();
      if (targetId === 'ALL') return;

      const person = (personnelList || []).find(p => p && p.studentId && String(p.studentId).trim().toUpperCase() === targetId.toUpperCase());
      const pName = person ? person.fullName : targetId;

      if (confirm('คุณต้องการคืนค่าการตั้งค่าเวลาของ "' + pName + '" ให้กลับไปใช้ค่าเริ่มต้นของระบบ (Global Default) ใช่หรือไม่?')) {
        if (GLOBAL_SCHEDULE_SETTINGS.individuals) {
          delete GLOBAL_SCHEDULE_SETTINGS.individuals[targetId];
          Object.keys(GLOBAL_SCHEDULE_SETTINGS.individuals).forEach(k => {
            if (String(k).trim().toUpperCase() === targetId.toUpperCase()) {
              delete GLOBAL_SCHEDULE_SETTINGS.individuals[k];
            }
          });
        }
        window.APP_SCHEDULE_SETTINGS = GLOBAL_SCHEDULE_SETTINGS;

        showScheduleToast('กำลังคืนค่า...', 'กำลังคืนค่าเป็นค่าเริ่มต้นระบบ', true, true);

        if (typeof google !== 'undefined' && google.script) {
          google.script.run
            .withSuccessHandler(function(res) {
              showScheduleToast('คืนค่าสำเร็จ ', 'คืนค่าตารางเวลาของ ' + pName + ' เรียบร้อยแล้ว', true, false);
              populateScheduleTargetDropdown(targetId);
              loadScheduleForTarget();
            })
            .saveWorkScheduleSettings(GLOBAL_SCHEDULE_SETTINGS);
        } else {
          populateScheduleTargetDropdown(targetId);
          loadScheduleForTarget();
        }
      }
    }

    // ======= CUSTOM HOLIDAY & PUBLIC HOLIDAY CALENDAR =======
    let _holCalYear = new Date().getFullYear();
    let _holCalMonth = new Date().getMonth(); // 0-based
    let _publicHolidaysData = [];

    const THAI_MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
    const DAY_HEADERS = ['อา','จ','อ','พ','พฤ','ศ','ส'];

    const PRESET_HOLIDAYS = [
      { month: 1, day: 1, name: 'วันขึ้นปีใหม่' },
      { month: 1, day: 2, name: 'วันหยุดชดเชยวันขึ้นปีใหม่' },
      { name: 'วันตรุษจีน', cny: true },
      { month: 2, day: 26, name: 'วันมาฆบูชา' },
      { month: 4, day: 6, name: 'วันจักรี' },
      { month: 4, day: 13, name: 'วันสงกรานต์ (วันผู้สูงอายุแห่งชาติ)' },
      { month: 4, day: 14, name: 'วันสงกรานต์ (วันครอบครัว)' },
      { month: 4, day: 15, name: 'วันสงกรานต์' },
      { month: 5, day: 1, name: 'วันแรงงานแห่งชาติ' },
      { month: 5, day: 4, name: 'วันฉัตรมงคล' },
      { month: 5, day: 22, name: 'วันวิสาขบูชา' },
      { month: 6, day: 3, name: 'วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้าฯ พระบรมราชินี' },
      { month: 7, day: 20, name: 'วันอาสาฬหบูชา' },
      { month: 7, day: 21, name: 'วันเข้าพรรษา' },
      { month: 7, day: 28, name: 'วันเฉลิมพระชนมพรรษา พระบาทสมเด็จพระเจ้าอยู่หัว' },
      { month: 8, day: 12, name: 'วันแม่แห่งชาติ (วันเฉลิมพระชนมพรรษา สมเด็จพระบรมราชชนนีพันปีหลวง)' },
      { month: 10, day: 13, name: 'วันนวมินทรมหาราช (วันคล้ายวันสวรรคต ร.9)' },
      { month: 10, day: 23, name: 'วันปิยมหาราช' },
      { month: 12, day: 5, name: 'วันพ่อแห่งชาติ / วันชาติ' },
      { month: 12, day: 10, name: 'วันรัฐธรรมนูญ' },
      { month: 12, day: 31, name: 'วันสิ้นปี' }
    ];

    const CNY_MAP = {
      2024: '2024-02-10',
      2025: '2025-01-29',
      2026: '2026-02-17',
      2027: '2027-02-06',
      2028: '2028-01-26',
      2029: '2029-02-13',
      2030: '2030-02-03'
    };

    function _getHolidaySet() {
      return new Set(GLOBAL_SCHEDULE_SETTINGS.customHolidays || []);
    }

    function _setHolidaySet(setObj) {
      GLOBAL_SCHEDULE_SETTINGS.customHolidays = Array.from(setObj).sort();
      window.APP_SCHEDULE_SETTINGS = GLOBAL_SCHEDULE_SETTINGS;

      // Auto-save holidays
      if (_autoSaveDebounceTimer) clearTimeout(_autoSaveDebounceTimer);
      showScheduleToast('กำลังบันทึกวันหยุด...', 'อัปเดตวันหยุดพิเศษของโรงเรียน', true, true);

      _autoSaveDebounceTimer = setTimeout(() => {
        if (typeof google !== 'undefined' && google.script) {
          google.script.run
            .withSuccessHandler(function(res) {
              showScheduleToast('บันทึกวันหยุดสำเร็จ ', 'อัปเดตวันหยุดพิเศษเรียบร้อยแล้ว (' + GLOBAL_SCHEDULE_SETTINGS.customHolidays.length + ' วัน)', true, false);
            })
            .saveWorkScheduleSettings(GLOBAL_SCHEDULE_SETTINGS);
        }
      }, 400);
    }

    function _dateKey(y, m, d) {
      return y + '-' + String(m+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
    }

    function _formatThaiDateStr(dateStr) {
      if (!dateStr) return '';
      const [y, m, d] = dateStr.split('-').map(Number);
      return d + ' ' + THAI_MONTHS[m - 1] + ' ' + (y + 543);
    }

    function loadPublicHolidaysFromCalendar(year) {
      const targetYear = year || _holCalYear;
      const listContainer = document.getElementById('publicHolidaysList');
      if (listContainer) {
        listContainer.innerHTML = '<div style="text-align: center; color: #0284c7; padding: 16px; grid-column: 1/-1;"><i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดรายการวันหยุดทั้งหมดประจำปี...</div>';
      }

      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(hols) {
            _mergeHolidays(targetYear, hols);
            renderPublicHolidaysList();
            renderHolCalendar();
          })
          .withFailureHandler(function(err) {
            _buildDefaultHolidays(targetYear);
            renderPublicHolidaysList();
            renderHolCalendar();
          })
          .getThaiPublicHolidays(targetYear);
      } else {
        _buildDefaultHolidays(targetYear);
        renderPublicHolidaysList();
        renderHolCalendar();
      }
    }

    function _mergeHolidays(targetYear, serverHols) {
      const dateMap = {};
      const merged = [];

      if (serverHols && Array.isArray(serverHols)) {
        serverHols.forEach(h => {
          if (h && h.date && !dateMap[h.date]) {
            dateMap[h.date] = h.name;
            merged.push({ date: h.date, name: h.name });
          }
        });
      }

      PRESET_HOLIDAYS.forEach(h => {
        let hDate = '';
        if (h.cny) {
          hDate = CNY_MAP[targetYear];
        } else {
          hDate = targetYear + '-' + String(h.month).padStart(2, '0') + '-' + String(h.day).padStart(2, '0');
        }
        if (hDate && !dateMap[hDate]) {
          dateMap[hDate] = h.name;
          merged.push({ date: hDate, name: h.name });
        }
      });

      merged.sort((a, b) => a.date.localeCompare(b.date));
      _publicHolidaysData = merged;
    }

    function _buildDefaultHolidays(targetYear) {
      _mergeHolidays(targetYear, []);
    }

    function renderPublicHolidaysList() {
      const container = document.getElementById('publicHolidaysList');
      if (!container) return;

      if (!_publicHolidaysData || _publicHolidaysData.length === 0) {
        _buildDefaultHolidays(_holCalYear);
      }

      const holSet = _getHolidaySet();
      container.innerHTML = '';

      _publicHolidaysData.forEach(h => {
        const isChecked = holSet.has(h.date);
        const card = document.createElement('label');
        card.style.cssText = [
          'display: flex; align-items: flex-start; gap: 10px;',
          'background: ' + (isChecked ? '#fef2f2' : '#ffffff') + ';',
          'border: 1.5px solid ' + (isChecked ? '#f87171' : '#e2e8f0') + ';',
          'border-radius: 10px; padding: 10px 12px; cursor: pointer; transition: all 0.15s;',
          'box-shadow: 0 1px 3px rgba(0,0,0,0.04);'
        ].join(' ');

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = isChecked;
        chk.style.cssText = 'margin-top: 3px; width: 16px; height: 16px; accent-color: #dc2626; cursor: pointer;';
        chk.addEventListener('change', function() {
          const hs = _getHolidaySet();
          if (this.checked) {
            hs.add(h.date);
          } else {
            hs.delete(h.date);
          }
          _setHolidaySet(hs);
          renderPublicHolidaysList();
          renderHolCalendar();
        });

        const infoDiv = document.createElement('div');
        infoDiv.style.cssText = 'display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0;';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = h.name;
        nameSpan.style.cssText = 'font-weight: 700; font-size: 0.88rem; color: ' + (isChecked ? '#b91c1c' : '#1e293b') + '; white-space: normal; line-height: 1.3;';

        const dateSpan = document.createElement('span');
        dateSpan.innerHTML = '<i class="fa-regular fa-calendar" style="font-size:0.75rem; margin-right:4px;"></i>' + _formatThaiDateStr(h.date);
        dateSpan.style.cssText = 'font-size: 0.78rem; font-weight: 500; color: ' + (isChecked ? '#dc2626' : '#64748b') + ';';

        infoDiv.appendChild(nameSpan);
        infoDiv.appendChild(dateSpan);

        card.appendChild(chk);
        card.appendChild(infoDiv);
        container.appendChild(card);
      });
    }

    function toggleAllPublicHolidays(select) {
      if (!_publicHolidaysData || _publicHolidaysData.length === 0) {
        _buildDefaultHolidays(_holCalYear);
      }
      const hs = _getHolidaySet();
      _publicHolidaysData.forEach(h => {
        if (select) hs.add(h.date);
        else hs.delete(h.date);
      });
      _setHolidaySet(hs);
      renderPublicHolidaysList();
      renderHolCalendar();
    }

    function renderHolCalendar() {
      const grid = document.getElementById('holCalGrid');
      const label = document.getElementById('holCalMonthLabel');
      const summary = document.getElementById('holSummaryBox');
      if (!grid) return;

      const y = _holCalYear;
      const m = _holCalMonth;
      const holSet = _getHolidaySet();

      label.textContent = THAI_MONTHS[m] + ' ' + (y + 543);
      grid.innerHTML = '';

      // Day headers
      DAY_HEADERS.forEach((h, idx) => {
        const cell = document.createElement('div');
        cell.textContent = h;
        cell.style.cssText = 'text-align:center; font-weight:700; font-size:0.78rem; padding:4px 0; color:' + (idx === 0 || idx === 6 ? '#dc2626' : '#64748b') + ';';
        grid.appendChild(cell);
      });

      const firstDay = new Date(y, m, 1).getDay(); // 0=Sun
      const daysInMonth = new Date(y, m+1, 0).getDate();
      const today = new Date();
      const todayKey = _dateKey(today.getFullYear(), today.getMonth(), today.getDate());

      // Empty cells before 1st
      for (let e = 0; e < firstDay; e++) {
        grid.appendChild(document.createElement('div'));
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const key = _dateKey(y, m, d);
        const isHol = holSet.has(key);
        const isToday = (key === todayKey);
        const dow = new Date(y, m, d).getDay(); // 0=Sun, 6=Sat
        const isWeekend = (dow === 0 || dow === 6);

        // Check if there is a known public holiday name for this date
        const matchingPublicHol = _publicHolidaysData.find(ph => ph.date === key);

        const cell = document.createElement('label');
        cell.title = matchingPublicHol ? matchingPublicHol.name : (isWeekend ? 'วันหยุดสุดสัปดาห์' : 'วันทำงานปกติ');
        cell.style.cssText = [
          'display:flex; flex-direction:column; align-items:center; justify-content:center;',
          'border-radius:10px; padding:6px 2px; cursor:pointer; user-select:none;',
          'min-height:50px; font-size:0.85rem; font-weight:600; transition:all .15s; position:relative;',
          isHol   ? 'background:#fef2f2; color:#dc2626; border:2px solid #fca5a5;'
                  : (isWeekend ? 'background:#fef9f0; color:#d97706; border:1px solid #fde68a;'
                               : 'background:#ffffff; color:#374151; border:1px solid #e2e8f0;'),
          isToday ? 'box-shadow:0 0 0 2px #2563eb;' : ''
        ].join(' ');

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.style.cssText = 'width:14px; height:14px; margin-bottom:3px; accent-color:#dc2626; cursor:pointer;';
        chk.checked = isHol;
        chk.dataset.dateKey = key;
        chk.addEventListener('change', function() {
          const hs = _getHolidaySet();
          if (this.checked) hs.add(this.dataset.dateKey);
          else hs.delete(this.dataset.dateKey);
          _setHolidaySet(hs);
          renderHolCalendar();
          renderPublicHolidaysList();
        });

        const num = document.createElement('span');
        num.textContent = d;

        cell.appendChild(chk);
        cell.appendChild(num);

        if (matchingPublicHol) {
          const dot = document.createElement('span');
          dot.style.cssText = 'width:5px; height:5px; border-radius:50%; background:#dc2626; margin-top:2px;';
          cell.appendChild(dot);
        }

        grid.appendChild(cell);
      }

      // Summary
      const holList = Array.from(holSet).filter(k => k.startsWith(y + '-' + String(m+1).padStart(2,'0')));
      summary.innerHTML = holList.length > 0
        ? '<i class="fa-solid fa-circle-check" style="color:#16a34a;"></i> <strong>วันหยุดที่กำหนดในเดือนนี้ (' + holList.length + ' วัน):</strong> ' + holList.map(k => {
            const p = k.split('-');
            const ph = _publicHolidaysData.find(item => item.date === k);
            return '<span style="background:#fee2e2; color:#dc2626; padding:3px 8px; border-radius:6px; font-weight:600; margin:2px 4px; display:inline-block;">' + (+p[2]) + ' ' + THAI_MONTHS[m] + (ph ? ' (' + ph.name + ')' : '') + '</span>';
          }).join('')
        : '<i class="fa-solid fa-circle-info" style="color:#0284c7;"></i> ยังไม่ได้กำหนดวันหยุดพิเศษสำหรับเดือนนี้ (สามารถคลิกติ๊กที่วันในปฏิทินหรือเลือกจากรายการวันสำคัญด้านบนได้)';
    }

    function holidayCalPrev() {
      if (_holCalMonth === 0) {
        _holCalMonth = 11;
        _holCalYear--;
      } else {
        _holCalMonth--;
      }
      renderHolCalendar();
    }

    function holidayCalNext() {
      if (_holCalMonth === 11) {
        _holCalMonth = 0;
        _holCalYear++;
      } else {
        _holCalMonth++;
      }
      renderHolCalendar();
    }

    function holidayCalToday() {
      const n = new Date();
      _holCalYear = n.getFullYear();
      _holCalMonth = n.getMonth();
      renderHolCalendar();
    }

