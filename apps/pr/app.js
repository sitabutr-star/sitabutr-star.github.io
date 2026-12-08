    // System State
    var currentMenu = 'publish';
    var currentPage = 1;
    var totalPages = 1;
    var currentFilter = 'all';
    var cachedAnnouncements = [];
    var allStudentsCache = [];
    var systemMeta = {
      grades: ['เตรียมอนุบาล', 'ประถม', 'มัธยม'],
      roomsByGrade: {
        'เตรียมอนุบาล': ['เตรียมอนุบาล/1', 'อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2'],
        'ประถม': ['ป.1/1', 'ป.1/2', 'ป.2/1', 'ป.3/1', 'ป.3/2', 'ป.4/1', 'ป.4/2', 'ป.5/1', 'ป.5/2', 'ป.6/1', 'ป.6/2'],
        'มัธยม': ['ม.1/1', 'ม.1/2', 'ม.1/3', 'ม.2/1', 'ม.4/1']
      }
    };

    // Utility: XSS Sanitizer Guard
    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    // ==========================================
    // 1. Slide-in Right Toast Notification Engine (Web Image Icons)
    // ==========================================
    function showToast(title, message, type, durationMs) {
      var container = document.getElementById('sita-toast-container');
      if (!container) return;

      var validDuration = durationMs || 4000;
      var toastType = type || 'info';

      var toastIcons = {
        success: 'https://api.iconify.design/lucide/check-circle-2.svg?color=%2316a34a',
        error: 'https://api.iconify.design/lucide/alert-circle.svg?color=%23dc2626',
        warning: 'https://api.iconify.design/lucide/alert-triangle.svg?color=%23d97706',
        info: 'https://api.iconify.design/lucide/info.svg?color=%232563eb'
      };

      var toast = document.createElement('div');
      toast.className = 'sita-toast sita-toast-' + toastType;

      var iconImg = document.createElement('img');
      iconImg.className = 'sita-toast-icon sita-web-icon sita-web-icon-lg';
      iconImg.src = toastIcons[toastType] || toastIcons.info;
      iconImg.alt = toastType;

      var contentDiv = document.createElement('div');
      contentDiv.className = 'sita-toast-content';

      var titleDiv = document.createElement('div');
      titleDiv.className = 'sita-toast-title';
      titleDiv.textContent = title;

      var msgDiv = document.createElement('div');
      msgDiv.className = 'sita-toast-msg';
      msgDiv.textContent = message;

      contentDiv.appendChild(titleDiv);
      contentDiv.appendChild(msgDiv);

      var closeBtn = document.createElement('button');
      closeBtn.className = 'sita-toast-close';
      closeBtn.innerHTML = '&times;';
      closeBtn.onclick = function() {
        dismissToast(toast);
      };

      var progressBar = document.createElement('div');
      progressBar.className = 'sita-toast-progress';
      progressBar.style.animationDuration = validDuration + 'ms';

      toast.appendChild(iconImg);
      toast.appendChild(contentDiv);
      toast.appendChild(closeBtn);
      toast.appendChild(progressBar);

      container.appendChild(toast);

      var dismissTimer = setTimeout(function() {
        dismissToast(toast);
      }, validDuration);

      toast.dismissTimer = dismissTimer;
    }

    function dismissToast(toastEl) {
      if (!toastEl || toastEl.isClosing) return;
      toastEl.isClosing = true;
      if (toastEl.dismissTimer) clearTimeout(toastEl.dismissTimer);
      toastEl.classList.add('sita-toast-closing');
      setTimeout(function() {
        if (toastEl.parentNode) {
          toastEl.parentNode.removeChild(toastEl);
        }
      }, 300);
    }

    // ==========================================
    // 2. Navigation & CSS Wall Switch
    // ==========================================
    function switchMenu(menuKey) {
      var tabs = ['publish', 'history'];
      tabs.forEach(function(key) {
        var btn = document.getElementById('tab-' + key);
        var view = document.getElementById('view-' + key);
        if (btn) btn.classList.remove('active');
        if (view) view.classList.remove('sita-view-active');
      });

      var activeBtn = document.getElementById('tab-' + menuKey);
      var activeView = document.getElementById('view-' + menuKey);
      if (activeBtn) activeBtn.classList.add('active');
      if (activeView) activeView.classList.add('sita-view-active');

      currentMenu = menuKey;

      if (menuKey === 'history') {
        loadAnnouncements(1);
      } else if (menuKey === 'publish') {
        fetchNextNewsCode();
      }

      showToast('เปลี่ยนมุมมอง', 'เข้าสู่เมนู ' + (activeBtn ? activeBtn.innerText.trim() : menuKey), 'info', 2200);
    }

    // ==========================================
    // 3. Thai Standard Date & Time Engine
    // ==========================================
    var THAI_MONTH_NAMES = [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];

    function initThaiDatePickers() {
      var prefixes = ['start', 'end'];
      prefixes.forEach(function(prefix) {
        var daySelect = document.getElementById('select-' + prefix + '-day');
        var monthSelect = document.getElementById('select-' + prefix + '-month');
        var yearSelect = document.getElementById('select-' + prefix + '-year');

        if (daySelect && daySelect.options.length === 0) {
          for (var d = 1; d <= 31; d++) {
            var opt = document.createElement('option');
            var val = String(d).padStart(2, '0');
            opt.value = val;
            opt.textContent = String(d);
            daySelect.appendChild(opt);
          }
        }

        if (monthSelect && monthSelect.options.length === 0) {
          for (var m = 0; m < 12; m++) {
            var mOpt = document.createElement('option');
            mOpt.value = String(m + 1).padStart(2, '0');
            mOpt.textContent = THAI_MONTH_NAMES[m];
            monthSelect.appendChild(mOpt);
          }
        }

        if (yearSelect && yearSelect.options.length === 0) {
          var currYearBE = new Date().getFullYear() + 543;
          for (var y = currYearBE - 1; y <= currYearBE + 6; y++) {
            var yOpt = document.createElement('option');
            yOpt.value = String(y);
            yOpt.textContent = 'พ.ศ. ' + y;
            yearSelect.appendChild(yOpt);
          }
        }
      });

      // Default Start: Today 08:00
      var now = new Date();
      var sDay = String(now.getDate()).padStart(2, '0');
      var sMonth = String(now.getMonth() + 1).padStart(2, '0');
      var sYearBE = String(now.getFullYear() + 543);
      var sDaySelect = document.getElementById('select-start-day');
      var sMonthSelect = document.getElementById('select-start-month');
      var sYearSelect = document.getElementById('select-start-year');
      var sTimeInput = document.getElementById('input-start-time');
      if (sDaySelect) sDaySelect.value = sDay;
      if (sMonthSelect) sMonthSelect.value = sMonth;
      if (sYearSelect) sYearSelect.value = sYearBE;
      if (sTimeInput) sTimeInput.value = '08:00';

      // Default End: Today + 4 Months 16:30 (Rule: default 4 months lifespan)
      var endD = new Date(now.getTime());
      endD.setMonth(endD.getMonth() + 4);
      var eDay = String(endD.getDate()).padStart(2, '0');
      var eMonth = String(endD.getMonth() + 1).padStart(2, '0');
      var eYearBE = String(endD.getFullYear() + 543);
      var eDaySelect = document.getElementById('select-end-day');
      var eMonthSelect = document.getElementById('select-end-month');
      var eYearSelect = document.getElementById('select-end-year');
      var eTimeInput = document.getElementById('input-end-time');
      if (eDaySelect) eDaySelect.value = eDay;
      if (eMonthSelect) eMonthSelect.value = eMonth;
      if (eYearSelect) eYearSelect.value = eYearBE;
      if (eTimeInput) eTimeInput.value = '16:30';

      syncThaiDatePickers('start');
      syncThaiDatePickers('end');
    }

    function syncThaiDatePickers(prefix) {
      var daySelect = document.getElementById('select-' + prefix + '-day');
      var monthSelect = document.getElementById('select-' + prefix + '-month');
      var yearSelect = document.getElementById('select-' + prefix + '-year');
      var timeInput = document.getElementById('input-' + prefix + '-time');
      var hiddenInput = document.getElementById('input-' + prefix + '-date');
      var previewDiv = document.getElementById('preview-' + prefix + '-date');

      if (!daySelect || !monthSelect || !yearSelect || !timeInput || !hiddenInput) return;

      var day = daySelect.value || '01';
      var month = monthSelect.value || '01';
      var yearBE = yearSelect.value || String(new Date().getFullYear() + 543);
      var time = timeInput.value || '08:00';

      var adYear = parseInt(yearBE, 10) - 543;
      var mInt = parseInt(month, 10);
      var maxDays = new Date(adYear, mInt, 0).getDate();
      if (parseInt(day, 10) > maxDays) {
        day = String(maxDays).padStart(2, '0');
        daySelect.value = day;
      }

      var isoStr = adYear + '-' + month + '-' + day + 'T' + time;
      hiddenInput.value = isoStr;

      if (previewDiv) {
        var hintSuffix = prefix === 'end' ? ' (ระบบลบอัตโนมัติเมื่อหมดเวลา)' : '';
        previewDiv.innerHTML = '<img src="https://api.iconify.design/lucide/clock.svg?color=%230284c7" class="sita-web-icon sita-web-icon-sm" alt="icon"> ' +
          '<span>รูปแบบไทย: ' + day + '/' + month + '/' + yearBE + ' ' + time + ' น.' + hintSuffix + '</span>';
      }
    }

    function setEndDatePreset(months) {
      var startInput = document.getElementById('input-start-date');
      var baseDate = (startInput && startInput.value) ? new Date(startInput.value) : new Date();
      var target = new Date(baseDate.getTime());
      target.setMonth(target.getMonth() + months);

      var d = String(target.getDate()).padStart(2, '0');
      var m = String(target.getMonth() + 1).padStart(2, '0');
      var yBE = String(target.getFullYear() + 543);

      var daySelect = document.getElementById('select-end-day');
      var monthSelect = document.getElementById('select-end-month');
      var yearSelect = document.getElementById('select-end-year');
      if (daySelect) daySelect.value = d;
      if (monthSelect) monthSelect.value = m;
      if (yearSelect) yearSelect.value = yBE;

      syncThaiDatePickers('end');
      showToast('กำหนดวันสิ้นสุด', 'ตั้งค่าอายุข่าว ' + months + ' เดือน (' + d + '/' + m + '/' + yBE + ') เรียบร้อย', 'info', 2500);
    }

    function setEndDatePresetDays(days) {
      var startInput = document.getElementById('input-start-date');
      var baseDate = (startInput && startInput.value) ? new Date(startInput.value) : new Date();
      var target = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

      var d = String(target.getDate()).padStart(2, '0');
      var m = String(target.getMonth() + 1).padStart(2, '0');
      var yBE = String(target.getFullYear() + 543);

      var daySelect = document.getElementById('select-end-day');
      var monthSelect = document.getElementById('select-end-month');
      var yearSelect = document.getElementById('select-end-year');
      if (daySelect) daySelect.value = d;
      if (monthSelect) monthSelect.value = m;
      if (yearSelect) yearSelect.value = yBE;

      syncThaiDatePickers('end');
      showToast('กำหนดวันสิ้นสุด', 'ตั้งค่าเพิ่ม ' + days + ' วัน (' + d + '/' + m + '/' + yBE + ') เรียบร้อย', 'info', 2500);
    }

    function formatThaiDate(dateInput) {
      if (!dateInput) return '-';
      var str = String(dateInput).trim();
      if (!str) return '-';

      // Check if string is MM/DD/YYYY or DD/MM/YYYY with BE year (e.g. 09/14/2569 or 14/09/2569)
      var slashMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
      if (slashMatch) {
        var p1 = parseInt(slashMatch[1], 10);
        var p2 = parseInt(slashMatch[2], 10);
        var y = parseInt(slashMatch[3], 10);
        // If p1 <= 12 and p2 > 12, it's MM/DD/YYYY -> flip to DD/MM/YYYY (14/09/2569)
        if (p1 <= 12 && p2 > 12) {
          var d = String(p2).padStart(2, '0');
          var m = String(p1).padStart(2, '0');
          return d + '/' + m + '/' + y;
        }
        var d = String(p1).padStart(2, '0');
        var m = String(p2).padStart(2, '0');
        return d + '/' + m + '/' + y;
      }

      // Check if ISO format YYYY-MM-DD
      var isoMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
      if (isoMatch) {
        var y = parseInt(isoMatch[1], 10);
        var m = String(parseInt(isoMatch[2], 10)).padStart(2, '0');
        var d = String(parseInt(isoMatch[3], 10)).padStart(2, '0');
        if (y < 2400) y += 543; // Convert AD to BE
        return d + '/' + m + '/' + y;
      }

      var dObj = new Date(str);
      if (!isNaN(dObj.getTime())) {
        var d = String(dObj.getDate()).padStart(2, '0');
        var m = String(dObj.getMonth() + 1).padStart(2, '0');
        var y = dObj.getFullYear();
        if (y < 2400) y += 543;
        return d + '/' + m + '/' + y;
      }

      return str;
    }

    function formatThaiDateTime(dateInput) {
      if (!dateInput) return '-';
      var str = String(dateInput).trim();
      if (!str) return '-';

      var timePart = '';
      var timeMatch = str.match(/T(\d{1,2}):(\d{2})/) || str.match(/\s+(\d{1,2}):(\d{2})/);
      if (timeMatch) {
        timePart = ' ' + String(timeMatch[1]).padStart(2, '0') + ':' + timeMatch[2] + ' น.';
      }

      var cleanDatePart = str.split('T')[0].split(' ')[0];
      var dateFormatted = formatThaiDate(cleanDatePart);
      return dateFormatted + timePart;
    }

    function updateDatePreviews() {
      syncThaiDatePickers('start');
      syncThaiDatePickers('end');
    }

    // ==========================================
    // 3. Image URL Preview
    // ==========================================
    function handleCustomImageUrl() {
      var input = document.getElementById('input-link-url');
      var url = input ? input.value.trim() : '';
      var previewWrap = document.getElementById('image-preview-wrapper');
      var previewImg = document.getElementById('image-preview-img');

      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        if (previewWrap && previewImg) {
          previewImg.onerror = function() {
            previewWrap.style.display = 'none';
            showToast('ไม่สามารถโหลดภาพได้', 'URL ภาพไม่ถูกต้อง หรือปลายทางไม่อนุญาตให้โหลดจากภายนอก', 'warning', 3500);
          };
          previewImg.onload = function() {
            showToast('อัปเดตภาพแล้ว', 'กำลังแสดงตัวอย่างภาพจากเน็ต', 'info', 2200);
          };
          previewImg.src = url;
          previewWrap.style.display = 'block';
        }
      } else {
        if (previewWrap) previewWrap.style.display = 'none';
      }
    }

    // ==========================================
    // 4. Auto News Code Generator
    // ==========================================
    function fetchNextNewsCode() {
      var display = document.getElementById('display-news-code');
      var input = document.getElementById('input-news-code');
      if (display) display.textContent = 'กำลังคำนวณ...';

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(code) {
            if (display) display.textContent = code;
            if (input) input.value = code;
          })
          .withFailureHandler(function() {
            var fallback = '00001';
            if (display) display.textContent = fallback;
            if (input) input.value = fallback;
          })
          .getNextNewsCode();
      } else {
        var mockCode = '00102';
        if (display) display.textContent = mockCode;
        if (input) input.value = mockCode;
      }
    }

    function refreshNewsCode() {
      fetchNextNewsCode();
    }

    // ==========================================
    // 5. Dynamic Target Scope Handling
    // ==========================================
    function handleTargetTypeChange() {
      var type = document.getElementById('select-target-type').value;
      var gradeWrap = document.getElementById('wrapper-target-grade');
      var roomWrap = document.getElementById('wrapper-target-room');
      var studentWrap = document.getElementById('wrapper-target-student');

      if (gradeWrap) gradeWrap.style.display = (type === 'grade' || type === 'room') ? 'flex' : 'none';
      if (roomWrap) roomWrap.style.display = (type === 'room') ? 'flex' : 'none';
      if (studentWrap) studentWrap.style.display = (type === 'individual') ? 'flex' : 'none';
    }

    function resolveStudentLevel(classRoomOrGrade) {
      var s = String(classRoomOrGrade || '').trim();
      if (s.indexOf('เตรียม') === 0 || s.indexOf('อ.') === 0 || s.indexOf('อนุบาล') === 0) {
        return 'เตรียมอนุบาล';
      }
      if (s.indexOf('ป.') === 0 || s.indexOf('ประถม') === 0) {
        return 'ประถม';
      }
      if (s.indexOf('ม.') === 0 || s.indexOf('มัธยม') === 0) {
        return 'มัธยม';
      }
      return 'ประถม';
    }

    function handleGradeChange() {
      var grade = document.getElementById('select-target-grade').value;
      var roomSelect = document.getElementById('select-target-room');
      if (!roomSelect) return;

      roomSelect.innerHTML = '<option value="">-- เลือกห้องเรียน --</option>';
      var rooms = systemMeta.roomsByGrade[grade] || [];
      if (!rooms.length) {
        if (grade === 'เตรียมอนุบาล') {
          rooms = ['เตรียมอนุบาล/1', 'อ.1/1', 'อ.1/2', 'อ.2/1', 'อ.2/2', 'อ.3/1', 'อ.3/2'];
        } else if (grade === 'ประถม') {
          rooms = ['ป.1/1', 'ป.1/2', 'ป.2/1', 'ป.3/1', 'ป.3/2', 'ป.4/1', 'ป.4/2', 'ป.5/1', 'ป.5/2', 'ป.6/1', 'ป.6/2'];
        } else if (grade === 'มัธยม') {
          rooms = ['ม.1/1', 'ม.1/2', 'ม.1/3', 'ม.2/1', 'ม.4/1'];
        }
      }
      rooms.forEach(function(r) {
        var opt = document.createElement('option');
        opt.value = r;
        opt.textContent = 'ห้อง ' + r;
        roomSelect.appendChild(opt);
      });
    }

    // ==========================================
    // 6. Direct Student Search (No Popup) & Modal Lookup
    // ==========================================
    function searchStudentDirect() {
      var input = document.getElementById('input-target-student-id');
      var query = input ? input.value.trim() : '';
      var resultBox = document.getElementById('label-student-name-result');
      if (!resultBox) return;

      if (!query) {
        resultBox.style.display = 'block';
        resultBox.innerHTML = '<div style="color:var(--sita-danger); font-size:0.85rem;"><img src="https://api.iconify.design/lucide/alert-circle.svg?color=%23dc2626" class="sita-web-icon sita-web-icon-sm" alt="icon"> กรุณากรอกเลขประจำตัวนักเรียน</div>';
        showToast('แจ้งเตือน', 'กรุณากรอกเลขประจำตัวนักเรียน', 'warning', 3000);
        return;
      }

      resultBox.style.display = 'block';
      resultBox.innerHTML = '<div style="color:var(--sita-text-muted); font-size:0.85rem;"><img src="https://api.iconify.design/lucide/loader-2.svg?color=%232563eb" class="sita-web-icon sita-spin sita-web-icon-sm" alt="icon"> กำลังค้นหาข้อมูลนักเรียน...</div>';

      var onFound = function(student) {
        if (student) {
          var studentLevel = resolveStudentLevel(student.classRoom || student.grade);
          resultBox.innerHTML = '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">' +
            '<div>' +
              '<strong style="color:var(--sita-primary); font-size:0.98rem;">' +
                '<img src="https://api.iconify.design/lucide/check-circle-2.svg?color=%2316a34a" class="sita-web-icon sita-web-icon-sm" alt="icon"> ' + student.name +
              '</strong>' +
              '<div style="font-size:0.82rem; color:var(--sita-text-muted); margin-top:3px;">' +
                'ระดับชั้น: <strong>' + studentLevel + '</strong> (' + (student.classRoom || student.grade) + ') | เลขประจำตัว: <code>' + student.studentId + '</code>' +
              '</div>' +
            '</div>' +
            '<span class="sita-badge sita-badge-success">พบข้อมูลนักเรียน</span>' +
          '</div>';

          var gradeSelect = document.getElementById('select-target-grade');
          if (gradeSelect) {
            gradeSelect.value = studentLevel;
            handleGradeChange();
            var roomSelect = document.getElementById('select-target-room');
            if (roomSelect) {
              var targetVal = student.classRoom || student.room;
              roomSelect.value = targetVal;
            }
          }
          showToast('พบข้อมูลนักเรียน', student.name + ' (' + studentLevel + ' ' + student.studentId + ')', 'success', 3000);
        } else {
          resultBox.innerHTML = '<div style="color:var(--sita-danger); font-size:0.85rem;">' +
            '<img src="https://api.iconify.design/lucide/alert-circle.svg?color=%23dc2626" class="sita-web-icon sita-web-icon-sm" alt="icon"> ' +
            'ไม่พบข้อมูลนักเรียนเลขประจำตัว <strong>' + query + '</strong> ในระบบ' +
          '</div>';
          showToast('ไม่พบข้อมูล', 'ไม่พบนักเรียนรหัส ' + query + ' ในระบบ', 'error', 3500);
        }
      };

      // 1. Check local cache
      if (allStudentsCache && allStudentsCache.length > 0) {
        var cleanQ = query.replace(/^0+/, '');
        var found = allStudentsCache.find(function(s) {
          var cleanS = (s.studentId || '').replace(/^0+/, '');
          var cleanRaw = (s.rawId || '').replace(/^0+/, '');
          return s.studentId === query || s.rawId === query || cleanS === cleanQ || cleanRaw === cleanQ;
        });
        if (found) {
          onFound(found);
          return;
        }
      }

      // 2. Query backend
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(results) {
            var matched = (results && results.length > 0) ? results[0] : null;
            onFound(matched);
          })
          .withFailureHandler(function(err) {
            resultBox.innerHTML = '<div style="color:var(--sita-danger); font-size:0.85rem;">เกิดข้อผิดพลาด: ' + err.toString() + '</div>';
            showToast('ค้นหาผิดพลาด', err.toString(), 'error', 3500);
          })
          .searchStudents(query);
      } else {
        onFound(null);
      }
    }

    function loadAllStudents() {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(list) {
            allStudentsCache = list || [];
          })
          .withFailureHandler(function(err) {
            console.error('Error loading students:', err);
          })
          .getStudentDirectory();
      } else {
        allStudentsCache = [
          { studentId: '31492', rawId: '31492', name: 'เด็กชาย ตฤณภัทร สาระคุณ', grade: 'เตรียมอนุบาล', room: '1', classRoom: 'เตรียมอนุบาล/1' },
          { studentId: '31528', rawId: '31528', name: 'เด็กหญิง เค่อเว่ย ซวี', grade: 'เตรียมอนุบาล', room: '1', classRoom: 'เตรียมอนุบาล/1' },
          { studentId: '31546', rawId: '31546', name: 'เด็กหญิง อชิรญา ศรีสังข์', grade: 'เตรียมอนุบาล', room: '1', classRoom: 'เตรียมอนุบาล/1' },
          { studentId: '05401', rawId: '5401', name: 'เด็กชายธนกร เจริญสุข', grade: 'ป.1', room: '1', classRoom: 'ป.1/1' },
          { studentId: '05421', rawId: '5421', name: 'เด็กหญิงณิชานันท์ รุ่งเรือง', grade: 'ป.3', room: '1', classRoom: 'ป.3/1' }
        ];
      }
    }

    // ==========================================
    // 7. Publish Announcement (Create)
    // ==========================================
    function handlePublishSubmit(event) {
      event.preventDefault();

      var newsCode = document.getElementById('input-news-code').value.trim();
      var title = document.getElementById('input-title').value.trim();
      var content = document.getElementById('textarea-content').value.trim();
      var startDate = document.getElementById('input-start-date').value;
      var endDate = document.getElementById('input-end-date').value;
      var priority = document.getElementById('select-priority').value;
      var targetType = document.getElementById('select-target-type').value;
      var targetGrade = document.getElementById('select-target-grade').value;
      var targetRoom = document.getElementById('select-target-room').value;
      var targetStudentId = document.getElementById('input-target-student-id').value.trim();
      var linkUrl = document.getElementById('input-link-url').value.trim();

      if (!title || !startDate || !endDate) {
        showToast('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุหัวข้อ วันเริ่ม และวันสิ้นสุด', 'warning', 4000);
        return;
      }

      if (new Date(startDate) > new Date(endDate)) {
        showToast('วันที่ไม่ถูกต้อง', 'วันเวลาเริ่มต้นต้องเกิดขึ้นก่อนวันสิ้นสุด', 'error', 4000);
        return;
      }

      if (targetType === 'grade' && !targetGrade) {
        showToast('กรุณาเลือกระดับชั้น', 'โปรดเลือกระดับชั้นเป้าหมายที่ต้องการส่งข่าว', 'warning', 3500);
        var gEl = document.getElementById('select-target-grade');
        if (gEl) gEl.focus();
        return;
      }

      if (targetType === 'room') {
        if (!targetGrade) {
          showToast('กรุณาเลือกระดับชั้น', 'โปรดเลือกระดับชั้นก่อนเลือกห้องเรียน', 'warning', 3500);
          var gEl2 = document.getElementById('select-target-grade');
          if (gEl2) gEl2.focus();
          return;
        }
        if (!targetRoom) {
          showToast('กรุณาเลือกห้องเรียน', 'โปรดเลือกห้องเรียนเป้าหมายที่ต้องการส่งข่าว', 'warning', 3500);
          var rEl = document.getElementById('select-target-room');
          if (rEl) rEl.focus();
          return;
        }
      }

      if (targetType === 'individual' && !targetStudentId) {
        showToast('กรุณาระบุเลขประจำตัว', 'โปรดกรอกเลขประจำตัวนักเรียนเป้าหมาย', 'warning', 3500);
        var sEl = document.getElementById('input-target-student-id');
        if (sEl) sEl.focus();
        return;
      }

      var payload = {
        newsCode: newsCode,
        title: title,
        content: content,
        startDate: startDate,
        endDate: endDate,
        priority: priority,
        targetType: targetType,
        targetGrade: targetGrade,
        targetRoom: targetRoom,
        targetStudentId: targetStudentId,
        linkUrl: linkUrl
      };

      showToast('กำลังเผยแพร่...', 'ระบบกำลังบันทึกและจัดสรรพื้นที่ชีต', 'info', 3000);

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              showToast('เผยแพร่สำเร็จ!', res.message, 'success', 5000);
              fetchNextNewsCode();
            } else {
              showToast('เกิดข้อผิดพลาด', res ? res.message : 'บันทึกไม่สำเร็จ', 'error', 5000);
            }
          })
          .withFailureHandler(function(err) {
            showToast('ระบบขัดข้อง', err.toString(), 'error', 5000);
          })
          .saveAnnouncement(payload);
      } else {
        setTimeout(function() {
          showToast('บันทึกสำเร็จ (จำลอง)', 'บันทึกข่าวเรียบร้อย', 'success', 4000);
          fetchNextNewsCode();
        }, 500);
      }
    }

    // ==========================================
    // 8. History & CRUD
    // ==========================================
    function setHistoryFilter(filter) {
      currentFilter = filter;
      var buttons = ['filter-all', 'filter-active', 'filter-scheduled', 'filter-expired'];
      buttons.forEach(function(b) {
        var el = document.getElementById(b);
        if (el) el.classList.remove('sita-btn-primary');
      });

      var map = {
        'all': 'filter-all',
        'กำลังเผยแพร่': 'filter-active',
        'รอเผยแพร่': 'filter-scheduled',
        'หมดเวลา': 'filter-expired'
      };
      var targetBtn = document.getElementById(map[filter]);
      if (targetBtn) targetBtn.classList.add('sita-btn-primary');

      loadAnnouncements(1);
    }

    function loadAnnouncements(page) {
      currentPage = page || 1;
      var tbody = document.getElementById('history-table-body');
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">กำลังโหลดข้อมูล...</td></tr>';
      }

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            cachedAnnouncements = res.items || [];
            renderHistory(res);
            showToast('โหลดข้อมูลแล้ว', 'พบ ' + res.total + ' รายการข่าวสาร', 'info', 2200);
          })
          .withFailureHandler(function(err) {
            showToast('โหลดข้อมูลล้มเหลว', err.toString(), 'error', 4000);
          })
          .getAnnouncementsPaginated(currentPage, 10, currentFilter);
      } else {
        var mockRes = {
          items: [
            { newsCode: '00101', title: 'ประกาศกิจกรรมวันวิชาการ', content: 'ขอเชิญผู้ปกครองเข้าร่วมงาน', linkUrl: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=600&auto=format&fit=crop&q=80', targetType: 'all', startDate: '2026-09-01T08:00', endDate: '2026-09-30T17:00', priority: 'สำคัญ', status: 'กำลังเผยแพร่', sourceSheet: 'PR_DATA_PART_1' },
            { newsCode: '00095', title: 'ตารางสอบกลางภาค', content: 'ตารางสอบประจำห้อง 3/1', linkUrl: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=600&auto=format&fit=crop&q=80', targetType: 'room', targetGrade: 'ป.3', targetRoom: '1', startDate: '2026-09-10T08:00', endDate: '2026-09-25T16:00', priority: 'ด่วนที่สุด', status: 'กำลังเผยแพร่', sourceSheet: 'PR_DATA_PART_1' }
          ],
          total: 2,
          page: 1,
          totalPages: 1
        };
        cachedAnnouncements = mockRes.items;
        renderHistory(mockRes);
        showToast('โหลดข้อมูล (จำลอง)', 'แสดงตัวอย่างรายการข่าว', 'info', 2200);
      }
    }

    function renderHistory(res) {
      var tbody = document.getElementById('history-table-body');
      var label = document.getElementById('page-info-label');
      if (!tbody) return;

      totalPages = res.totalPages || 1;
      currentPage = res.page || 1;
      if (label) {
        label.textContent = 'หน้า ' + currentPage + ' จาก ' + totalPages + ' (ทั้งหมด ' + res.total + ' รายการ)';
      }

      if (!res.items || res.items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: var(--sita-text-muted);">ไม่พบรายการข่าวสารในเงื่อนไขนี้</td></tr>';
        return;
      }

      var html = '';
      res.items.forEach(function(item) {
        var statusBadge = item.status === 'กำลังเผยแพร่' ? 'sita-badge-success' : (item.status === 'รอเผยแพร่' ? 'sita-badge-warning' : 'sita-badge-danger');
        var scopeText = item.targetType === 'all' ? 'ทั้งโรงเรียน' : (item.targetType === 'grade' ? 'ระดับ ' + item.targetGrade : (item.targetType === 'room' ? 'ห้อง ' + item.targetGrade + ' / ' + item.targetRoom : 'รหัส ' + item.targetStudentId));
        var safeImgUrl = (item.linkUrl && (item.linkUrl.startsWith('http://') || item.linkUrl.startsWith('https://'))) ? escapeHtml(item.linkUrl) : '';
        var imgThumb = safeImgUrl
          ? '<img src="' + safeImgUrl + '" style="width:42px; height:42px; object-fit:cover; border-radius:6px;" alt="ภาพ" onerror="this.onerror=null; this.src=\'https://api.iconify.design/lucide/image-off.svg?color=%2394a3b8\';">'
          : '<img src="https://api.iconify.design/lucide/megaphone.svg?color=%231e3a8a" class="sita-web-icon sita-web-icon-lg" alt="news">';

        html += '<tr>' +
          '<td>' + imgThumb + '</td>' +
          '<td><code style="font-weight:bold; color:var(--sita-primary);">' + escapeHtml(item.newsCode) + '</code></td>' +
          '<td><strong>' + escapeHtml(item.title) + '</strong><br><small style="color:var(--sita-text-muted);">' + (item.content ? escapeHtml(item.content.substring(0, 45)) + '...' : '') + '</small></td>' +
          '<td><span class="sita-badge sita-badge-info">' + escapeHtml(scopeText) + '</span></td>' +
          '<td><small>' + (item.startDate ? formatThaiDateTime(item.startDate) : '-') + '<br>ถึง ' + (item.endDate ? formatThaiDateTime(item.endDate) : '-') + '</small></td>' +
          '<td>' + escapeHtml(item.priority) + '</td>' +
          '<td><span class="sita-badge ' + statusBadge + '">' + escapeHtml(item.status) + '</span></td>' +
          '<td>' +
            '<div style="display:flex; gap:0.25rem;">' +
              '<button class="sita-btn sita-btn-outline sita-btn-sm" onclick="openEditModal(\'' + escapeHtml(item.newsCode) + '\')">' +
                '<img src="https://api.iconify.design/lucide/edit-3.svg?color=%231e3a8a" class="sita-web-icon-sm" alt="icon"> แก้ไข' +
              '</button>' +
              '<button class="sita-btn sita-btn-danger sita-btn-sm" onclick="handleDeleteNews(\'' + escapeHtml(item.newsCode) + '\')">' +
                '<img src="https://api.iconify.design/lucide/trash-2.svg?color=%23ffffff" class="sita-web-icon-sm" alt="icon"> ลบ' +
              '</button>' +
            '</div>' +
          '</td>' +
          '</tr>';
      });
      tbody.innerHTML = html;
    }

    function changePage(delta) {
      var target = currentPage + delta;
      if (target >= 1 && target <= totalPages) {
        loadAnnouncements(target);
      } else {
        showToast('การแบ่งหน้า', 'สิ้นสุดหน้ารายการแล้ว', 'warning', 2000);
      }
    }

    function triggerAutoPurge() {
      showToast('กำลังกวาดลบ...', 'ระบบกำลังตรวจสอบและลบข่าวสารที่หมดเวลาออกจากชีต', 'info', 3000);
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            showToast('Auto-Purge สำเร็จ', res.message, 'success', 4500);
            loadAnnouncements(1);
          })
          .withFailureHandler(function(err) {
            showToast('เกิดข้อผิดพลาด', err.toString(), 'error', 4000);
          })
          .purgeExpiredAnnouncements(true);
      } else {
        setTimeout(function() {
          showToast('Auto-Purge (จำลอง)', 'ตรวจสอบและกวาดลบข่าวหมดเวลาเรียบร้อย', 'success', 3500);
        }, 600);
      }
    }

    function handleDeleteNews(newsCode) {
      if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบข่าวสารรหัส ' + newsCode + ' ?')) return;

      showToast('กำลังลบข้อมูล...', 'ลบออกจากชีตและเตรียมคืนพื้นที่ว่าง', 'info', 3000);

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              showToast('ลบสำเร็จ!', res.message, 'success', 4500);
              loadAnnouncements(currentPage);
            } else {
              showToast('เกิดข้อผิดพลาด', res ? res.message : 'ไม่สามารถลบได้', 'error', 4000);
            }
          })
          .withFailureHandler(function(err) {
            showToast('ระบบขัดข้อง', err.toString(), 'error', 4000);
          })
          .deleteAnnouncement(newsCode);
      } else {
        showToast('ลบสำเร็จ (จำลอง)', 'ลบข่าวรหัส ' + newsCode + ' เรียบร้อย', 'success', 3000);
        loadAnnouncements(currentPage);
      }
    }

    function openEditModal(newsCode) {
      var item = null;
      for (var i = 0; i < cachedAnnouncements.length; i++) {
        if (cachedAnnouncements[i].newsCode === newsCode) {
          item = cachedAnnouncements[i];
          break;
        }
      }
      if (!item) {
        showToast('ไม่พบข้อมูล', 'ไม่สามารถดึงข้อมูลข่าวเพื่อแก้ไขได้', 'error', 3000);
        return;
      }

      document.getElementById('edit-news-code').value = item.newsCode;
      document.getElementById('edit-title').value = item.title;
      document.getElementById('edit-content').value = item.content || '';
      document.getElementById('edit-start-date').value = item.startDate ? item.startDate.substring(0, 16) : '';
      document.getElementById('edit-end-date').value = item.endDate ? item.endDate.substring(0, 16) : '';
      document.getElementById('edit-priority').value = item.priority || 'ปกติ';
      document.getElementById('edit-link-url').value = item.linkUrl || '';

      var modal = document.getElementById('modal-edit-announcement');
      if (modal) modal.classList.add('sita-modal-open');
    }

    function closeEditModal() {
      var modal = document.getElementById('modal-edit-announcement');
      if (modal) modal.classList.remove('sita-modal-open');
    }

    function handleEditSubmit(event) {
      event.preventDefault();
      var newsCode = document.getElementById('edit-news-code').value;
      var title = document.getElementById('edit-title').value.trim();
      var content = document.getElementById('edit-content').value.trim();
      var startDate = document.getElementById('edit-start-date').value;
      var endDate = document.getElementById('edit-end-date').value;
      var priority = document.getElementById('edit-priority').value;
      var linkUrl = document.getElementById('edit-link-url').value.trim();

      var updated = {
        title: title,
        content: content,
        startDate: startDate,
        endDate: endDate,
        priority: priority,
        linkUrl: linkUrl
      };

      showToast('กำลังบันทึกการแก้ไข...', 'ระบบกำลังอัปเดตข้อมูลใน ฐานข้อมูลกลาง', 'info', 3000);

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              showToast('แก้ไขสำเร็จ!', res.message, 'success', 4500);
              closeEditModal();
              loadAnnouncements(currentPage);
            } else {
              showToast('เกิดข้อผิดพลาด', res ? res.message : 'แก้ไขไม่สำเร็จ', 'error', 4000);
            }
          })
          .withFailureHandler(function(err) {
            showToast('ระบบขัดข้อง', err.toString(), 'error', 4000);
          })
          .updateAnnouncement(newsCode, updated);
      } else {
        showToast('แก้ไขสำเร็จ (จำลอง)', 'แก้ไขข่าวรหัส ' + newsCode + ' เรียบร้อย', 'success', 3000);
        closeEditModal();
      }
    }

    function updateTopBarDate() {
      var dateEl = document.getElementById('sita-topbar-date');
      if (!dateEl) return;
      var now = new Date();
      var d = String(now.getDate()).padStart(2, '0');
      var m = String(now.getMonth() + 1).padStart(2, '0');
      var yBE = String(now.getFullYear() + 543);
      dateEl.textContent = d + '/' + m + '/' + yBE;
    }

    // ==========================================
    // 9. Initialization
    // ==========================================
    window.addEventListener('DOMContentLoaded', function() {
      updateTopBarDate();
      initThaiDatePickers();
      fetchNextNewsCode();
      loadAllStudents();

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function(info) {
            systemMeta.grades = info.grades || [];
            systemMeta.roomsByGrade = info.roomsByGrade || {};

            if (info.nextNewsCode) {
              var disp = document.getElementById('display-news-code');
              var inp = document.getElementById('input-news-code');
              if (disp) disp.textContent = info.nextNewsCode;
              if (inp) inp.value = info.nextNewsCode;
            }

            var gradeSelect = document.getElementById('select-target-grade');
            if (gradeSelect && systemMeta.grades.length) {
              gradeSelect.innerHTML = '<option value="">-- เลือกระดับชั้น --</option>';
              systemMeta.grades.forEach(function(g) {
                var opt = document.createElement('option');
                opt.value = g;
                opt.textContent = g;
                gradeSelect.appendChild(opt);
              });
            }
          })
          .getSystemInfo();
      }

      showToast('ยินดีต้อนรับ', 'เข้าสู่ระบบประชาสัมพันธ์ โรงเรียนสีตบุตรบำรุง', 'info', 3000);
    });
