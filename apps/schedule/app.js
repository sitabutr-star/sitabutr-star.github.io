    //  โลโก้ทางการโรงเรียนสีตบุตรบำรุง (Official School Logo URL Link)
    const OFFICIAL_SCHOOL_LOGO_URL = '../../assets/school-logo.png';
    function getOfficialSchoolLogo() {
      return OFFICIAL_SCHOOL_LOGO_URL;
    }

    //  Split-Screen Login Modal Controller (Enterprise Architecture)
    function openSplitScreenLogin() {
      const modal = document.getElementById('splitScreenLoginModal');
      if (modal) {
        modal.style.display = 'flex';
        const passInput = document.getElementById('loginSecretKey');
        if (passInput) {
          passInput.value = '';
          setTimeout(function() { passInput.focus(); }, 150);
        }
      }
    }

    function closeSplitScreenLogin() {
      const modal = document.getElementById('splitScreenLoginModal');
      if (modal) {
        modal.style.display = 'none';
      }
    }

    function submitSplitScreenLogin() {
      const roleSelect = document.getElementById('loginRoleSelect');
      const passInput = document.getElementById('loginSecretKey');
      const rememberMe = document.getElementById('loginRememberMe');
      const roleName = roleSelect ? roleSelect.options[roleSelect.selectedIndex].text : 'ผู้ใช้งาน';
      
      closeSplitScreenLogin();
      showToast('เข้าสู่ระบบสำเร็จ', 'ยินดีต้อนรับสู่ระบบจัดตารางสอน: ' + roleName, 'success', 4000);
    }

    let serverData = null;
    let schedule = []; 
    let currentDragData = null; 
    let currentWorkloadFilter = 'all'; 
    let currentSidebarLevelFilter = 'all';
    const collapsedLevels = {
      kindergarten: false,
      primary: false,
      secondary: false,
      other: false
    };
    let previousScheduleState = null;
    
    //  คำสำคัญสำหรับจับกลุ่มวิชาอัตโนมัติแบบที่คุณเคยสร้างไว้ (โดยไม่ต้องพิมพ์ GroupID เอง)
    const hybridKeywords = ["ลูกเสือ", "คหกรรม", "การงาน", "ศิลป", "ว่ายน้ำ", "กิจกรรม"];

    //  แคชข้อมูลบุคลากรครู, ห้องเรียน, และรายวิชาจากฐานข้อมูลกลาง
    let externalEntities = { teachers: [], rooms: [], courseCatalog: [] };

    /**
     * กำหนดและอัปเดตข้อมูลบุคลากรครู, ห้องเรียน, และรายวิชาลงใน Datalists
     */
    function initExternalEntities(data) {
      if (!data) return;
      externalEntities = data;

      // 1. Datalist ครูผู้สอน (แสดงผลเพียง 1 ตัวเลือกต่อครู 1 ท่าน พร้อมรหัสและชื่อใน label ป้องกันชื่อซ้ำ)
      const tDatalist = document.getElementById('teachersDatalist');
      if (tDatalist && Array.isArray(data.teachers)) {
        let tHtml = '';
        const seen = new Set();
        data.teachers.forEach(t => {
          const isStr = typeof t === 'string';
          const display = isStr ? t : (t && (t.displayName || t.fullName || t.firstName) || '');
          if (!display) return;
          const codePfx = (!isStr && t && t.code) ? `[${t.code}] ` : '';
          const fullName = (!isStr && t && t.fullName) ? t.fullName : display;
          const pos = (!isStr && t && t.position) ? ` (${t.position})` : '';
          const fullLabel = `${codePfx}${fullName}${pos}`;
          const key = ((!isStr && t && t.code) ? String(t.code).toLowerCase() : '') + '|' + String(display).toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            tHtml += `<option value="${escapeHtml(display)}">${escapeHtml(fullLabel)}</option>`;
          }
        });
        tDatalist.innerHTML = tHtml;
      }

      // 2. Datalist ห้องเรียน
      const rDatalist = document.getElementById('roomsDatalist');
      if (rDatalist) {
        let rHtml = '';
        const rawRooms = Array.isArray(data.rooms) ? [...data.rooms] : [];
        const standardKgRooms = ['อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2', 'เตรียมอนุบาล/1'];
        standardKgRooms.forEach(kr => rawRooms.push(kr));
        const cleanedRooms = rawRooms.map(r => {
          let cr = String(r || '').replace(/\s*\(CEC\)/gi, '').trim();
          if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(cr)) {
            cr = 'เตรียมอนุบาล/1';
          }
          return cr;
        }).filter(Boolean);
        const uniqueRooms = [...new Set(cleanedRooms)].sort();
        uniqueRooms.forEach(r => {
          rHtml += `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`;
        });
        rDatalist.innerHTML = rHtml;
      }

      // 3. Datalist รหัสวิชา & ชื่อวิชา
      const cDatalist = document.getElementById('coursesDatalist');
      const sDatalist = document.getElementById('subjectNamesDatalist');
      if (Array.isArray(data.courseCatalog)) {
        if (cDatalist) {
          let cHtml = '';
          data.courseCatalog.forEach(c => {
            if (c.subjectCode) {
              cHtml += `<option value="${escapeHtml(c.subjectCode)}">${escapeHtml(c.subject || '')}</option>`;
            }
          });
          cDatalist.innerHTML = cHtml;
        }
        if (sDatalist) {
          let sHtml = '';
          data.courseCatalog.forEach(c => {
            if (c.subject) {
              sHtml += `<option value="${escapeHtml(c.subject)}">${c.subjectCode ? '[' + escapeHtml(c.subjectCode) + ']' : ''}</option>`;
            }
          });
          sDatalist.innerHTML = sHtml;
        }
      }

      const syncBtn = document.querySelector('.btn-sync-entities');
      if (syncBtn && data.syncedAt) {
        syncBtn.title = `ซิงค์ฐานข้อมูลล่าสุด: ${data.syncedAt}`;
      }
    }

    /**
     * ดึงข้อมูลบุคลากรและห้องเรียนสดจาก ฐานข้อมูลกลาง กลาง
     */
    function syncSchoolEntities(showToastNotification) {
      if (showToastNotification) {
        showStatus('กำลังซิงค์ข้อมูลบุคลากรและห้องเรียน...');
        showToast('กำลังซิงค์', 'กำลังดึงข้อมูลครูและห้องเรียนล่าสุดจากฐานข้อมูล...', 'info', 2500);
      }
      google.script.run.withSuccessHandler(function(res) {
        initExternalEntities(res);
        if (serverData) {
          serverData.externalEntities = res;
        }
        updateFilterOptions();
        renderTableDisplay();
        if (showToastNotification) {
          showStatus('ซิงค์ฐานข้อมูลสำเร็จ');
          const tCount = (res && res.teachers) ? res.teachers.length : 0;
          const rCount = (res && res.rooms) ? res.rooms.length : 0;
          showToast('สำเร็จ', `ซิงค์ข้อมูลเรียบร้อย (ครู ${tCount} ท่าน, ห้องเรียน ${rCount} ห้อง)`, 'success', 3500);
        }
      }).withFailureHandler(function(err) {
        if (showToastNotification) {
          showStatus('ซิงค์ข้อมูลไม่สำเร็จ');
          showToast('ข้อผิดพลาด', 'ไม่สามารถซิงค์ข้อมูล: ' + err.message, 'error', 5000);
        }
      }).refreshExternalSchoolEntities();
    }

    /**
     * แปลงรหัสพนักงานครูหรือข้อความค้นหาให้เป็นชื่อทางการของครู
     */
    function resolveTeacherName(inputVal) {
      if (!inputVal) return '';
      const trimmed = String(inputVal).trim();
      if (externalEntities && Array.isArray(externalEntities.teachers)) {
        const match = externalEntities.teachers.find(t =>
          (t.code && t.code.toLowerCase() === trimmed.toLowerCase()) ||
          (t.displayName && t.displayName.toLowerCase() === trimmed.toLowerCase()) ||
          (t.fullName && t.fullName.toLowerCase() === trimmed.toLowerCase()) ||
          (`[${t.code}] ${t.displayName}`.toLowerCase() === trimmed.toLowerCase()) ||
          (`[${t.code}] ${t.fullName}`.toLowerCase() === trimmed.toLowerCase())
        );
        if (match) return match.displayName || match.fullName;
      }
      const bracketMatch = trimmed.match(/^\[(.*?)\]\s*(.*)$/);
      if (bracketMatch) return bracketMatch[2].trim();
      return trimmed;
    }

    /**
     * คำนวณภาระงานสอนปัจจุบันของครู (ชั่วโมง/สัปดาห์)
     */
    function getTeacherTotalWorkload(teacherName) {
      if (!teacherName || !serverData || !Array.isArray(serverData.workload)) return 0;
      const cleanName = resolveTeacherName(teacherName);
      return serverData.workload
        .filter(w => w.teacher === cleanName || w.teacher === teacherName)
        .reduce((sum, w) => sum + (w.periods || 0), 0);
    }

    /**
     * แสดงหน้าต่างรายละเอียดภาระงานสอนรายครู (Teacher Workload Breakdown Modal)
     */
    function showTeacherWorkloadBreakdown(teacherName) {
      if (!teacherName || !serverData || !Array.isArray(serverData.workload)) return;
      const cleanName = resolveTeacherName(teacherName);
      const rows = serverData.workload.filter(w => w.teacher === cleanName || w.teacher === teacherName);
      const totalPeriods = rows.reduce((sum, w) => sum + (w.periods || 0), 0);

      const nameEl = document.getElementById('teacherWorkloadModalName');
      const badgeEl = document.getElementById('teacherWorkloadModalBadge');
      const bodyEl = document.getElementById('teacherWorkloadModalBody');
      const modalEl = document.getElementById('teacherWorkloadModal');
      if (!modalEl || !bodyEl) return;

      if (nameEl) nameEl.textContent = `ครู: ${cleanName}`;
      if (badgeEl) {
        badgeEl.textContent = `${totalPeriods} คาบ/สัปดาห์ (${rows.length} รายการ)`;
        if (totalPeriods > 25) {
          badgeEl.style.background = '#fee2e2'; badgeEl.style.color = '#dc2626';
        } else if (totalPeriods > 20) {
          badgeEl.style.background = '#fef3c7'; badgeEl.style.color = '#d97706';
        } else {
          badgeEl.style.background = '#e0f2fe'; badgeEl.style.color = '#0369a1';
        }
      }

      let html = '';
      if (totalPeriods > 25) {
        html += `<div style="background:#fef2f2; border:1px solid #fecaca; border-radius:6px; padding:8px 10px; margin-bottom:10px; font-size:12px; color:#991b1b;">
          <b><i class="fa-solid fa-triangle-exclamation"></i> ข้อสังเกต:</b> ภาระงานสอน ${totalPeriods} คาบ/สัปดาห์ สูงกว่าเกณฑ์ปกติ (20-25 คาบ) อาจเกิดจากมีแถวซ้ำซ้อนในแผ่นงาน data หรือเลือกสอนหลายห้องเรียนพร้อมกัน
        </div>`;
      }

      if (rows.length === 0) {
        html += '<div style="text-align:center; color:#64748b; padding:20px;">ไม่พบรายการวิชาที่มอบหมายให้ครูท่านนี้ในฐานข้อมูลตารางสอน</div>';
      } else {
        html += '<table style="width:100%; border-collapse:collapse; font-size:12px;">';
        html += '<thead><tr style="background:#f1f5f9; text-align:left; border-bottom:2px solid #cbd5e1;">';
        html += '<th style="padding:6px 8px;">#</th>';
        html += '<th style="padding:6px 8px;">รหัสวิชา</th>';
        html += '<th style="padding:6px 8px;">ชื่อวิชา</th>';
        html += '<th style="padding:6px 8px;">ห้องเรียน</th>';
        html += '<th style="padding:6px 8px; text-align:center;">คาบ/สัปดาห์</th>';
        html += '<th style="padding:6px 8px;">กลุ่ม / คาบติด</th>';
        html += '</tr></thead><tbody>';
        rows.forEach((r, idx) => {
          const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
          html += `<tr style="background:${bg}; border-bottom:1px solid #e2e8f0;">`;
          html += `<td style="padding:6px 8px; color:#64748b;">${idx + 1}</td>`;
          html += `<td style="padding:6px 8px; font-weight:600; color:#0369a1;">${escapeHtml(r.subjectCode || '-')}</td>`;
          const escSc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
          const wlItems = escSc(JSON.stringify([
            'รหัสวิชา: ' + (r.subjectCode || '-'),
            'ชื่อวิชา: ' + (r.subject || '-'),
            'ห้องเรียน: ' + (r.room || '-'),
            'จำนวนคาบ/สัปดาห์: ' + (r.periods || 0),
            'กลุ่ม/คาบติด: ' + (r.groupId || '-') + (r.consecutive > 1 ? ' (' + r.consecutive + ' คาบติด)' : '')
          ]));
          html += `<td style="padding:6px 8px; font-weight:600; cursor:help;" data-hover-title="${escSc((r.subjectCode || '') + ' ' + (r.subject || ''))}" data-hover-items="${wlItems}">${escapeHtml(r.subject || '-')}</td>`;
          html += `<td style="padding:6px 8px;"><span style="background:#e2e8f0; padding:1px 6px; border-radius:4px; font-weight:600;">${escapeHtml(r.room || '-')}</span></td>`;
          html += `<td style="padding:6px 8px; text-align:center; font-weight:bold; color:#15803d;">${r.periods || 0}</td>`;
          let grpText = r.groupId ? `<span style="color:#7e22ce; font-size:11px;">${escapeHtml(r.groupId)}</span>` : '<span style="color:#94a3b8;">-</span>';
          if (r.consecutive > 1) grpText += ` <span style="color:#ea580c; font-size:10px;">(${r.consecutive} คาบติด)</span>`;
          html += `<td style="padding:6px 8px;">${grpText}</td>`;
          html += '</tr>';
        });
        html += '</tbody></table>';
      }

      bodyEl.innerHTML = html;
      modalEl.style.display = 'flex';
    }

    function closeTeacherWorkloadModal() {
      const modalEl = document.getElementById('teacherWorkloadModal');
      if (modalEl) modalEl.style.display = 'none';
    }

    /**
     * Two-way Binding: รหัสวิชา <-> ชื่อวิชา ในหน้าต่างตั้งค่า
     */
    function onModalSubjectCodeInput(val) {
      if (!val || !externalEntities || !Array.isArray(externalEntities.courseCatalog)) return;
      const trimmed = String(val).trim().toLowerCase();
      const found = externalEntities.courseCatalog.find(c => (c.subjectCode || '').toLowerCase() === trimmed);
      if (found && found.subject) {
        const subEl = document.getElementById('modalSubject');
        if (subEl && !subEl.value) subEl.value = found.subject;
      }
    }

    function onModalSubjectNameInput(val) {
      if (!val || !externalEntities || !Array.isArray(externalEntities.courseCatalog)) return;
      const trimmed = String(val).trim().toLowerCase();
      const found = externalEntities.courseCatalog.find(c => (c.subject || '').toLowerCase() === trimmed);
      if (found && found.subjectCode) {
        const codeEl = document.getElementById('modalSubjectCode');
        if (codeEl && !codeEl.value) codeEl.value = found.subjectCode;
      }
    }

    // -------------------------------------------------------------
    // Dynamic Multi-Subject Row Engine
    // -------------------------------------------------------------
    function addNewSubjectRow(codeVal, nameVal) {
      const container = document.getElementById('newSubjectsContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'smart-row-item subject-row';
      row.style.cssText = 'display: flex; gap: 8px; align-items: center; background: #ffffff; padding: 6px 10px; border-radius: 6px; border: 1px solid #cbd5e1; margin-bottom: 6px; transition: border-color 0.2s;';
      row.innerHTML = `
        <i class="fa-solid fa-book" style="color: #64748b; font-size: 13px;"></i>
        <input type="text" class="new-subject-code-input" list="coursesDatalist" value="${escapeHtml(codeVal || '')}" placeholder="รหัสวิชา (เช่น ว21101, 00123)" oninput="onNewSubjectRowCodeInput(this)" style="width: 150px; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; border-right: 1px solid #e2e8f0; padding-right: 8px;">
        <input type="text" class="new-subject-name-input" list="subjectNamesDatalist" value="${escapeHtml(nameVal || '')}" placeholder="ชื่อวิชา (เช่น วิทยาการคำนวณ 1) *" oninput="onNewSubjectRowNameInput(this)" style="flex: 1; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; padding-left: 8px;">
        <button type="button" class="btn-remove-row" onclick="removeSubjectRow(this)" title="ลบวิชานี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      syncLegacySubjectInputs();
      updateMultiSubjectModeSection();
      updateGroupHelperBadge();
    }

    function removeSubjectRow(btn) {
      const container = document.getElementById('newSubjectsContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.subject-row');
      const row = btn.closest('.subject-row');
      if (rows.length > 1) {
        if (row) row.remove();
      } else if (row) {
        const codeInp = row.querySelector('.new-subject-code-input');
        const nameInp = row.querySelector('.new-subject-name-input');
        if (codeInp) codeInp.value = '';
        if (nameInp) nameInp.value = '';
      }
      syncLegacySubjectInputs();
      updateMultiSubjectModeSection();
      updateGroupHelperBadge();
    }

    function resetNewSubjectsContainer() {
      const container = document.getElementById('newSubjectsContainer');
      if (!container) return;
      container.innerHTML = '';
      addNewSubjectRow('', '');
    }

    function getNewSubjectsList() {
      const container = document.getElementById('newSubjectsContainer');
      if (!container) {
        const legCode = document.getElementById('newDataSubjectCode');
        const legName = document.getElementById('newDataSubjectName');
        const c = legCode ? legCode.value.trim() : '';
        const n = legName ? legName.value.trim() : '';
        return (n || c) ? [{ subjectCode: c, subject: n }] : [];
      }
      const rows = container.querySelectorAll('.subject-row');
      let list = [];
      rows.forEach(r => {
        const codeInp = r.querySelector('.new-subject-code-input');
        const nameInp = r.querySelector('.new-subject-name-input');
        const c = codeInp ? codeInp.value.trim() : '';
        const n = nameInp ? nameInp.value.trim() : '';
        if (n || c) {
          list.push({ subjectCode: c, subject: n });
        }
      });
      if (list.length === 0) {
        const legCode = document.getElementById('newDataSubjectCode');
        const legName = document.getElementById('newDataSubjectName');
        const c = legCode ? legCode.value.trim() : '';
        const n = legName ? legName.value.trim() : '';
        if (n || c) list.push({ subjectCode: c, subject: n });
      }
      return list;
    }

    function syncLegacySubjectInputs() {
      const list = getNewSubjectsList();
      const legacyCode = document.getElementById('newDataSubjectCode');
      const legacyName = document.getElementById('newDataSubjectName');
      if (legacyCode) legacyCode.value = list[0] ? list[0].subjectCode : '';
      if (legacyName) legacyName.value = list[0] ? list[0].subject : '';
    }

    function updateMultiSubjectModeSection() {
      const container = document.getElementById('newSubjectsContainer');
      const section = document.getElementById('multiSubjectModeSection');
      if (!container || !section) return;
      const rows = container.querySelectorAll('.subject-row');
      if (rows.length > 1) {
        section.style.display = 'block';
      } else {
        section.style.display = 'none';
      }
    }

    function onNewSubjectRowCodeInput(input) {
      if (!input) return;
      const row = input.closest('.subject-row');
      if (!row) return;
      const nameInp = row.querySelector('.new-subject-name-input');
      const val = input.value.trim();
      if (val && externalEntities && Array.isArray(externalEntities.courseCatalog)) {
        const found = externalEntities.courseCatalog.find(c => (c.subjectCode || '').toLowerCase() === val.toLowerCase());
        if (found && found.subject && nameInp && (!nameInp.value || nameInp.value.trim() === '')) {
          nameInp.value = found.subject;
        }
      }
      syncLegacySubjectInputs();
      updateGroupHelperBadge();
    }

    function onNewSubjectRowNameInput(input) {
      if (!input) return;
      const row = input.closest('.subject-row');
      if (!row) return;
      const codeInp = row.querySelector('.new-subject-code-input');
      const val = input.value.trim();
      if (val && externalEntities && Array.isArray(externalEntities.courseCatalog)) {
        const found = externalEntities.courseCatalog.find(c => (c.subject || '').toLowerCase() === val.toLowerCase());
        if (found && found.subjectCode && codeInp && (!codeInp.value || codeInp.value.trim() === '')) {
          codeInp.value = found.subjectCode;
        }
      }
      syncLegacySubjectInputs();
      updateGroupHelperBadge();
    }

    /**
     * Two-way Binding: รหัสวิชา <-> ชื่อวิชา ในหน้าต่างเพิ่มวิชาใหม่
     */
    function onNewSubjectCodeInput(val) {
      const container = document.getElementById('newSubjectsContainer');
      if (container) {
        const firstCode = container.querySelector('.new-subject-code-input');
        if (firstCode && firstCode.value !== val) {
          firstCode.value = val;
          onNewSubjectRowCodeInput(firstCode);
          return;
        }
      }
      if (!val || !externalEntities || !Array.isArray(externalEntities.courseCatalog)) return;
      const trimmed = String(val).trim().toLowerCase();
      const found = externalEntities.courseCatalog.find(c => (c.subjectCode || '').toLowerCase() === trimmed);
      if (found && found.subject) {
        const subEl = document.getElementById('newDataSubjectName');
        if (subEl && (!subEl.value || subEl.value.trim() === '')) subEl.value = found.subject;
      }
      updateGroupHelperBadge();
    }

    function onNewSubjectNameInput(val) {
      const container = document.getElementById('newSubjectsContainer');
      if (container) {
        const firstName = container.querySelector('.new-subject-name-input');
        if (firstName && firstName.value !== val) {
          firstName.value = val;
          onNewSubjectRowNameInput(firstName);
          return;
        }
      }
      if (!val || !externalEntities || !Array.isArray(externalEntities.courseCatalog)) return;
      const trimmed = String(val).trim().toLowerCase();
      const found = externalEntities.courseCatalog.find(c => (c.subject || '').toLowerCase() === trimmed);
      if (found && found.subjectCode) {
        const codeEl = document.getElementById('newDataSubjectCode');
        if (codeEl && (!codeEl.value || codeEl.value.trim() === '')) codeEl.value = found.subjectCode;
      }
      updateGroupHelperBadge();
    }

    // -------------------------------------------------------------
    // Dynamic Multi-Teacher Row Engine
    // -------------------------------------------------------------
    function addNewTeacherRow(val) {
      const container = document.getElementById('newTeachersContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'smart-row-item teacher-row';
      row.innerHTML = `
        <i class="fa-solid fa-chalkboard-user" style="color: #64748b; font-size: 13px;"></i>
        <input type="text" class="new-teacher-input" list="teachersDatalist" value="${escapeHtml(val || '')}" placeholder="พิมพ์ค้นหาด้วยชื่อ หรือ รหัสพนักงาน (เช่น SBS09, อังคณา)..." oninput="onTeacherInputChange(this)" onblur="onTeacherInputBlur(this)" style="flex: 1; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
        <span class="teacher-workload-badge" style="display: none;">0 คาบ</span>
        <button type="button" class="btn-remove-row" onclick="removeTeacherRow(this)" title="ลบครูท่านนี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      const input = row.querySelector('.new-teacher-input');
      if (val && input) onTeacherInputChange(input);
      updateGroupHelperBadge();
      checkLiveSlotConflicts();
    }

    function removeTeacherRow(btn) {
      const container = document.getElementById('newTeachersContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.teacher-row');
      const row = btn.closest('.teacher-row');
      if (rows.length > 1) {
        if (row) row.remove();
      } else if (row) {
        const inp = row.querySelector('.new-teacher-input');
        if (inp) inp.value = '';
        const badge = row.querySelector('.teacher-workload-badge');
        if (badge) badge.style.display = 'none';
      }
      syncLegacyTeacherInput();
      updateGroupHelperBadge();
      checkLiveSlotConflicts();
    }

    function resetNewTeachersContainer() {
      const container = document.getElementById('newTeachersContainer');
      if (!container) return;
      container.innerHTML = '';
      addNewTeacherRow('');
    }

    function getNewTeachersList() {
      const container = document.getElementById('newTeachersContainer');
      if (!container) return [];
      const inputs = container.querySelectorAll('.new-teacher-input');
      let teachers = [];
      inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val) {
          const resolved = resolveTeacherName(val);
          if (resolved && !teachers.includes(resolved)) teachers.push(resolved);
        }
      });
      return teachers;
    }

    function syncLegacyTeacherInput() {
      const teachers = getNewTeachersList();
      const legacy = document.getElementById('newDataTeacher');
      if (legacy) legacy.value = teachers[0] || '';
    }

    function onTeacherInputChange(input) {
      if (!input) return;
      const row = input.closest('.teacher-row');
      const badge = row ? row.querySelector('.teacher-workload-badge') : null;
      const rawVal = input.value.trim();
      if (rawVal) {
        const cleanName = resolveTeacherName(rawVal);
        const workload = getTeacherTotalWorkload(cleanName);
        if (badge) {
          badge.textContent = `${workload} คาบ/สัปดาห์`;
          badge.style.display = 'inline-block';
          badge.style.cursor = 'pointer';
          badge.title = 'คลิกเพื่อดูรายละเอียดภาระงานสอนทั้งหมดของครูท่านนี้';
          badge.onclick = (e) => {
            e.stopPropagation();
            showTeacherWorkloadBreakdown(cleanName);
          };
          if (workload > 25) {
            badge.style.background = '#fee2e2';
            badge.style.color = '#dc2626';
          } else if (workload > 20) {
            badge.style.background = '#fef3c7';
            badge.style.color = '#d97706';
          } else {
            badge.style.background = '#e0f2fe';
            badge.style.color = '#0369a1';
          }
        }
      } else if (badge) {
        badge.style.display = 'none';
      }
      syncLegacyTeacherInput();
      updateGroupHelperBadge();
      checkLiveSlotConflicts();
    }

    function onTeacherInputBlur(input) {
      if (!input) return;
      const rawVal = input.value.trim();
      if (rawVal) {
        const cleanName = resolveTeacherName(rawVal);
        if (cleanName && cleanName !== rawVal) {
          input.value = cleanName;
          onTeacherInputChange(input);
        }
      }
    }

    // -------------------------------------------------------------
    // Dynamic Multi-Room Row Engine
    // -------------------------------------------------------------
    function addNewRoomRow(val) {
      const container = document.getElementById('newRoomsContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'smart-row-item room-row';
      row.innerHTML = `
        <i class="fa-solid fa-chalkboard" style="color: #64748b; font-size: 13px;"></i>
        <input type="text" class="new-room-input" list="roomsDatalist" value="${escapeHtml(val || '')}" placeholder="เช่น ม.1/1 หรือเลือกจากรายการ..." oninput="onRoomInputChange()" style="flex: 1; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
        <button type="button" class="btn-remove-row" onclick="removeRoomRow(this)" title="ลบห้องนี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      onRoomInputChange();
    }

    function removeRoomRow(btn) {
      const container = document.getElementById('newRoomsContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.room-row');
      const row = btn.closest('.room-row');
      if (rows.length > 1) {
        if (row) row.remove();
      } else if (row) {
        const inp = row.querySelector('.new-room-input');
        if (inp) inp.value = '';
      }
      onRoomInputChange();
    }

    function resetNewRoomsContainer() {
      const container = document.getElementById('newRoomsContainer');
      if (!container) return;
      container.innerHTML = '';
      addNewRoomRow('');
    }

    function getNewRoomsList() {
      const container = document.getElementById('newRoomsContainer');
      if (!container) return [];
      const inputs = container.querySelectorAll('.new-room-input');
      let rooms = [];
      inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val && !rooms.includes(val)) rooms.push(val);
      });
      return rooms;
    }

    function syncLegacyRoomInput() {
      const rooms = getNewRoomsList();
      const legacy = document.getElementById('newDataRoom');
      if (legacy) legacy.value = rooms[0] || '';
    }

    function onRoomInputChange() {
      const rooms = getNewRoomsList();
      syncLegacyRoomInput();

      const modeSection = document.getElementById('multiRoomModeSection');
      if (modeSection) {
        modeSection.style.display = (rooms.length > 1) ? 'block' : 'none';
      }
      updateGroupHelperBadge();
      checkLiveSlotConflicts();
    }

    // -------------------------------------------------------------
    // Live Dynamic Group Helper Badge & Conflict Engine
    // -------------------------------------------------------------
    function updateGroupHelperBadge() {
      const badge = document.getElementById('groupHelperBadge');
      const titleEl = document.getElementById('groupHelperTitle');
      const textEl = document.getElementById('groupHelperText');
      if (!badge || !titleEl || !textEl) return;

      const subjects = getNewSubjectsList();
      const teachers = getNewTeachersList();
      const rooms = getNewRoomsList();
      const modeRadio = document.querySelector('input[name="newMultiRoomMode"]:checked');
      const mode = modeRadio ? modeRadio.value : 'combined-rooms';
      const subModeRadio = document.querySelector('input[name="newMultiSubjectMode"]:checked');
      const subMode = subModeRadio ? subModeRadio.value : 'split-subjects';

      badge.className = 'group-helper-badge';

      if (subjects.length > 1) {
        if (subMode === 'split-subjects') {
          badge.classList.add('mode-coteach');
          titleEl.textContent = `1 คาบ แยกเรียนหลายวิชาในห้องเดียวกัน (Split Class) - ${subjects.length} วิชา`;
          if (teachers.length >= subjects.length) {
            textEl.textContent = `ระบบจะผูก Group ID เดียวกัน และจับคู่ 1 วิชาต่อครู 1 คน เพื่อจัดลงในคาบเดียวกันสำหรับห้องนี้ 100%`;
          } else {
            textEl.textContent = `ระบบจะผูก Group ID เดียวกัน เพื่อให้นักเรียนในห้องนี้แยกเรียนวิชาในกลุ่มนี้พร้อมกัน`;
          }
        } else {
          badge.classList.add('mode-separate');
          titleEl.textContent = `บันทึกหลายวิชาพร้อมกัน (Batch Add) - ${subjects.length} วิชา`;
          textEl.textContent = `ระบบจะสร้างวิชาทั้ง ${subjects.length} วิชาลงฐานข้อมูลตารางสอน เพื่อให้จัดลงตารางสอนตามปกติ`;
        }
        return;
      }

      if (rooms.length <= 1 && teachers.length <= 1) {
        badge.classList.add('mode-single');
        titleEl.textContent = 'วิชาเดี่ยวปกติ (ห้องเดียว ครูคนเดียว)';
        textEl.textContent = 'ระบบจะสร้างรายวิชาและจัดลงตารางตามปกติโดยไม่มี Group ID';
      } else if (rooms.length <= 1 && teachers.length > 1) {
        badge.classList.add('mode-coteach');
        titleEl.textContent = `ครูคู่สอน (Co-Teaching) - ${teachers.length} ท่าน`;
        textEl.textContent = `ระบบจะสร้าง Group ID อัจฉริยะให้อัตโนมัติ เพื่อให้ครูทุกคนสอนห้องนี้พร้อมกันในคาบเดียวกัน 100%`;
      } else if (rooms.length > 1 && mode === 'combined-rooms') {
        badge.classList.add('mode-combine');
        titleEl.textContent = `เรียนรวมข้ามห้อง (Combined Classes) - ${rooms.length} ห้อง`;
        textEl.textContent = `ระบบจะผูก Group ID ให้ทุกห้องเรียนวิชานี้ในคาบเดียวกันพร้อมกัน 100%`;
      } else if (rooms.length > 1 && mode === 'multi-room-separate') {
        badge.classList.add('mode-separate');
        if (teachers.length === rooms.length && teachers.length > 1) {
          titleEl.textContent = `แยกห้องสอน 1 ครูต่อ 1 ห้อง (Separate 1-to-1) - ${rooms.length} ห้อง`;
          textEl.textContent = `ระบบจะจับคู่ครู 1 ท่านต่อ 1 ห้องเรียนอัตโนมัติ (ไม่ผูก Group ID) แยกสอนคนละเวลาอย่างอิสระ ครูทุกคนมีรายวิชาของตัวเองครบถ้วน 100%`;
        } else if (teachers.length > 1) {
          titleEl.textContent = `แยกห้องสอน (Separate Classes) - ${rooms.length} ห้อง (${teachers.length} ครู)`;
          textEl.textContent = `ระบบจะกระจายครูผู้สอนให้แต่ละห้อง (ไม่ผูก Group ID) จัดสอนคนละคาบ/คนละวันได้อย่างอิสระ`;
        } else {
          titleEl.textContent = `แยกห้องสอน (Separate Classes) - ${rooms.length} ห้อง`;
          textEl.textContent = `ระบบจะสร้างวิชาแยกแต่ละห้องให้อัตโนมัติ สามารถจัดสอนคนละคาบ/คนละวันได้`;
        }
      }
    }

    function checkLiveSlotConflicts() {
      const warnBox = document.getElementById('liveConflictWarningBox');
      const detailsEl = document.getElementById('liveConflictDetails');
      if (!warnBox || !detailsEl) return;

      const teachers = getNewTeachersList();
      const rooms = getNewRoomsList();
      if ((teachers.length === 0 && rooms.length === 0) || !schedule || schedule.length === 0) {
        warnBox.style.display = 'none';
        return;
      }

      const rows = document.querySelectorAll('#newFixedSlotsContainer .new-fixed-slot-row');
      let conflicts = [];

      rows.forEach(r => {
        const d = r.querySelector('.new-fixed-slot-day') ? r.querySelector('.new-fixed-slot-day').value.trim() : '';
        const pStr = r.querySelector('.new-fixed-slot-period') ? r.querySelector('.new-fixed-slot-period').value.trim() : '';
        if (d && pStr) {
          const pList = expandPeriodRange(pStr);
          pList.forEach(pIdx => {
            // เช็คครูชน
            teachers.forEach(t => {
              const hit = schedule.find(s => s.day === d && s.periodIndex === pIdx && s.teacher === t);
              if (hit) {
                conflicts.push(`• <b>ครู${escapeHtml(t)}</b> ติดสอนห้อง <b>${escapeHtml(hit.room)}</b> (วิชา ${escapeHtml(hit.subject)}) ใน <b>วัน${d} คาบ ${pIdx}</b>`);
              }
            });
            // เช็คห้องชน
            rooms.forEach(rm => {
              const hit = schedule.find(s => s.day === d && s.periodIndex === pIdx && s.room === rm);
              if (hit) {
                conflicts.push(`• <b>ห้อง ${escapeHtml(rm)}</b> มีเรียนวิชา <b>${escapeHtml(hit.subject)}</b> (ครู${escapeHtml(hit.teacher)}) ใน <b>วัน${d} คาบ ${pIdx}</b>`);
              }
            });
          });
        }
      });

      if (conflicts.length > 0) {
        detailsEl.innerHTML = [...new Set(conflicts)].join('<br>');
        warnBox.style.display = 'block';
      } else {
        warnBox.style.display = 'none';
      }
    }

    /**
     * Slide-in Right Toast Notification Engine พร้อม Countdown Progress Bar
     */
    function showToast(title, message, type, durationMs) {
      type = type || 'info';
      durationMs = durationMs || 3000;
      var container = document.getElementById('toastContainer');
      if (!container) return;

      var toast = document.createElement('div');
      toast.className = 'sita-toast sita-toast-' + type;

      var content = document.createElement('div');
      content.className = 'sita-toast-content';

      // Icon ตามประเภทการแจ้งเตือน
      var iconEl = document.createElement('div');
      iconEl.className = 'sita-toast-icon';
      var iconClass = 'fa-circle-info';
      var iconColor = '#3b82f6';
      if (type === 'success') {
        iconClass = 'fa-circle-check';
        iconColor = '#10b981';
      } else if (type === 'error') {
        iconClass = 'fa-circle-xmark';
        iconColor = '#ef4444';
      } else if (type === 'warning') {
        iconClass = 'fa-triangle-exclamation';
        iconColor = '#f59e0b';
      }
      iconEl.innerHTML = '<i class="fa-solid ' + iconClass + '" style="color:' + iconColor + ';"></i>';

      // ส่วนข้อความ
      var body = document.createElement('div');
      body.className = 'sita-toast-body';

      var header = document.createElement('div');
      header.className = 'sita-toast-header';

      var titleEl = document.createElement('div');
      titleEl.className = 'sita-toast-title';
      titleEl.textContent = title;

      // ตัวแสดงเวลานับถอยหลัง (Countdown Badge)
      var countdownBadge = document.createElement('span');
      countdownBadge.className = 'sita-toast-countdown';
      var initialSec = Math.ceil(durationMs / 1000);
      countdownBadge.textContent = initialSec + 's';
      titleEl.appendChild(countdownBadge);

      var closeBtn = document.createElement('button');
      closeBtn.className = 'sita-toast-close';
      closeBtn.innerHTML = '&times;';
      closeBtn.onclick = function() { dismissToast(toast); };

      header.appendChild(titleEl);
      header.appendChild(closeBtn);

      var msgEl = document.createElement('div');
      msgEl.className = 'sita-toast-msg';
      msgEl.textContent = message;

      body.appendChild(header);
      body.appendChild(msgEl);

      content.appendChild(iconEl);
      content.appendChild(body);

      // เส้น Progress Bar นับถอยหลังที่ขอบล่างของ Toast
      var progress = document.createElement('div');
      progress.className = 'sita-toast-progress';
      var bar = document.createElement('div');
      bar.className = 'sita-toast-progress-bar';
      bar.style.width = '100%';
      progress.appendChild(bar);

      toast.appendChild(content);
      toast.appendChild(progress);
      container.appendChild(toast);

      var startTime = Date.now();
      var timer = setInterval(function() {
        var elapsed = Date.now() - startTime;
        var remaining = durationMs - elapsed;
        var percent = Math.max(0, (remaining / durationMs) * 100);
        bar.style.width = percent + '%';
        
        var secLeft = Math.max(0, Math.ceil(remaining / 1000));
        countdownBadge.textContent = secLeft + 's';

        if (remaining <= 0) {
          clearInterval(timer);
          dismissToast(toast);
        }
      }, 25);
    }

    function dismissToast(toastEl) {
      if (!toastEl || !toastEl.parentNode) return;
      toastEl.style.transition = 'opacity 0.25s, transform 0.25s';
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translateX(100%)';
      setTimeout(function() {
        if (toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
      }, 250);
    }

    //  Premium Custom Dialog Engine (แทนที่ confirm() พื้นฐานของเบราว์เซอร์ 100%)
    let currentDialogResolve = null;

    function closeCustomDialog(result) {
      const modal = document.getElementById('sitaConfirmModal');
      if (modal) modal.style.display = 'none';
      if (typeof currentDialogResolve === 'function') {
        const resolve = currentDialogResolve;
        currentDialogResolve = null;
        resolve(result);
      }
    }

    function showConfirmModal(opts) {
      opts = opts || {};
      const title = opts.title || 'ยืนยันการทำรายการ';
      const message = opts.message || '';
      const subtext = opts.subtext || '';
      const confirmText = opts.confirmText || 'ยืนยัน';
      const cancelText = opts.cancelText || 'ยกเลิก';
      const type = opts.type || 'warning'; // 'danger', 'warning', 'info', 'success'
      const icon = opts.icon || '';

      return new Promise((resolve) => {
        currentDialogResolve = resolve;

        const modal = document.getElementById('sitaConfirmModal');
        const iconWrap = document.getElementById('sitaConfirmIconWrap');
        const iconEl = document.getElementById('sitaConfirmIcon');
        const titleEl = document.getElementById('sitaConfirmTitle');
        const msgEl = document.getElementById('sitaConfirmMessage');
        const subtextEl = document.getElementById('sitaConfirmSubtext');
        const actionsEl = document.getElementById('sitaConfirmActions');

        if (!modal) {
          resolve(false);
          return;
        }

        let defaultIcon = 'fa-triangle-exclamation';
        let btnClass = 'btn-warning';
        if (type === 'danger') {
          defaultIcon = 'fa-trash-can';
          btnClass = 'btn-danger';
        } else if (type === 'info') {
          defaultIcon = 'fa-circle-question';
          btnClass = 'btn-primary';
        } else if (type === 'success') {
          defaultIcon = 'fa-circle-check';
          btnClass = 'btn-success';
        }

        if (iconWrap) iconWrap.className = `sita-dialog-icon-wrap type-${type}`;
        if (iconEl) iconEl.className = `fa-solid ${icon || defaultIcon}`;
        if (titleEl) titleEl.textContent = title;
        if (msgEl) msgEl.innerHTML = message;

        if (subtextEl) {
          if (subtext) {
            subtextEl.className = `sita-dialog-subtext type-${type}`;
            subtextEl.innerHTML = subtext;
            subtextEl.style.display = 'block';
          } else {
            subtextEl.style.display = 'none';
          }
        }

        if (actionsEl) {
          actionsEl.innerHTML = `
            <button type="button" class="sita-dialog-btn btn-cancel" id="sitaConfirmCancelBtn" onclick="closeCustomDialog(false)">${cancelText}</button>
            <button type="button" class="sita-dialog-btn ${btnClass}" id="sitaConfirmOkBtn" onclick="closeCustomDialog(true)">${confirmText}</button>
          `;
        }

        modal.style.display = 'flex';
      });
    }

    function showChoiceModal(opts) {
      opts = opts || {};
      const title = opts.title || 'เลือกการดำเนินการ';
      const message = opts.message || '';
      const subtext = opts.subtext || '';
      const type = opts.type || 'info';
      const icon = opts.icon || 'fa-circle-question';
      const buttons = opts.buttons || [];

      return new Promise((resolve) => {
        currentDialogResolve = resolve;

        const modal = document.getElementById('sitaConfirmModal');
        const iconWrap = document.getElementById('sitaConfirmIconWrap');
        const iconEl = document.getElementById('sitaConfirmIcon');
        const titleEl = document.getElementById('sitaConfirmTitle');
        const msgEl = document.getElementById('sitaConfirmMessage');
        const subtextEl = document.getElementById('sitaConfirmSubtext');
        const actionsEl = document.getElementById('sitaConfirmActions');

        if (!modal) {
          resolve(null);
          return;
        }

        if (iconWrap) iconWrap.className = `sita-dialog-icon-wrap type-${type}`;
        if (iconEl) iconEl.className = `fa-solid ${icon}`;
        if (titleEl) titleEl.textContent = title;
        if (msgEl) msgEl.innerHTML = message;

        if (subtextEl) {
          if (subtext) {
            subtextEl.className = `sita-dialog-subtext type-${type}`;
            subtextEl.innerHTML = subtext;
            subtextEl.style.display = 'block';
          } else {
            subtextEl.style.display = 'none';
          }
        }

        if (actionsEl) {
          let buttonsHtml = '';
          buttons.forEach(btn => {
            buttonsHtml += `<button type="button" class="sita-dialog-btn ${btn.btnClass || 'btn-cancel'}" onclick="closeCustomDialog('${btn.value}')">${btn.text}</button>`;
          });
          actionsEl.innerHTML = buttonsHtml;
        }

        modal.style.display = 'flex';
      });
    }

    // รองรับการกดแป้นพิมพ์ Esc เพื่อยกเลิก Popup
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        const modal = document.getElementById('sitaConfirmModal');
        if (modal && modal.style.display === 'flex') {
          closeCustomDialog(false);
        }
      }
    });

    window.onload = function() {
      try {
        const savedServerData = localStorage.getItem('school_server_data_cache');
        if (savedServerData) {
          serverData = JSON.parse(savedServerData);
          if (serverData && serverData.workload) {
            serverData.workload.forEach(s => {
              if (s.room) s.room = String(s.room).replace(/\s*\(CEC\)/gi, '').trim();
            });
            if (serverData.externalEntities && Array.isArray(serverData.externalEntities.rooms)) {
              serverData.externalEntities.rooms = serverData.externalEntities.rooms.map(r => String(r || '').replace(/\s*\(CEC\)/gi, '').trim());
            }
            renderWorkloadList();
            updateFilterOptions();
            renderTableDisplay();
          }
        }
      } catch (err) {
        console.warn('Failed to load serverData cache:', err);
        localStorage.removeItem('school_server_data_cache');
      }
      try {
        localStorage.removeItem('school_timetable_cache');
      } catch (_e) {}
      try {
        const savedPrintLayout = localStorage.getItem('school_print_layout_format') || 'landscape_single';
        ensurePrintLayoutApplied(savedPrintLayout);
      } catch (err) {
        console.warn('Failed to apply saved print layout:', err);
      }
      try {
        initAcademicControls();
      } catch (err) {
        console.warn('Failed to init academic controls:', err);
      }
      window.addEventListener('dragend', clearDropZoneHighlights);
      refreshDataFromServer(false, true);
      //  Auto-Sync External Database: ซิงค์ฐานข้อมูลบุคลากรและห้องเรียนในพื้นหลังอัตโนมัติ (แบบเงียบ ไม่เด้ง Toast)
      syncSchoolEntities(false);
      //  Real-time Database Auto-Sync Listeners (Tab Focus & Background Heartbeat)
      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') {
          triggerRealtimeBackgroundSync(false);
        }
      });
      window.addEventListener('focus', function() {
        triggerRealtimeBackgroundSync(false);
      });
      setInterval(function() {
        if (document.visibilityState === 'visible') {
          triggerRealtimeBackgroundSync(false);
        }
      }, 90000);
    };

    // ==========================================================================
    // ระบบกำหนดปีการศึกษาและภาคเรียน (Academic Year & Semester Engine)
    // ==========================================================================
    function getAcademicSemester() {
      return localStorage.getItem('school_academic_term') || '1';
    }

    function getAcademicYear() {
      const currentThaiYear = String(new Date().getFullYear() + 543);
      const stored = localStorage.getItem('school_academic_year');
      if (!stored || stored.trim() === '' || stored === '2567') {
        return currentThaiYear;
      }
      return stored.trim();
    }

    function onAcademicTermChange() {
      const el = document.getElementById('academicSemester');
      const val = el ? el.value : '1';
      localStorage.setItem('school_academic_term', val);
      renderTableDisplay();
      showToast('อัปเดตภาคเรียน', `กำหนดเป็นภาคเรียนที่ ${val} เรียบร้อย`, 'info', 2000);
    }

    function onAcademicYearChange() {
      const el = document.getElementById('academicYear');
      const val = el ? el.value.trim() : '';
      if (val) {
        localStorage.setItem('school_academic_year', val);
      } else {
        localStorage.removeItem('school_academic_year');
      }
      renderTableDisplay();
      showToast('อัปเดตปีการศึกษา', `กำหนดเป็นปีการศึกษา ${val} เรียบร้อย`, 'info', 2000);
    }

    function initAcademicControls() {
      const semEl = document.getElementById('academicSemester');
      const yrEl = document.getElementById('academicYear');
      if (semEl) semEl.value = getAcademicSemester();
      const currentYear = getAcademicYear();
      if (yrEl) {
        let hasOption = false;
        for (let i = 0; i < yrEl.options.length; i++) {
          if (yrEl.options[i].value === currentYear) {
            hasOption = true;
            break;
          }
        }
        if (!hasOption && currentYear) {
          const opt = document.createElement('option');
          opt.value = currentYear;
          opt.textContent = currentYear;
          yrEl.appendChild(opt);
        }
        yrEl.value = currentYear;
      }
    }

    //  ระบบบันทึกอัตโนมัติลงฐานข้อมูล ฐานข้อมูลกลาง (Auto-Save to Database Engine)
    let autoSaveTimer = null;
    let isAutoSaving = false;
    let isRestoringInitialData = false;

    function triggerAutoSaveToDatabase(delayMs) {
      if (isRestoringInitialData) return;
      if (!serverData || !serverData.periodsConfig || !serverData.days) return;
      const delay = (delayMs !== undefined && delayMs !== null) ? delayMs : 1500;
      if (autoSaveTimer) clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(function() {
        executeAutoSaveToDatabase();
      }, delay);
    }

    function executeAutoSaveToDatabase() {
      if (isRestoringInitialData) return;
      if (!schedule || schedule.length === 0 || !serverData || !serverData.periodsConfig || !serverData.days) return;
      if (isAutoSaving) {
        triggerAutoSaveToDatabase(2000);
        return;
      }
      isAutoSaving = true;
      const targetTermSheet = getAcademicYear() + " เทอม " + getAcademicSemester();
      showStatus(' กำลังบันทึกตารางลงฐานข้อมูล ' + targetTermSheet + ' อัตโนมัติ...');
      google.script.run
        .withSuccessHandler(function(m) {
          isAutoSaving = false;
          showStatus('บันทึกลงฐานข้อมูล ' + targetTermSheet + ' อัตโนมัติเรียบร้อย');
        })
        .withFailureHandler(function(err) {
          isAutoSaving = false;
          console.warn('Auto-save error:', err);
          showStatus('บันทึกอัตโนมัติไม่สำเร็จ: ' + err.message);
        })
        .saveResultToSheet(schedule, serverData.periodsConfig, serverData.days, getAcademicYear(), getAcademicSemester());
    }

    function saveStateToLocal(triggerRemote) {
      localStorage.setItem('school_timetable_cache', JSON.stringify(schedule));
      const shouldTrigger = (triggerRemote !== undefined) ? triggerRemote : true;
      if (shouldTrigger && !isRestoringInitialData && schedule && schedule.length > 0) {
        triggerAutoSaveToDatabase(1500);
      }
    }

    //  ระบบย้อนกลับการกระทำ 1 สเต็ป (Undo History)
    function saveUndoSnapshot() {
      previousScheduleState = JSON.stringify(schedule);
      var btn = document.getElementById('btnUndo');
      if (btn) btn.style.display = 'inline-flex';
    }

    function undoLastAction() {
      if (!previousScheduleState) return;
      schedule = JSON.parse(previousScheduleState);
      previousScheduleState = null;
      var btn = document.getElementById('btnUndo');
      if (btn) btn.style.display = 'none';
      saveStateToLocal();
      renderTableDisplay();
      renderWorkloadList();
      showToast('ย้อนกลับสำเร็จ', 'กู้คืนตารางก่อนหน้าเรียบร้อยแล้ว', 'info', 3000);
    }

    //  ระบบตรวจสอบความขัดแย้งของตารางสอนทั้งโรงเรียนใน 1 คลิก (Conflict Inspector)
    function openAuditModal() { document.getElementById('auditModal').style.display = 'flex'; }
    function closeAuditModal() { document.getElementById('auditModal').style.display = 'none'; }

    function viewConflictDetail(type, val) {
      closeAuditModal();
      let rType = document.getElementById('reportType');
      if (rType) {
        rType.value = type;
        updateFilterOptions();
        let rFilter = document.getElementById('reportFilter');
        if (rFilter) {
          rFilter.value = val;
          renderTableDisplay();
        }
      }
    }

    function inspectScheduleConflicts() {
      if (!schedule || schedule.length === 0) {
        return showToast('แจ้งเตือน', 'ไม่มีข้อมูลตารางสอน กรุณาจัดตารางก่อนตรวจสอบ', 'warning', 3500);
      }

      let conflicts = [];

      // 1. ตรวจครูชนกัน (Teacher Conflicts)
      let teacherSlots = {};
      schedule.forEach(slot => {
        let key = `${slot.teacher}|${slot.day}|${slot.periodIndex}`;
        if (!teacherSlots[key]) teacherSlots[key] = [];
        teacherSlots[key].push(slot);
      });

      for (let key in teacherSlots) {
        let slots = teacherSlots[key];
        if (slots.length > 1) {
          let distinctRooms = [...new Set(slots.map(s => s.room))];
          let groupIds = [...new Set(slots.map(s => s.groupId).filter(g => g !== ""))];
          let allSameGroup = groupIds.length === 1 && slots.every(s => s.groupId === groupIds[0]);
          let g0 = String(groupIds[0] || '');
          let isCombinedClass = allSameGroup && g0 && (
            g0.startsWith('GRP_COMB_') ||
            g0.startsWith('รวมกลุ่ม') ||
            g0.toLowerCase().includes('comb') ||
            g0.toLowerCase().includes('รวม') ||
            slots.every(s => s.subject === slots[0].subject)
          );
          if (!isCombinedClass && (!allSameGroup || distinctRooms.length > 1)) {
            let sample = slots[0];
            let rooms = distinctRooms.join(', ');
            let subjects = [...new Set(slots.map(s => s.subject))].join(' / ');
            conflicts.push({
              type: 'teacher',
              title: `ครูชน: ครู${sample.teacher}`,
              desc: `สอนซ้ำซ้อนในวัน${sample.day} คาบที่ ${sample.periodName || sample.periodIndex} (ห้อง ${rooms} - ${subjects})`,
              targetType: 'teacher',
              targetVal: sample.teacher
            });
          }
        }
      }

      // 1.1 ตรวจครูชนกันข้ามระดับชั้นตามช่วงเวลาจริง (Cross-Level Real-time Teacher Conflicts)
      let teacherDaySlots = {};
      schedule.forEach(slot => {
        let key = `${slot.teacher}|${slot.day}`;
        if (!teacherDaySlots[key]) teacherDaySlots[key] = [];
        teacherDaySlots[key].push(slot);
      });
      for (let key in teacherDaySlots) {
        let daySlots = teacherDaySlots[key];
        if (daySlots.length > 1) {
          for (let i = 0; i < daySlots.length; i++) {
            for (let j = i + 1; j < daySlots.length; j++) {
              let s1 = daySlots[i];
              let s2 = daySlots[j];
              if (s1.periodIndex === s2.periodIndex) continue;
              if (s1.groupId && s2.groupId && s1.groupId === s2.groupId) continue;
              const isS1Kg = isKindergartenRoom(s1.room);
              const isS2Kg = isKindergartenRoom(s2.room);
              if (isS1Kg !== isS2Kg && s1.startTime && s1.endTime && s2.startTime && s2.endTime) {
                if (isTimeOverlapping(s1.startTime, s1.endTime, s2.startTime, s2.endTime)) {
                  conflicts.push({
                    type: 'teacher',
                    title: `ครูชน: ครู${s1.teacher}`,
                    desc: `สอนซ้ำซ้อนข้ามระดับชั้นในวัน${s1.day} (${s1.room} [${s1.startTime}-${s1.endTime}] ชนกับ ${s2.room} [${s2.startTime}-${s2.endTime}])`,
                    targetType: 'teacher',
                    targetVal: s1.teacher
                  });
                }
              }
            }
          }
        }
      }

      // 2. ตรวจห้องชนกัน (Room Conflicts)
      let roomSlots = {};
      schedule.forEach(slot => {
        let key = `${slot.room}|${slot.day}|${slot.periodIndex}`;
        if (!roomSlots[key]) roomSlots[key] = [];
        roomSlots[key].push(slot);
      });

      for (let key in roomSlots) {
        let slots = roomSlots[key];
        if (slots.length > 1) {
          let groupIds = [...new Set(slots.map(s => s.groupId).filter(g => g !== ""))];
          let allSameGroup = groupIds.length === 1 && slots.every(s => s.groupId === groupIds[0]);
          let distinctSubjects = [...new Set(slots.map(s => s.subject))];
          // อนุญาตให้อยู่ห้องเดียวกันได้เฉพาะ Co-teaching (วิชาเดียวกัน กลุ่มเดียวกัน)
          if (!allSameGroup || distinctSubjects.length > 1) {
            let sample = slots[0];
            let teachers = [...new Set(slots.map(s => s.teacher))].join(', ');
            let subjects = distinctSubjects.join(' / ');
            conflicts.push({
              type: 'room',
              title: `ห้องชน: ห้อง ${sample.room}`,
              desc: `มีวิชาทับซ้อนในวัน${sample.day} คาบที่ ${sample.periodName || sample.periodIndex} (${subjects} โดย ครู${teachers})`,
              targetType: 'room',
              targetVal: sample.room
            });
          }
        }
      }

      // 3. ตรวจสอบการจัดคาบครบ/ขาด/เกิน (Allocation Conflicts)
      if (serverData && serverData.workload) {
        serverData.workload.forEach(task => {
          let assigned = getAssignedPeriodsCount(task);
          if (assigned < task.periods) {
            conflicts.push({
              type: 'workload',
              title: `จัดไม่ครบ: ${task.subjectCode} ${task.subject}`,
              desc: `ห้อง ${task.room} (ครู${task.teacher}) จัดแล้ว ${assigned}/${task.periods} คาบ (ขาดอีก ${task.periods - assigned} คาบ)`,
              targetType: 'room',
              targetVal: task.room
            });
          } else if (assigned > task.periods) {
            conflicts.push({
              type: 'workload',
              title: `จัดเกิน: ${task.subjectCode} ${task.subject}`,
              desc: `ห้อง ${task.room} (ครู${task.teacher}) จัดแล้ว ${assigned}/${task.periods} คาบ (เกินมา ${assigned - task.periods} คาบ)`,
              targetType: 'room',
              targetVal: task.room
            });
          }
        });
      }

      let body = document.getElementById('auditModalBody');
      let badge = document.getElementById('auditBadgeSummary');

      if (conflicts.length === 0) {
        if (badge) {
          badge.textContent = '0 ข้อขัดแย้ง';
          badge.style.background = '#dcfce7';
          badge.style.color = '#166534';
        }
        if (body) {
          body.innerHTML = `
            <div style="text-align: center; padding: 30px 15px;">
              <div style="font-size: 48px; color: #16a34a; margin-bottom: 12px;"><i class="fa-solid fa-circle-check"></i></div>
              <h4 style="margin: 0; font-size: 16px; color: #15803d;">ยอดเยี่ยม! ไม่พบข้อขัดแย้งในตารางสอน</h4>
              <p style="margin: 8px 0 0 0; color: #64748b; font-size: 13px; line-height: 1.6;">
                ครูทุกคนไม่มีตารางสอนซ้ำซ้อนในคาบเดียวกัน<br>
                ห้องเรียนทุกห้องไม่มีวิชาทับซ้อนกัน<br>
                ทุกวิชาได้รับการจัดลงตารางครบถ้วน 100%
              </p>
            </div>
          `;
        }
        showToast('สมบูรณ์แบบ', 'ตรวจสอบครบทุกห้องและครูทุกคน: ไม่พบวิชาชนกัน (0 ข้อขัดแย้ง)', 'success', 4500);
      } else {
        if (badge) {
          badge.textContent = `พบ ${conflicts.length} ข้อขัดแย้ง`;
          badge.style.background = '#fee2e2';
          badge.style.color = '#991b1b';
        }
        let html = `<div style="margin-bottom: 10px; color: #b91c1c; font-weight: bold;">พบรายการที่ต้องตรวจสอบ ${conflicts.length} รายการ:</div>`;
        conflicts.forEach(c => {
          let icon = c.type === 'teacher' ? '<i class="fa-solid fa-user-xmark" style="color:#ef4444;"></i>' : (c.type === 'room' ? '<i class="fa-solid fa-door-closed" style="color:#f97316;"></i>' : '<i class="fa-solid fa-triangle-exclamation" style="color:#eab308;"></i>');
          html += `
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-weight: bold; color: #991b1b; font-size: 12.5px;">${icon} ${c.title}</div>
                <div style="color: #475569; font-size: 11.5px; margin-top: 2px;">${c.desc}</div>
              </div>
              <button type="button" style="background: white; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer; color: #1e293b; white-space: nowrap; margin-left: 8px; font-weight: 600;" onclick="viewConflictDetail('${c.targetType}', '${escapeJsArg(c.targetVal)}')">
                ดูตาราง
              </button>
            </div>
          `;
        });
        if (body) body.innerHTML = html;
        showToast('ตรวจพบข้อขัดแย้ง', `พบ ${conflicts.length} ข้อขัดแย้งในตาราง กรุณาตรวจสอบรายละเอียด`, 'warning', 4500);
      }

      openAuditModal();
    }

    //  ระบบกรองแท็บวิชาในแถบซ้าย (ทั้งหมด / ยังไม่ครบ / ครบแล้ว)
    function setWorkloadFilter(filterMode) {
      currentWorkloadFilter = filterMode;
      var tabAll = document.getElementById('tabAll');
      var tabIncomp = document.getElementById('tabIncomplete');
      var tabComp = document.getElementById('tabComplete');
      if (tabAll) tabAll.classList.toggle('active', filterMode === 'all');
      if (tabIncomp) tabIncomp.classList.toggle('active', filterMode === 'incomplete');
      if (tabComp) tabComp.classList.toggle('active', filterMode === 'complete');
      renderWorkloadList();
    }

    //  ระบบกรองแท็บระดับชั้นสำหรับวิชาที่ต้องจัดสอน (ทั้งหมด / ปฐมวัย / ประถม / มัธยม)
    function setSidebarLevelFilter(lvl) {
      currentSidebarLevelFilter = lvl;
      var buttons = [
        { id: 'sidebarLevelAll', level: 'all' },
        { id: 'sidebarLevelKg', level: 'kindergarten' },
        { id: 'sidebarLevelPrimary', level: 'primary' },
        { id: 'sidebarLevelSecondary', level: 'secondary' }
      ];
      buttons.forEach(function(b) {
        var el = document.getElementById(b.id);
        if (el) {
          el.classList.toggle('active', b.level === lvl);
        }
      });
      renderWorkloadList();
    }

    //  ยุบ/ขยายกลุ่มระดับชั้นในรายการวิชาที่ต้องจัดสอน
    function toggleLevelCollapse(lvlKey) {
      collapsedLevels[lvlKey] = !collapsedLevels[lvlKey];
      var bodyEl = document.getElementById('level_body_' + lvlKey);
      var iconEl = document.getElementById('collapse_icon_' + lvlKey);
      if (bodyEl) {
        bodyEl.style.display = collapsedLevels[lvlKey] ? 'none' : 'block';
      }
      if (iconEl) {
        if (collapsedLevels[lvlKey]) {
          iconEl.classList.remove('fa-chevron-down');
          iconEl.classList.add('fa-chevron-right');
        } else {
          iconEl.classList.remove('fa-chevron-right');
          iconEl.classList.add('fa-chevron-down');
        }
      }
    }

    //  ระบบไฟนำทางตอนลากวาง (Smart Drop Highlight & Visual Conflict Guide)
    function highlightValidDropZones(id, source, oldDay, oldPeriodIndex) {
      clearDropZoneHighlights();
      if (!serverData || !serverData.workload) return;
      var task = serverData.workload.find(w => w.id === parseInt(id));
      if (!task) return;

      var currentViewType = document.getElementById('reportType') ? document.getElementById('reportType').value : 'room';
      var filterValue = document.getElementById('reportFilter') ? document.getElementById('reportFilter').value : '';

      var groupId = task.groupId || "";
      var allMovingOldSlots = [];
      var isConsecutive = (task.consecutive > 1);

      if (source === 'TABLE') {
        var oldP = parseInt(oldPeriodIndex);
        var clickedSlot = schedule.find(s => s.day === oldDay && s.periodIndex === oldP && s.subject === task.subject && (task.subjectCode ? s.subjectCode === task.subjectCode : true) && (s.room === filterValue || s.teacher === filterValue));
        if (clickedSlot && clickedSlot.groupId && clickedSlot.groupId !== "") {
          groupId = clickedSlot.groupId;
        }

        var partnerSlots = schedule.filter(s => s.day === oldDay && Math.abs(s.periodIndex - oldP) === 1 && ((groupId !== "" && s.groupId === groupId) || (s.subject === task.subject && (task.subjectCode ? s.subjectCode === task.subjectCode : true) && s.room === task.room && s.teacher === task.teacher)));
        allMovingOldSlots = schedule.filter(s => s.day === oldDay && (s.periodIndex === oldP || partnerSlots.some(pt => pt.periodIndex === s.periodIndex)) && ((groupId !== "" && s.groupId === groupId) || (s.subject === task.subject && (task.subjectCode ? s.subjectCode === task.subjectCode : true) && s.room === task.room && s.teacher === task.teacher)));
        if (partnerSlots.length > 0) isConsecutive = true;
      }

      var moveItems = [];
      if (groupId !== "") {
        moveItems = serverData.workload.filter(w => w.groupId === groupId);
      } else {
        moveItems = [task];
      }

      var checkItems = (source === 'TABLE' && allMovingOldSlots.length > 0) ? allMovingOldSlots : moveItems;
      var scheduleWithoutMoving = (source === 'TABLE') ? schedule.filter(s => !allMovingOldSlots.includes(s)) : schedule;

      var dropCells = document.querySelectorAll('#timetableDisplay td[ondrop]');
      if (source !== 'TABLE') {
        var isOverQuota = moveItems.some(t => (t.periods - getAssignedPeriodsCount(t)) < (isConsecutive ? 2 : 1));
        if (isOverQuota) {
          dropCells.forEach(cell => cell.classList.add('slot-cannot-drop'));
          return;
        }
      }
      dropCells.forEach(cell => {
        var ondropAttr = cell.getAttribute('ondrop') || '';
        var match = ondropAttr.match(/dropOnTable\s*\(\s*event\s*,\s*['"]([^'"]+)['"]\s*,\s*(\d+)/);
        if (!match) return;
        var targetDay = match[1];
        var targetPeriodIndex = parseInt(match[2]);

        // ตรวจสอบมุมมองรายงานว่าตรงกับห้อง/ครูที่เลือกหรือไม่
        if (currentViewType === 'room' && !checkItems.some(t => t.room === filterValue)) {
          cell.classList.add('slot-cannot-drop');
          return;
        }
        if (currentViewType === 'teacher' && !checkItems.some(t => t.teacher === filterValue)) {
          cell.classList.add('slot-cannot-drop');
          return;
        }

        // ตรวจสอบว่าคาบเป้าหมายเป็นคาบสอนหรือไม่
        var activeCfg = getActivePeriodsConfig(
          currentViewType === 'room' ? filterValue : null,
          currentViewType === 'teacher' ? filterValue : null
        );
        var p0Cfg = (activeCfg || []).find(p => p.index === targetPeriodIndex);
        if (!p0Cfg || !p0Cfg.isTeaching) {
          cell.classList.add('slot-cannot-drop');
          return;
        }

        var p1Cfg = isConsecutive ? (activeCfg || []).find(p => p.index === targetPeriodIndex + 1) : null;
        if (isConsecutive && (!p1Cfg || !p1Cfg.isTeaching)) {
          cell.classList.add('slot-cannot-drop');
          return;
        }

        // ตรวจสอบการชนของห้องและครูในคาบเป้าหมาย (ยกเว้นบล็อกที่กำลังลาก)
        var blockingP0 = scheduleWithoutMoving.some(s => {
          if (s.day !== targetDay) return false;
          return checkItems.some(t => {
            if (s.room === t.room) return s.periodIndex === targetPeriodIndex;
            if (s.teacher === t.teacher) {
              const isSlotKg = isKindergartenRoom(s.room);
              const isTargetKg = isKindergartenRoom(t.room);
              if (isSlotKg === isTargetKg) return s.periodIndex === targetPeriodIndex;
              if (s.startTime && s.endTime && p0Cfg.startTime && p0Cfg.endTime) {
                return isTimeOverlapping(s.startTime, s.endTime, p0Cfg.startTime, p0Cfg.endTime);
              }
              return s.periodIndex === targetPeriodIndex;
            }
            return false;
          });
        });
        var blockingP1 = (isConsecutive && p1Cfg) ? scheduleWithoutMoving.some(s => {
          if (s.day !== targetDay) return false;
          return checkItems.some(t => {
            if (s.room === t.room) return s.periodIndex === (targetPeriodIndex + 1);
            if (s.teacher === t.teacher) {
              const isSlotKg = isKindergartenRoom(s.room);
              const isTargetKg = isKindergartenRoom(t.room);
              if (isSlotKg === isTargetKg) return s.periodIndex === (targetPeriodIndex + 1);
              if (s.startTime && s.endTime && p1Cfg.startTime && p1Cfg.endTime) {
                return isTimeOverlapping(s.startTime, s.endTime, p1Cfg.startTime, p1Cfg.endTime);
              }
              return s.periodIndex === (targetPeriodIndex + 1);
            }
            return false;
          });
        }) : false;

        if (blockingP0 || blockingP1) {
          cell.classList.add('slot-cannot-drop');
        } else {
          cell.classList.add('slot-can-drop');
        }
      });
    }

    function clearDropZoneHighlights() {
      var dropCells = document.querySelectorAll('#timetableDisplay td');
      dropCells.forEach(cell => {
        cell.classList.remove('slot-can-drop');
        cell.classList.remove('slot-cannot-drop');
      });
    }

    //  ระบบป้องกัน XSS และ Sanitization
    function escapeHtml(text) {
      if (text === null || text === undefined) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    //  Escape String สำหรับส่งเข้า inline JavaScript handler ป้องกัน SyntaxError จากเครื่องหมายคำพูด (')
    function escapeJsArg(text) {
      if (text === null || text === undefined) return '';
      return String(text)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;');
    }

    //  ระบบ Normalize ชื่อครูผู้สอนเพื่อการเปรียบเทียบข้ามโมดูลอย่างแม่นยำ 100%
    function normalizeTeacher(str) {
      if (!str) return '';
      return String(str)
        .replace(/^(ครู|อาจารย์|teacher|mr\.|ms\.|mrs\.|miss)\s*/i, '')
        .replace(/[^a-zA-Z0-9\u0E00-\u0E7F]/g, '')
        .trim()
        .toLowerCase();
    }

    //  Smart Real-time Multi-Device Synchronization Engine
    let lastBackgroundSyncTime = Date.now();
    const REALTIME_SYNC_COOLDOWN_MS = 45000;

    function triggerRealtimeBackgroundSync(force = false) {
      if (currentDragData || isRestoringInitialData) return;
      const modalActive = document.querySelector('.custom-modal-backdrop.is-active, .modal.show, #settingsModal[style*="display: block"]');
      if (modalActive) return;

      const now = Date.now();
      if (!force && (now - lastBackgroundSyncTime < REALTIME_SYNC_COOLDOWN_MS)) return;
      lastBackgroundSyncTime = now;

      refreshDataFromServer(false, true);
    }

    function toggleSchedulePalette() {
      const layout = document.getElementById('scheduleMainLayout');
      const sidebar = document.getElementById('schedulePaletteSidebar');
      const btn = document.getElementById('btnToggleSchedulePalette');
      if (!layout || !sidebar) return;
      const willOpen = layout.classList.contains('palette-collapsed');
      layout.classList.toggle('palette-collapsed', !willOpen);
      sidebar.classList.toggle('palette-collapsed', !willOpen);
      if (btn) btn.classList.toggle('sita-btn-primary', willOpen);
    }

    function syncCurriculumIntoSchedule() {
      if (typeof google === 'undefined' || !google.script) return;
      showStatus('กำลังดึงรายวิชาจากหลักสูตรกลาง...');
      google.script.run
        .withSuccessHandler(function(r) {
          const added = (r && r.addedCount) || 0;
          const kept = (r && r.keptCount) || 0;
          const rooms = (r && r.roomsCount) || 0;
          showToast('ซิงค์หลักสูตรสำเร็จ', `เพิ่มใหม่ ${added} รายวิชา • คงเดิม ${kept} รายวิชา (${rooms} ห้อง)`, 'success', 4500);
          refreshDataFromServer(false, true);
        })
        .withFailureHandler(function(err) {
          showToast('ข้อผิดพลาด', 'ดึงรายวิชาจากหลักสูตรไม่สำเร็จ: ' + (err && err.message ? err.message : err), 'error', 5000);
        })
        .syncWorkloadsFromCurriculum();
    }

    function refreshDataFromServer(shouldClearSchedule, isSilent = false) {
      isRestoringInitialData = true;
      google.script.run
        .withSuccessHandler(data => {
          if (data && data.workload) {
            data.workload.forEach(s => {
              if (s.room) s.room = String(s.room).replace(/\s*\(CEC\)/gi, '').trim();
            });
          }
          if (data && data.externalEntities && Array.isArray(data.externalEntities.rooms)) {
            data.externalEntities.rooms = data.externalEntities.rooms.map(r => String(r || '').replace(/\s*\(CEC\)/gi, '').trim());
          }
          if (data && data.savedSchedule) {
            data.savedSchedule.forEach(s => {
              if (s.room) s.room = String(s.room).replace(/\s*\(CEC\)/gi, '').trim();
            });
          }
          serverData = data; 
          if (data && data.homeroomTeachers) {
            homeroomTeachersMap = Object.assign({}, homeroomTeachersMap, data.homeroomTeachers);
          } 
          if (data && data.workload && data.periodsConfig) {
            try {
              localStorage.setItem('school_server_data_cache', JSON.stringify(data));
            } catch (e) {
              console.warn('Failed to cache serverData:', e);
            }
          }
          if (data && data.externalEntities) {
            initExternalEntities(data.externalEntities);
          }
          if (data && data.currentAcademicYear) {
            const yrEl = document.getElementById('academicYear');
            const centralY = parseInt(data.currentAcademicYear, 10);
            let years = [];
            if (yrEl && !isNaN(centralY)) {
              years = [centralY + 1, centralY, centralY - 1, centralY - 2].map(String);
              yrEl.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
            }
            const curY = localStorage.getItem('school_academic_year');
            const chosenY = (curY && curY !== '2571' && (!years.length || years.includes(curY)))
              ? curY
              : String(data.currentAcademicYear);
            localStorage.setItem('school_academic_year', chosenY);
            if (yrEl) yrEl.value = chosenY;
          }
          if (data && data.currentAcademicTerm) {
            const curT = localStorage.getItem('school_academic_term');
            if (!curT || curT !== data.currentAcademicTerm) {
              localStorage.setItem('school_academic_term', data.currentAcademicTerm);
              const semEl = document.getElementById('academicSemester');
              if (semEl) semEl.value = data.currentAcademicTerm;
            }
          }
          if (shouldClearSchedule) {
            schedule = [];
            localStorage.removeItem('school_timetable_cache');
          } else if (data && Array.isArray(data.savedSchedule)) {
            //  Auto-Restore: กู้คืนตารางเรียนล่าสุดจากฐานข้อมูลตารางสอน อัตโนมัติเมื่อเปิดจากเครื่องอื่นหรือล้างแคช
            // Central Database Authority: ให้ข้อมูลจากฐานข้อมูล ฐานข้อมูลกลาง เป็นหลักเสมอ ป้องกันเครื่องอื่นติดแคชเก่า
            const serverSched = data.savedSchedule;
            const isDifferent = JSON.stringify(schedule) !== JSON.stringify(serverSched);
            if (isDifferent) {
              schedule = serverSched;
              saveStateToLocal(false);
              if (serverSched.length > 0) {
                showToast('กู้คืนตารางสำเร็จ', ` โหลดตารางเรียนล่าสุดจากชีตเรียบร้อยแล้ว (${schedule.length} คาบ)`, 'info', 4000);
              }
            }
          }

          //  Auto-Place Locked Subjects: วิชาไหนที่ล็อคไว้ในฐานข้อมูลตารางสอน ให้ใส่ในตารางทันทีอัตโนมัติ 100%
          if (!shouldClearSchedule && data && data.workload && data.periodsConfig) {
            applyLockedTasksToSchedule(data.workload, data.periodsConfig);
          }

          renderWorkloadList(); 
          updateFilterOptions(); 
          renderTableDisplay();
          isRestoringInitialData = false;
          if (!isSilent) {
            if (schedule.length > 0) showStatus('โหลดและกู้คืนตารางเดิมสำเร็จ!');
            else showStatus('โหลดข้อมูลสำเร็จ!');
          }
        })
        .withFailureHandler(err => {
          isRestoringInitialData = false;
          if (!isSilent) {
            showStatus('โหลดข้อมูลไม่สำเร็จ: ' + err.message);
            showToast('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลจากเซิร์ฟเวอร์: ' + err.message, 'error', 5500);
          }
        })
        .loadSpreadsheetData();
    }

    function getAssignedPeriodsCount(task) {
      const tCode = task.subjectCode || "";
      return schedule.filter(s => (s.subjectCode || "") === tCode && s.subject === task.subject && s.teacher === task.teacher && s.room === task.room).length;
    }

    //  ระบบจัดการวันและคาบแบบหลายวัน (Multi-Day & Multi-Period Fixed Engine)
    function expandPeriodRange(str) {
      if (str === undefined || str === null) return [];
      const s = String(str).trim();
      if (s === "") return [];
      // รองรับตัวคั่นหลากหลายรูปแบบ: จุลภาค (,), บวก (+), ทับ (/), เครื่องหมายและ (&), ช่องว่าง ( )
      const sanitized = s.replace(/\s*-\s*/g, '-');
      const parts = sanitized.split(/[,+/&\s]+/).map(p => p.trim()).filter(Boolean);
      let results = [];
      parts.forEach(part => {
        if (part.includes('-')) {
          const [startStr, endStr] = part.split('-').map(x => x.trim());
          const start = parseInt(startStr);
          const end = parseInt(endStr);
          if (!isNaN(start) && !isNaN(end) && start <= end) {
            for (let i = start; i <= end; i++) results.push(i);
          } else if (!isNaN(start)) {
            results.push(start);
          }
        } else {
          const num = parseInt(part);
          if (!isNaN(num)) results.push(num);
        }
      });
      return [...new Set(results)].sort((a, b) => a - b);
    }

    //  ระบบจับคู่เลขคาบอัจฉริยะ (Smart Period Resolution Engine)
    // จับคู่เลขคาบที่ครูระบุ (เช่น 6, 7, "6-7") เข้ากับแถวหรือคาบสอนจริงในตาราง (เช่น คาบ 6, คาบ 7) โดยอัตโนมัติ ไม่สับสนกับช่วงกิจกรรมหรือพักกลางวัน
    function resolvePeriodConfig(pVal, periodsConfig) {
      if (!periodsConfig || !Array.isArray(periodsConfig) || periodsConfig.length === 0) return null;
      if (pVal === undefined || pVal === null || pVal === "") return null;
      const pStr = String(pVal).trim();
      const digitsOnly = pStr.replace(/\D/g, '');
      const pNum = digitsOnly !== "" ? parseInt(digitsOnly) : NaN;

      // 1. ลองค้นหาด้วยชื่อเต็มก่อน (Exact match periodName หรือ rawName เช่น "คาบ 6", "พักกลางวัน")
      let found = periodsConfig.find(p => p.periodName === pStr || (p.rawName && p.rawName === pStr));
      if (found) return found;

      // 2. หากมีตัวเลขระบุ (เช่น 6, 7 หรือ "คาบ 6", "คาบ 7")
      if (!isNaN(pNum)) {
        // 2.1 ค้นหาในคาบสอนจริง (isTeaching) ที่มีเลขคาบตรงกันในชื่อ เช่น "คาบ 6" -> 6
        found = periodsConfig.find(p => p.isTeaching && (
          p.periodName === `คาบ ${pNum}` ||
          p.periodName === `คาบที่ ${pNum}` ||
          p.periodName === `คาบ${pNum}` ||
          parseInt((p.periodName || '').replace(/\D/g, '')) === pNum
        ));
        if (found) return found;

        // 2.2 หากไม่มีใน teaching period ให้ลองหาในทุกคาบที่มีเลขคาบตรงกันในชื่อ (เช่น คาบ 0 หรือ กิจกรรม)
        found = periodsConfig.find(p => parseInt((p.periodName || '').replace(/\D/g, '')) === pNum);
        if (found) return found;

        // 2.3 หากไม่เจอด้วยชื่อ ให้เทียบกับ index ตรงๆ ที่เป็นคาบสอน (isTeaching)
        found = periodsConfig.find(p => p.index === pNum && p.isTeaching);
        if (found) return found;

        // 2.4 ท้ายสุด เทียบกับ index ใดๆ
        found = periodsConfig.find(p => p.index === pNum);
        if (found) return found;
      }

      return null;
    }

    function parseFixedSlots(task, periodsConfig) {
      if (!task || !task.fixedDay || task.fixedPeriod == null || task.fixedPeriod === "") return [];
      const dayStr = String(task.fixedDay).trim();
      const periodStr = String(task.fixedPeriod).trim();
      if (!dayStr || !periodStr) return [];

      let slots = [];
      const configs = periodsConfig || (typeof serverData !== 'undefined' && serverData ? serverData.periodsConfig : []) || [];

      if (dayStr.includes(':')) {
        const fullStr = dayStr;
        const pairs = fullStr.split('|').map(p => p.trim()).filter(Boolean);
        pairs.forEach(pair => {
          const [d, pSpec] = pair.split(':').map(x => x.trim());
          if (d && pSpec) {
            const pNums = expandPeriodRange(pSpec);
            pNums.forEach(pNum => {
              const pConfig = resolvePeriodConfig(pNum, configs);
              slots.push({
                day: d,
                periodIndex: pConfig ? pConfig.index : pNum,
                periodName: pConfig ? pConfig.periodName : `คาบ ${pNum}`,
                task: task
              });
            });
          }
        });
      } else {
        const days = dayStr.split(',').map(d => d.trim()).filter(Boolean);
        let periodChunks = [];
        if (periodStr.includes('|')) {
          periodChunks = periodStr.split('|').map(s => s.trim()).filter(Boolean);
        } else if (days.length > 1 && periodStr.includes(',')) {
          const commaChunks = periodStr.split(',').map(s => s.trim()).filter(Boolean);
          if (commaChunks.length === days.length) {
            periodChunks = commaChunks;
          } else {
            periodChunks = [periodStr];
          }
        } else {
          periodChunks = [periodStr];
        }

        if (days.length === 1) {
          const d = days[0];
          let pNums = expandPeriodRange(periodStr);
          if (pNums.length === 1 && (task.consecutive || 1) > 1) {
            const startP = !isNaN(Number(task.fixedPeriod)) ? Number(task.fixedPeriod) : pNums[0];
            const numSlots = Math.min(task.consecutive || 1, task.periods);
            pNums = [];
            for (let c = 0; c < numSlots; c++) {
              pNums.push(typeof task.fixedPeriod === 'number' ? (task.fixedPeriod + c) : (startP + c));
            }
          }
          pNums.forEach(pNum => {
            const pConfig = resolvePeriodConfig(pNum, configs);
            slots.push({
              day: d,
              periodIndex: pConfig ? pConfig.index : pNum,
              periodName: pConfig ? pConfig.periodName : `คาบ ${pNum}`,
              task: task
            });
          });
        } else {
          days.forEach((d, idx) => {
            const pChunk = periodChunks[idx] || periodChunks[0] || "";
            let pNums = expandPeriodRange(pChunk);
            if (pNums.length === 0 && !isNaN(Number(task.fixedPeriod))) {
              pNums = [Number(task.fixedPeriod)];
            }
            pNums.forEach(pNum => {
              const pConfig = resolvePeriodConfig(pNum, configs);
              slots.push({
                day: d,
                periodIndex: pConfig ? pConfig.index : pNum,
                periodName: pConfig ? pConfig.periodName : `คาบ ${pNum}`,
                task: task
              });
            });
          });
        }
      }

      return slots;
    }

    function formatFixedSlotsText(task, periodsConfig) {
      if (!task || !task.fixedDay || task.fixedPeriod == null || task.fixedPeriod === "") return "";
      const configs = periodsConfig || (typeof serverData !== 'undefined' && serverData ? serverData.periodsConfig : []) || [];
      const slots = parseFixedSlots(task, configs);
      if (slots.length === 0) {
        return `ล็อค: ${task.fixedDay} คาบ ${task.fixedPeriod}`;
      }
      const byDay = {};
      slots.forEach(s => {
        if (!byDay[s.day]) byDay[s.day] = [];
        const pLabel = (s.periodName || '').replace(/\D/g, '') || String(s.periodIndex);
        if (!byDay[s.day].includes(pLabel)) byDay[s.day].push(pLabel);
      });
      const parts = Object.keys(byDay).map(day => {
        const pList = byDay[day];
        const pNums = pList.map(x => parseInt(x)).filter(x => !isNaN(x)).sort((a, b) => a - b);
        let pText = "";
        if (pNums.length === pList.length && pNums.length === 2 && pNums[1] - pNums[0] === 1) {
          pText = `${pNums[0]}-${pNums[1]}`;
        } else {
          pText = pList.join(',');
        }
        return `${day} (คาบ ${pText})`;
      });
      return `ล็อค: ${parts.join(', ')}`;
    }

    //  ระบบดึงและลงวิชาที่ล็อคไว้ลงในตารางทันทีอัตโนมัติ (Instant Auto-Placement Engine for Locked Subjects)
    // วิชาไหนที่ระบุ fixedDay และ fixedPeriod ในฐานข้อมูลตารางสอน จะถูกดึงและวางลงในตารางทันทีอัตโนมัติ 100% พร้อมล็อคตำแหน่ง (isLocked: true)
    function applyLockedTasksToSchedule(workload, periodsConfig) {
      if (!workload || !periodsConfig) return 0;
      const configs = periodsConfig;
      const lockedTasks = workload.filter(t => t.fixedDay && t.fixedPeriod != null && t.fixedPeriod !== '');
      if (lockedTasks.length === 0) return 0;

      let appliedCount = 0;
      lockedTasks.forEach(task => {
        const fixedSlots = parseFixedSlots(task, configs);
        
        // 1. ลบ slot ตกค้างเดิมของวิชา/ครู/ห้องนี้ที่ไม่อยู่ใน fixedSlots ใหม่ออก (กรณีผู้ใช้แก้ fixedDay/fixedPeriod ในฐานข้อมูล)
        schedule = schedule.filter(s => {
          let isSameTask = (s.room === task.room && s.subject === task.subject && normalizeTeacher(s.teacher) === normalizeTeacher(task.teacher));
          if (isSameTask) {
            let isAtValidFixedSlot = fixedSlots.some(fs => fs.day === s.day && fs.periodIndex === s.periodIndex);
            if (!isAtValidFixedSlot) return false;
          }
          return true;
        });

        // 2. ใส่หรืออัปเดต slot ประจำแต่ละ fixedSlot
        fixedSlots.forEach(fs => {
          const pConfig = configs.find(p => p.index === fs.periodIndex);
          if (pConfig && pConfig.isTeaching) {
            let existing = schedule.find(s => 
              s.day === fs.day && s.periodIndex === fs.periodIndex &&
              s.room === task.room && normalizeTeacher(s.teacher) === normalizeTeacher(task.teacher) &&
              s.subject === task.subject
            );
            if (existing) {
              existing.isLocked = true;
              existing.teacher = task.teacher;
              existing.groupId = task.groupId || existing.groupId || '';
              existing.periodName = pConfig.periodName;
              existing.startTime = pConfig.startTime || existing.startTime || (pConfig.time ? pConfig.time.split('-')[0].trim() : '');
              existing.endTime = pConfig.endTime || existing.endTime || (pConfig.time ? pConfig.time.split('-')[1].trim() : '');
              appliedCount++;
            } else {
              // เคลียร์วิชาอื่นที่ไม่ได้ล็อค (isLocked === false) ที่อาจติดค้างชนกับครูคนนี้หรือห้องนี้
              schedule = schedule.filter(s => {
                if (s.day === fs.day && s.periodIndex === fs.periodIndex && !s.isLocked) {
                  if (normalizeTeacher(s.teacher) === normalizeTeacher(task.teacher) && s.room !== task.room && !(s.groupId && task.groupId && s.groupId === task.groupId)) return false;
                  if (s.room === task.room && s.subject !== task.subject) return false;
                }
                return true;
              });

              schedule.push({
                day: fs.day,
                periodIndex: fs.periodIndex,
                periodName: pConfig.periodName,
                startTime: pConfig.startTime || (pConfig.time ? pConfig.time.split('-')[0].trim() : ''),
                endTime: pConfig.endTime || (pConfig.time ? pConfig.time.split('-')[1].trim() : ''),
                room: task.room,
                subjectCode: task.subjectCode || '',
                subject: task.subject,
                teacher: task.teacher,
                isTeaching: true,
                isLocked: true,
                groupId: task.groupId || ''
              });
              appliedCount++;
            }
          }
        });
      });

      saveStateToLocal();
      return appliedCount;
    }

    function applyAndNotifyLockedTasks() {
      if (!serverData || !serverData.workload || !serverData.periodsConfig) {
        showToast('แจ้งเตือน', 'ยังไม่มีข้อมูลภาระงานจากเซิร์ฟเวอร์', 'warning', 3000);
        return;
      }
      saveUndoSnapshot();
      let count = applyLockedTasksToSchedule(serverData.workload, serverData.periodsConfig);
      renderTableDisplay();
      renderWorkloadList();
      showToast('ลงคาบล็อคสำเร็จ', `นำวิชาที่ล็อคในฐานข้อมูลตารางสอน ลงตารางเรียบร้อยแล้ว (${count} คาบ)`, 'success', 4000);
      showStatus(`ลงคาบล็อคเรียบร้อย (${count} คาบ)`);
    }

    function addFixedSlotRow(dayVal, periodVal) {
      const container = document.getElementById('modalFixedSlotsContainer');
      if (!container) return;
      const day = dayVal || "";
      const period = (periodVal !== undefined && periodVal !== null) ? String(periodVal) : "";

      const row = document.createElement('div');
      row.className = 'fixed-slot-row';
      row.style.cssText = 'display: flex; gap: 8px; align-items: center; background: white; padding: 6px 8px; border-radius: 6px; border: 1px solid #e2e8f0;';
      row.innerHTML = `
        <div style="flex: 1.2;">
          <select class="fixed-slot-day" onchange="syncFixedSlotRowsToLegacyInputs()" style="width: 100%; font-size: 12px; padding: 5px; border-radius: 4px; border: 1px solid #cbd5e1;">
            <option value="">-- เลือกวัน --</option>
            <option value="จันทร์" ${day === 'จันทร์' ? 'selected' : ''}>จันทร์</option>
            <option value="อังคาร" ${day === 'อังคาร' ? 'selected' : ''}>อังคาร</option>
            <option value="พุธ" ${day === 'พุธ' ? 'selected' : ''}>พุธ</option>
            <option value="พฤหัสบดี" ${day === 'พฤหัสบดี' ? 'selected' : ''}>พฤหัสบดี</option>
            <option value="ศุกร์" ${day === 'ศุกร์' ? 'selected' : ''}>ศุกร์</option>
          </select>
        </div>
        <div style="flex: 2;">
          <input type="text" class="fixed-slot-period" value="${escapeHtml(period)}" placeholder="ระบุคาบ เช่น 1 หรือ 1-2 หรือ 1, 4" oninput="syncFixedSlotRowsToLegacyInputs()" style="width: 100%; font-size: 12px; padding: 5px; border-radius: 4px; border: 1px solid #cbd5e1;">
        </div>
        <button type="button" class="btn-remove-fixed-slot" onclick="removeFixedSlotRow(this)" title="ลบวันสอนนี้" style="background: #fee2e2; border: 1px solid #fca5a5; color: #dc2626; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 11px;">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      syncFixedSlotRowsToLegacyInputs();
    }

    function removeFixedSlotRow(btn) {
      const container = document.getElementById('modalFixedSlotsContainer');
      if (!container) return;
      const row = btn.closest('.fixed-slot-row');
      if (row) {
        if (container.querySelectorAll('.fixed-slot-row').length > 1) {
          row.remove();
        } else {
          const daySel = row.querySelector('.fixed-slot-day');
          const pInp = row.querySelector('.fixed-slot-period');
          if (daySel) daySel.value = "";
          if (pInp) pInp.value = "";
        }
      }
      syncFixedSlotRowsToLegacyInputs();
    }

    function populateFixedSlotRows(fixedDay, fixedPeriod) {
      const container = document.getElementById('modalFixedSlotsContainer');
      if (!container) return;
      container.innerHTML = "";

      const dayStr = String(fixedDay || '').trim();
      const periodStr = (fixedPeriod !== undefined && fixedPeriod !== null) ? String(fixedPeriod).trim() : "";

      if (!dayStr && !periodStr) {
        addFixedSlotRow("", "");
        return;
      }

      if (dayStr.includes(':')) {
        const pairs = dayStr.split('|').map(p => p.trim()).filter(Boolean);
        pairs.forEach(pair => {
          const [d, pSpec] = pair.split(':').map(x => x.trim());
          addFixedSlotRow(d, pSpec);
        });
      } else if (periodStr.includes('|')) {
        const days = dayStr.split(',').map(d => d.trim()).filter(Boolean);
        const pChunks = periodStr.split('|').map(p => p.trim()).filter(Boolean);
        days.forEach((d, idx) => {
          addFixedSlotRow(d, pChunks[idx] !== undefined ? pChunks[idx] : (pChunks[0] || ""));
        });
      } else {
        const days = dayStr.split(',').map(d => d.trim()).filter(Boolean);
        const pChunks = periodStr.includes(',') ? periodStr.split(',').map(p => p.trim()) : [periodStr];
        if (days.length === 0) {
          addFixedSlotRow("", periodStr);
        } else {
          days.forEach((d, idx) => {
            const p = pChunks[idx] !== undefined ? pChunks[idx] : (pChunks[0] || "");
            addFixedSlotRow(d, p);
          });
        }
      }
    }

    function syncFixedSlotRowsToLegacyInputs() {
      const container = document.getElementById('modalFixedSlotsContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.fixed-slot-row');
      let days = [];
      let periods = [];
      rows.forEach(r => {
        const d = r.querySelector('.fixed-slot-day') ? r.querySelector('.fixed-slot-day').value.trim() : "";
        const p = r.querySelector('.fixed-slot-period') ? r.querySelector('.fixed-slot-period').value.trim() : "";
        if (d || p !== "") {
          days.push(d);
          periods.push(p);
        }
      });

      const legacyDay = document.getElementById('modalFixedDay');
      const legacyPeriod = document.getElementById('modalFixedPeriod');
      if (legacyDay) legacyDay.value = days[0] || "";
      if (legacyPeriod) {
        const firstP = periods[0] || "";
        legacyPeriod.value = (!isNaN(Number(firstP)) && firstP !== "") ? firstP : "";
      }
    }

    // -------------------------------------------------------------
    // Dynamic Multi-Subject Row Engine for Edit Modal
    // -------------------------------------------------------------
    function addEditSubjectRow(codeVal, nameVal) {
      const container = document.getElementById('editSubjectsContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'smart-row-item edit-subject-row';
      row.style.cssText = 'display: flex; gap: 8px; align-items: center; background: #ffffff; padding: 6px 10px; border-radius: 6px; border: 1px solid #cbd5e1; margin-bottom: 6px; transition: border-color 0.2s;';
      row.innerHTML = `
        <i class="fa-solid fa-book" style="color: #64748b; font-size: 13px;"></i>
        <input type="text" class="edit-subject-code-input" list="coursesDatalist" value="${escapeHtml(codeVal || '')}" placeholder="รหัสวิชา (เช่น ว21101, 00123)" oninput="onEditSubjectRowCodeInput(this)" style="width: 150px; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; border-right: 1px solid #e2e8f0; padding-right: 8px;">
        <input type="text" class="edit-subject-name-input" list="subjectNamesDatalist" value="${escapeHtml(nameVal || '')}" placeholder="ชื่อวิชา (เช่น วิทยาการคำนวณ 1) *" oninput="onEditSubjectRowNameInput(this)" style="flex: 1; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; padding-left: 8px;">
        <button type="button" class="btn-remove-row" onclick="removeEditSubjectRow(this)" title="ลบวิชานี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      syncLegacyEditSubjectInputs();
      updateEditGroupHelperBadge();
    }

    function removeEditSubjectRow(btn) {
      const container = document.getElementById('editSubjectsContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.edit-subject-row');
      const row = btn.closest('.edit-subject-row');
      if (rows.length > 1) {
        if (row) row.remove();
      } else if (row) {
        const codeInp = row.querySelector('.edit-subject-code-input');
        const nameInp = row.querySelector('.edit-subject-name-input');
        if (codeInp) codeInp.value = '';
        if (nameInp) nameInp.value = '';
      }
      syncLegacyEditSubjectInputs();
      updateEditGroupHelperBadge();
    }

    function getEditSubjectsList() {
      const container = document.getElementById('editSubjectsContainer');
      if (!container) {
        const c = document.getElementById('modalSubjectCode') ? document.getElementById('modalSubjectCode').value.trim() : '';
        const n = document.getElementById('modalSubject') ? document.getElementById('modalSubject').value.trim() : '';
        return (n || c) ? [{ subjectCode: c, subject: n }] : [];
      }
      const rows = container.querySelectorAll('.edit-subject-row');
      let list = [];
      rows.forEach(r => {
        const codeInp = r.querySelector('.edit-subject-code-input');
        const nameInp = r.querySelector('.edit-subject-name-input');
        const c = codeInp ? codeInp.value.trim() : '';
        const n = nameInp ? nameInp.value.trim() : '';
        if (n || c) list.push({ subjectCode: c, subject: n });
      });
      return list;
    }

    function syncLegacyEditSubjectInputs() {
      const subs = getEditSubjectsList();
      const codeInp = document.getElementById('modalSubjectCode');
      const nameInp = document.getElementById('modalSubject');
      if (codeInp && subs[0]) codeInp.value = subs[0].subjectCode || '';
      if (nameInp && subs[0]) nameInp.value = subs[0].subject || '';
    }

    function onEditSubjectRowCodeInput(input) {
      if (!input) return;
      const row = input.closest('.edit-subject-row');
      const nameInp = row ? row.querySelector('.edit-subject-name-input') : null;
      const codeVal = input.value.trim();
      if (codeVal && externalEntities && Array.isArray(externalEntities.courseCatalog)) {
        const found = externalEntities.courseCatalog.find(c => c.code && c.code.toLowerCase() === codeVal.toLowerCase());
        if (found && nameInp && !nameInp.value) nameInp.value = found.name;
      }
      syncLegacyEditSubjectInputs();
      updateEditGroupHelperBadge();
    }

    function onEditSubjectRowNameInput(input) {
      if (!input) return;
      const row = input.closest('.edit-subject-row');
      const codeInp = row ? row.querySelector('.edit-subject-code-input') : null;
      const nameVal = input.value.trim();
      if (nameVal && externalEntities && Array.isArray(externalEntities.courseCatalog)) {
        const found = externalEntities.courseCatalog.find(c => c.name && c.name.toLowerCase() === nameVal.toLowerCase());
        if (found && codeInp && !codeInp.value) codeInp.value = found.code;
      }
      syncLegacyEditSubjectInputs();
      updateEditGroupHelperBadge();
    }

    // -------------------------------------------------------------
    // Dynamic Multi-Teacher Row Engine for Edit Modal
    // -------------------------------------------------------------
    function addEditTeacherRow(val) {
      const container = document.getElementById('editTeachersContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'smart-row-item edit-teacher-row';
      row.innerHTML = `
        <i class="fa-solid fa-chalkboard-user" style="color: #64748b; font-size: 13px;"></i>
        <input type="text" class="edit-teacher-input" list="teachersDatalist" value="${escapeHtml(val || '')}" placeholder="พิมพ์ค้นหาด้วยชื่อ หรือ รหัสพนักงาน (เช่น SBS09, อังคณา)..." oninput="onEditTeacherInputChange(this)" onblur="onEditTeacherInputBlur(this)" style="flex: 1; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
        <span class="teacher-workload-badge edit-teacher-badge" style="display: none;">0 คาบ</span>
        <button type="button" class="btn-remove-row" onclick="removeEditTeacherRow(this)" title="ลบครูท่านนี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      const input = row.querySelector('.edit-teacher-input');
      if (val && input) onEditTeacherInputChange(input);
      updateEditGroupHelperBadge();
      checkEditLiveSlotConflicts();
    }

    function removeEditTeacherRow(btn) {
      const container = document.getElementById('editTeachersContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.edit-teacher-row');
      const row = btn.closest('.edit-teacher-row');
      if (rows.length > 1) {
        if (row) row.remove();
      } else if (row) {
        const inp = row.querySelector('.edit-teacher-input');
        if (inp) inp.value = '';
        const badge = row.querySelector('.edit-teacher-badge');
        if (badge) badge.style.display = 'none';
      }
      syncLegacyEditTeacherInput();
      updateEditGroupHelperBadge();
      checkEditLiveSlotConflicts();
    }

    function getEditTeachersList() {
      const container = document.getElementById('editTeachersContainer');
      if (!container) {
        const t = document.getElementById('modalTeacher') ? document.getElementById('modalTeacher').value.trim() : '';
        return t ? [t] : [];
      }
      const inputs = container.querySelectorAll('.edit-teacher-input');
      let teachers = [];
      inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val) {
          const resolved = resolveTeacherName(val);
          if (resolved && !teachers.includes(resolved)) teachers.push(resolved);
        }
      });
      return teachers;
    }

    function syncLegacyEditTeacherInput() {
      const teachers = getEditTeachersList();
      const legacy = document.getElementById('modalTeacher');
      if (legacy) legacy.value = teachers[0] || '';
    }

    function onEditTeacherInputChange(input) {
      if (!input) return;
      const row = input.closest('.edit-teacher-row');
      const badge = row ? row.querySelector('.edit-teacher-badge') : null;
      const rawVal = input.value.trim();
      if (rawVal) {
        const cleanName = resolveTeacherName(rawVal);
        const workload = getTeacherTotalWorkload(cleanName);
        if (badge) {
          badge.textContent = `${workload} คาบ/สัปดาห์`;
          badge.style.display = 'inline-block';
          badge.style.cursor = 'pointer';
          badge.title = 'คลิกเพื่อดูรายละเอียดภาระงานสอนทั้งหมดของครูท่านนี้';
          badge.onclick = (e) => {
            e.stopPropagation();
            showTeacherWorkloadBreakdown(cleanName);
          };
          if (workload > 25) {
            badge.style.background = '#fee2e2'; badge.style.color = '#dc2626';
          } else if (workload > 20) {
            badge.style.background = '#fef3c7'; badge.style.color = '#d97706';
          } else {
            badge.style.background = '#e0f2fe'; badge.style.color = '#0369a1';
          }
        }
      } else if (badge) {
        badge.style.display = 'none';
      }
      syncLegacyEditTeacherInput();
      updateEditGroupHelperBadge();
      checkEditLiveSlotConflicts();
    }

    function onEditTeacherInputBlur(input) {
      if (!input) return;
      const rawVal = input.value.trim();
      if (rawVal) {
        const cleanName = resolveTeacherName(rawVal);
        if (cleanName && cleanName !== rawVal) {
          input.value = cleanName;
          onEditTeacherInputChange(input);
        }
      }
    }

    // -------------------------------------------------------------
    // Dynamic Multi-Room Row Engine for Edit Modal
    // -------------------------------------------------------------
    function addEditRoomRow(val) {
      const container = document.getElementById('editRoomsContainer');
      if (!container) return;
      const row = document.createElement('div');
      row.className = 'smart-row-item edit-room-row';
      row.innerHTML = `
        <i class="fa-solid fa-chalkboard" style="color: #64748b; font-size: 13px;"></i>
        <input type="text" class="edit-room-input" list="roomsDatalist" value="${escapeHtml(val || '')}" placeholder="เช่น ม.1/1 หรือเลือกจากรายการ..." oninput="onEditRoomInputChange()" style="flex: 1; border: none; outline: none; font-size: 13px; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
        <button type="button" class="btn-remove-row" onclick="removeEditRoomRow(this)" title="ลบห้องนี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      onEditRoomInputChange();
    }

    function removeEditRoomRow(btn) {
      const container = document.getElementById('editRoomsContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.edit-room-row');
      const row = btn.closest('.edit-room-row');
      if (rows.length > 1) {
        if (row) row.remove();
      } else if (row) {
        const inp = row.querySelector('.edit-room-input');
        if (inp) inp.value = '';
      }
      onEditRoomInputChange();
    }

    function getEditRoomsList() {
      const container = document.getElementById('editRoomsContainer');
      if (!container) {
        const r = document.getElementById('modalRoom') ? document.getElementById('modalRoom').value.trim() : '';
        return r ? [r] : [];
      }
      const inputs = container.querySelectorAll('.edit-room-input');
      let rooms = [];
      inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val && !rooms.includes(val)) rooms.push(val);
      });
      return rooms;
    }

    function syncLegacyEditRoomInput() {
      const rooms = getEditRoomsList();
      const legacy = document.getElementById('modalRoom');
      if (legacy) legacy.value = rooms[0] || '';
    }

    function onEditRoomInputChange() {
      syncLegacyEditRoomInput();
      updateEditGroupHelperBadge();
      checkEditLiveSlotConflicts();
    }

    // -------------------------------------------------------------
    // Assistant Badge & Conflict Checker for Edit Modal
    // -------------------------------------------------------------
    function updateEditGroupHelperBadge() {
      const subjects = getEditSubjectsList();
      const teachers = getEditTeachersList();
      const rooms = getEditRoomsList();
      const badge = document.getElementById('editGroupHelperBadge');
      const title = document.getElementById('editGroupHelperTitle');
      const text = document.getElementById('editGroupHelperText');
      const multiSubSec = document.getElementById('editMultiSubjectModeSection');
      const multiRoomSec = document.getElementById('editMultiRoomModeSection');

      if (!badge || !title || !text) return;

      if (multiSubSec) multiSubSec.style.display = subjects.length > 1 ? 'block' : 'none';
      if (multiRoomSec) multiRoomSec.style.display = rooms.length > 1 ? 'block' : 'none';

      badge.className = 'group-helper-badge';

      if (subjects.length > 1) {
        const mode = document.querySelector('input[name="editMultiSubjectMode"]:checked') ? document.querySelector('input[name="editMultiSubjectMode"]:checked').value : 'split-subjects';
        if (mode === 'split-subjects') {
          badge.classList.add('mode-split');
          title.textContent = 'วิชาแยกเรียนในห้องเดียวกัน (Split Class)';
          text.textContent = `นักเรียนในห้องจะถูกแบ่งเรียน ${subjects.length} วิชาพร้อมกันในคาบเดียวกัน ผูก Group ID อัตโนมัติ`;
        } else {
          badge.classList.add('mode-single');
          title.textContent = 'บันทึกหลายวิชาพร้อมกัน (Batch Add)';
          text.textContent = `เพิ่ม ${subjects.length} วิชาพร้อมกัน คนละคาบ ไม่ผูก Group ID`;
        }
      } else if (rooms.length === 1 && teachers.length > 1) {
        badge.classList.add('mode-coteach');
        title.textContent = 'ครูคู่สอน (Co-teaching)';
        text.textContent = `ครู ${teachers.length} ท่านจะเข้าสอนพร้อมกันในห้อง ${rooms[0] || ''} ในคาบเดียวกัน ผูก Group ID อัตโนมัติ`;
      } else if (rooms.length > 1) {
        const mode = document.querySelector('input[name="editMultiRoomMode"]:checked') ? document.querySelector('input[name="editMultiRoomMode"]:checked').value : 'combined-rooms';
        if (mode === 'combined-rooms') {
          badge.classList.add('mode-combined');
          title.textContent = 'เรียนรวมกัน (Combined Class)';
          text.textContent = `นักเรียน ${rooms.length} ห้องจะเรียนพร้อมกันในคาบเดียวกัน ผูก Group ID อัตโนมัติ`;
        } else {
          badge.classList.add('mode-single');
          if (teachers.length === rooms.length && teachers.length > 1) {
            title.textContent = `แยกห้องสอน 1 ครูต่อ 1 ห้อง (Separate 1-to-1) - ${rooms.length} ห้อง`;
            text.textContent = `ระบบจะจับคู่ครู 1 ท่านต่อ 1 ห้องเรียนอัตโนมัติ (ไม่ผูก Group ID) แยกสอนคนละเวลาอย่างอิสระ ครูทุกคนมีรายวิชาของตัวเองครบถ้วน 100%`;
          } else if (teachers.length > 1) {
            title.textContent = `แยกห้องสอน (Separate Classes) - ${rooms.length} ห้อง (${teachers.length} ครู)`;
            text.textContent = `ระบบจะกระจายครูผู้สอนให้แต่ละห้อง (ไม่ผูก Group ID) จัดสอนคนละคาบ/คนละวันได้อย่างอิสระ`;
          } else {
            title.textContent = 'แยกสอนคนละเวลา (Separate Classes)';
            text.textContent = `สร้างวิชาสำหรับ ${rooms.length} ห้อง โดยจัดสอนคนละคาบ ไม่ชนกัน`;
          }
        }
      } else {
        badge.classList.add('mode-single');
        title.textContent = 'วิชาเดี่ยวปกติ';
        text.textContent = '1 วิชา 1 ครู 1 ห้อง โดยระบบจะจัดลงตารางตามปกติ';
      }
    }

    function checkEditLiveSlotConflicts() {
      const box = document.getElementById('editLiveConflictWarningBox');
      const details = document.getElementById('editLiveConflictDetails');
      if (!box || !details) return;
      const teachers = getEditTeachersList();
      let warnings = [];

      teachers.forEach(t => {
        const tSlots = schedule.filter(s => s.teacher === t);
        const dayCounts = {};
        tSlots.forEach(s => { dayCounts[s.day] = (dayCounts[s.day] || 0) + 1; });
        for (let d in dayCounts) {
          if (dayCounts[d] >= 5) warnings.push(`ครู${t} มีสอนวัน${d} แล้ว ${dayCounts[d]} คาบ (ใกล้เต็มโควตา)`);
        }
      });

      if (warnings.length > 0) {
        details.innerHTML = warnings.map(w => `• ${escapeHtml(w)}`).join('<br>');
        box.classList.add('has-conflict');
      } else {
        details.innerHTML = '';
        box.classList.remove('has-conflict');
      }
    }

    function openSettingsModal(event, id) {
      if (event && event.stopPropagation) event.stopPropagation(); 
      const task = serverData.workload.find(w => w.id === id);
      if (!task) return;
      document.getElementById('modalTaskId').value = task.id;
      document.getElementById('modalSheetRow').value = task.sheetRow || (task.id + 2);
      
      const subNameEl = document.getElementById('modalSubjectName');
      if (subNameEl) {
        subNameEl.innerText = `${task.subjectCode ? task.subjectCode + ' ' : ''}${task.subject} (ห้อง ${task.room} | ครู${task.teacher})`;
      }

      // ดึงสมาชิกทั้งหมดในกลุ่ม (ถ้ามี)
      let groupMembers = [];
      if (task.groupId && task.groupId.trim() !== "") {
        groupMembers = serverData.workload.filter(w => w.groupId === task.groupId);
      } else {
        const hasCoTeacher = serverData.workload.some(other => other.id !== task.id && other.room === task.room && other.subject === task.subject);
        const isHybrid = hybridKeywords.some(kw => task.subject.includes(kw)) && hasCoTeacher;
        if (isHybrid || hasCoTeacher) {
          groupMembers = serverData.workload.filter(w => w.room === task.room && w.subject === task.subject && ((w.subjectCode || "") === (task.subjectCode || "")));
        } else {
          groupMembers = [task];
        }
      }

      document.getElementById('modalOldGroupId').value = task.groupId || "";

      // 1. เติมรายวิชา
      const editSubContainer = document.getElementById('editSubjectsContainer');
      if (editSubContainer) {
        editSubContainer.innerHTML = '';
        const uniqueSubs = [];
        const seenSubs = new Set();
        groupMembers.forEach(m => {
          const k = `${m.subjectCode || ''}|${m.subject || ''}`;
          if (!seenSubs.has(k)) {
            seenSubs.add(k);
            uniqueSubs.push({ subjectCode: m.subjectCode || '', subject: m.subject || '' });
          }
        });
        if (uniqueSubs.length === 0) uniqueSubs.push({ subjectCode: task.subjectCode || '', subject: task.subject || '' });
        uniqueSubs.forEach(s => addEditSubjectRow(s.subjectCode, s.subject));
      }

      // 2. เติมครูผู้สอน
      const editTeacherContainer = document.getElementById('editTeachersContainer');
      if (editTeacherContainer) {
        editTeacherContainer.innerHTML = '';
        const uniqueTeachers = [...new Set(groupMembers.map(m => m.teacher).filter(Boolean))];
        if (uniqueTeachers.length === 0 && task.teacher) uniqueTeachers.push(task.teacher);
        if (uniqueTeachers.length === 0) uniqueTeachers.push('');
        uniqueTeachers.forEach(t => addEditTeacherRow(t));
      }

      // 3. เติมห้องเรียน
      const editRoomContainer = document.getElementById('editRoomsContainer');
      if (editRoomContainer) {
        editRoomContainer.innerHTML = '';
        const uniqueRooms = [...new Set(groupMembers.map(m => m.room).filter(Boolean))];
        if (uniqueRooms.length === 0 && task.room) uniqueRooms.push(task.room);
        if (uniqueRooms.length === 0) uniqueRooms.push('');
        uniqueRooms.forEach(r => addEditRoomRow(r));
      }

      // 4. เติมตัวแปรดั้งเดิมเพื่อความเข้ากันได้ 100% (e2e_deep_guard.js)
      document.getElementById('modalSubjectCode').value = task.subjectCode || "";
      document.getElementById('modalSubject').value = task.subject || "";
      document.getElementById('modalTeacher').value = task.teacher || "";
      document.getElementById('modalRoom').value = task.room || "";
      document.getElementById('modalPeriods').value = task.periods || 1;
      document.getElementById('modalConsecutive').value = task.consecutive || 1;
      document.getElementById('modalGroupId').value = task.groupId || "";
      document.getElementById('modalFixedDay').value = task.fixedDay || "";

      // 5. Fixed Slot Rows
      populateFixedSlotRows(task.fixedDay, task.fixedPeriod);

      // 6. แบนเนอร์กลุ่มเดิม
      const groupBanner = document.getElementById('modalGroupMembersBanner');
      if (groupBanner) {
        if (groupMembers.length > 1) {
          groupBanner.style.display = 'block';
          const countEl = document.getElementById('modalGroupMemberCount');
          if (countEl) countEl.textContent = groupMembers.length;
          const badgeEl = document.getElementById('modalGroupBadge');
          if (badgeEl) badgeEl.textContent = task.groupId ? `กลุ่ม: ${task.groupId}` : 'ครูคู่สอน';
          const listEl = document.getElementById('modalGroupMembersList');
          if (listEl) {
            listEl.innerHTML = groupMembers.map(m => {
              const isCurrent = m.id === task.id;
              const border = isCurrent ? '2px solid #7e22ce' : '1px solid #d8b4fe';
              const bg = isCurrent ? '#f3e8ff' : '#ffffff';
              return `<span style="display: inline-flex; align-items: center; gap: 4px; background: ${bg}; border: ${border}; padding: 3px 8px; border-radius: 6px; margin: 2px 4px 2px 0;">
                <b><i class="fa-solid fa-user"></i> ${escapeHtml(m.teacher)}</b>
                <span style="color:#6b21a8;">(ห้อง ${escapeHtml(m.room)})</span>
                ${isCurrent ? '<span style="color:#7e22ce; font-weight:bold; font-size:10px;">[กำลังแก้ไข]</span>' : ''}
              </span>`;
            }).join('');
          }
        } else {
          groupBanner.style.display = 'none';
        }
      }

      // ตั้งค่าตัวเลือกโหมด multi-room ตาม groupId เดิมของวิชา
      const editCombineRadio = document.querySelector('input[name="editMultiRoomMode"][value="combined-rooms"]');
      const editSeparateRadio = document.querySelector('input[name="editMultiRoomMode"][value="multi-room-separate"]');
      if (editCombineRadio && editSeparateRadio) {
        // หากวิชามี Group ID เป็นกลุ่มเรียนรวม (GRP_COMB_ หรือ รวมกลุ่ม หรือมี Group ID) ให้เลือก combined-rooms 100%
        if (task.groupId && (task.groupId.startsWith('GRP_COMB_') || task.groupId.startsWith('รวมกลุ่ม') || task.groupId.toLowerCase().includes('comb') || task.groupId.toLowerCase().includes('รวม'))) {
          editCombineRadio.checked = true;
        } else if (!task.groupId || task.groupId.trim() === "") {
          editSeparateRadio.checked = true;
        } else {
          editCombineRadio.checked = true;
        }
      }

      updateEditGroupHelperBadge();
      checkEditLiveSlotConflicts();

      document.getElementById('settingsModal').style.display = 'flex';
    }

    function closeSettingsModal() { document.getElementById('settingsModal').style.display = 'none'; }

    function unlinkCurrentGroup() {
      const editSeparateRadio = document.querySelector('input[name="editMultiRoomMode"][value="multi-room-separate"]');
      if (editSeparateRadio) editSeparateRadio.checked = true;
      const grpInp = document.getElementById('modalGroupId');
      if (grpInp) grpInp.value = '';
      updateEditGroupHelperBadge();
      showToast('ปลดกลุ่มเรียบร้อย', 'เมื่อกด "บันทึกข้อมูล" ระบบจะแยกวิชานี้เป็นอิสระของแต่ละห้องทันที', 'info', 4000);
    }

    //  บันทึกการแก้ไขข้อมูลวิชาและเงื่อนไขฉบับสมบูรณ์ลงใน ฐานข้อมูลกลาง
    function saveSettingsModal() {
      const id = parseInt(document.getElementById('modalTaskId').value);
      const sheetRow = parseInt(document.getElementById('modalSheetRow').value) || (id + 2);
      const task = serverData.workload.find(w => w.id === id);
      
      if (!task) {
        showToast('ข้อผิดพลาด', 'ไม่พบข้อมูลวิชาที่ต้องการแก้ไข', 'error', 3000);
        return;
      }

      const subjects = getEditSubjectsList();
      const teachers = getEditTeachersList();
      const rooms = getEditRoomsList();
      const periods = parseInt(document.getElementById('modalPeriods').value);
      const consecutive = parseInt(document.getElementById('modalConsecutive').value) || 1;
      let groupId = document.getElementById('modalGroupId').value.trim();

      const subjectCode = subjects[0] ? subjects[0].subjectCode : (document.getElementById('modalSubjectCode').value.trim());
      const subject = subjects[0] ? subjects[0].subject : (document.getElementById('modalSubject').value.trim());
      const teacher = teachers[0] || document.getElementById('modalTeacher').value.trim();
      const room = rooms[0] || document.getElementById('modalRoom').value.trim();

      // รวบรวม Fixed Slots
      let collectedDays = [];
      let collectedPeriods = [];
      const slotRows = document.querySelectorAll('#modalFixedSlotsContainer .fixed-slot-row');
      slotRows.forEach(r => {
        const d = r.querySelector('.fixed-slot-day') ? r.querySelector('.fixed-slot-day').value.trim() : "";
        const p = r.querySelector('.fixed-slot-period') ? r.querySelector('.fixed-slot-period').value.trim() : "";
        if (d && p !== "") {
          collectedDays.push(d);
          collectedPeriods.push(p);
        }
      });

      let fixedDay = "";
      let fixedPeriod = null;
      let rawFixedPeriod = "";

      if (collectedDays.length > 0) {
        if (collectedDays.length === 1) {
          fixedDay = collectedDays[0];
          rawFixedPeriod = collectedPeriods[0];
          fixedPeriod = isNaN(Number(collectedPeriods[0])) ? collectedPeriods[0] : parseInt(collectedPeriods[0]);
        } else {
          fixedDay = collectedDays.join(', ');
          const hasInnerComma = collectedPeriods.some(p => p.includes(',') || p.includes(' ') || p.includes('+') || p.includes('/'));
          rawFixedPeriod = collectedPeriods.join(hasInnerComma ? ' | ' : ', ');
          fixedPeriod = rawFixedPeriod;
        }
      } else {
        fixedDay = document.getElementById('modalFixedDay').value.trim();
        rawFixedPeriod = document.getElementById('modalFixedPeriod').value.trim();
        fixedPeriod = (rawFixedPeriod !== "") ? (isNaN(Number(rawFixedPeriod)) ? rawFixedPeriod : parseInt(rawFixedPeriod)) : null;
      }

      if (subjects.length === 0 || !subject) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อวิชาอย่างน้อย 1 วิชา', 'warning', 3500);
        return;
      }
      if (teachers.length === 0 || !teacher) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุครูผู้สอนอย่างน้อย 1 ท่าน', 'warning', 3500);
        return;
      }
      if (rooms.length === 0 || !room) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุห้องเรียนอย่างน้อย 1 ห้อง', 'warning', 3500);
        return;
      }
      if (isNaN(periods) || periods <= 0) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุจำนวนคาบที่ถูกต้อง (มากกว่า 0)', 'warning', 3500);
        return;
      }

      const oldSubject = task.subject;
      const oldSubjectCode = task.subjectCode || "";
      const oldTeacher = task.teacher;
      const oldRoom = task.room;
      const oldGroupId = document.getElementById('modalOldGroupId').value.trim();

      saveUndoSnapshot();

      // หาสมาชิกกลุ่มเดิม
      let oldGroupMembers = [];
      if (oldGroupId) {
        oldGroupMembers = serverData.workload.filter(w => w.groupId === oldGroupId);
      } else {
        const hasCo = serverData.workload.some(other => other.id !== task.id && other.room === task.room && other.subject === task.subject);
        if (hasCo) {
          oldGroupMembers = serverData.workload.filter(w => w.room === task.room && w.subject === task.subject);
        } else {
          oldGroupMembers = [task];
        }
      }

      const syncGroup = document.getElementById('modalSyncGroupConditions') ? document.getElementById('modalSyncGroupConditions').checked : true;
      let groupMembers = oldGroupMembers;

      const isMultiGroup = (teachers.length > 1 || rooms.length > 1 || subjects.length > 1 || oldGroupMembers.length > 1);

      // ปรับปรุงข้อมูลในหน่วยความจำ (Optimistic UI)
      task.subjectCode = subjectCode;
      task.subject = subject;
      task.teacher = teacher;
      task.room = room;
      task.periods = periods;
      task.consecutive = consecutive;
      task.groupId = groupId;
      task.fixedDay = fixedDay;
      task.fixedPeriod = fixedPeriod;

      // ปรับปรุงเงื่อนไขของสมาชิกในกลุ่มพร้อมกันหากเลือกซิงค์
      if (syncGroup && groupMembers.length > 1) {
        groupMembers.forEach(m => {
          if (m.id !== task.id) {
            m.subjectCode = subjectCode;
            m.subject = subject;
            m.periods = periods;
            m.consecutive = consecutive;
            m.groupId = groupId;
            m.fixedDay = fixedDay;
            m.fixedPeriod = fixedPeriod;
          }
        });
      }

      // ซิงค์ข้อมูลในตาราง schedule หากมีการเปลี่ยนชื่อวิชา, รหัสวิชา, ครู หรือห้องเรียน
      schedule.forEach(s => {
        if (s.room === oldRoom && s.subject === oldSubject && s.teacher === oldTeacher && ((s.subjectCode || "") === oldSubjectCode)) {
          s.room = room;
          s.subject = subject;
          s.teacher = teacher;
          s.subjectCode = subjectCode;
          s.groupId = groupId;
        } else if (syncGroup && groupMembers.some(m => m.id !== task.id && s.teacher === m.teacher && s.room === m.room && s.subject === oldSubject && ((s.subjectCode || "") === oldSubjectCode))) {
          s.subject = subject;
          s.subjectCode = subjectCode;
          s.groupId = groupId;
        }
      });

      closeSettingsModal();
      saveStateToLocal();
      updateFilterOptions();
      renderTableDisplay();
      renderWorkloadList();

      showStatus('กำลังบันทึกการแก้ไขลง ฐานข้อมูลกลาง...');
      showToast('กำลังบันทึก', 'กำลังบันทึกการแก้ไขข้อมูลวิชาลงฐานข้อมูลตารางสอน...', 'info', 2500);

      // ถ้าเป็นกลุ่ม (ครูหลายคน หรือ ห้องหลายห้อง หรือ วิชาหลายวิชา) ให้ใช้ updateWorkloadGroupBatch
      if (isMultiGroup) {
        const oldSheetRows = oldGroupMembers.map(m => m.sheetRow || (m.id + 2));
        const multiRoomMode = document.querySelector('input[name="editMultiRoomMode"]:checked') ? document.querySelector('input[name="editMultiRoomMode"]:checked').value : 'combined-rooms';
        const multiSubMode = document.querySelector('input[name="editMultiSubjectMode"]:checked') ? document.querySelector('input[name="editMultiSubjectMode"]:checked').value : 'split-subjects';

        let effectiveGroupId = groupId;
        if (multiRoomMode === 'multi-room-separate' && effectiveGroupId.startsWith('GRP_')) {
          effectiveGroupId = '';
        }

        const groupPayload = {
          oldSheetRows: oldSheetRows,
          oldGroupId: oldGroupId,
          subjectCode: subjectCode,
          subject: subject,
          subjects: subjects,
          teachers: teachers,
          rooms: rooms,
          periods: periods,
          consecutive: consecutive,
          groupId: effectiveGroupId,
          fixedDay: fixedDay,
          fixedPeriod: rawFixedPeriod,
          mode: multiRoomMode,
          multiSubjectMode: multiSubMode
        };

        google.script.run
          .withSuccessHandler(res => {
            showStatus('บันทึกการแก้ไขวิชาและกลุ่มเรียบร้อย');
            showToast('สำเร็จ', res && res.message ? res.message : 'อัปเดตข้อมูลวิชาและกลุ่มสำเร็จ!', 'success', 3500);
            refreshDataFromServer(false);
          })
          .withFailureHandler(err => {
            showStatus('บันทึกไม่สำเร็จ: ' + err.message);
            showToast('บันทึกไม่สำเร็จ', err.message, 'error', 5000);
          })
          .updateWorkloadGroupBatch(groupPayload);
      } else {
        // กรณีวิชาเดี่ยวปกติ
        const payload = {
          sheetRow: sheetRow,
          subjectCode: subjectCode,
          subject: subject,
          teacher: teacher,
          room: room,
          periods: periods,
          consecutive: consecutive,
          groupId: groupId,
          fixedDay: fixedDay,
          fixedPeriod: rawFixedPeriod
        };

        google.script.run
          .withSuccessHandler(res => {
            showStatus('บันทึกการแก้ไขวิชาเรียบร้อย');
            showToast('สำเร็จ', res && res.message ? res.message : 'บันทึกการแก้ไขวิชาลง ฐานข้อมูลกลาง สำเร็จ!', 'success', 3500);
            refreshDataFromServer(false);
          })
          .withFailureHandler(err => {
            showStatus('บันทึกไม่สำเร็จ: ' + err.message);
            showToast('บันทึกไม่สำเร็จ', err.message, 'error', 5000);
          })
          .updateFullWorkloadEntry(payload);
      }
    }

    //  ลบรายวิชาผ่านปุ่มลบในหน้าต่าง Modal
    function deleteWorkloadFromModal() {
      const id = parseInt(document.getElementById('modalTaskId').value);
      const sheetRow = parseInt(document.getElementById('modalSheetRow').value) || (id + 2);
      const task = serverData.workload.find(w => w.id === id);
      if (!task) return;
      closeSettingsModal();
      executeWorkloadDeletion(task, sheetRow);
    }

    //  ลบรายวิชาโดยตรงจากการ์ดใน Sidebar
    function deleteWorkloadDirect(event, id) {
      if (event && event.stopPropagation) event.stopPropagation();
      const task = serverData.workload.find(w => w.id === id);
      if (!task) return;
      const sheetRow = task.sheetRow || (task.id + 2);
      executeWorkloadDeletion(task, sheetRow);
    }

    //  ประมวลผลการลบวิชา (Cascade Delete ออกจาก schedule + ลบแถวใน Sheet data)
    async function executeWorkloadDeletion(task, sheetRow) {
      let groupMembers = [];
      if (task.groupId && task.groupId.trim() !== "") {
        groupMembers = serverData.workload.filter(w => w.groupId === task.groupId);
      } else {
        const hasCoTeacher = serverData.workload.some(other => other.id !== task.id && other.room === task.room && other.subject === task.subject);
        const isHybrid = hybridKeywords.some(kw => task.subject.includes(kw)) && hasCoTeacher;
        if (isHybrid || hasCoTeacher) {
          groupMembers = serverData.workload.filter(w => w.room === task.room && w.subject === task.subject && ((w.subjectCode || "") === (task.subjectCode || "")));
        } else {
          groupMembers = [task];
        }
      }

      const isGroup = groupMembers.length > 1;
      const displayName = `${task.subjectCode ? task.subjectCode + ' ' : ''}${task.subject} (${isGroup ? 'กลุ่ม ' + groupMembers.length + ' คน' : 'ห้อง ' + task.room + ', ครู' + task.teacher})`;
      const confirmed = await showConfirmModal({
        title: 'ยืนยันการลบวิชา',
        message: `คุณต้องการลบวิชา <b>"${displayName}"</b> ออกจากฐานข้อมูลและตารางสอนใช่หรือไม่?`,
        subtext: isGroup 
          ? `<b>วิชานี้เป็นกลุ่มวิชา (${groupMembers.length} คน):</b> คาบของวิชานี้จะถูกถอนออกทั้งหมด และลบข้อมูลของครูทุกคนในกลุ่มออกจากชีต <code>data</code>`
          : '<b>คำเตือน:</b> คาบของวิชานี้ที่จัดไว้ในตารางจะถูกถอนออกทั้งหมด และแถวข้อมูลในฐานข้อมูล <code>data</code> จะถูกลบถาวร',
        confirmText: '<i class="fa-solid fa-trash-can"></i> ลบวิชาถาวร',
        cancelText: 'ยกเลิก',
        type: 'danger',
        icon: 'fa-trash-can'
      });

      if (!confirmed) return;

      saveUndoSnapshot();

      // ถอนคาบที่เกี่ยวข้องทั้งหมดออกจากตาราง schedule
      if (isGroup && task.groupId) {
        schedule = schedule.filter(s => s.groupId !== task.groupId);
      } else {
        groupMembers.forEach(m => {
          schedule = schedule.filter(s => !(s.room === m.room && s.subject === m.subject && s.teacher === m.teacher && ((s.subjectCode || "") === (m.subjectCode || ""))));
        });
      }

      // ลบออกจากรายการในหน่วยความจำ
      const memberIds = new Set(groupMembers.map(m => m.id));
      serverData.workload = serverData.workload.filter(w => !memberIds.has(w.id));

      saveStateToLocal();
      updateFilterOptions();
      renderTableDisplay();
      renderWorkloadList();

      showStatus('กำลังลบวิชาออกจาก ฐานข้อมูลกลาง...');
      showToast('กำลังลบ', `กำลังลบวิชา "${task.subject}" ออกจากฐานข้อมูลตารางสอน...`, 'info', 2500);

      if (isGroup) {
        groupMembers.filter(m => (m.sheetRow || (m.id + 2)) !== sheetRow).forEach(other => {
          const otherRow = other.sheetRow || (other.id + 2);
          google.script.run.deleteWorkloadEntry(otherRow);
        });
      }

      google.script.run.withSuccessHandler((res) => {
        showStatus('ลบวิชาสำเร็จ');
        showToast('สำเร็จ', res && res.message ? res.message : `ลบวิชา "${task.subject}" สำเร็จ!`, 'success', 3500);
        refreshDataFromServer(false);
      }).withFailureHandler((err) => {
        showToast('ข้อผิดพลาด', 'เกิดข้อผิดพลาดในการลบวิชา: ' + err.message, 'error', 5000);
        refreshDataFromServer(false);
      }).deleteWorkloadEntry(sheetRow);
    }

    //  ระบบจัดการวันและคาบสำหรับหน้าต่างเพิ่มรายวิชา (New Data Fixed Slot Rows)
    function addNewFixedSlotRow(dayVal, periodVal) {
      const container = document.getElementById('newFixedSlotsContainer');
      if (!container) return;
      const day = dayVal || "";
      const period = (periodVal !== undefined && periodVal !== null) ? String(periodVal) : "";

      const row = document.createElement('div');
      row.className = 'new-fixed-slot-row';
      row.style.cssText = 'display: flex; gap: 8px; align-items: center; background: white; padding: 6px 8px; border-radius: 6px; border: 1px solid #e2e8f0;';
      row.innerHTML = `
        <div style="flex: 1.2;">
          <select class="new-fixed-slot-day" onchange="syncNewFixedSlotRowsToLegacyInputs()" style="width: 100%; font-size: 12px; padding: 5px; border-radius: 4px; border: 1px solid #cbd5e1;">
            <option value="">-- เลือกวัน --</option>
            <option value="จันทร์" ${day === 'จันทร์' ? 'selected' : ''}>จันทร์</option>
            <option value="อังคาร" ${day === 'อังคาร' ? 'selected' : ''}>อังคาร</option>
            <option value="พุธ" ${day === 'พุธ' ? 'selected' : ''}>พุธ</option>
            <option value="พฤหัสบดี" ${day === 'พฤหัสบดี' ? 'selected' : ''}>พฤหัสบดี</option>
            <option value="ศุกร์" ${day === 'ศุกร์' ? 'selected' : ''}>ศุกร์</option>
          </select>
        </div>
        <div style="flex: 2;">
          <input type="text" class="new-fixed-slot-period" value="${escapeHtml(period)}" placeholder="ระบุคาบ เช่น 1 หรือ 1-2 หรือ 1, 4" oninput="syncNewFixedSlotRowsToLegacyInputs()" style="width: 100%; font-size: 12px; padding: 5px; border-radius: 4px; border: 1px solid #cbd5e1;">
        </div>
        <button type="button" class="btn-remove-new-fixed-slot" onclick="removeNewFixedSlotRow(this)" title="ลบวันสอนนี้" style="background: #fee2e2; border: 1px solid #fca5a5; color: #dc2626; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 11px;">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      `;
      container.appendChild(row);
      syncNewFixedSlotRowsToLegacyInputs();
    }

    function removeNewFixedSlotRow(btn) {
      const container = document.getElementById('newFixedSlotsContainer');
      if (!container) return;
      const row = btn.closest('.new-fixed-slot-row');
      if (row) {
        if (container.querySelectorAll('.new-fixed-slot-row').length > 1) {
          row.remove();
        } else {
          const daySel = row.querySelector('.new-fixed-slot-day');
          const pInp = row.querySelector('.new-fixed-slot-period');
          if (daySel) daySel.value = "";
          if (pInp) pInp.value = "";
        }
      }
      syncNewFixedSlotRowsToLegacyInputs();
    }

    function populateNewFixedSlotRows() {
      const container = document.getElementById('newFixedSlotsContainer');
      if (!container) return;
      container.innerHTML = "";
      addNewFixedSlotRow("", "");
    }

    function syncNewFixedSlotRowsToLegacyInputs() {
      const container = document.getElementById('newFixedSlotsContainer');
      if (!container) return;
      const rows = container.querySelectorAll('.new-fixed-slot-row');
      let days = [];
      let periods = [];
      rows.forEach(r => {
        const d = r.querySelector('.new-fixed-slot-day') ? r.querySelector('.new-fixed-slot-day').value.trim() : "";
        const p = r.querySelector('.new-fixed-slot-period') ? r.querySelector('.new-fixed-slot-period').value.trim() : "";
        if (d || p !== "") {
          days.push(d);
          periods.push(p);
        }
      });

      const legacyDay = document.getElementById('newDataFixedDay');
      const legacyPeriod = document.getElementById('newDataFixedPeriod');
      if (legacyDay) legacyDay.value = days[0] || "";
      if (legacyPeriod) legacyPeriod.value = periods.join(', ');
      checkLiveSlotConflicts();
    }

    //  จัดการเปิด/ปิด และบันทึกข้อมูลชีต data (Smart Multi-Subject, Multi-Teacher & Multi-Room)
    function openAddDataModal() {
      resetNewSubjectsContainer();
      resetNewTeachersContainer();
      resetNewRoomsContainer();
      document.getElementById('newDataPeriods').value = '2';
      document.getElementById('newDataConsecutive').value = '1';
      document.getElementById('newDataGroupId').value = '';
      document.getElementById('newDataFixedDay').value = '';
      document.getElementById('newDataFixedPeriod').value = '';
      populateNewFixedSlotRows();
      updateGroupHelperBadge();
      checkLiveSlotConflicts();
      document.getElementById('addDataModal').style.display = 'flex';
    }

    function closeAddDataModal() {
      document.getElementById('addDataModal').style.display = 'none';
    }

    function saveNewDataEntry() {
      const subjects = getNewSubjectsList();
      const teachers = getNewTeachersList();
      const rooms = getNewRoomsList();
      const periods = parseInt(document.getElementById('newDataPeriods').value);
      const consecutive = parseInt(document.getElementById('newDataConsecutive').value) || 1;
      const customGroupId = document.getElementById('newDataGroupId') ? document.getElementById('newDataGroupId').value.trim() : '';

      const modeRadio = document.querySelector('input[name="newMultiRoomMode"]:checked');
      const mode = modeRadio ? modeRadio.value : 'combined-rooms';

      const subModeRadio = document.querySelector('input[name="newMultiSubjectMode"]:checked');
      const multiSubjectMode = subModeRadio ? subModeRadio.value : 'split-subjects';

      // รวบรวมข้อมูลวันและคาบจาก New Fixed Slot Rows
      let collectedDays = [];
      let collectedPeriods = [];
      const slotRows = document.querySelectorAll('#newFixedSlotsContainer .new-fixed-slot-row');
      slotRows.forEach(r => {
        const d = r.querySelector('.new-fixed-slot-day') ? r.querySelector('.new-fixed-slot-day').value.trim() : "";
        const p = r.querySelector('.new-fixed-slot-period') ? r.querySelector('.new-fixed-slot-period').value.trim() : "";
        if (d && p !== "") {
          collectedDays.push(d);
          collectedPeriods.push(p);
        }
      });

      let fixedDay = "";
      let fixedPeriod = "";

      if (collectedDays.length > 0) {
        if (collectedDays.length === 1) {
          fixedDay = collectedDays[0];
          fixedPeriod = collectedPeriods[0];
        } else {
          fixedDay = collectedDays.join(', ');
          const hasInnerComma = collectedPeriods.some(p => p.includes(',') || p.includes(' ') || p.includes('+') || p.includes('/'));
          fixedPeriod = collectedPeriods.join(hasInnerComma ? ' | ' : ', ');
        }
      } else {
        fixedDay = document.getElementById('newDataFixedDay').value.trim();
        fixedPeriod = document.getElementById('newDataFixedPeriod').value.trim();
      }

      if (subjects.length === 0) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อวิชาอย่างน้อย 1 วิชา', 'warning', 3500);
        return;
      }
      const invalidSub = subjects.find(s => !s.subject);
      if (invalidSub) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อวิชาให้ครบทุกแถว', 'warning', 3500);
        return;
      }
      if (teachers.length === 0) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุครูผู้สอนอย่างน้อย 1 ท่าน', 'warning', 3500);
        return;
      }
      if (rooms.length === 0) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุห้องเรียนอย่างน้อย 1 ห้อง', 'warning', 3500);
        return;
      }
      if (!periods || isNaN(periods) || periods <= 0) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุจำนวนคาบที่ถูกต้อง (มากกว่า 0)', 'warning', 3500);
        document.getElementById('newDataPeriods').focus();
        return;
      }

      syncLegacySubjectInputs();
      syncLegacyTeacherInput();
      syncLegacyRoomInput();

      const payload = {
        subjectCode: subjects[0].subjectCode,
        subject: subjects[0].subject,
        subjects: subjects,
        multiSubjectMode: multiSubjectMode,
        teachers: teachers,
        rooms: rooms,
        periods: periods,
        consecutive: consecutive,
        fixedDay: fixedDay,
        fixedPeriod: fixedPeriod,
        mode: (rooms.length > 1) ? mode : (teachers.length > 1 ? 'co-teaching' : 'single'),
        groupId: customGroupId
      };

      showToast('กำลังบันทึก', 'กำลังบันทึกรายวิชาลงฐานข้อมูลตารางสอน...', 'info', 3000);
      google.script.run.withSuccessHandler(res => {
        closeAddDataModal();
        showToast('สำเร็จ', (res && res.message) ? res.message : 'บันทึกรายวิชาสำเร็จ!', 'success', 4000);
        refreshDataFromServer(false);
      }).withFailureHandler(err => {
        showToast('ข้อผิดพลาด', 'บันทึกวิชาไม่สำเร็จ: ' + err.message, 'error', 5000);
      }).saveSmartWorkloadBatch(payload);
    }

    //  จัดการเปิด/ปิด และบันทึกข้อมูลชีต timetable_config
    function openConfigModal() {
      renderConfigPeriodsTable();
      document.getElementById('newPeriodName').value = '';
      document.getElementById('newPeriodActivity').value = '';
      document.getElementById('newPeriodStartTime').value = '';
      document.getElementById('newPeriodEndTime').value = '';
      document.getElementById('configModal').style.display = 'flex';
    }

    function closeConfigModal() {
      document.getElementById('configModal').style.display = 'none';
    }

    let currentConfigTabLevel = 'primary';
    function switchConfigLevelTab(level) {
      currentConfigTabLevel = level;
      const tabPrimary = document.getElementById('tabConfigPrimary');
      const tabKg = document.getElementById('tabConfigKindergarten');
      if (tabPrimary) {
        tabPrimary.style.background = level === 'primary' ? '#0284c7' : '#f8fafc';
        tabPrimary.style.color = level === 'primary' ? 'white' : '#475569';
        tabPrimary.style.borderColor = level === 'primary' ? '#0284c7' : '#cbd5e1';
      }
      if (tabKg) {
        tabKg.style.background = level === 'kindergarten' ? '#0284c7' : '#f8fafc';
        tabKg.style.color = level === 'kindergarten' ? 'white' : '#475569';
        tabKg.style.borderColor = level === 'kindergarten' ? '#0284c7' : '#cbd5e1';
      }
      renderConfigPeriodsTable();
    }

    function renderConfigPeriodsTable() {
      const container = document.getElementById('configPeriodsContainer');
      if (!container) return;
      const periodsList = (currentConfigTabLevel === 'kindergarten')
        ? ((serverData && serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0) ? serverData.periodsConfigKindergarten : getKindergartenDefaultPeriods())
        : ((serverData && serverData.periodsConfig) ? serverData.periodsConfig : []);

      if (!periodsList || periodsList.length === 0) {
        container.innerHTML = '<div style="padding: 12px; text-align: center; color: #64748b;">ไม่พบข้อมูลคาบเวลา</div>';
        return;
      }

      let html = '<table class="modal-table">';
      html += '<thead><tr>';
      html += '<th style="width: 45px; text-align: center;">ลำดับ</th>';
      html += '<th>ชื่อคาบ</th>';
      html += '<th>เวลา</th>';
      html += '<th>กิจกรรม / ประเภท</th>';
      html += '</tr></thead><tbody>';

      periodsList.forEach((p, idx) => {
        const badge = p.isTeaching 
          ? '<span class="badge-teaching">คาบสอน</span>' 
          : '<span class="badge-activity">กิจกรรม/พัก</span>';
        const actText = p.activity ? p.activity : (p.isTeaching ? '-' : p.periodName);
        
        html += '<tr>';
        html += `<td style="text-align: center; font-weight: bold; color: #64748b;">${idx + 1}</td>`;
        html += `<td style="font-weight: bold; color: #1e293b;">${p.rawName || p.periodName}</td>`;
        html += `<td style="color: #475569;">${p.time}</td>`;
        html += `<td>${actText} ${badge}</td>`;
        html += '</tr>';
      });

      html += '</tbody></table>';
      container.innerHTML = html;
    }

    function saveNewPeriodConfig() {
      const periodName = document.getElementById('newPeriodName').value.trim();
      const activity = document.getElementById('newPeriodActivity').value.trim();
      const startTime = document.getElementById('newPeriodStartTime').value.trim();
      const endTime = document.getElementById('newPeriodEndTime').value.trim();

      if (!periodName && !activity) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อคาบ หรือกิจกรรมประจำคาบ', 'warning', 3500);
        document.getElementById('newPeriodName').focus();
        return;
      }
      if (!startTime) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุเวลาเริ่มต้น (เช่น 08:30)', 'warning', 3500);
        document.getElementById('newPeriodStartTime').focus();
        return;
      }
      if (!endTime) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุเวลาสิ้นสุด (เช่น 09:20)', 'warning', 3500);
        document.getElementById('newPeriodEndTime').focus();
        return;
      }

      const entry = {
        periodName: periodName,
        activity: activity,
        startTime: startTime,
        endTime: endTime
      };

      showToast('กำลังบันทึก', 'กำลังบันทึกคาบเวลาลงฐานข้อมูล timetable_config...', 'info', 3000);
      google.script.run.withSuccessHandler(res => {
        document.getElementById('newPeriodName').value = '';
        document.getElementById('newPeriodActivity').value = '';
        document.getElementById('newPeriodStartTime').value = '';
        document.getElementById('newPeriodEndTime').value = '';
        showToast('สำเร็จ', (res && res.message) ? res.message : 'บันทึกคาบเวลาสำเร็จ!', 'success', 4000);
        refreshDataFromServer(false);
        setTimeout(() => {
          renderConfigPeriodsTable();
        }, 1500);
      }).withFailureHandler(err => {
        showToast('ข้อผิดพลาด', 'บันทึกคาบเวลาไม่สำเร็จ: ' + err.message, 'error', 5000);
      }).addNewPeriodConfig(entry);
    }

    //  ระบบสร้างตารางอัตโนมัติ (แก้ไขให้รองรับคาบติดกัน และดึง Hybrid ของคุณมาใช้)
    function generateTimetable() {
      saveUndoSnapshot();
      google.script.run.withSuccessHandler(data => {
        serverData = data; 

        const { workload, periodsConfig, days } = serverData;
        const teachingPeriods = periodsConfig.filter(p => p.isTeaching);
        let failedToAssign = [];
        let hasNewDataToAssign = false;
        let autoSwappedCount = 0;

        function isTeacherBusyForSlot(teacherName, day, targetPeriod, roomName, ignoreSlot) {
          const normT = normalizeTeacher(teacherName);
          return schedule.some(s => {
            if (ignoreSlot && s === ignoreSlot) return false;
            if (s.day !== day) return false;
            if (normalizeTeacher(s.teacher) !== normT) return false;
            const isSlotKg = isKindergartenRoom(s.room);
            const isTargetKg = isKindergartenRoom(roomName);
            if (isSlotKg === isTargetKg) return s.periodIndex === targetPeriod.index;
            if (s.startTime && s.endTime && targetPeriod.startTime && targetPeriod.endTime) {
              return isTimeOverlapping(s.startTime, s.endTime, targetPeriod.startTime, targetPeriod.endTime);
            }
            return false;
          });
        }

        function attemptAutoSwapRepair(taskItem, daysList, teachPeriods) {
          for (const day of daysList) {
            for (const targetPeriod of teachPeriods) {
              if (isTeacherBusyForSlot(taskItem.teacher, day, targetPeriod, taskItem.room)) continue;
              const blockers = schedule.filter(s => s.day === day && s.periodIndex === targetPeriod.index && s.room === taskItem.room);
              if (blockers.length !== 1) continue;
              const blocker = blockers[0];
              if (blocker.isLocked || blocker.groupId) continue;

              const bKg = isKindergartenRoom(blocker.room);
              const bPeriods = (bKg ? ((serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0) ? serverData.periodsConfigKindergarten : getKindergartenDefaultPeriods()) : periodsConfig).filter(p => p.isTeaching);
              for (const altDay of daysList) {
                for (const altPeriod of bPeriods) {
                  if (altDay === day && altPeriod.index === targetPeriod.index) continue;
                  const altRoomBusy = schedule.some(s => s !== blocker && s.day === altDay && s.periodIndex === altPeriod.index && s.room === blocker.room);
                  if (altRoomBusy) continue;
                  if (isTeacherBusyForSlot(blocker.teacher, altDay, altPeriod, blocker.room, blocker)) continue;

                  blocker.day = altDay;
                  blocker.periodIndex = altPeriod.index;
                  blocker.periodName = altPeriod.periodName;
                  blocker.startTime = altPeriod.startTime || '';
                  blocker.endTime = altPeriod.endTime || '';
                  schedule.push({
                    day,
                    periodIndex: targetPeriod.index,
                    periodName: targetPeriod.periodName,
                    startTime: targetPeriod.startTime || '',
                    endTime: targetPeriod.endTime || '',
                    room: taskItem.room,
                    subjectCode: taskItem.subjectCode,
                    subject: taskItem.subject,
                    teacher: taskItem.teacher,
                    groupId: '',
                    isLocked: false
                  });
                  return true;
                }
              }
            }
          }
          return false;
        }

        //  แทนที่ตำแหน่งเดิม: เก็บเฉพาะวิชาที่ผู้ใช้ล็อคไว้ () โดยหากวิชานั้นมี fixedDay/fixedPeriod ในฐานข้อมูลตารางสอน ให้เคลียร์ตำแหน่งเก่าที่ไม่ตรงออก
        schedule = schedule.filter(s => {
          if (!s.isLocked) return false;
          let matchedW = workload.find(w => (w.subjectCode || "") === (s.subjectCode || "") && w.subject === s.subject && w.room === s.room && w.teacher === s.teacher);
          if (!matchedW) return false;
          if (matchedW.fixedDay && matchedW.fixedPeriod != null && matchedW.fixedPeriod !== "") {
            let multiSlots = parseFixedSlots(matchedW, periodsConfig);
            let isAtFixedPos = multiSlots.some(ms => ms.day === s.day && ms.periodIndex === s.periodIndex);
            if (!isAtFixedPos) return false; // เคลียร์ตำแหน่งเก่าที่ไม่ตรงกับพิกัดล็อคใหม่ในฐานข้อมูลตารางสอน
          }
          return true;
        });

        //  Pre-flight Locked Slot Audit: ตรวจสอบความขัดแย้งของวิชาที่ล็อคไว้ในฐานข้อมูลตารางสอน ป้องกันชนกันตั้งแต่ต้น (รองรับคาบเดี่ยว คาบติดกัน คาบที่ 0 และหลายวัน)
        let lockedTasks = workload.filter(t => t.fixedDay && t.fixedPeriod != null && t.fixedPeriod !== "");
        let lockedConflicts = [];

        // 1. ตรวจสอบว่าคาบที่ล็อคตกอยู่ในคาบเรียนจริงหรือไม่ (ไม่ตกพักเที่ยง หรือ นอกตาราง)
        lockedTasks.forEach(task => {
          let allSlots = parseFixedSlots(task, periodsConfig);
          allSlots.forEach(slot => {
            let pConfig = periodsConfig.find(p => p.index === slot.periodIndex);
            if (!pConfig || !pConfig.isTeaching) {
              let pLabel = slot.periodName || `คาบที่ ${slot.periodIndex}`;
              let msg = `วิชา ${task.subject} (ห้อง ${task.room}) ล็อควัน${slot.day} ${pLabel} ซึ่งเป็นช่วงกิจกรรม/พัก หรืออยู่นอกตาราง`;
              if (!lockedConflicts.includes(msg)) lockedConflicts.push(msg);
            }
          });
        });

        // 2. ตรวจสอบการชนกันระหว่างวิชาที่ล็อคในฐานข้อมูลตารางสอน ด้วยกันเอง (รองรับทั้งคาบเดี่ยว คาบติดกัน และหลายวัน)
        for (let i = 0; i < lockedTasks.length; i++) {
          for (let j = i + 1; j < lockedTasks.length; j++) {
            let t1 = lockedTasks[i];
            let t2 = lockedTasks[j];
            if (t1.fixedDay === t2.fixedDay && !isNaN(Number(t1.fixedPeriod)) && !isNaN(Number(t2.fixedPeriod)) && !String(t1.fixedPeriod).includes(',') && !String(t2.fixedPeriod).includes(',')) {
              let numSlots1 = Math.min(t1.consecutive || 1, t1.periods);
              let numSlots2 = Math.min(t2.consecutive || 1, t2.periods);
              let periods1 = [];
              for (let c = 0; c < numSlots1; c++) {
                let pCfg = resolvePeriodConfig(Number(t1.fixedPeriod) + c, periodsConfig);
                periods1.push(pCfg ? pCfg.index : (Number(t1.fixedPeriod) + c));
              }
              let periods2 = [];
              for (let c = 0; c < numSlots2; c++) {
                let pCfg = resolvePeriodConfig(Number(t2.fixedPeriod) + c, periodsConfig);
                periods2.push(pCfg ? pCfg.index : (Number(t2.fixedPeriod) + c));
              }
              
              let overlapping = periods1.filter(p => periods2.includes(p));
              if (overlapping.length > 0) {
                let sameGroup = (t1.groupId && t2.groupId && t1.groupId === t2.groupId);
                let overPStr = overlapping.map(pIdx => {
                  let pCfg = periodsConfig.find(p => p.index === pIdx);
                  return pCfg ? pCfg.periodName : `คาบ ${pIdx}`;
                }).join(', ');
                if (t1.teacher === t2.teacher && !sameGroup) {
                  let msg = `ครู${t1.teacher} ถูกล็อคซ้ำซ้อนในวัน${t1.fixedDay} ${overPStr} (ห้อง ${t1.room} และ ${t2.room})`;
                  if (!lockedConflicts.includes(msg)) lockedConflicts.push(msg);
                }
                if (t1.room === t2.room && !sameGroup) {
                  let msg = `ห้อง ${t1.room} ถูกล็อคซ้ำซ้อนในวัน${t1.fixedDay} ${overPStr} (วิชา ${t1.subject} และ ${t2.subject})`;
                  if (!lockedConflicts.includes(msg)) lockedConflicts.push(msg);
                }
              }
            }

            let slots1 = parseFixedSlots(t1, periodsConfig);
            let slots2 = parseFixedSlots(t2, periodsConfig);
            slots1.forEach(s1 => {
              let matchS2 = slots2.find(s2 => s2.day === s1.day && s2.periodIndex === s1.periodIndex);
              if (matchS2) {
                let sameGroup = (t1.groupId && t2.groupId && t1.groupId === t2.groupId);
                let pLabel = s1.periodName || `คาบที่ ${s1.periodIndex}`;
                if (t1.teacher === t2.teacher && !sameGroup) {
                  let msg = `ครู${t1.teacher} ถูกล็อคซ้ำซ้อนในวัน${s1.day} ${pLabel} (ห้อง ${t1.room} และ ${t2.room})`;
                  if (!lockedConflicts.includes(msg)) lockedConflicts.push(msg);
                }
                if (t1.room === t2.room && !sameGroup) {
                  let msg = `ห้อง ${t1.room} ถูกล็อคซ้ำซ้อนในวัน${s1.day} ${pLabel} (วิชา ${t1.subject} และ ${t2.subject})`;
                  if (!lockedConflicts.includes(msg)) lockedConflicts.push(msg);
                }
              }
            });
          }
        }

        // 3. ตรวจสอบชนกับวิชาเดิมที่ผู้ใช้ล็อคไว้ในตาราง (Existing Manual Locks)
        let existingManualLocks = schedule.filter(s => s.isLocked);
        lockedTasks.forEach(task => {
          let allSlots = parseFixedSlots(task, periodsConfig);
          allSlots.forEach(slot => {
            let conflictSlot = existingManualLocks.find(s => 
              s.day === slot.day && s.periodIndex === slot.periodIndex &&
              !(s.room === task.room && s.teacher === task.teacher && s.subject === task.subject && (task.subjectCode ? s.subjectCode === task.subjectCode : true)) &&
              !(task.groupId && s.groupId && s.groupId === task.groupId) &&
              (s.room === task.room || s.teacher === task.teacher)
            );
            if (conflictSlot) {
              let pLabel = slot.periodName || `คาบ ${slot.periodIndex}`;
              let msg = `วิชา ${task.subject} ในฐานข้อมูลตารางสอน ชนกับวิชา ${conflictSlot.subject} ที่ถูกล็อคไว้ในตารางเดิม (วัน${slot.day} ${pLabel})`;
              if (!lockedConflicts.includes(msg)) lockedConflicts.push(msg);
            }
          });
        });

        if (lockedConflicts.length > 0) {
          showToast('พบวิชาล็อคชนกัน', `ข้อมูลในฐานข้อมูลตารางสอน ขัดแย้งกันเอง:\n${lockedConflicts.slice(0, 2).join(' | ')} (กรุณาแก้ไขในฐานข้อมูลตารางสอน)`, 'error', 6000);
          return;
        }

        //  Pre-flight Capacity Check: ตรวจสอบภาระงานรวมของแต่ละห้อง และครูผู้สอน เทียบกับความจุคาบเรียนทั้งหมดในสัปดาห์
        let totalWeeklyTeachingSlots = teachingPeriods.length * days.length;
        let roomLoadMap = {};
        let teacherDistinctPeriodsMap = {};
        workload.forEach(task => {
          roomLoadMap[task.room] = (roomLoadMap[task.room] || 0) + task.periods;
          // นับภาระงานจริงของครู (วิชากลุ่มเดียวกันนับเป็นช่วงเวลาเดียว ไม่นับเบิ้ล)
          let gKey = (task.groupId && task.groupId.trim() !== "") ? `GROUP_${task.groupId.trim()}` : `TASK_${task.id}`;
          if (!teacherDistinctPeriodsMap[task.teacher]) teacherDistinctPeriodsMap[task.teacher] = {};
          teacherDistinctPeriodsMap[task.teacher][gKey] = Math.max(teacherDistinctPeriodsMap[task.teacher][gKey] || 0, task.periods);
        });
        let capacityIssues = [];
        for (let r in roomLoadMap) {
          if (roomLoadMap[r] > totalWeeklyTeachingSlots) {
            capacityIssues.push(`ห้อง ${r} มี ${roomLoadMap[r]} คาบ (เกินความจุสัปดาห์ละ ${totalWeeklyTeachingSlots} คาบ)`);
          }
        }
        for (let t in teacherDistinctPeriodsMap) {
          let tTotal = Object.values(teacherDistinctPeriodsMap[t]).reduce((a, b) => a + b, 0);
          if (tTotal > totalWeeklyTeachingSlots) {
            capacityIssues.push(`ครู${t} มีภาระสอน ${tTotal} คาบ (เกินความจุสัปดาห์ละ ${totalWeeklyTeachingSlots} คาบ)`);
          }
        }
        if (capacityIssues.length > 0) {
          showToast('ภาระงานเกินความจุ', `${capacityIssues.slice(0, 2).join(' | ')} (กรุณาปรับลดจำนวนคาบในฐานข้อมูลตารางสอน)`, 'error', 6500);
          return;
        }

        //  Pre-flight Group Consistency Audit: ตรวจสอบความสอดคล้องของวิชาใน Group ID เดียวกัน
        let groupAuditMap = {};
        workload.forEach(task => {
          if (task.groupId && task.groupId.trim() !== '') {
            let gId = task.groupId.trim();
            if (!groupAuditMap[gId]) groupAuditMap[gId] = [];
            groupAuditMap[gId].push(task);
          }
        });
        let groupIssues = [];
        for (let gId in groupAuditMap) {
          let tasks = groupAuditMap[gId];
          let periodCounts = new Set(tasks.map(t => t.periods));
          let consecCounts = new Set(tasks.map(t => t.consecutive || 1));
          if (periodCounts.size > 1) {
            groupIssues.push(`กลุ่ม ${gId}: มีจำนวนคาบไม่เท่ากัน (${[...periodCounts].join(', ')} คาบ)`);
          }
          if (consecCounts.size > 1) {
            groupIssues.push(`กลุ่ม ${gId}: มีการตั้งคาบติดกันไม่เท่ากัน (${[...consecCounts].join(', ')})`);
          }
          // ตรวจสอบครู 1 ท่านถูกผูกในกลุ่มเดียวกันแต่คนละห้องเรียน (ครูไม่สามารถสอน 2 ห้องพร้อมกันได้ ยกเว้นกลุ่มเรียนรวม Combined Class)
          let isCombined = gId.startsWith('GRP_COMB_') || gId.startsWith('รวมกลุ่ม') || gId.toLowerCase().includes('comb') || tasks.some(t => t.isCombined);
          if (!isCombined) {
            let teacherRoomMap = {};
            tasks.forEach(t => {
              if (!teacherRoomMap[t.teacher]) teacherRoomMap[t.teacher] = new Set();
              teacherRoomMap[t.teacher].add(t.room);
            });
            for (let teach in teacherRoomMap) {
              if (teacherRoomMap[teach].size > 1) {
                const sameSubject = tasks.every(t => t.subject === tasks[0].subject);
                if (!sameSubject) {
                  groupIssues.push(`กลุ่ม ${gId}: ครู${teach} ถูกผูกสอน ${teacherRoomMap[teach].size} ห้องพร้อมกันต่างวิชา (${[...teacherRoomMap[teach]].join(', ')})`);
                }
              }
            }
          }
        }
        if (groupIssues.length > 0) {
          showToast('คำเตือน Group ID', `${groupIssues.slice(0, 2).join(' | ')} (วิชาในกลุ่มควรมีคาบเท่ากัน)`, 'warning', 5000);
        }

        //  ล็อควิชาที่ระบุวันและคาบตายตัว (รองรับคาบเดี่ยว คาบติดกัน และหลายวัน โดยใช้ parseFixedSlots เป็นมาตรฐานเดียว 100%)
        workload.forEach(task => {
          if (task.fixedDay && task.fixedPeriod != null && task.fixedPeriod !== "") {
            let allFixedSlots = parseFixedSlots(task, periodsConfig);
            allFixedSlots.forEach(fs => {
              let pConfig = periodsConfig.find(p => p.index === fs.periodIndex);
              if (pConfig && pConfig.isTeaching) {
                let alreadyExists = schedule.some(s => s.day === fs.day && s.periodIndex === fs.periodIndex && s.room === task.room && s.teacher === task.teacher && s.subject === task.subject && (task.subjectCode ? s.subjectCode === task.subjectCode : true));
                if (!alreadyExists) {
                  schedule.push({ day: fs.day, periodIndex: fs.periodIndex, periodName: pConfig.periodName, room: task.room, subjectCode: task.subjectCode, subject: task.subject, teacher: task.teacher, isLocked: true, groupId: task.groupId || "" });
                }
              }
            });
          }
        });

        let groupedWorkload = {};
        workload.forEach(task => {
          let alreadyAssigned = getAssignedPeriodsCount(task);
          let remaining = task.periods - alreadyAssigned;
          
          if (remaining > 0) {
            hasNewDataToAssign = true;
            
            //  เช็ค GroupID หรือ คำสำคัญ Hybrid (เฉพาะที่มีครูสอนร่วมในห้องเดียวกันจริง ป้องกันสร้างกลุ่มปลอมให้วิชาปกติ)
            let hasCoTeacherInSameRoom = workload.some(other => other.id !== task.id && other.room === task.room && other.subject === task.subject);
            let isHybrid = hybridKeywords.some(kw => task.subject.includes(kw)) && hasCoTeacherInSameRoom;
            let groupKey = "";
            if (task.groupId && task.groupId !== "") {
                groupKey = `GROUP_${task.groupId}`;
            } else if (isHybrid) {
                // ผูกกับห้องเรียนด้วย เพื่อไม่ให้วิชาคำเดียวกันชนข้ามสายชั้นหรือข้ามห้อง
                groupKey = `HYBRID_${task.room}_${task.subjectCode}_${task.subject}`;
            } else {
                groupKey = `${task.subjectCode}_${task.subject}_${task.room}_${task.teacher}`;
            }

            if (!groupedWorkload[groupKey]) { 
                groupedWorkload[groupKey] = { 
                    maxPeriodsNeeded: 0, 
                    consecutiveReq: task.consecutive > 1 ? task.consecutive : 1, 
                    subItems: [],
                    generatedGroupId: task.groupId || (isHybrid ? `รวมกลุ่ม${task.room}-${task.subject}` : "")
                }; 
            }
            groupedWorkload[groupKey].subItems.push({ item: task, remaining: remaining });
            if (remaining > groupedWorkload[groupKey].maxPeriodsNeeded) { 
                groupedWorkload[groupKey].maxPeriodsNeeded = remaining; 
            }
          }
        });

        //  Constraint Priority Sorting: จัดเรียงคิวตามระดับความยาก (กลุ่ม/Co-teaching -> คาบติดกัน -> คาบเดี่ยว)
        let sortedGroupKeys = Object.keys(groupedWorkload).sort((a, b) => {
          let gA = groupedWorkload[a];
          let gB = groupedWorkload[b];
          let isGroupA = (gA.generatedGroupId && gA.generatedGroupId !== "") ? 1 : 0;
          let isGroupB = (gB.generatedGroupId && gB.generatedGroupId !== "") ? 1 : 0;
          if (isGroupA !== isGroupB) return isGroupB - isGroupA;
          if (gA.consecutiveReq !== gB.consecutiveReq) return gB.consecutiveReq - gA.consecutiveReq;
          return gB.maxPeriodsNeeded - gA.maxPeriodsNeeded;
        });

        for (let key of sortedGroupKeys) {
          let group = groupedWorkload[key];
          let assignedCount = 0;
          let attempts = 0;

          while (assignedCount < group.maxPeriodsNeeded && attempts < 5000) {
            attempts++;
            let rDay = days[Math.floor(Math.random() * days.length)];
            
            //  Day-Spreading Heuristic: เลี่ยงการลงวิชาเดิมซ้ำในวันเดียวกันสำหรับวิชาคาบเดี่ยว
            if (group.consecutiveReq === 1 && attempts < 3000) {
              let alreadyTaughtToday = group.subItems.some(sub => 
                schedule.some(s => s.day === rDay && s.room === sub.item.room && s.subject === sub.item.subject && (sub.item.subjectCode ? s.subjectCode === sub.item.subjectCode : true))
              );
              if (alreadyTaughtToday) continue;
            }

            //  Teacher Daily Load Balancing: เกลี่ยคาบสอนของครูต่อวัน ไม่ให้อัดแน่นเกิน 5 คาบ (นับคาบจริง distinct periods ป้องกัน Co-teaching ติดบล็อก)
            if (attempts < 3000) {
              let teacherOverloaded = group.subItems.some(sub => {
                let distinctTeacherPeriods = new Set(schedule.filter(s => s.day === rDay && s.teacher === sub.item.teacher).map(s => {
                  return isKindergartenRoom(s.room) ? `KG_${s.periodIndex}` : `PRI_${s.periodIndex}`;
                })).size;
                return distinctTeacherPeriods >= 5;
              });
              if (teacherOverloaded) continue;
            }

            //  Student Daily Load Balancing: เกลี่ยคาบเรียนของห้องเรียนต่อวัน ไม่ให้อัดแน่นเกิน 6 คาบ ป้องกันกระจุกตัว
            if (attempts < 2500) {
              let roomOverloaded = group.subItems.some(sub => {
                let distinctRoomPeriods = new Set(schedule.filter(s => s.day === rDay && s.room === sub.item.room).map(s => s.periodIndex)).size;
                return distinctRoomPeriods >= 6;
              });
              if (roomOverloaded) continue;
            }
            
            //  ป้องกันการสร้างคาบเกินความจำเป็น
            let currentRequiredSlots = Math.min(group.consecutiveReq, group.maxPeriodsNeeded - assignedCount);
            
            const sampleRoom = (group.subItems && group.subItems[0]) ? group.subItems[0].item.room : '';
            const isKgGroup = isKindergartenRoom(sampleRoom);
            const activeGroupPeriodsConfig = isKgGroup ? ((serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0) ? serverData.periodsConfigKindergarten : getKindergartenDefaultPeriods()) : periodsConfig;
            const groupTeachingPeriods = activeGroupPeriodsConfig.filter(p => p.isTeaching);

            let maxStartIndex = groupTeachingPeriods.length - currentRequiredSlots;
            if (maxStartIndex < 0) break; // วันนี้คาบไม่พอให้ลงคาบติดกันแล้ว
            
            //  กวาดคาบแบบ Slice (ต่อกัน)
            let rStartIdx = Math.floor(Math.random() * (maxStartIndex + 1));
            let selectedPeriods = groupTeachingPeriods.slice(rStartIdx, rStartIdx + currentRequiredSlots);
            
            //  ตรวจสอบว่าคาบเรียงติดกันจริงๆ (ไม่คร่อมพักเที่ยง หรือ พักเบรก)
            let isTrulyConsecutive = true;
            for (let i = 0; i < selectedPeriods.length - 1; i++) {
              if (selectedPeriods[i+1].index - selectedPeriods[i].index !== 1) {
                isTrulyConsecutive = false;
                break;
              }
            }
            if (!isTrulyConsecutive) continue; // ถ้าคาบคร่อมกัน ให้สุ่มหาใหม่

            let isCollision = false;
            let tempAssignments = [];

            for (let pOffset = 0; pOffset < selectedPeriods.length; pOffset++) {
                let targetPeriod = selectedPeriods[pOffset];
                for (let sub of group.subItems) {
                  //  ตรวจสอบคาบคงเหลือแบบแม่นยำรายคาบ ป้องกันการจัดเกิน (Zero Overbooking)
                  if ((assignedCount + pOffset) < sub.remaining) {
                    // ตรวจสอบห้องเรียนไม่ว่าง (ทั้งในตารางหลัก และในชุดชั่วคราวคาบเดียวกัน — ยกเว้นกลุ่ม GroupID เดียวกันเช่น Split Class)
                    let isRoomBusy = schedule.some(s => s.day === rDay && s.periodIndex === targetPeriod.index && s.room === sub.item.room && !(group.generatedGroupId && s.groupId === group.generatedGroupId)) ||
                                     (!group.generatedGroupId && tempAssignments.some(s => s.periodIndex === targetPeriod.index && s.room === sub.item.room && ((sub.item.subjectCode && s.subjectCode) ? s.subjectCode !== sub.item.subjectCode : s.subject !== sub.item.subject)));
                    
                    let isCombinedClass = group.generatedGroupId && (
                      group.generatedGroupId.startsWith('GRP_COMB_') ||
                      group.generatedGroupId.startsWith('รวมกลุ่ม') ||
                      group.generatedGroupId.toLowerCase().includes('comb') ||
                      group.generatedGroupId.toLowerCase().includes('รวม') ||
                      group.subItems.every(s => s.item.subject === group.subItems[0].item.subject)
                    );
                    let isTeacherBusy = schedule.some(s => {
                      if (s.day !== rDay) return false;
                      if (normalizeTeacher(s.teacher) !== normalizeTeacher(sub.item.teacher)) return false;
                      // กรณี Co-teaching หรือ Combined class ในกลุ่มเดียวกัน อนุญาตให้ลงได้
                      if (group.generatedGroupId && s.groupId === group.generatedGroupId) {
                        return false;
                      }
                      if (s.room === sub.item.room && s.subject === sub.item.subject && (sub.item.subjectCode ? s.subjectCode === sub.item.subjectCode : true)) {
                        return false;
                      }
                      const isSlotKg = isKindergartenRoom(s.room);
                      const isTargetKg = isKindergartenRoom(sub.item.room);
                      if (isSlotKg === isTargetKg) {
                        if (s.periodIndex === targetPeriod.index) return true;
                      }
                      if (s.startTime && s.endTime && targetPeriod.startTime && targetPeriod.endTime) {
                        return isTimeOverlapping(s.startTime, s.endTime, targetPeriod.startTime, targetPeriod.endTime);
                      }
                      return false;
                    }) || (!isCombinedClass && (
                      tempAssignments.some(s => s.periodIndex === targetPeriod.index && s.teacher === sub.item.teacher) ||
                      tempAssignments.some(s => {
                        if (normalizeTeacher(s.teacher) !== normalizeTeacher(sub.item.teacher)) return false;
                        const isSlotKg = isKindergartenRoom(s.room);
                        const isTargetKg = isKindergartenRoom(sub.item.room);
                        if (isSlotKg === isTargetKg) {
                          return s.periodIndex === targetPeriod.index;
                        }
                        if (s.startTime && s.endTime && targetPeriod.startTime && targetPeriod.endTime) {
                          return isTimeOverlapping(s.startTime, s.endTime, targetPeriod.startTime, targetPeriod.endTime);
                        }
                        return false;
                      })
                    ));
                    
                    if (isRoomBusy || isTeacherBusy) { isCollision = true; break; }
                    
                    tempAssignments.push({
                      day: rDay, periodIndex: targetPeriod.index, periodName: targetPeriod.periodName,
                      startTime: targetPeriod.startTime || '', endTime: targetPeriod.endTime || '',
                      room: sub.item.room, subjectCode: sub.item.subjectCode, subject: sub.item.subject,
                      teacher: sub.item.teacher, groupId: group.generatedGroupId
                    });
                  }
                }
                if(isCollision) break;
            }

            if (!isCollision && tempAssignments.length > 0) {
              tempAssignments.forEach(newSlot => {
                if (!schedule.some(s => s.day === newSlot.day && s.periodIndex === newSlot.periodIndex && s.room === newSlot.room && s.teacher === newSlot.teacher && s.subject === newSlot.subject && (newSlot.subjectCode ? s.subjectCode === newSlot.subjectCode : true))) {
                  schedule.push({...newSlot, isLocked: false}); 
                }
              });
              assignedCount += currentRequiredSlots; //  ขยับทีละจำนวนคาบติดกัน
            }
          }

          if (assignedCount < group.maxPeriodsNeeded && group.consecutiveReq === 1 && !group.generatedGroupId && group.subItems.length === 1) {
            const singleSub = group.subItems[0];
            const sKg = isKindergartenRoom(singleSub.item.room);
            const sPeriods = (sKg ? ((serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0) ? serverData.periodsConfigKindergarten : getKindergartenDefaultPeriods()) : periodsConfig).filter(p => p.isTeaching);
            while (assignedCount < group.maxPeriodsNeeded) {
              if (attemptAutoSwapRepair(singleSub.item, days, sPeriods)) {
                assignedCount++;
                autoSwappedCount++;
              } else {
                break;
              }
            }
          }

          if (assignedCount < group.maxPeriodsNeeded) {
            group.subItems.forEach(sub => {
              if (assignedCount < sub.remaining) failedToAssign.push(`- วิชา${sub.item.subject} ห้อง ${sub.item.room} ครู${sub.item.teacher}`);
            });
          }
        }

        window._lastAutoSwappedCount = autoSwappedCount;
        saveStateToLocal(false);
        updateFilterOptions();
        renderWorkloadList();
        renderTableDisplay();
        renderQualityReport();
        executeAutoSaveToDatabase();

        if (!hasNewDataToAssign) { 
          showToast("แจ้งเตือน", " ทุกวิชาถูกจัดครบ หรือวิชาที่เพิ่มใหม่ถูกจัดเรียบร้อยแล้ว", "info");
        } else if (failedToAssign.length > 0) { 
          showToast("แจ้งเตือน", "จัดวิชาบางส่วนลงตารางไม่สำเร็จ:\n" + [...new Set(failedToAssign)].join("\n"), "warning", 6000);
        } else { 
          const swapNote = autoSwappedCount > 0 ? ` (Auto-Swap ช่วยแก้ ${autoSwappedCount} คาบ)` : '';
          showStatus('จัดตารางสอนเรียบร้อยแล้ว' + swapNote); 
          showToast("สำเร็จ", "จัดตารางสอนเรียบร้อยแล้ว" + swapNote, "success");
        }
      })
      .withFailureHandler(err => {
        showStatus('ไม่สามารถจัดตารางได้: ' + err.message);
        showToast('ข้อผิดพลาด', 'เกิดข้อผิดพลาดในการโหลดข้อมูลสำหรับจัดตาราง: ' + err.message, 'error', 5500);
      })
      .loadSpreadsheetData();
    }

    async function clearSchedule() {
      if (!schedule || schedule.length === 0) {
        showToast('แจ้งเตือน', 'ไม่มีข้อมูลตารางสอนในระบบ', 'info', 2500);
        return;
      }
      let hasLocked = schedule.some(s => s.isLocked);
      if (hasLocked) {
        const choice = await showChoiceModal({
          title: 'ล้างข้อมูลตารางสอน',
          message: 'พบวิชาที่คุณทำการล็อคตำแหน่งไว้ () ในตาราง กรุณาเลือกรูปแบบที่ต้องการ:',
          subtext: ' การเลือก <b>"เก็บที่ล็อคไว้"</b> จะช่วยรักษาคาบล็อคที่คุณจัดไว้แล้วให้คงอยู่ตามเดิม',
          type: 'warning',
          icon: 'fa-lock',
          buttons: [
            { text: '<i class="fa-solid fa-filter-circle-xmark"></i> ล้างเฉพาะจัดอัตโนมัติ (เก็บที่ล็อค)', value: 'keep_locked', btnClass: 'btn-primary' },
            { text: '<i class="fa-solid fa-trash-can"></i> ล้างทั้งหมดรวมที่ล็อค', value: 'clear_all', btnClass: 'btn-danger' },
            { text: 'ยกเลิก', value: 'cancel', btnClass: 'btn-cancel' }
          ]
        });

        if (choice === 'keep_locked') {
          saveUndoSnapshot();
          schedule = schedule.filter(s => s.isLocked);
          if (serverData && serverData.workload && serverData.periodsConfig) {
            applyLockedTasksToSchedule(serverData.workload, serverData.periodsConfig);
          }
          saveStateToLocal();
          renderTableDisplay();
          renderWorkloadList();
          showStatus('ล้างเฉพาะวิชาอัตโนมัติเรียบร้อย');
          showToast('สำเร็จ', 'ล้างวิชาที่จัดอัตโนมัติเรียบร้อย (คงคาบที่ล็อคไว้)', 'info', 3000);
        } else if (choice === 'clear_all') {
          saveUndoSnapshot();
          refreshDataFromServer(true);
          showToast('สำเร็จ', 'ล้างตารางสอนทั้งหมดเรียบร้อย', 'info', 3000);
        }
      } else {
        const confirmed = await showConfirmModal({
          title: 'ยืนยันการล้างตารางสอน',
          message: 'คุณต้องการล้างข้อมูลตารางสอนทั้งหมดใช่หรือไม่?',
          subtext: 'ตารางสอนจะถูกล้างออกจากหน้าจอ (หากต้องการกู้คืนสามารถกดปุ่ม "ย้อนกลับ" ได้)',
          confirmText: '<i class="fa-solid fa-trash-can"></i> ล้างตารางทั้งหมด',
          cancelText: 'ยกเลิก',
          type: 'danger',
          icon: 'fa-trash-can'
        });

        if (confirmed) {
          saveUndoSnapshot();
          refreshDataFromServer(true);
          showToast('สำเร็จ', 'ล้างตารางสอนเรียบร้อย', 'info', 3000);
        }
      }
    }

    //  ระบบจัดกลุ่มข้อมูลวิชาสำหรับแสดงผลใน Sidebar (Consolidated Workload List)
    function getConsolidatedWorkloadList(workload) {
      if (!Array.isArray(workload)) return [];
      const list = [];
      const processedIds = new Set();

      workload.forEach(entry => {
        if (processedIds.has(entry.id)) return;

        let groupMembers = [];
        if (entry.groupId && entry.groupId.trim() !== "") {
          groupMembers = workload.filter(w => w.groupId === entry.groupId);
        } else {
          const hasCoTeacher = workload.some(other => other.id !== entry.id && other.room === entry.room && other.subject === entry.subject);
          const isHybrid = hybridKeywords.some(kw => entry.subject.includes(kw)) && hasCoTeacher;
          if (isHybrid || hasCoTeacher) {
            groupMembers = workload.filter(w => w.room === entry.room && w.subject === entry.subject && ((w.subjectCode || "") === (entry.subjectCode || "")));
          } else {
            groupMembers = [entry];
          }
        }

        groupMembers.forEach(m => processedIds.add(m.id));
        const primary = groupMembers[0];
        const teacherList = [...new Set(groupMembers.map(m => m.teacher).filter(Boolean))];
        const roomList = [...new Set(groupMembers.map(m => m.room).filter(Boolean))];

        list.push({
          id: primary.id,
          primary: primary,
          members: groupMembers,
          isGroup: groupMembers.length > 1,
          teachers: teacherList,
          rooms: roomList,
          sheetRow: primary.sheetRow,
          subjectCode: primary.subjectCode || "",
          subject: primary.subject || "",
          teacher: teacherList.join(', '),
          room: roomList.join(', '),
          periods: primary.periods || 1,
          consecutive: primary.consecutive || 1,
          groupId: primary.groupId || "",
          fixedDay: primary.fixedDay || "",
          fixedPeriod: primary.fixedPeriod != null ? primary.fixedPeriod : null
        });
      });

      return list;
    }

    function renderWorkloadList() {
      if(!serverData) return;

      const currentLevel = document.getElementById('educationLevel') ? document.getElementById('educationLevel').value : 'all';
      const searchKeyword = document.getElementById('sidebarSearchInput') ? document.getElementById('sidebarSearchInput').value.toLowerCase().trim() : "";

      //  โครงสร้างหมวดหมู่ระดับชั้นสำหรับแยกวิชาที่ต้องจัดสอน
      const levelGroups = {
        kindergarten: {
          key: 'kindergarten',
          name: 'ระดับปฐมวัย (อนุบาล)',
          tag: 'ปฐมวัย',
          icon: 'fa-solid fa-shapes',
          themeColor: '#db2777',
          bgColor: '#fdf2f8',
          borderColor: '#fbcfe8',
          badgeColor: '#be185d',
          items: [],
          totalPeriods: 0,
          assignedPeriods: 0
        },
        primary: {
          key: 'primary',
          name: 'ระดับประถมศึกษา (ป.1 - ป.6)',
          tag: 'ประถม',
          icon: 'fa-solid fa-school',
          themeColor: '#0284c7',
          bgColor: '#f0f9ff',
          borderColor: '#bae6fd',
          badgeColor: '#0369a1',
          items: [],
          totalPeriods: 0,
          assignedPeriods: 0
        },
        secondary: {
          key: 'secondary',
          name: 'ระดับมัธยมศึกษา (ม.1 - ม.6)',
          tag: 'มัธยม',
          icon: 'fa-solid fa-graduation-cap',
          themeColor: '#7c3aed',
          bgColor: '#f5f3ff',
          borderColor: '#ddd6fe',
          badgeColor: '#6d28d9',
          items: [],
          totalPeriods: 0,
          assignedPeriods: 0
        },
        other: {
          key: 'other',
          name: 'วิชาทั่วไป / กิจกรรมรวม',
          tag: 'ทั่วไป',
          icon: 'fa-solid fa-book-open',
          themeColor: '#475569',
          bgColor: '#f8fafc',
          borderColor: '#e2e8f0',
          badgeColor: '#334155',
          items: [],
          totalPeriods: 0,
          assignedPeriods: 0
        }
      };

      const consolidatedWorkload = getConsolidatedWorkloadList(serverData.workload);
      
      let overallTotalNeeded = 0;
      let overallTotalAssigned = 0;

      consolidatedWorkload.forEach(item => {
        let currentlyAssigned = getAssignedPeriodsCount(item.primary);
        const itemLevel = getWorkloadLevel(item);

        // นับสถิติรวมของระดับนั้น
        if (levelGroups[itemLevel]) {
          levelGroups[itemLevel].totalPeriods += (item.periods || 0);
          levelGroups[itemLevel].assignedPeriods += currentlyAssigned;
        }

        // กรองระดับชั้นตามตัวเลือกส่วนหัว
        if (currentLevel === 'kindergarten' && !item.rooms.some(r => isKindergartenRoom(r))) return;
        if (currentLevel === 'primary' && !item.rooms.some(r => isPrimaryRoom(r))) return;
        if (currentLevel === 'secondary' && !item.rooms.some(r => isSecondaryRoom(r))) return;
        if (currentLevel === 'primary_secondary' && item.rooms.every(r => isKindergartenRoom(r))) return;

        // กรองตามแท็บระดับชั้นใน Sidebar
        if (currentSidebarLevelFilter !== 'all' && currentSidebarLevelFilter !== itemLevel) return;

        overallTotalNeeded += (item.periods || 0);
        overallTotalAssigned += currentlyAssigned;

        // กรองตามแท็บสถานะ (All, Incomplete, Complete)
        if (currentWorkloadFilter === 'incomplete' && currentlyAssigned >= item.periods) return;
        if (currentWorkloadFilter === 'complete' && currentlyAssigned < item.periods) return;

        // ค้นหาตามคำสำคัญ
        const matchSubjectCode = String(item.subjectCode || '').toLowerCase().includes(searchKeyword);
        const matchSubject = String(item.subject || '').toLowerCase().includes(searchKeyword);
        const matchTeacher = (Array.isArray(item.teachers) && item.teachers.some(t => String(t || '').toLowerCase().includes(searchKeyword))) || String(item.teacher || '').toLowerCase().includes(searchKeyword);
        const matchRoom = (Array.isArray(item.rooms) && item.rooms.some(r => String(r || '').toLowerCase().includes(searchKeyword))) || String(item.room || '').toLowerCase().includes(searchKeyword);

        if (searchKeyword !== "" && !matchSubjectCode && !matchSubject && !matchTeacher && !matchRoom) return;

        let badgeColor = currentlyAssigned >= item.periods ? 'background:#dcfce7;color:#15803d;' : 'background:#e2e8f0;color:#475569;';
        
        let activeSlots = [];
        if (item.isGroup && item.groupId) {
          activeSlots = schedule.filter(s => s.groupId === item.groupId);
        } else {
          activeSlots = schedule.filter(s => s.subjectCode === item.subjectCode && s.subject === item.subject && item.teachers.includes(s.teacher) && item.rooms.includes(s.room));
        }

        // รวมคาบที่จัดแล้วแบบไม่ซ้ำวัน/คาบ
        const uniqueActiveSlots = [];
        const seenSlotKeys = new Set();
        activeSlots.forEach(s => {
          const k = `${s.day}_${s.periodIndex}`;
          if (!seenSlotKeys.has(k)) {
            seenSlotKeys.add(k);
            uniqueActiveSlots.push(s);
          }
        });

        let detailsHtml = "";
        if (uniqueActiveSlots.length > 0) {
          detailsHtml = `<div class="assigned-details-container" id="details_task_${item.id}">`;
          uniqueActiveSlots.forEach((slot, innerIdx) => {
            let lockStatus = slot.isLocked ? "" : "";
            detailsHtml += `<div class="assigned-item-row"><span>${lockStatus} ${slot.day} คาบ ${slot.periodName}</span>
                <button class="btn-withdraw-single" onclick="withdrawSingleTask(${item.id}, '${slot.day}', ${slot.periodIndex}, '${slot.teacher}', '${slot.room}')">ถอนคาบ</button></div>`;
          });
          detailsHtml += `</div>`;
        }
        
        let indicatorHTML = "";
        if(item.groupId) {
          indicatorHTML += `<span style="color:#7e22ce; font-weight:bold; display:inline-block; margin-right:5px;"><i class="fa-solid fa-users-rectangle"></i> กลุ่ม: ${escapeHtml(item.groupId)} (${item.members.length} ท่าน)</span>`;
        } else if(item.isGroup) {
          indicatorHTML += `<span style="color:#7e22ce; font-weight:bold; display:inline-block; margin-right:5px;"><i class="fa-solid fa-users-rectangle"></i> ครูคู่สอน (${item.members.length} ท่าน)</span>`;
        }
        
        if(item.consecutive > 1) indicatorHTML += `<span style="color:#ea580c; font-weight:bold; display:inline-block; margin-right:5px;"><i class="fa-solid fa-link"></i> ${item.consecutive} คาบติด</span>`;
        if(item.fixedDay && item.fixedPeriod != null && item.fixedPeriod !== "") {
          let fixedText = formatFixedSlotsText(item.primary);
          if (!fixedText) fixedText = `ล็อค: ${item.fixedDay} คาบ ${item.fixedPeriod}`;
          indicatorHTML += `<span style="color:#0284c7; font-weight:bold; display:inline-block;"><i class="fa-solid fa-lock"></i> ${escapeHtml(fixedText)}</span>`;
        }

        const teacherIcon = item.isGroup ? '<i class="fa-solid fa-users" style="color: #6366f1;"></i>' : '<i class="fa-solid fa-user"></i>';
        const groupCountBadge = item.isGroup ? `<span style="background: #ede9fe; color: #6b21a8; font-size: 10px; padding: 1px 6px; border-radius: 4px; margin-left: 4px; font-weight: 700;">${item.members.length} คน</span>` : '';
        const levelTag = `<span class="workload-level-tag tag-${itemLevel}"><i class="${levelGroups[itemLevel].icon}"></i> ${levelGroups[itemLevel].tag}</span>`;

        const cardHtml = `<div class="item-add level-${itemLevel}" draggable="true" ondragstart="evDragStart(event, 'LEFT', '${item.id}')">
          <div class="badge-count" style="${badgeColor}" onclick="toggleDetailsContainer(event, ${item.id})" title="คลิกเพื่อดูคาบที่จัดแล้ว/เลือกถอน">${currentlyAssigned}/${item.periods} คาบ <i class="fa-solid fa-chevron-down" style="font-size:8px;"></i></div>
          <b>${item.subjectCode ? item.subjectCode + ' ' : ''}${item.subject}${levelTag}</b>
          <span>${teacherIcon} ${escapeHtml(item.teacher)}${groupCountBadge} | ห้อง ${escapeHtml(item.room)}</span>
          ${indicatorHTML !== "" ? `<div style="margin-top:4px; font-size:10px;">${indicatorHTML}</div>` : ""}
          <div class="item-actions">
            <button class="btn-settings" onclick="openSettingsModal(event, ${item.id})" title="แก้ไขข้อมูลวิชาและเงื่อนไข"><i class="fa-solid fa-gear"></i></button>
            <button class="btn-item-delete" onclick="deleteWorkloadDirect(event, ${item.id})" title="ลบวิชานี้ออกจากฐานข้อมูล"><i class="fa-solid fa-trash-can"></i></button>
          </div>
          ${detailsHtml}
        </div>`;

        if (levelGroups[itemLevel]) {
          levelGroups[itemLevel].items.push(cardHtml);
        } else {
          levelGroups.other.items.push(cardHtml);
        }
      });

      //  อัปเดตแถบความคืบหน้าของระดับที่กำลังแสดง
      let percent = overallTotalNeeded > 0 ? Math.min(100, Math.round((overallTotalAssigned / overallTotalNeeded) * 100)) : 0;
      let remaining = Math.max(0, overallTotalNeeded - overallTotalAssigned);

      let summaryLabel = document.getElementById('progressSummaryLabel');
      let percentLabel = document.getElementById('progressPercentLabel');
      let progressBar = document.getElementById('sidebarProgressBar');

      let levelPrefix = "";
      if (currentSidebarLevelFilter === 'kindergarten') levelPrefix = "ปฐมวัย: ";
      else if (currentSidebarLevelFilter === 'primary') levelPrefix = "ประถม: ";
      else if (currentSidebarLevelFilter === 'secondary') levelPrefix = "มัธยม: ";

      if (summaryLabel) summaryLabel.textContent = `${levelPrefix}จัดแล้ว ${overallTotalAssigned} / ${overallTotalNeeded} คาบ`;
      if (percentLabel) percentLabel.textContent = `${percent}% | เหลือ ${remaining} คาบ`;
      if (progressBar) progressBar.style.width = `${percent}%`;

      //  ประกอบ HTML แบ่งตามหมวดหมู่ระดับชั้น (Section Accordions)
      let html = "";
      let totalVisibleCards = 0;
      const groupKeys = ['kindergarten', 'primary', 'secondary', 'other'];

      groupKeys.forEach(gk => {
        const group = levelGroups[gk];
        if (group.items.length === 0) return;

        totalVisibleCards += group.items.length;
        const isCollapsed = collapsedLevels[gk] === true;

        html += `<div class="workload-level-section" id="section_${group.key}">
          <div class="workload-level-header" onclick="toggleLevelCollapse('${group.key}')" style="background:${group.bgColor}; border:1px solid ${group.borderColor};">
            <div class="workload-level-title" style="color:${group.themeColor};">
              <i class="${group.icon}"></i>
              <span>${group.name}</span>
              <span class="workload-level-badge" style="background:white; color:${group.badgeColor}; border:1px solid ${group.borderColor};">
                ${group.assignedPeriods}/${group.totalPeriods} คาบ (${group.items.length} วิชา)
              </span>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              ${group.assignedPeriods >= group.totalPeriods ? '<span style="color:#16a34a; font-size:10px; font-weight:bold;"><i class="fa-solid fa-circle-check"></i> ครบแล้ว</span>' : ''}
              <i class="fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}" id="collapse_icon_${group.key}" style="color:${group.themeColor}; font-size:11px;"></i>
            </div>
          </div>
          <div class="workload-level-body" id="level_body_${group.key}" style="display:${isCollapsed ? 'none' : 'block'};">
            ${group.items.join('')}
          </div>
        </div>`;
      });

      if (totalVisibleCards === 0) {
        let emptyMsg = searchKeyword !== "" ? "ไม่พบข้อมูลวิชาที่ค้นหา" : (currentWorkloadFilter === 'incomplete' ? "จัดครบทุกวิชาแล้ว!" : "ไม่พบข้อมูลวิชาในระดับชั้นนี้");
        html = `<div style="text-align:center; padding:20px; color:#94a3b8; font-size:12px;">${emptyMsg}</div>`;
      }
      document.getElementById('workloadList').innerHTML = html;
    }

    function toggleDetailsContainer(event, id) {
      event.stopPropagation();
      let container = document.getElementById(`details_task_${id}`);
      if (container) container.style.display = container.style.display === "block" ? "none" : "block";
    }

    async function withdrawSingleTask(id, day, periodIndex, teacher, room) {
      let task = serverData.workload.find(w => w.id === id);
      const isGroup = task && task.groupId && task.groupId !== "";
      const subjectLabel = task ? `${task.subjectCode ? task.subjectCode + ' ' : ''}${task.subject}` : 'วิชานี้';

      const confirmed = await showConfirmModal({
        title: 'ยืนยันการถอนคาบสอน',
        message: `คุณต้องการถอนคาบ <b>"${subjectLabel}"</b> (${day} คาบที่ ${periodIndex + 1}) ออกจากตารางใช่หรือไม่?`,
        subtext: isGroup ? ` <b>วิชานี้อยู่ในกลุ่ม (${task.groupId}):</b> วิชาคู่กลุ่มทั้งหมดในคาบนี้จะถูกถอนออกพร้อมกัน` : '',
        confirmText: '<i class="fa-solid fa-arrow-rotate-left"></i> ยืนยันถอนคาบ',
        cancelText: 'ยกเลิก',
        type: 'warning',
        icon: 'fa-calendar-xmark'
      });

      if (!confirmed) return;

      saveUndoSnapshot();
      if (task && task.groupId && task.groupId !== "") { 
        schedule = schedule.filter(s => !(s.day === day && s.periodIndex === periodIndex && s.groupId === task.groupId));
      } else { 
        schedule = schedule.filter(s => !(s.day === day && s.periodIndex === periodIndex && s.teacher === teacher && s.room === room && (task ? (s.subject === task.subject && (task.subjectCode ? s.subjectCode === task.subjectCode : true)) : true))); 
      }
      saveStateToLocal();
      renderTableDisplay();
      renderWorkloadList();
      showStatus('ถอนวิชาเรียบร้อย!');
      showToast('สำเร็จ', 'ถอนคาบสอนออกจากตารางเรียบร้อย', 'info', 2500);
    }

    //  ระบบตรวจสอบระดับชั้นอนุบาล (Kindergarten & Early Childhood Engine)
    function isKindergartenRoom(room) {
      if (!room) return false;
      const r = String(room).trim().toLowerCase();
      if (/^ป[\.\s]*\d/i.test(r) || /^ม[\.\s]*\d/i.test(r)) return false;
      if (/^อ[\.\s]*\d/i.test(r)) return true;
      if (/^(kg|k)[\.\s]*\d/i.test(r)) return true;
      if (/^pre[\s\-_]?(k|kg|kindergarten)/i.test(r)) return true;
      if (r.startsWith('อนุบาล') || r.startsWith('ปฐมวัย') || r.startsWith('เตรียมอนุบาล')) return true;
      if (r.includes('อนุบาล') || r.includes('ปฐมวัย') || r.includes('cec') || r.includes('kindergarten') || r.includes('pre-k') || r.includes('prek')) return true;
      return false;
    }

    //  ระบบตรวจสอบระดับชั้นประถมศึกษา (Primary Engine ป.1 - ป.6)
    function isPrimaryRoom(room) {
      if (!room) return false;
      const r = String(room).trim().toLowerCase();
      if (isKindergartenRoom(r)) return false;
      if (/^ป[\.\s]*\d/i.test(r)) return true;
      if (/^p[\.\s]*[1-6](\D|$)/i.test(r)) return true;
      if (r.startsWith('ประถม') || r.includes('ประถมศึกษา') || r.includes('primary')) return true;
      return false;
    }

    //  ระบบตรวจสอบระดับชั้นมัธยมศึกษา (Secondary Engine ม.1 - ม.6)
    function isSecondaryRoom(room) {
      if (!room) return false;
      const r = String(room).trim().toLowerCase();
      if (isKindergartenRoom(r) || isPrimaryRoom(r)) return false;
      if (/^ม[\.\s]*\d/i.test(r)) return true;
      if (/^(m|s)[\.\s]*([1-6]|\d)(\D|$)/i.test(r)) return true;
      if (r.startsWith('มัธยม') || r.includes('มัธยมศึกษา') || r.includes('secondary') || r.includes('high')) return true;
      return false;
    }

    //  ระบบตรวจสอบกิจกรรมลูกเสือ/เนตรนารี (Scout Activity Exception Engine)
    // ยกเว้นกิจกรรมลูกเสือ ที่ไม่จำเป็นต้องขึ้นห้องในตารางเรียนตารางสอน
    function isScoutSubject(subjectName) {
      if (!subjectName) return false;
      const s = String(subjectName).trim().toLowerCase();
      return /ลูกเสือ|เนตรนารี|ยุวกาชาด|บำเพ็ญประโยชน์|scout/i.test(s);
    }

    //  ฟังก์ชันคำนวณช่วงเวลาและการเหลื่อมซ้อนของคาบเรียนข้ามระดับชั้น (Time-based Period Alignment Engine)
    function timeToMinutes(timeStr) {
      if (!timeStr || typeof timeStr !== 'string') return -1;
      const parts = timeStr.trim().split(':');
      if (parts.length < 2) return -1;
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (isNaN(h) || isNaN(m)) return -1;
      return h * 60 + m;
    }

    function isTimeOverlapping(s1, e1, s2, e2) {
      const start1 = timeToMinutes(s1);
      const end1 = timeToMinutes(e1);
      const start2 = timeToMinutes(s2);
      const end2 = timeToMinutes(e2);
      if (start1 < 0 || end1 < 0 || start2 < 0 || end2 < 0) return false;
      return (start1 < end2 && start2 < end1);
    }

    function getOverlapMinutes(s1, e1, s2, e2) {
      const start1 = timeToMinutes(s1);
      const end1 = timeToMinutes(e1);
      const start2 = timeToMinutes(s2);
      const end2 = timeToMinutes(e2);
      if (start1 < 0 || end1 < 0 || start2 < 0 || end2 < 0) return 0;
      return Math.max(0, Math.min(end1, end2) - Math.max(start1, start2));
    }

    //  แมปคาบสอนต่างระดับชั้นเข้ากับตารางเป้าหมายด้วยช่วงเวลาจริง (Time-based Period Alignment)
    function isMatchingPeriodByTime(slot, targetPeriod, targetPeriodsConfig) {
      if (!slot || !targetPeriod) return false;
      if (!targetPeriod.isTeaching) return false;

      const teachingPeriods = (targetPeriodsConfig || []).filter(tp => tp.isTeaching);
      if (teachingPeriods.length === 0) return slot.periodIndex === targetPeriod.index;

      // 1. ถ้ามีเวลาชัดเจน: คำนวณช่วงเวลาเหลื่อมซ้อนที่มากที่สุด (Max Time Overlap)
      if (slot.startTime && slot.endTime) {
        let maxOverlap = 0;
        let bestPeriod = null;
        teachingPeriods.forEach(tp => {
          if (tp.startTime && tp.endTime) {
            const overlap = getOverlapMinutes(slot.startTime, slot.endTime, tp.startTime, tp.endTime);
            if (overlap > maxOverlap) {
              maxOverlap = overlap;
              bestPeriod = tp;
            } else if (overlap === maxOverlap && overlap > 0 && bestPeriod) {
              if (slot.periodName && tp.periodName && slot.periodName.trim() === tp.periodName.trim()) {
                bestPeriod = tp;
              }
            }
          }
        });
        if (bestPeriod) {
          return bestPeriod.index === targetPeriod.index;
        }
      }

      // 2. Fallback: แมปตามเลขคาบ/ชื่อคาบ (เช่น คาบ 1 ตรง คาบ 1)
      if (slot.periodName && targetPeriod.periodName) {
        const cleanSlotPName = String(slot.periodName).replace(/[^\d]/g, '');
        const cleanTargetPName = String(targetPeriod.periodName).replace(/[^\d]/g, '');
        if (cleanSlotPName && cleanTargetPName && cleanSlotPName === cleanTargetPName) {
          return true;
        }
      }

      return false;
    }

    //  ระบบจำแนกระดับชั้นของรายวิชาที่ต้องจัดสอน (Workload Education Level Classifier)
    function getWorkloadLevel(item) {
      if (!item) return 'other';
      const rooms = (item.rooms && item.rooms.length > 0) ? item.rooms : [item.room || ''];
      if (rooms.some(r => isKindergartenRoom(r))) return 'kindergarten';
      if (rooms.some(r => isPrimaryRoom(r))) return 'primary';
      if (rooms.some(r => isSecondaryRoom(r))) return 'secondary';
      if (item.subjectCode) {
        const sc = String(item.subjectCode).trim().toLowerCase();
        if (sc.startsWith('kg') || sc.startsWith('prek') || sc.startsWith('k')) return 'kindergarten';
        const m = sc.match(/^[ก-ฮa-z]+([1-3])\d{4}$/i);
        if (m) {
          if (m[1] === '1') return 'primary';
          if (m[1] === '2' || m[1] === '3') return 'secondary';
        }
      }
      if (item.subject) {
        const s = String(item.subject).toLowerCase();
        if (s.includes('อนุบาล') || s.includes('ปฐมวัย') || s.includes('pre-k')) return 'kindergarten';
        if (s.includes('ประถม')) return 'primary';
        if (s.includes('มัธยม')) return 'secondary';
      }
      return 'other';
    }

    function getKindergartenDefaultPeriods() {
      const defaults = [
        { periodName: "Child Development Activity", startTime: "07:30", endTime: "08:30", activity: "Child Development Activity", isTeaching: false },
        { periodName: "Morning Energy Boost",       startTime: "08:30", endTime: "09:00", activity: "Morning Energy Boost",       isTeaching: false },
        { periodName: "คาบ 1",                      startTime: "09:00", endTime: "09:40", activity: "",                          isTeaching: true },
        { periodName: "คาบ 2",                      startTime: "09:40", endTime: "10:20", activity: "",                          isTeaching: true },
        { periodName: "Movement Activity",          startTime: "10:20", endTime: "10:30", activity: "Movement Activity",          isTeaching: false },
        { periodName: "คาบ 3",                      startTime: "10:30", endTime: "11:10", activity: "",                          isTeaching: true },
        { periodName: "Happy Lunch Time",           startTime: "11:10", endTime: "11:40", activity: "Happy Lunch Time",           isTeaching: false },
        { periodName: "Beautiful Smile, Bright Teeth", startTime: "11:40", endTime: "11:50", activity: "Beautiful Smile, Bright Teeth", isTeaching: false },
        { periodName: "Bedtime Story",              startTime: "11:50", endTime: "13:00", activity: "Bedtime Story",              isTeaching: false },
        { periodName: "คาบ 4",                      startTime: "13:00", endTime: "13:40", activity: "",                          isTeaching: true },
        { periodName: "คาบ 5",                      startTime: "13:40", endTime: "14:20", activity: "",                          isTeaching: true },
        { periodName: "Afternoon Snack",            startTime: "14:20", endTime: "14:35", activity: "Afternoon Snack",            isTeaching: false },
        { periodName: "คาบ 6",                      startTime: "14:35", endTime: "15:15", activity: "",                          isTeaching: true },
        { periodName: "คาบ 7",                      startTime: "15:15", endTime: "16:00", activity: "",                          isTeaching: true }
      ];
      return defaults.map((p, idx) => ({
        index: idx,
        periodName: p.periodName,
        startTime: p.startTime,
        endTime: p.endTime,
        activity: p.activity,
        rawName: p.periodName,
        time: `${p.startTime} - ${p.endTime}`,
        isTeaching: p.isTeaching
      }));
    }

    function getActivePeriodsConfig(room, teacher) {
      if (room && isKindergartenRoom(room)) {
        return (serverData && serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0)
          ? serverData.periodsConfigKindergarten
          : getKindergartenDefaultPeriods();
      }
      if (teacher) {
        const tInfo = getTeacherLevelInfo(teacher);
        if (tInfo.primaryCategory === 'kindergarten' || (tInfo.isKg && !tInfo.isPri && !tInfo.isSec)) {
          return (serverData && serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0)
            ? serverData.periodsConfigKindergarten
            : getKindergartenDefaultPeriods();
        }
        if (typeof schedule !== 'undefined' && Array.isArray(schedule)) {
          const kgSlots = schedule.filter(s => s.teacher === teacher && isKindergartenRoom(s.room)).length;
          const otherSlots = schedule.filter(s => s.teacher === teacher && !isKindergartenRoom(s.room)).length;
          if (kgSlots > 0 && otherSlots === 0) {
            return (serverData && serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0)
              ? serverData.periodsConfigKindergarten
              : getKindergartenDefaultPeriods();
          }
        }
        return (serverData && serverData.periodsConfig) ? serverData.periodsConfig : [];
      }
      const levelSelect = document.getElementById('educationLevel');
      const levelVal = levelSelect ? levelSelect.value : 'all';
      if (levelVal === 'kindergarten') {
        return (serverData && serverData.periodsConfigKindergarten && serverData.periodsConfigKindergarten.length > 0)
          ? serverData.periodsConfigKindergarten
          : getKindergartenDefaultPeriods();
      }
      return (serverData && serverData.periodsConfig) ? serverData.periodsConfig : [];
    }

    //  ดึงข้อมูลคาบสอนในแต่ละเซลล์ (Unified Schedule Cell Slot Extractor)
    // รองรับ 1 ครูต่อ 1 ตารางสอน: ดึงคาบสอนข้ามสายชั้น (อนุบาล, ประถม, มัธยม) เข้ามาแสดงผลในตารางเดียวกันอย่างสมบูรณ์
    function getSlotsForCell(type, filterVal, day, periodObj, isKgTable) {
      if (!periodObj || !periodObj.isTeaching || !filterVal) return [];
      if (type === 'room') {
        return (typeof schedule !== 'undefined' && Array.isArray(schedule))
          ? schedule.filter(s => s.day === day && s.periodIndex === periodObj.index && s.room === filterVal)
          : [];
      }
      // type === 'teacher'
      if (typeof schedule === 'undefined' || !Array.isArray(schedule)) return [];
      return schedule.filter(s => {
        if (s.day !== day) return false;
        if (normalizeTeacher(s.teacher) !== normalizeTeacher(filterVal)) return false;
        
        const isSlotKg = isKindergartenRoom(s.room);
        if (isKgTable) {
          if (isSlotKg) {
            return s.periodIndex === periodObj.index;
          } else {
            return isMatchingPeriodByTime(s, periodObj, serverData.periodsConfigKindergarten);
          }
        } else {
          if (!isSlotKg) {
            return s.periodIndex === periodObj.index;
          } else {
            return isMatchingPeriodByTime(s, periodObj, serverData.periodsConfig);
          }
        }
      });
    }

    //  ระบบจัดการชื่อครูตารางอนุบาลภาษาอังกฤษแบบ Conventional ดึงตรงจาก Master DB (1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY)
    // ยกเลิกการสะกดตามหลักราชบัณฑิตยสภา (RTGS) ออกอย่างเด็ดขาดตามคำสั่งผู้ใช้
    let homeroomTeachersMap = {};
    try {
      const savedHomeroomLocal = localStorage.getItem('sitabutr_homeroom_teachers');
      if (savedHomeroomLocal) homeroomTeachersMap = JSON.parse(savedHomeroomLocal);
    } catch (e) {
      homeroomTeachersMap = {};
    }

    /**
     * ดึงชื่อครูในตารางอนุบาลเป็นภาษาอังกฤษแบบ Conventional โดยตรงจาก Master Spreadsheet 1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY
     * ไม่ต้องแปลงเอง และยกเลิกการสะกดตามหลักราชบัณฑิตยสภาออก
     */
    function getKindergartenTeacherName(rawName) {
      if (!rawName) return '';
      const clean = String(rawName).trim();
      if (!clean) return '';

      // พจนานุกรมชื่อครูภาษาอังกฤษแบบ Conventional จากฐานข้อมูลหลัก 1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY
      const conventionalMasterMap = {
        'ปนันท์ โอสถ': 'Miss.Panan Otket',
        'ปนันท์': 'Miss.Panan Otket',
        'ครูปนันท์ โอสถ': 'Miss.Panan Otket',
        'ครูปนันท์': 'Miss.Panan Otket',
        'อัครพล ยิ่งเจริญ': 'Mr. Akraphol Yingcharoen',
        'อัครพล': 'Mr. Akraphol Yingcharoen',
        'ครูอัครพล': 'Mr. Akraphol Yingcharoen',
        'ครูอัครพล ยิ่งเจริญ': 'Mr. Akraphol Yingcharoen',
        'ศิริพร คงทอง': 'Mrs. Siriphorn Khongthon',
        'ศิริพร คงทน': 'Mrs. Siriphorn Khongthon',
        'ศิริพร': 'Mrs. Siriphorn Khongthon',
        'ครูศิริพร': 'Mrs. Siriphorn Khongthon',
        'ครูศิริพร คงทอง': 'Mrs. Siriphorn Khongthon',
        'ครูศิริพร คงทน': 'Mrs. Siriphorn Khongthon',
        'วรรณา ทองดี': 'Miss Wanna Thongdee',
        'วรรณา': 'Miss Wanna Thongdee',
        'ครูวรรณา': 'Miss Wanna Thongdee',
        'ครูวรรณา ทองดี': 'Miss Wanna Thongdee',
        'กานต์ขวัญ แซ่ลิ้ม': 'Miss Kankhwan Saelim',
        'กานต์ขวัญ': 'Miss Kankhwan Saelim',
        'ครูกานต์ขวัญ': 'Miss Kankhwan Saelim',
        'ครูกานต์ขวัญ แซ่ลิ้ม': 'Miss Kankhwan Saelim',
        'สมชาย ใจดี': 'Mr. Somchai Jaidi',
        'สมชาย': 'Mr. Somchai Jaidi',
        'ครูสมชาย': 'Mr. Somchai Jaidi',
        'สมหญิง มีสุข': 'Miss Somying Misuk',
        'สมหญิง': 'Miss Somying Misuk',
        'ครูสมหญิง': 'Miss Somying Misuk',
        'ชัยพฤกษ์ ขวัญเมือง': 'Mr. Chaiphruek Khwanmueang',
        'ชัยพฤกษ์': 'Mr. Chaiphruek Khwanmueang',
        'ครูชัยพฤกษ์': 'Mr. Chaiphruek Khwanmueang',
        'ครูชัยพฤกษ์ ขวัญเมือง': 'Mr. Chaiphruek Khwanmueang',
        'สนอง': 'Mr. Sanong',
        'ครูสนอง': 'Mr. Sanong',
        'มลุลี': 'Miss Malulee',
        'ครูมลุลี': 'Miss Malulee',
        'สุมาลี': 'Miss Sumalee',
        'ครูสุมาลี': 'Miss Sumalee',
        'สุชาดา': 'Miss Suchada',
        'ครูสุชาดา': 'Miss Suchada',
        'ณัฐวรรณ': 'Miss Nattawan',
        'ครูณัฐวรรณ': 'Miss Nattawan',
        'มาลี รักเรียน': 'Miss Mali Rakrian',
        'นางสาวมาลี รักเรียน': 'Miss Mali Rakrian',
        'สุรชัย ใจดี': 'Mr. Surachai Jaidi',
        'นายสุรชัย ใจดี': 'Mr. Surachai Jaidi'
      };

      // 1. ดึงจากฐานข้อมูลภายนอก 1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY โดยตรง
      const teacherList = (serverData && serverData.externalEntities && Array.isArray(serverData.externalEntities.teachers))
        ? serverData.externalEntities.teachers
        : (typeof externalEntities !== 'undefined' && externalEntities && Array.isArray(externalEntities.teachers) ? externalEntities.teachers : []);

      if (teacherList.length > 0) {
        const cleanLower = clean.toLowerCase();
        const cleanNoPfx = clean.replace(/^(ครู|นาย|นางสาว|นาง|ดร\.|อาจารย์|mr\.|mrs\.|ms\.|miss\.|master)\s*/i, '').trim().toLowerCase();

        const matched = teacherList.find(t => {
          const fn = (t.firstName || '').toLowerCase();
          const ln = (t.lastName || '').toLowerCase();
          const dn = (t.displayName || '').toLowerCase();
          const fnFull = (t.fullName || '').toLowerCase();
          const fnEn = (t.fullNameEn || '').toLowerCase();
          const fnEnFirst = (t.firstNameEn || '').toLowerCase();
          const fnEnLast = (t.lastNameEn || '').toLowerCase();
          const code = (t.code || '').toLowerCase();

          return fnFull === cleanLower ||
                 dn === cleanLower ||
                 fnEn === cleanLower ||
                 (cleanNoPfx && (dn === cleanNoPfx || fn === cleanNoPfx || fnEnFirst === cleanNoPfx)) ||
                 (code && code === cleanLower);
        });

        if (matched) {
          // ดึงชื่อ Conventional English จากชีต 1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY โดยตรง
          if (matched.fullNameEn && matched.fullNameEn !== '-' && /^[A-Za-z\s\.\,\-\'\(\)]+$/.test(matched.fullNameEn)) {
            return matched.fullNameEn;
          }
          if (matched.firstNameEn && matched.firstNameEn !== '-' && /^[A-Za-z]/.test(matched.firstNameEn)) {
            let pfxEn = (matched.prefix === 'นาย' ? 'Mr. ' : (matched.prefix === 'นางสาว' || matched.prefix === 'น.ส.' ? 'Miss ' : (matched.prefix === 'นาง' ? 'Mrs. ' : (matched.prefix === 'ดร.' ? 'Dr. ' : ''))));
            if (!pfxEn && /^ครู\s*/i.test(clean)) pfxEn = 'Teacher ';
            const lnEnStr = (matched.lastNameEn && matched.lastNameEn !== '-') ? ` ${matched.lastNameEn}` : '';
            return `${pfxEn}${matched.firstNameEn}${lnEnStr}`.trim();
          }
        }
      }

      // 2. ตรวจสอบจาก Conventional Master Map
      if (conventionalMasterMap[clean]) {
        return conventionalMasterMap[clean];
      }
      const cleanNoPfxCase = clean.replace(/^(ครู|นาย|นางสาว|นาง|ดร\.|อาจารย์)\s*/i, '').trim();
      if (conventionalMasterMap[cleanNoPfxCase]) {
        return conventionalMasterMap[cleanNoPfxCase];
      }

      // 3. หากเป็นภาษาอังกฤษล้วนอยู่แล้ว (เช่น Miss.Panan Otket, Miss.Zhu Yajuan, Teacher David) ให้คงรูปแบบเดิมไว้ 100%
      if (/^[A-Za-z\s\.\,\-\'\(\)]+$/.test(clean)) {
        return clean;
      }

      // 4. กรณีชื่อไทยที่ไม่มีในฐานข้อมูล ให้คงชื่อเดิมพร้อมคำนำหน้า Conventional (ยกเลิกการสะกดตามหลักราชบัณฑิตยสภาออก)
      let titleEn = '';
      let remainingName = clean;
      if (/^ครู\s*/i.test(remainingName)) {
        titleEn = 'Teacher ';
        remainingName = remainingName.replace(/^ครู\s*/i, '');
      } else if (/^(?:นางสาว|น\.ส\.)\s*/i.test(remainingName)) {
        titleEn = 'Miss ';
        remainingName = remainingName.replace(/^(?:นางสาว|น\.ส\.)\s*/i, '');
      } else if (/^นาย\s*/i.test(remainingName)) {
        titleEn = 'Mr. ';
        remainingName = remainingName.replace(/^นาย\s*/i, '');
      } else if (/^นาง\s*/i.test(remainingName)) {
        titleEn = 'Mrs. ';
        remainingName = remainingName.replace(/^นาง\s*/i, '');
      } else if (/^(?:ดร\.|ด็อกเตอร์)\s*/i.test(remainingName)) {
        titleEn = 'Dr. ';
        remainingName = remainingName.replace(/^(?:ดร\.|ด็อกเตอร์)\s*/i, '');
      }

      if (conventionalMasterMap[remainingName]) {
        return conventionalMasterMap[remainingName];
      }

      return titleEn ? `${titleEn}${remainingName}` : remainingName;
    }

    /**
     * ฟังก์ชันแปลงชื่อสำหรับตารางอนุบาล
     * ยกเลิกการสะกดตามหลักราชบัณฑิตยสภา (RTGS) ออก แล้วส่งต่อให้ getKindergartenTeacherName ดึงชื่อภาษาอังกฤษแบบ Conventional จาก Master DB 1142Gff8c6lrFLn7UkvVjyzrj3huVS30GilbizDDdCdY โดยตรง
     */
    function transliterateThaiToRTGS(str) {
      if (!str) return '';
      const masterName = getKindergartenTeacherName(str);
      return masterName || String(str).trim();
    }

    function getHomeroomTeacher(room) {
      if (!room) return '';
      const cleanRoom = String(room).replace(/\s*\(CEC\)/gi, '').trim();
      if (homeroomTeachersMap && homeroomTeachersMap[cleanRoom]) {
        return homeroomTeachersMap[cleanRoom];
      }
      if (homeroomTeachersMap && homeroomTeachersMap[room]) {
        return homeroomTeachersMap[room];
      }
      if (!serverData || !serverData.workload) return '';
      const roomTasks = serverData.workload.filter(w => {
        const r = String(w.room || '').replace(/\s*\(CEC\)/gi, '').trim();
        return r === cleanRoom || w.room === room;
      });
      if (roomTasks.length === 0) return '';
      const teacherCounts = {};
      roomTasks.forEach(t => {
        if (!t.teacher) return;
        teacherCounts[t.teacher] = (teacherCounts[t.teacher] || 0) + (t.periods || 1);
      });
      let maxTeacher = '';
      let maxCount = 0;
      for (let t in teacherCounts) {
        if (teacherCounts[t] > maxCount) {
          maxCount = teacherCounts[t];
          maxTeacher = t;
        }
      }
      return maxTeacher;
    }

    //  ระบบจำแนกและระบุระดับชั้นของครูผู้สอน (Teacher Education Level Classifier Engine)
    function getTeacherLevelInfo(teacherName) {
      if (!teacherName) {
        return {
          isKg: false,
          isPri: false,
          isSec: false,
          primaryCategory: 'other',
          levelLabel: 'ทั่วไป',
          levelBadgeClass: 'tag-other',
          icon: 'fa-solid fa-chalkboard-user'
        };
      }

      const cleanName = String(teacherName).trim();
      const lowerName = cleanName.toLowerCase();

      let hasKg = false;
      let hasPri = false;
      let hasSec = false;

      // 1. ตรวจสอบจาก workload (วิชาที่ได้รับมอบหมายและห้องเรียน)
      if (serverData && Array.isArray(serverData.workload)) {
        serverData.workload.forEach(w => {
          let match = false;
          if (w.teacher && String(w.teacher).trim() === cleanName) match = true;
          if (Array.isArray(w.teachers) && w.teachers.some(t => String(t).trim() === cleanName)) match = true;
          if (match && w.room) {
            if (isKindergartenRoom(w.room)) hasKg = true;
            if (isPrimaryRoom(w.room)) hasPri = true;
            if (isSecondaryRoom(w.room)) hasSec = true;
          }
        });
      }

      // 2. ตรวจสอบจาก schedule (ตารางสอนที่จัดแล้ว)
      if (typeof schedule !== 'undefined' && Array.isArray(schedule)) {
        schedule.forEach(s => {
          if (s.teacher && String(s.teacher).trim() === cleanName && s.room) {
            if (isKindergartenRoom(s.room)) hasKg = true;
            if (isPrimaryRoom(s.room)) hasPri = true;
            if (isSecondaryRoom(s.room)) hasSec = true;
          }
        });
      }

      // 3. ตรวจสอบจากครูประจำชั้น (homeroomTeachersMap)
      if (typeof homeroomTeachersMap === 'object' && homeroomTeachersMap !== null) {
        for (let r in homeroomTeachersMap) {
          if (String(homeroomTeachersMap[r] || '').trim() === cleanName) {
            if (isKindergartenRoom(r)) hasKg = true;
            if (isPrimaryRoom(r)) hasPri = true;
            if (isSecondaryRoom(r)) hasSec = true;
          }
        }
      }

      // 4. ตรวจสอบจากฐานข้อมูลภายนอก (serverData.externalEntities.teachers)
      if (serverData && serverData.externalEntities && Array.isArray(serverData.externalEntities.teachers)) {
        serverData.externalEntities.teachers.forEach(t => {
          const tName = typeof t === 'object' 
            ? (t.displayName || t.fullName || `${t.prefix || ''}${t.firstName || ''} ${t.lastName || ''}`.trim() || t.firstName || '')
            : String(t);
          if (String(tName).trim() === cleanName && typeof t === 'object') {
            const dep = String((t.department || '') + ' ' + (t.position || '') + ' ' + (t.group || '')).toLowerCase();
            if (dep.includes('อนุบาล') || dep.includes('ปฐมวัย') || dep.includes('cec') || dep.includes('kindergarten') || dep.includes('pre-k')) hasKg = true;
            if (dep.includes('ประถม') || dep.includes('primary')) hasPri = true;
            if (dep.includes('มัธยม') || dep.includes('secondary') || dep.includes('high')) hasSec = true;
          }
        });
      }

      // 5. ตรวจสอบจากคำสำคัญในชื่อครู
      if (lowerName.includes('อนุบาล') || lowerName.includes('ปฐมวัย') || lowerName.includes('cec') || lowerName.includes('kindergarten')) hasKg = true;
      if (lowerName.includes('ประถม') || lowerName.includes('primary')) hasPri = true;
      if (lowerName.includes('มัธยม') || lowerName.includes('secondary')) hasSec = true;

      // สรุปหมวดหมู่ระดับชั้นหลัก (Primary Category)
      let primaryCategory = 'other';
      let levelLabel = 'ทั่วไป';
      let levelBadgeClass = 'tag-other';
      let icon = 'fa-solid fa-chalkboard-user';

      if (hasKg && !hasPri && !hasSec) {
        primaryCategory = 'kindergarten';
        levelLabel = 'อนุบาล';
        levelBadgeClass = 'tag-kg';
        icon = 'fa-solid fa-shapes';
      } else if (hasPri && !hasKg && !hasSec) {
        primaryCategory = 'primary';
        levelLabel = 'ประถม';
        levelBadgeClass = 'tag-primary';
        icon = 'fa-solid fa-school';
      } else if (hasSec && !hasKg && !hasPri) {
        primaryCategory = 'secondary';
        levelLabel = 'มัธยม';
        levelBadgeClass = 'tag-secondary';
        icon = 'fa-solid fa-graduation-cap';
      } else if (hasPri && hasSec && !hasKg) {
        primaryCategory = 'primary_secondary';
        levelLabel = 'ประถม-มัธยม';
        levelBadgeClass = 'tag-primary';
        icon = 'fa-solid fa-school';
      } else if (hasKg && (hasPri || hasSec)) {
        primaryCategory = 'cross_level';
        levelLabel = 'สอนร่วม';
        levelBadgeClass = 'tag-other';
        icon = 'fa-solid fa-arrows-split-up-and-left';
      }

      return {
        isKg: hasKg,
        hasKg: hasKg,
        isPri: hasPri,
        hasPri: hasPri,
        isSec: hasSec,
        hasSec: hasSec,
        primaryCategory: primaryCategory,
        levelLabel: levelLabel,
        levelBadgeClass: levelBadgeClass,
        icon: icon
      };
    }

    function isKindergartenTeacher(teacherName) {
      return getTeacherLevelInfo(teacherName).isKg;
    }

    function isPrimaryTeacher(teacherName) {
      return getTeacherLevelInfo(teacherName).isPri;
    }

    function isSecondaryTeacher(teacherName) {
      return getTeacherLevelInfo(teacherName).isSec;
    }

    function onHomeroomTeacherInput(val) {
      const type = document.getElementById('reportType') ? document.getElementById('reportType').value : 'room';
      const filterEl = document.getElementById('reportFilter');
      if (!filterEl || type !== 'room') return;
      const room = filterEl.value;
      if (!room) return;
      const cleanRoom = String(room).replace(/\s*\(CEC\)/gi, '').trim();
      homeroomTeachersMap[cleanRoom] = String(val || '').trim();
      try {
        localStorage.setItem('sitabutr_homeroom_teachers', JSON.stringify(homeroomTeachersMap));
      } catch (e) {}
      renderTableDisplay();
    }

    function saveCurrentRoomHomeroomTeacher(val) {
      const filterEl = document.getElementById('reportFilter');
      if (!filterEl) return;
      const room = filterEl.value;
      if (!room) return;
      const cleanRoom = String(room).replace(/\s*\(CEC\)/gi, '').trim();
      const teacherVal = String(val || '').trim();
      homeroomTeachersMap[cleanRoom] = teacherVal;
      try {
        localStorage.setItem('sitabutr_homeroom_teachers', JSON.stringify(homeroomTeachersMap));
      } catch (e) {}
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(res => {
            showToast('บันทึกครูประจำชั้น', `บันทึกครูประจำชั้นห้อง ${cleanRoom} เรียบร้อย`, 'success', 2500);
          })
          .withFailureHandler(err => {
            console.warn('Save homeroom error:', err);
          })
          .saveHomeroomTeachers(homeroomTeachersMap);
      } else {
        showToast('บันทึกครูประจำชั้น', `บันทึกครูประจำชั้นห้อง ${cleanRoom} เรียบร้อย`, 'success', 2500);
      }
      renderTableDisplay();
    }

    function openHomeroomModal() {
      const modal = document.getElementById('homeroomModal');
      if (modal) {
        modal.style.display = 'flex';
        renderHomeroomModalTable();
      }
    }

    function closeHomeroomModal() {
      const modal = document.getElementById('homeroomModal');
      if (modal) modal.style.display = 'none';
    }

    function renderHomeroomModalTable() {
      const body = document.getElementById('homeroomModalBody');
      if (!body) return;
      
      const allRoomsSet = new Set();
      const standardKgRooms = ['อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2', 'เตรียมอนุบาล/1'];
      standardKgRooms.forEach(r => allRoomsSet.add(r));

      if (serverData && serverData.workload) {
        serverData.workload.forEach(w => {
          if (w.room) {
            let r = String(w.room).replace(/\s*\(CEC\)/gi, '').trim();
            if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(r)) r = 'เตรียมอนุบาล/1';
            allRoomsSet.add(r);
          }
        });
      }
      if (serverData && serverData.externalEntities && Array.isArray(serverData.externalEntities.rooms)) {
        serverData.externalEntities.rooms.forEach(r => {
          if (r) {
            let clean = String(r).replace(/\s*\(CEC\)/gi, '').trim();
            if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(clean)) clean = 'เตรียมอนุบาล/1';
            allRoomsSet.add(clean);
          }
        });
      }

      const rooms = [...allRoomsSet].sort((a, b) => {
        const isKgA = isKindergartenRoom(a);
        const isKgB = isKindergartenRoom(b);
        if (isKgA && !isKgB) return -1;
        if (!isKgA && isKgB) return 1;
        const isPriA = isPrimaryRoom(a);
        const isPriB = isPrimaryRoom(b);
        if (isPriA && !isPriB) return -1;
        if (!isPriA && isPriB) return 1;
        return a.localeCompare(b, 'th');
      });

      let html = `
        <table class="modal-table" style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
          <thead>
            <tr style="background: #f1f5f9; text-align: left; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 8px 10px; width: 45px; text-align: center;">ลำดับ</th>
              <th style="padding: 8px 10px; width: 120px;">ห้องเรียน</th>
              <th style="padding: 8px 10px; width: 100px;">ระดับชั้น</th>
              <th style="padding: 8px 10px;">ครูประจำชั้น (ภาษาไทย)</th>
              <th style="padding: 8px 10px; width: 220px;">ชื่อในตาราง (Conventional English)</th>
            </tr>
          </thead>
          <tbody>
      `;

      rooms.forEach((room, idx) => {
        const isKg = isKindergartenRoom(room);
        const isPri = isPrimaryRoom(room);
        const levelLabel = isKg ? '<span style="color:#0284c7;font-weight:700;">อนุบาล</span>' : (isPri ? '<span style="color:#16a34a;font-weight:700;">ประถม</span>' : '<span style="color:#9333ea;font-weight:700;">มัธยม</span>');
        const currentTeacher = getHomeroomTeacher(room) || '';
        const engTeacher = isKg ? (currentTeacher ? transliterateThaiToRTGS(currentTeacher) : '-') : '<span style="color:#94a3b8;">(ภาษาไทยตามเดิม)</span>';
        const cleanId = room.replace(/[^a-zA-Z0-9ก-๙]/g, '_');

        html += `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 6px 10px; text-align: center; color: #64748b;">${idx + 1}</td>
            <td style="padding: 6px 10px; font-weight: 700; color: #1e293b;">${escapeHtml(room)}</td>
            <td style="padding: 6px 10px;">${levelLabel}</td>
            <td style="padding: 6px 10px;">
              <input type="text" list="teachersDatalist" class="homeroom-modal-input" data-room="${escapeHtml(room)}" id="hrInput_${cleanId}" value="${escapeHtml(currentTeacher)}" placeholder="ระบุครูประจำชั้น..." style="width: 95%; padding: 5px 8px; font-size: 12px; border: 1px solid #cbd5e1; border-radius: 4px;" oninput="onHomeroomModalInputChange('${escapeJsArg(room)}', this.value)">
            </td>
            <td style="padding: 6px 10px; font-size: 11.5px; color: #0369a1; font-weight: 600;" id="hrEng_${cleanId}">
              ${engTeacher}
            </td>
          </tr>
        `;
      });

      html += `</tbody></table>`;
      body.innerHTML = html;
    }

    function onHomeroomModalInputChange(room, val) {
      const cleanRoom = String(room).replace(/\s*\(CEC\)/gi, '').trim();
      const cleanId = room.replace(/[^a-zA-Z0-9ก-๙]/g, '_');
      homeroomTeachersMap[cleanRoom] = String(val || '').trim();
      
      const engCell = document.getElementById(`hrEng_${cleanId}`);
      if (engCell) {
        if (isKindergartenRoom(room)) {
          engCell.innerHTML = val ? escapeHtml(transliterateThaiToRTGS(val)) : '-';
        } else {
          engCell.innerHTML = '<span style="color:#94a3b8;">(ภาษาไทยตามเดิม)</span>';
        }
      }
    }

    function saveAllHomeroomTeachers() {
      const inputs = document.querySelectorAll('.homeroom-modal-input');
      inputs.forEach(inp => {
        const room = inp.getAttribute('data-room');
        if (room) {
          const cleanRoom = String(room).replace(/\s*\(CEC\)/gi, '').trim();
          homeroomTeachersMap[cleanRoom] = String(inp.value || '').trim();
        }
      });
      try {
        localStorage.setItem('sitabutr_homeroom_teachers', JSON.stringify(homeroomTeachersMap));
      } catch (e) {}

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(res => {
            showToast('บันทึกสำเร็จ', 'บันทึกข้อมูลครูประจำชั้นทุกห้องเรียนเรียบร้อยแล้ว', 'success', 3500);
            closeHomeroomModal();
            renderTableDisplay();
          })
          .withFailureHandler(err => {
            showToast('ข้อผิดพลาด', 'บันทึกไม่สำเร็จ: ' + err.message, 'error', 4500);
          })
          .saveHomeroomTeachers(homeroomTeachersMap);
      } else {
        showToast('บันทึกสำเร็จ', 'บันทึกข้อมูลครูประจำชั้นทุกห้องเรียนเรียบร้อยแล้ว', 'success', 3500);
        closeHomeroomModal();
        renderTableDisplay();
      }
    }

    function onEducationLevelChange() {
      const levelVal = document.getElementById('educationLevel') ? document.getElementById('educationLevel').value : 'all';
      if (levelVal === 'kindergarten') {
        currentSidebarLevelFilter = 'kindergarten';
      } else if (levelVal === 'primary') {
        currentSidebarLevelFilter = 'primary';
      } else if (levelVal === 'secondary') {
        currentSidebarLevelFilter = 'secondary';
      } else {
        currentSidebarLevelFilter = 'all';
      }
      const buttons = [
        { id: 'sidebarLevelAll', level: 'all' },
        { id: 'sidebarLevelKg', level: 'kindergarten' },
        { id: 'sidebarLevelPrimary', level: 'primary' },
        { id: 'sidebarLevelSecondary', level: 'secondary' }
      ];
      buttons.forEach(function(b) {
        const el = document.getElementById(b.id);
        if (el) el.classList.toggle('active', b.level === currentSidebarLevelFilter);
      });
      updateFilterOptions();
      renderWorkloadList();
      renderTableDisplay();
    }

    function onReportFilterChange() {
      const type = document.getElementById('reportType').value;
      const filter = document.getElementById('reportFilter');
      if (type === 'teacher') {
        const searchInput = document.getElementById('teacherSearchInput');
        if (searchInput && filter) searchInput.value = filter.value;
      }
      renderTableDisplay();
    }

    function onTeacherSearchInput(val) {
      if (!val) return;
      const cleanVal = String(val).trim().toLowerCase();
      const filter = document.getElementById('reportFilter');
      if (!filter) return;
      let match = null;
      for (let i = 0; i < filter.options.length; i++) {
        const opt = filter.options[i];
        const optVal = opt.value.toLowerCase();
        const optText = opt.text.toLowerCase();
        if (optVal === cleanVal || optText === cleanVal) {
          match = opt.value;
          break;
        }
      }
      if (!match) {
        for (let i = 0; i < filter.options.length; i++) {
          const opt = filter.options[i];
          const optVal = opt.value.toLowerCase();
          const optText = opt.text.toLowerCase();
          if (optVal.includes(cleanVal) || optText.includes(cleanVal)) {
            match = opt.value;
            break;
          }
        }
      }
      if (match && filter.value !== match) {
        filter.value = match;
        renderTableDisplay();
      }
    }

    function onTeacherSearchChange(val) {
      if (!val) return;
      const cleanVal = String(val).trim().toLowerCase();
      const filter = document.getElementById('reportFilter');
      if (!filter) return;
      let match = null;
      for (let i = 0; i < filter.options.length; i++) {
        const opt = filter.options[i];
        const optVal = opt.value.toLowerCase();
        const optText = opt.text.toLowerCase();
        if (optVal === cleanVal || optText === cleanVal || optVal.includes(cleanVal) || optText.includes(cleanVal)) {
          match = opt.value;
          break;
        }
      }
      if (match) {
        filter.value = match;
        const searchInput = document.getElementById('teacherSearchInput');
        if (searchInput) searchInput.value = match;
        renderTableDisplay();
      }
    }

    function updateFilterOptions() {
      if(!serverData) return;
      const type = document.getElementById('reportType').value;
      const filter = document.getElementById('reportFilter');
      const level = document.getElementById('educationLevel') ? document.getElementById('educationLevel').value : 'all';
      
      let allRooms = [];
      let allTeachers = [];
      const standardKgRooms = ['อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2', 'เตรียมอนุบาล/1'];
      standardKgRooms.forEach(kr => allRooms.push(kr));
      
      if (serverData.workload && Array.isArray(serverData.workload)) {
        serverData.workload.forEach(s => {
          if (s.room) {
            let cleanRoom = String(s.room).replace(/\s*\(CEC\)/gi, '').trim();
            if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(cleanRoom)) {
              cleanRoom = 'เตรียมอนุบาล/1';
            }
            if (cleanRoom) allRooms.push(cleanRoom);
          }
          if (s.teacher) allTeachers.push(String(s.teacher).trim());
        });
      }
      if (serverData.externalEntities) {
        if (Array.isArray(serverData.externalEntities.rooms)) {
          serverData.externalEntities.rooms.forEach(r => {
            if (r) {
              let cleanRoom = String(r).replace(/\s*\(CEC\)/gi, '').trim();
              if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(cleanRoom)) {
                cleanRoom = 'เตรียมอนุบาล/1';
              }
              if (cleanRoom) allRooms.push(cleanRoom);
            }
          });
        }
        if (Array.isArray(serverData.externalEntities.teachers)) {
          serverData.externalEntities.teachers.forEach(t => {
            const name = typeof t === 'object' ? (t.displayName || t.fullName || `${t.prefix || ''}${t.firstName || ''} ${t.lastName || ''}`.trim() || t.firstName || '') : String(t);
            if (name) allTeachers.push(name.trim());
          });
        }
      }

      let options = [];
      if (type === 'room') {
        let uniqueRooms = [...new Set(allRooms)].filter(Boolean);
        uniqueRooms = uniqueRooms.map(r => {
          if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(r)) {
            return 'เตรียมอนุบาล/1';
          }
          return r;
        });
        uniqueRooms = [...new Set(uniqueRooms)];

        if (level === 'kindergarten') {
          options = uniqueRooms.filter(r => isKindergartenRoom(r));
          if (options.length === 0) {
            options = ['อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2', 'เตรียมอนุบาล/1'];
          }
        } else if (level === 'primary') {
          options = uniqueRooms.filter(r => isPrimaryRoom(r));
        } else if (level === 'secondary') {
          options = uniqueRooms.filter(r => isSecondaryRoom(r));
        } else if (level === 'primary_secondary') {
          options = uniqueRooms.filter(r => !isKindergartenRoom(r));
        } else {
          options = uniqueRooms;
        }
      } else if (type === 'teacher') {
        const uniqueTeachers = [...new Set(allTeachers)].filter(Boolean).sort();
        if (level === 'kindergarten') {
          options = uniqueTeachers.filter(t => isKindergartenTeacher(t));
          if (options.length === 0) {
            options = uniqueTeachers.filter(t => {
              const dep = String(t).toLowerCase();
              return dep.includes('อนุบาล') || dep.includes('ปฐมวัย') || dep.includes('cec') || dep.includes('kindergarten');
            });
            if (options.length === 0) options = uniqueTeachers;
          }
        } else if (level === 'primary') {
          options = uniqueTeachers.filter(t => isPrimaryTeacher(t));
          if (options.length === 0) options = uniqueTeachers;
        } else if (level === 'secondary') {
          options = uniqueTeachers.filter(t => isSecondaryTeacher(t));
          if (options.length === 0) options = uniqueTeachers;
        } else if (level === 'primary_secondary') {
          options = uniqueTeachers.filter(t => isPrimaryTeacher(t) || isSecondaryTeacher(t) || !isKindergartenTeacher(t));
          if (options.length === 0) options = uniqueTeachers;
        } else {
          options = uniqueTeachers;
        }
      }
      options.sort();
      let currentVal = filter.value;

      if (type === 'teacher' && level === 'all') {
        const kgList = [];
        const priList = [];
        const secList = [];
        const crossList = [];
        const otherList = [];

        options.forEach(t => {
          const info = getTeacherLevelInfo(t);
          if (info.primaryCategory === 'kindergarten') kgList.push(t);
          else if (info.primaryCategory === 'primary') priList.push(t);
          else if (info.primaryCategory === 'secondary') secList.push(t);
          else if (info.primaryCategory === 'cross_level') crossList.push(t);
          else otherList.push(t);
        });

        let optGroupHtml = '';
        if (kgList.length > 0) {
          optGroupHtml += `<optgroup label=" ครูระดับปฐมวัย / อนุบาล (Kindergarten)">`;
          kgList.forEach(t => optGroupHtml += `<option value="${escapeHtml(t)}">${escapeHtml(t)} (อนุบาล)</option>`);
          optGroupHtml += `</optgroup>`;
        }
        if (priList.length > 0) {
          optGroupHtml += `<optgroup label=" ครูระดับประถมศึกษา (Primary)">`;
          priList.forEach(t => optGroupHtml += `<option value="${escapeHtml(t)}">${escapeHtml(t)} (ประถม)</option>`);
          optGroupHtml += `</optgroup>`;
        }
        if (secList.length > 0) {
          optGroupHtml += `<optgroup label=" ครูระดับมัธยมศึกษา (Secondary)">`;
          secList.forEach(t => optGroupHtml += `<option value="${escapeHtml(t)}">${escapeHtml(t)} (มัธยม)</option>`);
          optGroupHtml += `</optgroup>`;
        }
        if (crossList.length > 0) {
          optGroupHtml += `<optgroup label=" ครูสอนร่วมหลายระดับชั้น (Cross-Level)">`;
          crossList.forEach(t => optGroupHtml += `<option value="${escapeHtml(t)}">${escapeHtml(t)} (สอนร่วม)</option>`);
          optGroupHtml += `</optgroup>`;
        }
        if (otherList.length > 0) {
          optGroupHtml += `<optgroup label="ครูทั่วไป / ไม่ระบุสายชั้น (General)">`;
          otherList.forEach(t => optGroupHtml += `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`);
          optGroupHtml += `</optgroup>`;
        }
        filter.innerHTML = optGroupHtml || options.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('');
      } else {
        filter.innerHTML = options.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('');
      }

      if (options.includes(currentVal)) {
        filter.value = currentVal;
      } else if (options.length > 0) {
        filter.value = options[0];
      }
      const homeroomCtrl = document.getElementById('homeroomTeacherControl');
      if (homeroomCtrl) {
        homeroomCtrl.style.display = type === 'room' ? 'inline-flex' : 'none';
      }
      const homeroomInput = document.getElementById('homeroomTeacherInput');
      if (homeroomInput && type === 'room') {
        homeroomInput.value = getHomeroomTeacher(filter.value) || '';
      }
      const teacherSearchCtrl = document.getElementById('teacherSearchContainer');
      const teacherSearchInput = document.getElementById('teacherSearchInput');
      const teacherDatalist = document.getElementById('filterTeachersDatalist');
      if (type === 'teacher') {
        if (teacherSearchCtrl) teacherSearchCtrl.style.display = 'inline-flex';
        if (teacherDatalist) {
          teacherDatalist.innerHTML = options.map(t => `<option value="${escapeHtml(t)}">`).join('');
        }
        if (teacherSearchInput) {
          teacherSearchInput.value = filter.value || '';
        }
      } else {
        if (teacherSearchCtrl) teacherSearchCtrl.style.display = 'none';
      }
      renderTableDisplay(); 
    }

    function toggleTipBox() {
      const content = document.getElementById('tipBoxContent');
      const chevron = document.getElementById('tipBoxToggleChevron');
      if (!content) return;
      const isHidden = window.getComputedStyle(content).display === 'none';
      if (isHidden) {
        content.style.setProperty('display', 'block', 'important');
        if (chevron) chevron.className = 'fa-solid fa-chevron-up';
      } else {
        content.style.setProperty('display', 'none', 'important');
        if (chevron) chevron.className = 'fa-solid fa-chevron-down';
      }
    }

    function convertToVerticalText(text) {
      return `<div style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;"><div class="rotate-text-up">${text}</div></div>`;
    }

    function buildTableHTML(type, filterVal, isForExport = false, forceLevel = null) {
      if (!serverData || !serverData.periodsConfig || !serverData.workload) {
        return '<div style="padding: 20px; text-align: center; color: #dc2626; font-weight: bold;">กำลังโหลดข้อมูลจากระบบ กรุณารอสักครู่...</div>';
      }
      const activePeriodsConfig = getActivePeriodsConfig(type === 'room' ? filterVal : null, type === 'teacher' ? filterVal : null);
      const periodsConfig = (activePeriodsConfig && activePeriodsConfig.length > 0) ? activePeriodsConfig : serverData.periodsConfig;
      const days = serverData.days;

      const levelSelect = document.getElementById('educationLevel');
      const currentLevelVal = forceLevel || (levelSelect ? levelSelect.value : 'all');
      let isKg = false;
      if (type === 'room') {
        isKg = isKindergartenRoom(filterVal) || (currentLevelVal === 'kindergarten');
      } else if (type === 'teacher') {
        const tInfo = getTeacherLevelInfo(filterVal);
        //  ตารางครูผู้สอน 1 คนต่อ 1 ตารางสอน: รองรับทุกระดับชั้น
        // หากครูสอนเฉพาะระดับอนุบาล 100% แสดงตารางโครงสร้างอนุบาล
        // หากครูสอนประถม/มัธยม หรือสอนร่วมข้ามสายชั้น (Cross-Level) แสดงตารางหลักที่รวมวิชาทุกสายชั้น
        if (tInfo.primaryCategory === 'kindergarten' || (tInfo.isKg && !tInfo.isPri && !tInfo.isSec)) {
          isKg = true;
        } else {
          isKg = false;
        }
      }
      const academicTerm = getAcademicSemester();
      const academicYear = getAcademicYear();
      const semesterYearInfo = `ภาคเรียนที่ ${academicTerm} ปีการศึกษา ${academicYear}`;
      const homeroomTeacher = type === 'room' ? getHomeroomTeacher(filterVal) : '';
      const cleanRoomName = String(filterVal).replace(/\s*\(CEC\)/i, '').trim();
      const centralSchoolName = (typeof serverData !== 'undefined' && serverData && serverData.schoolName) ? serverData.schoolName : 'โรงเรียนสีตบุตรบำรุง';
      const reportTitle = isKg 
        ? (type === 'teacher' ? `ตารางสอนครู ${filterVal} (ระดับปฐมวัย) ${centralSchoolName}` : `ตารางกิจกรรมพัฒนาเด็กปฐมวัย ห้อง ${cleanRoomName} ${centralSchoolName}`)
        : `ตาราง${type === 'teacher' ? 'สอนครู ' : 'เรียนห้อง '}${filterVal} ${centralSchoolName}`;
      let tableLegend = {}; 

      //  คำนวณความกว้างคอลัมน์ให้ทุกคาบสอนมีขนาดเท่ากัน 100% (Equal Column Widths)
      let colgroupHtml = "";
      if (isKg) {
        const dayColWidth = 7.2;
        const fixedActivityWidth = 3.8;
        const activityCount = periodsConfig.filter(p => !p.isTeaching).length;
        const teachingCount = periodsConfig.filter(p => p.isTeaching).length;
        const remainingWidth = 100 - dayColWidth - (activityCount * fixedActivityWidth);
        const teachingColWidth = teachingCount > 0 ? (remainingWidth / teachingCount) : 9.45;

        colgroupHtml = `<colgroup><col style="width:${dayColWidth}%;">`;
        periodsConfig.forEach(p => {
          const w = p.isTeaching ? teachingColWidth : fixedActivityWidth;
          colgroupHtml += `<col style="width:${w}%;">`;
        });
        colgroupHtml += `</colgroup>`;
      } else {
        const dayColWidth = 6.5; // คอลัมน์ วัน/เวลา
        const fixedActivityWidth = 2.8; // คอลัมน์กิจกรรมคงที่ (พักกลางวัน, หน้าเสาธง, ฯลฯ)
        const activityCount = periodsConfig.filter(p => !p.isTeaching).length;
        const teachingCount = periodsConfig.filter(p => p.isTeaching).length;
        const remainingWidth = 100 - dayColWidth - (activityCount * fixedActivityWidth);
        const teachingColWidth = teachingCount > 0 ? (remainingWidth / teachingCount) : 10;

        colgroupHtml = `<colgroup><col style="width:${dayColWidth}%;">`;
        periodsConfig.forEach(p => {
          const w = p.isTeaching ? teachingColWidth : fixedActivityWidth;
          colgroupHtml += `<col style="width:${w}%;">`;
        });
        colgroupHtml += `</colgroup>`;
      }

      //  ระบบคำนวณและปรับขนาดคาบตารางสอนอัตโนมัติทั้งตาราง (Table-Wide Uniform Period Scaling Engine)
      // "ในกรณีชื่อวิชายาว หรือ ชื่อครูยาว ให้ปรับขนาดตาราง คาบ อัตโนมัติ ทั้งตาราง ไม่ปรับเฉพาะ ช่อง"
      let maxSubjectLen = 0;
      let maxSecondaryLen = 0;
      let maxItemsInCell = 1;

      days.forEach(day => {
        periodsConfig.forEach(p => {
          if (!p.isTeaching) return;
          const curSlots = (typeof getSlotsForCell === 'function')
            ? getSlotsForCell(type, filterVal, day, p, isKg)
            : (type === 'room'
                ? schedule.filter(s => s.day === day && s.periodIndex === p.index && s.room === filterVal)
                : schedule.filter(s => s.day === day && s.periodIndex === p.index && s.teacher === filterVal));



          if (curSlots.length > 0) {
            if (curSlots.length > maxItemsInCell) maxItemsInCell = curSlots.length;
            curSlots.forEach(s => {
              const subTitle = (s.subject || "").trim();
              const c = (s.subjectCode || "").trim();
              const longestLine = Math.max(c.length, subTitle.length);
              if (longestLine > maxSubjectLen) maxSubjectLen = longestLine;
            });
            if (type === 'room') {
              const codeMap = {};
              curSlots.forEach(s => {
                const k = (s.subjectCode && String(s.subjectCode).trim()) || (s.subject && String(s.subject).trim()) || 'UNKNOWN';
                if (!codeMap[k]) codeMap[k] = new Set();
                let rawT = (s.teacher && String(s.teacher).trim()) || '';
                if (rawT) {
                  rawT.split(/[,/]|(?:\s+และ\s+)/).forEach(x => {
                    const norm = isKg ? getKindergartenTeacherName(x.trim()) : x.replace(/^ครู\s*/, '').trim();
                    if (norm) codeMap[k].add(norm);
                  });
                }
              });
              const validTeachers = [];
              Object.keys(codeMap).forEach(k => {
                if (codeMap[k].size === 1) {
                  validTeachers.push([...codeMap[k]][0]);
                }
              });
              const tStr = validTeachers.join(', ');
              if (tStr.length > maxSecondaryLen) maxSecondaryLen = tStr.length;
            } else {
              const rooms = [...new Set(curSlots.map(s => s.room || (type === 'room' ? filterVal : '')).filter(Boolean))].join(', ');
              if (rooms.length > maxSecondaryLen) maxSecondaryLen = rooms.length;
            }
          }
        });
      });

      // ตัดสินใจระดับการย่อขยายขนาดทั้งตารางอย่างกลมกลืน (0 ช่องเพี้ยน)
      let tableScaleClass = 'table-scale-normal';
      let fontClass = 'sub-title-normal';
      if (maxSubjectLen > 32 || maxSecondaryLen > 32 || maxItemsInCell >= 3) {
        tableScaleClass = 'table-scale-ultra';
        fontClass = 'sub-title-compact';
      } else if (maxSubjectLen > 24 || maxSecondaryLen > 24 || maxItemsInCell >= 2) {
        tableScaleClass = 'table-scale-compact';
        fontClass = 'sub-title-compact';
      } else if (maxSubjectLen > 18 || maxSecondaryLen > 18) {
        tableScaleClass = 'table-scale-medium';
        fontClass = 'sub-title-medium';
      }

      const getSubjectTitleHtml = (code, name) => {
        const subTitle = (name || "").trim();
        const c = (code || "").trim();
        // บรรทัดแรก: รหัสวิชา, บรรทัดที่ 2: ชื่อวิชา
        if (c) {
          return `<b class="sub-code ${fontClass}">${escapeHtml(c)}</b><b class="sub-title ${fontClass}">${escapeHtml(subTitle)}</b>`;
        }
        return `<b class="sub-title ${fontClass}">${escapeHtml(subTitle)}</b>`;
      };

      let headerBannerHtml = "";
      if (isKg) {
        let kgRoomFormatted = cleanRoomName.replace(/^อ\./i, 'K.').replace(/^อนุบาล\s*/i, 'K.').trim();
        if (/^เตรียมอนุบาล/i.test(kgRoomFormatted)) {
          kgRoomFormatted = kgRoomFormatted.replace(/^เตรียมอนุบาล\s*\/?\s*(\d*)/i, (m, g1) => 'Pre-K/' + (g1 || '1'));
        }
        if (!/^k[\.\s]*\d/i.test(kgRoomFormatted) && !/^pre-?k/i.test(kgRoomFormatted) && /^\d/i.test(kgRoomFormatted)) {
          kgRoomFormatted = 'K.' + kgRoomFormatted;
        }
        if (!kgRoomFormatted || kgRoomFormatted === 'null' || kgRoomFormatted === 'undefined') {
          kgRoomFormatted = 'K.1/1';
        }
        const homeroomPrefixEng = (type === 'room' && homeroomTeacher) ? `Homeroom Teacher: ${escapeHtml(transliterateThaiToRTGS(homeroomTeacher))} • ` : '';
        const kgSubTitle = (type === 'teacher')
          ? `Teacher: ${escapeHtml(transliterateThaiToRTGS(filterVal))} • Semester ${academicTerm || '1'} • Academic Year ${academicYear || '2569'} • Kindergarten Level`
          : `${homeroomPrefixEng}Semester ${academicTerm || '1'} • Academic Year ${academicYear || '2569'} • Kindergarten ${kgRoomFormatted}`;
        headerBannerHtml = `
        <div class="print-header-banner report-title-cell kindergarten-header-banner">
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; width: 100%;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
              <img src="${getOfficialSchoolLogo() || '../../assets/school-logo.png'}" alt="โลโก้โรงเรียนสีตบุตรบำรุง" class="print-school-logo" referrerpolicy="no-referrer" loading="eager">
              <span style="font-size: 1.18rem; font-weight: 800; color: #1e3a8a;">SitabutrBamrung School</span>
            </div>
            <div class="report-semester-year-banner" style="font-size: 13.5px; font-weight: 700; color: #0369a1;">${kgSubTitle}</div>
          </div>
        </div>`;
      } else {
        const cleanTeacher = String(filterVal).replace(/^ครู\s*/, '').trim() || filterVal;
        const teacherPrefixThai = (type === 'teacher') ? `ครูผู้สอน: ${escapeHtml(cleanTeacher)} • ` : '';
        const homeroomPrefixThai = (type === 'room' && homeroomTeacher) ? `ครูประจำชั้น: ${escapeHtml(homeroomTeacher)} • ` : '';
        const fullSemesterInfo = `${teacherPrefixThai}${homeroomPrefixThai}${semesterYearInfo}`;
        const displayTitle = (type === 'teacher') ? `ตารางสอนครู ${centralSchoolName}` : reportTitle;
        headerBannerHtml = `
        <div class="print-header-banner report-title-cell">
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; width: 100%;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
              <img src="${getOfficialSchoolLogo() || '../../assets/school-logo.png'}" alt="โลโก้โรงเรียนสีตบุตรบำรุง" class="print-school-logo" referrerpolicy="no-referrer" loading="eager">
              <span style="font-size: 1.18rem; font-weight: 800; color: #1e3a8a;">${displayTitle}</span>
            </div>
            <div class="report-semester-year-banner" style="font-size: 13.5px; font-weight: 700; color: #0369a1;">${fullSemesterInfo}</div>
          </div>
        </div>`;
      }

      const dayHeaderHtml = isKg
        ? '<i class="fa-regular fa-clock"></i> Day / Time'
        : '<i class="fa-regular fa-clock"></i> วัน / เวลา';
      const tableTagHtml = isKg
        ? `<table class="kindergarten-grid timetable-grid ${tableScaleClass}">${colgroupHtml}<thead>`
        : `<table class="timetable-grid ${tableScaleClass}">${colgroupHtml}<thead>`;
      const mobileScrollHintHtml = !isForExport 
        ? '<div class="mobile-scroll-hint" style="width: 100%; box-sizing: border-box; clear: both; margin: 8px 0 10px 0;"><i class="fa-solid fa-arrows-left-right"></i> ปัดหน้าจอซ้าย-ขวา เพื่อดูตารางสอนให้ครบทุกคาบ</div>' 
        : '';
      let html = headerBannerHtml + mobileScrollHintHtml + `
        ${tableTagHtml}
          <tr><th class="day-header">${dayHeaderHtml}</th>`;
      const formatHeaderPeriodTime = (timeStr, isNarrowCol) => {
        if (!timeStr) return '';
        const cleanTime = String(timeStr).trim();
        if (!isNarrowCol) {
          return `<small>${escapeHtml(cleanTime)}</small>`;
        }
        const parts = cleanTime.split(/\s*-\s*/);
        if (parts.length === 2 && parts[0] && parts[1]) {
          return `<small class="activity-time-stacked"><span class="time-val">${escapeHtml(parts[0])}</span><span class="time-sep">-</span><span class="time-val">${escapeHtml(parts[1])}</span></small>`;
        }
        return `<small class="activity-time-stacked"><span class="time-val">${escapeHtml(cleanTime)}</span></small>`;
      };

      let kgTeachingIdx = 1;
      periodsConfig.forEach(p => { 
        if (isKg) {
          if (p.isTeaching) {
            html += `<th>Period ${kgTeachingIdx}<small>${escapeHtml(p.time)}</small></th>`;
            kgTeachingIdx++;
          } else {
            const timeHtml = formatHeaderPeriodTime(p.time, true);
            html += `<th class="activity-th">${timeHtml}</th>`;
          }
        } else {
          const timeHtml = formatHeaderPeriodTime(p.time, !p.isTeaching);
          html += `<th${!p.isTeaching ? ' class="activity-th"' : ''}>${p.isTeaching ? escapeHtml(p.periodName) : "&nbsp;"}${timeHtml}</th>`; 
        }
      });
      html += `</tr></thead><tbody>`;
      
      const dayEngMap = {
        'จันทร์': 'Monday',
        'อังคาร': 'Tuesday',
        'พุธ': 'Wednesday',
        'พฤหัสบดี': 'Thursday',
        'ศุกร์': 'Friday'
      };

      days.forEach((day, dayIdx) => {
        const displayDay = isKg ? (dayEngMap[day] || day) : day;
        html += `<tr><td class="day-header">${displayDay}</td>`;
        let skipCount = 0; 
        periodsConfig.forEach((p, pIndexInConfig) => {
          if (!p.isTeaching) {
            if (dayIdx === 0) {
              if (isKg) {
                html += `<td class="fixed-activity kg-activity-cell" rowspan="${days.length}"><span class="kg-activity-label">${escapeHtml(p.periodName)}</span></td>`;
              } else {
                html += `<td class="fixed-activity" rowspan="${days.length}">${convertToVerticalText(p.periodName)}</td>`;
              }
            }
            return;
          }
          if (skipCount > 0) { skipCount--; return; }

          let slots = getSlotsForCell(type, filterVal, day, p, isKg);

          if (slots.length > 0) {
            let consecutiveCount = 1;
            for (let i = pIndexInConfig + 1; i < periodsConfig.length; i++) {
              if (!periodsConfig[i].isTeaching) break;
              let nextSlots = getSlotsForCell(type, filterVal, day, periodsConfig[i], isKg);
              let matchAll = nextSlots.length === slots.length && slots.every(s => nextSlots.some(ns => 
                ns.subject === s.subject &&
                (s.subjectCode === "" || ns.subjectCode === s.subjectCode) &&
                (type === 'room' ? ns.teacher === s.teacher : ns.room === s.room) &&
                ns.groupId === s.groupId
              ));
              if (matchAll) consecutiveCount++; else break;
            }
            skipCount = consecutiveCount - 1;
            
            let slotData = slots[0];
            let groupId = slotData.groupId || "";
            let fullGroupSlots = groupId ? schedule.filter(s => s.day === day && s.groupId === groupId) : slots;
            
            let displayTxt = "";
            let wIdStr = "";
            let matchedWorkload = serverData.workload.find(w => w.subject === slotData.subject && ((w.subjectCode || "") === (slotData.subjectCode || "")) && w.teacher === slotData.teacher && w.room === slotData.room);
            if (matchedWorkload && matchedWorkload.id !== undefined && matchedWorkload.id !== null) {
              wIdStr = String(matchedWorkload.id);
            }

            let isLocked = slots.some(s => s.isLocked);
            let lockBtn = !isForExport ? `<div class="btn-lock ${isLocked ? 'is-locked' : ''}" title="${isLocked ? 'คลิกเพื่อปลดล็อคคาบนี้' : 'คลิกเพื่อล็อคคาบนี้ไม่ให้ระบบเปลี่ยน'}" onclick="toggleSlotLock(event, '${day}', ${p.index}, '${escapeJsArg(filterVal)}', '${type}')"><i class="fa-solid ${isLocked ? 'fa-lock' : 'fa-lock-open'}"></i></div>` : '';

            //  ตารางเรียน/ตารางสอนแยกบริบทอย่างเด็ดขาด: แสดงเฉพาะข้อมูลของห้องนั้นๆ หรือครูท่านนั้นๆ 100%
            let uniqueSubjects = [...new Set(slots.map(s => getSubjectTitleHtml(s.subjectCode, s.subject)))].join('<br>');
            let uniqueTeachers = [...new Set(slots.map(s => s.teacher).filter(Boolean))];

            // ตรวจสอบว่าเป็นกิจกรรมลูกเสือ/เนตรนารี หรือไม่ (ยกเว้นวิชาลูกเสือ ที่ไม่ต้องขึ้นห้องในตาราง)
            const isScout = slots.some(s => isScoutSubject(s.subject));

            let secondaryText = "";
            if (type === 'room') {
              //  ตารางเรียน: แสดงชื่อครูประจำวิชา แทนข้อมูลห้อง (เนื่องจากหัวตารางระบุห้องเรียนไปแล้ว)
              // กฎ: ในกรณีที่มีครูมากกว่า 1 คน ไม่ต้องระบุ ถ้ารหัสวิชาเดียวกัน
              const subjectGroups = {};
              slots.forEach(s => {
                const codeKey = (s.subjectCode && String(s.subjectCode).trim()) || (s.subject && String(s.subject).trim()) || 'UNKNOWN';
                if (!subjectGroups[codeKey]) {
                  subjectGroups[codeKey] = [];
                }
                subjectGroups[codeKey].push(s);
              });

              const teacherLabels = [];
              Object.keys(subjectGroups).forEach(codeKey => {
                const groupSlots = subjectGroups[codeKey];
                const teacherSet = new Set();

                groupSlots.forEach(s => {
                  let rawT = (s.teacher && String(s.teacher).trim()) || '';
                  if (!rawT && matchedWorkload && matchedWorkload.teacher && ((matchedWorkload.subjectCode || "").trim() === (s.subjectCode || "").trim())) {
                    rawT = String(matchedWorkload.teacher).trim();
                  }
                  if (!rawT && s.groupId && serverData && Array.isArray(serverData.workload)) {
                    const gw = serverData.workload.find(w => w.groupId === s.groupId && w.teacher);
                    if (gw && gw.teacher) rawT = String(gw.teacher).trim();
                  }
                  if (!rawT && serverData && Array.isArray(serverData.workload)) {
                    const sw = serverData.workload.find(w => w.subject === s.subject && (w.room === s.room || w.room === filterVal) && w.teacher);
                    if (sw && sw.teacher) rawT = String(sw.teacher).trim();
                  }

                  if (rawT) {
                    rawT.split(/[,/]|(?:\s+และ\s+)/).forEach(x => {
                      const norm = isKg ? getKindergartenTeacherName(x.trim()) : x.replace(/^ครู\s*/, '').trim();
                      if (norm) teacherSet.add(norm);
                    });
                  }

                  if (s.groupId && serverData && Array.isArray(serverData.workload)) {
                    serverData.workload.forEach(w => {
                      if (w.groupId === s.groupId && (w.room === s.room || w.room === filterVal || !w.room)) {
                        if (w.teacher && String(w.teacher).trim()) {
                          String(w.teacher).split(/[,/]|(?:\s+และ\s+)/).forEach(x => {
                            const norm = isKg ? getKindergartenTeacherName(x.trim()) : x.replace(/^ครู\s*/, '').trim();
                            if (norm) teacherSet.add(norm);
                          });
                        }
                      }
                    });
                  }
                });

                //  ในกรณีที่มีครูมากกว่า 1 คน ไม่ต้องระบุ ถ้ารหัสวิชาเดียวกัน (ระบุเฉพาะกรณีครู 1 คนเท่านั้น)
                if (teacherSet.size === 1) {
                  teacherLabels.push([...teacherSet][0]);
                }
              });

              const uniqueTeachersList = [...new Set(teacherLabels)];
              if (uniqueTeachersList.length > 0) {
                secondaryText = isKg 
                  ? escapeHtml(uniqueTeachersList.join(', '))
                  : ("ครู: " + escapeHtml(uniqueTeachersList.join(', ')));
              }
            } else {
              //  ตารางสอน (type === 'teacher'): แสดงข้อมูลห้องเรียน (ยกเว้นกิจกรรมลูกเสือ ที่ไม่ต้องขึ้นห้องในตาราง)
              if (!isScout) {
                const roomLabels = slots.map(s => {
                  let r = (s.room && String(s.room).trim()) || '';
                  if (!r && matchedWorkload && matchedWorkload.room) {
                    r = String(matchedWorkload.room).trim();
                  }
                  if (!r && s.groupId && serverData && Array.isArray(serverData.workload)) {
                    const gw = serverData.workload.find(w => w.groupId === s.groupId && w.room);
                    if (gw && gw.room) r = String(gw.room).trim();
                  }
                  if (!r && serverData && Array.isArray(serverData.workload)) {
                    const sw = serverData.workload.find(w => w.subject === s.subject && w.teacher === s.teacher && w.room);
                    if (sw && sw.room) r = String(sw.room).trim();
                  }
                  if (!r) return '';
                  if (isKindergartenRoom(r)) {
                    const timeStr = (s.startTime && s.endTime) ? (' (' + s.startTime + '-' + s.endTime + ')') : '';
                    return '<span class="kg-room-tag" style="background:#fdf2f8; color:#be185d; border:1px solid #fbcfe8; border-radius:3px; padding:1px 4px; font-size:10px; font-weight:700;"><i class="fa-solid fa-shapes"></i> ' + escapeHtml(r) + timeStr + '</span>';
                  }
                  return escapeHtml(r);
                }).filter(Boolean);
                const uniqueRooms = [...new Set(roomLabels)].join(', ');
                secondaryText = uniqueRooms ? "ห้อง: " + uniqueRooms : "";
              }
            }
            let subNameHtml = secondaryText ? `<span class="sub-name">${secondaryText}</span>` : "";
            let groupBadge = (!isForExport && groupId !== "") ? `<span class="group-tag" style="color:#7e22ce; font-size:9.5px; line-height:1.1; font-weight:bold; display:block; margin-top:1px;"><i class="fa-solid fa-users-rectangle"></i> ${escapeHtml(groupId)}</span>` : '';

            displayTxt = `${uniqueSubjects}${subNameHtml}${groupBadge}`;

            if (!isForExport && groupId !== "" && fullGroupSlots.length > 1 && !tableLegend[groupId]) {
                let combos = [];
                fullGroupSlots.forEach(s => {
                    let tName = s.teacher.replace(/^ครู\s*/, ''); 
                    let key = `${s.subjectCode} ${s.subject}|${tName}`;
                    let found = combos.find(c => c.key === key);
                    if (!found) { found = { subject: s.subject, teacher: tName, rooms: [], key: key }; combos.push(found); }
                    if (s.room && !found.rooms.includes(s.room)) found.rooms.push(s.room);
                });
                
                let legendStr = combos.map(c => {
                    let rStr = c.rooms.length > 0 ? (isKg ? ` Room ${c.rooms.map(r=>escapeHtml(r)).sort().join(', ')}` : ` ห้อง ${c.rooms.map(r=>escapeHtml(r)).sort().join(' , ')}`) : "";
                    const tNameDisplay = isKg ? getKindergartenTeacherName(c.teacher) : c.teacher;
                    return isKg
                      ? `Subject <b>${escapeHtml(c.subject)}</b> Teacher <b>${escapeHtml(tNameDisplay)}</b>${rStr}`
                      : `วิชา<b>${escapeHtml(c.subject)}</b> ครู<b>${escapeHtml(c.teacher)}</b>${rStr}`;
                }).join(isKg ? ' and ' : ' และ ');
                
                tableLegend[groupId] = legendStr;
            }

            const slotTeachers = uniqueTeachers.map(t => isKg ? getKindergartenTeacherName(t) : String(t).replace(/^ครู\s*/, '')).join(', ');
            const slotRooms = [...new Set(slots.map(s => s.room || (type === 'room' ? filterVal : '')).filter(Boolean))].join(', ');
            const slotCodes = [...new Set(slots.map(s => s.subjectCode).filter(Boolean))].join(', ');
            const slotNames = [...new Set(slots.map(s => s.subject).filter(Boolean))].join(', ');
            const slotTooltip = isKg
              ? `Subject Code: ${slotCodes || '-'}\nSubject: ${slotNames || '-'}\nRoom: ${slotRooms || '-'}\nTeacher: ${slotTeachers || '-'}`
              : `รหัสวิชา: ${slotCodes || '-'}\nวิชา: ${slotNames || '-'}\nห้องเรียน: ${slotRooms || '-'}\nครูผู้สอน: ${slotTeachers || '-'}`;

            let delFn = type === 'room' ? `deleteSlotGroupFromRoom('${day}', ${p.index}, '${escapeJsArg(filterVal)}')` : `deleteSlotGroupFromTeacher('${day}', ${p.index}, '${escapeJsArg(filterVal)}')`;
            
            html += `<td colspan="${consecutiveCount}" ondragover="allowDrop(event)" ondragleave="dragLeave(event)" ondrop="dropOnTable(event, '${day}', ${p.index}, 1, '${type}', '${escapeJsArg(filterVal)}')">
              <div class="slot" draggable="true" title="${escapeHtml(slotTooltip)}" ondragstart="evDragStart(event, 'TABLE', '${wIdStr}', '${day}', ${p.index}, '${escapeJsArg(slotData.teacher)}', '${escapeJsArg(slotData.room)}')">
                ${lockBtn}<div class="btn-delete" title="ลบวิชานี้ออกจากคาบนี้" onclick="${delFn}"><i class="fa-solid fa-xmark"></i></div>${displayTxt}
              </div></td>`;
          } else {
            let emptyContent = isForExport ? "&nbsp;" : (isKg ? "&nbsp;" : "ว่าง");
            html += `<td ondragover="allowDrop(event)" ondragleave="dragLeave(event)" ondrop="dropOnTable(event, '${day}', ${p.index}, -1, '${type}', '${escapeJsArg(filterVal)}')"><div class="empty-dropzone">${emptyContent}</div></td>`;
          }
        });
        html += `</tr>`;
      });
      html += `</tbody></table>`;
      
      const dirSig = (window.SitabutrAPI && typeof window.SitabutrAPI.getSignatory === 'function')
        ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง')
        : { formattedName: '(...........................................)', title: 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง' };

      if (isKg) {
        html += `
          <div class="print-signature-container" style="display: flex; justify-content: flex-end; width: 100%; box-sizing: border-box; margin-top: 18px; padding-right: 0;">
            <div class="print-sig-col" style="text-align: center; min-width: 260px; margin-left: auto;">
              <div class="sig-line">Signed ...........................................................</div>
              <div class="sig-name">${dirSig.formattedName}</div>
              <div class="sig-role"><b>School Director</b></div>
            </div>
          </div>
        `;
      } else {
        html += `
          <div class="print-signature-container" style="display: flex; justify-content: flex-end; width: 100%; box-sizing: border-box; margin-top: 18px; padding-right: 0;">
            <div class="print-sig-col" style="text-align: center; min-width: 260px; margin-left: auto;">
              <div class="sig-line">ลงชื่อ..........................................................</div>
              <div class="sig-name">${dirSig.formattedName}</div>
              <div class="sig-role"><b>${dirSig.title || 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง'}</b></div>
            </div>
          </div>
        `;
      }
      
      if (!isForExport && Object.keys(tableLegend).length > 0) {
          html += `<div class="legend-box" style="margin-top: 10px; font-size: 11.5px; background: #faf5ff; padding: 10px; border: 1px dashed #d8b4fe; border-radius: 6px; text-align: left;">`;
          html += `<b style="color: #7e22ce;"><i class="fa-solid fa-circle-info"></i> หมายเหตุการเรียนกลุ่ม:</b><ul style="margin: 5px 0 0 0; padding-left: 20px; color: #4c1d95; line-height: 1.5;">`;
          for (let g in tableLegend) { html += `<li><b>${g}:</b> ${tableLegend[g]}</li>`; }
          html += `</ul></div>`;
      }

      //  แถบสรุปภาระงานครูรายวัน (Teacher Daily Load Indicator)
      if (type === 'teacher' && !isForExport) {
          const daysList = (serverData && serverData.days) ? serverData.days : ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];
          let dayCounts = {};
          let totalTeacherPeriods = 0;
          daysList.forEach(d => {
              let taughtInDay = schedule.filter(s => s.teacher === filterVal && s.day === d);
              let uniquePeriods = [...new Set(taughtInDay.map(s => s.periodIndex))].length;
              dayCounts[d] = uniquePeriods;
              totalTeacherPeriods += uniquePeriods;
          });

          html += `<div class="teacher-summary-box">`;
          html += `<span><i class="fa-solid fa-chart-pie"></i> <b>ภาระงานครู ${filterVal}:</b> รวม <b>${totalTeacherPeriods}</b> คาบ/สัปดาห์</span>`;
          daysList.forEach(d => {
              let count = dayCounts[d] || 0;
              let isHeavy = count >= 5;
              let heavyClass = isHeavy ? 'teacher-day-chip heavy' : 'teacher-day-chip';
              let heavyIcon = isHeavy ? ' <i class="fa-solid fa-triangle-exclamation" title="สอน 5 คาบขึ้นไป/วัน"></i>' : '';
              html += `<span class="${heavyClass}">${d}: ${count} คาบ${heavyIcon}</span>`;
          });
          html += `</div>`;
      }
      return html;
    }

    function autoFitTimetableSlots(rootEl) {
      const scope = rootEl || document;
      const slots = scope.querySelectorAll('.timetable-grid td:not(.fixed-activity):not(.kg-activity-cell) .slot');
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        const td = slot.closest('td');
        if (!td || !td.clientHeight || !td.clientWidth) continue;
        const parts = slot.querySelectorAll('b.sub-code, b.sub-title, .sub-name');
        slot.style.fontSize = '';
        slot.style.lineHeight = '';
        for (let p = 0; p < parts.length; p++) {
          parts[p].style.fontSize = '';
          parts[p].style.lineHeight = '';
        }
        const maxH = Math.max(40, td.clientHeight - 4);
        const maxW = Math.max(44, td.clientWidth - 4);
        if (slot.scrollHeight <= maxH && slot.scrollWidth <= maxW) continue;
        const baseSizes = [];
        for (let b = 0; b < parts.length; b++) {
          baseSizes.push(parseFloat(window.getComputedStyle(parts[b]).fontSize) || 10.5);
        }
        let scale = 0.94;
        while (scale >= 0.60 && (slot.scrollHeight > maxH || slot.scrollWidth > maxW)) {
          slot.style.lineHeight = '1.08';
          for (let k = 0; k < parts.length; k++) {
            const nextPx = Math.max(6.5, +(baseSizes[k] * scale).toFixed(2));
            parts[k].style.fontSize = nextPx + 'px';
            parts[k].style.lineHeight = '1.08';
          }
          scale = +(scale - 0.06).toFixed(2);
        }
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeprint', function() {
        autoFitTimetableSlots(document.getElementById('timetableDisplay'));
      });
    }

    function renderTableDisplay() {
      if(!serverData) return;
      const type = document.getElementById('reportType').value;
      let filterVal = document.getElementById('reportFilter') ? document.getElementById('reportFilter').value : '';
      const level = document.getElementById('educationLevel') ? document.getElementById('educationLevel').value : 'all';
      if (!filterVal) {
        if (level === 'kindergarten') {
          filterVal = (type === 'room') ? 'อ.1/1' : '';
        }
      }
      if (!filterVal) {
        const filterSelect = document.getElementById('reportFilter');
        if (filterSelect && filterSelect.options && filterSelect.options.length > 0) {
          filterVal = filterSelect.options[0].value;
          filterSelect.value = filterVal;
        }
      }
      if (!filterVal) return;

      const dispEl = document.getElementById('timetableDisplay');
      dispEl.innerHTML = buildTableHTML(type, filterVal, false);
      autoFitTimetableSlots(dispEl);
      if (type === 'room') {
        const roomInput = document.getElementById('homeroomTeacherInput');
        if (roomInput && document.activeElement !== roomInput) {
          roomInput.value = getHomeroomTeacher(filterVal) || '';
        }
      } else if (type === 'teacher') {
        const searchInput = document.getElementById('teacherSearchInput');
        if (searchInput && document.activeElement !== searchInput) {
          searchInput.value = filterVal || '';
        }
      }
      const levelBadge = document.getElementById('teacherLevelBadge');
      if (levelBadge) {
        if (type === 'teacher' && filterVal) {
          const tInfo = getTeacherLevelInfo(filterVal);
          levelBadge.style.display = 'inline-flex';
          let bg = '#f8fafc', color = '#475569', border = '#e2e8f0';
          if (tInfo.primaryCategory === 'kindergarten') {
            bg = '#fdf2f8'; color = '#be185d'; border = '#fbcfe8';
          } else if (tInfo.primaryCategory === 'primary') {
            bg = '#f0f9ff'; color = '#0369a1'; border = '#bae6fd';
          } else if (tInfo.primaryCategory === 'secondary') {
            bg = '#f5f3ff'; color = '#6d28d9'; border = '#ddd6fe';
          } else if (tInfo.primaryCategory === 'cross_level') {
            bg = '#f0fdf4'; color = '#15803d'; border = '#bbf7d0';
          }
          levelBadge.style.background = bg;
          levelBadge.style.color = color;
          levelBadge.style.border = `1px solid ${border}`;
          levelBadge.innerHTML = `<i class="${tInfo.icon}"></i> ครูสายชั้น: <b>${tInfo.levelLabel}</b>`;
        } else {
          levelBadge.style.display = 'none';
        }
      }
    }

    function showStatus(msg, silent = false) {
      var el = document.getElementById('statusAction');
      if (el) {
        el.innerHTML = msg || '';
        if (msg) setTimeout(() => { if (el.innerHTML === msg) el.innerHTML = ""; }, 3000); 
      }
      if (msg && !silent) {
        let type = 'info';
        let cleanMsg = msg.replace(/^[^\w\u0E00-\u0E7F]+/g, '').trim();
        if (msg.includes('สำเร็จ') || msg.includes('เรียบร้อย')) type = 'success';
        else if (msg.includes('ข้อผิดพลาด') || msg.includes('ไม่สำเร็จ') || msg.includes('ไม่ได้')) type = 'error';
        else if (msg.includes('เตือน')) type = 'warning';
        showToast('แจ้งเตือนระบบ', cleanMsg || msg, type, 3500);
      }
    }

    function allowDrop(ev) { 
      ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; 
      let z = ev.currentTarget.querySelector('.empty-dropzone') || ev.currentTarget.querySelector('.slot'); 
      if(z) z.classList.add('drag-over-zone');
    }
    function dragLeave(ev) { 
      let z = ev.currentTarget.querySelector('.empty-dropzone') || ev.currentTarget.querySelector('.slot'); 
      if(z) z.classList.remove('drag-over-zone'); 
    }
    
    function evDragStart(ev, source, id, oldDay = "", oldPeriodIndex = "", oldTeacher = "", oldRoom = "") { 
      currentDragData = { source, id: id.toString(), oldDay, oldPeriodIndex: oldPeriodIndex.toString(), oldTeacher, oldRoom };
      if(ev.dataTransfer) { ev.dataTransfer.setData("text/plain", "drag"); ev.dataTransfer.effectAllowed = "move"; }
      highlightValidDropZones(id, source, oldDay, oldPeriodIndex);
    }

    function dropOnTable(ev, targetDay, targetPeriodIndex, currentSlotStatus, currentViewType, filterValue) {
      ev.preventDefault();
      let z = ev.currentTarget.querySelector('.empty-dropzone') || ev.currentTarget.querySelector('.slot');
      if(z) z.classList.remove('drag-over-zone');
      
      let dragData = currentDragData; 
      if(!dragData) { clearDropZoneHighlights(); return; }
      let draggedTask = serverData.workload.find(w => w.id === parseInt(dragData.id));
      if (!draggedTask) { clearDropZoneHighlights(); return; }

      let moveItems = [];
      let slotA_Tasks = [];
      let partnerSlots = [];
      let isConsecutiveBlock = false;
      let partnerRelativeOffset = 0; // -1 for backward, +1 for forward
      let allMovingSlots = [];

      // 1. ระบุ Group ID ที่แท้จริง (จากทั้งตาราง และชีต data)
      let groupId = draggedTask.groupId || "";

      if (dragData.source === "TABLE") {
          let oldPIdx = parseInt(dragData.oldPeriodIndex);
          // ค้นหาวิชาที่ผู้ใช้กดลากจากตาราง
          let clickedSlot = schedule.find(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx && s.subject === draggedTask.subject && (draggedTask.subjectCode ? s.subjectCode === draggedTask.subjectCode : true) && (s.teacher === dragData.oldTeacher || s.room === dragData.oldRoom));
          if (clickedSlot && clickedSlot.groupId && clickedSlot.groupId !== "") {
              groupId = clickedSlot.groupId;
          }

          // ค้นหาวิชาทั้งหมดในคาบเดิม (slotA_Tasks) ของกลุ่มนี้
          if (groupId !== "") {
              slotA_Tasks = schedule.filter(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx && s.groupId === groupId);
          } else {
              slotA_Tasks = schedule.filter(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx && s.subject === draggedTask.subject && (draggedTask.subjectCode ? s.subjectCode === draggedTask.subjectCode : true) && s.room === dragData.oldRoom && s.teacher === dragData.oldTeacher);
          }

          // ตรวจสอบคาบติดกัน (Consecutive Partners) ทั้งเดินหน้า (+1) และถอยหลัง (-1)
          let forwardPartners = [];
          let backwardPartners = [];
          if (groupId !== "") {
              forwardPartners = schedule.filter(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx + 1 && s.groupId === groupId);
              backwardPartners = schedule.filter(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx - 1 && s.groupId === groupId);
          } else {
              forwardPartners = schedule.filter(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx + 1 && s.subject === draggedTask.subject && (draggedTask.subjectCode ? s.subjectCode === draggedTask.subjectCode : true) && s.room === dragData.oldRoom && s.teacher === dragData.oldTeacher);
              backwardPartners = schedule.filter(s => s.day === dragData.oldDay && s.periodIndex === oldPIdx - 1 && s.subject === draggedTask.subject && (draggedTask.subjectCode ? s.subjectCode === draggedTask.subjectCode : true) && s.room === dragData.oldRoom && s.teacher === dragData.oldTeacher);
          }

          if (forwardPartners.length > 0) {
              partnerSlots = forwardPartners;
              isConsecutiveBlock = true;
              partnerRelativeOffset = 1;
          } else if (backwardPartners.length > 0) {
              partnerSlots = backwardPartners;
              isConsecutiveBlock = true;
              partnerRelativeOffset = -1;
          }

          allMovingSlots = [...slotA_Tasks, ...partnerSlots];
          moveItems = slotA_Tasks;
      } else {
          // ลากจาก SIDEBAR
          if (groupId !== "") {
              moveItems = serverData.workload.filter(w => w.groupId === groupId);
          } else {
              // รองรับการลากวิชา Co-teaching / Hybrid จาก Sidebar อัตโนมัติ (แม้ไม่ได้ใส่ Group ID ในฐานข้อมูล)
              let hasCoTeacher = serverData.workload.some(other => other.id !== draggedTask.id && other.room === draggedTask.room && other.subject === draggedTask.subject);
              let isHybrid = hybridKeywords.some(kw => draggedTask.subject.includes(kw)) && hasCoTeacher;
              if (isHybrid) {
                  moveItems = serverData.workload.filter(w => w.room === draggedTask.room && w.subject === draggedTask.subject && ((w.subjectCode || "") === (draggedTask.subjectCode || "")));
                  groupId = `รวมกลุ่ม${draggedTask.room}-${draggedTask.subject}`;
              } else {
                  moveItems = [draggedTask];
              }
          }
          slotA_Tasks = moveItems;

          // ตรวจสอบว่าวิชานี้ต้องลง 2 คาบติดกันหรือไม่
          if (draggedTask.consecutive > 1) {
              let canDoConsecutive = moveItems.every(t => (t.periods - getAssignedPeriodsCount(t)) >= 2);
              if (canDoConsecutive) {
                  isConsecutiveBlock = true;
                  partnerSlots = moveItems;
                  partnerRelativeOffset = 1;
              }
          }
          allMovingSlots = [];
      }

      if (moveItems.length === 0) { currentDragData = null; clearDropZoneHighlights(); return; }

      // ตรวจสอบความขัดแย้งภายในกลุ่มเอง (Internal Group Consistency)
      //  รองรับสถานการณ์: ครู 1 คนสอน 2 ห้อง (หรือหลายห้อง) ในคาบเดียวกัน คือการเรียนรวมห้อง (Combined Class)
      const isCombinedGroup = groupId && (
        groupId.startsWith('GRP_COMB_') ||
        groupId.startsWith('GRP_PARALLEL_') ||
        groupId.startsWith('รวมกลุ่ม') ||
        groupId.toLowerCase().includes('comb') ||
        groupId.toLowerCase().includes('รวม') ||
        moveItems.some(m => m.isCombined)
      );

      // หากเป็นกลุ่มเรียนรวม (Combined Class) หรือวิชาเดียวกัน ครู 1 คนสามารถสอนหลายห้องพร้อมกันในคาบเดียวกันได้ 100%
      if (!isCombinedGroup) {
        let distinctTeachersInMove = {};
        for (let item of moveItems) {
          if (!distinctTeachersInMove[item.teacher]) {
            distinctTeachersInMove[item.teacher] = [item.room];
          } else if (!distinctTeachersInMove[item.teacher].includes(item.room)) {
            // หากวิชาต่างกันโดยสิ้นเชิง และไม่ได้ผูกกลุ่มเรียนรวม จึงจะแจ้งเตือน
            const sameSubject = moveItems.every(m => m.subject === moveItems[0].subject);
            if (!sameSubject) {
              showToast('กลุ่มวิชาขัดแย้ง', `ในกลุ่มนี้ครู${item.teacher} ถูกกำหนดให้สอนหลายห้องพร้อมกันต่างวิชา (${[...distinctTeachersInMove[item.teacher], item.room].join(', ')}) หากต้องการสอนรวมกรุณาเลือกโหมดเรียนรวม หรือหากสอนคนละคาบกรุณาลบ Group ID ออก`, 'error', 5500);
              currentDragData = null; clearDropZoneHighlights(); return;
            }
          }
        }
      }

      // ตรวจสอบโควตาคาบคงเหลือเมื่อลากจาก SIDEBAR
      if (dragData.source !== "TABLE") {
        let neededPeriods = isConsecutiveBlock ? 2 : 1;
        let overbooked = moveItems.filter(t => (t.periods - getAssignedPeriodsCount(t)) < neededPeriods);
        if (overbooked.length > 0) {
          if (moveItems.length > 1) {
            let conflictNames = overbooked.map(t => `${t.subjectCode ? t.subjectCode + ' ' : ''}${t.subject} (เหลือ ${Math.max(0, t.periods - getAssignedPeriodsCount(t))} คาบ)`).join(', ');
            showToast('วิชาในกลุ่มจัดครบแล้ว', `ไม่สามารถลงกลุ่ม "${groupId}" พร้อมกันได้ เนื่องจากวิชาในกลุ่ม: ${conflictNames} จัดครบตามโควตาแล้ว (หากวิชาสอนคนละวัน/เวลา กรุณาลบ Group ID ออก)`, 'warning', 6000);
          } else {
            showToast('วิชาจัดครบแล้ว', 'วิชานี้จัดลงตารางครบตามจำนวนคาบแล้ว หากต้องการย้ายให้ลากจากในตาราง', 'warning', 4000);
          }
          currentDragData = null; clearDropZoneHighlights(); return;
        }
      }

      // ตรวจสอบมุมมองรายงาน (Room/Teacher View Filter Guard)
      let checkItems = (dragData.source === "TABLE") ? allMovingSlots : moveItems;
      if (currentViewType === 'room' && !checkItems.some(t => t.room === filterValue)) {
        showToast('วางไม่ได้', 'วิชานี้เป็นของห้องอื่น ไม่ตรงกับห้องที่เลือกดู', 'error', 3500);
        currentDragData = null; clearDropZoneHighlights(); return;
      }
      if (currentViewType === 'teacher' && !checkItems.some(t => t.teacher === filterValue)) {
        showToast('วางไม่ได้', 'วิชานี้เป็นของครูท่านอื่น ไม่ตรงกับครูที่เลือกดู', 'error', 3500);
        currentDragData = null; clearDropZoneHighlights(); return;
      }

      // 2. ตรวจสอบคาบเป้าหมาย (Target Periods Validity)
      let activePeriods = getActivePeriodsConfig(
        currentViewType === 'room' ? filterValue : null,
        currentViewType === 'teacher' ? filterValue : null
      );
      let p0Config = (activePeriods || []).find(p => p.index === targetPeriodIndex);
      if (!p0Config || !p0Config.isTeaching) {
        showToast('วางไม่ได้', 'คาบนี้ไม่ใช่คาบเรียน (เป็นช่วงกิจกรรมหรือพัก)', 'warning', 3500);
        currentDragData = null; clearDropZoneHighlights(); return;
      }

      let p1Config = null;
      if (isConsecutiveBlock) {
        p1Config = (activePeriods || []).find(p => p.index === targetPeriodIndex + 1);
        if (!p1Config || !p1Config.isTeaching) {
          showToast('วางไม่ได้', 'วิชานี้เป็น 2 คาบติดกัน แต่คาบถัดไปไม่ใช่คาบเรียนหรือหมดคาบแล้ว', 'warning', 4000);
          currentDragData = null; clearDropZoneHighlights(); return;
        }
      }

      // 3. กรองตารางโดยยกเว้นวิชาในบล็อกที่กำลังเคลื่อนย้ายทั้งหมด (รวมทั้ง 2 คาบ และสมาชิกทุกห้อง/ครูในกลุ่ม)
      let scheduleWithoutMoving = (dragData.source === "TABLE")
          ? schedule.filter(s => !allMovingSlots.includes(s))
          : schedule;

      // ตรวจสอบการชนในคาบเป้าหมายที่ 1 (targetPeriodIndex)
      let blockingSlotsP0 = scheduleWithoutMoving.filter(s => {
        if (s.day !== targetDay) return false;
        if (groupId && s.groupId === groupId) return false;
        return checkItems.some(t => {
          if (s.room === t.room) return s.periodIndex === targetPeriodIndex;
          if (s.teacher === t.teacher) {
            const isSlotKg = isKindergartenRoom(s.room);
            const isTargetKg = isKindergartenRoom(t.room);
            if (isSlotKg === isTargetKg) return s.periodIndex === targetPeriodIndex;
            if (s.startTime && s.endTime && p0Config.startTime && p0Config.endTime) {
              return isTimeOverlapping(s.startTime, s.endTime, p0Config.startTime, p0Config.endTime);
            }
            return s.periodIndex === targetPeriodIndex;
          }
          return false;
        });
      });

      // ตรวจสอบการชนในคาบเป้าหมายที่ 2 (targetPeriodIndex + 1 ถ้าเป็นบล็อกติดกัน)
      let blockingSlotsP1 = [];
      if (isConsecutiveBlock && p1Config) {
        blockingSlotsP1 = scheduleWithoutMoving.filter(s => {
          if (s.day !== targetDay) return false;
          if (groupId && s.groupId === groupId) return false;
          return checkItems.some(t => {
            if (s.room === t.room) return s.periodIndex === (targetPeriodIndex + 1);
            if (s.teacher === t.teacher) {
              const isSlotKg = isKindergartenRoom(s.room);
              const isTargetKg = isKindergartenRoom(t.room);
              if (isSlotKg === isTargetKg) return s.periodIndex === (targetPeriodIndex + 1);
              if (s.startTime && s.endTime && p1Config.startTime && p1Config.endTime) {
                return isTimeOverlapping(s.startTime, s.endTime, p1Config.startTime, p1Config.endTime);
              }
              return s.periodIndex === (targetPeriodIndex + 1);
            }
            return false;
          });
        });
      }

      let totalBlocking = [...blockingSlotsP0, ...blockingSlotsP1];

      // 4. กรณีเกิดการชน (Collision Handling)
      if (totalBlocking.length > 0) {
          // หากเป็น 1 คาบปกติที่ลากจาก TABLE และไม่มีคาบติดกัน ลองตรวจสอบการสลับ (Swap)
          if (dragData.source === "TABLE" && !isConsecutiveBlock && blockingSlotsP0.length > 0) {
              let bTasks = scheduleWithoutMoving.filter(s => s.day === targetDay && s.periodIndex === targetPeriodIndex && blockingSlotsP0.some(b => b.subject === s.subject && ((b.subjectCode || "") === (s.subjectCode || "")) && b.room === s.room && b.teacher === s.teacher));
              let bGroupIds = [...new Set(bTasks.map(b => b.groupId).filter(g => g !== ""))];
              let extendedBTasks = scheduleWithoutMoving.filter(s => s.day === targetDay && s.periodIndex === targetPeriodIndex && (bTasks.includes(s) || (s.groupId !== "" && bGroupIds.includes(s.groupId))));
              bTasks = extendedBTasks;

              // ตรวจสอบว่า B ถูกล็อคหรือไม่ (ถ้าถูกล็อค ห้ามสลับ)
              let bIsLocked = bTasks.some(b => b.isLocked);
              if (bIsLocked) {
                showToast('ตำแหน่งถูกล็อค', 'ไม่สามารถสลับได้ เนื่องจากวิชาเดิมในช่องนี้ถูกล็อคไว้ ()', 'warning', 4500);
                currentDragData = null; clearDropZoneHighlights(); return;
              }

              // ตรวจสอบว่า B มีคาบติดกันหรือไม่ (ถ้า B มีคาบติดกัน ห้ามสลับ 1 คาบเพื่อไม่ให้บล็อกของ B แตก)
              let bHasPartner = scheduleWithoutMoving.some(s => s.day === targetDay && Math.abs(s.periodIndex - targetPeriodIndex) === 1 && bTasks.some(b => (b.groupId !== "" && s.groupId === b.groupId) || (s.subject === b.subject && ((s.subjectCode || "") === (b.subjectCode || "")) && s.room === b.room && s.teacher === b.teacher)));

              if (!bHasPartner) {
                  let tempSchedule = scheduleWithoutMoving.filter(s => !bTasks.includes(s));
                  let aCanFit = !tempSchedule.some(s => s.day === targetDay && s.periodIndex === targetPeriodIndex && moveItems.some(t => s.room === t.room || s.teacher === t.teacher));
                  let bCanFit = !tempSchedule.some(s => s.day === dragData.oldDay && s.periodIndex === parseInt(dragData.oldPeriodIndex) && bTasks.some(b => s.room === b.room || s.teacher === b.teacher));

                  if (aCanFit && bCanFit) {
                      saveUndoSnapshot();
                      let oldPConfig = serverData.periodsConfig.find(p => p.index === parseInt(dragData.oldPeriodIndex));
                      moveItems.forEach(t => { tempSchedule.push({ day: targetDay, periodIndex: targetPeriodIndex, periodName: p0Config.periodName, room: t.room, subjectCode: t.subjectCode, subject: t.subject, teacher: t.teacher, isLocked: true, groupId: t.groupId || "" }); });
                      bTasks.forEach(b => { tempSchedule.push({...b, day: dragData.oldDay, periodIndex: parseInt(dragData.oldPeriodIndex), periodName: oldPConfig ? oldPConfig.periodName : b.periodName, isLocked: true}); });
                      schedule = tempSchedule; currentDragData = null; clearDropZoneHighlights(); saveStateToLocal(); renderTableDisplay(); renderWorkloadList(); showStatus('สลับตำแหน่งสำเร็จ!'); return;
                  }
              }
          }

          //  Zero-Collision Hard Block: แจ้งเตือนสาเหตุการชนอย่างชัดเจน 100%
          let teacherConflict = totalBlocking.find(s => checkItems.some(t => s.teacher === t.teacher));
          if (teacherConflict) {
            showToast('วางไม่ได้ (ครูติดสอน)', `ครู${teacherConflict.teacher} ติดสอนห้อง ${teacherConflict.room} ในคาบนี้แล้ว ไม่สามารถลงซ้ำได้`, 'error', 4500);
            currentDragData = null; clearDropZoneHighlights(); return;
          }
          let roomConflict = totalBlocking.find(s => checkItems.some(t => s.room === t.room));
          if (roomConflict) {
            showToast('วางไม่ได้ (ห้องไม่ว่าง)', `ห้อง ${roomConflict.room} มีวิชา ${roomConflict.subject} (ครู${roomConflict.teacher}) ในคาบนี้แล้ว`, 'error', 4500);
            currentDragData = null; clearDropZoneHighlights(); return;
          }
          showToast('วางไม่ได้', 'ติดตารางสอนของห้องหรือครูในคาบนี้แล้ว', 'error', 4000);
          currentDragData = null; clearDropZoneHighlights(); return;
      }

      // 5. บันทึก Undo Snapshot และจัดวางวิชาลงตาราง
      saveUndoSnapshot();

      if (dragData.source === "TABLE") {
          // ลบตำแหน่งเดิมของบล็อกทั้งหมด (ทั้งคาบหลักและคาบติดกัน สมาชิกทุกคน)
          schedule = schedule.filter(s => !allMovingSlots.includes(s));

          // จัดลำดับ Tasks ของคาบ 0 และ คาบ 1
          let p0Tasks = (partnerRelativeOffset === -1) ? partnerSlots : slotA_Tasks;
          let p1Tasks = (partnerRelativeOffset === -1) ? slotA_Tasks : partnerSlots;

          // วางคาบแรก (targetPeriodIndex)
          p0Tasks.forEach(t => {
            schedule.push({
              day: targetDay,
              periodIndex: targetPeriodIndex,
              periodName: p0Config.periodName,
              room: t.room,
              subjectCode: t.subjectCode,
              subject: t.subject,
              teacher: t.teacher,
              isLocked: true,
              groupId: t.groupId || ""
            });
          });

          // วางคาบติดกัน (targetPeriodIndex + 1)
          if (isConsecutiveBlock && p1Tasks.length > 0 && p1Config) {
            p1Tasks.forEach(pt => {
              schedule.push({
                day: targetDay,
                periodIndex: targetPeriodIndex + 1,
                periodName: p1Config.periodName,
                room: pt.room,
                subjectCode: pt.subjectCode,
                subject: pt.subject,
                teacher: pt.teacher,
                isLocked: true,
                groupId: pt.groupId || ""
              });
            });
          }
      } else {
          // จัดวางจาก SIDEBAR
          let neededPeriods = isConsecutiveBlock ? 2 : 1;
          let overbooked = moveItems.filter(t => (t.periods - getAssignedPeriodsCount(t)) < neededPeriods);
          if (overbooked.length > 0) {
            showToast('วิชาจัดครบแล้ว', 'วิชานี้เหลือคาบไม่เพียงพอสำหรับจัดลงตาราง', 'warning', 3500);
            currentDragData = null; clearDropZoneHighlights(); return;
          }

          moveItems.forEach(t => {
            schedule.push({
              day: targetDay,
              periodIndex: targetPeriodIndex,
              periodName: p0Config.periodName,
              room: t.room,
              subjectCode: t.subjectCode,
              subject: t.subject,
              teacher: t.teacher,
              isLocked: true,
              groupId: t.groupId || ""
            });
          });

          if (isConsecutiveBlock && p1Config) {
            moveItems.forEach(t => {
              schedule.push({
                day: targetDay,
                periodIndex: targetPeriodIndex + 1,
                periodName: p1Config.periodName,
                room: t.room,
                subjectCode: t.subjectCode,
                subject: t.subject,
                teacher: t.teacher,
                isLocked: true,
                groupId: t.groupId || ""
              });
            });
          }
      }

      currentDragData = null;
      clearDropZoneHighlights();
      saveStateToLocal();
      renderTableDisplay();
      renderWorkloadList();
      showStatus(isConsecutiveBlock ? 'ย้ายบล็อก 2 คาบติดกันสำเร็จครบทั้งกลุ่ม!' : 'ย้ายวิชาสำเร็จ!');
    }

    //  ระบบสลับสถานะล็อคคาบเรียนใน 1 คลิก (1-Click Table Slot Lock/Unlock Toggle)
    function toggleSlotLock(event, day, periodIndex, filterVal, type) {
      if (event) event.stopPropagation();
      let activeCfg = getActivePeriodsConfig(type === 'room' ? filterVal : null, type === 'teacher' ? filterVal : null);
      let targetP = (activeCfg || []).find(p => p.index === periodIndex);
      let isKgTable = false;
      if (type === 'room') {
        isKgTable = isKindergartenRoom(filterVal);
      } else {
        const tInfo = getTeacherLevelInfo(filterVal);
        isKgTable = (tInfo.primaryCategory === 'kindergarten' || (tInfo.isKg && !tInfo.isPri && !tInfo.isSec));
      }
      let slots = getSlotsForCell(type, filterVal, day, targetP, isKgTable);
      if (slots.length === 0) {
        slots = type === 'room'
          ? schedule.filter(s => s.day === day && s.periodIndex === periodIndex && s.room === filterVal)
          : schedule.filter(s => s.day === day && s.periodIndex === periodIndex && normalizeTeacher(s.teacher) === normalizeTeacher(filterVal));
      }

      if (slots.length === 0) return;

      let currentlyLocked = slots.some(s => s.isLocked);
      let newLockState = !currentlyLocked;

      // ตรวจสอบคาบติดกัน (Consecutive Partners) เพื่อล็อค/ปลดล็อคทั้งบล็อกพร้อมกัน
      let firstSlot = slots[0];
      let partnerSlots = schedule.filter(s => 
        s.day === day && 
        Math.abs(s.periodIndex - firstSlot.periodIndex) === 1 && 
        s.room === firstSlot.room && 
        s.subject === firstSlot.subject && 
        ((s.subjectCode || '') === (firstSlot.subjectCode || ''))
      );
      let periodsToToggle = [firstSlot.periodIndex, ...partnerSlots.map(p => p.periodIndex)];

      // หากเป็นกลุ่มวิชา (groupId) ให้ล็อค/ปลดล็อคทุกห้องในกลุ่มพร้อมกัน เพื่อรักษาความสอดคล้อง
      let groupIds = [...new Set(slots.map(s => s.groupId).filter(Boolean))];
      if (groupIds.length > 0) {
        schedule.forEach(s => {
          if (s.day === day && periodsToToggle.includes(s.periodIndex) && groupIds.includes(s.groupId)) {
            s.isLocked = newLockState;
          }
        });
      } else {
        schedule.forEach(s => {
          if (s.day === day && periodsToToggle.includes(s.periodIndex) && s.room === firstSlot.room && s.subject === firstSlot.subject && ((s.subjectCode || '') === (firstSlot.subjectCode || ''))) {
            s.isLocked = newLockState;
          }
        });
      }

      saveStateToLocal();
      renderTableDisplay();
      renderWorkloadList();

      if (newLockState) {
        showToast('ล็อคคาบแล้ว', `ล็อคคาบ ${day} (คาบที่ ${periodIndex}) สำเร็จ จะไม่ถูกสลับเมื่อจัดตารางอัตโนมัติ`, 'success', 3000);
      } else {
        showToast('ปลดล็อคแล้ว', `ปลดล็อคคาบ ${day} (คาบที่ ${periodIndex}) เรียบร้อยแล้ว`, 'info', 3000);
      }
    }

    async function deleteSlotGroupFromRoom(day, periodIndex, room) {
      let slot = schedule.find(item => item.day === day && item.periodIndex === periodIndex && item.room === room);
      if (!slot) return;

      const confirmed = await showConfirmModal({
        title: 'ยืนยันการลบคาบสอน',
        message: `คุณต้องการลบวิชา <b>"${slot.subjectCode ? slot.subjectCode + ' ' : ''}${slot.subject}"</b> ออกจากตารางใช่หรือไม่?`,
        subtext: ' ระบบจะลบทั้งกลุ่มวิชาและบล็อกคาบติดกัน (ถ้ามี) ออกจากตารางพร้อมกัน',
        confirmText: '<i class="fa-solid fa-trash-can"></i> ลบคาบนี้',
        cancelText: 'ยกเลิก',
        type: 'danger',
        icon: 'fa-trash-can'
      });

      if (!confirmed) return;

      saveUndoSnapshot();
      //  ลบคาบติดกันของวิชาเดียวกันในบล็อกเดียวกันทั้งหมด (Consecutive Delete)
      let partnerSlots = schedule.filter(item => item.day === day && Math.abs(item.periodIndex - periodIndex) === 1 && item.room === room && item.subject === slot.subject && ((item.subjectCode || "") === (slot.subjectCode || "")));
      let periodsToDelete = [periodIndex, ...partnerSlots.map(p => p.periodIndex)];
      if (slot.groupId && slot.groupId !== "") schedule = schedule.filter(item => !(item.day === day && periodsToDelete.includes(item.periodIndex) && item.groupId === slot.groupId));
      else schedule = schedule.filter(item => !(item.day === day && periodsToDelete.includes(item.periodIndex) && item.room === room && item.subject === slot.subject && ((item.subjectCode || "") === (slot.subjectCode || ""))));
      saveStateToLocal();
      renderTableDisplay();
      renderWorkloadList();
      showToast('สำเร็จ', 'ลบวิชาออกจากตารางเรียบร้อย', 'info', 2500);
    }

    async function deleteSlotGroupFromTeacher(day, periodIndex, teacher) {
      let activeCfg = getActivePeriodsConfig(null, teacher);
      let targetP = (activeCfg || []).find(p => p.index === periodIndex);
      let isKgTeacherTable = false;
      const tInfo = getTeacherLevelInfo(teacher);
      if (tInfo.primaryCategory === 'kindergarten' || (tInfo.isKg && !tInfo.isPri && !tInfo.isSec)) {
        isKgTeacherTable = true;
      }
      let foundSlots = getSlotsForCell('teacher', teacher, day, targetP, isKgTeacherTable);
      let slot = foundSlots.length > 0 ? foundSlots[0] : schedule.find(item => item.day === day && item.periodIndex === periodIndex && normalizeTeacher(item.teacher) === normalizeTeacher(teacher));
      if (!slot) return;

      const confirmed = await showConfirmModal({
        title: 'ยืนยันการลบคาบสอน',
        message: `คุณต้องการลบวิชา <b>"${slot.subjectCode ? slot.subjectCode + ' ' : ''}${slot.subject}"</b> ออกจากตารางใช่หรือไม่?`,
        subtext: ' ระบบจะลบทั้งกลุ่มวิชาและบล็อกคาบติดกัน (ถ้ามี) ออกจากตารางพร้อมกัน',
        confirmText: '<i class="fa-solid fa-trash-can"></i> ลบคาบนี้',
        cancelText: 'ยกเลิก',
        type: 'danger',
        icon: 'fa-trash-can'
      });

      if (!confirmed) return;

      saveUndoSnapshot();
      //  ลบคาบติดกันของวิชาเดียวกันในบล็อกเดียวกันทั้งหมด (Consecutive Delete)
      let partnerSlots = schedule.filter(item => item.day === day && Math.abs(item.periodIndex - slot.periodIndex) === 1 && normalizeTeacher(item.teacher) === normalizeTeacher(teacher) && item.subject === slot.subject && ((item.subjectCode || "") === (slot.subjectCode || "")));
      let periodsToDelete = [slot.periodIndex, ...partnerSlots.map(p => p.periodIndex)];
      if (slot.groupId && slot.groupId !== "") schedule = schedule.filter(item => !(item.day === day && periodsToDelete.includes(item.periodIndex) && item.groupId === slot.groupId));
      else schedule = schedule.filter(item => !(item.day === day && periodsToDelete.includes(item.periodIndex) && normalizeTeacher(item.teacher) === normalizeTeacher(teacher) && item.subject === slot.subject && ((item.subjectCode || "") === (slot.subjectCode || ""))));
      saveStateToLocal();
      renderTableDisplay();
      renderWorkloadList();
      showToast('สำเร็จ', 'ลบวิชาออกจากตารางเรียบร้อย', 'info', 2500);
    }

    async function saveToSheet() {
      if(schedule.length === 0) return showToast('แจ้งเตือน', 'ไม่มีข้อมูลตารางสอน กรุณาจัดตารางก่อนบันทึก', 'warning');
      const targetTermSheet = getAcademicYear() + " เทอม " + getAcademicSemester();
      //  ยืนยันก่อนบันทึก ป้องกันการเผลอกดทับตารางเดิมโดยไม่ได้ตั้งใจ
      const confirmed = await showConfirmModal({
        title: 'ยืนยันการบันทึกตารางสอน',
        message: `ยืนยันการบันทึกตารางสอนจำนวน <b>${schedule.length} คาบ</b> (ทุกระดับชั้น) ลงในฐานข้อมูล <code>${targetTermSheet}</code> ใช่หรือไม่?`,
        subtext: `<div style="color: #dc2626; font-weight: 600; margin-top: 4px;"><i class="fa-solid fa-circle-exclamation"></i> * หมายเหตุ: ระบบจัดเก็บข้อมูลตารางสอนย้อนหลัง 3 ปีการศึกษา หากเกินกว่า 3 ปีจะถูกลบออกโดยอัตโนมัติ</div><div style="margin-top: 3px;"> บันทึกข้อมูลตารางสอนทุกระดับชั้นลงฐานข้อมูล <code>${targetTermSheet}</code> และอัปเดต <code>schedule_db</code> ทันที</div>`,
        confirmText: '<i class="fa-solid fa-floppy-disk"></i> ยืนยันบันทึก',
        cancelText: 'ยกเลิก',
        type: 'info',
        icon: 'fa-cloud-arrow-up'
      });

      if (!confirmed) return;

      document.querySelector('.btn-save').innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึก...';
      showToast('กำลังบันทึก', `กำลังเขียนตารางสอนลงฐานข้อมูล ${targetTermSheet}...`, 'info', 3000);
      google.script.run.withSuccessHandler(m => { 
        showToast('สำเร็จ', m, 'success', 5000); 
        document.querySelector('.btn-save').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> 2. บันทึกลงฐานข้อมูล'; 
      }).withFailureHandler(err => {
        showToast('ข้อผิดพลาด', 'เกิดข้อผิดพลาด: ' + err.message, 'error', 6000);
        document.querySelector('.btn-save').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> 2. บันทึกลงฐานข้อมูล';
      }).saveResultToSheet(schedule, serverData.periodsConfig, serverData.days, getAcademicYear(), getAcademicSemester());
    }

    // ==========================================================================
    // ระบบดาวน์โหลดเทมเพลต Excel สำหรับกรอกโครงสร้างวิชาภายนอก
    // Enforces XML Spreadsheet 2003 with @ Text format (Zero Truncation Prevention)
    // ==========================================================================
    function generateExcelTemplateXml() {
      return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
  <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
    <Author>โรงเรียนสีตบุตรบำรุง</Author>
    <LastAuthor>โรงเรียนสีตบุตรบำรุง</LastAuthor>
    <Company>โรงเรียนสีตบุตรบำรุง</Company>
    <Version>16.00</Version>
  </DocumentProperties>
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Borders/>
      <Font ss:FontName="Cordia New" x:CharSet="222" ss:Size="14" ss:Color="#000000"/>
      <Interior/>
      <NumberFormat/>
      <Protection/>
    </Style>
    <Style ss:ID="Header">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#cbd5e1"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#cbd5e1"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#cbd5e1"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#cbd5e1"/>
      </Borders>
      <Font ss:FontName="Cordia New" x:CharSet="222" ss:Size="14" ss:Color="#FFFFFF" ss:Bold="1"/>
      <Interior ss:Color="#1E3A8A" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="TextCol">
      <Alignment ss:Vertical="Center"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
      </Borders>
      <NumberFormat ss:Format="@"/>
    </Style>
    <Style ss:ID="CenterCol">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
      </Borders>
      <NumberFormat ss:Format="@"/>
    </Style>
    <Style ss:ID="NumCol">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#e2e8f0"/>
      </Borders>
      <NumberFormat ss:Format="0"/>
    </Style>
    <Style ss:ID="GuideTitle">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Cordia New" x:CharSet="222" ss:Size="16" ss:Bold="1" ss:Color="#1E3A8A"/>
    </Style>
    <Style ss:ID="GuideHeader">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Cordia New" x:CharSet="222" ss:Size="14" ss:Bold="1" ss:Color="#0369A1"/>
      <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#BAE6FD"/>
      </Borders>
    </Style>
    <Style ss:ID="GuideItem">
      <Alignment ss:Vertical="Center"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F1F5F9"/>
      </Borders>
    </Style>
  </Styles>
  <Worksheet ss:Name="data">
    <Table ss:DefaultRowHeight="22">
      <Column ss:Width="110"/>
      <Column ss:Width="200"/>
      <Column ss:Width="100"/>
      <Column ss:Width="180"/>
      <Column ss:Width="85"/>
      <Column ss:Width="85"/>
      <Column ss:Width="140"/>
      <Column ss:Width="140"/>
      <Column ss:Width="130"/>
      <Row ss:Height="28">
        <Cell ss:StyleID="Header"><Data ss:Type="String">รหัสวิชา</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">ชื่อวิชา</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">ชั้น/ห้อง</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">ครูผู้สอน</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">จำนวนคาบ</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">คาบติดกัน</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">รหัสกลุ่ม (Group ID)</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">วันที่ล็อค</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">คาบที่ล็อค</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ท21101</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ภาษาไทยพื้นฐาน 1</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ม.1/1</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ครูสมชาย สมใจ (00123)</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">3</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">1</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ค21101</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">คณิตศาสตร์พื้นฐาน 1</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ม.1/1</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ครูสมศรี มีสุข</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">3</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">1</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">จันทร์, อังคาร</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">1-2, 3</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">อ21101</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ภาษาอังกฤษ (ครูไทย)</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ม.1/1</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ครูนภา พัฒนา</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">2</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">2</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">CO-ENG-01</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">อ21101</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ภาษาอังกฤษ (Teacher)</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ม.1/1</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">Mr. John Smith</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">2</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">2</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">CO-ENG-01</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">พ22101</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">สุขศึกษาและพลศึกษา</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ม.2/1</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ครูวิชาญ ชำนาญ</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">1</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">1</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">COMB-PE-01</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">พ22101</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">สุขศึกษาและพลศึกษา</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">ม.2/2</Data></Cell>
        <Cell ss:StyleID="TextCol"><Data ss:Type="String">ครูวิชาญ ชำนาญ</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">1</Data></Cell>
        <Cell ss:StyleID="NumCol"><Data ss:Type="Number">1</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String">COMB-PE-01</Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
        <Cell ss:StyleID="CenterCol"><Data ss:Type="String"></Data></Cell>
      </Row>
    </Table>
  </Worksheet>
  <Worksheet ss:Name="คำแนะนำการใช้งาน">
    <Table ss:DefaultRowHeight="22">
      <Column ss:Width="200"/>
      <Column ss:Width="450"/>
      <Row ss:Height="28">
        <Cell ss:StyleID="GuideTitle"><Data ss:Type="String">คู่มือการใช้งานเทมเพลตจัดตารางสอน (โรงเรียนสีตบุตรบำรุง)</Data></Cell>
      </Row>
      <Row ss:Height="24">
        <Cell ss:StyleID="GuideHeader"><Data ss:Type="String">คอลัมน์</Data></Cell>
        <Cell ss:StyleID="GuideHeader"><Data ss:Type="String">คำอธิบายและแนวทางการกรอกข้อมูล</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">1. รหัสวิชา</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">รหัสวิชาตามหลักสูตร เช่น ท21101, 00123 (ระบบคงเลขศูนย์นำหน้า 100%)</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">2. ชื่อวิชา</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ชื่อรายวิชา เช่น ภาษาไทยพื้นฐาน 1, วิทยาศาสตร์และเทคโนโลยี</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">3. ชั้น/ห้อง</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ห้องเรียน เช่น ป.1/1, ม.1/1, 01 (ตรงกับฐานข้อมูลห้องเรียน)</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">4. ครูผู้สอน</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ชื่อ-สกุลครูผู้สอน หรือระบุรหัสพนักงานในวงเล็บ เช่น ครูสมชาย สมใจ (00123)</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">5. จำนวนคาบ</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">จำนวนคาบเรียนทั้งหมดต่อสัปดาห์ เช่น 1, 2, 3, 4</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">6. คาบติดกัน</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ความยาวบล็อกคาบต่อเนื่อง เช่น 1 (คาบเดี่ยว), 2 (คาบคู่ต่อเนื่อง)</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">7. รหัสกลุ่ม (Group ID)</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ใส่รหัสเดียวกันสำหรับวิชาคู่สอน (Co-teaching) หรือรวมห้อง (Combine) หรือแยกกลุ่ม</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">8. วันที่ล็อค</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ระบุวันสอนที่ต้องการล็อคตายตัว เช่น "จันทร์" หรือ "จันทร์, อังคาร" (เว้นว่างได้)</Data></Cell>
      </Row>
      <Row>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">9. คาบที่ล็อค</Data></Cell>
        <Cell ss:StyleID="GuideItem"><Data ss:Type="String">ระบุคาบ เช่น "1-2" หรือ "1-2, 3" หรือ "1, 4 | 2" (เว้นว่างเพื่อให้ระบบจัดอัตโนมัติ)</Data></Cell>
      </Row>
      <Row ss:Height="24">
        <Cell ss:StyleID="GuideHeader"><Data ss:Type="String">วิธีนำเข้า ฐานข้อมูลกลาง</Data></Cell>
        <Cell ss:StyleID="GuideHeader"><Data ss:Type="String">คัดลอกข้อมูลในฐานข้อมูล "data" ไปวางทับในแถบ "data" ของ ฐานข้อมูลกลาง ตารางสอน</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
</Workbook>`;
    }

    function downloadWorkloadTemplate() {
      try {
        const xmlContent = generateExcelTemplateXml();
        const blob = new Blob([xmlContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = 'ตารางสอน_เทมเพลตโครงสร้างวิชา_โรงเรียนสีตบุตรบำรุง.xls';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
        showToast('ดาวน์โหลดสำเร็จ', 'ดาวน์โหลดไฟล์เทมเพลต Excel เรียบร้อยแล้ว สามารถนำไปกรอกข้อมูลวิชาได้ทันที', 'success', 4000);
      } catch (err) {
        showToast('ข้อผิดพลาด', 'ไม่สามารถสร้างไฟล์เทมเพลต Excel ได้: ' + err.message, 'error', 5000);
      }
    }

    // ==========================================================================
    // ระบบอัพโหลดและนำเข้าข้อมูลโครงสร้างวิชาจากเทมเพลต Excel / CSV / วางข้อมูล
    // รองรับทั้งโหมดเพิ่มต่อท้าย (Append) และล้างแทนที่ (Overwrite)
    // คงสภาพเลขศูนย์นำหน้า (Zero Truncation Prevention) 100%
    // ==========================================================================
    let parsedImportRows = [];

    function openUploadTemplateModal() {
      parsedImportRows = [];
      const modal = document.getElementById('uploadTemplateModal');
      const fileInput = document.getElementById('fileInput');
      const fileInfoBox = document.getElementById('fileInfoBox');
      const pasteTextArea = document.getElementById('pasteTextArea');
      const previewBody = document.getElementById('previewTableBody');
      const badge = document.getElementById('parsedRowCountBadge');
      const confirmBtn = document.getElementById('btnConfirmImport');
      const radioAppend = document.getElementById('importModeAppend');

      if (fileInput) fileInput.value = '';
      if (fileInfoBox) fileInfoBox.style.display = 'none';
      if (pasteTextArea) pasteTextArea.value = '';
      if (badge) {
        badge.textContent = '0 รายการ';
        badge.style.background = '#f1f5f9';
        badge.style.color = '#64748b';
      }
      if (previewBody) {
        previewBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #94a3b8; padding: 24px;">ยังไม่มีข้อมูล กรุณาเลือกไฟล์หรือวางข้อมูลตาราง</td></tr>';
      }
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.style.opacity = '0.6';
        confirmBtn.innerHTML = '<i class="fa-solid fa-file-import"></i> ยืนยันนำเข้าข้อมูลเข้าระบบ';
      }
      if (radioAppend) radioAppend.checked = true;

      switchUploadTab('file');
      if (modal) modal.style.display = 'flex';
    }

    function closeUploadTemplateModal() {
      const modal = document.getElementById('uploadTemplateModal');
      if (modal) modal.style.display = 'none';
    }

    function switchUploadTab(tab) {
      const tabFile = document.getElementById('tabUploadFile');
      const tabPaste = document.getElementById('tabUploadPaste');
      const secFile = document.getElementById('uploadFileSection');
      const secPaste = document.getElementById('uploadPasteSection');

      if (tab === 'file') {
        if (tabFile) { tabFile.classList.add('active'); tabFile.style.background = '#0f766e'; tabFile.style.color = 'white'; }
        if (tabPaste) { tabPaste.classList.remove('active'); tabPaste.style.background = '#f1f5f9'; tabPaste.style.color = '#475569'; }
        if (secFile) secFile.style.display = 'block';
        if (secPaste) secPaste.style.display = 'none';
      } else {
        if (tabPaste) { tabPaste.classList.add('active'); tabPaste.style.background = '#0f766e'; tabPaste.style.color = 'white'; }
        if (tabFile) { tabFile.classList.remove('active'); tabFile.style.background = '#f1f5f9'; tabFile.style.color = '#475569'; }
        if (secFile) secFile.style.display = 'none';
        if (secPaste) secPaste.style.display = 'block';
        const textArea = document.getElementById('pasteTextArea');
        if (textArea) textArea.focus();
      }
    }

    function triggerFileInput() {
      const fi = document.getElementById('fileInput');
      if (fi) fi.click();
    }

    function handleDragOver(e) {
      e.preventDefault();
      e.stopPropagation();
      const zone = document.getElementById('dropZone');
      if (zone) { zone.style.borderColor = '#059669'; zone.style.background = '#ecfdf5'; }
    }

    function handleDragLeave(e) {
      e.preventDefault();
      e.stopPropagation();
      const zone = document.getElementById('dropZone');
      if (zone) { zone.style.borderColor = '#0f766e'; zone.style.background = '#f0fdfa'; }
    }

    function handleFileDrop(e) {
      e.preventDefault();
      e.stopPropagation();
      const zone = document.getElementById('dropZone');
      if (zone) { zone.style.borderColor = '#0f766e'; zone.style.background = '#f0fdfa'; }
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        processSelectedFile(e.dataTransfer.files[0]);
      }
    }

    function handleFileSelect(e) {
      if (e.target && e.target.files && e.target.files.length > 0) {
        processSelectedFile(e.target.files[0]);
      }
    }

    function processSelectedFile(file) {
      if (!file) return;
      const fileInfo = document.getElementById('fileInfoBox');
      const nameLabel = document.getElementById('fileNameLabel');
      const sizeLabel = document.getElementById('fileSizeLabel');

      if (nameLabel) nameLabel.innerHTML = '<i class="fa-solid fa-file-lines"></i> <b>ไฟล์:</b> ' + escapeHtml(file.name);
      if (sizeLabel) sizeLabel.textContent = (file.size / 1024).toFixed(1) + ' KB';
      if (fileInfo) fileInfo.style.display = 'flex';

      const fileNameLower = file.name.toLowerCase();

      // กรณีไฟล์ binary Excel (.xlsx หรือ .xls) และมีไลบรารี SheetJS (XLSX)
      if ((fileNameLower.endsWith('.xlsx') || fileNameLower.endsWith('.xls')) && typeof XLSX !== 'undefined') {
        const reader = new FileReader();
        reader.onload = function(evt) {
          try {
            const data = new Uint8Array(evt.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.Sheets['data'] ? 'data' : workbook.SheetNames[0];
            const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, raw: false });
            parseMatrixToRows(rawRows);
          } catch (err) {
            // หาก SheetJS อ่านไม่ได้ (เช่น เป็นไฟล์ XML SpreadsheetML .xls) ให้ fallback ไปอ่านแบบ text
            fallbackReadAsText(file);
          }
        };
        reader.onerror = function() { fallbackReadAsText(file); };
        reader.readAsArrayBuffer(file);
      } else {
        fallbackReadAsText(file);
      }
    }

    function fallbackReadAsText(file) {
      const reader = new FileReader();
      reader.onload = function(evt) {
        try {
          const content = String(evt.target.result || '');
          if (content.includes('<Workbook') || content.includes('urn:schemas-microsoft-com:office:spreadsheet')) {
            parseSpreadsheetMlXml(content);
          } else {
            parseDelimitedText(content);
          }
        } catch (err) {
          showToast('ข้อผิดพลาด', 'ไม่สามารถอ่านไฟล์ได้: ' + err.message, 'error');
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    function handlePastedTextChange() {
      const textArea = document.getElementById('pasteTextArea');
      const content = textArea ? textArea.value : '';
      if (!content || !content.trim()) {
        parsedImportRows = [];
        renderImportPreview([]);
        return;
      }
      parseDelimitedText(content);
    }

    // แยกคอลัมน์จากข้อความ CSV / TSV / ข้อมูลคัดลอกจาก Excel
    function parseDelimitedText(text) {
      if (!text) return;
      const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length === 0) {
        parsedImportRows = [];
        renderImportPreview([]);
        return;
      }

      // ตรวจหาตัวคั่น (Tab, Comma, Semicolon)
      const firstLine = lines[0];
      let sep = '\t';
      if ((firstLine.match(/\t/g) || []).length > 0) {
        sep = '\t';
      } else if ((firstLine.match(/,/g) || []).length > (firstLine.match(/;/g) || []).length) {
        sep = ',';
      } else if ((firstLine.match(/;/g) || []).length > 0) {
        sep = ';';
      }

      const matrix = lines.map(line => parseDelimitedLine(line, sep));
      parseMatrixToRows(matrix);
    }

    function parseDelimitedLine(line, delimiter) {
      const cells = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === delimiter && !inQuotes) {
          cells.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    }

    // ถอดรหัสไฟล์ Excel XML (SpreadsheetML) ที่ส่งออกจากฟังก์ชัน downloadWorkloadTemplate
    function parseSpreadsheetMlXml(xmlText) {
      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
        let dataWorksheet = null;
        const worksheets = xmlDoc.getElementsByTagName('Worksheet');
        for (let i = 0; i < worksheets.length; i++) {
          const ws = worksheets[i];
          const name = ws.getAttribute('ss:Name') || ws.getAttribute('Name') || '';
          if (name === 'data') {
            dataWorksheet = ws;
            break;
          }
        }
        if (!dataWorksheet && worksheets.length > 0) {
          dataWorksheet = worksheets[0];
        }
        if (!dataWorksheet) throw new Error("ไม่พบชีตข้อมูลในไฟล์ Excel XML");

        const rows = dataWorksheet.getElementsByTagName('Row');
        const matrix = [];
        for (let r = 0; r < rows.length; r++) {
          const rowNode = rows[r];
          const cells = rowNode.getElementsByTagName('Cell');
          const rowData = [];
          let currentColIndex = 0;
          for (let c = 0; c < cells.length; c++) {
            const cellNode = cells[c];
            const ssIndex = cellNode.getAttribute('ss:Index');
            if (ssIndex) {
              const targetIdx = parseInt(ssIndex) - 1;
              while (currentColIndex < targetIdx) {
                rowData.push('');
                currentColIndex++;
              }
            }
            const dataNode = cellNode.getElementsByTagName('Data')[0];
            const val = dataNode ? String(dataNode.textContent || '').trim() : '';
            rowData.push(val);
            currentColIndex++;
          }
          if (rowData.some(v => v !== '')) {
            matrix.push(rowData);
          }
        }
        parseMatrixToRows(matrix);
      } catch (err) {
        showToast('ข้อผิดพลาด', 'ไม่สามารถถอดรหัส XML เทมเพลตได้: ' + err.message, 'error');
      }
    }

    // แมปข้อมูล 2 มิติ (Matrix) เข้าสู่โครงสร้าง Workload รายการวิชา
    function parseMatrixToRows(matrix) {
      if (!matrix || matrix.length === 0) {
        parsedImportRows = [];
        renderImportPreview([]);
        return;
      }

      let headerIdx = -1;
      let colMap = {
        code: 0,
        subject: 1,
        room: 2,
        teacher: 3,
        periods: 4,
        consecutive: 5,
        groupId: 6,
        fixedDay: 7,
        fixedPeriod: 8
      };

      // ค้นหาแถว Header จากข้อความภาษาไทยหรืออังกฤษ
      for (let i = 0; i < Math.min(matrix.length, 5); i++) {
        const row = matrix[i].map(c => String(c || '').toLowerCase().trim());
        const hasHeaderKeyword = row.some(c => 
          c.includes('รหัสวิชา') || c.includes('ชื่อวิชา') || c.includes('ครูผู้สอน') || 
          c.includes('ชั้น/ห้อง') || c.includes('ห้องเรียน') || c.includes('จำนวนคาบ') ||
          c.includes('subject') || c.includes('teacher') || c.includes('room')
        );

        if (hasHeaderKeyword) {
          headerIdx = i;
          row.forEach((colName, cIdx) => {
            if (colName.includes('รหัสวิชา') || colName === 'code' || colName === 'subjectcode') colMap.code = cIdx;
            else if (colName.includes('ชื่อวิชา') || colName === 'subject' || colName === 'subjectname') colMap.subject = cIdx;
            else if (colName.includes('ชั้น/ห้อง') || colName.includes('ห้องเรียน') || colName === 'room') colMap.room = cIdx;
            else if (colName.includes('ครูผู้สอน') || colName.includes('ครู') || colName === 'teacher') colMap.teacher = cIdx;
            else if (colName.includes('จำนวนคาบ') || colName.includes('คาบสอน') || colName === 'periods') colMap.periods = cIdx;
            else if (colName.includes('คาบติดกัน') || colName.includes('ต่อเนื่อง') || colName === 'consecutive') colMap.consecutive = cIdx;
            else if (colName.includes('รหัสกลุ่ม') || colName.includes('group') || colName.includes('groupid')) colMap.groupId = cIdx;
            else if (colName.includes('วันที่ล็อค') || colName.includes('วันล็อค') || colName === 'fixedday') colMap.fixedDay = cIdx;
            else if (colName.includes('คาบที่ล็อค') || colName.includes('คาบล็อค') || colName === 'fixedperiod') colMap.fixedPeriod = cIdx;
          });
          break;
        }
      }

      const startRowIdx = headerIdx >= 0 ? headerIdx + 1 : 0;
      const rows = [];

      for (let r = startRowIdx; r < matrix.length; r++) {
        const raw = matrix[r];
        if (!raw || raw.length === 0) continue;

        const code = String(raw[colMap.code] !== undefined ? raw[colMap.code] : '').trim();
        const subject = String(raw[colMap.subject] !== undefined ? raw[colMap.subject] : '').trim();
        const room = String(raw[colMap.room] !== undefined ? raw[colMap.room] : '').trim();
        const teacher = String(raw[colMap.teacher] !== undefined ? raw[colMap.teacher] : '').trim();
        const periodsRaw = raw[colMap.periods] !== undefined ? raw[colMap.periods] : '';
        const consecutiveRaw = raw[colMap.consecutive] !== undefined ? raw[colMap.consecutive] : '';
        const groupId = String(raw[colMap.groupId] !== undefined ? raw[colMap.groupId] : '').trim();
        const fixedDay = String(raw[colMap.fixedDay] !== undefined ? raw[colMap.fixedDay] : '').trim();
        const fixedPeriod = String(raw[colMap.fixedPeriod] !== undefined ? raw[colMap.fixedPeriod] : '').trim();

        // ข้ามแถวว่าง
        if (!subject && !room && !teacher) continue;

        const periods = parseInt(periodsRaw) || 1;
        const consecutive = parseInt(consecutiveRaw) || 1;

        rows.push({
          subjectCode: code, // คงความเป็นสตริงเพื่อ Zero Truncation Prevention
          subject: subject,
          room: room,        // คงความเป็นสตริง เช่น 01, 02
          teacher: teacher,
          periods: periods,
          consecutive: consecutive,
          groupId: groupId,
          fixedDay: fixedDay,
          fixedPeriod: fixedPeriod
        });
      }

      parsedImportRows = rows;
      renderImportPreview(rows);
    }

    function renderImportPreview(rows) {
      const previewBody = document.getElementById('previewTableBody');
      const badge = document.getElementById('parsedRowCountBadge');
      const confirmBtn = document.getElementById('btnConfirmImport');

      if (!previewBody) return;

      if (!rows || rows.length === 0) {
        previewBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #ef4444; padding: 24px;">ไม่พบรายการวิชาที่ถูกต้อง กรุณาตรวจสอบข้อมูลในไฟล์หรือข้อความที่วาง</td></tr>';
        if (badge) {
          badge.textContent = '0 รายการ';
          badge.style.background = '#fef2f2';
          badge.style.color = '#dc2626';
        }
        if (confirmBtn) {
          confirmBtn.disabled = true;
          confirmBtn.style.opacity = '0.6';
        }
        return;
      }

      let html = '';
      const displayRows = rows.slice(0, 50); // แสดงสูงสุด 50 แถวแรกเพื่อความเร็ว
      displayRows.forEach((r, idx) => {
        const isMissingReq = !r.subject || !r.room || !r.teacher;
        const rowBg = isMissingReq ? 'background: #fff1f2;' : (idx % 2 === 0 ? 'background: #ffffff;' : 'background: #f8fafc;');
        html += `
          <tr style="${rowBg}">
            <td style="text-align: center; color: #64748b; font-weight: 600;">${idx + 1}</td>
            <td style="font-family: monospace; font-weight: 600; color: #0284c7;">${escapeHtml(r.subjectCode || '-')}</td>
            <td style="font-weight: 600; color: #1e293b;">${escapeHtml(r.subject || '-')}</td>
            <td style="font-weight: 600; color: #059669;">${escapeHtml(r.room || '-')}</td>
            <td style="color: #475569;">${escapeHtml(r.teacher || '-')}</td>
            <td style="text-align: center; font-weight: 700; color: #2563eb;">${r.periods}</td>
            <td style="text-align: center; color: #64748b;">${r.consecutive}</td>
            <td style="font-size: 11px; color: #7c3aed;">${escapeHtml(r.groupId || '-')}</td>
            <td style="font-size: 11px; color: #0369a1;">${escapeHtml(r.fixedDay || '-')}</td>
            <td style="font-size: 11px; color: #0369a1;">${escapeHtml(r.fixedPeriod || '-')}</td>
          </tr>
        `;
      });

      if (rows.length > 50) {
        html += `<tr><td colspan="10" style="text-align: center; color: #64748b; background: #f1f5f9; font-weight: 600; padding: 10px;">... และมีอีก ${rows.length - 50} รายการที่พร้อมนำเข้า ...</td></tr>`;
      }

      previewBody.innerHTML = html;

      if (badge) {
        badge.textContent = `${rows.length} รายการ (พร้อมนำเข้า)`;
        badge.style.background = '#ccfbf1';
        badge.style.color = '#0f766e';
      }

      if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.style.opacity = '1';
        confirmBtn.innerHTML = `<i class="fa-solid fa-file-import"></i> ยืนยันนำเข้าข้อมูลเข้าระบบ (${rows.length} รายการ)`;
      }
    }

    async function executeTemplateImport() {
      if (!parsedImportRows || parsedImportRows.length === 0) {
        showToast('แจ้งเตือน', 'ไม่พบรายการข้อมูลสำหรับนำเข้า กรุณาเลือกไฟล์หรือวางข้อมูลตารางก่อน', 'warning');
        return;
      }

      const radioOverwrite = document.getElementById('importModeOverwrite');
      const isOverwrite = radioOverwrite ? radioOverwrite.checked : false;

      if (isOverwrite) {
        const confirmed = await showConfirmModal({
          title: 'ยืนยันการแทนที่ข้อมูลวิชาทั้งหมด',
          message: `คุณเลือกรูปแบบ <b>"ล้างและแทนที่ข้อมูลเดิมทั้งหมด"</b> รายวิชาเดิมทั้งหมดในฐานข้อมูลตารางสอน จะถูกลบออก และแทนที่ด้วยข้อมูลจากเทมเพลต <b>${parsedImportRows.length} รายการ</b> ต้องการดำเนินการต่อหรือไม่?`,
          subtext: 'ข้อมูลเดิมในแท็บ data จะถูกแทนที่ทั้งหมด กรุณาตรวจสอบก่อนกดยืนยัน',
          confirmText: '<i class="fa-solid fa-triangle-exclamation"></i> ยืนยันล้างและแทนที่',
          cancelText: 'ยกเลิก',
          type: 'danger'
        });
        if (!confirmed) return;
      }

      const confirmBtn = document.getElementById('btnConfirmImport');
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังนำเข้าข้อมูลลงฐานข้อมูล...';
      }
      showStatus('กำลังนำเข้าข้อมูลโครงสร้างวิชาลงฐานข้อมูลตารางสอน...');

      google.script.run
        .withSuccessHandler(function(res) {
          if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fa-solid fa-file-import"></i> ยืนยันนำเข้าข้อมูลเข้าระบบ';
          }
          closeUploadTemplateModal();
          showToast('นำเข้าสำเร็จ', res.message || `นำเข้าโครงสร้างวิชา ${res.count} รายการ เรียบร้อยแล้ว`, 'success', 4500);
          showStatus('' + (res.message || 'นำเข้าข้อมูลวิชาสำเร็จ'));
          
          // โหลดข้อมูลล่าสุดจากเซิร์ฟเวอร์เพื่ออัปเดตระบบ
          loadData();
        })
        .withFailureHandler(function(err) {
          if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fa-solid fa-file-import"></i> ยืนยันนำเข้าข้อมูลเข้าระบบ';
          }
          showToast('นำเข้าไม่สำเร็จ', err.message, 'error', 6000);
          showStatus('นำเข้าไม่สำเร็จ: ' + err.message);
        })
        .importWorkloadBatch({
          rows: parsedImportRows,
          overwrite: isOverwrite
        });
    }

    // ==========================================================================
    // ระบบเลือกรูปแบบการพิมพ์เอกสาร (Print Layout Engine)
    // รูปแบบที่ 1: A4 แนวนอน (1 ตาราง / แผ่น, ระยะขอบ 1 cm)
    // รูปแบบที่ 2: A4 แนวตั้ง (2 ตาราง / แผ่น ขนาด A5, ระยะขอบ 1 cm)
    // ==========================================================================
    function getCurrentPrintLayoutFormat() {
      const selectElem = document.getElementById('printLayoutFormat');
      if (selectElem && selectElem.value) {
        return selectElem.value;
      }
      return localStorage.getItem('school_print_layout_format') || 'landscape_single';
    }

    function ensurePrintLayoutApplied(layoutFormat) {
      const format = (layoutFormat === 'portrait_dual') ? 'portrait_dual' : 'landscape_single';
      
      let styleTag = document.getElementById('dynamicPrintPageStyle');
      if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'dynamicPrintPageStyle';
        document.head.appendChild(styleTag);
      }

      if (format === 'landscape_single') {
        styleTag.innerHTML = '@media print { @page { size: A4 landscape !important; margin: 8mm !important; } }';
        document.body.classList.remove('print-layout-portrait');
        document.body.classList.add('print-layout-landscape');
      } else {
        styleTag.innerHTML = '@media print { @page { size: A4 portrait !important; margin: 8mm !important; } }';
        document.body.classList.remove('print-layout-landscape');
        document.body.classList.add('print-layout-portrait');
      }

      const selectElem = document.getElementById('printLayoutFormat');
      if (selectElem && selectElem.value !== format) {
        selectElem.value = format;
      }
      return format;
    }

    function onPrintLayoutFormatChange() {
      const selectElem = document.getElementById('printLayoutFormat');
      const format = selectElem ? selectElem.value : 'landscape_single';
      localStorage.setItem('school_print_layout_format', format);
      ensurePrintLayoutApplied(format);
      
      const formatLabel = format === 'landscape_single' 
        ? 'รูปแบบที่ 1: A4 แนวนอน (1 ตาราง / แผ่น เต็มหน้ากระดาษ ขอบ 6mm)' 
        : 'รูปแบบที่ 2: A4 แนวตั้ง (2 ตาราง / แผ่น ขนาด A5, ขอบ 6mm)';
      showToast('เปลี่ยนรูปแบบพิมพ์', 'ปรับรูปแบบเป็น: ' + formatLabel, 'info', 3000);
    }

    function exportToPDF(printAll) {
      if (!serverData || !serverData.workload || !serverData.periodsConfig) {
        showToast('ข้อมูลยังไม่พร้อม', 'ระบบกำลังโหลดโครงสร้างข้อมูลจากเซิร์ฟเวอร์ กรุณารอสักครู่แล้วกดพิมพ์อีกครั้ง', 'warning', 4000);
        return;
      }
      if(schedule.length === 0) return showToast('แจ้งเตือน', 'กรุณาจัดตารางก่อนสั่งพิมพ์', 'warning');

      //  เคลียร์ Toast แจ้งเตือนทั้งหมดออกจากหน้าจอทันทีก่อนเริ่มพิมพ์ ป้องกันกล่องแจ้งเตือนติดในหน้าพิมพ์
      const toastContainer = document.getElementById('toastContainer');
      if (toastContainer) {
        toastContainer.innerHTML = '';
      }

      const display = document.getElementById('timetableDisplay');
      const originalHTML = display.innerHTML; 
      
      const layoutFormat = getCurrentPrintLayoutFormat();
      ensurePrintLayoutApplied(layoutFormat);
      const wrapperClass = layoutFormat === 'landscape_single' ? 'print-wrapper print-single-page' : 'print-wrapper print-dual-page';
      
      if (printAll) {
        const layoutText = layoutFormat === 'landscape_single' ? 'A4 แนวนอน (1 ตาราง/แผ่น)' : 'A4 แนวตั้ง (2 ตาราง/แผ่น)';
        const statusElem = document.getElementById('statusAction');
        if (statusElem) {
          statusElem.textContent = ' เตรียมหน้าพิมพ์ (' + layoutText + ')...';
          setTimeout(() => { if (statusElem && statusElem.textContent.includes('เตรียมหน้าพิมพ์')) statusElem.textContent = ''; }, 3000);
        }

        //  อ้างอิงระดับชั้นที่เลือก (All Levels / Kindergarten / Primary & Secondary)
        const level = document.getElementById('educationLevel') ? document.getElementById('educationLevel').value : 'all';
        const reportType = document.getElementById('reportType') ? document.getElementById('reportType').value : 'room';

        // 1. รวบรวมและกรองห้องเรียนตามระดับชั้นที่เลือก
        let allRooms = [];
        if (serverData.workload && Array.isArray(serverData.workload)) {
          serverData.workload.forEach(s => {
            if (s.room) {
              let cleanRoom = String(s.room).replace(/\s*\(CEC\)/gi, '').trim();
              if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(cleanRoom)) {
                cleanRoom = 'เตรียมอนุบาล/1';
              }
              if (cleanRoom) allRooms.push(cleanRoom);
            }
          });
        }
        if (serverData.externalEntities && Array.isArray(serverData.externalEntities.rooms)) {
          serverData.externalEntities.rooms.forEach(r => {
            if (r) {
              let cleanRoom = String(r).replace(/\s*\(CEC\)/gi, '').trim();
              if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(cleanRoom)) {
                cleanRoom = 'เตรียมอนุบาล/1';
              }
              if (cleanRoom) allRooms.push(cleanRoom);
            }
          });
        }
        if (level === 'kindergarten') {
          const standardKgRooms = ['อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2', 'เตรียมอนุบาล/1'];
          standardKgRooms.forEach(kr => allRooms.push(kr));
        }

        let filteredRooms = [];
        let uniqueRooms = [...new Set(allRooms)].filter(Boolean);
        uniqueRooms = uniqueRooms.map(r => {
          if (/^pre[\s\-_]?(k|kg|kindergarten)\s*(\/?\s*1)?$/i.test(r)) {
            return 'เตรียมอนุบาล/1';
          }
          return r;
        });
        uniqueRooms = [...new Set(uniqueRooms)];
        if (level === 'kindergarten') {
          // ถ้าเลือกอนุบาล: ปริ้นท์ของอนุบาลทั้งหมด ไม่รวมประถมมัธยม
          filteredRooms = uniqueRooms.filter(r => isKindergartenRoom(r)).sort();
          if (filteredRooms.length === 0) {
            filteredRooms = ['อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2', 'เตรียมอนุบาล/1'];
          }
        } else if (level === 'primary') {
          filteredRooms = uniqueRooms.filter(r => isPrimaryRoom(r)).sort();
        } else if (level === 'secondary') {
          filteredRooms = uniqueRooms.filter(r => isSecondaryRoom(r)).sort();
        } else if (level === 'primary_secondary') {
          // ถ้าเลือกประถมและมัธยม: ปริ้นท์เฉพาะประถมมัธยม ไม่รวมอนุบาล
          filteredRooms = uniqueRooms.filter(r => !isKindergartenRoom(r)).sort();
        } else {
          // ทุกระดับชั้น
          filteredRooms = uniqueRooms.sort();
        }

        // 2. ดึงและกรองครูผู้สอนตามระดับชั้นที่เลือก
        let allTeachers = [];
        if (serverData.workload && Array.isArray(serverData.workload)) {
          serverData.workload.forEach(s => {
            if (s.teacher) {
              if (level === 'kindergarten') {
                if (isKindergartenRoom(s.room) || isKindergartenTeacher(s.teacher)) allTeachers.push(s.teacher);
              } else if (level === 'primary') {
                if (isPrimaryRoom(s.room) || isPrimaryTeacher(s.teacher)) allTeachers.push(s.teacher);
              } else if (level === 'secondary') {
                if (isSecondaryRoom(s.room) || isSecondaryTeacher(s.teacher)) allTeachers.push(s.teacher);
              } else if (level === 'primary_secondary') {
                if (!isKindergartenRoom(s.room) || !isKindergartenTeacher(s.teacher)) allTeachers.push(s.teacher);
              } else {
                allTeachers.push(s.teacher);
              }
            }
          });
        }
        if (serverData.externalEntities && Array.isArray(serverData.externalEntities.teachers)) {
          serverData.externalEntities.teachers.forEach(t => {
            const name = typeof t === 'object' ? `${t.prefix || ''}${t.firstName || ''} ${t.lastName || ''}`.trim() : String(t);
            const dep = typeof t === 'object' ? String(t.department || t.group || t.position || '').toLowerCase() : '';
            const isKgTeacher = dep.includes('อนุบาล') || dep.includes('ปฐมวัย') || dep.includes('kindergarten') || dep.includes('cec') || isKindergartenTeacher(name);
            if (name) {
              if (level === 'kindergarten') {
                if (isKgTeacher) allTeachers.push(name);
              } else if (level === 'primary') {
                const priTeachers = new Set(serverData.workload.filter(s => isPrimaryRoom(s.room)).map(s => s.teacher));
                if (priTeachers.has(name) || isPrimaryTeacher(name) || (!isKgTeacher && !isSecondaryTeacher(name))) allTeachers.push(name);
              } else if (level === 'secondary') {
                const secTeachers = new Set(serverData.workload.filter(s => isSecondaryRoom(s.room)).map(s => s.teacher));
                if (secTeachers.has(name) || isSecondaryTeacher(name)) allTeachers.push(name);
              } else if (level === 'primary_secondary') {
                if (!isKgTeacher || isPrimaryTeacher(name) || isSecondaryTeacher(name)) allTeachers.push(name);
              } else {
                allTeachers.push(name);
              }
            }
          });
        }
        const filteredTeachers = [...new Set(allTeachers)].filter(Boolean).sort();

        let allHTML = "";
        let rCount = 0;

        // อ้างอิงตามรูปแบบรายงานที่เลือก: ตารางเรียนรายห้อง หรือ ตารางสอนรายครู
        if (reportType === 'room') {
          filteredRooms.forEach(room => {
            allHTML += `<div class="${wrapperClass}">${buildTableHTML('room', room, true)}</div>`;
            rCount++;
          });
        } else if (reportType === 'teacher') {
          filteredTeachers.forEach(teacher => {
            allHTML += `<div class="${wrapperClass}">${buildTableHTML('teacher', teacher, true)}</div>`;
            rCount++;
          });
        } else {
          filteredRooms.forEach(room => {
            allHTML += `<div class="${wrapperClass}">${buildTableHTML('room', room, true)}</div>`;
            rCount++;
          });
          if (layoutFormat === 'portrait_dual' && rCount % 2 !== 0 && filteredTeachers.length > 0) {
            allHTML += '<div class="page-break"></div>';
          }
          filteredTeachers.forEach(teacher => {
            allHTML += `<div class="${wrapperClass}">${buildTableHTML('teacher', teacher, true)}</div>`;
          });
        }

        display.innerHTML = allHTML;
      } else {
        const type = document.getElementById('reportType').value;
        const filterVal = document.getElementById('reportFilter').value;
        const tableHTML = buildTableHTML(type, filterVal, true);
        display.innerHTML = `<div class="${wrapperClass}">${tableHTML}</div>`;
      }
      
      autoFitTimetableSlots(display);
      setTimeout(() => { 
        autoFitTimetableSlots(display);
        window.print(); 
        display.innerHTML = originalHTML; 
        autoFitTimetableSlots(display);
      }, 500);
    }

    // =========================================================================
    // QUALITY REPORT (ITEM 6) & REAL-TIMETABLE SUBSTITUTE TEACHER FINDER
    // =========================================================================
    function getActiveSemesterTeachers() {
      const map = new Map();
      const addT = (rawTeacher, roomName) => {
        if (!rawTeacher) return;
        const lv = isKindergartenRoom(roomName) ? 'อนุบาล' : (/^ม\./.test(String(roomName || '').trim()) ? 'มัธยม' : 'ประถม');
        String(rawTeacher).split(',').map(x => x.trim()).filter(Boolean).forEach(name => {
          const norm = normalizeTeacher(name);
          if (!norm) return;
          if (!map.has(norm)) map.set(norm, { name, norm, levels: new Set() });
          map.get(norm).levels.add(lv);
        });
      };
      (schedule || []).forEach(s => addT(s.teacher, s.room));
      ((serverData && serverData.workload) || []).forEach(w => addT(w.teacher, w.room));
      return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'th'));
    }

    function getThaiDayFromDateStr(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr + 'T00:00:00');
      const map = { 1: 'จันทร์', 2: 'อังคาร', 3: 'พุธ', 4: 'พฤหัสบดี', 5: 'ศุกร์' };
      return map[d.getDay()] || '';
    }

    function getTeacherDailyPeriodCount(teacherNorm, thaiDay) {
      if (!thaiDay) return 0;
      const keys = new Set();
      (schedule || []).forEach(s => {
        if (s.day !== thaiDay) return;
        const tList = String(s.teacher || '').split(',').map(x => normalizeTeacher(x));
        if (tList.includes(teacherNorm)) {
          keys.add((isKindergartenRoom(s.room) ? 'KG_' : 'PRI_') + s.periodIndex);
        }
      });
      return keys.size;
    }

    function isEligibleTeacherFreeAt(teacherNorm, thaiDay, targetSlot, dateStr, onLeaveSet, assignedSubs) {
      if (!teacherNorm || !thaiDay) return false;
      if (onLeaveSet.has(teacherNorm)) return false;
      const busyInSchedule = (schedule || []).some(s => {
        if (s.day !== thaiDay) return false;
        const tList = String(s.teacher || '').split(',').map(x => normalizeTeacher(x));
        if (!tList.includes(teacherNorm)) return false;
        const sKg = isKindergartenRoom(s.room);
        const tKg = isKindergartenRoom(targetSlot.room);
        if (sKg === tKg) return Number(s.periodIndex) === Number(targetSlot.periodIndex);
        if (s.startTime && s.endTime && targetSlot.startTime && targetSlot.endTime) {
          return isTimeOverlapping(s.startTime, s.endTime, targetSlot.startTime, targetSlot.endTime);
        }
        return false;
      });
      if (busyInSchedule) return false;
      const busySub = (assignedSubs || []).some(sub =>
        String(sub.date || '') === dateStr &&
        Number(sub.periodIndex) === Number(targetSlot.periodIndex) &&
        normalizeTeacher(sub.substituteTeacher) === teacherNorm
      );
      return !busySub;
    }

    window._subState = { date: '', substitutions: [], onLeaveTeachers: [] };

    function loadSubstitutePanel() {
      const dateInp = document.getElementById('subDateInput');
      if (dateInp && !dateInp.value) {
        dateInp.value = new Date().toISOString().slice(0, 10);
      }
      const dateStr = (dateInp && dateInp.value) || new Date().toISOString().slice(0, 10);
      const thaiDay = getThaiDayFromDateStr(dateStr);
      const badge = document.getElementById('subThaiDayBadge');
      if (badge) badge.textContent = thaiDay ? ('วัน' + thaiDay) : 'วันหยุด (เสาร์–อาทิตย์)';

      const sel = document.getElementById('subAbsentTeacherSelect');
      const eligible = getActiveSemesterTeachers();
      if (sel) {
        const prev = sel.value;
        if (!eligible.length) {
          sel.innerHTML = '<option value="">-- ยังไม่มีข้อมูลครูผู้สอนในภาคเรียนนี้ --</option>';
        } else {
          sel.innerHTML = '<option value="">-- เลือกครูผู้สอน (' + eligible.length + ' ท่าน) --</option>' +
            eligible.map(t => '<option value="' + escapeHtml(t.name) + '">' + escapeHtml(t.name) + ' [' + Array.from(t.levels).join('/') + ']</option>').join('');
          if (prev && eligible.some(t => t.name === prev)) sel.value = prev;
        }
      }

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            window._subState = {
              date: dateStr,
              substitutions: (res && res.substitutions) || [],
              onLeaveTeachers: (res && res.onLeaveTeachers) || []
            };
            renderOnLeaveChips();
            renderSubstituteTeacherPeriods();
            renderSavedSubstitutions();
          })
          .withFailureHandler(function() {
            renderOnLeaveChips();
            renderSubstituteTeacherPeriods();
            renderSavedSubstitutions();
          })
          .getSubstituteData(dateStr);
      } else {
        renderOnLeaveChips();
        renderSubstituteTeacherPeriods();
        renderSavedSubstitutions();
      }
    }

    function renderOnLeaveChips() {
      const box = document.getElementById('subLeaveChips');
      if (!box) return;
      const leaves = (window._subState && window._subState.onLeaveTeachers) || [];
      if (!leaves.length) {
        box.innerHTML = '<span>ไม่มีข้อมูลครูยื่นใบลาในวันนี้</span>';
        return;
      }
      const eligibleNorms = new Set(getActiveSemesterTeachers().map(t => t.norm));
      const chips = leaves.map(l => {
        const isTeaching = eligibleNorms.has(normalizeTeacher(l.name));
        const safeN = escapeHtml(l.name);
        return '<button type="button" onclick="selectAbsentTeacherFromLeave(\'' + safeN.replace(/'/g, "\\'") + '\')" style="background:#ffffff;color:#92400e;border:1px solid #f59e0b;border-radius:999px;padding:4px 12px;font-weight:700;cursor:pointer;">' +
          safeN + ' (' + escapeHtml(l.leaveType) + ')' + (isTeaching ? '' : ' • ไม่ใช่ครูผู้สอน') +
        '</button>';
      });
      box.innerHTML = chips.join('');
    }

    function selectAbsentTeacherFromLeave(name) {
      const sel = document.getElementById('subAbsentTeacherSelect');
      if (!sel) return;
      const norm = normalizeTeacher(name);
      const match = Array.from(sel.options).find(o => normalizeTeacher(o.value) === norm);
      if (match) {
        sel.value = match.value;
        renderSubstituteTeacherPeriods();
      } else {
        showToast('แจ้งเตือน', name + ' ไม่มีภาระสอนในตารางสอนภาคเรียนนี้', 'info', 3500);
      }
    }

    function renderSubstituteTeacherPeriods() {
      const tbody = document.getElementById('subPeriodsTableBody');
      if (!tbody) return;
      const dateStr = (document.getElementById('subDateInput') || {}).value || '';
      const thaiDay = getThaiDayFromDateStr(dateStr);
      const teacherName = (document.getElementById('subAbsentTeacherSelect') || {}).value || '';

      if (!thaiDay) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">วันที่เลือกตรงกับวันเสาร์–อาทิตย์ ไม่มีตารางสอน</td></tr>';
        return;
      }
      if (!teacherName) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">กรุณาเลือกครูผู้สอนที่ต้องการจัดคนสอนแทน</td></tr>';
        return;
      }

      const targetNorm = normalizeTeacher(teacherName);
      const slots = (schedule || []).filter(s => {
        if (s.day !== thaiDay) return false;
        return String(s.teacher || '').split(',').map(x => normalizeTeacher(x)).includes(targetNorm);
      }).sort((a, b) => Number(a.periodIndex) - Number(b.periodIndex));

      if (!slots.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">ครู' + escapeHtml(teacherName) + ' ไม่มีคาบสอนในวัน' + thaiDay + '</td></tr>';
        return;
      }

      const eligible = getActiveSemesterTeachers();
      const onLeaveSet = new Set(((window._subState && window._subState.onLeaveTeachers) || []).map(l => normalizeTeacher(l.name)));
      onLeaveSet.add(targetNorm);
      const savedSubs = (window._subState && window._subState.substitutions) || [];

      tbody.innerHTML = slots.map((s, idx) => {
        const sLevel = isKindergartenRoom(s.room) ? 'อนุบาล' : (/^ม\./.test(String(s.room || '').trim()) ? 'มัธยม' : 'ประถม');
        const freeList = eligible
          .filter(t => isEligibleTeacherFreeAt(t.norm, thaiDay, s, dateStr, onLeaveSet, savedSubs))
          .map(t => ({
            name: t.name,
            sameLevel: t.levels.has(sLevel),
            levelsStr: Array.from(t.levels).join('/'),
            dailyCount: getTeacherDailyPeriodCount(t.norm, thaiDay)
          }))
          .sort((a, b) => {
            if (a.sameLevel !== b.sameLevel) return a.sameLevel ? -1 : 1;
            return a.dailyCount - b.dailyCount;
          });

        const existing = savedSubs.find(sub => Number(sub.periodIndex) === Number(s.periodIndex) && sub.room === s.room && normalizeTeacher(sub.absentTeacher) === targetNorm);
        const optsHtml = '<option value="">-- เลือกครูว่าง (' + freeList.length + ' ท่าน) --</option>' +
          freeList.map(f => {
            const selAttr = existing && existing.substituteTeacher === f.name ? ' selected' : '';
            return '<option value="' + escapeHtml(f.name) + '"' + selAttr + '>' +
              escapeHtml(f.name) + ' — ว่าง (สอนวันนี้ ' + f.dailyCount + ' คาบ • ' + escapeHtml(f.levelsStr) + ')' +
            '</option>';
          }).join('');

        const timeTxt = (s.startTime && s.endTime) ? (s.startTime + ' - ' + s.endTime) : (s.periodName || ('คาบ ' + s.periodIndex));
        return '<tr>' +
          '<td style="text-align:center;font-weight:700;">' + escapeHtml(s.periodName || ('คาบ ' + s.periodIndex)) + '</td>' +
          '<td style="text-align:center;">' + escapeHtml(timeTxt) + '</td>' +
          '<td style="text-align:center;font-weight:700;">' + escapeHtml(s.room) + '</td>' +
          '<td>' + escapeHtml((s.subjectCode ? s.subjectCode + ' ' : '') + s.subject) + '</td>' +
          '<td><select id="subPick_' + idx + '" style="width:100%;min-width:220px;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;background:#fff;color:#0f172a;">' + optsHtml + '</select></td>' +
          '<td><input type="text" id="subNote_' + idx + '" value="' + escapeHtml(existing ? (existing.note || '') : '') + '" placeholder="เช่น มอบใบงาน" style="width:100%;min-width:120px;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;background:#fff;color:#0f172a;"></td>' +
          '<td style="text-align:center;"><button type="button" onclick="saveSubstituteRow(' + idx + ',' + Number(s.periodIndex) + ',\'' + escapeHtml(s.periodName || '').replace(/'/g, "\\'") + '\',\'' + escapeHtml(timeTxt).replace(/'/g, "\\'") + '\',\'' + escapeHtml(s.room).replace(/'/g, "\\'") + '\',\'' + escapeHtml(s.subject).replace(/'/g, "\\'") + '\',\'' + escapeHtml(existing ? existing.id : '').replace(/'/g, "\\'") + '\')" style="background:#10b981;color:#0f172a;border:none;border-radius:8px;padding:6px 14px;font-weight:700;cursor:pointer;">บันทึก</button></td>' +
        '</tr>';
      }).join('');
    }

    function saveSubstituteRow(idx, periodIndex, periodName, timeTxt, room, subject, existingId) {
      const dateStr = (document.getElementById('subDateInput') || {}).value || new Date().toISOString().slice(0, 10);
      const absentTeacher = (document.getElementById('subAbsentTeacherSelect') || {}).value || '';
      const subTeacher = (document.getElementById('subPick_' + idx) || {}).value || '';
      const note = (document.getElementById('subNote_' + idx) || {}).value || '';
      if (!subTeacher) {
        showToast('แจ้งเตือน', 'กรุณาเลือกครูสอนแทนก่อนบันทึก', 'warning', 3000);
        return;
      }
      const entry = {
        id: existingId || ('SUB-' + Date.now() + '-' + idx),
        date: dateStr,
        periodIndex: periodIndex,
        periodName: periodName,
        timeText: timeTxt,
        room: room,
        subject: subject,
        absentTeacher: absentTeacher,
        substituteTeacher: subTeacher,
        note: note
      };
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              window._subState.substitutions = res.substitutions || [];
              renderSubstituteTeacherPeriods();
              renderSavedSubstitutions();
              showToast('สำเร็จ', res.message || 'บันทึกเรียบร้อยแล้ว', 'success', 3000);
            }
          })
          .withFailureHandler(function(err) {
            showToast('ข้อผิดพลาด', err.message || 'บันทึกไม่สำเร็จ', 'error', 4000);
          })
          .saveSubstituteEntry(dateStr, entry);
      }
    }

    function deleteSubstituteRow(subId) {
      const dateStr = (document.getElementById('subDateInput') || {}).value || new Date().toISOString().slice(0, 10);
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              window._subState.substitutions = res.substitutions || [];
              renderSubstituteTeacherPeriods();
              renderSavedSubstitutions();
              showToast('สำเร็จ', 'ลบรายการเรียบร้อยแล้ว', 'info', 2500);
            }
          })
          .deleteSubstituteEntry(dateStr, subId);
      }
    }

    function renderSavedSubstitutions() {
      const tbody = document.getElementById('subSavedTableBody');
      if (!tbody) return;
      const list = (window._subState && window._subState.substitutions) || [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">ยังไม่มีรายการสอนแทนในวันนี้</td></tr>';
        return;
      }
      tbody.innerHTML = list.map(sub =>
        '<tr>' +
          '<td style="text-align:center;">' + escapeHtml(sub.periodName || ('คาบ ' + sub.periodIndex)) + ' (' + escapeHtml(sub.timeText || '-') + ')</td>' +
          '<td style="text-align:center;font-weight:700;">' + escapeHtml(sub.room) + '</td>' +
          '<td>' + escapeHtml(sub.subject) + '</td>' +
          '<td>' + escapeHtml(sub.absentTeacher) + '</td>' +
          '<td style="font-weight:700;color:#1d4ed8;">' + escapeHtml(sub.substituteTeacher) + '</td>' +
          '<td>' + escapeHtml(sub.note || '-') + '</td>' +
          '<td style="text-align:center;"><button type="button" onclick="deleteSubstituteRow(\'' + escapeHtml(sub.id).replace(/'/g, "\\'") + '\')" style="background:#ef4444;color:#ffffff;border:none;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer;">ลบ</button></td>' +
        '</tr>'
      ).join('');
    }

    function printSubstituteSheet() {
      const dateStr = (document.getElementById('subDateInput') || {}).value || '';
      const list = (window._subState && window._subState.substitutions) || [];
      if (!list.length) {
        showToast('แจ้งเตือน', 'ยังไม่มีรายการสอนแทนสำหรับพิมพ์', 'info', 3000);
        return;
      }
      const display = document.getElementById('tableDisplay');
      const originalHTML = display.innerHTML;
      const rowsHtml = list.map((sub, i) =>
        '<tr><td>' + (i + 1) + '</td><td>' + escapeHtml(sub.periodName || ('คาบ ' + sub.periodIndex)) + ' (' + escapeHtml(sub.timeText || '-') + ')</td><td>' + escapeHtml(sub.room) + '</td><td>' + escapeHtml(sub.subject) + '</td><td>' + escapeHtml(sub.absentTeacher) + '</td><td><b>' + escapeHtml(sub.substituteTeacher) + '</b></td><td>' + escapeHtml(sub.note || '-') + '</td></tr>'
      ).join('');
      display.innerHTML = '<div style="padding:12px;"><h2 style="text-align:center;margin-bottom:8px;">ใบสั่งปฏิบัติการสอนแทน ประจำวันที่ ' + escapeHtml(dateStr) + '</h2>' +
        '<table style="width:100%;border-collapse:collapse;" border="1"><thead><tr><th>ที่</th><th>คาบ / เวลา</th><th>ห้อง</th><th>รายวิชา</th><th>ครูเจ้าของวิชา</th><th>ครูสอนแทน</th><th>หมายเหตุ</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
      setTimeout(() => { window.print(); display.innerHTML = originalHTML; }, 350);
    }

    function renderQualityReport() {
      const wl = (serverData && serverData.workload) || [];
      const totalReq = wl.reduce((acc, w) => acc + (Number(w.periods) || 0), 0);
      let assignedTotal = 0;
      const incompleteRows = [];
      wl.forEach(w => {
        const cnt = getAssignedPeriodsCount(w);
        assignedTotal += Math.min(cnt, Number(w.periods) || 0);
        if (cnt < (Number(w.periods) || 0)) {
          incompleteRows.push({ room: w.room, subject: w.subject, teacher: w.teacher, missing: (Number(w.periods) || 0) - cnt });
        }
      });
      const rate = totalReq > 0 ? Math.round((assignedTotal / totalReq) * 100) : 100;
      const rEl = document.getElementById('qualRateValue');
      const rSub = document.getElementById('qualRateSub');
      const sEl = document.getElementById('qualSwapValue');
      const cEl = document.getElementById('qualConflictValue');
      const kEl = document.getElementById('qualConsecValue');
      if (rEl) rEl.textContent = rate + '%';
      if (rSub) rSub.textContent = 'จัดได้ ' + assignedTotal + ' / ' + totalReq + ' คาบ';
      if (sEl) sEl.textContent = (window._lastAutoSwappedCount || 0) + ' คาบ';

      // Check consecutive > 3 periods/day per teacher
      const consecWarnings = [];
      const daysList = (serverData && serverData.days) || ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];
      const byTeacherDay = {};
      (schedule || []).forEach(s => {
        String(s.teacher || '').split(',').map(x => x.trim()).filter(Boolean).forEach(t => {
          const key = normalizeTeacher(t) + '||' + s.day;
          if (!byTeacherDay[key]) byTeacherDay[key] = { teacher: t, day: s.day, indices: new Set() };
          byTeacherDay[key].indices.add(Number(s.periodIndex));
        });
      });
      Object.values(byTeacherDay).forEach(entry => {
        const sorted = Array.from(entry.indices).sort((a, b) => a - b);
        let run = [sorted[0]];
        for (let i = 1; i < sorted.length; i++) {
          if (sorted[i] - sorted[i - 1] === 1) {
            run.push(sorted[i]);
          } else {
            if (run.length > 3) consecWarnings.push({ teacher: entry.teacher, day: entry.day, span: 'คาบ ' + run[0] + '–' + run[run.length - 1] + ' (' + run.length + ' คาบติด)' });
            run = [sorted[i]];
          }
        }
        if (run.length > 3) consecWarnings.push({ teacher: entry.teacher, day: entry.day, span: 'คาบ ' + run[0] + '–' + run[run.length - 1] + ' (' + run.length + ' คาบติด)' });
      });

      // Count exact conflicts
      let conflictCount = 0;
      const roomSlotSeen = new Set();
      const teacherSlotSeen = new Set();
      (schedule || []).forEach(s => {
        const rk = s.day + '|' + s.periodIndex + '|' + s.room + '|' + (s.groupId || '');
        if (!s.groupId && roomSlotSeen.has(rk)) conflictCount++;
        roomSlotSeen.add(rk);
        String(s.teacher || '').split(',').map(x => normalizeTeacher(x)).filter(Boolean).forEach(tn => {
          const tk = s.day + '|' + s.periodIndex + '|' + tn + '|' + (s.groupId || '');
          if (!s.groupId && teacherSlotSeen.has(tk)) conflictCount++;
          teacherSlotSeen.add(tk);
        });
      });

      if (cEl) cEl.textContent = conflictCount + ' จุด';
      if (kEl) kEl.textContent = consecWarnings.length + ' รายการ';

      const cb = document.getElementById('qualityConsecBody');
      if (cb) {
        cb.innerHTML = consecWarnings.length
          ? consecWarnings.map(w => '<tr><td>' + escapeHtml(w.teacher) + '</td><td>' + escapeHtml(w.day) + '</td><td style="color:#b45309;font-weight:700;">' + escapeHtml(w.span) + '</td></tr>').join('')
          : '<tr><td colspan="3" style="text-align:center;color:#64748b;padding:12px;">ไม่มีรายการสอนติดกันเกิน 3 คาบ</td></tr>';
      }
      const ib = document.getElementById('qualityIncompleteBody');
      if (ib) {
        ib.innerHTML = incompleteRows.length
          ? incompleteRows.slice(0, 60).map(r => '<tr><td>' + escapeHtml(r.room) + '</td><td>' + escapeHtml(r.subject) + '</td><td>' + escapeHtml(r.teacher) + '</td><td style="color:#dc2626;font-weight:700;text-align:center;">' + r.missing + '</td></tr>').join('')
          : '<tr><td colspan="4" style="text-align:center;color:#15803d;font-weight:700;padding:12px;">จัดลงครบ 100% ทุกวิชา</td></tr>';
      }
    }

    function switchScheduleView(view) {
      const v = (view || 'timetable').trim().toLowerCase();
      const headerCtrl = document.querySelector('.header-controls');
      const mainLayout = document.querySelector('.main-layout');
      const subEl = document.getElementById('view-substitute');
      const qualEl = document.getElementById('view-quality');

      if (v === 'substitute') {
        if (headerCtrl) headerCtrl.style.display = 'none';
        if (mainLayout) mainLayout.style.display = 'none';
        if (qualEl) qualEl.style.display = 'none';
        if (subEl) subEl.style.display = 'block';
        loadSubstitutePanel();
      } else if (v === 'quality') {
        if (headerCtrl) headerCtrl.style.display = 'none';
        if (mainLayout) mainLayout.style.display = 'none';
        if (subEl) subEl.style.display = 'none';
        if (qualEl) qualEl.style.display = 'block';
        renderQualityReport();
      } else {
        if (headerCtrl) headerCtrl.style.display = 'block';
        if (mainLayout) mainLayout.style.display = '';
        if (subEl) subEl.style.display = 'none';
        if (qualEl) qualEl.style.display = 'none';
      }
    }

    window.addEventListener('DOMContentLoaded', function() {
      const iv = window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function' ? window.SitabutrSSO.getView() : '';
      if (iv === 'substitute' || iv === 'quality') {
        setTimeout(() => switchScheduleView(iv), 250);
      }
    });
    window.addEventListener('sitabutr:nav', function(ev) {
      const v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
      if (v) switchScheduleView(v);
    });
