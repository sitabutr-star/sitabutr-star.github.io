// ==========================================
// ตัวแปรส่วนกลาง (Global Variables)
// ==========================================
var currentUser = null;
var globalAdminSubjectsList = [];
var globalAdminAssignmentsList = [];
var teacherAllowedSubjects = [];
var globalAdminReportData = [];
var globalTeacherReportData = [];
var globalActivityLogData = [];
var globalAdminExamsData = []; 
var globalStudentExams = [];
var assignModalInstance = null;
var examFormModalInstance = null;
var studentAnswersModalInstance = null;
var localExamBankStore = [];
var currentExamData = null;
var examTimerInterval = null;
var activityLogInterval = null;
var currentReviewStudent = { stuId: '', examId: '', answers: [] };

// ==========================================
// ANTI-CHEAT: ตัวแปรระบบป้องกันทุจริต
// ==========================================
var examViolationCount = 0;       // จำนวนครั้งที่ออกจากหน้าจอ
var examMaxViolations  = 3;       // จำนวนครั้งสูงสุดที่อนุญาต
var examInProgress     = false;   // สถานะกำลังสอบ
var _beforeUnloadFn    = null;    // ref สำหรับถอด event listener
var _examSessionHeartbeat = null;
var _examSplitTimer    = null;
var _keydownFn         = null;
var _pasteFn           = null;
var _dragStartFn       = null;
var _resizeFn          = null;
var _focusGraceInterval = null;
var _focusGraceStartTime = 0;
var _focusGraceDurationMs = 5000;
var _focusGuardActive  = false;
var _focusGuardReason  = '';
var _focusGuardOverlayClickFn = null;
var _focusReturnFn     = null;
var _examAutoFsFn      = null;
var _isSubmittingExam  = false;
var _autoSaveDebounceTimer = null;
var _examFormDirty     = false;
var _examDraftTimer    = null;
var _examFormDirtyBound = false;

// ==========================================
// UTILS: HTML Sanitization
// ==========================================
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * จัดรูปแบบการแสดงผลคะแนนให้กระชับ ไม่แสดงทศนิยมเกินจำเป็น และตัดเลข 0 ส่วนเกิน
 * @param {number|string} val คะแนนที่ต้องการจัดรูปแบบ
 * @returns {string} คะแนนที่ฟอร์แมตแล้ว
 */
function formatScore(val) {
  if (val === null || val === undefined || isNaN(val)) return '0';
  const num = Number(val);
  if (Number.isInteger(num)) return String(num);
  return String(Math.round(num * 10000) / 10000);
}

// ==========================================
// [NEW] SLIDE-IN RIGHT TOAST NOTIFICATION SYSTEM
// ==========================================
function showAppToast(title, message, type = 'info', duration = 3000) {
  var container = document.getElementById('toast-container');
  if (!container) return;

  var toast = document.createElement('div');
  toast.className = 'app-toast toast-' + (type === 'error' ? 'danger' : type);

  var iconClass = 'bi-info-circle-fill text-info';
  if (type === 'success') iconClass = 'bi-check-circle-fill text-success';
  else if (type === 'danger' || type === 'error') iconClass = 'bi-exclamation-triangle-fill text-danger';
  else if (type === 'warning') iconClass = 'bi-exclamation-circle-fill text-warning';

  toast.innerHTML = `
    <div class="d-flex align-items-start gap-2.5 p-3">
      <i class="bi ${iconClass} fs-5 flex-shrink-0 mt-0.5"></i>
      <div class="flex-grow-1" style="min-width: 0;">
        ${title ? `<div class="fw-bold text-dark fs-6 lh-sm mb-1">${title}</div>` : ''}
        <div class="small text-secondary lh-base text-break">${message}</div>
      </div>
      <button type="button" class="btn-close btn-close-sm flex-shrink-0 ms-1" style="font-size: 0.65rem;" onclick="dismissToast(this.closest('.app-toast'))"></button>
    </div>
    <div class="app-toast-progress-bar" style="transition-duration: ${duration}ms;"></div>
  `;

  container.appendChild(toast);

  setTimeout(function() {
    var pBar = toast.querySelector('.app-toast-progress-bar');
    if (pBar) pBar.style.width = '0%';
  }, 30);

  toast._timer = setTimeout(function() {
    dismissToast(toast);
  }, duration);
}

function dismissToast(toast) {
  if (!toast || toast._isDismissing) return;
  toast._isDismissing = true;
  clearTimeout(toast._timer);
  toast.classList.add('hide-toast');
  setTimeout(function() {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  }, 320);
}

// ==========================================
// [NEW] DETERMINISTIC SEEDED RANDOM GENERATOR
// ==========================================
function createSeededRandom(seedStr) {
  var str = String(seedStr || 'default_seed');
  var h = 1779033703 ^ str.length;
  for (var i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = h << 13 | h >>> 19;
  }
  return function() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(array, rng) {
  var arr = array.slice();
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

// ==========================================
// [NEW] ฟังก์ชันแปลงเวลาให้อ่านง่ายแบบไทย (วัน/เดือน/ปี เวลา)
// ==========================================
function formatThaiDateTime(dateString) {
  if (!dateString) return '-';
  var d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  var day   = ('0' + d.getDate()).slice(-2);
  var month = ('0' + (d.getMonth() + 1)).slice(-2);
  var year  = d.getFullYear() + 543;
  var hrs   = ('0' + d.getHours()).slice(-2);
  var mins  = ('0' + d.getMinutes()).slice(-2);
  return day + '/' + month + '/' + year + ' ' + hrs + ':' + mins + ' น.';
}

// ==========================================
// Markdown + MathJax renderer
// ==========================================
/**
 * แปลงข้อความ Markdown + LaTeX เป็น HTML
 * รองรับ **ตัวหนา**, _ตัวเอียง_, `code`, $สูตร$, $$สูตรแยกบรรทัด$$
 * รักษาย่อหน้า (Indentation) และการขึ้นบรรทัดใหม่ (Line Breaks) เหมือนต้นฉบับที่ครูพิมพ์
 * @param {string} text
 * @returns {string} HTML
 */
function renderMathMarkdown(text) {
  if (!text) return '';
  try {
    if (typeof marked !== 'undefined') {
      if (!marked._hasConfiguredBreaks) {
        marked.setOptions({
          breaks: true,
          gfm: true
        });
        marked._hasConfiguredBreaks = true;
      }

      // Preprocessing สำหรับข้อสอบภาษาไทย:
      // 1. ปรับระดับการขึ้นบรรทัดใหม่ (\r\n -> \n)
      // 2. แปลง Tab เป็น 4 spaces
      // 3. แปลงช่องว่างต้นบรรทัด (Leading spaces สำหรับย่อหน้า) เป็น &nbsp; เพื่อป้องกัน Markdown แปลงเป็น code block (<pre><code>) และรักษาระยะย่อหน้า 100%
      // 4. แปลงช่องว่างที่เคาะซ้ำ 2 เคาะขึ้นไปเป็น &nbsp; เพื่อรักษาระยะเคาะวรรคคำ
      let clean = String(text)
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/\t/g, '    ')
        .replace(/^([ ]+)/gm, function(match) {
          return '&nbsp;'.repeat(match.length);
        })
        .replace(/ {2,}/g, function(match) {
          return ' ' + '&nbsp;'.repeat(match.length - 1);
        });

      let parsed = marked.parse(clean);
      if (typeof DOMPurify !== 'undefined') {
        return DOMPurify.sanitize(parsed, {
          ADD_TAGS: ['iframe'],
          ADD_ATTR: ['allowfullscreen', 'frameborder', 'target']
        });
      }
      return parsed;
    }
    return escapeHtml(String(text));
  } catch(e) {
    return escapeHtml(String(text));
  }
}

/**
 * แปลงข้อความโจทย์คำถามรองรับ Markdown, LaTeX และกรณี Cloze Test / Inline Dropdown เพื่อไม่ให้ชนกับ Markdown
 */
function getRenderedQuestionHtml(q, isStudent) {
  let rawText = q.question || '';
  let qType = q.type || 'objective';
  if (qType === 'cloze') {
    // แปลง _[1]_ เป็นตัวแทนชั่วคราวเพื่อไม่ให้ Marked.js แปลงเป็นตัวเอียง (italic)
    rawText = rawText.replace(/_\[(\d+)\]_/g, 'CLOZEINPUTPLACEHOLDER_$1_');
  } else if (qType === 'inlinecloze') {
    // แปลง _[[1]]_ เป็นตัวแทนชั่วคราวเพื่อป้องกัน Markdown italic
    rawText = rawText.replace(/_\[\[(\d+)\]\]_/g, 'ICPLACEHOLDER_$1_');
  }
  let html = renderMathMarkdown(rawText);
  if (qType === 'cloze') {
    html = html.replace(/CLOZEINPUTPLACEHOLDER_(\d+)_/g, function(match, num) {
      let blankIdx = parseInt(num) - 1;
      if (isStudent) {
        return `<input type="text" class="form-control d-inline-block mx-1 student-cloze-input text-center fw-bold text-primary border-primary" data-blank-idx="${blankIdx}" placeholder="(${num})" style="width: 110px; display: inline-block; vertical-align: middle; border-top:none; border-left:none; border-right:none; border-bottom: 2px solid var(--primary); border-radius:0; padding:0 5px;" oninput="debouncedAutoSaveAnswers()">`;
      } else {
        return `<input type="text" class="form-control d-inline-block mx-1 text-center fw-bold text-primary border-primary" placeholder="(${num})" style="width: 80px; display: inline-block; vertical-align: middle; border-top:none; border-left:none; border-right:none; border-bottom: 2px solid #4f46e5; border-radius:0; padding:0 2px;" disabled>`;
      }
    });
  } else if (qType === 'inlinecloze') {
    html = html.replace(/ICPLACEHOLDER_(\d+)_/g, function(match, num) {
      let dropIdx = parseInt(num) - 1;
      let opts = q.dropdowns ? (q.dropdowns[dropIdx] || []) : [];
      if (isStudent) {
        return `<select class="form-select form-select-sm d-inline-block mx-1 student-ic-select border-primary fw-bold" data-ic-idx="${dropIdx}" onchange="autoSaveAnswers()" style="width: auto; display: inline-block; vertical-align: middle;">
          <option value="">-- เลือก --</option>
          ${opts.map(function(opt, oIdx) { return `<option value="${oIdx}">${escapeHtml(opt)}</option>`; }).join('')}
        </select>`;
      } else {
        return `<select class="form-select form-select-sm d-inline-block mx-1 border-primary fw-bold" style="width: auto; display: inline-block; vertical-align: middle;" disabled>
          <option value="">-- เลือก --</option>
          ${opts.map(function(opt) { return `<option>${escapeHtml(opt)}</option>`; }).join('')}
        </select>`;
      }
    });
  }
  return html;
}

/**
 * สั่งให้ MathJax render สูตรใน Element ที่ระบุ
 * @param {Element|null} el - Element (null = render ทั้งหน้า)
 */
function triggerMathJax(el) {
  if (typeof MathJax === 'undefined' || !MathJax.typesetPromise) return;
  MathJax.typesetPromise(el ? [el] : [document.body]).catch(function(e) { console.warn('MathJax:', e); });
}


// ==========================================
// [UPDATED] ฟังก์ชันตรวจสอบว่ามี URL Media จริงๆ หรือไม่
// ==========================================
function isValidMediaUrl(url) {
  if (!url) return false;
  var str = String(url).trim().toLowerCase();
  if (str === '' || str === 'null' || str === 'undefined' || str === 'false') return false;
  if (str.length < 5) return false;
  if (str.includes('postimg.cc')) return false;
  if (/^(javascript|vbscript|data:text\/html):/i.test(str)) return false;
  return /^(https?:\/\/|\/|data:(image|audio|video)\/)/i.test(str);
}

// ==========================================
// [UPDATED] ฟังก์ชันแปลง URL เป็น HTML Tag (รองรับลิงก์ YouTube และ Drive)
// ==========================================
function getHighResMediaUrl(urlStr, targetWidth) {
  if (!urlStr) return '';
  const w = targetWidth || 1600;
  const raw = String(urlStr).split('#')[0].trim();
  const thumbMatch = raw.match(/drive\.google\.com\/thumbnail\?id=([a-zA-Z0-9_-]+)/i);
  if (thumbMatch && thumbMatch[1]) {
    return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(thumbMatch[1]) + '&sz=w' + w;
  }
  const driveMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]{15,})/) || raw.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/);
  if (driveMatch && driveMatch[1] && !raw.includes('preview')) {
    return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(driveMatch[1]) + '&sz=w' + w;
  }
  return raw;
}

function renderMedia(urlStr, maxHeight, cssClass = '', enableZoom = false) {
  if (!urlStr) return '';
  var parts = String(urlStr).split('#');
  var rawUrl = parts[0].trim();
  var forceType = parts.length > 1 ? parts[1].trim() : null; 
  var urlLower = rawUrl.toLowerCase();

  // Validate protocol
  if (!/^(https?:\/\/|\/|data:(image|audio|video)\/)/i.test(rawUrl)) {
    return '';
  }

  // 1. เช็คว่าเป็นลิงก์ YouTube หรือไม่ (ดึงมาเล่นเป็น iFrame อัตโนมัติ)
  var ytMatch = rawUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
  if (ytMatch && ytMatch[1]) {
    var safeYtId = encodeURIComponent(ytMatch[1]);
    return `<div class="mt-2 w-100" style="position: relative; z-index: 10;">
              <iframe src="https://www.youtube.com/embed/${safeYtId}" style="width: 100%; max-width: 450px; height: 250px; border: none; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1);" allowfullscreen></iframe>
            </div>`;
  }

  // 2. ดึง Google Drive ID (ถ้ามี)
  var driveMatch = rawUrl.match(/[?&]id=([a-zA-Z0-9_-]{15,})/) || rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/);
  var driveId = driveMatch ? encodeURIComponent(driveMatch[1]) : null;

  var safeUrl = escapeHtml(rawUrl);
  var safeMaxHeight = escapeHtml(String(maxHeight || 'auto'));
  var safeCssClass = escapeHtml(String(cssClass || ''));

  // 3. กำหนดประเภทสื่อ (Audio / Video / Image)
  var isAudio = forceType === 'audio' || urlLower.endsWith('.mp3') || urlLower.endsWith('.wav') || urlLower.endsWith('.m4a');
  var isVideo = forceType === 'video' || urlLower.endsWith('.mp4') || urlLower.endsWith('.mov') || urlLower.endsWith('.webm');

  if (isAudio) {
    if (driveId) {
      return '<div class="mt-2 w-100 drive-media-wrap" data-driveid="' + driveId + '" data-mtype="audio">'
           + '<audio controls preload="none" style="width:100%;max-width:420px;height:50px;border-radius:8px;" class="drive-media-el ' + safeCssClass + '">'
           + '</audio>'
           + '<div class="small text-muted drive-load-msg"><i class="bi bi-hourglass-split"></i> กำลังโหลดเสียง...</div>'
           + '</div>';
    }
    return '<audio controls style="max-width:100%;height:45px;" class="mt-2 ' + safeCssClass + '"><source src="' + safeUrl + '"></audio>';
  } else if (isVideo) {
    if (driveId) {
      return '<div class="mt-2 w-100 drive-media-wrap" data-driveid="' + driveId + '" data-mtype="video">'
           + '<video controls preload="none" style="width:100%;max-width:480px;max-height:' + safeMaxHeight + ';border-radius:8px;background:#000;" class="drive-media-el ' + safeCssClass + '">'
           + '</video>'
           + '<div class="small text-muted drive-load-msg"><i class="bi bi-hourglass-split"></i> กำลังโหลดวิดีโอ...</div>'
           + '</div>';
    }
    return '<video controls style="max-width:100%;max-height:' + safeMaxHeight + ';border-radius:8px;" class="' + safeCssClass + '"><source src="' + safeUrl + '"></video>';
  } else {
    // เป็นรูปภาพ — รองรับความละเอียดสูงขึ้นและโหมดขยายภาพปลอดภัยในหน้าสอบ
    var inlineSrc = (driveId && !rawUrl.includes('preview'))
      ? 'https://drive.google.com/thumbnail?id=' + driveId + '&sz=w1600'
      : safeUrl;
    var zoomSrc = escapeHtml(getHighResMediaUrl(rawUrl, 2000));
    if (enableZoom) {
      return `<div class="exam-zoomable-wrap" onclick="openExamImageLightboxFromEl(this, event)">
                <img src="${inlineSrc}" data-zoom-src="${zoomSrc}" style="max-height:${safeMaxHeight}; width:auto; max-width:100%; border-radius:8px; object-fit:contain;" class="${safeCssClass} exam-zoomable-img" draggable="false" alt="ภาพประกอบข้อสอบ">
                <button type="button" class="exam-zoom-badge border-0" onclick="openExamImageLightboxFromEl(this.parentElement, event)" title="แตะเพื่อขยายรูปภาพ">
                  <i class="bi bi-zoom-in me-1"></i>แตะเพื่อขยาย
                </button>
              </div>`;
    }
    return `<img src="${inlineSrc}" style="max-height:${safeMaxHeight}; border-radius:8px; object-fit:contain;" class="${safeCssClass}">`;
  }
}


// ==========================================
// [NEW] ฟังก์ชัน Preview สื่อเวลาวางลิงก์ URL
// ==========================================
function previewMediaUrl(input, type) {
  var parent = input.closest(type === 'q' ? '.mb-3' : '.col-md-6');
  var previewDiv = parent.querySelector(type === 'q' ? '.q-image-preview' : '.c-image-preview');
  var url = input.value.trim();
  
  if (url === '') {
     previewDiv.innerHTML = '';
     return;
  }
  
  clearTimeout(input.previewTimer);
  input.previewTimer = setTimeout(function() {
     previewDiv.innerHTML = renderMedia(url, type === 'q' ? '150px' : '80px');
  }, 500);
}

function updateCatDropdowns(inputEl) {
  var card = inputEl.closest('.question-item-node');
  var cats = inputEl.value.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
  card.querySelectorAll('.form-cat-item-category').forEach(function(sel) {
    var prevVal = sel.value;
    sel.innerHTML = '<option value="">-- เลือกหมวดหมู่ --</option>';
    cats.forEach(function(c) {
      sel.innerHTML += `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`;
    });
    sel.value = prevVal;
  });
}

function updateIcDropdowns(inputEl) {
  var group = inputEl.closest('.form-ic-group');
  var sel = group.querySelector('.form-ic-correct');
  var prevVal = sel.value;
  var opts = inputEl.value.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
  sel.innerHTML = '<option value="">-- เลือกข้อที่ถูก --</option>';
  opts.forEach(function(opt, idx) {
    sel.innerHTML += `<option value="${idx}">${escapeHtml(opt)}</option>`;
  });
  sel.value = prevVal;
}

function addCategorizationItem(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-cat-items-container');
  var catsStr = card.querySelector('.form-cat-categories').value;
  var cats = catsStr.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
  var optsHtml = cats.map(function(c) { return `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`; }).join('');
  
  var div = document.createElement('div');
  div.className = 'col-md-6 form-cat-item-pair border p-2 rounded bg-light position-relative';
  div.innerHTML = `
    <button type="button" class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-1 py-0 px-1 fs-6" onclick="this.closest('.form-cat-item-pair').remove();"><i class="bi bi-x"></i></button>
    <div class="input-group input-group-sm mb-1" style="padding-right: 20px;">
      <span class="input-group-text bg-white px-2">คำศัพท์</span>
      <input type="text" class="form-control form-cat-item-text" placeholder="คำศัพท์..." value="">
    </div>
    <div class="input-group input-group-sm">
      <span class="input-group-text bg-light">หมวดหมู่</span>
      <select class="form-select form-cat-item-category">
        <option value="">-- เลือกหมวดหมู่ --</option>
        ${optsHtml}
      </select>
    </div>`;
  container.appendChild(div);
}

function addInlineClozeGroup(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-ic-groups-container');
  var idx = container.children.length;
  
  var div = document.createElement('div');
  div.className = 'col-md-4 form-ic-group border p-2 rounded bg-light position-relative';
  div.setAttribute('data-ic-idx', idx);
  div.innerHTML = `
    <button type="button" class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-1 py-0 px-1" onclick="removeInlineClozeGroup(this)"><i class="bi bi-x"></i></button>
    <div class="fw-bold small text-primary mb-1 form-ic-title">Dropdown ช่องที่ ${idx+1}</div>
    <div class="mb-1" style="padding-right: 20px;">
      <label class="small text-muted mb-0">ตัวเลือก (แยกด้วยจุลภาค ,)</label>
      <input type="text" class="form-control form-control-sm form-ic-options" placeholder="ตัวเลือก 1, ตัวเลือก 2, ตัวเลือก 3" value="" oninput="updateIcDropdowns(this)">
    </div>
    <div>
      <label class="small text-muted mb-0">เฉลยตัวเลือกที่ถูกต้อง</label>
      <select class="form-select form-select-sm form-ic-correct">
        <option value="">-- เลือกข้อที่ถูก --</option>
      </select>
    </div>`;
  container.appendChild(div);
}

function removeInlineClozeGroup(btn) {
  var card = btn.closest('.question-item-node');
  var group = btn.closest('.form-ic-group');
  group.remove();
  var container = card.querySelector('.form-ic-groups-container');
  container.querySelectorAll('.form-ic-group').forEach(function(grp, newIdx) {
    grp.setAttribute('data-ic-idx', newIdx);
    grp.querySelector('.form-ic-title').innerText = 'Dropdown ช่องที่ ' + (newIdx + 1);
  });
}

function addHotspotTarget(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-hs-targets-container');
  var idx = container.children.length;
  var qId = card.id || 'new_q';
  
  var div = document.createElement('div');
  div.className = 'form-hs-target-row row g-1 align-items-center mb-1 border-bottom pb-1 position-relative';
  div.setAttribute('data-target-idx', idx);
  div.innerHTML = `
    <div class="col-1 text-center">
      <input type="radio" name="hs_active_target_${qId}" class="form-check-input hs-active-radio" ${idx === 0 ? 'checked' : ''} style="cursor:pointer;" title="เลือกจุดนี้เพื่อปักพิกัด">
    </div>
    <div class="col-3">
      <span class="small fw-bold hs-target-title">จุดที่ ${idx+1}</span>
    </div>
    <div class="col-2">
      <input type="number" class="form-control form-control-sm form-hs-x text-center fw-bold" value="" placeholder="X" readonly>
    </div>
    <div class="col-2">
      <input type="number" class="form-control form-control-sm form-hs-y text-center fw-bold" value="" placeholder="Y" readonly>
    </div>
    <div class="col-2">
      <input type="number" class="form-control form-control-sm form-hs-tolerance text-center fw-bold" value="8" title="ขอบเขตยอมรับ (%)">
    </div>
    <div class="col-2 text-end">
      <button type="button" class="btn btn-sm btn-outline-danger px-2 py-0" onclick="removeHotspotTarget(this)"><i class="bi bi-trash"></i></button>
    </div>`;
  container.appendChild(div);
}

function removeHotspotTarget(btn) {
  var card = btn.closest('.question-item-node');
  var row = btn.closest('.form-hs-target-row');
  row.remove();
  
  var container = card.querySelector('.form-hs-targets-container');
  container.querySelectorAll('.form-hs-target-row').forEach(function(r, newIdx) {
    r.setAttribute('data-target-idx', newIdx);
    r.querySelector('.hs-target-title').innerText = 'จุดที่ ' + (newIdx + 1);
  });
  
  var checked = container.querySelector('.hs-active-radio:checked');
  if (!checked && container.querySelector('.hs-active-radio')) {
    container.querySelector('.hs-active-radio').checked = true;
  }
  
  drawCreatorAllHotspotMarkers(card);
}

function handlePreviewHotspotClick(previewDiv, event) {
  var card = previewDiv.closest('.question-item-node');
  var qType = card.getAttribute('data-qtype');
  if (qType !== 'hotspot') return;
  
  var img = previewDiv.querySelector('img');
  if (!img) return;
  
  var rect = img.getBoundingClientRect();
  var x = ((event.clientX - rect.left) / rect.width) * 100;
  var y = ((event.clientY - rect.top) / rect.height) * 100;
  x = Math.round(x * 10) / 10;
  y = Math.round(y * 10) / 10;
  
  var activeRadio = card.querySelector('.hs-active-radio:checked');
  if (!activeRadio) {
    Swal.fire('แจ้งเตือน', 'กรุณากดเพิ่มจุดเป้าหมายก่อนทำการคลิกเลือกตำแหน่ง', 'warning');
    return;
  }
  
  var row = activeRadio.closest('.form-hs-target-row');
  row.querySelector('.form-hs-x').value = x;
  row.querySelector('.form-hs-y').value = y;
  
  drawCreatorAllHotspotMarkers(card);
}

function drawCreatorAllHotspotMarkers(card) {
  var previewDiv = card.querySelector('.q-image-preview');
  var img = previewDiv.querySelector('img');
  if (!img) return;
  
  previewDiv.style.position = 'relative';
  previewDiv.style.display = 'inline-block';
  
  previewDiv.querySelectorAll('.creator-hs-marker').forEach(function(m) { m.remove(); });
  
  card.querySelectorAll('.form-hs-target-row').forEach(function(row, idx) {
    var xVal = row.querySelector('.form-hs-x').value;
    var yVal = row.querySelector('.form-hs-y').value;
    if (xVal !== '' && yVal !== '') {
      var marker = document.createElement('div');
      marker.className = 'creator-hs-marker position-absolute bg-danger rounded-circle d-flex align-items-center justify-content-center text-white fw-bold';
      marker.style.width = '18px';
      marker.style.height = '18px';
      marker.style.fontSize = '10px';
      marker.style.border = '2px solid white';
      marker.style.transform = 'translate(-50%, -50%)';
      marker.style.left = xVal + '%';
      marker.style.top = yVal + '%';
      marker.innerText = idx + 1;
      previewDiv.appendChild(marker);
    }
  });
}

function addMatrixRow(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-matrix-rows-list');
  var idx = container.children.length;
  
  var div = document.createElement('div');
  div.className = 'input-group input-group-sm mb-1';
  div.innerHTML = `
    <input type="text" class="form-control form-matrix-row" placeholder="แถวที่ ${idx+1}" value="" oninput="regenerateMatrixGridTable(this.closest('.question-item-node'))">
    <button type="button" class="btn btn-outline-danger" onclick="this.closest('.input-group').remove(); regenerateMatrixGridTable(this.closest('.question-item-node'));"><i class="bi bi-trash"></i></button>
  `;
  container.appendChild(div);
  regenerateMatrixGridTable(card);
}

function addMatrixCol(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-matrix-cols-list');
  var idx = container.children.length;
  
  var div = document.createElement('div');
  div.className = 'input-group input-group-sm mb-1';
  div.innerHTML = `
    <input type="text" class="form-control form-matrix-col" placeholder="คอลัมน์ที่ ${idx+1}" value="" oninput="regenerateMatrixGridTable(this.closest('.question-item-node'))">
    <button type="button" class="btn btn-outline-danger" onclick="this.closest('.input-group').remove(); regenerateMatrixGridTable(this.closest('.question-item-node'));"><i class="bi bi-trash"></i></button>
  `;
  container.appendChild(div);
  regenerateMatrixGridTable(card);
}

function regenerateMatrixGridTable(card) {
  var rowInputs = card.querySelectorAll('.form-matrix-row');
  var colInputs = card.querySelectorAll('.form-matrix-col');
  var tableContainer = card.querySelector('.form-matrix-grid-table-container');
  if (!tableContainer) return;
  
  var checkedState = {};
  tableContainer.querySelectorAll('.form-matrix-grid-cb').forEach(function(cb) {
    var r = cb.getAttribute('data-row');
    var c = cb.getAttribute('data-col');
    checkedState[r + '_' + c] = cb.checked;
  });
  
  var html = `<table class="table table-bordered table-sm text-center mb-0" style="max-width: 450px;">
     <thead>
        <tr class="bg-light">
           <th></th>`;
  colInputs.forEach(function(inp, cIdx) {
    var label = inp.value.trim() || ('คอลัมน์ที่ ' + (cIdx+1));
    html += `<th class="small">${escapeHtml(label)}</th>`;
  });
  html += `</tr>
     </thead>
     <tbody>`;
  rowInputs.forEach(function(rInp, rIdx) {
    var rLabel = rInp.value.trim() || ('แถวที่ ' + (rIdx+1));
    html += `<tr>
       <td class="fw-bold small text-start ps-2 align-middle">${escapeHtml(rLabel)}</td>`;
    colInputs.forEach(function(cInp, cIdx) {
      var isChecked = (checkedState[rIdx + '_' + cIdx] === true) ? 'checked' : '';
      html += `<td><input type="checkbox" class="form-matrix-grid-cb" data-row="${rIdx}" data-col="${cIdx}" ${isChecked} style="transform:scale(1.2);"></td>`;
    });
    html += `</tr>`;
  });
  html += `</tbody></table>`;
  tableContainer.innerHTML = html;
}

function addMatchingPair(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-matching-pairs-container');
  var m = container.children.length;
  
  var div = document.createElement('div');
  div.className = 'col-md-6 form-matching-pair border p-2 rounded bg-light position-relative';
  div.setAttribute('data-matching-idx', m);
  div.innerHTML = `
    <button type="button" class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-1 py-0 px-1" onclick="this.closest('.form-matching-pair').remove(); reIndexMatchingTitles(this.closest('.question-item-node'));"><i class="bi bi-x"></i></button>
    <div class="mb-1 fw-bold small text-primary form-matching-title">คู่จับคู่ที่ ${m+1}</div>
    
    <!-- Left Column -->
    <div class="mb-2" style="padding-right: 20px;">
      <label class="small text-muted mb-0">ฝั่งซ้าย (ข้อความ/รูปภาพ)</label>
      <div class="input-group input-group-sm mb-1">
        <span class="input-group-text bg-white px-2" title="อัปโหลดภาพฝั่งซ้าย"><i class="bi bi-upload text-muted"></i></span>
        <input type="file" class="form-control form-matching-left-file" accept="image/\x2a,audio/\x2a,video/\x2a" style="max-width: 90px;" onchange="uploadMatchingMedia(this, 'left')">
        <input type="text" class="form-control form-matching-left" placeholder="ข้อความซ้าย หรือ วางลิงก์ภาพ" value="" oninput="var p=this.closest('.form-matching-pair').querySelector('.m-left-preview'); p.innerHTML=isValidMediaUrl(this.value)?renderMedia(this.value,'50px'):'';">
        <button type="button" class="btn btn-sm btn-outline-danger" onclick="clearQuestionMedia(this, 'matching', 'left')" title="ลบสื่อฝั่งซ้าย"><i class="bi bi-trash"></i></button>
      </div>
      <div class="m-left-preview"></div>
    </div>

    <!-- Right Column -->
    <div>
      <label class="small text-muted mb-0">ฝั่งขวา (ข้อความ/รูปภาพ)</label>
      <div class="input-group input-group-sm mb-1">
        <span class="input-group-text bg-white px-2" title="อัปโหลดภาพฝั่งขวา"><i class="bi bi-upload text-muted"></i></span>
        <input type="file" class="form-control form-matching-right-file" accept="image/\x2a,audio/\x2a,video/\x2a" style="max-width: 90px;" onchange="uploadMatchingMedia(this, 'right')">
        <input type="text" class="form-control form-matching-right" placeholder="ข้อความขวา หรือ วางลิงก์ภาพ" value="" oninput="var p=this.closest('.form-matching-pair').querySelector('.m-right-preview'); p.innerHTML=isValidMediaUrl(this.value)?renderMedia(this.value,'50px'):'';">
        <button type="button" class="btn btn-sm btn-outline-danger" onclick="clearQuestionMedia(this, 'matching', 'right')" title="ลบสื่อฝั่งขวา"><i class="bi bi-trash"></i></button>
      </div>
      <div class="m-right-preview"></div>
    </div>`;
  container.appendChild(div);
}

function reIndexMatchingTitles(card) {
  var container = card.querySelector('.form-matching-pairs-container');
  container.querySelectorAll('.form-matching-pair').forEach(function(pair, m) {
    pair.setAttribute('data-matching-idx', m);
    pair.querySelector('.form-matching-title').innerText = 'คู่จับคู่ที่ ' + (m + 1);
  });
}

function addOrderingItem(btn) {
  var card = btn.closest('.question-item-node');
  var container = card.querySelector('.form-ordering-items-container');
  var o = container.children.length;
  
  var div = document.createElement('div');
  div.className = 'col-md-6 form-ordering-row position-relative';
  div.innerHTML = `
    <div class="input-group input-group-sm">
      <span class="input-group-text bg-light form-ordering-title-index">ลำดับที่ ${o+1}</span>
      <input type="text" class="form-control form-ordering-item" placeholder="ข้อความลำดับ..." value="">
      <button type="button" class="btn btn-outline-danger" onclick="this.closest('.form-ordering-row').remove(); reIndexOrderingTitles(this.closest('.question-item-node'));"><i class="bi bi-trash"></i></button>
    </div>`;
  container.appendChild(div);
}

function reIndexOrderingTitles(card) {
  var container = card.querySelector('.form-ordering-items-container');
  container.querySelectorAll('.form-ordering-row').forEach(function(row, o) {
    row.querySelector('.form-ordering-title-index').innerText = 'ลำดับที่ ' + (o + 1);
  });
}

function addTFStatementRow(btn, textVal, isCorrectVal) {
  const wrapper = btn.closest ? btn.closest('.section-truefalse-wrapper') : btn;
  if (!wrapper) return;
  const container = wrapper.querySelector('.form-tf-statements-container');
  const qCard = wrapper.closest('.question-item-node');
  const qId = qCard ? qCard.id : 'q_' + Date.now();
  const idx = container.querySelectorAll('.form-tf-statement-row').length;
  const text = (textVal !== undefined && textVal !== null) ? textVal : '';
  let isTrue = (isCorrectVal === true || String(isCorrectVal).toLowerCase() === 'true');
  let isFalse = (isCorrectVal === false || String(isCorrectVal).toLowerCase() === 'false');
  if (!isTrue && !isFalse) isTrue = true;

  const div = document.createElement('div');
  div.className = 'p-2 border rounded bg-light form-tf-statement-row d-flex align-items-center gap-2 mb-2';
  div.innerHTML = `
    <span class="small fw-bold text-secondary form-tf-stmt-idx" style="min-width: 25px;">${idx + 1}.</span>
    <input type="text" class="form-control form-control-sm form-tf-stmt-text" placeholder="พิมพ์ข้อความที่ต้องพิจารณา..." value="${escapeHtml(text)}">
    <div class="d-flex gap-2 flex-shrink-0 ms-2">
      <div class="form-check form-check-inline mb-0">
        <input class="form-check-input form-tf-stmt-radio" type="radio" name="tf_stmt_${qId}_${idx}" value="true" ${isTrue ? 'checked' : ''}>
        <label class="form-check-label small fw-bold text-success">ถูก</label>
      </div>
      <div class="form-check form-check-inline mb-0">
        <input class="form-check-input form-tf-stmt-radio" type="radio" name="tf_stmt_${qId}_${idx}" value="false" ${isFalse ? 'checked' : ''}>
        <label class="form-check-label small fw-bold text-danger">ผิด</label>
      </div>
    </div>
    <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" onclick="this.closest('.form-tf-statement-row').remove(); reIndexTFStatements(this.closest('.section-truefalse-wrapper'));" title="ลบข้อความนี้">
      <i class="bi bi-trash"></i>
    </button>`;
  container.appendChild(div);
}

function reIndexTFStatements(wrapper) {
  if (!wrapper) return;
  wrapper.querySelectorAll('.form-tf-statement-row').forEach(function(row, idx) {
    const idxEl = row.querySelector('.form-tf-stmt-idx');
    if (idxEl) idxEl.innerText = (idx + 1) + '.';
  });
}

function toggleTFMultiMode(switchEl) {
  const wrapper = switchEl.closest('.section-truefalse-wrapper');
  const singleBox = wrapper.querySelector('.tf-single-box');
  const multiBox = wrapper.querySelector('.tf-multi-box');
  if (switchEl.checked) {
    singleBox.classList.add('hidden');
    multiBox.classList.remove('hidden');
    const container = wrapper.querySelector('.form-tf-statements-container');
    if (container.querySelectorAll('.form-tf-statement-row').length === 0) {
      addTFStatementRow(switchEl, '', true);
      addTFStatementRow(switchEl, '', false);
    }
  } else {
    singleBox.classList.remove('hidden');
    multiBox.classList.add('hidden');
  }
}
// ==========================================
// 1. ระบบ LOGIN และแดชบอร์ดหลัก
// ==========================================
function bootExamApp() {
  const roleSelect = document.getElementById('role');
  if(roleSelect) {
    roleSelect.addEventListener('change', toggleLoginMode);
  }
  const ssoUser = window.SitabutrSSO ? window.SitabutrSSO.getUser() : null;
  const ssoMode = window.SitabutrSSO ? window.SitabutrSSO.getMode() : '';

  if (ssoMode === 'student' || (ssoUser && ssoUser.isGuest)) {
    if (roleSelect) roleSelect.value = 'Student';
    document.querySelectorAll('.role-pill-btn[data-role="Teacher"], .role-pill-btn[data-role="Admin"]').forEach(function(b) {
      b.style.display = 'none';
    });
    toggleLoginMode();
    return;
  }

  if (ssoUser && !ssoUser.isGuest) {
    const canExamAdmin = Boolean(ssoUser.isAdmin || ssoUser.isSystemAdmin || (ssoUser.allowedApps || []).indexOf('exam:admin') !== -1);
    const isTeacherOnly = Boolean(window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode());
    const targetRole = (!isTeacherOnly && ssoMode === 'admin' && canExamAdmin) ? 'Admin' : 'Teacher';
    const tok = (window.SitabutrSSO && window.SitabutrSSO.getToken) ? window.SitabutrSSO.getToken() : '';
    currentUser = {
      success: true,
      role: targetRole,
      uid: ssoUser.uid,
      name: ssoUser.name,
      token: tok
    };
    initDashboard();
    return;
  }

  toggleLoginMode();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootExamApp);
} else {
  bootExamApp();
}

function setLoginRole(role, btn) {
  var roleSelect = document.getElementById('role');
  if (roleSelect) {
    roleSelect.value = role;
  }
  document.querySelectorAll('.role-pill-btn').forEach(function(b) {
    b.classList.remove('active', 'bg-primary', 'text-white', 'shadow-sm');
    b.classList.add('text-secondary');
  });
  if (btn) {
    btn.classList.add('active', 'bg-primary', 'text-white', 'shadow-sm');
    btn.classList.remove('text-secondary');
  }
  toggleLoginMode();
  var userInp = document.getElementById('username');
  if (userInp) userInp.focus();
}

function togglePasswordVisibility(btn) {
  var passInp = document.getElementById('password');
  if (!passInp) return;
  var icon = btn.querySelector('i');
  if (passInp.type === 'password') {
    passInp.type = 'text';
    if (icon) { icon.classList.remove('bi-eye'); icon.classList.add('bi-eye-slash'); }
  } else {
    passInp.type = 'password';
    if (icon) { icon.classList.remove('bi-eye-slash'); icon.classList.add('bi-eye'); }
  }
}

function toggleLoginMode() {
  const roleSelect = document.getElementById('role');
  const role = roleSelect ? roleSelect.value : 'Student';
  const divPass = document.getElementById('div-password');
  const lblUser = document.getElementById('lbl-username');
  
  if (role === 'Student') {
    if (divPass) divPass.style.setProperty('display', 'none', 'important');
    if (lblUser) lblUser.innerText = 'รหัสนักศึกษา';
    const passInp = document.getElementById('password');
    if (passInp) passInp.value = '';
  } else {
    if (divPass) divPass.style.setProperty('display', 'block', 'important');
    if (lblUser) lblUser.innerText = (role === 'Teacher') ? 'รหัสครูผู้สอน / ชื่อผู้ใช้งาน' : 'ชื่อผู้ใช้งาน Admin';
  }

  // ซิงค์ปุ่ม Role Pills
  document.querySelectorAll('.role-pill-btn').forEach(function(b) {
    var bRole = b.getAttribute('data-role');
    if (bRole === role) {
      b.classList.add('active', 'bg-primary', 'text-white', 'shadow-sm');
      b.classList.remove('text-secondary');
    } else {
      b.classList.remove('active', 'bg-primary', 'text-white', 'shadow-sm');
      b.classList.add('text-secondary');
    }
  });
}

function handleLogin() {
  const user = document.getElementById('username').value.trim();
  const pass = document.getElementById('password').value.trim();
  const role = document.getElementById('role').value;
  
  if (!user) return Swal.fire('แจ้งเตือน', 'กรุณากรอกข้อมูลผู้ใช้งาน', 'warning');
  if (role !== 'Student' && !pass) return Swal.fire('แจ้งเตือน', 'กรุณากรอกรหัสผ่าน', 'warning');
  
  Swal.fire({ title: 'กำลังตรวจสอบ...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
  google.script.run
    .withSuccessHandler(function(res) {
      if (res.success) {
        currentUser = res;
        initDashboard();
        Swal.fire({ icon: 'success', title: 'ยินดีต้อนรับ', text: res.name, timer: 1500, showConfirmButton: false });
      } else {
        Swal.fire('ข้อผิดพลาด', res.message, 'error');
      }
    })
    .withFailureHandler(function(err) {
      Swal.fire('ข้อผิดพลาด', err.message, 'error');
    })
    .verifyLogin(user, pass, role);
}

let autoLoginTimer = null;
function checkAutoLogin() {
  if (typeof Swal !== 'undefined' && Swal.isVisible()) return;
  
  clearTimeout(autoLoginTimer);
  
  const role = document.getElementById('role').value;
  const delay = 1500;
  
  autoLoginTimer = setTimeout(function() {
    if (typeof Swal !== 'undefined' && Swal.isVisible()) return;
    
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value.trim();
    
    if (role === 'Student') {
      if (user.length >= 5) {
        handleLogin();
      }
    } else {
      if (user.length >= 3 && pass.length >= 4) {
        handleLogin();
      }
    }
  }, delay);
}


function logout() {
  // ป้องกัน Logout ระหว่างสอบ
  if (examInProgress) {
    Swal.fire({
      icon: 'warning',
      title: 'ไม่สามารถออกจากระบบได้',
      html: 'ขณะนี้คุณกำลังอยู่ในระหว่างการสอบ<br>กรุณา<b>ส่งข้อสอบก่อน</b>จึงจะออกจากระบบได้',
      confirmButtonText: 'รับทราบ',
      confirmButtonColor: '#4f46e5'
    });
    return;
  }
  Swal.fire({ title: 'ออกจากระบบ?', icon: 'question', showCancelButton: true, confirmButtonText: 'ใช่', cancelButtonText: 'ไม่' }).then((res) => {
    if (res.isConfirmed) {
      if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
      if (activityLogInterval) { clearInterval(activityLogInterval); activityLogInterval = null; }
      if (currentUser) google.script.run.logLogout(currentUser.token || '', currentUser.role, currentUser.uid, currentUser.name);
      
      currentUser = null;
      currentExamData = null;
      globalAdminReportData = [];
      if (typeof globalAdminExamsData !== 'undefined') globalAdminExamsData = [];
      globalTeacherReportData = [];
      localExamBankStore = [];
      globalStudentExams = [];
      teacherAllowedSubjects = [];
      _examFormDirty = false;
      var admSearch = document.getElementById('admin-search-student');
      if (admSearch) admSearch.value = '';
      
      document.getElementById('role').value = 'Student';
      toggleLoginMode();
      
      document.getElementById('username').value = '';
      document.getElementById('password').value = '';
      
      document.getElementById('view-dashboard').classList.add('hidden');
      document.getElementById('view-login').classList.remove('hidden');
    }
  });
}

function initDashboard() {
  document.getElementById('view-login').classList.add('hidden');
  document.getElementById('view-dashboard').classList.remove('hidden');
  var profileText = currentUser.name || '';
  if (currentUser.role === 'Student' && currentUser.room) profileText = currentUser.name + ' (ห้อง ' + currentUser.room + ')';
  document.getElementById('txt-user-profile').innerText = profileText;
  document.getElementById('view-admin').classList.add('hidden');
  document.getElementById('view-teacher').classList.add('hidden');
  var viewStudent = document.getElementById('view-student');
  if (viewStudent) viewStudent.classList.add('hidden');
  var viewExamRoom = document.getElementById('view-exam-room');
  if (viewExamRoom) viewExamRoom.classList.add('hidden');
  
  if (currentUser.role === 'Admin') {
    document.getElementById('view-admin').classList.remove('hidden');
    loadAdminTeachersList(); loadAdminSubjects(); loadAdminExamAssignments(); loadAdminReport();
    loadActivityLog();
    loadAdminAllExams();
    if (activityLogInterval) clearInterval(activityLogInterval);
    activityLogInterval = setInterval(function () { if (!document.hidden) loadActivityLog(); }, 60000);
  } else if (currentUser.role === 'Teacher') {
    document.getElementById('view-teacher').classList.remove('hidden');
    loadTeacherDashboard();
  } else if (currentUser.role === 'Student') {
    if (viewStudent) viewStudent.classList.remove('hidden');
    loadStudentExamsTable();
  }
}

// ==========================================
// 2. ระบบ ADMIN (จัดการรายวิชา และควบคุมข้อสอบ)
// ==========================================
var globalAdminTeachersList = [];

function loadAdminTeachersList() {
  google.script.run
    .withSuccessHandler(function(teachers) {
      var uniqueTeachers = [];
      var seen = {};
      (teachers || []).forEach(function(t) {
        var key = String(t.id || t.empId || '').trim().toUpperCase();
        if (key && !seen[key]) {
          seen[key] = true;
          uniqueTeachers.push(t);
        }
      });
      globalAdminTeachersList = uniqueTeachers;
      populateAdminTeacherSelect(globalAdminTeachersList);
      if (typeof globalAdminSubjectsList !== 'undefined' && globalAdminSubjectsList.length > 0) {
        filterAdminSubjects();
      }
    })
    .withFailureHandler(function(err) {
      console.warn('โหลดรายชื่อครูไม่สำเร็จ:', err);
    })
    .adminGetTeachersList(currentUser ? currentUser.token : '');
}

function populateAdminTeacherSelect(teachers, selectedVal) {
  var select = document.getElementById('adm-sub-teacher');
  if (!select) return;
  var currentVal = selectedVal !== undefined ? selectedVal : select.value;
  var html = '<option value="">-- เลือกครูผู้สอน --</option>';
  var seen = {};
  (teachers || []).forEach(function(t) {
    var key = String(t.id || t.empId || '').trim().toUpperCase();
    if (key && !seen[key]) {
      seen[key] = true;
      var isSel = (t.id === currentVal || t.empId === currentVal) ? 'selected' : '';
      html += `<option value="${t.id}" ${isSel}>[${t.id}] ${t.name}</option>`;
    }
  });
  select.innerHTML = html;
  if (currentVal && seen[currentVal.toUpperCase()]) select.value = currentVal;
}

function filterAdminTeacherSelect(query) {
  var q = (query || '').toString().trim().toLowerCase();
  var select = document.getElementById('adm-sub-teacher');
  if (!q) {
    populateAdminTeacherSelect(globalAdminTeachersList);
    if (select) select.value = '';
    return;
  }
  var filtered = globalAdminTeachersList.filter(function(t) {
    var id = String(t.id || t.empId || '').toLowerCase();
    var name = String(t.name || '').toLowerCase();
    var fName = String(t.fName || '').toLowerCase();
    var lName = String(t.lName || '').toLowerCase();
    return id.includes(q) || name.includes(q) || fName.includes(q) || lName.includes(q);
  });
  
  populateAdminTeacherSelect(filtered);
  
  if (select && filtered.length > 0) {
    var exact = filtered.find(function(t) { 
      return String(t.id || t.empId || '').toLowerCase() === q; 
    });
    if (exact) {
      select.value = exact.id;
    } else {
      select.value = filtered[0].id;
    }
  }
}

function clearAdminTeacherSearch() {
  var inp = document.getElementById('adm-sub-teacher-search');
  if (inp) inp.value = '';
  populateAdminTeacherSelect(globalAdminTeachersList);
  var select = document.getElementById('adm-sub-teacher');
  if (select) select.value = '';
}

function onAdminTeacherSelectChange(val) {
  var searchInp = document.getElementById('adm-sub-teacher-search');
  if (!searchInp) return;
  if (!val) {
    searchInp.value = '';
    return;
  }
  var found = globalAdminTeachersList.find(function(t) { return t.id === val || t.empId === val; });
  if (found) {
    searchInp.value = `[${found.id}] ${found.name}`;
  }
}

function adminSaveSubjectAction() {
  var oldId = document.getElementById('adm-sub-old-id').value;
  var newId = document.getElementById('adm-sub-id').value.trim();
  var name = document.getElementById('adm-sub-name').value.trim();
  var rooms = document.getElementById('adm-sub-rooms').value.trim();
  var teacherId = document.getElementById('adm-sub-teacher').value;
  if (!newId || !name || !rooms || !teacherId) return Swal.fire('เตือน', 'กรุณากรอกข้อมูลให้ครบถ้วน', 'warning');
  Swal.fire({ title: 'กำลังบันทึก...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
  google.script.run.withSuccessHandler(function(res) {
    if (res.success) { Swal.fire('สำเร็จ', res.message, 'success'); resetAdminSubjectForm(); loadAdminSubjects(); }
    else { Swal.fire('ข้อผิดพลาด', res.message, 'error'); }
  }).adminSaveSubject(currentUser ? currentUser.token : '', oldId, newId, name, rooms, teacherId);
}

function editAdminSubjectClick(id, name, rooms, teacherId) {
  document.getElementById('adm-sub-old-id').value = id;
  document.getElementById('adm-sub-id').value = id;
  document.getElementById('adm-sub-name').value = name;
  document.getElementById('adm-sub-rooms').value = rooms;
  
  populateAdminTeacherSelect(globalAdminTeachersList, teacherId);
  document.getElementById('adm-sub-teacher').value = teacherId;
  
  var searchInp = document.getElementById('adm-sub-teacher-search');
  var found = globalAdminTeachersList.find(function(t) { return t.id === teacherId || t.empId === teacherId; });
  if (searchInp) {
    searchInp.value = found ? `[${found.id}] ${found.name}` : teacherId;
  }
  
  document.getElementById('title-add-subject').innerText = 'แก้ไขรายวิชา';
  document.getElementById('btn-save-subject').innerText = 'อัปเดต';
  document.getElementById('btn-save-subject').classList.replace('btn-primary', 'btn-warning');
  document.getElementById('btn-cancel-subject').classList.remove('hidden');
}

function resetAdminSubjectForm() {
  document.getElementById('adm-sub-old-id').value = '';
  document.getElementById('adm-sub-id').value = '';
  document.getElementById('adm-sub-name').value = '';
  document.getElementById('adm-sub-rooms').value = '';
  document.getElementById('adm-sub-teacher').value = '';
  
  var searchInp = document.getElementById('adm-sub-teacher-search');
  if (searchInp) searchInp.value = '';
  populateAdminTeacherSelect(globalAdminTeachersList);
  
  document.getElementById('title-add-subject').innerText = 'จัดการรายวิชาส่วนกลาง';
  document.getElementById('btn-save-subject').innerText = 'บันทึกข้อมูล';
  document.getElementById('btn-save-subject').classList.replace('btn-warning', 'btn-primary');
  document.getElementById('btn-cancel-subject').classList.add('hidden');
}

function adminTriggerSyncStudents() {
  Swal.fire({
    title: 'กำลังซิงค์ฐานข้อมูลนักเรียน...',
    html: 'กำลังดึงข้อมูลนักเรียนจากฐานข้อมูลหลักและอัปเดตลงในฐานข้อมูล Students...',
    allowOutsideClick: false,
    didOpen: function() {
      Swal.showLoading();
    }
  });

  google.script.run
    .withSuccessHandler(function(res) {
      if (res && res.success) {
        Swal.fire({
          icon: 'success',
          title: 'ซิงค์ข้อมูลสำเร็จ!',
          text: res.message,
          confirmButtonText: 'ตกลง'
        });
      } else {
        Swal.fire('ข้อผิดพลาด', (res && res.message) ? res.message : 'ไม่สามารถซิงค์ข้อมูลได้', 'error');
      }
    })
    .withFailureHandler(function(err) {
      Swal.fire('ข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .syncStudentsMasterToLocal(currentUser ? currentUser.token : '');
}

function adminTriggerSyncTeachers() {
  Swal.fire({
    title: 'ยืนยันการซิงค์ข้อมูลครูผู้สอน?',
    text: 'ระบบจะดึงรายชื่อ รหัสพนักงาน และรหัสผ่านล่าสุดจากฐานข้อมูลบุคลากรหลัก (Master DB) มาอัปเดตลงระบบสอบ',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'ซิงค์ข้อมูลทันที',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#10b981'
  }).then(function(result) {
    if (result.isConfirmed) {
      Swal.fire({
        title: 'กำลังซิงค์ฐานข้อมูลครูผู้สอน...',
        html: 'กำลังดึงข้อมูลครูและรหัสผ่านจากฐานข้อมูลหลักและอัปเดตลงในฐานข้อมูล Teachers...',
        allowOutsideClick: false,
        didOpen: function() {
          Swal.showLoading();
        }
      });

      google.script.run
        .withSuccessHandler(function(res) {
          if (res && res.success) {
            Swal.fire({
              icon: 'success',
              title: 'ซิงค์ข้อมูลสำเร็จ!',
              text: res.message,
              confirmButtonText: 'ตกลง'
            });
            if (typeof loadAdminSubjects === 'function') loadAdminSubjects();
          } else {
            Swal.fire('ข้อผิดพลาด', (res && res.message) ? res.message : 'ไม่สามารถซิงค์ข้อมูลได้', 'error');
          }
        })
        .withFailureHandler(function(err) {
          Swal.fire('ข้อผิดพลาด', err.message || err.toString(), 'error');
        })
        .syncTeachersMasterToLocal(currentUser ? currentUser.token : '');
    }
  });
}

function deleteAdminSubjectClick(id) {
  Swal.fire({ title: 'ยืนยันการลบ?', icon: 'warning', showCancelButton: true }).then((res) => {
    if (res.isConfirmed) {
      Swal.fire({ title: 'กำลังลบ...', didOpen: () => Swal.showLoading() });
      google.script.run.withSuccessHandler((r) => {
        if (r.success) { Swal.fire('สำเร็จ', r.message, 'success'); loadAdminSubjects(); }
        else { Swal.fire('เตือน', r.message, 'error'); }
      }).adminDeleteSubject(currentUser ? currentUser.token : '', id);
    }
  });
}

function loadAdminSubjects() {
  google.script.run
    .withSuccessHandler(function(data) {
      globalAdminSubjectsList = data || [];
      filterAdminSubjects();
    })
    .withFailureHandler(function(err) {
      console.warn('โหลดรายวิชา Admin ไม่สำเร็จ:', err);
    })
    .adminGetSubjectsForList(currentUser ? currentUser.token : '');
}

function filterAdminSubjects() {
  var searchInp = document.getElementById('admin-search-subject');
  var q = searchInp ? searchInp.value.trim().toLowerCase() : '';
  
  if (!q) {
    renderAdminSubjectsTable(globalAdminSubjectsList);
    return;
  }

  var tMap = {};
  (globalAdminTeachersList || []).forEach(function(t) {
    var nameLower = String(t.name || '').toLowerCase();
    tMap[t.id] = nameLower;
    if (t.empId) tMap[t.empId] = nameLower;
  });
  
  var filtered = globalAdminSubjectsList.filter(function(r) {
    var id = String(r.id || '').toLowerCase();
    var name = String(r.name || '').toLowerCase();
    var rooms = String(r.rooms || '').toLowerCase();
    var tch = String(r.teacherId || '').toLowerCase();
    var tchName = tMap[r.teacherId] || '';
    return id.includes(q) || name.includes(q) || rooms.includes(q) || tch.includes(q) || tchName.includes(q);
  });
  
  renderAdminSubjectsTable(filtered);
}

function renderAdminSubjectsTable(data) {
  var countEl = document.getElementById('admin-subjects-count');
  if (countEl) countEl.innerText = (data ? data.length : 0) + ' วิชา';

  var tMap = {};
  (globalAdminTeachersList || []).forEach(function(t) {
    tMap[t.id] = t.name;
    if (t.empId) tMap[t.empId] = t.name;
  });

  var html = '';
  (data || []).forEach(r => {
    var tchName = tMap[r.teacherId] || '';
    var teacherDisplay = tchName ? `${escapeHtml(r.teacherId)} <span class="text-secondary small fw-normal">(${escapeHtml(tchName)})</span>` : escapeHtml(r.teacherId);
    html += `<tr>
      <td><span class="badge bg-primary bg-opacity-10 text-primary fw-bold px-2 py-1 border border-primary-subtle">${escapeHtml(r.id)}</span></td>
      <td class="fw-semibold text-dark">${escapeHtml(r.name)}</td>
      <td><span class="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1">${escapeHtml(r.rooms)}</span></td>
      <td><span class="badge bg-light text-dark border text-wrap text-start"><i class="bi bi-person-fill text-muted"></i> ${teacherDisplay}</span></td>
      <td class="text-center">
        <button class="btn btn-sm btn-outline-primary me-1" title="แก้ไขวิชานี้" data-id="${escapeHtml(r.id)}" data-name="${escapeHtml(r.name)}" data-rooms="${escapeHtml(r.rooms)}" data-tch="${escapeHtml(r.teacherId)}" onclick="editAdminSubjectClick(this.getAttribute('data-id'), this.getAttribute('data-name'), this.getAttribute('data-rooms'), this.getAttribute('data-tch'))"><i class="bi bi-pencil-square"></i></button>
        <button class="btn btn-sm btn-outline-danger" title="ลบวิชานี้" data-id="${escapeHtml(r.id)}" onclick="deleteAdminSubjectClick(this.getAttribute('data-id'))"><i class="bi bi-trash3-fill"></i></button>
      </td>
    </tr>`;
  });
  document.getElementById('tbl-admin-subjects').innerHTML = html || '<tr><td colspan="5" class="text-center text-muted py-4"><i class="bi bi-search fs-4 d-block mb-2 text-secondary opacity-50"></i>ไม่พบข้อมูลรายวิชา</td></tr>';
}

function loadAdminExamAssignments() {
  google.script.run
    .withSuccessHandler(function(data) {
      globalAdminAssignmentsList = data || [];
      filterAdminExamAssignments();
    })
    .withFailureHandler(function(err) {
      console.warn('โหลดการมอบหมายข้อสอบไม่สำเร็จ:', err);
    })
    .adminGetExamAssignments(currentUser ? currentUser.token : '');
}

function filterAdminExamAssignments() {
  var searchInp = document.getElementById('admin-search-assignment');
  var q = searchInp ? searchInp.value.trim().toLowerCase() : '';

  if (!q) {
    renderAdminAssignmentsTable(globalAdminAssignmentsList);
    return;
  }

  var filtered = globalAdminAssignmentsList.filter(function(r) {
    var subj = String(r.subjId || '').toLowerCase();
    var exam = String(r.examName || '').toLowerCase();
    var tch = String(r.teacherName || '').toLowerCase();
    var rooms = String(r.rooms || '').toLowerCase();
    var pin = String(r.examPin || '').toLowerCase();
    return subj.includes(q) || exam.includes(q) || tch.includes(q) || rooms.includes(q) || pin.includes(q);
  });

  renderAdminAssignmentsTable(filtered);
}

function renderAdminAssignmentsTable(data) {
  var countEl = document.getElementById('admin-assignments-count');
  if (countEl) countEl.innerText = (data ? data.length : 0) + ' ชุด';

  var html = '';
  (data || []).forEach(r => {
    var safeExamId = String(r.examId || '').replace(/'/g, "\\'");
    var btn = r.isLocked
      ? `<button class="btn btn-sm btn-secondary px-3 shadow-sm rounded-pill fw-semibold" onclick="toggleExamLock('${safeExamId}', false)"><i class="bi bi-unlock-fill"></i> ปลดล็อค</button>`
      : `<button class="btn btn-sm btn-danger px-3 shadow-sm rounded-pill fw-semibold" onclick="toggleExamLock('${safeExamId}', true)"><i class="bi bi-lock-fill"></i> ล็อค</button>`;
    var overlapBadge = r.hasRoomOverlap ? ' <span class="badge bg-warning text-dark border border-warning-subtle ms-1" title="มีข้อสอบอื่นในรหัสวิชาเดียวกันเปิดสอบห้องเดียวกัน"><i class="bi bi-exclamation-triangle-fill"></i> ห้องสอบซ้ำ</span>' : '';
    html += `<tr>
      <td><span class="badge bg-primary bg-opacity-10 text-primary fw-bold px-2 py-1 border border-primary-subtle">${escapeHtml(r.subjectCode || r.subjId)}</span></td>
      <td class="fw-semibold text-dark">${escapeHtml(r.examName)}</td>
      <td><span class="badge bg-light text-dark border"><i class="bi bi-person-badge"></i> ${escapeHtml(r.teacherName)}</span></td>
      <td><span class="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1">${escapeHtml(r.rooms)}</span>${overlapBadge}</td>
      <td class="text-center"><span class="badge bg-warning text-dark fs-6 px-3 shadow-sm border border-warning-subtle fw-bold">${escapeHtml(r.examPin || '-')}</span></td>
      <td class="text-center">${btn}</td>
    </tr>`;
  });
  document.getElementById('tbl-admin-assignments').innerHTML = html || '<tr><td colspan="6" class="text-center text-muted py-4"><i class="bi bi-search fs-4 d-block mb-2 text-secondary opacity-50"></i>ไม่พบข้อสอบที่ตรงกับการค้นหา</td></tr>';
}

function toggleExamLock(examId, lockState) {
  Swal.fire({ title: 'กำลังบันทึก...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
  google.script.run.withSuccessHandler((res) => {
    if (res.success) {
      Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, timer: 1500, showConfirmButton: false });
      loadAdminExamAssignments(); loadActivityLog();
    } else { Swal.fire('ข้อผิดพลาด', res.message, 'error'); }
  }).adminToggleExamLock(currentUser ? currentUser.token : '', examId, lockState);
}

// ==========================================
// 3. ระบบ ADMIN (รายงานคะแนน และ ลบข้อมูล)
// ==========================================
function loadAdminReport() {
  document.getElementById('tbl-admin-report').innerHTML = '<tr><td colspan="7" class="text-center">กำลังโหลด...</td></tr>';
  google.script.run
    .withSuccessHandler(function(data) {
      globalAdminReportData = (data && data.report) ? data.report : [];
      var selSubj = document.getElementById('admin-filter-subj');
      if (selSubj && data && data.subjects) {
        selSubj.innerHTML = '<option value="ALL">ทุกวิชา</option>';
        data.subjects.forEach(s => { if (s) selSubj.innerHTML += `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`; });
      }
      var selRoom = document.getElementById('admin-filter-room');
      if (selRoom && data && data.rooms) {
        selRoom.innerHTML = '<option value="ALL">ทุกห้อง</option>';
        data.rooms.forEach(r => { if (r) selRoom.innerHTML += `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`; });
      }
      renderAdminReportTable(globalAdminReportData);
    })
    .withFailureHandler(function(err) {
      var tbl = document.getElementById('tbl-admin-report');
      if (tbl) tbl.innerHTML = '<tr><td colspan="7" class="text-center text-danger"><i class="bi bi-exclamation-triangle-fill me-1"></i>โหลดรายงานไม่สำเร็จ</td></tr>';
      console.warn('โหลดรายงาน Admin ไม่สำเร็จ:', err);
    })
    .getAdminReportData(currentUser ? currentUser.token : '');
}

function getFilteredAdminReportData() {
  var fSubj = document.getElementById('admin-filter-subj').value;
  var fRoom = document.getElementById('admin-filter-room').value;
  var searchEl = document.getElementById('admin-search-student');
  var q = (searchEl && searchEl.value ? searchEl.value : '').trim().toLowerCase();
  return globalAdminReportData.filter(function(r) {
    if (fSubj !== 'ALL' && r.subjName !== fSubj) return false;
    if (fRoom !== 'ALL' && r.room !== fRoom) return false;
    if (q) {
      var sid = String(r.stuId || '').toLowerCase();
      var nm = String(r.name || '').toLowerCase();
      if (sid.indexOf(q) === -1 && nm.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function filterAdminReport() {
  renderAdminReportTable(getFilteredAdminReportData());
}

function renderAdminReportTable(list) {
  var html = '';
  list.sort((a, b) => {
    if (a.room !== b.room) return (a.room || '').localeCompare(b.room || '');
    return (parseInt(a.no) || 0) - (parseInt(b.no) || 0);
  }).forEach(r => {
    var violBadge = (r.violations && r.violations > 0)
      ? `<span class="badge ms-1" style="background:#dc2626; color:#ffffff;" title="พบการออกนอกหน้าจอ/ฝ่าฝืนระหว่างสอบ">ฝ่าฝืน ${r.violations}</span>`
      : '';
    var deleteBtn = `<button class="btn btn-sm btn-danger py-0 px-2" data-stuid="${escapeHtml(r.stuId)}" data-examid="${escapeHtml(r.examId)}" data-subj="${escapeHtml(r.subjName)}" onclick="deleteSingleScore(this.getAttribute('data-stuid'), this.getAttribute('data-examid'), this.getAttribute('data-subj'))" title="ลบคะแนนเพื่อให้ทำใหม่"><i class="bi bi-trash-fill"></i></button>`;
    html += `<tr><td>${escapeHtml(r.no||'-')}</td><td>${escapeHtml(r.stuId)}</td><td>${escapeHtml(r.name)}${violBadge}</td><td><span class="badge bg-info text-dark">${escapeHtml(r.room)}</span></td>
    <td>${escapeHtml(r.subjName)}</td><td class="text-center fw-bold text-primary">${r.score}</td><td class="text-center">${deleteBtn}</td></tr>`;
  });
  document.getElementById('tbl-admin-report').innerHTML = html || '<tr><td colspan="7" class="text-center">ไม่พบข้อมูล</td></tr>';
}

function deleteSingleScore(stuId, examId, subjName) {
  Swal.fire({
    title: 'ยืนยันการลบคะแนน?', text: 'นักเรียนจะสามารถเข้าทำข้อสอบชุดนี้ได้ใหม่อีกครั้ง ยืนยันหรือไม่?',
    icon: 'warning', showCancelButton: true, confirmButtonColor: '#dc3545',
    confirmButtonText: 'ใช่, ลบเลย', cancelButtonText: 'ยกเลิก'
  }).then((res) => {
    if (res.isConfirmed) {
      Swal.fire({ title: 'กำลังลบ...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
      var payload = JSON.stringify([{ stuId: stuId, examId: examId, subjName: subjName }]);
      google.script.run
        .withSuccessHandler(r => {
          if (r.success) { Swal.fire('สำเร็จ', r.message, 'success'); loadAdminReport(); }
          else { Swal.fire('ข้อผิดพลาด', r.message, 'error'); }
        })
        .withFailureHandler(err => { Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error'); })
        .adminBulkDeleteScores(currentUser ? currentUser.token : '', payload);
    }
  });
}

function sanitizeExcelCell(val) {
  if (val === null || val === undefined) return '';
  var s = String(val);
  if (/^[=+\-@]/.test(s)) return "'" + s;
  return val;
}

function exportAdminToExcel() {
  if (globalAdminReportData.length === 0) return Swal.fire('เตือน', 'ไม่มีข้อมูล', 'warning');
  var rows = [['เลขที่', 'รหัส', 'ชื่อ-สกุล', 'ห้อง', 'วิชา', 'คะแนน', 'การฝ่าฝืน', 'วันที่สอบ']];
  var filtered = getFilteredAdminReportData();
  filtered.sort((a, b) => {
    if (a.room !== b.room) return (a.room||'').localeCompare(b.room||'');
    return (parseInt(a.no)||0) - (parseInt(b.no)||0);
  }).forEach(r => rows.push([
    sanitizeExcelCell(r.no), sanitizeExcelCell(r.stuId), sanitizeExcelCell(r.name),
    sanitizeExcelCell(r.room), sanitizeExcelCell(r.subjName), r.score, r.violations || 0, sanitizeExcelCell(r.date || '-')
  ]));
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Report');
  XLSX.writeFile(wb, 'Report_Admin.xlsx');
}

function printAdminReportToPDF() {
  if (globalAdminReportData.length === 0) return Swal.fire('เตือน', 'ไม่มีข้อมูล', 'warning');
  var win = window.open('', '', 'height=800,width=1000');
  if (!win) return Swal.fire('เบราว์เซอร์บล็อกหน้าต่างพิมพ์', 'กรุณาอนุญาต Popup สำหรับเว็บไซต์นี้แล้วลองใหม่อีกครั้ง', 'warning');
  win.document.write('<html><head><title>Print PDF</title><style>body{font-family:"Sarabun",sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #ddd;padding:8px;}</style></head><body>');
  win.document.write('<h2 style="text-align:center;">รายงานคะแนนสอบ (ผู้ดูแลระบบ)</h2>' + document.getElementById('report-table-export').outerHTML + '</body></html>');
  win.document.close(); win.focus();
  setTimeout(() => { win.print(); win.close(); }, 500);
}

function clearAllReportsAction() {
  Swal.fire({
    title: 'ยืนยันการล้างข้อมูล?', text: "คุณต้องการล้างข้อมูลผลสอบ 'ทั้งหมด' ใช่หรือไม่? (การกระทำนี้ไม่สามารถกู้คืนได้!)",
    icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#6c757d',
    confirmButtonText: 'ใช่, ลบข้อมูลทั้งหมด!', cancelButtonText: 'ยกเลิก'
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({ title: 'กำลังลบข้อมูล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      google.script.run.withSuccessHandler(function(res) {
        if (res.success) { Swal.fire('สำเร็จ!', res.message, 'success').then(() => loadAdminReport()); }
        else { Swal.fire('ล้มเหลว', res.message, 'error'); }
      }).adminClearAllReports(currentUser ? currentUser.token : '');
    }
  });
}

function clearRoomReportsAction() {
  var roomName = document.getElementById('admin-clear-room-input').value.trim();
  if (!roomName) return Swal.fire('เตือน', 'กรุณาระบุห้องเรียนที่ต้องการลบ', 'warning');
  Swal.fire({
    title: `ยืนยันการลบห้อง ${roomName}?`, text: 'ข้อมูลผลสอบของห้องนี้จะหายไปจากระบบทั้งหมด!',
    icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', cancelButtonColor: '#6c757d',
    confirmButtonText: 'ยืนยันการลบ', cancelButtonText: 'ยกเลิก'
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({ title: 'กำลังดำเนินการ...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      google.script.run.withSuccessHandler(function(res) {
        if (res.success) {
          document.getElementById('admin-clear-room-input').value = '';
          Swal.fire('สำเร็จ!', res.message, 'success').then(() => loadAdminReport());
        } else { Swal.fire('ล้มเหลว', res.message, 'error'); }
      }).adminClearRoomReports(currentUser ? currentUser.token : '', roomName);
    }
  });
}

// ==========================================
// 3.5 ACTIVITY LOG (ประวัติการใช้งาน)
// ==========================================
let _isLoadingActivityLog = false;
function loadActivityLog() {
  if (typeof document !== 'undefined' && document.hidden) return;
  var el = document.getElementById('tbl-activity-log');
  if (!el || _isLoadingActivityLog) return;
  _isLoadingActivityLog = true;
  google.script.run
    .withSuccessHandler(function(logs) {
      _isLoadingActivityLog = false;
      globalActivityLogData = logs || [];
      renderActivityLog(globalActivityLogData);
      var tsEl = document.getElementById('lbl-log-last-update');
      if (tsEl) tsEl.innerText = 'อัปเดตล่าสุด: ' + new Date().toLocaleTimeString('th-TH');
    })
    .withFailureHandler(function(err) {
      _isLoadingActivityLog = false;
      console.warn('โหลด Activity Log ไม่สำเร็จ:', err);
    })
    .adminGetActivityLog(currentUser ? currentUser.token : '');
}

function renderActivityLog(logs) {
  var el = document.getElementById('tbl-activity-log');
  if (!el) return;
  var filterRole = (document.getElementById('log-filter-role')   || {}).value || 'ALL';
  var filterText = (document.getElementById('log-filter-action') || {}).value || '';
  var query      = filterText.trim().toLowerCase();
  var filtered = logs.filter(function(l) {
    var roleMatch = (filterRole === 'ALL' || l.role === filterRole);
    if (!query) return roleMatch;
    var uidMatch    = String(l.uid || '').toLowerCase().includes(query);
    var nameMatch   = String(l.name || '').toLowerCase().includes(query);
    var actionMatch = String(l.action || '').toLowerCase().includes(query);
    var detailMatch = String(l.detail || '').toLowerCase().includes(query);
    return roleMatch && (uidMatch || nameMatch || actionMatch || detailMatch);
  });
  var roleColors = { 'Admin': 'danger', 'Teacher': 'primary', 'Student': 'success' };
  var html = '';
  filtered.forEach(function(l) {
    var isCheating = l.action && (l.action.indexOf('ทุจริต') !== -1 || l.action.indexOf('ฝ่าฝืน') !== -1);
    var badge = `<span class="badge bg-${roleColors[l.role] || 'secondary'}">${escapeHtml(l.role)}</span>`;
    var actionBadge = isCheating
      ? `<span class="badge bg-danger text-white border border-danger shadow-sm px-2.5 py-1 fw-bold text-nowrap"><i class="bi bi-shield-fill-x me-1"></i>${escapeHtml(l.action)}</span>`
      : `<span class="badge bg-light text-dark border text-nowrap">${escapeHtml(l.action)}</span>`;
    var rowStyle = isCheating
      ? 'background-color: #fff1f2 !important; border-left: 4px solid #ef4444 !important;'
      : '';
    var textClass = isCheating ? 'text-danger' : '';

    html += `<tr style="${rowStyle}">
      <td class="text-muted small text-nowrap">${formatThaiDateTime(l.ts)}</td>
      <td>${badge}</td>
      <td class="fw-bold ${textClass}">${escapeHtml(l.uid)}</td>
      <td class="${isCheating ? 'fw-bold text-danger' : ''}">${escapeHtml(l.name)}</td>
      <td class="text-center">${actionBadge}</td>
      <td class="${isCheating ? 'text-danger fw-semibold small' : 'text-muted small'}">${escapeHtml(l.detail)}</td>
    </tr>`;
  });
  el.innerHTML = html || '<tr><td colspan="6" class="text-center text-muted py-3">ไม่มีประวัติการใช้งาน</td></tr>';
  var countEl = document.getElementById('lbl-log-count');
  if (countEl) countEl.innerText = filtered.length + ' รายการ';
}

function filterActivityLog() { renderActivityLog(globalActivityLogData); }

function clearActivityLogAction() {
  Swal.fire({
    title: 'ยืนยันการล้างประวัติ?', text: 'ประวัติการใช้งานทั้งหมดจะถูกลบออกจากระบบ',
    icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33',
    confirmButtonText: 'ล้างเลย', cancelButtonText: 'ยกเลิก'
  }).then(res => {
    if (res.isConfirmed) {
      google.script.run.withSuccessHandler(function(r) {
        if (r.success) { Swal.fire('สำเร็จ', r.message, 'success'); loadActivityLog(); }
        else { Swal.fire('ผิดพลาด', r.message, 'error'); }
      }).adminClearActivityLog(currentUser ? currentUser.token : '');
    }
  });
}

function cleanExpiredLogsAction() {
  Swal.fire({
    title: 'ลบประวัติที่เกิน 6 เดือน?',
    html: '<div class="text-secondary small text-start"><p class="mb-2">ระบบจะค้นหาและลบประวัติการใช้งานที่ถูกบันทึกไว้นานกว่า 6 เดือนออกจากฐานข้อมูล เพื่อรักษาประสิทธิภาพและความรวดเร็วของระบบ</p><div class="alert alert-info py-2 mb-0 small"><i class="bi bi-info-circle me-1"></i>ระบบมีการตั้งเวลาลบอัตโนมัติในเบื้องหลังทุกวันอยู่แล้ว คุณสามารถกดปุ่มนี้เพื่อสั่งลบด้วยตนเองทันทีได้เช่นกัน</div></div>',
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#4f46e5',
    confirmButtonText: '<i class="bi bi-trash3 me-1"></i>ดำเนินการตรวจสอบและลบ',
    cancelButtonText: 'ยกเลิก'
  }).then(function(res) {
    if (res.isConfirmed) {
      Swal.fire({ title: 'กำลังตรวจสอบและล้างประวัติ...', didOpen: function() { Swal.showLoading(); }, allowOutsideClick: false });
      google.script.run.withSuccessHandler(function(r) {
        if (r.success) {
          Swal.fire({
            icon: 'success',
            title: 'สำเร็จ',
            text: r.message,
            confirmButtonColor: '#4f46e5'
          });
          loadActivityLog();
        } else {
          Swal.fire('ผิดพลาด', r.message, 'error');
        }
      }).adminCleanExpiredActivityLogs(currentUser ? currentUser.token : '');
    }
  });
}

// ==========================================
// 4. TEACHER FUNCTIONS (ระบบครูผู้สอน)
// ==========================================
function loadTeacherDashboard() {
  assignModalInstance = new bootstrap.Modal(document.getElementById('modal-assign-exam'));
  google.script.run
    .withSuccessHandler(function(subjects) {
      teacherAllowedSubjects = subjects || [];
      var select = document.getElementById('modal-tch-subject');
      if (select) {
        select.innerHTML = '<option value="">-- เลือกวิชา --</option>';
        teacherAllowedSubjects.forEach(sub => select.innerHTML += `<option value="${escapeHtml(sub.id)}">${escapeHtml(sub.id)} - ${escapeHtml(sub.name)}</option>`);
      }
    })
    .withFailureHandler(function(err) {
      console.warn('โหลดรายวิชาไม่สำเร็จ:', err);
    })
    .teacherGetAllowedSubjects(currentUser ? currentUser.token : '', currentUser.uid);
  loadTeacherExamsTable();
  loadTeacherReport();
}

function loadTeacherExamsTable() {
  var tbody = document.getElementById('tbl-teacher-exams');
  if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="text-center"><div class="spinner-border spinner-border-sm text-primary me-2"></div>กำลังโหลดคลังข้อสอบ...</td></tr>';
  google.script.run
    .withSuccessHandler(function(exams) {
      localExamBankStore = exams;
      var html = '';
      exams.forEach(function(e) {
        var infoBadge = e.assignedRooms && e.assignedRooms.length > 0 && e.subjectId
          ? `<span class="badge bg-primary">${escapeHtml(e.subjectId)} | ${escapeHtml(e.assignedRooms.join(', '))}</span>`
          : `<span class="badge bg-secondary">ในคลังส่วนตัว</span>`;
        var lockBadge = e.isLocked ? `<span class="badge bg-danger ms-1"><i class="bi bi-lock-fill"></i> ล็อค</span>` : '';
        var typeStr = `<div><span class="badge bg-info text-dark">${escapeHtml(e.type || 'สอบ')}</span></div><div class="small text-muted">${escapeHtml(e.timeLimit || 0)} นาที</div>`;
        var actionBtns = '';
        if (e.isLocked) {
          actionBtns = `<button class="btn btn-sm btn-secondary" disabled><i class="bi bi-lock-fill"></i> ล็อค</button>`;
        } else {
          var safeExamId = String(e.examId || '').replace(/'/g, "\\'");
          var unassignBtn = (e.assignedRooms && e.assignedRooms.length > 0 && e.subjectId)
            ? `<button class="btn btn-outline-warning" onclick="unassignTeacherExam('${safeExamId}')" title="ยกเลิกการมอบหมาย"><i class="bi bi-x-circle-fill"></i></button>`
            : '';
          actionBtns = `<div class="btn-group btn-group-sm">
            <button class="btn btn-outline-success" onclick="openAssignModal('${safeExamId}')" title="มอบหมายห้องสอบ"><i class="bi bi-person-check-fill"></i></button>
            ${unassignBtn}
            <button class="btn btn-outline-primary" onclick="editExamAction('${safeExamId}')" title="แก้ไขข้อสอบ"><i class="bi bi-pencil-square"></i></button>
            <button class="btn btn-outline-info text-dark" onclick="backupTeacherExam('${safeExamId}')" title="สำรองข้อมูลระบบ (.json)"><i class="bi bi-database-down"></i></button>
            <button class="btn btn-outline-success" onclick="exportTeacherExamToExcel('${safeExamId}')" title="ส่งออกเป็น Excel (.xlsx)"><i class="bi bi-file-earmark-excel"></i></button>
            <button class="btn btn-outline-danger" onclick="deleteTeacherExam('${safeExamId}')" title="ลบ"><i class="bi bi-trash3-fill"></i></button>
          </div>`;
        }
        var hoverExamItems = escapeHtml(JSON.stringify([
          'รหัสชุดข้อสอบ: ' + (e.examId || '-'),
          'รายวิชา: ' + (e.subjectId || 'ในคลังส่วนตัว'),
          'ห้องที่เปิดสอบ: ' + (e.assignedRooms && e.assignedRooms.length ? e.assignedRooms.join(', ') : '-'),
          'ประเภท: ' + (e.type || 'สอบ') + ' | เวลา ' + (e.timeLimit || 0) + ' นาที',
          'จำนวนข้อ: ' + (e.totalQ || 0) + ' ข้อ'
        ]));
        html += `<tr>
          <td data-hover-title="${escapeHtml(e.examName)}" data-hover-items="${hoverExamItems}" style="cursor:help;"><div class="fw-bold text-primary">${escapeHtml(e.examName)}</div><div class="small text-muted">${escapeHtml(e.examId)}</div>${lockBadge}</td>
          <td>${infoBadge}</td><td class="text-center">${typeStr}</td>
          <td class="text-center">${escapeHtml(e.totalQ)}</td><td class="text-center text-nowrap">${actionBtns}</td>
        </tr>`;
      });
      if (tbody) tbody.innerHTML = html || '<tr><td colspan="5" class="text-center">ยังไม่มีชุดข้อสอบในคลัง</td></tr>';
    })
    .withFailureHandler(function(err) {
      if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="text-center text-danger"><i class="bi bi-exclamation-triangle-fill me-1"></i>โหลดคลังข้อสอบไม่สำเร็จ กรุณารีเฟรชหน้า</td></tr>';
    })
    .getTeacherExams(currentUser ? currentUser.token : '', currentUser.uid);
}

function openCreateExamModal() {
  document.getElementById('form-exam-id').value = '';
  document.getElementById('form-exam-name').value = '';
  document.getElementById('form-exam-term').value = '1/2569';
  document.getElementById('form-exam-time').value = '60';
  document.getElementById('questions-container').innerHTML = '';
  document.getElementById('examModalTitle').innerHTML = '<i class="bi bi-plus-circle"></i> สร้างชุดข้อสอบใหม่';
  var selectSubj = document.getElementById('form-subject-id');
  selectSubj.innerHTML = '<option value="">-- เลือกวิชา --</option>';
  teacherAllowedSubjects.forEach(sub => selectSubj.innerHTML += `<option value="${escapeHtml(sub.id)}">${escapeHtml(sub.id)} - ${escapeHtml(sub.name)}</option>`);
  selectSubj.value = '';
  var roomsContainer = document.getElementById('form-exam-rooms-container');
  if (roomsContainer) roomsContainer.innerHTML = '<span class="text-muted small">กรุณาเลือกวิชาก่อน...</span>';
  var pinEl = document.getElementById('form-exam-pin');
  if (pinEl) pinEl.value = '';
  addNewQuestionField();
  _examFormDirty = false;
  bindExamFormDirtyTracker();
  checkTeacherExamDraft();
  if (!examFormModalInstance) examFormModalInstance = new bootstrap.Modal(document.getElementById('examFormModal'), { focus: false, backdrop: 'static' });
  examFormModalInstance.show();
}

function handleFormSubjectChange() {
  var subId = document.getElementById('form-subject-id').value;
  var container = document.getElementById('form-exam-rooms-container');
  if (!container) return;
  container.innerHTML = '';
  var target = teacherAllowedSubjects.find(s => s.id === subId);
  if (target && target.rooms.length > 0) {
    target.rooms.forEach(room => {
      container.innerHTML += `<div class="form-check form-check-inline my-1"><input class="form-check-input form-room-cb" type="checkbox" value="${escapeHtml(room)}" id="form-cb-${escapeHtml(room)}"><label class="form-check-label" for="form-cb-${escapeHtml(room)}">ห้อง ${escapeHtml(room)}</label></div>`;
    });
  } else { container.innerHTML = '<span class="text-danger small">วิชานี้ยังไม่มีการระบุห้องจากแอดมิน</span>'; }
}

/**
 * สร้าง HTML แถบเครื่องมือจัดรูปแบบข้อความ (ตัวหนา, ตัวเอียง, ขีดเส้นใต้, ขีดฆ่า, ไฮไลต์, สีตัวอักษร, สูตรคณิต)
 * @returns {string} HTML แถบเครื่องมือ
 */
function renderTextFormattingToolbar() {
  return `<div class="d-flex align-items-center flex-wrap gap-1 p-1 mb-1 border-bottom bg-white rounded text-formatting-toolbar" style="font-size:0.8rem;">
    <div class="btn-group btn-group-sm me-1">
      <button type="button" class="btn btn-sm btn-light border py-0 px-2" onclick="applyTextFormat(this, 'undo')" title="เลิกทำ (Undo - Ctrl+Z)"><i class="bi bi-arrow-counterclockwise"></i></button>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2" onclick="applyTextFormat(this, 'redo')" title="ทำซ้ำ (Redo - Ctrl+Y)"><i class="bi bi-arrow-clockwise"></i></button>
    </div>

    <div class="btn-group btn-group-sm">
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 fw-bold" onclick="applyTextFormat(this, 'bold')" title="ตัวหนา (Ctrl+B)"><b>B</b></button>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 fst-italic" onclick="applyTextFormat(this, 'italic')" title="ตัวเอียง (Ctrl+I)"><i>I</i></button>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 text-decoration-underline" onclick="applyTextFormat(this, 'underline')" title="ขีดเส้นใต้ (Ctrl+U)"><u>U</u></button>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 text-decoration-line-through" onclick="applyTextFormat(this, 'strike')" title="ขีดฆ่า">S</button>
    </div>
    
    <div class="btn-group btn-group-sm ms-1">
      <button type="button" class="btn btn-sm btn-light border py-0 px-2" onclick="applyTextFormat(this, 'highlight')" title="เน้นข้อความ (ปากกาไฮไลต์สีเหลือง)">
        <span class="px-1 rounded" style="background-color: #fef08a; color: #854d0e; font-weight: 700; font-size: 0.78rem;">H</span>
      </button>

      <div class="dropdown d-inline-block">
        <button class="btn btn-sm btn-light border py-0 px-2 dropdown-toggle d-flex align-items-center gap-1" type="button" data-bs-toggle="dropdown" aria-expanded="false" title="เลือกสีข้อความ">
          <i class="bi bi-palette-fill text-danger"></i> <span class="small d-none d-sm-inline">สี</span>
        </button>
        <div class="dropdown-menu p-2 shadow-sm" style="min-width: 170px; z-index: 1050;">
          <div class="small fw-bold text-muted mb-1 px-1">เลือกสีตัวอักษร:</div>
          <div class="d-flex flex-wrap gap-1 px-1 mb-2">
            <button type="button" class="btn btn-sm rounded-circle p-0 border shadow-xs" style="width:24px;height:24px;background:#ef4444;" onclick="applyTextFormat(this, 'color', '#ef4444')" title="สีแดง"></button>
            <button type="button" class="btn btn-sm rounded-circle p-0 border shadow-xs" style="width:24px;height:24px;background:#2563eb;" onclick="applyTextFormat(this, 'color', '#2563eb')" title="สีน้ำเงิน"></button>
            <button type="button" class="btn btn-sm rounded-circle p-0 border shadow-xs" style="width:24px;height:24px;background:#10b981;" onclick="applyTextFormat(this, 'color', '#10b981')" title="สีเขียว"></button>
            <button type="button" class="btn btn-sm rounded-circle p-0 border shadow-xs" style="width:24px;height:24px;background:#f97316;" onclick="applyTextFormat(this, 'color', '#f97316')" title="สีส้ม"></button>
            <button type="button" class="btn btn-sm rounded-circle p-0 border shadow-xs" style="width:24px;height:24px;background:#8b5cf6;" onclick="applyTextFormat(this, 'color', '#8b5cf6')" title="สีม่วง"></button>
            <button type="button" class="btn btn-sm rounded-circle p-0 border shadow-xs" style="width:24px;height:24px;background:#0f172a;" onclick="applyTextFormat(this, 'color', '#0f172a')" title="สีดำ"></button>
          </div>
          <div class="border-top pt-2 px-1 d-flex align-items-center justify-content-between gap-2">
            <span class="small text-secondary text-nowrap">กำหนดสีเอง:</span>
            <input type="color" class="form-control form-control-color border-0 p-0" value="#4f46e5" style="width:28px;height:24px;cursor:pointer;" onchange="applyTextFormat(this, 'color', this.value)">
          </div>
        </div>
      </div>
    </div>

    <div class="btn-group btn-group-sm ms-1">
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 small" onclick="applyTextFormat(this, 'sup')" title="ตัวยก (เช่น x²)">X<sup>2</sup></button>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 small" onclick="applyTextFormat(this, 'sub')" title="ตัวห้อย (เช่น H₂O)">X<sub>2</sub></button>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 fw-semibold text-primary font-monospace" onclick="applyTextFormat(this, 'math')" title="แทรกสูตรคณิตศาสตร์ ($...$)">$x$</button>
    </div>
  </div>`;
}

// ==========================================
// [UPDATED] ฟังก์ชันสำหรับสร้างฟอร์มหัวข้อคำถาม (เพิ่มช่องกรอกลิงก์)
// ==========================================
function addNewQuestionField(data) {
  const container = document.getElementById('questions-container');
  const qIndex = container.children.length;
  const qId = 'q_' + qIndex + '_' + new Date().getTime();
  const qText = data && data.question && data.question !== 'undefined' && data.question !== 'null' ? data.question : '';
  const qImgRaw = data ? data.q_image : '';
  const qImg = isValidMediaUrl(qImgRaw) ? String(qImgRaw).trim() : '';
  let qType = data ? (data.type || 'objective') : 'objective';
  if (qType === 'subjective') qType = 'essay';
  const qScore = data ? (data.score !== undefined ? data.score : 1) : 1;
  
  const qDiv = document.createElement('div');
  qDiv.id = qId;
  qDiv.className = 'card mb-3 border-secondary-subtle question-item-node shadow-sm';
  qDiv.setAttribute('data-qtype', qType);
  
  let correctIndices = [];
  if (data && data.correct !== undefined) {
    if (Array.isArray(data.correct)) {
      correctIndices = data.correct.map(function(v) { return parseInt(v); });
    } else if (!isNaN(parseInt(data.correct))) {
      correctIndices = [parseInt(data.correct)];
    }
  } else if (!data) {
    correctIndices = [0];
  }

  const passageText = (data && data.passage) ? data.passage : '';
  const tfItems = (data && qType === 'truefalse' && data.tfItems && Array.isArray(data.tfItems)) ? data.tfItems : [];
  const hasMultiTF = tfItems.length > 0;
  const isTrueCorrect = (data && qType === 'truefalse' && !hasMultiTF && (data.correct === true || String(data.correct).toLowerCase() === 'true'));
  const isFalseCorrect = (data && qType === 'truefalse' && !hasMultiTF && (data.correct === false || String(data.correct).toLowerCase() === 'false'));
  const fillBlankVal = (data && qType === 'fillinblank') ? (data.correct || '') : '';
  const clozeVal = (data && qType === 'cloze' && data.blanks) ? data.blanks.join(', ') : '';
  
  let html = `
    <div class="card-header bg-secondary-subtle d-flex justify-content-between align-items-center py-2">
      <div class="d-flex align-items-center gap-2">
        <div class="drag-handle text-muted" title="คลิกลากสลับตำแหน่งข้อสอบ (Drag & Drop)" style="cursor: grab; user-select: none;">
          <i class="bi bi-grip-vertical fs-5"></i>
        </div>
        <span class="fw-bold text-dark text-title-index">ข้อที่ ${qIndex + 1}</span>
      </div>
      <div class="d-flex gap-2 align-items-center">
        <div class="btn-group btn-group-sm me-1" role="group">
          <button type="button" class="btn btn-outline-secondary py-0 px-2" onclick="moveQuestionCard(this, 'up')" title="เลื่อนขึ้น"><i class="bi bi-chevron-up"></i></button>
          <button type="button" class="btn btn-outline-secondary py-0 px-2" onclick="moveQuestionCard(this, 'down')" title="เลื่อนลง"><i class="bi bi-chevron-down"></i></button>
        </div>
        <div class="input-group input-group-sm score-input-wrapper ${qType==='section_header'?'hidden':''}" style="width: 130px;">
          <span class="input-group-text bg-warning text-dark fw-bold" style="cursor: pointer;" onclick="const inp=this.nextElementSibling; if(inp){ inp.focus(); inp.select(); }" title="คลิกเพื่อกรอกคะแนน">คะแนน</span>
          <input type="text" inputmode="decimal" class="form-control form-q-score text-center fw-bold" value="${qType==='section_header'?0:formatScore(qScore)}" placeholder="1" onclick="this.select()" onfocus="this.select()" oninput="this.value = this.value.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1'); updateExamTotalScoreLive();">
        </div>
        <select class="form-select form-select-sm select-qtype-switch" style="width:140px;" onchange="switchQuestionTypeUI(this)">
          <option value="section_header" ${qType==='section_header'?'selected':''}>หัวข้อตอน (Section Header)</option>
          <option value="objective" ${qType==='objective'?'selected':''}>ปรนัย (เลือกตอบ)</option>
          <option value="essay" ${qType==='essay'?'selected':''}>อัตนัย (เขียนบรรยาย)</option>
          <option value="truefalse" ${qType==='truefalse'?'selected':''}>ถูก/ผิด (True/False)</option>
          <option value="fillinblank" ${qType==='fillinblank'?'selected':''}>เติมคำ (Fill in Blank)</option>
          <option value="cloze" ${qType==='cloze'?'selected':''}>Cloze Test</option>
          <option value="matching" ${qType==='matching'?'selected':''}>จับคู่ (Matching)</option>
          <option value="ordering" ${qType==='ordering'?'selected':''}>เรียงลำดับ (Ordering)</option>
          <option value="shortanswer" ${qType==='shortanswer'?'selected':''}>คำตอบสั้น (Short Answer)</option>
          <option value="reading" ${qType==='reading'?'selected':''}>อ่านบทความแล้วตอบ</option>
          <option value="listening" ${qType==='listening'?'selected':''}>ฟังเสียงแล้วตอบ</option>
          <option value="imagebased" ${qType==='imagebased'?'selected':''}>ดูภาพแล้วตอบ</option>
          <option value="categorization" ${qType==='categorization'?'selected':''}>จัดกลุ่ม (Categorization)</option>
          <option value="inlinecloze" ${qType==='inlinecloze'?'selected':''}>เลือกคำเติมในประโยค (Inline Choices)</option>
          <option value="hotspot" ${qType==='hotspot'?'selected':''}>ชี้จุดบนภาพ (Image Hotspot)</option>
          <option value="errorident" ${qType==='errorident'?'selected':''}>หาคำผิด (Error Identification)</option>
          <option value="matrixgrid" ${qType==='matrixgrid'?'selected':''}>ตารางความสัมพันธ์ (Matrix Grid)</option>
        </select>
        <button type="button" class="btn btn-outline-primary btn-sm btn-save-qbank ${qType==='section_header'?'hidden':''}" onclick="saveIndividualQuestionToBank(this)" title="บันทึกเข้าคลังข้อสอบ"><i class="bi bi-folder-plus"></i></button>
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="deleteQuestionCard(this)"><i class="bi bi-trash"></i></button>
      </div>
    </div>
    <div class="card-body bg-white">
      <div class="mb-2">
        <label class="form-label small fw-bold question-text-label">${qType==='section_header'?'คำชี้แจงหัวข้อตอน <span class="text-muted fw-normal small">(ระบุชื่อตอน เช่น ตอนที่ 1: ข้อสอบแบบเลือกตอบ)</span>':'โจทย์คำถาม <span class="text-muted fw-normal small">(รองรับ Markdown และสูตรคณิต <code>$x^2$</code> หรือ <code>$$\\frac{a}{b}$$</code>)</span>'}</label>
        <ul class="nav nav-tabs mb-1" style="font-size:0.82rem;">
          <li class="nav-item"><a class="nav-link active py-1 px-3 tab-write-btn" href="#" onclick="switchQTab(this,'write'); return false;"> พิมพ์</a></li>
          <li class="nav-item"><a class="nav-link py-1 px-3 tab-preview-btn" href="#" onclick="switchQTab(this,'preview'); return false;"> ดูตัวอย่าง</a></li>
        </ul>
        <div class="border rounded p-2 mb-2 bg-light panel-textarea-wrapper">
          ${renderTextFormattingToolbar()}
          <textarea class="form-control form-q-text panel-write-area border-0 bg-light" rows="2" placeholder="พิมพ์โจทย์คำถามตรงนี้... (รองรับ Markdown, LaTeX และสูตรคณิต)" oninput="updateQPreview(this); recordTextareaInputState(this);" onkeydown="handleFormatShortcut(event, this)" style="resize:vertical; focus:none; outline:none; box-shadow:none;">${escapeHtml(qText)}</textarea>
          <div class="panel-preview-area text-dark math-content p-1" style="display:none; min-height:50px;"></div>
        </div>
      </div>
      
      <div class="mb-3 bg-light p-2 rounded border border-light media-upload-wrapper">
        <label class="form-label small fw-bold text-secondary"><i class="bi bi-link-45deg text-primary fs-5"></i> แนบไฟล์ หรือ วางลิงก์สื่อ (ภาพ/เสียง/วิดีโอ/YouTube)</label>
        <div class="input-group input-group-sm">
          <span class="input-group-text bg-white" title="อัปโหลดจากเครื่อง"><i class="bi bi-upload text-muted"></i></span>
          <input type="file" class="form-control form-q-image-file" accept="image/\x2a,audio/\x2a,video/\x2a" style="max-width: 180px;" onchange="uploadQuestionMedia(this, 'q')">
          <span class="input-group-text bg-white border-start-0 border-end-0 text-muted">หรือ</span>
          <input type="text" class="form-control form-q-image" placeholder="วางลิงก์ URL สื่อตรงนี้..." value="${escapeHtml(qImg)}" oninput="previewMediaUrl(this, 'q')">
          <button type="button" class="btn btn-outline-danger" onclick="clearQuestionMedia(this, 'q')" title="ลบสื่อประกอบโจทย์"><i class="bi bi-trash"></i></button>
        </div>
        <div class="mt-2 q-image-preview" onclick="handlePreviewHotspotClick(this, event)" style="cursor: crosshair;">${renderMedia(qImg, '150px')}</div>
      </div>

      <!-- READING PASSAGE -->
      <div class="section-wrapper section-reading-passage-wrapper mb-2 ${qType==='reading'?'':'hidden'}">
        <div class="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-1">
          <label class="form-label small fw-bold text-success mb-0"><i class="bi bi-book-half me-1"></i> บทความ (Passage) สำหรับให้นักเรียนอ่านประกอบ</label>
          <div class="d-flex align-items-center gap-1">
            <ul class="nav nav-tabs border-0" style="font-size:0.82rem;">
              <li class="nav-item"><a class="nav-link active py-0.5 px-2.5 tab-passage-write-btn" href="#" onclick="switchPassageTab(this,'write'); return false;"> พิมพ์</a></li>
              <li class="nav-item"><a class="nav-link py-0.5 px-2.5 tab-passage-prev-btn" href="#" onclick="switchPassageTab(this,'preview'); return false;"> ดูตัวอย่าง</a></li>
            </ul>
            <button type="button" class="btn btn-sm btn-outline-success py-0 px-2 rounded-pill fw-semibold ms-2" onclick="copyPassageFromPreviousQ(this)">
              <i class="bi bi-copy me-1"></i> ดึงบทความจากข้อก่อนหน้า
            </button>
          </div>
        </div>
        <div class="border rounded p-2 mb-1 bg-light panel-textarea-wrapper">
          ${renderTextFormattingToolbar()}
          <textarea class="form-control form-q-passage panel-write-area border-0 bg-light" rows="4" placeholder="พิมพ์หรือวางบทความตรงนี้... (หากข้อนี้ใช้บทความเดียวกับข้อก่อนหน้า สามารถกดปุ่ม 'ดึงบทความจากข้อก่อนหน้า' ได้ทันที)" oninput="updatePassagePreview(this); recordTextareaInputState(this);" onkeydown="handleFormatShortcut(event, this)" style="resize:vertical; focus:none; outline:none; box-shadow:none;">${escapeHtml(passageText)}</textarea>
          <div class="passage-preview-area text-dark math-content p-3 bg-white rounded border mt-1 shadow-xs passage-rendered-text" style="display:none; min-height:80px; font-size:0.95rem; line-height:1.8;"></div>
        </div>
        <div class="form-text text-muted small mt-1"><i class="bi bi-info-circle me-1"></i> บทความนี้จะผูกติดกับข้อนี้เสมอ แม้ระบบจะสุ่มสลับข้อสอบ และนักเรียนจะมีปุ่ม <b>"ย่อ/พับเก็บ"</b> เพื่อความสะดวกในการทำข้อสอบ</div>
      </div>

      <!-- OBJECTIVE / STANDARD CHOICES -->
      <div class="section-wrapper section-choices-wrapper mb-2 ${['objective','reading','listening','imagebased'].indexOf(qType)!==-1?'':'hidden'}">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <label class="form-label small fw-bold text-success mb-0">ตัวเลือกคำตอบ และ สื่อประกอบ (ติ๊ก  หน้าคำตอบที่ถูกต้อง)</label>
          <span class="badge bg-light text-secondary border small"><i class="bi bi-info-circle"></i> ติ๊กถูกได้มากกว่า 1 ข้อสำหรับข้อที่มีหลายคำตอบ (เฉลี่ยคะแนนตามสัดส่วน)</span>
        </div>
        <div class="row g-2">
          ${(function() {
            let optsHtml = '';
            for (let i = 0; i < 4; i++) {
              let cText = data && data.options && data.options[i] && data.options[i] !== 'undefined' && data.options[i] !== 'null' ? data.options[i] : '';
              let cImgRaw = data && data.opt_images && data.opt_images[i] ? data.opt_images[i] : '';
              let cImg = isValidMediaUrl(cImgRaw) ? String(cImgRaw).trim() : '';
              let checked = (correctIndices.indexOf(i) !== -1) ? 'checked' : '';
              optsHtml += `<div class="col-md-6 mb-2 choice-box-container">
                  <div class="input-group input-group-sm mb-1">
                    <div class="input-group-text bg-light" title="ทำเครื่องหมายหากตัวเลือกนี้เป็นคำตอบที่ถูกต้อง"><input class="form-check-input check-correct-choice radio-correct-choice" type="checkbox" name="correct_for_${qId}" value="${i}" ${checked} style="cursor:pointer; transform:scale(1.15);"></div>
                    <input type="text" class="form-control form-choice-text" placeholder="พิมพ์ตัวเลือกที่ ${i+1} (รองรับ $สูตรคณิต$)" value="${escapeHtml(cText)}" oninput="updateChoiceMathPreview(this)">
                    <button type="button" class="btn btn-outline-secondary px-2" title="เครื่องมือแทรกสูตรคณิตศาสตร์ในตัวเลือก (LaTeX)" onclick="openChoiceMathModal(this)"><span class="fw-bold font-monospace text-primary"><i>f</i>(x)</span></button>
                  </div>
                  <div class="choice-math-preview math-content small text-dark px-2 py-1 bg-white border border-info border-opacity-50 rounded mb-1 shadow-xs" style="${cText && (cText.includes('$') || cText.includes('\\\\') || cText.includes('^') || cText.includes('_') || cText.includes('{')) ? '' : 'display:none;'} min-height: 24px;">${cText ? renderMathMarkdown(cText) : ''}</div>
                  <div class="input-group input-group-sm">
                    <span class="input-group-text bg-white px-2" title="อัปโหลด"><i class="bi bi-upload text-muted"></i></span>
                    <input type="file" class="form-control form-choice-image-file px-1" accept="image/\x2a" style="max-width: 85px;" onchange="uploadQuestionMedia(this, 'c')">
                    <input type="text" class="form-control form-choice-image" placeholder="หรือวางลิงก์สื่อ" value="${escapeHtml(cImg)}" oninput="previewMediaUrl(this, 'c')">
                    <button type="button" class="btn btn-outline-danger" onclick="clearQuestionMedia(this, 'c')" title="ลบสื่อประจำตัวเลือก"><i class="bi bi-trash"></i></button>
                  </div>
                  <div class="mt-1 c-image-preview mb-2">${renderMedia(cImg, '80px')}</div>
                </div>`;
            }
            return optsHtml;
          })()}
        </div>
      </div>

      <!-- TRUE / FALSE -->
      <div class="section-wrapper section-truefalse-wrapper mb-2 ${qType==='truefalse'?'':'hidden'}">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <label class="form-label small fw-bold text-success mb-0">กำหนดคำตอบที่ถูกต้อง</label>
          <div class="form-check form-switch mb-0">
            <input class="form-check-input check-tf-multi-switch" type="checkbox" id="tf_multi_${qId}" onchange="toggleTFMultiMode(this)" ${hasMultiTF ? 'checked' : ''}>
            <label class="form-check-label small fw-bold text-primary" for="tf_multi_${qId}">
              <i class="bi bi-list-check"></i> ชุดข้อความย่อยหลายข้อ (เฉลี่ยคะแนนตามสัดส่วน)
            </label>
          </div>
        </div>

        <!-- โหมดข้อความเดี่ยว -->
        <div class="tf-single-box ${hasMultiTF ? 'hidden' : ''}">
          <div class="d-flex gap-4">
            <div class="form-check">
              <input class="form-check-input radio-tf-correct" type="radio" name="tf_correct_for_${qId}" id="tf_t_${qId}" value="true" ${isTrueCorrect?'checked':''}>
              <label class="form-check-label fw-bold text-success" for="tf_t_${qId}"> ถูก (True)</label>
            </div>
            <div class="form-check">
              <input class="form-check-input radio-tf-correct" type="radio" name="tf_correct_for_${qId}" id="tf_f_${qId}" value="false" ${isFalseCorrect?'checked':''}>
              <label class="form-check-label fw-bold text-danger" for="tf_f_${qId}">ผิด (False)</label>
            </div>
          </div>
        </div>

        <!-- โหมดชุดข้อความย่อยหลายข้อ -->
        <div class="tf-multi-box ${hasMultiTF ? '' : 'hidden'}">
          <div class="small text-muted mb-2">
            <i class="bi bi-info-circle"></i> ระบุข้อความย่อยแต่ละข้อ และเลือกว่าข้อนั้น ถูก หรือ ผิด (คะแนนจะถูกเฉลี่ยตามจำนวนข้อที่นักเรียนตอบถูก)
          </div>
          <div class="form-tf-statements-container d-flex flex-column gap-2 mb-2">
            ${(function() {
              if (!hasMultiTF) return '';
              let sHtml = '';
              tfItems.forEach(function(item, sIdx) {
                let sText = item.text || '';
                let sTrue = (item.correct === true || String(item.correct).toLowerCase() === 'true');
                let sFalse = (item.correct === false || String(item.correct).toLowerCase() === 'false');
                sHtml += `
                  <div class="p-2 border rounded bg-light form-tf-statement-row d-flex align-items-center gap-2 mb-2">
                    <span class="small fw-bold text-secondary form-tf-stmt-idx" style="min-width: 25px;">${sIdx + 1}.</span>
                    <input type="text" class="form-control form-control-sm form-tf-stmt-text" placeholder="พิมพ์ข้อความที่ต้องพิจารณา..." value="${sText.replace(/"/g, '&quot;')}">
                    <div class="d-flex gap-2 flex-shrink-0 ms-2">
                      <div class="form-check form-check-inline mb-0">
                        <input class="form-check-input form-tf-stmt-radio" type="radio" name="tf_stmt_${qId}_${sIdx}" value="true" ${sTrue ? 'checked' : ''}>
                        <label class="form-check-label small fw-bold text-success">ถูก</label>
                      </div>
                      <div class="form-check form-check-inline mb-0">
                        <input class="form-check-input form-tf-stmt-radio" type="radio" name="tf_stmt_${qId}_${sIdx}" value="false" ${sFalse ? 'checked' : ''}>
                        <label class="form-check-label small fw-bold text-danger">ผิด</label>
                      </div>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" onclick="this.closest('.form-tf-statement-row').remove(); reIndexTFStatements(this.closest('.section-truefalse-wrapper'));" title="ลบข้อความนี้">
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>`;
              });
              return sHtml;
            })()}
          </div>
          <button type="button" class="btn btn-sm btn-outline-success" onclick="addTFStatementRow(this)">
            <i class="bi bi-plus-circle"></i> เพิ่มข้อความย่อย
          </button>
        </div>
      </div>

      <!-- CATEGORIZATION -->
      <div class="section-wrapper section-categorization-wrapper mb-2 ${qType==='categorization'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">การตั้งค่าการจัดกลุ่ม (แยกหมวดหมู่)</label>
        <div class="mb-2">
          <span class="small text-muted mb-1 d-block">1. พิมพ์ชื่อหมวดหมู่ทั้งหมด (แยกด้วยเครื่องหมายจุลภาค , เช่น: สัตว์บก, สัตว์น้ำ)</span>
          <input type="text" class="form-control form-control-sm form-cat-categories" placeholder="สัตว์บก, สัตว์น้ำ" value="${(data && data.categories) ? escapeHtml(data.categories.join(', ')) : 'สัตว์บก, สัตว์น้ำ'}" oninput="updateCatDropdowns(this)">
        </div>
        <span class="small text-muted mb-1 d-block">2. ระบุรายการคำศัพท์และจับคู่หมวดหมู่</span>
        <div class="form-cat-items-container row g-2">`;
  
  let catItems = (data && qType === 'categorization' && data.items) ? data.items : [{text:'',category:''},{text:'',category:''}];
  catItems.forEach(function(item, i) {
    let itemText = item.text || '';
    let itemCat = item.category || '';
    let cats = (data && data.categories) ? data.categories : ["สัตว์บก", "สัตว์น้ำ"];
    html += `
          <div class="col-md-6 form-cat-item-pair border p-2 rounded bg-light position-relative">
            <button type="button" class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-1 py-0 px-1 fs-6" onclick="this.closest('.form-cat-item-pair').remove();"><i class="bi bi-x"></i></button>
            <div class="input-group input-group-sm mb-1" style="padding-right: 20px;">
              <span class="input-group-text bg-white px-2">คำศัพท์</span>
              <input type="text" class="form-control form-cat-item-text" placeholder="คำศัพท์..." value="${escapeHtml(itemText)}">
            </div>
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-light">หมวดหมู่</span>
              <select class="form-select form-cat-item-category">
                <option value="">-- เลือกหมวดหมู่ --</option>
                ${cats.map(function(c) { return `<option value="${escapeHtml(c)}" ${c===itemCat?'selected':''}>${escapeHtml(c)}</option>`; }).join('')}
              </select>
            </div>
          </div>`;
  });
  
  html += `
        </div>
        <button type="button" class="btn btn-sm btn-outline-primary mt-2" onclick="addCategorizationItem(this)"><i class="bi bi-plus-circle"></i> เพิ่มรายการคำศัพท์</button>
      </div>

      <!-- INLINE DROPDOWN CLOZE -->
      <div class="section-wrapper section-inlinecloze-wrapper mb-2 ${qType==='inlinecloze'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">คำตอบเลือกเติมคำในประโยค (Dropdown inline)</label>
        <div class="form-text text-muted small mb-2"><i class="bi bi-info-circle"></i> ใส่เครื่องหมาย <code>_[[1]]_</code>, <code>_[[2]]_</code> หรือ <code>_[[3]]_</code> ในข้อความโจทย์เพื่อระบุจุดที่มี Dropdown</div>
        <div class="form-ic-groups-container row g-2">`;
  
  let icDropdowns = (data && qType === 'inlinecloze' && data.dropdowns) ? data.dropdowns : [[]];
  let icCorrects = (data && qType === 'inlinecloze' && data.correct) ? data.correct : [];
  icDropdowns.forEach(function(dropOpts, c) {
    let dropCorrect = icCorrects[c] !== undefined ? icCorrects[c] : -1;
    let optsStr = dropOpts.join(', ');
    html += `
          <div class="col-md-4 form-ic-group border p-2 rounded bg-light position-relative" data-ic-idx="${c}">
            <button type="button" class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-1 py-0 px-1" onclick="removeInlineClozeGroup(this)"><i class="bi bi-x"></i></button>
            <div class="fw-bold small text-primary mb-1 form-ic-title">Dropdown ช่องที่ ${c+1}</div>
            <div class="mb-1" style="padding-right: 20px;">
              <label class="small text-muted mb-0">ตัวเลือก (แยกด้วยจุลภาค ,)</label>
              <input type="text" class="form-control form-control-sm form-ic-options" placeholder="ตัวเลือก 1, ตัวเลือก 2, ตัวเลือก 3" value="${escapeHtml(optsStr)}" oninput="updateIcDropdowns(this)">
            </div>
            <div>
              <label class="small text-muted mb-0">เฉลยตัวเลือกที่ถูกต้อง</label>
              <select class="form-select form-select-sm form-ic-correct">
                <option value="">-- เลือกข้อที่ถูก --</option>
                ${dropOpts.map(function(opt, idx) { return `<option value="${idx}" ${idx===dropCorrect?'selected':''}>${escapeHtml(opt)}</option>`; }).join('')}
              </select>
            </div>
          </div>`;
  });
  
  html += `
        </div>
        <button type="button" class="btn btn-sm btn-outline-primary mt-2" onclick="addInlineClozeGroup(this)"><i class="bi bi-plus-circle"></i> เพิ่มช่องเติมคำ (Dropdown)</button>
      </div>

      <!-- IMAGE HOTSPOT -->
      <div class="section-wrapper section-hotspot-wrapper mb-2 ${qType==='hotspot'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">กำหนดจุดเป้าหมายบนภาพ (สามารถเพิ่มจุดเป้าหมายได้หลายจุด)</label>
        <div class="alert alert-info py-1 mb-2 small"><i class="bi bi-info-circle"></i> กรุณาแนบลิงก์รูปภาพในส่วนแนบไฟล์ด้านบนก่อน จากนั้นกดปุ่ม "เพิ่มจุดเป้าหมาย" เลือกติ๊กจุดที่ต้องการเฉลย แล้วคลิกบนรูปภาพ Preview ด้านบนเพื่อบันทึกพิกัด</div>
        <div class="form-hs-targets-container mb-2">`;
  
  let hotspotsList = [];
  if (data && qType === 'hotspot') {
    if (data.hotspots) {
      hotspotsList = data.hotspots;
    } else if (data.target_x !== undefined && data.target_y !== undefined) {
      hotspotsList = [{ x: data.target_x, y: data.target_y, tolerance: data.tolerance || 8 }];
    }
  }
  if (hotspotsList.length === 0) hotspotsList = [{ x: '', y: '', tolerance: 8 }];
  
  hotspotsList.forEach(function(hs, idx) {
    let xVal = hs.x !== undefined ? hs.x : '';
    let yVal = hs.y !== undefined ? hs.y : '';
    let tolVal = hs.tolerance !== undefined ? hs.tolerance : 8;
    html += `
          <div class="form-hs-target-row row g-1 align-items-center mb-1 border-bottom pb-1 position-relative" data-target-idx="${idx}">
            <div class="col-1 text-center">
              <input type="radio" name="hs_active_target_${qId}" class="form-check-input hs-active-radio" ${idx===0?'checked':''} style="cursor:pointer;" title="เลือกจุดนี้เพื่อปักพิกัด">
            </div>
            <div class="col-3">
              <span class="small fw-bold hs-target-title">จุดที่ ${idx+1}</span>
            </div>
            <div class="col-2">
              <input type="number" class="form-control form-control-sm form-hs-x text-center fw-bold" value="${xVal}" placeholder="X" readonly>
            </div>
            <div class="col-2">
              <input type="number" class="form-control form-control-sm form-hs-y text-center fw-bold" value="${yVal}" placeholder="Y" readonly>
            </div>
            <div class="col-2">
              <input type="number" class="form-control form-control-sm form-hs-tolerance text-center fw-bold" value="${tolVal}" title="ขอบเขตยอมรับ (%)">
            </div>
            <div class="col-2 text-end">
              <button type="button" class="btn btn-sm btn-outline-danger px-2 py-0" onclick="removeHotspotTarget(this)"><i class="bi bi-trash"></i></button>
            </div>
          </div>`;
  });
  
  html += `
        </div>
        <button type="button" class="btn btn-sm btn-outline-primary" onclick="addHotspotTarget(this)"><i class="bi bi-plus-circle"></i> เพิ่มจุดเป้าหมาย</button>
      </div>

      <!-- ERROR IDENTIFICATION -->
      <div class="section-wrapper section-errorident-wrapper mb-2 ${qType==='errorident'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">คำเลือกสำหรับโจทย์หาคำผิด (Error Identification)</label>
        <div class="row g-2">`;
  
  for (let eIdx = 0; eIdx < 4; eIdx++) {
    let eVal = (data && qType === 'errorident' && data.options && data.options[eIdx]) ? data.options[eIdx] : '';
    let labelLetter = String.fromCharCode(65 + eIdx); // A, B, C, D
    html += `
          <div class="col-md-6">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-light fw-bold">${labelLetter}</span>
              <input type="text" class="form-control form-ei-option" placeholder="พิมพ์คำ/วลีข้อ ${labelLetter}" value="${escapeHtml(eVal)}">
            </div>
          </div>`;
  }
  let correctEI = (data && qType === 'errorident' && data.correct !== undefined) ? parseInt(data.correct) : 0;
  
  html += `
        </div>
        <div class="mt-2" style="max-width: 250px;">
          <label class="small fw-bold text-success">เฉลยตัวเลือกที่ผิด (คำตอบที่ถูกต้อง)</label>
          <select class="form-select form-select-sm form-ei-correct">
            <option value="0" ${correctEI===0?'selected':''}>A</option>
            <option value="1" ${correctEI===1?'selected':''}>B</option>
            <option value="2" ${correctEI===2?'selected':''}>C</option>
            <option value="3" ${correctEI===3?'selected':''}>D</option>
          </select>
        </div>
      </div>

      <!-- MATRIX GRID -->
      <div class="section-wrapper section-matrixgrid-wrapper mb-2 ${qType==='matrixgrid'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">การตั้งค่าตารางความสัมพันธ์ (Matrix Grid - แถว/คอลัมน์ เพิ่มได้)</label>
        <div class="row g-2 mb-2">
          <!-- Rows -->
          <div class="col-md-6 border-end">
            <span class="small fw-bold text-primary mb-1 d-block">ข้อความฝั่งแถวแนวนอน (Rows)</span>
            <div class="form-matrix-rows-list mb-1">`;
  
  let mRows = (data && data.rows) ? data.rows : ["แถว 1", "แถว 2"];
  mRows.forEach(function(rVal, rIdx) {
    html += `<div class="input-group input-group-sm mb-1">
      <input type="text" class="form-control form-matrix-row" placeholder="แถวที่ ${rIdx+1}" value="${escapeHtml(rVal)}" oninput="regenerateMatrixGridTable(this.closest('.question-item-node'))">
      <button type="button" class="btn btn-outline-danger" onclick="this.closest('.input-group').remove(); regenerateMatrixGridTable(this.closest('.question-item-node'));"><i class="bi bi-trash"></i></button>
    </div>`;
  });
  
  html += `
            </div>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="addMatrixRow(this)"><i class="bi bi-plus"></i> เพิ่มแถว</button>
          </div>
          <!-- Columns -->
          <div class="col-md-6 ps-md-3">
            <span class="small fw-bold text-primary mb-1 d-block">หัวข้อแกนตั้ง (Columns)</span>
            <div class="form-matrix-cols-list mb-1">`;
  
  let mCols = (data && data.columns) ? data.columns : ["คุณสมบัติ 1", "คุณสมบัติ 2"];
  mCols.forEach(function(cVal, cIdx) {
    html += `<div class="input-group input-group-sm mb-1">
      <input type="text" class="form-control form-matrix-col" placeholder="คอลัมน์ที่ ${cIdx+1}" value="${escapeHtml(cVal)}" oninput="regenerateMatrixGridTable(this.closest('.question-item-node'))">
      <button type="button" class="btn btn-outline-danger" onclick="this.closest('.input-group').remove(); regenerateMatrixGridTable(this.closest('.question-item-node'));"><i class="bi bi-trash"></i></button>
    </div>`;
  });
  
  html += `
            </div>
            <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" onclick="addMatrixCol(this)"><i class="bi bi-plus"></i> เพิ่มคอลัมน์</button>
          </div>
        </div>
        <div class="mt-2">
          <span class="small fw-bold text-success">เฉลยความสัมพันธ์ (ติ๊กเครื่องหมายถูกเพื่อตั้งเฉลยตาราง)</span>
          <div class="form-matrix-grid-table-container mt-1">
            <table class="table table-bordered table-sm text-center mb-0" style="max-width: 450px;">
               <thead>
                  <tr class="bg-light">
                     <th></th>
                     ${mCols.map(function(c) { return `<th class="small">${escapeHtml(c)}</th>`; }).join('')}
                  </tr>
               </thead>
               <tbody>
                  ${mRows.map(function(rVal, r) {
                    return `<tr>
                       <td class="fw-bold small text-start ps-2">${escapeHtml(rVal)}</td>
                       ${mCols.map(function(cVal, c) {
                         let checked = (data && qType === 'matrixgrid' && data.correct && data.correct[r] && data.correct[r][c] === true) ? 'checked' : '';
                         return `<td><input type="checkbox" class="form-matrix-grid-cb" data-row="${r}" data-col="${c}" ${checked} style="transform:scale(1.2);"></td>`;
                       }).join('')}
                    </tr>`;
                  }).join('')}
               </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- FILL IN BLANK -->
      <div class="section-wrapper section-fillinblank-wrapper mb-2 ${qType==='fillinblank'?'':'hidden'}">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <label class="form-label small fw-bold text-success mb-0">คำตอบที่ถูกต้อง (พิมพ์สะกดคำให้ตรง)</label>
          <span class="badge bg-light text-secondary border small"><i class="bi bi-info-circle"></i> ใส่หลายคีย์เวิร์ดคั่นด้วยจุลภาค <code>,</code> เพื่อเฉลี่ยคะแนน</span>
        </div>
        <input type="text" class="form-control form-q-fillblank" placeholder="พิมพ์คำตอบสะกดที่นี่... เช่น พระอาทิตย์ หรือใส่หลายคำตอบ เช่น สีแดง, สีเขียว, สีน้ำเงิน" value="${escapeHtml(fillBlankVal)}">
        <div class="form-text text-muted small mt-1">
          <i class="bi bi-info-circle text-primary"></i> หากต้องการให้คะแนนเฉลี่ยตามสัดส่วน (Partial Credit) สามารถใส่คำตอบหรือคีย์เวิร์ดหลายคำคั่นด้วยเครื่องหมายจุลภาค <code>,</code> ระบบจะตรวจว่านักเรียนตอบคำใดบ้างและเฉลี่ยคะแนนให้ตามสัดส่วน
        </div>
      </div>

      <!-- CLOZE TEST -->
      <div class="section-wrapper section-cloze-wrapper mb-2 ${qType==='cloze'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">เฉลยคำตอบในช่องว่าง (แยกด้วยเครื่องหมายจุลภาค , เช่น: แมว, สุนัข)</label>
        <input type="text" class="form-control form-q-clozeblanks" placeholder="เช่น: แมว, สุนัข" value="${escapeHtml(clozeVal)}">
        <div class="form-text text-muted small mt-1"><i class="bi bi-info-circle"></i> กรุณาใส่เครื่องหมาย <code>_[1]_</code> และ <code>_[2]_</code> ในช่องโจทย์คำถามเพื่อระบุตำแหน่งที่จะเป็นช่องเติมคำของนักเรียน</div>
      </div>

      <!-- MATCHING -->
      <div class="section-wrapper section-matching-wrapper mb-2 ${qType==='matching'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">คู่จับคู่ที่ถูกต้อง (ซ้ายจับคู่กับขวาที่เป็นคู่กัน — สามารถใส่ข้อความหรืออัปโหลดรูปภาพได้ทั้งสองฝั่ง และกด เพิ่ม/ลบ แถวได้อิสระ)</label>
        <div class="form-matching-pairs-container row g-2">`;
  
  let matchingPairs = (data && qType === 'matching' && data.pairs) ? data.pairs : [{left:'',right:''},{left:'',right:''}];
  matchingPairs.forEach(function(pair, m) {
    let mLeft = pair.left || '';
    let mRight = pair.right || '';
    html += `
          <div class="col-md-6 form-matching-pair border p-2 rounded bg-light position-relative" data-matching-idx="${m}">
            <button type="button" class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-1 py-0 px-1" onclick="this.closest('.form-matching-pair').remove(); reIndexMatchingTitles(this.closest('.question-item-node'));"><i class="bi bi-x"></i></button>
            <div class="mb-1 fw-bold small text-primary form-matching-title">คู่จับคู่ที่ ${m+1}</div>
            
            <!-- Left Column -->
            <div class="mb-2" style="padding-right: 20px;">
              <label class="small text-muted mb-0">ฝั่งซ้าย (ข้อความ/รูปภาพ)</label>
              <div class="input-group input-group-sm mb-1">
                <span class="input-group-text bg-white px-2" title="อัปโหลดภาพฝั่งซ้าย"><i class="bi bi-upload text-muted"></i></span>
                <input type="file" class="form-control form-matching-left-file" accept="image/\x2a,audio/\x2a,video/\x2a" style="max-width: 90px;" onchange="uploadMatchingMedia(this, 'left')">
                <input type="text" class="form-control form-matching-left" placeholder="ข้อความซ้าย หรือ วางลิงก์ภาพ" value="${escapeHtml(mLeft)}" oninput="var p=this.closest('.form-matching-pair').querySelector('.m-left-preview'); p.innerHTML=isValidMediaUrl(this.value)?renderMedia(this.value,'50px'):'';">
                <button type="button" class="btn btn-outline-danger" onclick="clearQuestionMedia(this, 'matching', 'left')" title="ลบสื่อฝั่งซ้าย"><i class="bi bi-trash"></i></button>
              </div>
              <div class="m-left-preview">${isValidMediaUrl(mLeft) ? renderMedia(mLeft, '50px') : ''}</div>
            </div>

            <!-- Right Column -->
            <div>
              <label class="small text-muted mb-0">ฝั่งขวา (ข้อความ/รูปภาพ)</label>
              <div class="input-group input-group-sm mb-1">
                <span class="input-group-text bg-white px-2" title="อัปโหลดภาพฝั่งขวา"><i class="bi bi-upload text-muted"></i></span>
                <input type="file" class="form-control form-matching-right-file" accept="image/\x2a,audio/\x2a,video/\x2a" style="max-width: 90px;" onchange="uploadMatchingMedia(this, 'right')">
                <input type="text" class="form-control form-matching-right" placeholder="ข้อความขวา หรือ วางลิงก์ภาพ" value="${escapeHtml(mRight)}" oninput="var p=this.closest('.form-matching-pair').querySelector('.m-right-preview'); p.innerHTML=isValidMediaUrl(this.value)?renderMedia(this.value,'50px'):'';">
                <button type="button" class="btn btn-outline-danger" onclick="clearQuestionMedia(this, 'matching', 'right')" title="ลบสื่อฝั่งขวา"><i class="bi bi-trash"></i></button>
              </div>
              <div class="m-right-preview">${isValidMediaUrl(mRight) ? renderMedia(mRight, '50px') : ''}</div>
            </div>
          </div>`;
  });
  
  html += `
        </div>
        <button type="button" class="btn btn-sm btn-outline-primary mt-2" onclick="addMatchingPair(this)"><i class="bi bi-plus-circle"></i> เพิ่มคู่จับคู่</button>
      </div>

      <!-- ORDERING -->
      <div class="section-wrapper section-ordering-wrapper mb-2 ${qType==='ordering'?'':'hidden'}">
        <label class="form-label small fw-bold text-success">ขั้นตอน/รายการที่เรียงลำดับถูกต้อง (เพิ่ม/ลบ แถวได้อิสระ)</label>
        <div class="form-ordering-items-container row g-2">`;
  
  let orderingItems = (data && qType === 'ordering' && data.items) ? data.items : ['ขั้นตอน 1', 'ขั้นตอน 2'];
  orderingItems.forEach(function(oVal, o) {
    html += `
          <div class="col-md-6 form-ordering-row position-relative">
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-light form-ordering-title-index">ลำดับที่ ${o+1}</span>
              <input type="text" class="form-control form-ordering-item" placeholder="ข้อความลำดับ..." value="${escapeHtml(oVal)}">
              <button type="button" class="btn btn-outline-danger" onclick="this.closest('.form-ordering-row').remove(); reIndexOrderingTitles(this.closest('.question-item-node'));"><i class="bi bi-trash"></i></button>
            </div>
          </div>`;
  });
  
  html += `
        </div>
        <button type="button" class="btn btn-sm btn-outline-primary mt-2" onclick="addOrderingItem(this)"><i class="bi bi-plus-circle"></i> เพิ่มขั้นตอน</button>
      </div>

      <!-- ESSAY & SHORT ANSWER -->
      <div class="section-wrapper section-essay-wrapper ${['essay','shortanswer'].indexOf(qType)!==-1?'':'hidden'}">
        <div class="alert alert-warning py-2 mb-0 small">
          <i class="bi bi-info-circle"></i> ข้อสอบประเภทนี้ระบบจะไม่ตรวจให้คะแนนอัตโนมัติ ครูผู้สอนต้องเข้าไปประเมินและให้คะแนนในหน้ารายงานผลสอบเองหลังจากนักเรียนส่งข้อสอบแล้ว
        </div>
      </div>
    </div>`;
  
  qDiv.innerHTML = html;
  container.appendChild(qDiv);
  reIndexQuestionTitles();
  setupQuestionCardDragAndDrop(qDiv);
}

// ==========================================
// [NEW] ฟังก์ชันลากสลับตำแหน่งข้อสอบ (Drag & Drop) และ เลื่อนขึ้น/ลง
// ==========================================
var _draggedQuestionCard = null;

function moveQuestionCard(btn, direction) {
  var card = btn.closest('.question-item-node');
  if (!card) return;
  var container = document.getElementById('questions-container');
  if (!container) return;

  if (direction === 'up') {
    var prev = card.previousElementSibling;
    if (prev && prev.classList.contains('question-item-node')) {
      container.insertBefore(card, prev);
      reIndexQuestionTitles();
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showAppToast('จัดลำดับข้อสอบ', 'สลับข้อสอบขึ้นเรียบร้อยแล้ว', 'info', 1800);
    }
  } else if (direction === 'down') {
    var next = card.nextElementSibling;
    if (next && next.classList.contains('question-item-node')) {
      container.insertBefore(next, card);
      reIndexQuestionTitles();
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showAppToast('จัดลำดับข้อสอบ', 'สลับข้อสอบลงเรียบร้อยแล้ว', 'info', 1800);
    }
  }
}

function setupQuestionCardDragAndDrop(card) {
  if (!card) return;
  card.setAttribute('draggable', 'false');
  var handle = card.querySelector('.drag-handle');
  if (!handle) return;

  handle.addEventListener('mousedown', function() {
    card.setAttribute('draggable', 'true');
  });
  handle.addEventListener('mouseup', function() {
    card.setAttribute('draggable', 'false');
  });

  card.addEventListener('dragstart', function(e) {
    _draggedQuestionCard = card;
    card.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', card.id);
    } catch(err) {}
  });

  card.addEventListener('dragend', function() {
    card.setAttribute('draggable', 'false');
    card.classList.remove('is-dragging');
    document.querySelectorAll('.question-item-node').forEach(function(c) {
      c.classList.remove('drag-over-top', 'drag-over-bottom');
    });
    _draggedQuestionCard = null;
  });

  card.addEventListener('dragover', function(e) {
    if (!_draggedQuestionCard || _draggedQuestionCard === card) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    var rect = card.getBoundingClientRect();
    var midY = rect.top + rect.height / 2;
    if (e.clientY < midY) {
      card.classList.add('drag-over-top');
      card.classList.remove('drag-over-bottom');
    } else {
      card.classList.add('drag-over-bottom');
      card.classList.remove('drag-over-top');
    }
  });

  card.addEventListener('dragleave', function() {
    card.classList.remove('drag-over-top', 'drag-over-bottom');
  });

  card.addEventListener('drop', function(e) {
    e.preventDefault();
    card.classList.remove('drag-over-top', 'drag-over-bottom');
    if (!_draggedQuestionCard || _draggedQuestionCard === card) return;

    var container = document.getElementById('questions-container');
    if (!container) return;
    var rect = card.getBoundingClientRect();
    var midY = rect.top + rect.height / 2;
    if (e.clientY < midY) {
      container.insertBefore(_draggedQuestionCard, card);
    } else {
      container.insertBefore(_draggedQuestionCard, card.nextElementSibling);
    }
    reIndexQuestionTitles();
    showAppToast('จัดลำดับข้อสอบ', 'สลับตำแหน่งข้อสอบเรียบร้อยแล้ว', 'success', 2000);
  });
}

function switchQuestionTypeUI(selectEl) {
  var cardNode = selectEl.closest('.question-item-node');
  var qType = selectEl.value;
  cardNode.setAttribute('data-qtype', qType);
  
  cardNode.querySelectorAll('.section-wrapper').forEach(function(el) { el.classList.add('hidden'); });
  
  if (['objective','reading','listening','imagebased'].indexOf(qType) !== -1) {
    cardNode.querySelector('.section-choices-wrapper').classList.remove('hidden');
    if (qType === 'reading') {
      cardNode.querySelector('.section-reading-passage-wrapper').classList.remove('hidden');
    }
  } else if (qType === 'truefalse') {
    cardNode.querySelector('.section-truefalse-wrapper').classList.remove('hidden');
  } else if (qType === 'fillinblank') {
    cardNode.querySelector('.section-fillinblank-wrapper').classList.remove('hidden');
  } else if (qType === 'cloze') {
    cardNode.querySelector('.section-cloze-wrapper').classList.remove('hidden');
  } else if (qType === 'matching') {
    cardNode.querySelector('.section-matching-wrapper').classList.remove('hidden');
  } else if (qType === 'ordering') {
    cardNode.querySelector('.section-ordering-wrapper').classList.remove('hidden');
  } else if (qType === 'essay' || qType === 'shortanswer') {
    cardNode.querySelector('.section-essay-wrapper').classList.remove('hidden');
  } else if (qType === 'categorization') {
    cardNode.querySelector('.section-categorization-wrapper').classList.remove('hidden');
  } else if (qType === 'inlinecloze') {
    cardNode.querySelector('.section-inlinecloze-wrapper').classList.remove('hidden');
  } else if (qType === 'hotspot') {
    cardNode.querySelector('.section-hotspot-wrapper').classList.remove('hidden');
  } else if (qType === 'errorident') {
    cardNode.querySelector('.section-errorident-wrapper').classList.remove('hidden');
  } else if (qType === 'matrixgrid') {
    cardNode.querySelector('.section-matrixgrid-wrapper').classList.remove('hidden');
  }

  // Toggle visibility of label, score, and QBank button
  const labelEl = cardNode.querySelector('.question-text-label');
  if (labelEl) {
    labelEl.innerHTML = qType === 'section_header' ? 'คำชี้แจงหัวข้อตอน <span class="text-muted fw-normal small">(ระบุชื่อตอน เช่น ตอนที่ 1: ข้อสอบแบบเลือกตอบ)</span>' : 'โจทย์คำถาม <span class="text-muted fw-normal small">(รองรับ Markdown และสูตรคณิต <code>$x^2$</code> หรือ <code>$$\\frac{a}{b}$$</code>)</span>';
  }

  const scoreWrapper = cardNode.querySelector('.score-input-wrapper');
  const saveBtn = cardNode.querySelector('.btn-save-qbank');

  if (qType === 'section_header') {
    if (scoreWrapper) scoreWrapper.classList.add('hidden');
    if (saveBtn) saveBtn.classList.add('hidden');
    cardNode.querySelector('.form-q-score').value = 0;
  } else {
    if (scoreWrapper) scoreWrapper.classList.remove('hidden');
    if (saveBtn) saveBtn.classList.remove('hidden');
  }

  reIndexQuestionTitles();
}

/** สลับ Tab พิมพ์ / Preview สำหรับช่องโจทย์ */
function switchQTab(linkEl, mode) {
  const card = linkEl.closest('.question-item-node');
  if (!card) return;
  const writeArea   = card.querySelector('.form-q-text');
  const previewArea = card.querySelector('.panel-preview-area');
  const toolbar     = writeArea ? writeArea.closest('.panel-textarea-wrapper')?.querySelector('.text-formatting-toolbar') : null;
  const writeBtns   = card.querySelectorAll('.tab-write-btn');
  const prevBtns    = card.querySelectorAll('.tab-preview-btn');
  if (mode === 'preview') {
    if (writeArea) writeArea.style.display = 'none';
    if (toolbar) toolbar.style.display = 'none';
    if (previewArea) {
      previewArea.style.display = 'block';
      const qType = card.getAttribute('data-qtype') || 'objective';
      const dropdowns = [];
      card.querySelectorAll('.form-ic-group').forEach(function(grp) {
        const opts = grp.querySelector('.form-ic-options').value.split(',').map(s => s.trim()).filter(s => s !== '');
        dropdowns.push(opts);
      });
      const dummyQ = { question: writeArea ? writeArea.value : '', type: qType, dropdowns: dropdowns };
      previewArea.innerHTML = getRenderedQuestionHtml(dummyQ, false);
      triggerMathJax(previewArea);
    }
    writeBtns.forEach(b => b.classList.remove('active'));
    prevBtns.forEach(b => b.classList.add('active'));
  } else {
    if (writeArea) writeArea.style.display = '';
    if (toolbar) toolbar.style.display = '';
    if (previewArea) previewArea.style.display = 'none';
    writeBtns.forEach(b => b.classList.add('active'));
    prevBtns.forEach(b => b.classList.remove('active'));
  }
}

/** สลับ Tab พิมพ์ / Preview สำหรับกล่องบทความ (Reading Passage) */
function switchPassageTab(linkEl, mode) {
  const wrapper = linkEl.closest('.section-reading-passage-wrapper');
  if (!wrapper) return;
  const writeArea   = wrapper.querySelector('.form-q-passage');
  const previewArea = wrapper.querySelector('.passage-preview-area');
  const toolbar     = wrapper.querySelector('.text-formatting-toolbar');
  const writeBtns   = wrapper.querySelectorAll('.tab-passage-write-btn');
  const prevBtns    = wrapper.querySelectorAll('.tab-passage-prev-btn');

  if (mode === 'preview') {
    if (writeArea) writeArea.style.display = 'none';
    if (toolbar) toolbar.style.display = 'none';
    if (previewArea) {
      previewArea.style.display = 'block';
      const textVal = writeArea ? writeArea.value : '';
      previewArea.innerHTML = renderMathMarkdown(textVal || '<span class="text-muted">(ยังไม่ได้กรอกบทความ)</span>');
      triggerMathJax(previewArea);
    }
    writeBtns.forEach(b => b.classList.remove('active'));
    prevBtns.forEach(b => b.classList.add('active'));
  } else {
    if (writeArea) writeArea.style.display = '';
    if (toolbar) toolbar.style.display = '';
    if (previewArea) previewArea.style.display = 'none';
    writeBtns.forEach(b => b.classList.add('active'));
    prevBtns.forEach(b => b.classList.remove('active'));
  }
}

/** อัปเดต Preview บทความขณะพิมพ์ */
function updatePassagePreview(textarea) {
  const wrapper = textarea.closest('.section-reading-passage-wrapper');
  if (!wrapper) return;
  const previewArea = wrapper.querySelector('.passage-preview-area');
  if (previewArea && previewArea.style.display !== 'none') {
    previewArea.innerHTML = renderMathMarkdown(textarea.value || '<span class="text-muted">(ยังไม่ได้กรอกบทความ)</span>');
    triggerMathJax(previewArea);
  }
}

/** อัปเดต Live Math Preview ของตัวเลือกคำตอบขณะพิมพ์ */
function updateChoiceMathPreview(input) {
  const container = input.closest('.choice-box-container') || input.closest('.form-tf-statement-row') || input.parentElement.parentElement;
  if (!container) return;
  const previewEl = container.querySelector('.choice-math-preview');
  if (!previewEl) return;
  const val = (input.value || '').trim();
  if (val && (val.includes('$') || val.includes('\\') || val.includes('^') || val.includes('_') || val.includes('{') || val.includes('}') || val.includes('='))) {
    previewEl.style.display = 'block';
    previewEl.innerHTML = renderMathMarkdown(val);
    triggerMathJax(previewEl);
  } else {
    previewEl.style.display = 'none';
    previewEl.innerHTML = '';
  }
}

/** อัปเดต Live Math หรือ Media Preview สำหรับข้อสอบจับคู่ */
function updateMatchingMathOrMediaPreview(input, side) {
  const pairCard = input.closest('.form-matching-pair');
  if (!pairCard) return;
  const previewEl = pairCard.querySelector(side === 'left' ? '.m-left-preview' : '.m-right-preview');
  if (!previewEl) return;
  const val = (input.value || '').trim();
  if (!val) {
    previewEl.innerHTML = '';
    return;
  }
  if (isValidMediaUrl(val)) {
    previewEl.innerHTML = renderMedia(val, '50px');
  } else if (val.includes('$') || val.includes('\\') || val.includes('^') || val.includes('_') || val.includes('{')) {
    previewEl.innerHTML = `<div class="math-content small text-dark px-2 py-1 bg-white border border-info border-opacity-50 rounded mt-1 shadow-xs">${renderMathMarkdown(val)}</div>`;
    triggerMathJax(previewEl);
  } else {
    previewEl.innerHTML = '';
  }
}

/** เปิด Modal เครื่องมือแทรกสูตรคณิตศาสตร์ (LaTeX) เข้าในตัวเลือก */
function openChoiceMathModal(btn) {
  let input = null;
  const grp = btn.closest('.input-group');
  if (grp) {
    input = grp.querySelector('.form-choice-text, .form-tf-stmt-text, .form-matching-left, .form-matching-right, .form-ordering-item, .form-ei-option, input[type="text"]');
  }
  if (!input) {
    const parent = btn.parentElement;
    if (parent) input = parent.querySelector('input[type="text"]');
  }
  if (!input) return;

  const currentVal = input.value || '';
  const selStart = input.selectionStart || 0;
  const selEnd = input.selectionEnd || 0;
  const selectedText = currentVal.substring(selStart, selEnd).trim();

  Swal.fire({
    title: ' ตัวช่วยใส่สูตรคณิตศาสตร์ในตัวเลือก (LaTeX)',
    width: '680px',
    html: `
      <div class="text-start" style="font-family:inherit; font-size:0.9rem;">
        <div class="small text-muted mb-2">
          คลิกเลือกสัญลักษณ์หรือสูตรคณิตศาสตร์เพื่อนำมาใช้ หรือพิมพ์คำสั่ง LaTeX ในกล่องด้านล่าง (รองรับทั้งเศษส่วน, ยกกำลัง, สแควร์รูท, เมทริกซ์ ฯลฯ):
        </div>

        <div class="d-flex flex-wrap gap-1 p-2 bg-light border rounded mb-2" id="math-quick-btns" style="max-height: 160px; overflow-y: auto;">
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\frac{a}{b}')" title="เศษส่วน">$\\frac{a}{b}$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('x^{2}')" title="ยกกำลัง">$x^2$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('x_{1}')" title="ตัวห้อย">$x_1$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\sqrt{x}')" title="สแควร์รูท">$\\sqrt{x}$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\sqrt[n]{x}')" title="รากที่ n">$\\sqrt[n]{x}$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\pm')" title="บวก/ลบ">$\\pm$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\times')" title="คูณ">$\\times$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\div')" title="หาร">$\\div$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\neq')" title="ไม่เท่ากับ">$\\neq$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\le')" title="น้อยกว่าหรือเท่ากับ">$\\le$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\ge')" title="มากกว่าหรือเท่ากับ">$\\ge$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\approx')" title="ประมาณ">$\\approx$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\pi')" title="พาย">$\\pi$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\theta')" title="ทีตา">$\\theta$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\alpha')" title="แอลฟา">$\\alpha$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\beta')" title="เบตา">$\\beta$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\infty')" title="อนันต์">$\\infty$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('^{\\\\circ}')" title="องศา">$^{\\circ}$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\sin\\\\theta')" title="ไซน์">$\\sin\\theta$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\cos\\\\theta')" title="โคไซน์">$\\cos\\theta$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\tan\\\\theta')" title="แทนเจนต์">$\\tan\\theta$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\log_{b}(x)')" title="ลอการิทึม">$\\log_b(x)$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\int_{a}^{b} f(x) dx')" title="อินทิกรัล">$\\int$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\sum_{i=1}^{n} x_i')" title="ผลรวม">$\\sum$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\vec{v}')" title="เวกเตอร์">$\\vec{v}$</button>
          <button type="button" class="btn btn-sm btn-white border px-2 py-1 shadow-xs" onclick="insertMathSnippet('\\\\begin{pmatrix} a & b \\\\\\\\ c & d \\\\end{pmatrix}')" title="เมทริกซ์ 2x2">เมทริกซ์</button>
        </div>

        <div class="mb-2">
          <label class="form-label small fw-bold text-dark mb-1">สมการคณิตศาสตร์ที่ต้องการแทรก (ไม่ต้องใส่ $ ด้านหน้า/หลัง):</label>
          <textarea id="swal-math-input" class="form-control font-monospace" rows="2" placeholder="เช่น \\frac{1}{2} หรือ x^2 + y^2 = r^2" oninput="updateSwalMathPreview(this.value)">${selectedText ? selectedText.replace(/^\$+|\$+$/g, '') : ''}</textarea>
        </div>

        <div class="mb-2">
          <label class="form-label small fw-bold text-success mb-1">ตัวอย่างสมการที่เรนเดอร์ (Live Preview):</label>
          <div id="swal-math-preview" class="p-3 bg-white border border-primary border-opacity-50 rounded text-center math-content shadow-xs" style="min-height:55px; font-size:1.15rem;">
            <span class="text-muted small">พิมพ์หรือเลือกสูตรด้านบนเพื่อดูตัวอย่าง</span>
          </div>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-2 small text-muted">
          <span><i class="bi bi-info-circle text-primary"></i> ระบบจะแทรกเป็น <code>$สูตร$</code> ในตัวเลือกให้อัตโนมัติ</span>
          <a href="#" onclick="openMarkdownMathGuide(); return false;" class="text-primary text-decoration-none"><i class="bi bi-book"></i> ดูคู่มือสูตรทั้งหมด</a>
        </div>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: 'แทรกในตัวเลือก',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#4f46e5',
    didOpen: function() {
      const btnContainer = document.getElementById('math-quick-btns');
      if (btnContainer) triggerMathJax(btnContainer);
      const mathInput = document.getElementById('swal-math-input');
      if (mathInput && mathInput.value.trim()) {
        updateSwalMathPreview(mathInput.value);
      }
    },
    preConfirm: function() {
      const code = (document.getElementById('swal-math-input').value || '').trim();
      if (!code) {
        Swal.showValidationMessage('กรุณากรอกหรือเลือกสูตรคณิตศาสตร์');
        return false;
      }
      return code;
    }
  }).then(function(result) {
    if (result.isConfirmed && result.value) {
      const rawFormula = result.value.trim();
      const formulaText = rawFormula.startsWith('$') ? rawFormula : ('$' + rawFormula + '$');
      const start = input.selectionStart || 0;
      const end = input.selectionEnd || 0;
      const text = input.value || '';
      input.value = text.substring(0, start) + formulaText + text.substring(end);
      input.focus();
      const newCursorPos = start + formulaText.length;
      input.setSelectionRange(newCursorPos, newCursorPos);
      updateChoiceMathPreview(input);
    }
  });
}

function insertMathSnippet(snippet) {
  const textarea = document.getElementById('swal-math-input');
  if (!textarea) return;
  const start = textarea.selectionStart || 0;
  const end = textarea.selectionEnd || 0;
  const val = textarea.value || '';
  textarea.value = val.substring(0, start) + snippet + val.substring(end);
  const nextPos = start + snippet.length;
  textarea.focus();
  textarea.setSelectionRange(nextPos, nextPos);
  updateSwalMathPreview(textarea.value);
}

function updateSwalMathPreview(val) {
  const prev = document.getElementById('swal-math-preview');
  if (!prev) return;
  const clean = String(val || '').trim();
  if (!clean) {
    prev.innerHTML = '<span class="text-muted small">พิมพ์หรือเลือกสูตรด้านบนเพื่อดูตัวอย่าง</span>';
    return;
  }
  const formatted = clean.startsWith('$') ? clean : ('$' + clean + '$');
  prev.innerHTML = renderMathMarkdown(formatted);
  triggerMathJax(prev);
}

/** อัปเดต Preview ขณะพิมพ์ (ถ้า preview panel เปิดอยู่) */
function updateQPreview(textarea) {
  if (textarea.classList.contains('form-q-passage')) {
    updatePassagePreview(textarea);
    return;
  }
  const card = textarea.closest('.question-item-node');
  if (!card) return;
  const previewArea = card.querySelector('.panel-preview-area');
  if (previewArea && previewArea.style.display !== 'none') {
    const qType = card.getAttribute('data-qtype') || 'objective';
    const dropdowns = [];
    card.querySelectorAll('.form-ic-group').forEach(function(grp) {
      const opts = grp.querySelector('.form-ic-options').value.split(',').map(s => s.trim()).filter(s => s !== '');
      dropdowns.push(opts);
    });
    const dummyQ = { question: textarea.value, type: qType, dropdowns: dropdowns };
    previewArea.innerHTML = getRenderedQuestionHtml(dummyQ, false);
    triggerMathJax(previewArea);
  }
}

/**
 * บันทึกสถานะข้อความลง History Stack ของ Textarea (สำหรับ Undo / Redo)
 * @param {HTMLTextAreaElement} textarea กล่องข้อความ
 * @param {boolean} [force=false] บังคับบันทึกทันทีแม้ค่าจะเหมือนเดิม (เช่น เพื่อบันทึก Selection)
 */
function recordTextareaState(textarea, force = false) {
  if (!textarea) return;
  const currentVal = textarea.value;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;

  if (!textarea._historyStack) {
    textarea._historyStack = {
      list: [{ value: currentVal, start: start, end: end }],
      index: 0
    };
    return;
  }

  const stack = textarea._historyStack;
  const currentItem = stack.list[stack.index];

  // ถ้าค่าเหมือนกับ state ปัจจุบัน และไม่ได้สั่ง force ให้แค่อัปเดตตำแหน่ง selection
  if (!force && currentItem && currentItem.value === currentVal) {
    currentItem.start = start;
    currentItem.end = end;
    return;
  }

  // หากมีการ Undo ถอยหลังมาก่อน แล้วพิมพ์หรือกดปุ่มใหม่ ให้ตัดประวัติส่วนหน้า (Redo branch) ทิ้ง
  if (stack.index < stack.list.length - 1) {
    stack.list = stack.list.slice(0, stack.index + 1);
  }

  // เพิ่ม State ใหม่
  stack.list.push({
    value: currentVal,
    start: start,
    end: end
  });

  // เก็บประวัติสูงสุด 50 ขั้น
  if (stack.list.length > 50) {
    stack.list.shift();
  }
  stack.index = stack.list.length - 1;
}

/**
 * ตัวช่วย Debounce การบันทึก State ขณะพิมพ์ผ่านคีย์บอร์ด
 * @param {HTMLTextAreaElement} textarea 
 */
let _inputDebounceTimers = new WeakMap();
function recordTextareaInputState(textarea) {
  if (!textarea) return;
  if (!textarea._historyStack) {
    recordTextareaState(textarea);
  }
  let timer = _inputDebounceTimers.get(textarea);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    recordTextareaState(textarea);
  }, 400);
  _inputDebounceTimers.set(textarea, timer);
}

/**
 * ย้อนกลับ (Undo) ข้อความใน Textarea
 * @param {HTMLTextAreaElement} textarea 
 */
function undoTextarea(textarea) {
  if (!textarea) return;
  if (!textarea._historyStack) {
    recordTextareaState(textarea);
    return;
  }
  const stack = textarea._historyStack;
  // หากค่าในช่องพิมพ์ปัจจุบันต่างจาก state ที่ index ชี้อยู่ ให้บันทึกค่าปัจจุบันก่อน
  if (stack.list[stack.index] && stack.list[stack.index].value !== textarea.value) {
    recordTextareaState(textarea);
  }

  if (stack.index > 0) {
    stack.index--;
    const state = stack.list[stack.index];
    textarea.value = state.value;
    textarea.focus();
    textarea.setSelectionRange(state.start, state.end);
    updateQPreview(textarea);
  }
}

/**
 * ทำซ้ำ (Redo) ข้อความใน Textarea
 * @param {HTMLTextAreaElement} textarea 
 */
function redoTextarea(textarea) {
  if (!textarea) return;
  if (!textarea._historyStack) return;
  const stack = textarea._historyStack;
  if (stack.index < stack.list.length - 1) {
    stack.index++;
    const state = stack.list[stack.index];
    textarea.value = state.value;
    textarea.focus();
    textarea.setSelectionRange(state.start, state.end);
    updateQPreview(textarea);
  }
}

/**
 * ช่วยแทนที่ข้อความใน Textarea และจัดการ Selection
 * @param {HTMLTextAreaElement} textarea กล่องข้อความ
 * @param {number} startIdx ตำแหน่งเริ่มต้นที่จะแทนที่
 * @param {number} endIdx ตำแหน่งสิ้นสุดที่จะแทนที่
 * @param {string} newText ข้อความใหม่ที่จะใส่
 * @param {boolean} isUnwrap สถานะว่าเป็นการถอดแท็ก (Toggle Off) หรือไม่
 * @param {number} [preLen=0] ความยาวของคำนำหน้า (Prefix)
 * @param {number} [innerLen=0] ความยาวของเนื้อหาข้อความ (Placeholder)
 * @param {boolean} [isDefault=false] เป็นกรณีใส่ข้อความตัวอย่างเริ่มต้นหรือไม่
 */
function executeTextareaReplacement(textarea, startIdx, endIdx, newText, isUnwrap, preLen = 0, innerLen = 0, isDefault = false) {
  textarea.focus();
  const val = textarea.value;
  textarea.value = val.substring(0, startIdx) + newText + val.substring(endIdx);

  if (isUnwrap) {
    textarea.selectionStart = startIdx;
    textarea.selectionEnd = startIdx + newText.length;
  } else {
    if (isDefault) {
      textarea.selectionStart = startIdx + preLen;
      textarea.selectionEnd = startIdx + preLen + innerLen;
    } else {
      textarea.selectionStart = startIdx;
      textarea.selectionEnd = startIdx + newText.length;
    }
  }
}

/**
 * จัดรูปแบบข้อความใน Textarea ของข้อสอบ พร้อมระบบ Toggle ยกเลิกเมื่อกดซ้ำ (เหมือน MS Word) และ Undo/Redo Stack
 * @param {HTMLElement} el ปุ่มที่ถูกคลิก หรือ textarea ที่เกิดเหตุการณ์คีย์บอร์ด
 * @param {string} action ประเภทการจัดรูปแบบ (undo, redo, bold, italic, underline, strike, color, highlight, math, sup, sub)
 * @param {string} [param] พารามิเตอร์เพิ่มเติม เช่น รหัสสี (#ef4444)
 */
function applyTextFormat(el, action, param) {
  let textarea;
  if (el.tagName === 'TEXTAREA') {
    textarea = el;
  } else {
    const wrapper = el.closest('.panel-textarea-wrapper') || el.closest('.section-reading-passage-wrapper') || el.closest('.card-body');
    textarea = wrapper ? wrapper.querySelector('textarea') : null;
  }
  if (!textarea) return;

  // จัดการ Undo / Redo
  if (action === 'undo') {
    undoTextarea(textarea);
    return;
  }
  if (action === 'redo') {
    redoTextarea(textarea);
    return;
  }

  // บันทึกสถานะก่อนหน้าลง Undo Stack ทันที
  recordTextareaState(textarea);

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const originalText = textarea.value;
  const selectedText = originalText.substring(start, end);

  // ==========================================
  // ตรวจจับเพื่อทำการ Toggle OFF (ยกเลิกรูปแบบเดิมเมื่อกดซ้ำ เหมือน Word)
  // ==========================================
  let isToggledOff = false;
  let replaceStart = start;
  let replaceEnd = end;
  let unwrapReplacement = '';

  const tagRules = {
    bold: [
      { pre: '**', post: '**' },
      { pre: '<b>', post: '</b>', ci: true },
      { pre: '<strong>', post: '</strong>', ci: true }
    ],
    italic: [
      { pre: '*', post: '*', notPre: '**' },
      { pre: '<i>', post: '</i>', ci: true },
      { pre: '<em>', post: '</em>', ci: true }
    ],
    underline: [
      { pre: '<u>', post: '</u>', ci: true }
    ],
    strike: [
      { pre: '~~', post: '~~' },
      { pre: '<s>', post: '</s>', ci: true },
      { pre: '<del>', post: '</del>', ci: true }
    ],
    highlight: [
      { pre: '<mark>', post: '</mark>', ci: true }
    ],
    math: [
      { pre: '$', post: '$', notPre: '$$' }
    ],
    sup: [
      { pre: '<sup>', post: '</sup>', ci: true }
    ],
    sub: [
      { pre: '<sub>', post: '</sub>', ci: true }
    ]
  };

  if (action === 'color') {
    const colorTagMatch = selectedText.match(/^<span\s+style="color:\s*([^;"]+);?">([\s\S]*)<\/span>$/i);
    if (colorTagMatch) {
      const currentColor = colorTagMatch[1].trim();
      const innerContent = colorTagMatch[2];
      if (param && param.toLowerCase() !== currentColor.toLowerCase()) {
        unwrapReplacement = `<span style="color: ${param};">${innerContent}</span>`;
      } else {
        unwrapReplacement = innerContent;
      }
      isToggledOff = true;
    }
  } else if (tagRules[action]) {
    const rules = tagRules[action];

    // กรณี A: ข้อความที่คลุม มีแท็กครอบอยู่ข้างในเรียบร้อยแล้ว
    if (selectedText) {
      for (let i = 0; i < rules.length; i++) {
        const r = rules[i];
        const sPre = r.ci ? selectedText.toLowerCase() : selectedText;
        const targetPre = r.ci ? r.pre.toLowerCase() : r.pre;
        const targetPost = r.ci ? r.post.toLowerCase() : r.post;

        let matchPre = sPre.startsWith(targetPre);
        if (matchPre && r.notPre) {
          matchPre = !sPre.startsWith(r.notPre);
        }

        let matchPost = sPre.endsWith(targetPost);
        if (matchPost && r.notPre) {
          matchPost = !sPre.endsWith(r.notPre);
        }

        if (matchPre && matchPost && selectedText.length >= (r.pre.length + r.post.length)) {
          unwrapReplacement = selectedText.substring(r.pre.length, selectedText.length - r.post.length);
          isToggledOff = true;
          break;
        }
      }
    }

    // กรณี B: ผู้ใช้คลุมเฉพาะเนื้อความ แต่มีแท็กประกบอยู่ข้างนอกพอดี (ก่อน start และหลัง end)
    if (!isToggledOff) {
      for (let i = 0; i < rules.length; i++) {
        const r = rules[i];
        const preLen = r.pre.length;
        const postLen = r.post.length;

        if (start >= preLen && end + postLen <= originalText.length) {
          const beforeChunk = originalText.substring(start - preLen, start);
          const afterChunk = originalText.substring(end, end + postLen);

          let matchPre = r.ci ? beforeChunk.toLowerCase() === r.pre.toLowerCase() : beforeChunk === r.pre;
          let matchPost = r.ci ? afterChunk.toLowerCase() === r.post.toLowerCase() : afterChunk === r.post;

          if (matchPre && r.notPre) {
            const notLen = r.notPre.length;
            if (start >= notLen && originalText.substring(start - notLen, start) === r.notPre) {
              matchPre = false;
            }
          }
          if (matchPost && r.notPre) {
            const notLen = r.notPre.length;
            if (end + notLen <= originalText.length && originalText.substring(end, end + notLen) === r.notPre) {
              matchPost = false;
            }
          }

          if (matchPre && matchPost) {
            replaceStart = start - preLen;
            replaceEnd = end + postLen;
            unwrapReplacement = selectedText;
            isToggledOff = true;
            break;
          }
        }
      }
    }
  }

  // หากตรวจพบว่าเป็นการกดซ้ำ ให้ทำการ Toggle OFF
  if (isToggledOff) {
    executeTextareaReplacement(textarea, replaceStart, replaceEnd, unwrapReplacement, true);
    recordTextareaState(textarea, true);
    updateQPreview(textarea);
    return;
  }

  // ==========================================
  // กรณีปกติ: ใส่รูปแบบใหม่ (Toggle ON)
  // ==========================================
  let prefix = '';
  let suffix = '';
  let defaultPlaceholder = '';

  switch (action) {
    case 'bold':
      prefix = '**';
      suffix = '**';
      defaultPlaceholder = 'ข้อความตัวหนา';
      break;
    case 'italic':
      prefix = '*';
      suffix = '*';
      defaultPlaceholder = 'ข้อความตัวเอียง';
      break;
    case 'underline':
      prefix = '<u>';
      suffix = '</u>';
      defaultPlaceholder = 'ข้อความขีดเส้นใต้';
      break;
    case 'strike':
      prefix = '~~';
      suffix = '~~';
      defaultPlaceholder = 'ข้อความขีดฆ่า';
      break;
    case 'color':
      const colorCode = param || '#ef4444';
      prefix = `<span style="color: ${colorCode};">`;
      suffix = '</span>';
      defaultPlaceholder = 'ข้อความสี';
      break;
    case 'highlight':
      prefix = '<mark>';
      suffix = '</mark>';
      defaultPlaceholder = 'ข้อความเน้น';
      break;
    case 'math':
      prefix = '$';
      suffix = '$';
      defaultPlaceholder = 'x^2';
      break;
    case 'sup':
      prefix = '<sup>';
      suffix = '</sup>';
      defaultPlaceholder = '2';
      break;
    case 'sub':
      prefix = '<sub>';
      suffix = '</sub>';
      defaultPlaceholder = '2';
      break;
    default:
      return;
  }

  const placeholder = selectedText || defaultPlaceholder;
  const replacement = prefix + placeholder + suffix;
  const isDefault = !selectedText;

  executeTextareaReplacement(textarea, start, end, replacement, false, prefix.length, placeholder.length, isDefault);
  recordTextareaState(textarea, true);
  updateQPreview(textarea);
}

/**
 * ดักจับคีย์ลัดจัดรูปแบบข้อความในช่องพิมพ์ (Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z, Ctrl+Y)
 * @param {KeyboardEvent} e เหตุการณ์คีย์บอร์ด
 * @param {HTMLTextAreaElement} textarea กล่องพิมพ์
 */
function handleFormatShortcut(e, textarea) {
  if (!e.ctrlKey && !e.metaKey) return;
  const key = e.key.toLowerCase();
  if (key === 'b') {
    e.preventDefault();
    applyTextFormat(textarea, 'bold');
  } else if (key === 'i') {
    e.preventDefault();
    applyTextFormat(textarea, 'italic');
  } else if (key === 'u') {
    e.preventDefault();
    applyTextFormat(textarea, 'underline');
  } else if (key === 'z') {
    e.preventDefault();
    if (e.shiftKey) {
      redoTextarea(textarea);
    } else {
      undoTextarea(textarea);
    }
  } else if (key === 'y') {
    e.preventDefault();
    redoTextarea(textarea);
  }
}

function reIndexQuestionTitles() {
  let qNum = 1;
  document.querySelectorAll('.question-item-node').forEach(function(card) {
    const qType = card.getAttribute('data-qtype');
    const titleEl = card.querySelector('.text-title-index');
    if (!titleEl) return;
    
    if (qType === 'section_header') {
      titleEl.innerText = 'หัวข้อตอน / คำชี้แจงกลุ่มข้อสอบ';
      titleEl.className = 'fw-bold text-primary text-title-index';
    } else {
      titleEl.innerText = 'ข้อที่ ' + qNum;
      titleEl.className = 'fw-bold text-dark text-title-index';
      qNum++;
    }
  });
  updateExamTotalScoreLive();
}

/**
 * คำนวณและแสดงจำนวนข้อสอบและคะแนนรวมทั้งชุดแบบ Real-time
 */
function updateExamTotalScoreLive() {
  const container = document.getElementById('questions-container');
  if (!container) return;
  const cards = container.querySelectorAll('.question-item-node');
  let qCount = 0;
  let totalScore = 0;
  cards.forEach(function(card) {
    const qType = card.getAttribute('data-qtype');
    if (qType === 'section_header') return;
    qCount++;
    const scoreInp = card.querySelector('.form-q-score');
    if (scoreInp) {
      const val = parseFloat(scoreInp.value);
      if (!isNaN(val) && val > 0) totalScore += val;
    }
  });
  const lblCount = document.getElementById('lbl-total-q-count');
  const lblScore = document.getElementById('lbl-total-exam-score');
  if (lblCount) lblCount.innerText = qCount;
  if (lblScore) lblScore.innerText = formatScore(Math.round(totalScore * 100) / 100);
}

/**
 * เฉลี่ยคะแนนข้อสอบทุกข้อให้เท่ากันอัตโนมัติ (เช่น 60 ข้อ = 100 คะแนน -> ข้อละ 1.6667 คะแนน)
 */
function distributeScoreEqually() {
  const container = document.getElementById('questions-container');
  if (!container) return;
  const cards = Array.from(container.querySelectorAll('.question-item-node')).filter(function(card) {
    return card.getAttribute('data-qtype') !== 'section_header';
  });
  if (cards.length === 0) {
    Swal.fire('แจ้งเตือน', 'ยังไม่มีข้อสอบในชุด กรุณาเพิ่มข้อสอบก่อนเฉลี่ยคะแนน', 'warning');
    return;
  }
  
  const samplePerQ = Math.round((100 / cards.length) * 10000) / 10000;
  Swal.fire({
    title: 'เฉลี่ยคะแนนเท่ากันทุกข้อ',
    html: `
      <div class="text-start">
        <p class="mb-2 text-secondary">พบข้อสอบทั้งหมด <b class="text-dark">${cards.length}</b> ข้อ (ไม่รวมหัวข้อตอน)</p>
        <label class="form-label fw-bold small text-dark mb-1">กรอกคะแนนเต็มทั้งชุดที่ต้องการ:</label>
        <div class="input-group mb-3">
          <input type="text" inputmode="decimal" id="swal-target-total-score" class="form-control text-center fs-3 fw-bold text-primary border-primary border-opacity-50" placeholder="กรอกตัวเลข เช่น 100, 50, 20" value="" autocomplete="off" onclick="this.select()" onfocus="this.select()" oninput="this.value = this.value.replace(/[^0-9.]/g, '').replace(/(\\..*?)\\..*/g, '$1')">
          <span class="input-group-text bg-primary bg-opacity-10 text-primary fw-bold" style="cursor: pointer;" onclick="var inp=document.getElementById('swal-target-total-score'); if(inp){inp.focus(); inp.select();}">คะแนน</span>
        </div>
        <div class="small text-muted p-2 rounded bg-light border">
          <i class="bi bi-info-circle text-info me-1"></i>ระบบจะนำคะแนนที่กรอกไปเฉลี่ยให้ครบทั้ง ${cards.length} ข้ออย่างแม่นยำอัตโนมัติ
        </div>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: '<i class="bi bi-check2-circle me-1"></i> คำนวณและเฉลี่ยคะแนน',
    confirmButtonColor: '#4f46e5',
    cancelButtonText: 'ยกเลิก',
    willOpen: function() {
      const modalEl = document.getElementById('examFormModal');
      if (modalEl) modalEl.removeAttribute('tabindex');
    },
    didOpen: function(popup) {
      if (popup) {
        popup.addEventListener('focusin', function(e) {
          e.stopPropagation();
        });
      }
      const inp = document.getElementById('swal-target-total-score');
      if (inp) {
        setTimeout(function() {
          inp.focus();
          inp.select();
        }, 80);
      }
    },
    preConfirm: function() {
      const inp = document.getElementById('swal-target-total-score');
      const val = inp ? parseFloat(inp.value.trim()) : NaN;
      if (isNaN(val) || val <= 0) {
        Swal.showValidationMessage('กรุณากรอกคะแนนเต็มเป็นตัวเลขที่มากกว่า 0');
        return false;
      }
      return val;
    }
  }).then(function(res) {
    if (res.isConfirmed && res.value) {
      const targetTotal = res.value;
      const count = cards.length;
      // ปัดทศนิยม 4 ตำแหน่งเพื่อความแม่นยำสูงสุดในการรวมคะแนน
      const perQuestion = Math.round((targetTotal / count) * 10000) / 10000;
      cards.forEach(function(card) {
        const inp = card.querySelector('.form-q-score');
        if (inp) inp.value = perQuestion;
      });
      updateExamTotalScoreLive();
      Swal.fire({
        icon: 'success',
        title: 'เฉลี่ยคะแนนเรียบร้อยแล้ว',
        html: `เฉลี่ยคะแนนข้อละ <b>${perQuestion}</b> คะแนน<br><small class="text-muted">(รวม ${count} ข้อ = ${targetTotal} คะแนน)</small>`,
        confirmButtonColor: '#4f46e5'
      });
    }
  });
}

/**
 * คัดลอกบทความ (Passage) จากข้อสอบก่อนหน้าที่มีบทความมาใส่ในข้อปัจจุบัน
 * @param {HTMLElement} btn ปุ่มที่ถูกกด
 */
function copyPassageFromPreviousQ(btn) {
  const currentCard = btn.closest('.question-item-node');
  if (!currentCard) return;
  const allCards = Array.from(document.querySelectorAll('.question-item-node'));
  const currentIdx = allCards.indexOf(currentCard);
  if (currentIdx <= 0) {
    showAppToast('แจ้งเตือน', 'ไม่มีข้อสอบก่อนหน้านี้ให้คัดลอกบทความ', 'warning', 3000);
    return;
  }
  for (let i = currentIdx - 1; i >= 0; i--) {
    const prevPassage = allCards[i].querySelector('.form-q-passage');
    if (prevPassage && prevPassage.value.trim() !== '') {
      const currentPassage = currentCard.querySelector('.form-q-passage');
      if (currentPassage) {
        currentPassage.value = prevPassage.value;
        recordTextareaState(currentPassage, true);
        updatePassagePreview(currentPassage);
        showAppToast('คัดลอกสำเร็จ', 'ดึงบทความจากข้อก่อนหน้าเรียบร้อยแล้ว', 'success', 3000);
        return;
      }
    }
  }
  showAppToast('แจ้งเตือน', 'ไม่พบข้อสอบก่อนหน้าที่มีบทความ/Passage', 'warning', 3000);
}

function openMarkdownMathGuide() {
  const html = `
    <div class="text-start" style="font-family: inherit;">

      <div class="alert alert-info py-2 mb-3 small">
        <i class="bi bi-info-circle-fill me-1"></i>
        ระบบใช้ <b>Marked.js</b> แปล Markdown และ <b>MathJax</b> เรนเดอร์สูตร LaTeX<br>
        ห่อสูตรด้วย <code>$ ... $</code> หรือ <code>$$ ... $$</code> สำหรับสูตรบรรทัดใหม่
      </div>

      <ul class="nav nav-pills nav-justified mb-3 gap-1 flex-wrap" id="math-guide-tabs" role="tablist" style="font-size:0.78rem;">
        <li class="nav-item"><button class="nav-link active py-1 px-2 fw-bold" data-bs-toggle="tab" data-bs-target="#mg-basic" type="button">จัดข้อความ</button></li>
        <li class="nav-item"><button class="nav-link py-1 px-2 fw-bold" data-bs-toggle="tab" data-bs-target="#mg-algebra" type="button"> คณิต/แคลคูลัส</button></li>
        <li class="nav-item"><button class="nav-link py-1 px-2 fw-bold" data-bs-toggle="tab" data-bs-target="#mg-logic" type="button">ตรรก/เมทริกซ์</button></li>
        <li class="nav-item"><button class="nav-link py-1 px-2 fw-bold" data-bs-toggle="tab" data-bs-target="#mg-chem" type="button"> เคมี</button></li>
        <li class="nav-item"><button class="nav-link py-1 px-2 fw-bold" data-bs-toggle="tab" data-bs-target="#mg-physics" type="button"> ฟิสิกส์</button></li>
        <li class="nav-item"><button class="nav-link py-1 px-2 fw-bold" data-bs-toggle="tab" data-bs-target="#mg-trig" type="button"> ตรีโกณ</button></li>
      </ul>

      <div class="tab-content border rounded p-3 bg-white" style="max-height:420px; overflow-y:auto; font-size:0.8rem;">

        <!-- TAB 1: ตกแต่งข้อความ -->
        <div class="tab-pane fade show active" id="mg-basic">
          <p class="text-muted small mb-2">ใช้ในโจทย์ข้อสอบ, ตัวเลือก (Option), และคำชี้แจงหัวข้อตอน:</p>
          <table class="table table-sm table-bordered table-hover mb-0 text-center align-middle">
            <thead class="table-light"><tr><th style="width:25%">ผลลัพธ์</th><th style="width:40%">วิธีพิมพ์</th><th>หมายเหตุ</th></tr></thead>
            <tbody>
              <tr><td><b>ข้อความหนา</b></td><td class="text-start mathjax_ignore"><code>**ข้อความหนา**</code></td><td class="text-start">ใช้ใน Option ได้</td></tr>
              <tr><td><i>ข้อความเอียง</i></td><td class="text-start mathjax_ignore"><code>*ข้อความเอียง*</code></td><td class="text-start">ใช้ใน Option ได้</td></tr>
              <tr><td><b><i>หนาและเอียง</i></b></td><td class="text-start mathjax_ignore"><code>***หนาและเอียง***</code></td><td class="text-start"></td></tr>
              <tr><td><ins>ขีดเส้นใต้</ins></td><td class="text-start mathjax_ignore"><code>&lt;u&gt;ข้อความ&lt;/u&gt;</code></td><td class="text-start">HTML ตรง</td></tr>
              <tr><td><del>ขีดฆ่า</del></td><td class="text-start mathjax_ignore"><code>~~ขีดฆ่า~~</code></td><td class="text-start"></td></tr>
              <tr><td><code>โค้ด inline</code></td><td class="text-start mathjax_ignore"><code>&#96;โค้ด inline&#96;</code></td><td class="text-start">แสดงตัวอักษรโดดเด่น</td></tr>
              <tr><td><span style="color:#dc3545">สีแดง</span></td><td class="text-start mathjax_ignore"><code>&lt;span style="color:#dc3545"&gt;สีแดง&lt;/span&gt;</code></td><td class="text-start">HTML inline style</td></tr>
              <tr><td>ขึ้นบรรทัดใหม่</td><td class="text-start mathjax_ignore">เว้น 2 บรรทัด หรือ <code>&lt;br&gt;</code></td><td class="text-start"></td></tr>
              <tr>
                <td>หัวข้อ (Heading)</td>
                <td class="text-start mathjax_ignore"><code># ใหญ่มาก</code><br><code>## ใหญ่</code><br><code>### ธรรมดา</code></td>
                <td class="text-start">ใช้ในคำชี้แจง Section</td>
              </tr>
              <tr>
                <td>รายการจุด</td>
                <td class="text-start mathjax_ignore"><pre class="m-0 p-1 bg-light" style="font-size:0.73rem;">- รายการ A\\n- รายการ B\\n  - ย่อย C</pre></td>
                <td></td>
              </tr>
              <tr>
                <td>ตาราง (Table)</td>
                <td class="text-start mathjax_ignore"><pre class="m-0 p-1 bg-light" style="font-size:0.73rem;">| หัว 1 | หัว 2 |\\n| --- | --- |\\n| ข้อมูล | ข้อมูล |</pre></td>
                <td class="text-start">ใช้ใน passage ได้</td>
              </tr>
              <tr><td>เส้นขีดคั่น</td><td class="text-start mathjax_ignore"><code>---</code></td><td></td></tr>
            </tbody>
          </table>
        </div>

        <!-- TAB 2: คณิตศาสตร์ / แคลคูลัส -->
        <div class="tab-pane fade" id="mg-algebra">
          <table class="table table-sm table-bordered table-hover mb-0 text-center align-middle">
            <thead class="table-light"><tr><th style="width:25%">สูตรที่ต้องการ</th><th style="width:40%">วิธีพิมพ์ (มี $ ครอบ)</th><th>ผลลัพธ์ที่ได้</th></tr></thead>
            <tbody>
              <tr><td>เศษส่วน</td><td class="text-start mathjax_ignore"><code>$&#8203;\\frac{a}{b}$</code></td><td>$\\frac{a}{b}$</td></tr>
              <tr><td>เศษส่วนซ้อน</td><td class="text-start mathjax_ignore"><code>$&#8203;\\frac{a}{\\frac{b}{c}}$</code></td><td>$\\frac{a}{\\frac{b}{c}}$</td></tr>
              <tr><td>เลขยกกำลัง</td><td class="text-start mathjax_ignore"><code>$&#8203;x^2$</code> หรือ <code>$&#8203;a^{n+1}$</code></td><td>$x^2$ หรือ $a^{n+1}$</td></tr>
              <tr><td>ตัวห้อย</td><td class="text-start mathjax_ignore"><code>$&#8203;a_n$</code> หรือ <code>$&#8203;x_{i,j}$</code></td><td>$a_n$ หรือ $x_{i,j}$</td></tr>
              <tr><td>ยกกำลัง + ห้อย</td><td class="text-start mathjax_ignore"><code>$&#8203;x_i^2$</code></td><td>$x_i^2$</td></tr>
              <tr><td>รากที่สอง</td><td class="text-start mathjax_ignore"><code>$&#8203;\\sqrt{x}$</code></td><td>$\\sqrt{x}$</td></tr>
              <tr><td>รากที่ n</td><td class="text-start mathjax_ignore"><code>$&#8203;\\sqrt[3]{8}$</code></td><td>$\\sqrt[3]{8}$</td></tr>
              <tr><td>คูณ (×)</td><td class="text-start mathjax_ignore"><code>$&#8203;a \\times b$</code></td><td>$a \\times b$</td></tr>
              <tr><td>หาร (÷)</td><td class="text-start mathjax_ignore"><code>$&#8203;a \\div b$</code></td><td>$a \\div b$</td></tr>
              <tr><td>บวกลบ (±)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\pm$</code></td><td>$\\pm$</td></tr>
              <tr><td>ไม่เท่ากับ (≠)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\neq$</code></td><td>$\\neq$</td></tr>
              <tr><td>น้อยกว่าเท่ากับ (≤)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\leq$</code></td><td>$\\leq$</td></tr>
              <tr><td>มากกว่าเท่ากับ (≥)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\geq$</code></td><td>$\\geq$</td></tr>
              <tr><td>ประมาณเท่ากับ (≈)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\approx$</code></td><td>$\\approx$</td></tr>
              <tr><td>วงเล็บขยายตามสูตร</td><td class="text-start mathjax_ignore"><code>$&#8203;\\left(\\frac{a}{b}\\right)^2$</code></td><td>$\\left(\\frac{a}{b}\\right)^2$</td></tr>
              <tr><td>ค่าสัมบูรณ์ |x|</td><td class="text-start mathjax_ignore"><code>$&#8203;\\left|x\\right|$</code></td><td>$\\left|x\\right|$</td></tr>
              <tr><td>ผลรวม Sigma (Σ)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\sum_{i=1}^{n} i$</code></td><td>$\\sum_{i=1}^{n} i$</td></tr>
              <tr><td>ผลคูณ Pi (Π)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\prod_{i=1}^{n} i$</code></td><td>$\\prod_{i=1}^{n} i$</td></tr>
              <tr><td>ลิมิต (lim)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\lim_{x \\to 0} f(x)$</code></td><td>$\\lim_{x \\to 0} f(x)$</td></tr>
              <tr><td>อินทิกรัลนิยาม</td><td class="text-start mathjax_ignore"><code>$&#8203;\\int_{a}^{b} f(x)\\,dx$</code></td><td>$\\int_{a}^{b} f(x)\\,dx$</td></tr>
              <tr><td>อนุพันธ์ dy/dx</td><td class="text-start mathjax_ignore"><code>$&#8203;\\frac{dy}{dx}$</code></td><td>$\\frac{dy}{dx}$</td></tr>
              <tr><td>อนุพันธ์อันดับสอง</td><td class="text-start mathjax_ignore"><code>$&#8203;\\frac{d^2y}{dx^2}$</code></td><td>$\\frac{d^2y}{dx^2}$</td></tr>
              <tr><td>อนุพันธ์ย่อ (partial)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\partial f / \\partial x$</code></td><td>$\\partial f / \\partial x$</td></tr>
              <tr><td>สูตร Quadratic Formula</td><td class="text-start mathjax_ignore"><code>$$&#8203;x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$$</code></td><td>$\\displaystyle x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$</td></tr>
            </tbody>
          </table>
        </div>

        <!-- TAB 3: ตรรกศาสตร์ / เซต / เมทริกซ์ -->
        <div class="tab-pane fade" id="mg-logic">
          <table class="table table-sm table-bordered table-hover mb-0 text-center align-middle">
            <thead class="table-light"><tr><th style="width:25%">สูตรที่ต้องการ</th><th style="width:40%">วิธีพิมพ์</th><th>ผลลัพธ์ที่ได้</th></tr></thead>
            <tbody>
              <tr><td colspan="3" class="fw-bold bg-primary bg-opacity-10 text-primary">— ตรรกศาสตร์ (Logic) —</td></tr>
              <tr><td>นิเสธ ¬P</td><td class="text-start mathjax_ignore"><code>$&#8203;\\neg P$</code></td><td>$\\neg P$</td></tr>
              <tr><td>และ P∧Q</td><td class="text-start mathjax_ignore"><code>$&#8203;P \\land Q$</code></td><td>$P \\land Q$</td></tr>
              <tr><td>หรือ P∨Q</td><td class="text-start mathjax_ignore"><code>$&#8203;P \\lor Q$</code></td><td>$P \\lor Q$</td></tr>
              <tr><td>ถ้า..แล้ว.. P→Q</td><td class="text-start mathjax_ignore"><code>$&#8203;P \\rightarrow Q$</code></td><td>$P \\rightarrow Q$</td></tr>
              <tr><td>ก็ต่อเมื่อ P↔Q</td><td class="text-start mathjax_ignore"><code>$&#8203;P \\leftrightarrow Q$</code></td><td>$P \\leftrightarrow Q$</td></tr>
              <tr><td>สมมูล P≡Q</td><td class="text-start mathjax_ignore"><code>$&#8203;P \\equiv Q$</code></td><td>$P \\equiv Q$</td></tr>
              <tr><td>สำหรับทุก ∀x</td><td class="text-start mathjax_ignore"><code>$&#8203;\\forall x$</code></td><td>$\\forall x$</td></tr>
              <tr><td>มีบางตัว ∃x</td><td class="text-start mathjax_ignore"><code>$&#8203;\\exists x$</code></td><td>$\\exists x$</td></tr>
              <tr><td colspan="3" class="fw-bold bg-success bg-opacity-10 text-success">— ทฤษฎีเซต (Set Theory) —</td></tr>
              <tr><td>สมาชิก x∈A</td><td class="text-start mathjax_ignore"><code>$&#8203;x \\in A$</code></td><td>$x \\in A$</td></tr>
              <tr><td>ไม่เป็นสมาชิก x∉A</td><td class="text-start mathjax_ignore"><code>$&#8203;x \\notin A$</code></td><td>$x \\notin A$</td></tr>
              <tr><td>ยูเนียน A∪B</td><td class="text-start mathjax_ignore"><code>$&#8203;A \\cup B$</code></td><td>$A \\cup B$</td></tr>
              <tr><td>อินเตอร์เซกชัน A∩B</td><td class="text-start mathjax_ignore"><code>$&#8203;A \\cap B$</code></td><td>$A \\cap B$</td></tr>
              <tr><td>สับเซต A⊂B</td><td class="text-start mathjax_ignore"><code>$&#8203;A \\subset B$</code></td><td>$A \\subset B$</td></tr>
              <tr><td>เซตว่าง ∅</td><td class="text-start mathjax_ignore"><code>$&#8203;\\varnothing$</code></td><td>$\\varnothing$</td></tr>
              <tr><td>เซตประกอบ A'</td><td class="text-start mathjax_ignore"><code>$&#8203;A^c$</code></td><td>$A^c$</td></tr>
              <tr><td colspan="3" class="fw-bold bg-warning bg-opacity-10 text-warning">— เมทริกซ์ (Matrix) —</td></tr>
              <tr><td>เมทริกซ์วงเล็บมน</td><td class="text-start mathjax_ignore"><code>$&#8203;\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$</code></td><td>$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$</td></tr>
              <tr><td>เมทริกซ์วงเล็บเหลี่ยม</td><td class="text-start mathjax_ignore"><code>$&#8203;\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$</code></td><td>$\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$</td></tr>
              <tr><td>ดีเทอร์มิแนนต์</td><td class="text-start mathjax_ignore"><code>$&#8203;\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}$</code></td><td>$\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}$</td></tr>
              <tr><td>เวกเตอร์</td><td class="text-start mathjax_ignore"><code>$&#8203;\\vec{v}$</code> หรือ <code>$&#8203;\\overrightarrow{AB}$</code></td><td>$\\vec{v}$ หรือ $\\overrightarrow{AB}$</td></tr>
            </tbody>
          </table>
        </div>

        <!-- TAB 4: เคมี -->
        <div class="tab-pane fade" id="mg-chem">
          <p class="text-muted small mb-2">ใช้ <code>\\text{}</code> ครอบสัญลักษณ์ธาตุเพื่อให้แสดงผลตรงตามตัวอักษร</p>
          <table class="table table-sm table-bordered table-hover mb-0 text-center align-middle">
            <thead class="table-light"><tr><th style="width:25%">สูตรที่ต้องการ</th><th style="width:40%">วิธีพิมพ์</th><th>ผลลัพธ์ที่ได้</th></tr></thead>
            <tbody>
              <tr><td>น้ำ H₂O</td><td class="text-start mathjax_ignore"><code>$&#8203;\\text{H}_2\\text{O}$</code></td><td>$\\text{H}_2\\text{O}$</td></tr>
              <tr><td>คาร์บอนไดออกไซด์ CO₂</td><td class="text-start mathjax_ignore"><code>$&#8203;\\text{CO}_2$</code></td><td>$\\text{CO}_2$</td></tr>
              <tr><td>ไอออน Na⁺</td><td class="text-start mathjax_ignore"><code>$&#8203;\\text{Na}^+$</code></td><td>$\\text{Na}^+$</td></tr>
              <tr><td>ไอออน SO₄²⁻</td><td class="text-start mathjax_ignore"><code>$&#8203;\\text{SO}_4^{2-}$</code></td><td>$\\text{SO}_4^{2-}$</td></tr>
              <tr><td>ลูกศรปฏิกิริยา →</td><td class="text-start mathjax_ignore"><code>$&#8203;\\rightarrow$</code></td><td>$\\rightarrow$</td></tr>
              <tr><td>ลูกศรผันกลับ ⇌</td><td class="text-start mathjax_ignore"><code>$&#8203;\\rightleftharpoons$</code></td><td>$\\rightleftharpoons$</td></tr>
              <tr><td>ความร้อน Δ</td><td class="text-start mathjax_ignore"><code>$&#8203;\\Delta$</code></td><td>$\\Delta$</td></tr>
              <tr><td>สมการเผาไหม้</td><td class="text-start mathjax_ignore"><code>$&#8203;\\text{CH}_4 + 2\\text{O}_2 \\rightarrow \\text{CO}_2 + 2\\text{H}_2\\text{O}$</code></td><td>$\\text{CH}_4 + 2\\text{O}_2 \\rightarrow \\text{CO}_2 + 2\\text{H}_2\\text{O}$</td></tr>
              <tr><td>สมการสังเคราะห์</td><td class="text-start mathjax_ignore"><code>$&#8203;2\\text{H}_2 + \\text{O}_2 \\xrightarrow{\\Delta} 2\\text{H}_2\\text{O}$</code></td><td>$2\\text{H}_2 + \\text{O}_2 \\xrightarrow{\\Delta} 2\\text{H}_2\\text{O}$</td></tr>
            </tbody>
          </table>
        </div>

        <!-- TAB 5: ฟิสิกส์ -->
        <div class="tab-pane fade" id="mg-physics">
          <table class="table table-sm table-bordered table-hover mb-0 text-center align-middle">
            <thead class="table-light"><tr><th style="width:25%">สูตรที่ต้องการ</th><th style="width:40%">วิธีพิมพ์</th><th>ผลลัพธ์ที่ได้</th></tr></thead>
            <tbody>
              <tr><td colspan="3" class="fw-bold bg-primary bg-opacity-10 text-primary">— สัญลักษณ์กรีก (Greek Symbols) —</td></tr>
              <tr><td>อัลฟา α</td><td class="text-start mathjax_ignore"><code>$&#8203;\\alpha$</code></td><td>$\\alpha$</td></tr>
              <tr><td>เบตา β</td><td class="text-start mathjax_ignore"><code>$&#8203;\\beta$</code></td><td>$\\beta$</td></tr>
              <tr><td>เดลตา δ / Δ</td><td class="text-start mathjax_ignore"><code>$&#8203;\\delta$</code> / <code>$&#8203;\\Delta$</code></td><td>$\\delta$ / $\\Delta$</td></tr>
              <tr><td>เซตา θ (มุม)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\theta$</code></td><td>$\\theta$</td></tr>
              <tr><td>แลมดา λ</td><td class="text-start mathjax_ignore"><code>$&#8203;\\lambda$</code></td><td>$\\lambda$</td></tr>
              <tr><td>โอเมกา ω / Ω</td><td class="text-start mathjax_ignore"><code>$&#8203;\\omega$</code> / <code>$&#8203;\\Omega$</code></td><td>$\\omega$ / $\\Omega$</td></tr>
              <tr><td colspan="3" class="fw-bold bg-success bg-opacity-10 text-success">— สูตรฟิสิกส์ทั่วไป —</td></tr>
              <tr><td>มุมองศา °</td><td class="text-start mathjax_ignore"><code>$&#8203;45^\\circ$</code></td><td>$45^\\circ$</td></tr>
              <tr><td>สูตร F = ma</td><td class="text-start mathjax_ignore"><code>$&#8203;F = ma$</code></td><td>$F = ma$</td></tr>
              <tr><td>สูตร E = mc²</td><td class="text-start mathjax_ignore"><code>$&#8203;E = mc^2$</code></td><td>$E = mc^2$</td></tr>
              <tr><td>ความดัน P = F/A</td><td class="text-start mathjax_ignore"><code>$&#8203;P = \\frac{F}{A}$</code></td><td>$P = \\frac{F}{A}$</td></tr>
            </tbody>
          </table>
        </div>

        <!-- TAB 6: ตรีโกณมิติ -->
        <div class="tab-pane fade" id="mg-trig">
          <table class="table table-sm table-bordered table-hover mb-0 text-center align-middle">
            <thead class="table-light"><tr><th style="width:25%">สูตรที่ต้องการ</th><th style="width:40%">วิธีพิมพ์</th><th>ผลลัพธ์ที่ได้</th></tr></thead>
            <tbody>
              <tr><td>sin θ</td><td class="text-start mathjax_ignore"><code>$&#8203;\\sin\\theta$</code></td><td>$\\sin\\theta$</td></tr>
              <tr><td>cos θ</td><td class="text-start mathjax_ignore"><code>$&#8203;\\cos\\theta$</code></td><td>$\\cos\\theta$</td></tr>
              <tr><td>tan θ</td><td class="text-start mathjax_ignore"><code>$&#8203;\\tan\\theta$</code></td><td>$\\tan\\theta$</td></tr>
              <tr><td>sin⁻¹ (arcsin)</td><td class="text-start mathjax_ignore"><code>$&#8203;\\sin^{-1}x$</code> หรือ <code>$&#8203;\\arcsin x$</code></td><td>$\\sin^{-1}x$ หรือ $\\arcsin x$</td></tr>
              <tr><td>กฎไซน์</td><td class="text-start mathjax_ignore"><code>$&#8203;\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$</code><br></td><td>$\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$</td></tr>
              <tr><td>มุมเรเดียน</td><td class="text-start mathjax_ignore"><code>$&#8203;\\frac{\\pi}{4}$</code> rad = 45°</td><td>$\\frac{\\pi}{4}$ rad = 45°</td></tr>
            </tbody>
          </table>
        </div>

      </div>
    </div>
`;

  Swal.fire({
    title: '<i class="bi bi-patch-question-fill text-info"></i> คู่มือเขียนสูตรคณิต-วิทย์ & Markdown',
    html: html,
    width: '800px',
    confirmButtonText: '<i class="bi bi-check-circle"></i> รับทราบ',
    confirmButtonColor: '#4f46e5',
    didOpen: () => {
      triggerMathJax(Swal.getHtmlContainer());
    }
  });
}
function editExamAction(examId) {
  var exam = localExamBankStore.find(function(e) { return e.examId === examId; });
  if (!exam) return;
  document.getElementById('form-exam-id').value = exam.examId;
  document.getElementById('form-exam-name').value = exam.examName;
  document.getElementById('form-exam-term').value = exam.term;
  document.getElementById('form-exam-type').value = exam.type;
  document.getElementById('form-exam-time').value = exam.timeLimit;
  var pinEl = document.getElementById('form-exam-pin');
  if (pinEl) pinEl.value = (exam.examPin && /^\d{4}$/.test(exam.examPin)) ? exam.examPin : '';
  document.getElementById('questions-container').innerHTML = '';
  document.getElementById('examModalTitle').innerHTML = '<i class="bi bi-pencil-square"></i> แก้ไขชุดข้อสอบ: ' + escapeHtml(exam.examName);
  var selectSubj = document.getElementById('form-subject-id');
  selectSubj.innerHTML = '<option value="">-- เลือกวิชา --</option>';
  teacherAllowedSubjects.forEach(sub => selectSubj.innerHTML += `<option value="${escapeHtml(sub.id)}">${escapeHtml(sub.id)} - ${escapeHtml(sub.name)}</option>`);
  selectSubj.value = exam.subjectId || '';
  handleFormSubjectChange();
  setTimeout(() => {
    var examRoomsArr = exam.rooms ? exam.rooms.split(',') : [];
    examRoomsArr.forEach(room => { var cb = document.getElementById('form-cb-' + room.trim()); if (cb) cb.checked = true; });
  }, 200);
  try {
    var questions = JSON.parse(exam.questionsJson);
    if (questions.length === 0) addNewQuestionField();
    else questions.forEach(function(q) { addNewQuestionField(q); });
  } catch(err) { addNewQuestionField(); }
  _examFormDirty = false;
  bindExamFormDirtyTracker();
  var draftBanner = document.getElementById('exam-draft-banner');
  if (draftBanner) { draftBanner.classList.add('d-none'); draftBanner.classList.remove('d-flex'); }
  if (!examFormModalInstance) examFormModalInstance = new bootstrap.Modal(document.getElementById('examFormModal'), { focus: false, backdrop: 'static' });
  examFormModalInstance.show();
}

function submitExamFormAction() {
  var examId = document.getElementById('form-exam-id').value;
  var examName = document.getElementById('form-exam-name').value.trim();
  var subjectId = document.getElementById('form-subject-id').value.trim();
  var term = document.getElementById('form-exam-term').value.trim();
  var type = document.getElementById('form-exam-type').value;
  var timeLimit = document.getElementById('form-exam-time').value;
  var selectedRooms = [];
  document.querySelectorAll('.form-room-cb:checked').forEach(cb => selectedRooms.push(cb.value));
  var rooms = selectedRooms.join(',');
  var formPin = document.getElementById('form-exam-pin') ? document.getElementById('form-exam-pin').value.trim() : '';
  if (selectedRooms.length > 0) {
    if (!/^\d{4}$/.test(formPin)) {
      if (document.getElementById('form-exam-pin')) document.getElementById('form-exam-pin').focus();
      return Swal.fire({
        icon: 'warning',
        title: 'ยังไม่ได้ระบุรหัส PIN 4 หลัก',
        text: 'เนื่องจากมีการเลือกห้องเรียนในการเปิดสอบ กรุณาระบุรหัส PIN เป็นตัวเลข 4 หลักด้วย หรือยกเลิกการเลือกห้องเพื่อมอบหมายภายหลัง',
        confirmButtonText: 'ตกลง',
        confirmButtonColor: '#4f46e5'
      });
    }
  }
  if (!examName || !timeLimit) return Swal.fire('แจ้งเตือน', 'กรุณากรอกชื่อชุดข้อสอบและเวลาให้ครบถ้วน', 'warning');
  var questionNodes = document.querySelectorAll('.question-item-node');
  var questionsArray = [];
  for (var i = 0; i < questionNodes.length; i++) {
    var questionObj = serializeQuestionNode(questionNodes[i], i);
    if (!questionObj) return;
    questionsArray.push(questionObj);
  }
  var realQCount = questionsArray.filter(function(q) { return q.type !== 'section_header'; }).length;
  if (realQCount === 0) {
    return Swal.fire('แจ้งเตือน', 'กรุณาเพิ่มข้อคำถามจริงอย่างน้อย 1 ข้อก่อนบันทึกชุดข้อสอบ (ไม่นับหัวข้อตอน)', 'warning');
  }
  var questionsJsonStr = JSON.stringify(questionsArray);
  if (questionsJsonStr.length > 49500) {
    return Swal.fire({
      icon: 'warning',
      title: 'ข้อมูลข้อสอบมีขนาดใหญ่เกินกำหนด',
      text: 'จำนวนข้อสอบหรือข้อความยาวเกินขีดจำกัดของเซลล์ ฐานข้อมูลกลาง (49,500 ตัวอักษร) กรุณาลดจำนวนข้อหรือแบ่งชุดข้อสอบ',
      confirmButtonText: 'ตกลง'
    });
  }
  var payload = {
    token: currentUser ? currentUser.token : '',
    examId: examId, examName: examName, subjectId: subjectId, term: term, type: type,
    timeLimit: parseInt(timeLimit), rooms: rooms, examPin: formPin, teacherId: currentUser.uid, teacherName: currentUser.name,
    questionsJson: questionsJsonStr
  };
  Swal.fire({ title: 'กำลังบันทึก...', didOpen: function() { Swal.showLoading(); }, allowOutsideClick: false });
  google.script.run
    .withSuccessHandler(function(res) {
      if (res.success) {
        _examFormDirty = false;
      var admSearch = document.getElementById('admin-search-student');
      if (admSearch) admSearch.value = '';
        clearTeacherExamDraft(false);
        Swal.fire('สำเร็จ', res.message, 'success');
        examFormModalInstance.hide();
        loadTeacherExamsTable();
        loadActivityLog();
      }
      else { Swal.fire('ล้มเหลว', res.message, 'error'); }
    })
    .withFailureHandler(function(err) {
      Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
    })
    .saveTeacherExamV2(payload);
}

function getTeacherDraftKey() {
  return currentUser && currentUser.uid ? ('examAuthorDraft_' + currentUser.uid) : 'examAuthorDraft_guest';
}

function bindExamFormDirtyTracker() {
  if (_examFormDirtyBound) return;
  var modalEl = document.getElementById('examFormModal');
  if (!modalEl) return;
  _examFormDirtyBound = true;
  var markDirty = function(e) {
    if (e && e.target && e.target.id === 'bulk-exam-excel') return;
    _examFormDirty = true;
    if (_examDraftTimer) clearTimeout(_examDraftTimer);
    _examDraftTimer = setTimeout(saveTeacherExamDraft, 2000);
  };
  modalEl.addEventListener('input', markDirty);
  modalEl.addEventListener('change', markDirty);
}

function saveTeacherExamDraft() {
  try {
    var examId = document.getElementById('form-exam-id') ? document.getElementById('form-exam-id').value : '';
    if (examId) return; // สำรองแบบร่างเฉพาะการสร้างชุดข้อสอบใหม่
    var qNodes = document.querySelectorAll('#questions-container .question-item-node');
    var draftQuestions = [];
    for (var i = 0; i < qNodes.length; i++) {
      var qt = qNodes[i].getAttribute('data-qtype') || 'objective';
      var qtxt = (qNodes[i].querySelector('.form-q-text') || {}).value || '';
      var qimg = (qNodes[i].querySelector('.form-q-image') || {}).value || '';
      var qsc = parseFloat((qNodes[i].querySelector('.form-q-score') || {}).value);
      var qObj = { type: qt, question: qtxt, q_image: qimg, score: isNaN(qsc) ? 1 : qsc };
      if (['objective', 'reading', 'listening', 'imagebased'].indexOf(qt) !== -1) {
        var opts = [], optImgs = [], corr = [];
        qNodes[i].querySelectorAll('.form-choice-text').forEach(function(inp) { opts.push(inp.value || ''); });
        qNodes[i].querySelectorAll('.form-choice-image').forEach(function(inp) { optImgs.push(inp.value || ''); });
        qNodes[i].querySelectorAll('.check-correct-choice:checked, .radio-correct-choice:checked').forEach(function(cb) { corr.push(parseInt(cb.value, 10)); });
        qObj.options = opts;
        qObj.opt_images = optImgs;
        qObj.correct = corr.length <= 1 ? (corr[0] !== undefined ? corr[0] : 0) : corr;
        var pasEl = qNodes[i].querySelector('.form-q-passage');
        if (pasEl && pasEl.value) qObj.passage = pasEl.value;
      } else if (qt === 'truefalse') {
        var tfMulti = qNodes[i].querySelector('.check-tf-multi-switch');
        if (tfMulti && tfMulti.checked) {
          var tfItems = [];
          qNodes[i].querySelectorAll('.form-tf-statement-row').forEach(function(row) {
            var stTxt = (row.querySelector('.form-tf-stmt-text') || {}).value || '';
            var chR = row.querySelector('.form-tf-stmt-radio:checked');
            tfItems.push({ text: stTxt, correct: chR ? (chR.value === 'true') : true });
          });
          qObj.tfItems = tfItems;
        } else {
          var tfR = qNodes[i].querySelector('.radio-tf-correct:checked');
          if (tfR) qObj.correct = (tfR.value === 'true');
        }
      } else if (qt === 'fillinblank') {
        var fbEl = qNodes[i].querySelector('.form-q-fillblank');
        if (fbEl) qObj.correct = fbEl.value || '';
      } else if (qt === 'cloze') {
        var clEl = qNodes[i].querySelector('.form-q-clozeblanks');
        if (clEl && clEl.value) qObj.blanks = clEl.value.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
      } else if (qt === 'matching') {
        var pairs = [];
        qNodes[i].querySelectorAll('.form-matching-pair').forEach(function(pNode) {
          var l = (pNode.querySelector('.form-matching-left') || {}).value || '';
          var r = (pNode.querySelector('.form-matching-right') || {}).value || '';
          if (l || r) pairs.push({ left: l, right: r });
        });
        qObj.pairs = pairs;
      }
      draftQuestions.push(qObj);
    }
    var draft = {
      savedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      examName: (document.getElementById('form-exam-name') || {}).value || '',
      subjectId: (document.getElementById('form-subject-id') || {}).value || '',
      term: (document.getElementById('form-exam-term') || {}).value || '',
      type: (document.getElementById('form-exam-type') || {}).value || 'กลางภาค',
      timeLimit: (document.getElementById('form-exam-time') || {}).value || '60',
      questions: draftQuestions
    };
    localStorage.setItem(getTeacherDraftKey(), JSON.stringify(draft));
  } catch(e) {}
}

function checkTeacherExamDraft() {
  var banner = document.getElementById('exam-draft-banner');
  if (!banner) return;
  try {
    var raw = localStorage.getItem(getTeacherDraftKey());
    if (!raw) {
      banner.classList.add('d-none');
      banner.classList.remove('d-flex');
      return;
    }
    var draft = JSON.parse(raw);
    if (draft && (draft.examName || (draft.questions && draft.questions.some(function(q) { return q.question && q.question.trim(); })))) {
      var timeEl = document.getElementById('exam-draft-time');
      if (timeEl) timeEl.textContent = draft.savedAt || '-';
      banner.classList.remove('d-none');
      banner.classList.add('d-flex');
    } else {
      banner.classList.add('d-none');
      banner.classList.remove('d-flex');
    }
  } catch(e) {
    banner.classList.add('d-none');
    banner.classList.remove('d-flex');
  }
}

function restoreTeacherExamDraft() {
  try {
    var raw = localStorage.getItem(getTeacherDraftKey());
    if (!raw) return;
    var draft = JSON.parse(raw);
    if (draft.examName !== undefined) document.getElementById('form-exam-name').value = draft.examName;
    if (draft.subjectId !== undefined) {
      document.getElementById('form-subject-id').value = draft.subjectId;
      handleFormSubjectChange();
    }
    if (draft.term !== undefined) document.getElementById('form-exam-term').value = draft.term;
    if (draft.type !== undefined) document.getElementById('form-exam-type').value = draft.type;
    if (draft.timeLimit !== undefined) document.getElementById('form-exam-time').value = draft.timeLimit;
    if (Array.isArray(draft.questions) && draft.questions.length > 0) {
      document.getElementById('questions-container').innerHTML = '';
      draft.questions.forEach(function(q) { addNewQuestionField(q); });
    }
    _examFormDirty = true;
    var banner = document.getElementById('exam-draft-banner');
    if (banner) { banner.classList.add('d-none'); banner.classList.remove('d-flex'); }
    showAppToast('กู้คืนแบบร่างแล้ว', 'นำเข้าข้อมูลที่พิมพ์ค้างไว้เรียบร้อย', 'success', 2500);
  } catch(e) {}
}

function clearTeacherExamDraft(showToast) {
  try { localStorage.removeItem(getTeacherDraftKey()); } catch(e) {}
  var banner = document.getElementById('exam-draft-banner');
  if (banner) { banner.classList.add('d-none'); banner.classList.remove('d-flex'); }
  if (showToast) showAppToast('ลบแบบร่างแล้ว', 'ล้างข้อมูลแบบร่างในเครื่องเรียบร้อย', 'info', 2000);
}

function confirmCloseExamModal() {
  if (!_examFormDirty) {
    if (examFormModalInstance) examFormModalInstance.hide();
    return;
  }
  Swal.fire({
    icon: 'warning',
    title: 'ยังไม่ได้บันทึกข้อสอบ',
    text: 'มีการแก้ไขข้อสอบค้างอยู่ หากปิดหน้าต่างตอนนี้การเปลี่ยนแปลงที่ยังไม่บันทึกจะยังไม่ถูกอัปโหลดขึ้นระบบ ต้องการปิดหน้าต่างหรือไม่?',
    showCancelButton: true,
    confirmButtonText: 'ปิดหน้าต่าง',
    confirmButtonColor: '#dc2626',
    cancelButtonText: 'กลับไปแก้ไขต่อ'
  }).then(function(r) {
    if (r.isConfirmed) {
      _examFormDirty = false;
      var admSearch = document.getElementById('admin-search-student');
      if (admSearch) admSearch.value = '';
      if (examFormModalInstance) examFormModalInstance.hide();
    }
  });
}

function downloadExcelTemplate() { downloadExcelTemplateV2(); }
function handleExcelUpload(input) { handleExcelUploadV2(input); }

function downloadExcelTemplateV2() {
  var ws_data = [
    ['ประเภท (objective/subjective)','โจทย์คำถาม','URL รูปภาพ/สื่อโจทย์ (เว้นได้)','ตัวเลือก 1','URL รูป/สื่อตัวเลือก 1','ตัวเลือก 2','URL รูป/สื่อตัวเลือก 2','ตัวเลือก 3','URL รูป/สื่อตัวเลือก 3','ตัวเลือก 4','URL รูป/สื่อตัวเลือก 4','เฉลย (เลข 1-4)','คะแนน'],
    ['objective','ข้อใดคือเมืองหลวงของประเทศไทย?','','เชียงใหม่','','กรุงเทพมหานคร','','ภูเก็ต','','ชลบุรี','',2,1],
    ['subjective','จงอธิบายขั้นตอนการทำงานของระบบหายใจอย่างละเอียด','','','','','','','','','','',5]
  ];
  var ws = XLSX.utils.aoa_to_sheet(ws_data);
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ExamTemplate');
  XLSX.writeFile(wb, 'เทมเพลตนำเข้าข้อสอบ.xlsx');
}

function handleExcelUploadV2(input) {
  var file = input.files[0]; if (!file) return;
  var reader = new FileReader();
  Swal.fire({ title: 'กำลังอ่านไฟล์ Excel...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
  reader.onerror = function() {
    input.value = '';
    Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถอ่านไฟล์ได้ กรุณาลองใหม่อีกครั้ง', 'error');
  };
  reader.onload = function(e) {
    try {
      var data = new Uint8Array(e.target.result);
      var workbook = XLSX.read(data, { type: 'array' });
      var firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      var excelRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      var importCount = 0;
      var parseCorrectIdx = function(rawVal) {
        var s = String(rawVal || '').trim().toUpperCase();
        var map = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'ก': 0, 'ข': 1, 'ค': 2, 'ง': 3 };
        if (map[s] !== undefined) return map[s];
        var num = parseInt(s, 10);
        if (!isNaN(num)) return Math.max(0, Math.min(3, num - 1));
        return 0;
      };
      for (var i = 1; i < excelRows.length; i++) {
        var row = excelRows[i];
        if (!row || row.length === 0 || !row[1]) continue;
        var qType = String(row[0] || 'objective').trim().toLowerCase();
        var isEssay = (qType === 'subjective' || qType === 'essay' || qType === 'อัตนัย');
        var qData = {
          type: isEssay ? 'essay' : 'objective',
          question: String(row[1] || ''), q_image: String(row[2] || ''),
          score: (!isNaN(parseFloat(row[12])) && parseFloat(row[12]) >= 0) ? Math.round(parseFloat(row[12]) * 10000) / 10000 : 1
        };
        if (qData.type === 'objective') {
          qData.options = [String(row[3]||''), String(row[5]||''), String(row[7]||''), String(row[9]||'')];
          qData.opt_images = [String(row[4]||''), String(row[6]||''), String(row[8]||''), String(row[10]||'')];
          qData.correct = parseCorrectIdx(row[11]);
        }
        addNewQuestionField(qData);
        importCount++;
      }
      _examFormDirty = true;
      Swal.fire('สำเร็จ', `นำเข้าข้อสอบสำเร็จจำนวน ${importCount} ข้อ<br><small>กรุณาเลื่อนลงมาตรวจสอบความถูกต้องและกด "บันทึกชุดข้อสอบ"</small>`, 'success');
    } catch (errExcel) {
      Swal.fire('ไฟล์ไม่ถูกต้อง', 'ไม่สามารถอ่านไฟล์ Excel นี้ได้: ' + (errExcel.message || errExcel), 'error');
    } finally {
      input.value = '';
    }
  };
  reader.readAsArrayBuffer(file);
}

function openAssignModal(examId) {
  var exam = localExamBankStore.find(e => e.examId === examId);
  if (!exam) return;
  document.getElementById('modal-exam-id').value = exam.examId;
  document.getElementById('modal-tch-subject').value = exam.subjectId || '';
  document.getElementById('modal-tch-term').value = exam.term || '';
  document.getElementById('modal-tch-type').value = exam.type || 'กลางภาค';
  document.getElementById('modal-tch-time').value = exam.timeLimit || '';
  document.getElementById('modal-tch-pin').value = (exam.examPin && /^\d{4}$/.test(exam.examPin)) ? exam.examPin : '';
  handleModalSubjectChange();
  setTimeout(() => {
    exam.assignedRooms.forEach(room => { var cb = document.getElementById('modal-cb-' + room); if (cb) cb.checked = true; });
  }, 200);
  assignModalInstance.show();
}

function handleModalSubjectChange() {
  var subId = document.getElementById('modal-tch-subject').value;
  var container = document.getElementById('modal-tch-rooms'); container.innerHTML = '';
  var target = teacherAllowedSubjects.find(s => s.id === subId);
  if (target && target.rooms.length > 0) {
    target.rooms.forEach(room => { container.innerHTML += `<div class="form-check my-1"><input class="form-check-input modal-room-cb" type="checkbox" value="${escapeHtml(room)}" id="modal-cb-${escapeHtml(room)}"><label class="form-check-label" for="modal-cb-${escapeHtml(room)}">ห้อง ${escapeHtml(room)}</label></div>`; });
  } else { container.innerHTML = '<span class="text-danger small">วิชานี้ยังไม่มีการระบุห้องจากแอดมิน</span>'; }
}

function saveAssignmentAction() {
  var examId = document.getElementById('modal-exam-id').value;
  var subjectId = document.getElementById('modal-tch-subject').value;
  var term = document.getElementById('modal-tch-term').value.trim();
  var type = document.getElementById('modal-tch-type').value;
  var timeLimit = document.getElementById('modal-tch-time').value;
  var examPin = document.getElementById('modal-tch-pin').value.trim(); // รับค่ารหัสผ่าน
  
  var selectedRooms = [];
  document.querySelectorAll('.modal-room-cb:checked').forEach(cb => selectedRooms.push(cb.value));
  
  if (!subjectId || !term || !timeLimit || selectedRooms.length === 0) {
    return Swal.fire('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุข้อมูลและเลือกห้องอย่างน้อย 1 ห้อง', 'warning');
  }
  
  // บังคับ PIN 4 หลักเสมอ: ห้ามเว้นว่าง และต้องเป็นตัวเลขเท่านั้น
  if (!examPin) {
    document.getElementById('modal-tch-pin').focus();
    return Swal.fire({
      icon: 'warning',
      title: 'ยังไม่ได้ตั้งรหัส PIN',
      text: 'กรุณาตั้งรหัสเข้าสอบ (PIN) เป็นตัวเลข 4 หลัก ห้ามเว้นว่าง เพื่อความปลอดภัย',
      confirmButtonText: 'ตกลง',
      confirmButtonColor: '#4f46e5'
    });
  }

  if (!/^\d{4}$/.test(examPin)) {
    document.getElementById('modal-tch-pin').focus();
    return Swal.fire({
      icon: 'warning',
      title: 'รหัส PIN ไม่ถูกต้อง',
      text: 'รหัสเข้าสอบต้องเป็นตัวเลขเท่านั้น จำนวน 4 หลักพอดี (เช่น 1234 หรือ 9876)',
      confirmButtonText: 'ตกลง',
      confirmButtonColor: '#4f46e5'
    });
  }

  var assignData = { subjectId: subjectId, term: term, type: type, timeLimit: timeLimit, rooms: selectedRooms, examPin: examPin };
  Swal.fire({ title: 'กำลังบันทึก...', didOpen: function() { Swal.showLoading(); }, allowOutsideClick: false });
  google.script.run
    .withSuccessHandler(function(res) {
      if (res.success) { Swal.fire('สำเร็จ', res.message, 'success'); assignModalInstance.hide(); loadTeacherExamsTable(); }
      else { Swal.fire('ข้อผิดพลาด', res.message, 'error'); }
    })
    .withFailureHandler(function(err) {
      Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
    })
    .teacherAssignExamToRooms(currentUser ? currentUser.token : '', examId, currentUser.uid, assignData);
}

function unassignTeacherExam(examId) {
  Swal.fire({ title: 'ยืนยันการยกเลิกมอบหมาย?', text: 'นักเรียนในห้องที่ถูกมอบหมายทั้งหมดจะไม่สามารถมองเห็นหรือเข้าสอบชุดนี้ได้อีกต่อไป', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ffc107' }).then(function(result) {
    if (result.isConfirmed) {
      Swal.fire({ title: 'กำลังดำเนินการ...', didOpen: function() { Swal.showLoading(); } });
      google.script.run
        .withSuccessHandler(function(res) {
          if (res.success) { Swal.fire('สำเร็จ', res.message, 'success'); loadTeacherExamsTable(); }
          else { Swal.fire('ข้อผิดพลาด', res.message, 'error'); }
        })
        .withFailureHandler(function(err) {
          Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
        })
        .teacherUnassignExam(currentUser ? currentUser.token : '', examId, (currentUser && currentUser.uid) ? currentUser.uid : '');
    }
  });
}

function deleteTeacherExam(examId) {
  Swal.fire({ title: 'ยืนยันการลบ?', text: 'หากลบแล้ว ข้อสอบจะหายไปจากคลังและห้องสอบ สื่อมัลติมีเดียที่อัปโหลดใน Drive ก็จะถูกลบด้วย', icon: 'warning', showCancelButton: true }).then(function(res) {
    if (res.isConfirmed) {
      Swal.fire({ title: 'กำลังลบ...', didOpen: function() { Swal.showLoading(); } });
      google.script.run
        .withSuccessHandler(function(r) {
          r.success
            ? (Swal.fire('สำเร็จ', r.message, 'success'), loadTeacherExamsTable(), loadActivityLog())
            : Swal.fire('เตือน', r.message, 'error');
        })
        .withFailureHandler(function(err) {
          Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
        })
        .teacherDeleteExam(currentUser ? currentUser.token : '', examId, currentUser.uid);
    }
  });
}

function loadTeacherReport() {
  document.getElementById('tbl-teacher-report').innerHTML = '<tr><td colspan="8" class="text-center"><div class="spinner-border spinner-border-sm text-primary me-2"></div>กำลังโหลดข้อมูล...</td></tr>';
  google.script.run
    .withSuccessHandler(function(data) {
      globalTeacherReportData = data.report;
      var selSubj = document.getElementById('tch-filter-subj');
      selSubj.innerHTML = '<option value="ALL">ทุกวิชา</option>';
      data.subjects.forEach(function(s) { if (s) selSubj.innerHTML += `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`; });
      var selRoom = document.getElementById('tch-filter-room');
      selRoom.innerHTML = '<option value="ALL">ทุกห้อง</option>';
      data.rooms.forEach(function(r) { if (r) selRoom.innerHTML += `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`; });
      renderTeacherReportTable(globalTeacherReportData);
    })
    .withFailureHandler(function(err) {
      document.getElementById('tbl-teacher-report').innerHTML =
        '<tr><td colspan="8" class="text-center text-danger"><i class="bi bi-exclamation-triangle-fill me-1"></i>โหลดรายงานไม่สำเร็จ กรุณารีเฟรชหน้า</td></tr>';
    })
    .teacherGetReportData(currentUser ? currentUser.token : '', currentUser.uid);
}

function filterTeacherReport() {
  var fSubj = document.getElementById('tch-filter-subj').value;
  var fRoom = document.getElementById('tch-filter-room').value;
  renderTeacherReportTable(globalTeacherReportData.filter(r => (fSubj === 'ALL' || r.subjName === fSubj) && (fRoom === 'ALL' || r.room === fRoom)));
}

function renderTeacherReportTable(list) {
  var html = '';
  list.sort((a, b) => {
    if (a.room !== b.room) return (a.room || '').localeCompare(b.room || '');
    return (parseInt(a.no) || 0) - (parseInt(b.no) || 0);
  }).forEach(r => {
    var safeStuId = String(r.stuId || '').replace(/'/g, "\\'");
    var safeExamId = String(r.examId || '').replace(/'/g, "\\'");
    var encodedAns = encodeURIComponent(r.answersJson || '[]');
    var violBadge = (r.violations && r.violations > 0)
      ? `<span class="badge ms-1" style="background:#dc2626; color:#ffffff;" title="พบการออกนอกหน้าจอ/ฝ่าฝืนระหว่างสอบ">ฝ่าฝืน ${r.violations}</span>`
      : '';
    html += `<tr>
      <td>${escapeHtml(r.no||'-')}</td><td>${escapeHtml(r.stuId)}</td><td>${escapeHtml(r.name)}${violBadge}</td>
      <td><span class="badge bg-info text-dark">${escapeHtml(r.room)}</span></td>
      <td>${escapeHtml(r.subjName)}</td><td>${escapeHtml(r.examName)}</td>
      <td class="text-center fw-bold text-primary">${r.score}</td>
      <td class="text-center">
        <button class="btn btn-sm btn-outline-info" data-json="${encodedAns}" onclick="viewStudentAnswers('${safeStuId}', '${safeExamId}', this.getAttribute('data-json'))">
          <i class="bi bi-pencil-square"></i> ตรวจ
        </button>
      </td>
    </tr>`;
  });
  document.getElementById('tbl-teacher-report').innerHTML = html || '<tr><td colspan="8" class="text-center text-muted">ยังไม่มีข้อมูลการสอบ</td></tr>';
}

function viewStudentAnswers(stuId, examId, encodedJson) {
  if (!studentAnswersModalInstance) studentAnswersModalInstance = new bootstrap.Modal(document.getElementById('modal-view-answers'), { focus: false });
  var container = document.getElementById('student-answers-container');
  var footerContainer = document.querySelector('#modal-view-answers .modal-footer');
  if (!footerContainer) {
    footerContainer = document.createElement('div');
    footerContainer.className = 'modal-footer bg-white';
    document.querySelector('#modal-view-answers .modal-content').appendChild(footerContainer);
  }
  try {
    var jsonStr = decodeURIComponent(encodedJson);
    var answers = jsonStr ? JSON.parse(jsonStr) : [];
    currentReviewStudent = { stuId: stuId, examId: examId, answers: answers };
    if (!answers || answers.length === 0) {
      container.innerHTML = '<div class="text-center text-muted p-4">ไม่มีข้อมูลคำตอบ</div>';
      footerContainer.innerHTML = `<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">ปิด</button>`;
      studentAnswersModalInstance.show(); return;
    }
    var autoGradedTypes = ['objective', 'reading', 'listening', 'imagebased', 'truefalse', 'fillinblank', 'cloze', 'matching', 'ordering', 'categorization', 'inlinecloze', 'hotspot', 'errorident', 'matrixgrid'];
    var objAnswers = answers.filter(function(a) { return autoGradedTypes.indexOf(a.type || 'objective') !== -1; });
    var subjAnswers = answers.filter(function(a) { return autoGradedTypes.indexOf(a.type || 'objective') === -1; });
    var html = '';
    if (objAnswers.length > 0) {
      html += `<h6 class="fw-bold text-primary border-bottom pb-2 mb-3"><i class="bi bi-ui-checks-grid"></i> สรุปการตรวจข้อสอบแบบอัตโนมัติ</h6>
               <div class="table-responsive mb-4 shadow-sm rounded">
                 <table class="table table-bordered table-hover table-sm align-middle text-center mb-0">
                   <thead class="table-primary"><tr><th>ข้อ</th><th class="text-start">โจทย์</th><th>คำตอบนักเรียน</th><th>เฉลย</th><th>คะแนน</th></tr></thead>
                   <tbody>`;
      objAnswers.forEach(function(ans, idx) {
        var isCorrect = ans.isCorrect;
        var isPartial = !isCorrect && (parseFloat(ans.scoreEarned) || 0) > 0;
        var icon = isCorrect ? '<i class="bi bi-check-circle-fill text-success fs-5"></i>' : (isPartial ? '<i class="bi bi-dash-circle-fill text-warning fs-5" title="ได้คะแนนบางส่วน"></i>' : '<i class="bi bi-x-circle-fill text-danger fs-5"></i>');
        var rowClass = isCorrect ? '' : (isPartial ? 'table-warning bg-opacity-10' : 'table-danger bg-opacity-10');
        var rawQ = ans.question || '';
        var shortQ = rawQ.length > 40 ? rawQ.substring(0, 40) + '...' : rawQ;
        html += `<tr class="${rowClass}"><td class="fw-bold text-muted">${idx+1}</td><td class="text-start math-content" title="${escapeHtml(rawQ)}">${renderMathMarkdown(shortQ)}</td>
                  <td class="${isCorrect?'text-success':'text-danger'} fw-bold math-content">${renderMathMarkdown(ans.studentAnswer || 'ไม่ได้ตอบ')}</td>
                  <td class="text-success math-content">${renderMathMarkdown(ans.correctAnswer || '-')}</td>
                  <td>${icon}<br><small>${formatScore(ans.scoreEarned)}/${formatScore(ans.fullScore)}</small></td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
    if (subjAnswers.length > 0) {
      html += `<h6 class="fw-bold text-primary border-bottom pb-2 mb-3 mt-4"><i class="bi bi-chat-left-text-fill"></i> คำตอบข้อเขียนและคำตอบสั้น (ครูผู้สอนประเมินและให้คะแนนเอง)</h6>`;
      answers.forEach(function(ans, originalIdx) {
        if (autoGradedTypes.indexOf(ans.type || 'objective') === -1) {
          html += `<div class="card mb-3 shadow-sm border-0 border-start border-4 border-info">
                    <div class="card-body bg-white rounded">
                      <h6 class="fw-bold text-dark mb-2">ข้อที่ ${originalIdx+1}. ${escapeHtml(ans.question)} <span class="badge bg-secondary ms-1">${escapeHtml(ans.type || 'essay')}</span></h6>
                      <div class="mb-2 p-3 rounded" style="background:#f1f8ff;white-space:pre-wrap;color:#004085;">${escapeHtml(ans.studentAnswer)}</div>
                      <div class="d-flex justify-content-between align-items-center bg-light p-2 rounded border border-warning border-opacity-50">
                        <span class="text-muted small">คะแนนเต็ม: <b>${formatScore(ans.fullScore||'-')}</b></span>
                        <div class="input-group input-group-sm" style="width:170px;">
                          <span class="input-group-text bg-warning text-dark fw-bold" style="cursor: pointer;" onclick="var inp=this.nextElementSibling; if(inp){inp.focus(); inp.select();}">ให้คะแนน</span>
                          <input type="text" inputmode="decimal" class="form-control text-center fw-bold subjective-score-input" data-idx="${originalIdx}" value="${formatScore(ans.scoreEarned||0)}" placeholder="0" onclick="this.select()" onfocus="this.select()" oninput="this.value = this.value.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1')">
                        </div>
                      </div>
                    </div>
                  </div>`;
        }
      });
    }
    container.innerHTML = html;
    var footerHtml = `<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">ปิดหน้าต่าง</button>`;
    if (subjAnswers.length > 0) footerHtml += `<button type="button" class="btn btn-success px-4 fw-bold" onclick="saveReviewScores()"><i class="bi bi-save-fill"></i> บันทึกคะแนน</button>`;
    footerContainer.innerHTML = footerHtml;
  } catch(e) {
    container.innerHTML = '<div class="alert alert-danger">เกิดข้อผิดพลาด: ' + escapeHtml(e.message) + '</div>';
    footerContainer.innerHTML = `<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">ปิด</button>`;
  }
  studentAnswersModalInstance.show();
  triggerMathJax(container);
}

function saveReviewScores() {
  const inputs = document.querySelectorAll('.subjective-score-input');
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i];
    const idx = parseInt(input.getAttribute('data-idx'), 10);
    const ans = currentReviewStudent.answers[idx];
    if (ans) {
      const val = parseFloat(input.value);
      if (isNaN(val) || val < 0) {
        Swal.fire('แจ้งเตือน', 'กรุณากรอกคะแนนเป็นตัวเลขที่ถูกต้องและไม่ต่ำกว่า 0', 'warning');
        return;
      }
      const maxScore = parseFloat(ans.fullScore) || 10;
      if (val > maxScore) {
        Swal.fire('แจ้งเตือน', 'คะแนนที่ให้ (' + val + ') เกินคะแนนเต็ม (' + maxScore + ' คะแนน)', 'warning');
        return;
      }
      ans.scoreEarned = Math.round(val * 10000) / 10000;
      ans.isCorrect = (ans.scoreEarned >= maxScore);
    }
  }
  let newTotalScore = 0;
  currentReviewStudent.answers.forEach(function(ans) {
    newTotalScore += (parseFloat(ans.scoreEarned) || 0);
  });
  newTotalScore = Math.round(newTotalScore * 100) / 100;
  const updatedJson = JSON.stringify(currentReviewStudent.answers);
  Swal.fire({ title: 'กำลังบันทึกคะแนน...', didOpen: function() { Swal.showLoading(); }, allowOutsideClick: false });
  google.script.run
    .withSuccessHandler(function(res) {
      if (res.success) { Swal.fire('สำเร็จ', res.message, 'success'); studentAnswersModalInstance.hide(); loadTeacherReport(); }
      else { Swal.fire('ข้อผิดพลาด', res.message, 'error'); }
    })
    .withFailureHandler(function(err) {
      Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
    })
    .teacherUpdateScore(currentUser ? currentUser.token : '', currentReviewStudent.stuId, currentReviewStudent.examId, newTotalScore, updatedJson);
}

function exportTeacherToExcel() {
  if (globalTeacherReportData.length === 0) return Swal.fire('เตือน', 'ไม่มีข้อมูลสำหรับดาวน์โหลด', 'warning');
  var rows = [['เลขที่','รหัสนักศึกษา','ชื่อ-สกุล','ห้อง','วิชา','ชื่อชุดข้อสอบ','คะแนน','การฝ่าฝืน','วันที่สอบ']];
  var fSubj = document.getElementById('tch-filter-subj').value;
  var fRoom = document.getElementById('tch-filter-room').value;
  globalTeacherReportData.filter(r => (fSubj==='ALL'||r.subjName===fSubj) && (fRoom==='ALL'||r.room===fRoom))
    .sort((a,b) => { if(a.room!==b.room) return (a.room||'').localeCompare(b.room||''); return (parseInt(a.no)||0)-(parseInt(b.no)||0); })
    .forEach(r => rows.push([
      sanitizeExcelCell(r.no), sanitizeExcelCell(r.stuId), sanitizeExcelCell(r.name),
      sanitizeExcelCell(r.room), sanitizeExcelCell(r.subjName), sanitizeExcelCell(r.examName),
      r.score, r.violations || 0, sanitizeExcelCell(r.date || '-')
    ]));
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Report');
  XLSX.writeFile(wb, `รายงานคะแนนสอบ_${currentUser.name}.xlsx`);
}

function printTeacherReportToPDF() {
  if (globalTeacherReportData.length === 0) return Swal.fire('เตือน', 'ไม่มีข้อมูลสำหรับพิมพ์', 'warning');
  var win = window.open('', '', 'height=800,width=1000');
  if (!win) return Swal.fire('เบราว์เซอร์บล็อกหน้าต่างพิมพ์', 'กรุณาอนุญาต Popup สำหรับเว็บไซต์นี้แล้วลองใหม่อีกครั้ง', 'warning');
  win.document.write('<html><head><title>Print Report</title><style>body{font-family:"Sarabun",sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #ddd;padding:8px;}</style></head><body>');
  win.document.write('<h2 style="text-align:center;">รายงานคะแนนสอบ</h2><h4 style="text-align:center;">ผู้สอน: ' + escapeHtml(currentUser.name) + '</h4><br>');
  win.document.write(document.getElementById('report-table-teacher-export').outerHTML);
  win.document.write('</body></html>');
  win.document.close(); win.focus();
  setTimeout(() => { win.print(); win.close(); }, 500);
}

// ==========================================
// 5. STUDENT FUNCTIONS
// ==========================================
function loadStudentExamsTable() {
  document.getElementById('lbl-student-room').innerText = currentUser.room;
  document.getElementById('tbl-student-exams').innerHTML = '<tr><td colspan="6" class="text-center"><div class="spinner-border spinner-border-sm text-primary me-2"></div>กำลังโหลดข้อมูลข้อสอบ...</td></tr>';
  google.script.run
    .withSuccessHandler(function(exams) {
      globalStudentExams = exams;
      var html = '';
      exams.forEach(function(e, idx) {
        var actionBtn = e.isTaken
          ? `<button class="btn btn-sm btn-secondary fw-bold" disabled><i class="bi bi-check-circle-fill"></i> สอบแล้ว</button>`
          : (e.isLocked
              ? `<button class="btn btn-sm fw-bold" style="background:#fef3c7; color:#0f172a; border:1px solid #f59e0b;" disabled><i class="bi bi-lock-fill"></i> ปิดสอบชั่วคราว</button>`
              : `<button class="btn btn-sm btn-primary fw-bold" onclick="startExamByIndex(${idx})"><i class="bi bi-play-circle-fill"></i> เข้าห้องสอบ</button>`);
        html += `<tr><td class="fw-bold">${escapeHtml(e.subjId)}</td><td>${escapeHtml(e.name)}</td><td>${escapeHtml(e.teacherName)}</td><td class="text-center">${escapeHtml(e.time)}</td><td class="text-center">${escapeHtml(e.totalQ)}</td><td class="text-center">${actionBtn}</td></tr>`;
      });
      document.getElementById('tbl-student-exams').innerHTML = html || '<tr><td colspan="6" class="text-center text-muted">ยังไม่มีข้อสอบสำหรับห้องเรียนของคุณ</td></tr>';
    })
    .withFailureHandler(function(err) {
      document.getElementById('tbl-student-exams').innerHTML =
        '<tr><td colspan="6" class="text-center text-danger"><i class="bi bi-exclamation-triangle-fill me-1"></i>โหลดข้อสอบไม่สำเร็จ กรุณารีเฟรชหน้าและลองใหม่</td></tr>';
    })
    .getStudentExams(currentUser ? currentUser.token : '', currentUser ? currentUser.room : '', currentUser ? currentUser.uid : '');
}

function startExamByIndex(idx) {
  if (globalStudentExams && globalStudentExams[idx]) {
    startExam(globalStudentExams[idx]);
  }
}

function randomizeArray(array) {
  var a = array.slice(); var i = a.length; var j, t;
  while (i) { j = Math.floor(Math.random() * i--); t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

// [SECURITY] ฟังก์ชันเข้าห้องสอบ — ตรวจสอบ PIN ฝั่ง Server
function startExam(exam) {
  const announceHtml = `
    <div class="text-start p-3 bg-light rounded-3 border mb-3 text-dark" style="font-size:0.88rem; line-height:1.65; text-align: left !important;">
      <div class="fw-bold text-primary mb-2.5 d-flex align-items-center gap-2 pb-2 border-bottom" style="font-size: 0.96rem;">
        <i class="bi bi-shield-check text-primary fs-5"></i> กติกาและข้อควรปฏิบัติในการสอบออนไลน์
      </div>
      <div class="d-flex flex-column gap-2 text-secondary">
        <div class="d-flex align-items-start gap-2">
          <span class="badge bg-danger rounded-pill flex-shrink-0 mt-0.5">ข้อห้าม</span>
          <div><b>ห้ามสลับแท็บ/หน้าจอ หรือออกจากโหมดเต็มหน้าจอ:</b> ระบบจะเปิดโหมดเต็มหน้าจออัตโนมัติ หากมีหน้าต่างภายนอกเด้ง ให้คลิกที่หน้าจอเพื่อกลับเข้าโหมดเต็มหน้าจอภายใน 5 วินาที (หรือ 3 วินาทีกรณีสลับแท็บ) จะไม่ถูกนับเป็นทุจริต — ฝ่าฝืนเกิน 3 ครั้งระบบจะส่งข้อสอบทันที</div>
        </div>
        <div class="d-flex align-items-start gap-2">
          <span class="badge bg-success rounded-pill flex-shrink-0 mt-0.5">ปลอดภัย</span>
          <div><b>ระบบบันทึกอัตโนมัติ (Auto-Save):</b> ทุกคำตอบและเวลาที่เหลือจะถูกบันทึกตลอดเวลา ไม่ต้องกังวลว่าคำตอบจะสูญหาย</div>
        </div>
        <div class="d-flex align-items-start gap-2">
          <span class="badge bg-info rounded-pill flex-shrink-0 mt-0.5">คำแนะนำ</span>
          <div><b>กรณีเน็ตหลุดชั่วคราวหรือเครื่องค้าง:</b> สามารถกดรีเฟรชหน้าจอ (F5) เพื่อทำข้อสอบต่อได้ทันที ข้อมูลที่ทำไว้จะถูกกู้คืนให้อัตโนมัติ</div>
        </div>
      </div>
    </div>
  `;

  if (exam.hasPin) {
    // มีรหัสผ่าน → ขอกรอก แล้วส่งยืนยันที่เซิร์ฟเวอร์
    Swal.fire({
      title: 'ยืนยันรหัสเข้าสอบ (PIN 4 หลัก)',
      html: announceHtml + '<div class="text-start small fw-bold text-secondary mt-3 mb-1">กรุณากรอกรหัส PIN ตัวเลข 4 หลักจากครูผู้สอน:</div>',
      input: 'text',
      inputAttributes: {
        maxlength: 4,
        inputmode: 'numeric',
        pattern: '[0-9]{4}',
        autocomplete: 'off',
        placeholder: '0000',
        style: 'text-align: center; font-size: 1.6rem; font-weight: bold; letter-spacing: 8px; color: #4f46e5;'
      },
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      confirmButtonText: 'เข้าห้องสอบ',
      cancelButtonText: 'ยกเลิก',
      didOpen: function() {
        var input = Swal.getInput();
        var confirmBtn = Swal.getConfirmButton();
        var tryNativeFs = function() {
          var v = input ? input.value.trim() : '';
          if (/^\d{4}$/.test(v) && typeof isFullscreenAllowed === 'function' && isFullscreenAllowed() && typeof requestExamFullscreen === 'function') {
            requestExamFullscreen();
          }
        };
        if (input) {
          input.addEventListener('input', function() {
            this.value = this.value.replace(/\D/g, '').slice(0, 4);
          });
          input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') tryNativeFs();
          });
        }
        if (confirmBtn) {
          confirmBtn.addEventListener('click', tryNativeFs, true);
        }
      },
      inputValidator: function(value) {
        if (!value || !/^\d{4}$/.test(value.trim())) return 'กรุณากรอกรหัส PIN เป็นตัวเลข 4 หลัก!';
      },
      preConfirm: function(value) {
        if (typeof isFullscreenAllowed === 'function' && isFullscreenAllowed() && typeof requestExamFullscreen === 'function') {
          requestExamFullscreen();
        }
        return value ? value.trim() : '';
      }
    }).then(function(result) {
      if (!result.isConfirmed) return;
      // ยืนยัน PIN กับเซิร์ฟเวอร์
      Swal.fire({ title: 'กำลังตรวจสอบรหัส PIN...', didOpen: function() { Swal.showLoading(); }, allowOutsideClick: false });
      google.script.run
         .withSuccessHandler(function(res) {
           if (res.success) {
             Swal.close();
             exam.enteredPin = result.value.trim();
             if (Array.isArray(res.questions)) {
               exam.questions = res.questions;
             }
             _startExamProcess(exam);
           } else {
             if (document.fullscreenElement && document.exitFullscreen) {
               document.exitFullscreen().catch(function() {});
             }
             Swal.fire('รหัสไม่ถูกต้อง', res.message || 'กรุณาลองใหม่อีกครั้ง', 'error');
           }
         })
         .withFailureHandler(function(err) {
           if (document.fullscreenElement && document.exitFullscreen) {
             document.exitFullscreen().catch(function() {});
           }
           Swal.fire('ข้อผิดพลาด', err.message, 'error');
         })
         .verifyExamPin(currentUser ? currentUser.token : '', exam.id, result.value.trim());
    });
  } else {
    // [SECURITY ENFORCEMENT] หากชุดข้อสอบยังไม่มีรหัส PIN ห้ามเข้าสอบโดยเด็ดขาด ป้องกันการเข้าสอบก่อนเวลา
    Swal.fire({
      icon: 'warning',
      title: 'ยังไม่เปิดให้เข้าสอบ',
      html: announceHtml + `<div class="p-3 bg-danger bg-opacity-10 rounded-3 text-start border border-danger border-opacity-25 mt-3">
        <div class="fw-bold text-danger mb-1"><i class="bi bi-shield-lock-fill me-1"></i> ยังไม่ได้กำหนดรหัส PIN เข้าสอบ</div>
        <div class="small text-secondary" style="line-height:1.5;">ชุดข้อสอบ <b>${exam.name || ''}</b> ยังไม่ได้เปิดการสอบ หรือครูผู้สอนยังไม่ได้กำหนดรหัส PIN 4 หลักประจำวิชา กรุณาติดต่อครูผู้สอนเพื่อขอรับรหัสเข้าสอบ</div>
      </div>`,
      confirmButtonText: 'รับทราบ',
      confirmButtonColor: '#4f46e5'
    });
  }
}

// ฟังก์ชันเริ่มกระบวนการสอบจริงๆ (เปลี่ยนชื่อจาก startExam เดิม มาเป็น _startExamProcess)
// ==========================================
// ANTI-CHEAT: ระบบป้องกันทุจริตระหว่างสอบ
// ==========================================

/** บันทึกคำตอบ + เวลาที่เหลือลง localStorage ทันทีที่ตอบ */
function autoSaveAnswers(remainingSeconds) {
  if (!currentExamData || !examInProgress) return;
  try {
    var saved = { examId: currentExamData.id, answers: {}, remainingSeconds: remainingSeconds || 0 };
    document.querySelectorAll('.question-student-node').forEach(function(card) {
      var origIdx = card.getAttribute('data-origindex');
      var qType = card.getAttribute('data-qtype');
      if (qType === 'section_header') return;
      if (['objective', 'reading', 'listening', 'imagebased'].indexOf(qType) !== -1) {
        var cbs = card.querySelectorAll('.student-choice-checkbox:checked');
        if (cbs.length > 0 || card.querySelector('.student-choice-checkbox')) {
          var vals = [];
          cbs.forEach(function(cb) { vals.push(cb.value); });
          saved.answers[origIdx] = { type: qType, val: vals, isMulti: true };
        } else {
          var checked = card.querySelector('.student-choice-radio:checked');
          if (checked) saved.answers[origIdx] = { type: qType, val: checked.value };
        }
      } else if (qType === 'truefalse') {
        var multiRows = card.querySelectorAll('.student-tf-statement-row');
        if (multiRows.length > 0) {
          var tfArr = [];
          multiRows.forEach(function(row) {
            var ch = row.querySelector('input[type="radio"]:checked');
            tfArr.push(ch ? (ch.value === 'true') : null);
          });
          saved.answers[origIdx] = { type: 'truefalse', val: tfArr, isMulti: true };
        } else {
          var checked = card.querySelector('.student-tf-radio:checked');
          if (checked) saved.answers[origIdx] = { type: 'truefalse', val: checked.value };
        }
      } else if (qType === 'fillinblank') {
        var inp = card.querySelector('.student-fillblank-input');
        if (inp) saved.answers[origIdx] = { type: 'fillinblank', val: inp.value };
      } else if (qType === 'cloze') {
        var clozeTexts = [];
        card.querySelectorAll('.student-cloze-input').forEach(function(inp) {
          clozeTexts.push(inp.value);
        });
        saved.answers[origIdx] = { type: 'cloze', val: clozeTexts };
      } else if (qType === 'matching') {
        var matchingAnswers = [];
        card.querySelectorAll('.student-matching-select').forEach(function(sel) {
          matchingAnswers.push(sel.value);
        });
        saved.answers[origIdx] = { type: 'matching', val: matchingAnswers };
      } else if (qType === 'ordering') {
        var orderingIndices = [];
        card.querySelectorAll('.student-ordering-select').forEach(function(sel) {
          orderingIndices.push(sel.value !== '' ? parseInt(sel.value) : null);
        });
        saved.answers[origIdx] = { type: 'ordering', val: orderingIndices };
      } else if (qType === 'categorization') {
        var catAnswers = [];
        card.querySelectorAll('.student-cat-select').forEach(function(sel) {
          catAnswers.push(sel.value);
        });
        saved.answers[origIdx] = { type: 'categorization', val: catAnswers };
      } else if (qType === 'inlinecloze') {
        var icAnswers = [];
        card.querySelectorAll('.student-ic-select').forEach(function(sel) {
          icAnswers.push(sel.value !== '' ? parseInt(sel.value) : null);
        });
        saved.answers[origIdx] = { type: 'inlinecloze', val: icAnswers };
      } else if (qType === 'hotspot') {
        var clicksStr = card.getAttribute('data-hs-clicks');
        if (clicksStr) {
          saved.answers[origIdx] = { type: 'hotspot', val: JSON.parse(clicksStr) };
        }
      } else if (qType === 'errorident') {
        var checked = card.querySelector('.student-ei-radio:checked');
        if (checked) saved.answers[origIdx] = { type: 'errorident', val: checked.value };
      } else if (qType === 'matrixgrid') {
        var matrixAnswers = [];
        var rows = card.querySelectorAll('tbody tr');
        rows.forEach(function(row, rIdx) {
          var rowArr = [];
          row.querySelectorAll('.student-matrix-cb').forEach(function(cb) {
            rowArr.push(cb.checked);
          });
          matrixAnswers.push(rowArr);
        });
        saved.answers[origIdx] = { type: 'matrixgrid', val: matrixAnswers };
      } else {
        var ta = card.querySelector('.student-essay-textarea');
        if (ta) saved.answers[origIdx] = { type: qType, val: ta.value };
      }
    });
    localStorage.setItem('examAutoSave_' + currentUser.uid, JSON.stringify(saved));
    showAutoSaveIndicator();
    updateQuestionPaletteStatus();
  } catch(e) {}
}

function debouncedAutoSaveAnswers() {
  if (_autoSaveDebounceTimer) clearTimeout(_autoSaveDebounceTimer);
  _autoSaveDebounceTimer = setTimeout(function() {
    autoSaveAnswers();
  }, 400);
}

/** แสดงไอคอน "บันทึกอัตโนมัติแล้ว " */
function showAutoSaveIndicator() {
  var el = document.getElementById('auto-save-indicator');
  if (!el) return;
  el.style.opacity = '1';
  el.style.transform = 'translateY(0)';
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(function() {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
  }, 2000);
}

/** คืนค่าคำตอบและเวลาที่บันทึกไว้ คืนค่า remainingSeconds หรือ 0 */
function restoreSavedAnswers(examId) {
  try {
    var raw = localStorage.getItem('examAutoSave_' + currentUser.uid);
    if (!raw) return 0;
    var saved = JSON.parse(raw);
    if (!saved || saved.examId !== examId) return 0;
    Object.keys(saved.answers).forEach(function(origIdx) {
      var a = saved.answers[origIdx];
      var card = document.querySelector('.question-student-node[data-origindex="' + origIdx + '"]');
      if (!card) return;
      
      if (['objective', 'reading', 'listening', 'imagebased'].indexOf(a.type) !== -1) {
        if (a.isMulti || Array.isArray(a.val)) {
          var vals = Array.isArray(a.val) ? a.val : [a.val];
          vals.forEach(function(v) {
            var cb = card.querySelector('input[type="checkbox"][value="' + v + '"]');
            if (cb) { cb.checked = true; highlightSelected(cb); }
          });
        } else {
          var radio = card.querySelector('input[type="radio"][value="' + a.val + '"]');
          if (radio) { radio.checked = true; highlightSelected(radio); }
        }
      } else if (a.type === 'truefalse') {
        if (a.isMulti || Array.isArray(a.val)) {
          var multiRows = card.querySelectorAll('.student-tf-statement-row');
          var vals = Array.isArray(a.val) ? a.val : [];
          multiRows.forEach(function(row, rIdx) {
            if (vals[rIdx] !== null && vals[rIdx] !== undefined) {
              var r = row.querySelector('input[type="radio"][value="' + vals[rIdx] + '"]');
              if (r) { r.checked = true; highlightSelected(r); }
            }
          });
        } else {
          var radio = card.querySelector('.student-tf-radio[value="' + a.val + '"]');
          if (radio) { radio.checked = true; highlightSelected(radio); }
        }
      } else if (a.type === 'fillinblank') {
        var inp = card.querySelector('.student-fillblank-input');
        if (inp) inp.value = a.val;
      } else if (a.type === 'cloze') {
        var inputs = card.querySelectorAll('.student-cloze-input');
        if (Array.isArray(a.val)) {
          a.val.forEach(function(val, idx) {
            if (inputs[idx]) inputs[idx].value = val;
          });
        }
      } else if (a.type === 'matching') {
        var selects = card.querySelectorAll('.student-matching-select');
        if (Array.isArray(a.val)) {
          a.val.forEach(function(val, idx) {
            if (selects[idx]) selects[idx].value = val;
          });
        }
      } else if (a.type === 'ordering') {
        var selects = card.querySelectorAll('.student-ordering-select');
        if (Array.isArray(a.val)) {
          a.val.forEach(function(val, idx) {
            if (selects[idx] && val !== null && val !== undefined) selects[idx].value = val;
          });
        }
      } else if (a.type === 'categorization') {
        var selects = card.querySelectorAll('.student-cat-select');
        if (Array.isArray(a.val)) {
          a.val.forEach(function(val, idx) {
            if (selects[idx]) selects[idx].value = val;
          });
        }
      } else if (a.type === 'inlinecloze') {
        var selects = card.querySelectorAll('.student-ic-select');
        if (Array.isArray(a.val)) {
          a.val.forEach(function(val, idx) {
            if (selects[idx] && val !== null && val !== undefined) selects[idx].value = val;
          });
        }
      } else if (a.type === 'hotspot') {
        if (a.val) {
          var clicks = Array.isArray(a.val) ? a.val : [a.val];
          card.setAttribute('data-hs-clicks', JSON.stringify(clicks));
          drawStudentHotspots(card);
        }
      } else if (a.type === 'errorident') {
        var radio = card.querySelector('.student-ei-radio[value="' + a.val + '"]');
        if (radio) { radio.checked = true; highlightSelected(radio); }
      } else if (a.type === 'matrixgrid') {
        var rows = card.querySelectorAll('tbody tr');
        if (Array.isArray(a.val)) {
          rows.forEach(function(row, rIdx) {
            var rowVals = a.val[rIdx];
            if (Array.isArray(rowVals)) {
              row.querySelectorAll('.student-matrix-cb').forEach(function(cb, cIdx) {
                if (rowVals[cIdx] !== undefined) cb.checked = rowVals[cIdx];
              });
            }
          });
        }
      } else {
        var ta = card.querySelector('.student-essay-textarea');
        if (ta) ta.value = a.val;
      }
    });
    updateQuestionPaletteStatus();
    return saved.remainingSeconds || 0;
  } catch(e) { return 0; }
}

/** ล้าง localStorage หลังส่งสำเร็จ */
function clearAutoSave() {
  try { localStorage.removeItem('examAutoSave_' + currentUser.uid); } catch(e) {}
}

var _fullscreenDisabledByPolicy = false;

/** ตรวจสอบว่า Browser/Iframe ปัจจุบันได้รับอนุญาตให้ใช้ Fullscreen หรือไม่ */
function isFullscreenAllowed() {
  if (_fullscreenDisabledByPolicy) return false;
  try {
    // 1. ตรวจสอบ standard property fullscreenEnabled
    if (typeof document.fullscreenEnabled !== 'undefined' && document.fullscreenEnabled === false) {
      _fullscreenDisabledByPolicy = true;
      return false;
    }
    // 2. ตรวจสอบ permissionsPolicy / featurePolicy
    if (document.permissionsPolicy && typeof document.permissionsPolicy.allowsFeature === 'function') {
      if (!document.permissionsPolicy.allowsFeature('fullscreen')) {
        _fullscreenDisabledByPolicy = true;
        return false;
      }
    }
    if (document.featurePolicy && typeof document.featurePolicy.allowsFeature === 'function') {
      if (!document.featurePolicy.allowsFeature('fullscreen')) {
        _fullscreenDisabledByPolicy = true;
        return false;
      }
    }
    // 3. ตรวจสอบกรณีฝังใน iframe บนโดเมนภายนอก (เช่น GitHub Pages)
    if (window.self !== window.top) {
      if (!document.fullscreenEnabled) {
        _fullscreenDisabledByPolicy = true;
        return false;
      }
    }
    return !!document.fullscreenEnabled;
  } catch(e) {
    _fullscreenDisabledByPolicy = true;
    return false;
  }
}

/** บังคับ Fullscreen อย่างปลอดภัย (ดัก catch ไม่ให้เกิด Unhandled Promise Rejection ในกรณี Iframe ไม่อนุญาต) */
function requestExamFullscreen() {
  if (!isFullscreenAllowed()) return;
  if (document.fullscreenElement || document.webkitFullscreenElement ||
      document.mozFullScreenElement || document.msFullscreenElement) return;
  if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.isActive) return;
  var el = document.documentElement;
  try {
    var p = null;
    if      (el.requestFullscreen)       p = el.requestFullscreen();
    else if (el.webkitRequestFullscreen) p = el.webkitRequestFullscreen();
    else if (el.mozRequestFullScreen)    p = el.mozRequestFullScreen();
    else if (el.msRequestFullscreen)     p = el.msRequestFullscreen();
    if (p && typeof p.catch === 'function') {
      p.catch(function() {});
    }
  } catch(e) {}
}

/** ออกจาก Fullscreen (ใช้ตอนสอบเสร็จ) */
function exitExamFullscreen() {
  try {
    var p = null;
    if      (document.exitFullscreen)       p = document.exitFullscreen();
    else if (document.webkitExitFullscreen) p = document.webkitExitFullscreen();
    else if (document.mozCancelFullScreen)  p = document.mozCancelFullScreen();
    else if (document.msExitFullscreen)     p = document.msExitFullscreen();
    if (p && typeof p.catch === 'function') {
      p.catch(function() {});
    }
  } catch(e) {}
}

/** จัดการเมื่อออกนอกหน้าจอ (fullscreen เปลี่ยน / tab ซ่อน / window blur) */
function clearFocusGuard(reenterFs) {
  if (_focusGraceInterval) {
    clearInterval(_focusGraceInterval);
    _focusGraceInterval = null;
  }
  _focusGuardActive = false;
  _focusGuardReason = '';
  var overlay = document.getElementById('exam-focus-guard-overlay');
  if (overlay) overlay.classList.remove('active');
  if (reenterFs && typeof isFullscreenAllowed === 'function' && isFullscreenAllowed() && typeof requestExamFullscreen === 'function') {
    requestExamFullscreen();
  }
}

function triggerFocusGuard(reason, graceMs) {
  if (!examInProgress) return;
  if (_focusGuardActive) {
    // หากเกิด event ซ้ำพร้อมกัน (เช่น blur + fullscreenchange) ไม่เริ่มนับซ้ำ
    // แต่หากเป็นการสลับแท็บ (document.hidden) ให้ปรับเพดานเวลาผ่อนผันให้สั้นลงเป็น 3 วินาที
    if (document.hidden && _focusGraceDurationMs > graceMs) {
      _focusGraceDurationMs = graceMs;
      _focusGuardReason = reason;
      var reasonEl = document.getElementById('focus-guard-reason');
      if (reasonEl) reasonEl.textContent = reason;
    }
    return;
  }
  _focusGuardActive = true;
  _focusGuardReason = reason;
  _focusGraceStartTime = Date.now();
  _focusGraceDurationMs = graceMs || 5000;

  var overlay = document.getElementById('exam-focus-guard-overlay');
  var reasonEl = document.getElementById('focus-guard-reason');
  var timerEl = document.getElementById('focus-guard-timer');
  if (reasonEl) reasonEl.textContent = reason;
  if (timerEl) timerEl.textContent = String(Math.ceil(_focusGraceDurationMs / 1000));
  if (overlay) overlay.classList.add('active');

  if (_focusGraceInterval) clearInterval(_focusGraceInterval);
  _focusGraceInterval = setInterval(function() {
    if (!examInProgress || !_focusGuardActive) {
      clearFocusGuard(false);
      return;
    }
    var elapsed = Date.now() - _focusGraceStartTime;
    var remSec = Math.max(0, Math.ceil((_focusGraceDurationMs - elapsed) / 1000));
    var tEl = document.getElementById('focus-guard-timer');
    if (tEl) tEl.textContent = String(remSec);
    if (elapsed >= _focusGraceDurationMs) {
      var awaySec = Math.max(1, Math.round(elapsed / 1000));
      var finalReason = _focusGuardReason || reason;
      clearFocusGuard(false);
      handleExamViolation(finalReason + ' (เกินเวลาผ่อนผัน ' + awaySec + ' วินาที)');
    }
  }, 200);
}

var lastViolationTime = 0;
function handleExamViolation(reason) {
  var now = new Date().getTime();
  if (now - lastViolationTime < 3000) return; // 3 seconds cooldown
  lastViolationTime = now;
  if (!examInProgress) return;
  clearFocusGuard(false);
  closeExamImageLightbox();
  examViolationCount++;
  const remaining = examMaxViolations - examViolationCount;
  
  // Real-time server logging for student activity log violation
  if (currentUser) {
    const examInfo = currentExamData ? (currentExamData.subjId + ' - ' + currentExamData.name) : '-';
    const examIdStr = currentExamData ? (currentExamData.id || '') : '';
    google.script.run.logStudentViolation(
      currentUser.token || '',
      'Student', 
      currentUser.uid, 
      currentUser.name, 
      'ตรวจพบการฝ่าฝืน/ทุจริต', 
      'สอบวิชา: ' + examInfo + ' | ' + reason + ' (ครั้งที่ ' + examViolationCount + '/' + examMaxViolations + ')',
      examIdStr
    );
  }

  if (examViolationCount >= examMaxViolations) {
    // ครบกำหนด → ส่งอัตโนมัติ
    examInProgress = false;
    removeAntiCheatListeners();
    Swal.fire({
      icon: 'error',
      title: ' ส่งข้อสอบอัตโนมัติ',
      html: `<div style="font-size:1.05rem; line-height:1.9">
        <div style="background:#fff3f3; border-left:4px solid #dc3545; padding:12px 16px; border-radius:8px; margin-bottom:12px;">
          ตรวจพบการ <b>ออกจากหน้าจอสอบ ครบ ${examViolationCount} ครั้ง</b><br>
          สาเหตุล่าสุด: ${reason}
        </div>
        ระบบจะ<b>ส่งกระดาษคำตอบอัตโนมัติ</b>ในอีก 4 วินาที...
      </div>`,
      showConfirmButton: false,
      allowOutsideClick: false,
      timer: 4000,
      timerProgressBar: true
    }).then(function() { submitExam(true); });
  } else {
    // เตือนและให้โอกาสกลับเข้าสอบ
    var warnFooterText = (remaining === 1)
      ? 'หากออกจากหน้าจอสอบอีก <b>1 ครั้ง</b> ระบบจะ<u>ส่งข้อสอบทันที</u>'
      : `เหลือโอกาสอีก <b>${remaining} ครั้ง</b> ก่อนระบบจะ<u>ส่งข้อสอบอัตโนมัติ</u>`;
    Swal.fire({
      icon: 'warning',
      title: 'คำเตือน: ออกจากหน้าจอสอบ!',
      html: `<div style="font-size:1.05rem; line-height:1.9">
        <div style="background:#fffbea; border-left:4px solid #f59e0b; padding:12px 16px; border-radius:8px; margin-bottom:12px;">
          <b>ระบบตรวจพบการ: ${reason}</b>
        </div>
        <table style="width:100%; font-size:0.95rem;">
          <tr><td> ทำผิดครั้งที่</td><td><b>${examViolationCount}</b> / ${examMaxViolations} ครั้ง</td></tr>
          <tr><td> เหลือโอกาส</td><td><b style="color:#dc3545">อีก ${remaining} ครั้ง เท่านั้น!</b></td></tr>
        </table>
        <div style="margin-top:10px; padding:10px; background:#fee2e2; border-radius:8px; color:#991b1b; font-size:0.9rem;">
          ${warnFooterText}
        </div>
      </div>`,
      confirmButtonText: 'รับทราบ กลับเข้าสอบ',
      confirmButtonColor: '#4f46e5',
      allowOutsideClick: false,
      timer: 10000,
      timerProgressBar: true,
      didOpen: function() {
        var confirmBtn = Swal.getConfirmButton();
        if (confirmBtn) {
          confirmBtn.addEventListener('click', function() {
            if (isFullscreenAllowed()) requestExamFullscreen();
          }, true);
        }
      }
    });
  }
}

var _visibilityFn = null;
var _blurFn       = null;
var _fullscreenFn = null;
var _ctxMenuFn    = null;
var _copyFn       = null;

/** ติดตั้ง Anti-Cheat Listeners */
function attachAntiCheatListeners() {
  // 0. คลิก/แตะบน Focus Guard Overlay เพื่อกลับเข้า Fullscreen อัตโนมัติ (0 ความผิด)
  var focusOverlay = document.getElementById('exam-focus-guard-overlay');
  if (focusOverlay) {
    _focusGuardOverlayClickFn = function() {
      if (!examInProgress || !_focusGuardActive) return;
      clearFocusGuard(true);
      showAppToast('กลับเข้าสู่หน้าจอสอบแล้ว', 'กลับมาภายในเวลาที่กำหนด (ไม่นับเป็นทุจริต)', 'success', 2500);
    };
    focusOverlay.addEventListener('click', _focusGuardOverlayClickFn);
  }
  _focusReturnFn = function() {
    if (!examInProgress || !_focusGuardActive) return;
    var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement ||
                  document.mozFullScreenElement || document.msFullscreenElement);
    // กรณีแค่ blur จากการแจ้งเตือนภายนอกโดยไม่ได้หลุด Fullscreen (หรืออุปกรณ์ไม่บังคับ FS) ให้ปลดล็อกอัตโนมัติ
    if (!document.hidden && (isFs || !isFullscreenAllowed())) {
      clearFocusGuard(false);
      showAppToast('กลับเข้าสู่หน้าจอสอบแล้ว', 'กลับมาภายในเวลาที่กำหนด (ไม่นับเป็นทุจริต)', 'success', 2500);
    }
  };
  window.addEventListener('focus', _focusReturnFn);

  // 1. ป้องกันปิด/รีเฟรชหน้า
  _beforeUnloadFn = function(e) {
    if (!examInProgress) return;
    e.preventDefault(); e.returnValue = '';
  };
  window.addEventListener('beforeunload', _beforeUnloadFn);

  // 2. ตรวจจับ Tab ซ่อน / สลับหน้าต่าง (ผ่อนผัน 3 วินาที)
  _visibilityFn = function() {
    if (document.hidden && examInProgress) {
      triggerFocusGuard('สลับแท็บหรือซ่อนหน้าต่างเบราว์เซอร์ในช่วงสอบ', 3000);
    }
  };
  document.addEventListener('visibilitychange', _visibilityFn);

  // 3. ตรวจจับ window blur (สลับ Application หรือโปรแกรมภายนอกเด้ง -> ผ่อนผัน 5 วินาที)
  _blurFn = function() { 
    if (!examInProgress) return;
    if (document.activeElement && (
      document.activeElement.tagName.toLowerCase() === 'iframe' ||
      document.activeElement.tagName.toLowerCase() === 'select' ||
      document.activeElement.tagName.toLowerCase() === 'input' ||
      document.activeElement.tagName.toLowerCase() === 'textarea'
    )) {
      return; 
    }
    triggerFocusGuard('มีหน้าต่างภายนอกเด้งหรือหลุดโฟกัสจากหน้าจอสอบ', document.hidden ? 3000 : 5000);
  };
  window.addEventListener('blur', _blurFn);

  // 4. ตรวจจับออกจาก Fullscreen (ผ่อนผัน 5 วินาที ให้คลิกกลับเข้า Fullscreen อัตโนมัติ)
  if (isFullscreenAllowed()) {
    _fullscreenFn = function() {
      var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement ||
                    document.mozFullScreenElement || document.msFullscreenElement);
      if (!isFs && examInProgress) {
        triggerFocusGuard('ออกจากโหมดสอบเต็มหน้าจอชั่วคราว', document.hidden ? 3000 : 5000);
      }
    };
    document.addEventListener('fullscreenchange',       _fullscreenFn);
    document.addEventListener('webkitfullscreenchange', _fullscreenFn);
    document.addEventListener('mozfullscreenchange',    _fullscreenFn);
    document.addEventListener('MSFullscreenChange',     _fullscreenFn);
  }

  // 5. บล็อก คลิกขวา และการคัดลอก
  _ctxMenuFn = function(e) { if (examInProgress) { var tag = e.target.tagName ? e.target.tagName.toLowerCase() : ''; if (tag !== 'input' && tag !== 'textarea') e.preventDefault(); } };
  _copyFn    = function(e) { if (examInProgress) { var tag = e.target.tagName ? e.target.tagName.toLowerCase() : ''; if (tag !== 'input' && tag !== 'textarea') e.preventDefault(); } };
  document.addEventListener('contextmenu',  _ctxMenuFn);
  document.addEventListener('copy',         _copyFn);
  document.addEventListener('cut',          _copyFn);

  // 6. บล็อกปุ่มลัด DevTools / Print / Save / ViewSource และ PrintScreen
  _keydownFn = function(e) {
    if (!examInProgress) return;
    const key = e.key ? e.key.toLowerCase() : '';
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const isInput = (tag === 'input' || tag === 'textarea');

    if (
      e.key === 'F12' ||
      e.key === 'PrintScreen' ||
      (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
      (ctrlOrMeta && (key === 'u' || key === 'p' || key === 's')) ||
      (ctrlOrMeta && key === 'c' && !isInput)
    ) {
      e.preventDefault();
      e.stopPropagation();
      showAppToast('ป้องกันการทุจริต', 'ไม่อนุญาตให้ใช้ปุ่มลัดนี้ระหว่างการสอบ', 'warning', 2500);
    }
  };
  document.addEventListener('keydown', _keydownFn, true);

  // 7. บล็อกการวางข้อความ (Paste) และการลากข้อความ/รูปภาพ (Drag) ระหว่างสอบ
  _pasteFn = function(e) {
    if (!examInProgress) return;
    e.preventDefault();
    showAppToast('ป้องกันการทุจริต', 'ไม่อนุญาตให้วางข้อความ (Paste) ระหว่างการสอบ', 'warning', 2500);
  };
  document.addEventListener('paste', _pasteFn, true);

  _dragStartFn = function(e) {
    if (!examInProgress) return;
    const examRoom = document.getElementById('view-exam-room');
    if (examRoom && examRoom.contains(e.target)) {
      e.preventDefault();
    }
  };
  document.addEventListener('dragstart', _dragStartFn, true);

  // 8. ตรวจจับการย่อหน้าต่างแบ่งครึ่งหน้าจอ (เฉพาะ Desktop ไม่กระทบบนมือถือ/แท็บเล็ต)
  const isDesktopDevice = (typeof screen !== 'undefined' && screen.availWidth >= 1024 && !/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
  if (isDesktopDevice) {
    _resizeFn = function() {
      if (!examInProgress) return;
      if (_examSplitTimer) clearTimeout(_examSplitTimer);
      if (window.innerWidth < screen.availWidth * 0.65) {
        showAppToast('คำเตือนหน้าจอสอบ', 'กรุณาขยายหน้าต่างสอบให้เต็มความกว้าง (ห้ามแบ่งครึ่งหน้าจอ)', 'warning', 3500);
        _examSplitTimer = setTimeout(function() {
          if (examInProgress && window.innerWidth < screen.availWidth * 0.65) {
            handleExamViolation('ย่อขนาดหน้าต่างเบราว์เซอร์แบบแบ่งครึ่งหน้าจอระหว่างสอบ');
          }
        }, 4000);
      }
    };
    window.addEventListener('resize', _resizeFn);
  }

  // 9. Auto-Fullscreen เมื่อคลิก/แตะครั้งแรกในห้องสอบ (กรณีเบราว์เซอร์บล็อกหรือยังไม่เข้าเต็มหน้าจอ)
  if (isFullscreenAllowed()) {
    _examAutoFsFn = function() {
      if (!examInProgress) return;
      var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement ||
                    document.mozFullScreenElement || document.msFullscreenElement);
      if (!isFs) {
        requestExamFullscreen();
      }
    };
    var examRoomEl = document.getElementById('view-exam-room') || document;
    examRoomEl.addEventListener('pointerdown', _examAutoFsFn, true);
  }
}

/** ถอด Anti-Cheat Listeners ทั้งหมด */
function removeAntiCheatListeners() {
  clearFocusGuard(false);
  var focusOverlay = document.getElementById('exam-focus-guard-overlay');
  if (focusOverlay && _focusGuardOverlayClickFn) {
    focusOverlay.removeEventListener('click', _focusGuardOverlayClickFn);
    _focusGuardOverlayClickFn = null;
  }
  if (_focusReturnFn) {
    window.removeEventListener('focus', _focusReturnFn);
    _focusReturnFn = null;
  }
  if (_examAutoFsFn) {
    var examRoomEl = document.getElementById('view-exam-room') || document;
    examRoomEl.removeEventListener('pointerdown', _examAutoFsFn, true);
    _examAutoFsFn = null;
  }
  if (_beforeUnloadFn)  window.removeEventListener('beforeunload',          _beforeUnloadFn);
  if (_visibilityFn)    document.removeEventListener('visibilitychange',     _visibilityFn);
  if (_blurFn)          window.removeEventListener('blur',                   _blurFn);
  if (_fullscreenFn) {
    document.removeEventListener('fullscreenchange',       _fullscreenFn);
    document.removeEventListener('webkitfullscreenchange', _fullscreenFn);
    document.removeEventListener('mozfullscreenchange',    _fullscreenFn);
    document.removeEventListener('MSFullscreenChange',     _fullscreenFn);
  }
  if (_ctxMenuFn) {
    document.removeEventListener('contextmenu',  _ctxMenuFn);
    document.removeEventListener('copy',         _copyFn);
    document.removeEventListener('cut',          _copyFn);
  }
  if (_keydownFn)   document.removeEventListener('keydown',   _keydownFn,   true);
  if (_pasteFn)     document.removeEventListener('paste',     _pasteFn,     true);
  if (_dragStartFn) document.removeEventListener('dragstart', _dragStartFn, true);
  if (_resizeFn)    window.removeEventListener('resize',      _resizeFn);
  if (_examSplitTimer) { clearTimeout(_examSplitTimer); _examSplitTimer = null; }
  _beforeUnloadFn = _visibilityFn = _blurFn = _fullscreenFn = _ctxMenuFn = _copyFn = _keydownFn = _pasteFn = _dragStartFn = _resizeFn = null;
}

// ==========================================
// ฟังก์ชันเริ่มกระบวนการสอบจริงๆ
// ==========================================
function _startExamProcess(exam) {
  currentExamData    = exam;
  examViolationCount = 0;
  examInProgress     = true;

  document.getElementById('view-student').classList.add('hidden');
  document.getElementById('view-exam-room').classList.remove('hidden');
  document.querySelectorAll('[onclick="logout()"]').forEach(function(el) { el.style.display = 'none'; });

  const examSubjectBadge = document.getElementById('lbl-exam-subject-badge');
  if (examSubjectBadge) {
    if (exam.subjId) {
      examSubjectBadge.innerHTML = '<i class="bi bi-journal-text me-1"></i> วิชา: <span id="lbl-exam-subj-text"></span>';
      const subjSpan = document.getElementById('lbl-exam-subj-text');
      if (subjSpan) subjSpan.innerText = exam.subjId;
      examSubjectBadge.style.display = 'inline-flex';
    } else {
      examSubjectBadge.innerHTML = '<i class="bi bi-mortarboard-fill me-1"></i> โหมดการสอบวัดผล';
      examSubjectBadge.style.display = 'inline-flex';
    }
  }
  const timerBadge = document.getElementById('timer-status-badge');
  if (timerBadge) {
    timerBadge.innerText = 'ปกติ';
    timerBadge.className = 'badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1.5 small fw-semibold';
  }
  document.getElementById('lbl-exam-title').innerText = exam.name || 'ชุดข้อสอบ';

  var rawQuestions = exam.questions || [];
  // สร้าง student seed เฉพาะบุคคลสำหรับการสุ่มลำดับข้อสอบและตัวเลือก (Adjacent students get different sets; reloads keep exact order)
  var studentSeed = (currentUser && (currentUser.uid || currentUser.id || currentUser.name) ? (currentUser.uid || currentUser.id || currentUser.name) : 'student') + '_' + (exam.id || 'exam');
  var studentRng = createSeededRandom(studentSeed);

  rawQuestions.forEach(function(q, qIdx) {
    q.originalIndex = qIdx;
    if (!q.type) {
      q.type = q.options ? 'objective' : 'subjective';
    }
    if (['objective', 'reading', 'listening', 'imagebased'].indexOf(q.type) !== -1 && q.options) {
      q.mappedOptions = shuffleWithRng(q.options.map(function(txt, cIdx) {
        var t = (txt && String(txt) !== 'undefined' && String(txt) !== 'null') ? String(txt).trim() : '';
        var imgRaw = q.opt_images ? q.opt_images[cIdx] : '';
        var i = isValidMediaUrl(imgRaw) ? String(imgRaw).trim() : '';
        return { text: t, img: i, origChoiceIdx: cIdx };
      }), studentRng);
    }
  });
  const hasSections = rawQuestions.some(function(q) { return q.type === 'section_header'; });
  var shuffledQuestions;
  if (hasSections) {
    // สุ่มลำดับข้อสอบภายในแต่ละตอน (Within-Section Shuffling) โดยคงตำแหน่งหัวข้อตอนเดิม
    shuffledQuestions = [];
    var currentBucket = [];
    rawQuestions.forEach(function(q) {
      if (q.type === 'section_header') {
        if (currentBucket.length > 0) {
          shuffledQuestions = shuffledQuestions.concat(shuffleWithRng(currentBucket, studentRng));
          currentBucket = [];
        }
        shuffledQuestions.push(q);
      } else {
        currentBucket.push(q);
      }
    });
    if (currentBucket.length > 0) {
      shuffledQuestions = shuffledQuestions.concat(shuffleWithRng(currentBucket, studentRng));
    }
  } else {
    var autoGradedTypes = ['objective', 'reading', 'listening', 'imagebased', 'truefalse', 'fillinblank', 'cloze', 'matching', 'ordering', 'shortanswer', 'essay', 'categorization', 'inlinecloze', 'hotspot', 'errorident', 'matrixgrid'];
    var objQs = shuffleWithRng(rawQuestions.filter(function(q) { return autoGradedTypes.indexOf(q.type) !== -1; }), studentRng);
    var subQs = rawQuestions.filter(function(q) { return autoGradedTypes.indexOf(q.type) === -1; });
    shuffledQuestions = objQs.concat(subQs);
  }
  currentExamData.shuffledQuestionsBlock = shuffledQuestions;

  // สร้างแผงข้อสอบ (Question Palette Grid) ฝั่งซ้าย
  var paletteContainer = document.getElementById('question-palette-grid');
  if (paletteContainer) {
    var paletteHtml = '';
    var pNum = 1;
    shuffledQuestions.forEach(function(q) {
      if (q.type === 'section_header') return;
      paletteHtml += `<button type="button" class="palette-btn unanswered" id="palette_btn_${q.originalIndex}" data-origindex="${q.originalIndex}" onclick="jumpToExamQuestion('${q.originalIndex}')" title="ข้อที่ ${pNum}">${pNum}</button>`;
      pNum++;
    });
    paletteContainer.innerHTML = paletteHtml;

    // บนหน้าจอมือถือ/แท็บเล็ตแนวตั้ง (< 992px) เริ่มต้นให้พับเก็บแผงข้อสอบ เพื่อให้ข้อแรกแสดงเต็มตาโดยไม่ต้องเลื่อนหน้าจอ
    if (window.innerWidth < 992) {
      toggleExamPalette(null, false);
    } else {
      toggleExamPalette(null, true);
    }
  }

  const playableQuestions = shuffledQuestions.filter(function(q) { return q.type !== 'section_header'; });
  const totalPlayableQs = playableQuestions.length;

  var container = document.getElementById('exam-questions-container');
  var html = '<div class="d-flex flex-column gap-4">';
  let qNum = 1;
  let currentSectionTitle = '';
  let currentSectionMedia = '';

  shuffledQuestions.forEach(function(q, index) {
    if (q.type === 'section_header') {
      currentSectionTitle = q.question || '';
      currentSectionMedia = isValidMediaUrl(q.q_image) ? String(q.q_image).trim() : '';
      return;
    }

    var scoreLabel = (q.score !== undefined && q.score !== null && Number(q.score) > 0) ? `<span class="badge bg-warning text-dark ms-2 fs-6">(${formatScore(q.score)} คะแนน)</span>` : '';
    var qHtml = getRenderedQuestionHtml(q, true);

    var hsCount = q.hotspotCount || 1;
    var displayStyle = (qNum === 1) ? 'display: block;' : 'display: none;';
    html += `<div class="card shadow-sm question-student-node" id="student_card_q_${q.originalIndex}" data-qtype="${q.type}" data-origindex="${q.originalIndex}" data-hscount="${hsCount}" data-qnum="${qNum}" style="${displayStyle}">`;
    
    // หากข้อสอบนี้อยู่ในตอน/ส่วนใด ให้แสดงแถบหัวข้อตอนด้านบนสุดของการ์ด
    if (currentSectionTitle) {
      let secMediaHtml = currentSectionMedia ? `<div class="text-center mt-2 p-2 bg-white rounded border border-light-subtle">${renderMedia(currentSectionMedia, '320px', 'img-fluid border', true)}</div>` : '';
      html += `<div class="px-3 pt-3 pb-0">
        <div class="p-2.5 px-3 rounded-3 border d-flex flex-column gap-1" style="background:#f0f4ff; border-color:#c7d2fe !important;">
          <div class="d-flex align-items-center gap-2">
            <span class="badge bg-primary text-white rounded-pill px-2.5 py-1 small fw-bold flex-shrink-0">
              <i class="bi bi-bookmark-star-fill me-1"></i> ส่วนหัวข้อ
            </span>
            <span class="fw-bold text-dark math-content small lh-base">${renderMathMarkdown(currentSectionTitle)}</span>
          </div>
          ${secMediaHtml}
        </div>
      </div>`;
    }

    // For Reading type or any question with a passage, render collapsible passage box
    if ((q.type === 'reading' || q.passage) && q.passage && String(q.passage).trim() !== '') {
      const passageId = 'passage_box_' + q.originalIndex;
      html += `<div class="student-passage-wrapper border-bottom p-3" style="background:#f8fafc;">
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <div class="d-flex align-items-center gap-2">
            <span class="badge bg-primary text-white rounded-pill px-3 py-1.5 small fw-bold shadow-xs">
              <i class="bi bi-book-half me-1"></i> บทความประกอบการอ่าน
            </span>
            <span class="small text-muted d-none d-md-inline">อ่านบทความนี้เพื่อตอบคำถามด้านล่าง</span>
          </div>
          <button type="button" class="btn btn-sm btn-outline-primary px-3 py-1 rounded-pill fw-semibold btn-toggle-passage shadow-xs" onclick="toggleStudentPassage(this, '${passageId}')" aria-expanded="true">
            <i class="bi bi-chevron-up me-1"></i> <span class="passage-btn-label">ย่อบทความ</span>
          </button>
        </div>
        <div id="${passageId}" class="student-passage-content p-3 rounded-3 border bg-white shadow-xs" style="font-size:0.95rem; line-height:1.8; max-height:360px; overflow-y:auto; transition: all 0.25s ease;">
          <div class="math-content text-dark passage-rendered-text">${renderMathMarkdown(q.passage)}</div>
        </div>
        <div class="student-passage-collapsed-banner d-none p-2.5 px-3 rounded-3 bg-primary bg-opacity-10 border border-primary border-opacity-25 d-flex align-items-center justify-content-between cursor-pointer" onclick="expandStudentPassage('${passageId}', this)" style="cursor:pointer;" title="แตะเพื่อเปิดอ่านบทความ">
          <span class="small text-primary fw-medium"><i class="bi bi-book-half me-1"></i> มีบทความประกอบสำหรับข้อนี้ (พับเก็บอยู่)</span>
          <span class="badge bg-primary text-white rounded-pill px-2.5 py-1 small"><i class="bi bi-arrows-expand me-1"></i>แตะเพื่อเปิดอ่าน</span>
        </div>
      </div>`;
    }

    html += `<div class="card-header bg-light d-flex align-items-start gap-2 py-3">
        <span class="badge bg-primary rounded-circle fs-6 flex-shrink-0" style="min-width:2rem;">${qNum}</span>
        <div class="fw-bold text-dark fs-6 lh-base flex-grow-1 math-content">${qHtml}</div>
        ${scoreLabel}
      </div>
      <div class="card-body bg-white">`;
      
    var cleanQImage = isValidMediaUrl(q.q_image) ? String(q.q_image).trim() : null;
    if (cleanQImage) html += `<div class="text-center mb-3">${renderMedia(cleanQImage, '420px', 'img-fluid border', true)}</div>`;
    
    if (['objective', 'reading', 'listening', 'imagebased'].indexOf(q.type) !== -1) {
      var isMulti = (q.isMultipleChoice === true || (Array.isArray(q.correct) && q.correct.length > 1));
      var multiBadge = isMulti ? '<div class="mb-2"><span class="badge bg-primary-subtle text-primary border border-primary-subtle"><i class="bi bi-check-square"></i> ข้อสอบข้อนี้เลือกตอบได้มากกว่า 1 ข้อ (เฉลี่ยคะแนนตามสัดส่วน)</span></div>' : '';
      html += `<div class="d-flex flex-column gap-2">${multiBadge}`;
      q.mappedOptions.forEach(function(opt) {
        var optId = `q_${q.originalIndex}_opt_${opt.origChoiceIdx}`;
        var optHtml = opt.text ? renderMathMarkdown(opt.text) : ''; // render ตัวเลือก
        var inputType = isMulti ? 'checkbox' : 'radio';
        var inputClass = isMulti ? 'student-choice-checkbox' : 'student-choice-radio';
        var inputName = isMulti ? `student_q_${q.originalIndex}_cb_${opt.origChoiceIdx}` : `student_q_${q.originalIndex}`;
        html += `<label class="d-flex align-items-start gap-3 p-3 rounded border border-2 cursor-pointer answer-option-label" for="${optId}" style="cursor:pointer; transition:all .15s;">
          <input class="form-check-input ${inputClass} mt-1 flex-shrink-0" type="${inputType}" name="${inputName}" id="${optId}" value="${opt.origChoiceIdx}" style="transform:scale(1.4);" onchange="highlightSelected(this); autoSaveAnswers();">
          <div class="flex-grow-1 w-100">`;
        if (optHtml) html += `<div class="fs-6 math-content">${optHtml}</div>`;
        if (opt.img) html += `<div class="mt-2">${renderMedia(opt.img, '220px', 'img-fluid border', true)}</div>`;
        html += `</div></label>`;
      });
      html += `</div>`;
    } else if (q.type === 'truefalse') {
      var tfItems = q.tfItems || [];
      if (Array.isArray(tfItems) && tfItems.length > 1) {
        html += `<div class="mb-2"><span class="badge bg-primary-subtle text-primary border border-primary-subtle"><i class="bi bi-list-check"></i> พิจารณาข้อความแต่ละข้อว่าถูกหรือผิด (เฉลี่ยคะแนนตามสัดส่วน)</span></div>`;
        html += `<div class="d-flex flex-column gap-2">`;
        tfItems.forEach(function(item, tIdx) {
          var itemText = item.text || `ข้อความที่ ${tIdx + 1}`;
          var rName = `student_tf_${q.originalIndex}_${tIdx}`;
          html += `
            <div class="p-3 border rounded bg-light student-tf-statement-row d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div class="fw-bold text-dark fs-6 math-content flex-grow-1">${tIdx + 1}. ${renderMathMarkdown(itemText)}</div>
              <div class="d-flex gap-3 flex-shrink-0">
                <label class="d-flex align-items-center gap-2 px-3 py-2 rounded border border-2 cursor-pointer answer-option-label bg-white" style="cursor:pointer;">
                  <input class="form-check-input mt-0" type="radio" name="${rName}" value="true" onchange="highlightSelected(this); autoSaveAnswers();">
                  <span class="fs-6 fw-bold text-success"><i class="bi bi-check-circle"></i> ถูก</span>
                </label>
                <label class="d-flex align-items-center gap-2 px-3 py-2 rounded border border-2 cursor-pointer answer-option-label bg-white" style="cursor:pointer;">
                  <input class="form-check-input mt-0" type="radio" name="${rName}" value="false" onchange="highlightSelected(this); autoSaveAnswers();">
                  <span class="fs-6 fw-bold text-danger"><i class="bi bi-x-circle"></i> ผิด</span>
                </label>
              </div>
            </div>`;
        });
        html += `</div>`;
      } else {
        html += `<div class="d-flex gap-3">
          <label class="d-flex align-items-center gap-2 p-3 rounded border border-2 cursor-pointer w-50 answer-option-label" style="cursor:pointer;">
            <input class="form-check-input student-tf-radio mt-0" type="radio" name="student_tf_${q.originalIndex}" value="true" style="transform:scale(1.4);" onchange="highlightSelected(this); autoSaveAnswers();">
            <span class="fs-6 fw-bold text-success"><i class="bi bi-check-circle-fill"></i> ถูก (True)</span>
          </label>
          <label class="d-flex align-items-center gap-2 p-3 rounded border border-2 cursor-pointer w-50 answer-option-label" style="cursor:pointer;">
            <input class="form-check-input student-tf-radio mt-0" type="radio" name="student_tf_${q.originalIndex}" value="false" style="transform:scale(1.4);" onchange="highlightSelected(this); autoSaveAnswers();">
            <span class="fs-6 fw-bold text-danger"><i class="bi bi-x-circle-fill"></i> ผิด (False)</span>
          </label>
        </div>`;
      }
    } else if (q.type === 'fillinblank') {
      html += `<div class="input-group">
        <span class="input-group-text bg-light text-secondary"><i class="bi bi-pencil-square"></i> พิมพ์คำตอบสะกด:</span>
        <input type="text" class="form-control student-fillblank-input border-primary text-primary fw-bold" placeholder="กรอกคำตอบที่ถูกต้อง..." oninput="debouncedAutoSaveAnswers()">
      </div>`;
    } else if (q.type === 'cloze') {
      html += `<div class="alert alert-info py-2 mb-0 small"><i class="bi bi-info-circle"></i> กรุณาพิมพ์คำตอบลงในช่องว่างแต่ละช่องด้านบนให้สมบูรณ์</div>`;
    } else if (q.type === 'matching') {
      var pairs = q.pairs || [];
      var rightOptionsWithOrigVal = (q.matchRightOptions && Array.isArray(q.matchRightOptions) && q.matchRightOptions.length > 0)
        ? q.matchRightOptions
        : pairs.map(function(p) { return p.right; });
      var shuffledRight = shuffleWithRng(rightOptionsWithOrigVal.map(function(val, rIdx) {
        return { val: val, origIdx: rIdx };
      }), studentRng);
      
      html += `<div class="border rounded p-3 bg-light">
        <div class="row">
          <!-- Left Column (Questions) -->
          <div class="col-md-6 border-end">
            <span class="text-muted small fw-bold mb-3 d-block"><i class="bi bi-arrow-left-right text-primary"></i> ฝั่งซ้าย (โจทย์):</span>
            <div class="d-flex flex-column gap-3">`;
      
      pairs.forEach(function(pair, pIdx) {
        var leftDisplay = isValidMediaUrl(pair.left) ? renderMedia(pair.left, '120px', 'img-fluid border', true) : renderMathMarkdown(pair.left);
        html += `<div class="d-flex align-items-center justify-content-between p-2 border rounded bg-white shadow-sm">
          <div class="math-content text-dark fw-bold me-2" style="flex: 1;">${leftDisplay}</div>
          <div style="width: 130px;">
            <select class="form-select form-select-sm student-matching-select border-primary fw-bold" data-left-idx="${pIdx}" onchange="autoSaveAnswers()">
              <option value="">-- เลือกคู่ --</option>
              ${shuffledRight.map(function(item, idx) {
                return `<option value="${escapeHtml(item.val)}">ตัวเลือกที่ ${idx+1}</option>`;
              }).join('')}
            </select>
          </div>
        </div>`;
      });
      
      html += `</div></div>
          <!-- Right Column (Choices) -->
          <div class="col-md-6 ps-md-4 mt-3 mt-md-0">
            <span class="text-muted small fw-bold mb-3 d-block"><i class="bi bi-list-stars text-success"></i> ตัวเลือกฝั่งขวา:</span>
            <div class="d-flex flex-column gap-2">`;
      
      shuffledRight.forEach(function(item, idx) {
        var rightDisplay = isValidMediaUrl(item.val) ? renderMedia(item.val, '120px', 'img-fluid border', true) : renderMathMarkdown(item.val);
        html += `<div class="d-flex align-items-center gap-3 p-2 border rounded bg-white shadow-sm">
          <span class="badge bg-success fw-bold">ตัวเลือกที่ ${idx+1}</span>
          <div class="math-content text-secondary flex-grow-1">${rightDisplay}</div>
        </div>`;
      });
      
      html += `</div></div></div></div>`;
    } else if (q.type === 'ordering') {
      var items = q.items || [];
      var shuffledItemsWithOrigIdx = shuffleWithRng(items.map(function(txt, origIdx) {
        return { text: txt, origIdx: origIdx };
      }), studentRng);
      html += `<div class="d-flex flex-column gap-2 border rounded p-3 bg-light">
        <span class="text-muted small fw-bold mb-2"><i class="bi bi-list-ol text-primary"></i> จัดเรียงลำดับขั้นตอนตามลำดับที่ถูกต้อง:</span>`;
      for (var o = 0; o < items.length; o++) {
        html += `<div class="input-group input-group-sm mb-1">
          <span class="input-group-text bg-primary text-white fw-bold" style="width:90px;">อันดับที่ ${o+1}</span>
          <select class="form-select student-ordering-select border-primary fw-bold" data-rank-idx="${o}" onchange="autoSaveAnswers()">
            <option value="">-- เลือกรายการ --</option>
            ${shuffledItemsWithOrigIdx.map(function(item) { return `<option value="${item.origIdx}">${escapeHtml(item.text)}</option>`; }).join('')}
          </select>
        </div>`;
      }
      html += `</div>`;
    } else if (q.type === 'categorization') {
      var cats = shuffleWithRng((q.categories || []).slice(), studentRng);
      var items = q.items || [];
      html += `<div class="d-flex flex-column gap-2 border rounded p-3 bg-light">
        <span class="text-muted small fw-bold mb-2"><i class="bi bi-folder-check text-primary"></i> เลือกจัดกลุ่มแต่ละคำศัพท์ลงในหมวดหมู่ที่เหมาะสม:</span>`;
      items.forEach(function(item, idx) {
        html += `<div class="row g-2 align-items-center mb-2 pb-1 border-bottom border-light">
          <div class="col-7 text-dark fw-bold math-content">${renderMathMarkdown(item.text)}</div>
          <div class="col-5">
            <select class="form-select form-select-sm student-cat-select border-primary fw-bold" data-item-idx="${idx}" onchange="autoSaveAnswers()">
              <option value="">-- เลือกหมวดหมู่ --</option>
              ${cats.map(function(c) { return `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`; }).join('')}
            </select>
          </div>
        </div>`;
      });
      html += `</div>`;
    } else if (q.type === 'inlinecloze') {
      html += `<div class="alert alert-info py-2 mb-0 small"><i class="bi bi-info-circle"></i> กรุณาเลือกคำตอบจากเมนู Dropdown ในเนื้อหาโจทย์ด้านบนให้ถูกต้องครบถ้วน</div>`;
    } else if (q.type === 'hotspot') {
      var mediaUrl = isValidMediaUrl(q.q_image) ? escapeHtml(q.q_image) : '';
      var hsCount = q.hotspotCount || 1;
      html += `<div class="d-flex flex-column gap-2 border rounded p-3 bg-light text-center">
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <span class="text-muted small fw-bold"><i class="bi bi-geo-alt text-danger"></i> คลิกเลือกคำตอบลงบนรูปภาพ (เลือกได้สูงสุด ${hsCount} จุด):</span>
          <button type="button" class="btn btn-sm fw-semibold rounded-pill px-3" style="background:#0f172a; color:#ffffff;" onclick="openExamImageLightboxByUrl('${mediaUrl}', event)">
            <i class="bi bi-zoom-in me-1"></i>ขยายดูรูปให้ชัด
          </button>
        </div>
        <div class="position-relative d-inline-block border rounded overflow-hidden shadow-sm mx-auto mb-2" style="cursor: crosshair; max-width:100%; width:fit-content;">
           <img src="${mediaUrl}" class="img-fluid student-hs-img" onclick="studentClickHotspot(this, event)" style="max-height:460px; object-fit:contain;" draggable="false">
           <div class="student-hs-markers-container position-absolute top-0 start-0 w-100 h-100" style="pointer-events:none;"></div>
        </div>
        <div class="text-center">
           <button type="button" class="btn btn-sm btn-outline-danger px-3 py-1" onclick="clearStudentHotspots(this)"><i class="bi bi-trash"></i> ล้างจุดที่ปักทั้งหมด</button>
        </div>
      </div>`;
    } else if (q.type === 'errorident') {
      var opts = q.options || [];
      html += `<div class="d-flex flex-column gap-2 border rounded p-3 bg-light">
        <span class="text-muted small fw-bold mb-2"><i class="bi bi-patch-question text-warning"></i> เลือกตัวเลือกที่มีข้อผิดพลาดในการเขียน/สะกด:</span>
        <div class="row g-2">`;
      opts.forEach(function(opt, idx) {
        var labelLetter = String.fromCharCode(65 + idx); // A, B, C, D
        html += `<div class="col-md-6">
          <label class="d-flex align-items-center gap-2 p-2 rounded border border-2 cursor-pointer answer-option-label w-100 bg-white" style="cursor:pointer;">
            <input class="form-check-input student-ei-radio mt-0" type="radio" name="student_ei_${q.originalIndex}" value="${idx}" style="transform:scale(1.2);" onchange="highlightSelected(this); autoSaveAnswers();">
            <span class="fw-bold text-dark">${labelLetter}.</span>
            <span class="text-secondary">${escapeHtml(opt)}</span>
          </label>
        </div>`;
      });
      html += `</div></div>`;
    } else if (q.type === 'matrixgrid') {
      var rows = q.rows || [];
      var cols = q.columns || [];
      html += `<div class="border rounded p-3 bg-light overflow-auto">
        <span class="text-muted small fw-bold mb-2 d-block"><i class="bi bi-grid-3x3 text-success"></i> ติ๊กเครื่องหมายลงในช่องตารางของแต่ละแถวเพื่อจับคู่คุณลักษณะ:</span>
        <table class="table table-bordered table-sm text-center mb-0 bg-white" style="min-width: 320px;">
           <thead>
              <tr class="bg-secondary bg-opacity-10">
                 <th></th>
                 ${cols.map(function(c) { return `<th class="small">${escapeHtml(c)}</th>`; }).join('')}
              </tr>
           </thead>
           <tbody>
              ${rows.map(function(r, rIdx) {
                return `<tr>
                   <td class="fw-bold small text-start ps-2 align-middle">${escapeHtml(r)}</td>
                   ${cols.map(function(c, cIdx) {
                     return `<td class="align-middle"><input type="checkbox" class="student-matrix-cb" data-row="${rIdx}" data-col="${cIdx}" onchange="autoSaveAnswers()" style="transform:scale(1.2); cursor:pointer;"></td>`;
                   }).join('')}
                </tr>`;
              }).join('')}
           </tbody>
        </table>
      </div>`;
    } else {
      // essay & shortanswer
      html += `<div>
        <label class="form-label small fw-bold text-primary mb-2"><i class="bi bi-chat-left-text"></i> พิมพ์คำอธิบายคำตอบ:</label>
        <textarea class="form-control student-essay-textarea border-primary" rows="${q.type==='shortanswer'?3:6}" placeholder="กรุณาอธิบายคำตอบที่ถูกต้อง..." oninput="debouncedAutoSaveAnswers()"></textarea>
      </div>`;
    }
    html += `</div>
      <!-- Card Footer Navigation Buttons: ข้อก่อนหน้า / สรุปข้อ / ข้อถัดไป -->
      <div class="card-footer bg-light border-top d-flex justify-content-between align-items-center p-3" style="border-radius: 0 0 16px 16px;">
        <button type="button" class="btn btn-outline-secondary px-3 py-2 fw-semibold" onclick="prevQuestion()" ${qNum === 1 ? 'disabled' : ''}>
          <i class="bi bi-chevron-left me-1"></i> ข้อก่อนหน้า
        </button>
        <span class="fw-bold text-secondary small">ข้อที่ ${qNum} จากทั้งหมด ${totalPlayableQs} ข้อ</span>
        <button type="button" class="btn btn-primary px-3 py-2 fw-semibold" onclick="nextQuestion()" ${qNum === totalPlayableQs ? 'disabled' : ''}>
          ข้อถัดไป <i class="bi bi-chevron-right ms-1"></i>
        </button>
      </div>
    </div>`;
    qNum++;
  });
  html += `</div>`;
  container.innerHTML = html;
  // เปิดใช้ Safe Lightbox กับรูปภาพใน Markdown/บทความ ด้วย
  if (!container._hasMdZoomDelegation) {
    container._hasMdZoomDelegation = true;
    container.addEventListener('click', function(ev) {
      const targetImg = ev.target && ev.target.closest ? ev.target.closest('.math-content img') : null;
      if (targetImg && !targetImg.classList.contains('student-hs-img') && !targetImg.classList.contains('exam-zoomable-img')) {
        openExamImageLightboxByUrl(targetImg.src, ev);
      }
    });
  }
  // Render MathJax ทั้งหมดหลังจาก HTML เสร็จ
  triggerMathJax(container);
  // โหลดสื่อ Drive (audio/video) ผ่าน fetch+blob
  setTimeout(loadAllDriveMedia, 300);

  // ตั้งค่า Active ข้อแรกบน Question Palette ทันที
  if (playableQuestions.length > 0) {
    setActivePaletteButton(playableQuestions[0].originalIndex);
  }

  // คืนค่าคำตอบจาก localStorage (กรณีไฟดับ/รีเฟรช) — คืนค่าเวลาที่เหลือด้วย
  var savedSeconds = restoreSavedAnswers(exam.id);

  // อัปเดตสถานะของ Question Palette ทันที
  updateQuestionPaletteStatus();

  // เริ่มจับเวลา + ติดตั้ง Anti-Cheat + ซิงค์สถานะ Server
  startExamTimer(parseInt(exam.time), savedSeconds);
  attachAntiCheatListeners();
  startExamSessionHeartbeat();

  if (currentUser && currentUser.token && typeof google !== 'undefined' && google.script && google.script.run) {
    google.script.run
      .withSuccessHandler(function(res) {
        if (!examInProgress || !res) return;
        if (res.sessionExpired) {
          examInProgress = false;
          if (examTimerInterval) clearInterval(examTimerInterval);
          stopExamSessionHeartbeat();
          removeAntiCheatListeners();
          closeExamImageLightbox();
          exitExamFullscreen();
          Swal.fire({ icon: 'error', title: 'เซสชันถูกยกเลิก', text: res.message || 'มีการเข้าสู่ระบบจากอุปกรณ์อื่น', allowOutsideClick: false }).then(function() {
            currentUser = null;
            document.getElementById('view-exam-room').classList.add('hidden');
            document.getElementById('view-login').classList.remove('hidden');
          });
          return;
        }
        if (res.alreadySubmitted) {
          examInProgress = false;
          if (examTimerInterval) clearInterval(examTimerInterval);
          stopExamSessionHeartbeat();
          removeAntiCheatListeners();
          closeExamImageLightbox();
          exitExamFullscreen();
          Swal.fire({ icon: 'info', title: 'ส่งข้อสอบแล้ว', text: res.message, allowOutsideClick: false }).then(function() {
            document.getElementById('view-exam-room').classList.add('hidden');
            document.getElementById('view-student').classList.remove('hidden');
            loadStudentExamsTable();
          });
          return;
        }
        if (res.isNewSession === true) {
          clearAutoSave();
          clearAllRenderedExamAnswers();
          examViolationCount = 0;
          startExamTimer(parseInt(exam.time, 10) || 60, null);
          return;
        }
        if (typeof res.violationCount === 'number' && res.violationCount > examViolationCount) {
          examViolationCount = res.violationCount;
          if (examViolationCount >= examMaxViolations) {
            Swal.fire({ icon: 'error', title: ' ส่งข้อสอบอัตโนมัติ', text: 'ตรวจพบประวัติการออกจากหน้าจอครบกำหนดแล้ว ระบบกำลังส่งคำตอบ', showConfirmButton: false, allowOutsideClick: false, timer: 2500 }).then(function() {
              submitExam(true);
            });
            return;
          }
        }
        if (typeof res.remainingSeconds === 'number') {
          if (res.remainingSeconds <= 0) {
            submitExam(true);
            return;
          }
          const localRem = (savedSeconds && savedSeconds > 0) ? savedSeconds : ((parseInt(exam.time, 10) || 60) * 60);
          if (res.remainingSeconds < localRem - 5) {
            startExamTimer(parseInt(exam.time, 10) || 60, res.remainingSeconds);
          }
        }
      })
      .initOrSyncExamSession(currentUser.token, exam.id, parseInt(exam.time, 10) || 60);
  }

  // โหมดเต็มหน้าจอถูกเปิดแบบ Synchronous ตั้งแต่กดปุ่ม "เข้าห้องสอบ" แล้ว (ไม่หน่วง setTimeout เพื่อรักษา User Gesture)

  // แจ้งเตือน Toast เข้าห้องสอบ
  showAppToast('เข้าสู่ห้องสอบแล้ว', 'ระบบบันทึกคำตอบอัตโนมัติ (Auto-Save) ตลอดการสอบ', 'info', 3500);
}

function highlightSelected(input) {
  if (!input) return;
  var isCheckbox = input.type === 'checkbox';
  if (isCheckbox) {
    var label = input.closest('.answer-option-label');
    if (label) {
      if (input.checked) {
        label.classList.add('border-primary', 'bg-primary', 'bg-opacity-10');
      } else {
        label.classList.remove('border-primary', 'bg-primary', 'bg-opacity-10');
      }
    }
  } else {
    var name = input.getAttribute('name');
    if (name) {
      document.querySelectorAll(`input[name="${name}"]`).forEach(function(r) {
        var l = r.closest('.answer-option-label');
        if (l) l.classList.remove('border-primary', 'bg-primary', 'bg-opacity-10');
      });
    }
    var label = input.closest('.answer-option-label');
    if (label) label.classList.add('border-primary', 'bg-primary', 'bg-opacity-10');
  }
}

function studentClickHotspot(imgEl, event) {
  if (!examInProgress) return;
  const rect = imgEl.getBoundingClientRect();
  let x = ((event.clientX - rect.left) / rect.width) * 100;
  let y = ((event.clientY - rect.top) / rect.height) * 100;
  x = Math.round(x * 10) / 10;
  y = Math.round(y * 10) / 10;
  
  const card = imgEl.closest('.question-student-node');
  const hsCount = parseInt(card.getAttribute('data-hscount')) || 1;
  const clicksStr = card.getAttribute('data-hs-clicks');
  const clicks = clicksStr ? JSON.parse(clicksStr) : [];
  
  if (clicks.length >= hsCount) {
    clicks.shift();
  }
  clicks.push({ x: x, y: y });
  
  card.setAttribute('data-hs-clicks', JSON.stringify(clicks));
  drawStudentHotspots(card);
  autoSaveAnswers();
}

function drawStudentHotspots(card) {
  const container = card.querySelector('.student-hs-markers-container');
  if (!container) return;
  container.innerHTML = '';
  
  const clicksStr = card.getAttribute('data-hs-clicks');
  const clicks = clicksStr ? JSON.parse(clicksStr) : [];
  
  clicks.forEach((click, idx) => {
    const marker = document.createElement('div');
    marker.className = 'student-hs-marker position-absolute bg-danger rounded-circle d-flex align-items-center justify-content-center text-white fw-bold';
    marker.style.width = '20px';
    marker.style.height = '20px';
    marker.style.fontSize = '12px';
    marker.style.border = '2px solid white';
    marker.style.transform = 'translate(-50%, -50%)';
    marker.style.left = click.x + '%';
    marker.style.top = click.y + '%';
    marker.innerText = clicks.length > 1 ? (idx + 1) : '';
    container.appendChild(marker);
  });
}

function clearStudentHotspots(btn) {
  if (!examInProgress) return;
  const card = btn.closest('.question-student-node');
  card.removeAttribute('data-hs-clicks');
  drawStudentHotspots(card);
  autoSaveAnswers();
}

/**
 * สลับสถานะ ย่อ/พับเก็บ หรือ ขยายบทความในมุมมองนักเรียน
 * @param {HTMLElement} btn ปุ่มกดสลับ
 * @param {string} passageId รหัสไอดีของกล่องบทความ
 */
function toggleStudentPassage(btn, passageId) {
  const box = document.getElementById(passageId);
  if (!box) return;
  const wrapper = box.closest('.student-passage-wrapper');
  const banner = wrapper ? wrapper.querySelector('.student-passage-collapsed-banner') : null;
  const icon = btn.querySelector('i');
  const label = btn.querySelector('.passage-btn-label');
  
  const isExpanded = (box.style.display !== 'none');
  if (isExpanded) {
    box.style.display = 'none';
    if (banner) banner.classList.remove('d-none');
    if (icon) icon.className = 'bi bi-chevron-down me-1';
    if (label) label.innerText = 'เปิดบทความ';
    btn.classList.remove('btn-outline-primary');
    btn.classList.add('btn-primary', 'text-white');
    btn.setAttribute('aria-expanded', 'false');
  } else {
    box.style.display = 'block';
    if (banner) banner.classList.add('d-none');
    if (icon) icon.className = 'bi bi-chevron-up me-1';
    if (label) label.innerText = 'ย่อบทความ';
    btn.classList.remove('btn-primary', 'text-white');
    btn.classList.add('btn-outline-primary');
    btn.setAttribute('aria-expanded', 'true');
  }
}

/**
 * เปิดขยายบทความเมื่อคลิกแถบแจ้งเตือนที่พับอยู่
 * @param {string} passageId รหัสไอดีของกล่องบทความ
 * @param {HTMLElement} banner แถบแจ้งเตือนที่ถูกกด
 */
function expandStudentPassage(passageId, banner) {
  const box = document.getElementById(passageId);
  if (!box) return;
  const wrapper = box.closest('.student-passage-wrapper');
  const btn = wrapper ? wrapper.querySelector('.btn-toggle-passage') : null;
  if (btn) {
    toggleStudentPassage(btn, passageId);
  } else {
    box.style.display = 'block';
    if (banner) banner.classList.add('d-none');
  }
}

/** จับเวลาสอบ — รองรับ savedSeconds เพื่อต่อเวลาจากไฟดับ/รีเฟรช */
/** จับเวลาสอบ — รองรับ savedSeconds เพื่อต่อเวลาจากไฟดับ/รีเฟรช และอัปเดต UI นาฬิกาใหม่ */
function startExamTimer(minutes, savedSeconds) {
  var maxSeconds = (minutes || 60) * 60;
  var initialSeconds = (savedSeconds && savedSeconds > 0) ? savedSeconds : maxSeconds;
  var endTime = Date.now() + (initialSeconds * 1000);
  var display = document.getElementById('lbl-time-remaining');

  var getRemainingSeconds = function() {
    return Math.max(0, Math.round((endTime - Date.now()) / 1000));
  };

  var totalSeconds = getRemainingSeconds();
  updateTimerDisplayV2(totalSeconds, display, maxSeconds);
  if (examTimerInterval) clearInterval(examTimerInterval);

  var warned5Min = (totalSeconds <= 300);

  examTimerInterval = setInterval(function() {
    totalSeconds = getRemainingSeconds();
    updateTimerDisplayV2(totalSeconds, display, maxSeconds);

    // บันทึกเวลาทุก 15 วินาที (การเลือกคำตอบยังคงบันทึกทันที / การพิมพ์ใช้ Debounce 400ms)
    if (totalSeconds % 15 === 0 && examInProgress) {
      autoSaveAnswers(totalSeconds);
    }

    // แจ้งเตือน 5 นาทีสุดท้าย
    if (totalSeconds <= 300 && !warned5Min) {
      warned5Min = true;
      showAppToast('เตือนเวลาสอบ', 'เหลือเวลาทำข้อสอบอีก 5 นาทีสุดท้าย กรุณาตรวจทานคำตอบ', 'warning', 5000);
    }

    if (totalSeconds <= 0) {
      clearInterval(examTimerInterval);
      var delayMs = Math.floor(Math.random() * 15000) + 1000;
      Swal.fire({
        title: 'หมดเวลาสอบ!',
        html: '<div class="mb-3">ระบบกำลังจัดคิวส่งข้อสอบอัตโนมัติ...</div><div class="spinner-border text-primary" role="status"></div><br><small class="text-muted mt-2">กรุณารอห้ามปิดหน้าต่างนี้</small>',
        icon: 'warning',
        showConfirmButton: false,
        allowOutsideClick: false
      });
      setTimeout(function() { submitExam(true); }, delayMs);
    }
  }, 1000);
}

function updateTimerDisplayV2(totalSeconds, displayElement, maxSeconds) {
  var safeSec = Math.max(0, totalSeconds);
  var m = Math.floor(safeSec / 60);
  var s = safeSec % 60;
  var timeStr = (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s);
  if (displayElement) displayElement.innerText = timeStr;

  var pBar = document.getElementById('timer-progress-bar');
  var badge = document.getElementById('timer-status-badge');
  var icon = document.getElementById('timer-icon');

  if (maxSeconds && maxSeconds > 0 && pBar) {
    var pct = Math.max(0, Math.min(100, (safeSec / maxSeconds) * 100));
    pBar.style.width = pct + '%';
  }

  if (safeSec <= 300) {
    if (displayElement) displayElement.className = 'display-6 fw-bold tracking-tight text-danger timer-urgent-pulse';
    if (pBar) pBar.className = 'progress-bar bg-danger';
    if (badge) {
      badge.className = 'badge bg-danger text-white border border-danger px-2 py-1';
      badge.innerText = 'ใกล้หมดเวลา!';
    }
    if (icon) icon.className = 'bi bi-alarm-fill text-danger fs-5';
  } else if (safeSec <= 600) {
    if (displayElement) displayElement.className = 'display-6 fw-bold tracking-tight text-warning';
    if (pBar) pBar.className = 'progress-bar bg-warning';
    if (badge) {
      badge.className = 'badge bg-warning text-dark border border-warning px-2 py-1';
      badge.innerText = 'เตือนเวลา';
    }
    if (icon) icon.className = 'bi bi-clock-fill text-warning fs-5';
  } else {
    if (displayElement) displayElement.className = 'display-6 fw-bold tracking-tight text-dark';
    if (pBar) pBar.className = 'progress-bar bg-primary';
    if (badge) {
      badge.className = 'badge bg-success-subtle text-success border border-success-subtle px-2 py-1';
      badge.innerText = 'ปกติ';
    }
    if (icon) icon.className = 'bi bi-clock-history text-primary fs-5';
  }
}

// ==========================================
// [NEW] ฟังก์ชันตรวจสอบว่าข้อสอบข้อนั้นถูกตอบแล้วหรือไม่
// ==========================================
function checkCardIsAnswered(card, qType) {
  if (!card) return false;
  if (!qType) qType = card.getAttribute('data-qtype');
  if (qType === 'section_header') return true;

  if (['objective', 'reading', 'listening', 'imagebased'].indexOf(qType) !== -1) {
    var checkedRadio = card.querySelector('.student-choice-radio:checked');
    var checkedCb = card.querySelector('.student-choice-checkbox:checked');
    return !!(checkedRadio || checkedCb);
  }
  if (qType === 'truefalse') {
    var multiRows = card.querySelectorAll('.student-tf-statement-row');
    if (multiRows.length > 0) {
      var allTfSelected = true;
      multiRows.forEach(function(row) {
        if (!row.querySelector('input[type="radio"]:checked')) allTfSelected = false;
      });
      return allTfSelected;
    }
    return !!card.querySelector('.student-tf-radio:checked');
  }
  if (qType === 'fillinblank') {
    var inp = card.querySelector('.student-fillblank-input');
    return !!(inp && inp.value.trim() !== '');
  }
  if (qType === 'cloze') {
    var inputs = card.querySelectorAll('.student-cloze-input');
    if (inputs.length === 0) return false;
    var allFilled = true;
    inputs.forEach(function(inp) { if (inp.value.trim() === '') allFilled = false; });
    return allFilled;
  }
  if (qType === 'matching') {
    var selects = card.querySelectorAll('.student-matching-select');
    if (selects.length === 0) return false;
    var allSelected = true;
    selects.forEach(function(sel) { if (sel.value === '') allSelected = false; });
    return allSelected;
  }
  if (qType === 'ordering') {
    var selects = card.querySelectorAll('.student-ordering-select');
    if (selects.length === 0) return false;
    var allSelected = true;
    selects.forEach(function(sel) { if (sel.value === '') allSelected = false; });
    return allSelected;
  }
  if (qType === 'categorization') {
    var selects = card.querySelectorAll('.student-cat-select');
    if (selects.length === 0) return false;
    var allSelected = true;
    selects.forEach(function(sel) { if (sel.value === '') allSelected = false; });
    return allSelected;
  }
  if (qType === 'inlinecloze') {
    var selects = card.querySelectorAll('.student-ic-select');
    if (selects.length === 0) return false;
    var allSelected = true;
    selects.forEach(function(sel) { if (sel.value === '') allSelected = false; });
    return allSelected;
  }
  if (qType === 'hotspot') {
    var clicksStr = card.getAttribute('data-hs-clicks');
    var clicks = clicksStr ? JSON.parse(clicksStr) : [];
    return clicks.length > 0;
  }
  if (qType === 'errorident') {
    return !!card.querySelector('.student-ei-radio:checked');
  }
  if (qType === 'matrixgrid') {
    var rows = card.querySelectorAll('tbody tr');
    if (rows.length === 0) return false;
    var allRowsAnswered = true;
    rows.forEach(function(tr) {
      if (tr.querySelectorAll('.student-matrix-cb:checked').length === 0) allRowsAnswered = false;
    });
    return allRowsAnswered;
  }
  var ta = card.querySelector('.student-essay-textarea');
  return !!(ta && ta.value.trim() !== '');
}

// ==========================================
// [NEW] ฟังก์ชันจัดการ Question Palette Navigation & Single-Question Display
// ==========================================
function jumpToExamQuestion(origIdx) {
  // สั่งหยุดเล่นเสียง/วิดีโอจากข้อเดิมทันทีก่อนสลับข้อ
  document.querySelectorAll('#exam-questions-container audio, #exam-questions-container video').forEach(function(media) {
    try { if (!media.paused) media.pause(); } catch(e) {}
  });

  var cards = document.querySelectorAll('.question-student-node');
  var found = false;
  cards.forEach(function(card) {
    if (card.getAttribute('data-qtype') === 'section_header') {
      card.style.display = 'none';
      return;
    }
    if (card.getAttribute('data-origindex') == origIdx) {
      card.style.display = 'block';
      found = true;
      var examTitle = document.getElementById('lbl-exam-title');
      if (examTitle) {
        examTitle.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      card.style.display = 'none';
    }
  });

  if (found) {
    setActivePaletteButton(origIdx);
    // หากอยู่บนหน้าจอขนาดเล็ก (Mobile / Tablet แนวตั้ง) ให้พับเก็บแผงข้อสอบอัตโนมัติ เพื่อให้ผู้สอบโฟกัสที่ตัวข้อสอบได้เต็มจอ
    if (window.innerWidth < 992) {
      toggleExamPalette(null, false);
    }
  }
}

function nextQuestion() {
  var cards = Array.from(document.querySelectorAll('.question-student-node')).filter(function(c) {
    return c.getAttribute('data-qtype') !== 'section_header';
  });
  var currentIdx = cards.findIndex(function(c) {
    return c.style.display !== 'none';
  });
  if (currentIdx !== -1 && currentIdx < cards.length - 1) {
    var nextOrigIdx = cards[currentIdx + 1].getAttribute('data-origindex');
    jumpToExamQuestion(nextOrigIdx);
  }
}

function prevQuestion() {
  var cards = Array.from(document.querySelectorAll('.question-student-node')).filter(function(c) {
    return c.getAttribute('data-qtype') !== 'section_header';
  });
  var currentIdx = cards.findIndex(function(c) {
    return c.style.display !== 'none';
  });
  if (currentIdx > 0) {
    var prevOrigIdx = cards[currentIdx - 1].getAttribute('data-origindex');
    jumpToExamQuestion(prevOrigIdx);
  }
}

function setActivePaletteButton(origIdx) {
  document.querySelectorAll('.palette-btn').forEach(function(btn) {
    btn.classList.remove('current-view');
  });
  var activeBtn = document.getElementById('palette_btn_' + origIdx);
  if (activeBtn) {
    activeBtn.classList.add('current-view');
  }
}

/**
 * สลับการแสดงผล/ซ่อน แผงข้อสอบทั้งหมด (Question Palette) บนหน้าจอมือถือและแท็บเล็ต
 * @param {HTMLElement} [btn] ปุ่มกดสลับ (ถ้ามี)
 * @param {boolean} [forceState] บังคับสถานะ true=เปิด, false=พับเก็บ
 */
function toggleExamPalette(btn, forceState) {
  const collapseEl = document.getElementById('palette-collapse-content');
  if (!collapseEl) return;
  const toggleBtn = btn || document.getElementById('btn-toggle-palette');
  const icon = toggleBtn ? toggleBtn.querySelector('i') : null;
  const label = document.getElementById('lbl-toggle-palette');
  
  let willCollapse;
  if (typeof forceState === 'boolean') {
    willCollapse = !forceState;
  } else {
    willCollapse = !collapseEl.classList.contains('d-none');
  }
  
  if (willCollapse) {
    collapseEl.classList.add('d-none');
    if (icon) icon.className = 'bi bi-chevron-down me-1';
    if (label) label.innerText = 'เปิดแผงข้อ';
    if (toggleBtn) {
      toggleBtn.classList.remove('btn-outline-primary');
      toggleBtn.classList.add('btn-primary', 'text-white');
    }
  } else {
    collapseEl.classList.remove('d-none');
    if (icon) icon.className = 'bi bi-chevron-up me-1';
    if (label) label.innerText = 'พับเก็บ';
    if (toggleBtn) {
      toggleBtn.classList.remove('btn-primary', 'text-white');
      toggleBtn.classList.add('btn-outline-primary');
    }
  }
}

function setupQuestionScrollObserver() {
  // โหมดแสดงทีละข้อ ไม่จำเป็นต้องใช้ scroll observer
}

function updateQuestionPaletteStatus() {
  var cards = document.querySelectorAll('.question-student-node');
  var answeredCount = 0;
  var totalCount = 0;

  cards.forEach(function(card) {
    var qType = card.getAttribute('data-qtype');
    if (qType === 'section_header') return;
    totalCount++;

    var origIdx = card.getAttribute('data-origindex');
    var btn = document.getElementById('palette_btn_' + origIdx);
    var isAnswered = checkCardIsAnswered(card, qType);

    if (btn) {
      if (isAnswered) {
        btn.classList.add('answered');
        btn.classList.remove('unanswered');
      } else {
        btn.classList.remove('answered');
        btn.classList.add('unanswered');
      }
    }
    if (isAnswered) answeredCount++;
  });

  var badge = document.getElementById('palette-progress-badge');
  if (badge) {
    badge.innerText = 'ตอบแล้ว ' + answeredCount + '/' + totalCount + ' ข้อ';
    if (totalCount > 0 && answeredCount === totalCount) {
      badge.className = 'badge bg-success text-white border border-success px-2 py-1';
    } else {
      badge.className = 'badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1';
    }
  }
}

function submitExam(isAutoSubmit) {
  if (isAutoSubmit) {
    processExamSubmission();
    return;
  }

  var unansweredQuestions = [];
  var questionNodes = document.querySelectorAll('.question-student-node');
  var qNum = 1;
  
  questionNodes.forEach(function(card) {
    var qType = card.getAttribute('data-qtype');
    if (qType === 'section_header') return;
    
    var isAnswered = checkCardIsAnswered(card, qType);
    if (!isAnswered) { unansweredQuestions.push(qNum); }
    qNum++;
  });
  var alertTitle = 'ยืนยันการส่งข้อสอบ?';
  var alertHtml = 'หากกดส่งแล้วจะไม่สามารถกลับมาแก้ไขได้อีก';
  var alertIcon = 'question';
  if (unansweredQuestions.length > 0) {
    alertTitle = 'คุณยังทำข้อสอบไม่ครบ!';
    alertIcon = 'warning';
    var listStr = unansweredQuestions.join(', ');
    if (unansweredQuestions.length > 15) {
      listStr = unansweredQuestions.slice(0, 15).join(', ') + ' และข้ออื่นๆ รวม ' + unansweredQuestions.length + ' ข้อ';
    }
    alertHtml = 'พบว่าคุณ <b>ยังไม่ได้ตอบคำถาม</b> จำนวน ' + unansweredQuestions.length + ' ข้อ<br>' +
                '<div class="text-danger mt-2 mb-3 px-3 py-2 border border-danger rounded bg-danger bg-opacity-10" style="font-size: 0.95rem;">' +
                '<b>ข้อที่ยังไม่ได้ตอบ: ' + listStr + '</b></div>' +
                'คุณต้องการส่งข้อสอบทั้งที่ยังทำไม่ครบใช่หรือไม่?';
  }

  Swal.fire({ 
    title: alertTitle, html: alertHtml, icon: alertIcon, 
    showCancelButton: true, confirmButtonColor: '#198754', cancelButtonColor: '#d33',
    confirmButtonText: 'ยืนยันการส่ง', cancelButtonText: 'กลับไปทำต่อ' 
  }).then((result) => { 
    if (result.isConfirmed) { processExamSubmission(); } 
  });
}

function processExamSubmission() {
  if (_isSubmittingExam) return;
  _isSubmittingExam = true;
  if (_autoSaveDebounceTimer) {
    clearTimeout(_autoSaveDebounceTimer);
    _autoSaveDebounceTimer = null;
  }
  // หยุดสื่อทั้งหมดที่กำลังเล่นอยู่
  try {
    document.querySelectorAll('#exam-questions-container audio, #exam-questions-container video').forEach(function(media) { media.pause(); });
    document.querySelectorAll('#exam-questions-container iframe').forEach(function(iframe) { iframe.src = iframe.src; });
  } catch(e) {}
  // หยุด Timer, Heartbeat, Lightbox และ Anti-Cheat
  if (examTimerInterval) clearInterval(examTimerInterval);
  stopExamSessionHeartbeat();
  closeExamImageLightbox();
  examInProgress = false;
  removeAntiCheatListeners();
  exitExamFullscreen();

  // รวบรวมคำตอบดิบ (rawAnswers) — คะแนนคำนวณฝั่งเซิร์ฟเวอร์
  var rawAnswers = [];
  document.querySelectorAll('.question-student-node').forEach(function(card) {
    var origIndex = parseInt(card.getAttribute('data-origindex'));
    var qType = card.getAttribute('data-qtype');
    if (qType === 'section_header') return;
    
    if (['objective', 'reading', 'listening', 'imagebased'].indexOf(qType) !== -1) {
      var checkedCbs = card.querySelectorAll('.student-choice-checkbox:checked');
      if (checkedCbs.length > 0 || card.querySelector('.student-choice-checkbox')) {
        var selectedIndices = [];
        checkedCbs.forEach(function(cb) { selectedIndices.push(parseInt(cb.value)); });
        rawAnswers.push({
          type: qType,
          originalIndex: origIndex,
          selectedChoiceOrigIndices: selectedIndices,
          selectedChoiceOrigIdx: selectedIndices[0] !== undefined ? selectedIndices[0] : null
        });
      } else {
        var checked = card.querySelector('.student-choice-radio:checked');
        rawAnswers.push({
          type: qType,
          originalIndex: origIndex,
          selectedChoiceOrigIdx: checked ? parseInt(checked.value) : null
        });
      }
    } else if (qType === 'truefalse') {
      var multiRows = card.querySelectorAll('.student-tf-statement-row');
      if (multiRows.length > 0) {
        var tfAnswers = [];
        multiRows.forEach(function(row) {
          var ch = row.querySelector('input[type="radio"]:checked');
          tfAnswers.push(ch ? (ch.value === 'true') : null);
        });
        rawAnswers.push({
          type: 'truefalse',
          originalIndex: origIndex,
          tfAnswers: tfAnswers
        });
      } else {
        var checked = card.querySelector('.student-tf-radio:checked');
        rawAnswers.push({
          type: 'truefalse',
          originalIndex: origIndex,
          trueFalseAns: checked ? (checked.value === 'true') : null
        });
      }
    } else if (qType === 'fillinblank') {
      var inp = card.querySelector('.student-fillblank-input');
      rawAnswers.push({
        type: 'fillinblank',
        originalIndex: origIndex,
        fillText: inp ? inp.value.trim() : ''
      });
    } else if (qType === 'cloze') {
      var clozeTexts = [];
      card.querySelectorAll('.student-cloze-input').forEach(function(inp) {
        clozeTexts.push(inp.value.trim());
      });
      rawAnswers.push({
        type: 'cloze',
        originalIndex: origIndex,
        clozeTexts: clozeTexts
      });
    } else if (qType === 'matching') {
      var matchingAnswers = [];
      card.querySelectorAll('.student-matching-select').forEach(function(sel) {
        matchingAnswers.push(sel.value.trim());
      });
      rawAnswers.push({
        type: 'matching',
        originalIndex: origIndex,
        matchingAnswers: matchingAnswers
      });
    } else if (qType === 'ordering') {
      var orderingIndices = [];
      card.querySelectorAll('.student-ordering-select').forEach(function(sel) {
        orderingIndices.push(sel.value !== '' ? parseInt(sel.value) : null);
      });
      rawAnswers.push({
        type: 'ordering',
        originalIndex: origIndex,
        orderingIndices: orderingIndices
      });
    } else if (qType === 'categorization') {
      var catAnswers = [];
      card.querySelectorAll('.student-cat-select').forEach(function(sel) {
        catAnswers.push(sel.value);
      });
      rawAnswers.push({
        type: 'categorization',
        originalIndex: origIndex,
        catAnswers: catAnswers
      });
    } else if (qType === 'inlinecloze') {
      var icAnswers = [];
      card.querySelectorAll('.student-ic-select').forEach(function(sel) {
        icAnswers.push(sel.value !== '' ? parseInt(sel.value) : null);
      });
      rawAnswers.push({
        type: 'inlinecloze',
        originalIndex: origIndex,
        icAnswers: icAnswers
      });
    } else if (qType === 'hotspot') {
      const clicksStr = card.getAttribute('data-hs-clicks');
      const clicks = clicksStr ? JSON.parse(clicksStr) : [];
      rawAnswers.push({
        type: 'hotspot',
        originalIndex: origIndex,
        hotspotClicks: clicks,
        hotspotClick: clicks[0] || null
      });
    } else if (qType === 'errorident') {
      var checked = card.querySelector('.student-ei-radio:checked');
      rawAnswers.push({
        type: 'errorident',
        originalIndex: origIndex,
        selectedChoiceOrigIdx: checked ? parseInt(checked.value) : null
      });
    } else if (qType === 'matrixgrid') {
      var matrixAnswers = [];
      var rows = card.querySelectorAll('tbody tr');
      rows.forEach(function(row) {
        var rowArr = [];
        row.querySelectorAll('.student-matrix-cb').forEach(function(cb) {
          rowArr.push(cb.checked);
        });
        matrixAnswers.push(rowArr);
      });
      rawAnswers.push({
        type: 'matrixgrid',
        originalIndex: origIndex,
        matrixAnswers: matrixAnswers
      });
    } else {
      var ta = card.querySelector('.student-essay-textarea');
      rawAnswers.push({
        type: qType,
        originalIndex: origIndex,
        essayText: ta ? ta.value.trim() : ''
      });
    }
  });

  var submissionData = {
    examId:         currentExamData.id,
    examName:       currentExamData.name,
    subjectId:      currentExamData.subjId,
    examPin:        currentExamData.enteredPin || '',
    violationCount: examViolationCount,
    rawAnswers:     rawAnswers
  };

  Swal.fire({ title: 'กำลังบันทึกคำตอบ...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
  google.script.run
    .withSuccessHandler(function(res) {
      _isSubmittingExam = false;
      if (res.success) {
        clearAutoSave(); // ล้าง localStorage หลังส่งสำเร็จ
        Swal.fire({
          icon: 'success',
          title: 'ส่งข้อสอบสำเร็จ!',
          text: 'ระบบได้บันทึกคำตอบของคุณเรียบร้อยแล้ว',
          confirmButtonText: 'กลับสู่หน้าหลัก',
          allowOutsideClick: false
        }).then(function() {
          document.getElementById('view-exam-room').classList.add('hidden');
          document.getElementById('view-student').classList.remove('hidden');
          document.querySelectorAll('[onclick="logout()"]').forEach(function(el) { el.style.display = ''; });
          loadStudentExamsTable();
        });
      } else if (res && res.alreadySubmitted) {
        clearAutoSave();
        Swal.fire({
          icon: 'info',
          title: 'ส่งข้อสอบแล้ว',
          text: res.message || 'คุณได้ทำและส่งข้อสอบชุดนี้ไปแล้ว',
          confirmButtonText: 'กลับสู่หน้าหลัก',
          allowOutsideClick: false
        }).then(function() {
          document.getElementById('view-exam-room').classList.add('hidden');
          document.getElementById('view-student').classList.remove('hidden');
          document.querySelectorAll('[onclick="logout()"]').forEach(function(el) { el.style.display = ''; });
          loadStudentExamsTable();
        });
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'การส่งข้อสอบติดขัด',
          html: `<div class="text-start small text-secondary">
            <div class="text-danger fw-bold mb-2"><i class="bi bi-exclamation-triangle-fill me-1"></i> ${res.message || 'ระบบไม่สามารถบันทึกข้อมูลได้'}</div>
            <div class="alert alert-info py-2 mb-0 small"><b>ไม่ต้องกังวล:</b> คำตอบของคุณยังถูกบันทึกไว้อย่างปลอดภัยในเครื่อง กรุณากดปุ่ม <b>"ลองส่งอีกครั้ง"</b> ด้านล่างเพื่อส่งข้อมูลใหม่</div>
          </div>`,
          showCancelButton: true,
          confirmButtonText: '<i class="bi bi-arrow-repeat me-1"></i> ลองส่งอีกครั้ง',
          confirmButtonColor: '#4f46e5',
          cancelButtonText: 'ปิด',
          allowOutsideClick: false
        }).then(function(r) {
          if (r.isConfirmed) {
            processExamSubmission();
          }
        });
      }
    })
    .withFailureHandler(function(err) {
      _isSubmittingExam = false;
      Swal.fire({
        icon: 'error',
        title: 'การเชื่อมต่อขัดข้อง',
        html: `<div class="text-start small text-secondary">
          <div class="text-danger fw-bold mb-2"><i class="bi bi-wifi-off me-1"></i> ${err.message || 'ระบบไม่สามารถติดต่อเซิร์ฟเวอร์ได้ชั่วคราว'}</div>
          <div class="alert alert-info py-2 mb-0 small"><b>ไม่ต้องกังวล:</b> คำตอบของคุณถูกสำรองไว้ในเครื่องแล้ว กรุณาตรวจสอบสัญญาณอินเทอร์เน็ตแล้วกดปุ่ม <b>"ลองส่งอีกครั้ง"</b></div>
        </div>`,
        showCancelButton: true,
        confirmButtonText: '<i class="bi bi-arrow-repeat me-1"></i> ลองส่งอีกครั้ง',
        confirmButtonColor: '#4f46e5',
        cancelButtonText: 'ปิด',
        allowOutsideClick: false
      }).then(function(r) {
        if (r.isConfirmed) {
          processExamSubmission();
        }
      });
    })
    .studentSubmitExam(currentUser ? currentUser.token : '', currentUser.uid, submissionData);
}

function uploadQuestionMedia(input, type) {
  const file = input.files[0];
  if (!file) return;
  
  // Enforce image, audio, or video uploads
  const allowedTypes = ['image/', 'audio/', 'video/'];
  const isValidType = allowedTypes.some(t => file.type.startsWith(t));
  if (!isValidType) {
     Swal.fire('ประเภทไฟล์ไม่ถูกต้อง', 'กรุณาอัปโหลดไฟล์รูปภาพ ไฟล์เสียง หรือไฟล์วิดีโอเท่านั้น', 'warning');
     input.value = '';
     return;
  }
  
  // Enforce size limit <= 10MB
  if (file.size > 10 * 1024 * 1024) {
     Swal.fire('ขนาดไฟล์ใหญ่เกินไป', 'ขนาดไฟล์สื่อต้องไม่เกิน 10MB กรุณาลดขนาดหรือบีบอัดไฟล์ก่อนอัปโหลด', 'warning');
     input.value = '';
     return;
  }

  const parent = input.closest(type === 'q' ? '.mb-3' : '.col-md-6');
  const hiddenInput = parent.querySelector(type === 'q' ? '.form-q-image' : '.form-choice-image');
  const previewDiv = parent.querySelector(type === 'q' ? '.q-image-preview' : '.c-image-preview');
  const reader = new FileReader();
  
  reader.onload = function(e) {
    previewDiv.innerHTML = '<span class="spinner-border spinner-border-sm text-primary"></span> <span class="small text-muted">กำลังอัปโหลดสื่อ...</span>';
    google.script.run
      .withSuccessHandler(function(res) {
        if (res.success) {
          hiddenInput.value = res.url;
          previewDiv.innerHTML = renderMedia(res.url, type === 'q' ? '150px' : '80px');
          _examFormDirty = true;
        } else {
          previewDiv.innerHTML = '<span class="text-danger small">อัปโหลดไม่สำเร็จ: ' + escapeHtml(res.message) + '</span>';
          input.value = '';
        }
      })
      .withFailureHandler(function(err) {
        previewDiv.innerHTML = '<span class="text-danger small">อัปโหลดไม่สำเร็จ: ' + escapeHtml(err && err.message ? err.message : 'เชื่อมต่อเซิร์ฟเวอร์ล้มเหลว') + '</span>';
        input.value = '';
      })
      .uploadMediaToDrive(currentUser ? currentUser.token : '', e.target.result, 'media_' + new Date().getTime() + '_' + file.name);
  };
  reader.readAsDataURL(file);
}

/**
 * สกัด Google Drive File ID จาก URL ที่ได้จาก uploadMediaToDrive
 * รองรับ format: drive.google.com/uc?id=XXX, /thumbnail?id=XXX
 */
function extractDriveFileId(url) {
  if (!url) return null;
  const s = String(url).trim();
  const sbMatch = s.match(/\/exam-assets\/([^?#]+)/);
  if (sbMatch) return decodeURIComponent(sbMatch[1]);
  const match = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  return match ? match[1] : null;
}

/**
 * รวบรวม Drive File ID ทั้งหมดจากการ์ดข้อสอบ (โจทย์หลัก + ตัวเลือก + Matching)
 */
function collectFileIdsFromCard(card) {
  const ids = [];
  // โจทย์หลัก
  const qImg = card.querySelector('.form-q-image');
  if (qImg && qImg.value) {
    const id = extractDriveFileId(qImg.value);
    if (id) ids.push(id);
  }
  // ตัวเลือก (choice image)
  card.querySelectorAll('.form-choice-image').forEach(function(inp) {
    if (inp.value) {
      const id = extractDriveFileId(inp.value);
      if (id) ids.push(id);
    }
  });
  // Matching
  card.querySelectorAll('.form-match-image, .form-matchr-image').forEach(function(inp) {
    if (inp.value) {
      const id = extractDriveFileId(inp.value);
      if (id) ids.push(id);
    }
  });
  return ids;
}

/**
 * ลบการ์ดข้อสอบ พร้อมลบไฟล์สื่อที่อัปโหลดผ่าน Choose File บน Google Drive
 */
function deleteQuestionCard(btn) {
  const card = btn.closest('.question-item-node');
  if (!card) return;

  const fileIds = collectFileIdsFromCard(card);

  // ลบ Card ออกจาก DOM ทันที
  card.remove();
  reIndexQuestionTitles();

  // ลบไฟล์บน Drive เฉพาะที่อัปโหลดใหม่ (มี File ID)
  if (fileIds.length > 0) {
    fileIds.forEach(function(fileId) {
      google.script.run.deleteMediaFile(currentUser ? currentUser.token : '', fileId);
    });
  }
}

function clearQuestionMedia(btn, type, side) {
  let parent; let fileInp; let urlInp; let previewDiv;
  
  function triggerDriveDelete(urlField) {
    if (urlField && urlField.value) {
      var id = extractDriveFileId(urlField.value);
      if (id) {
        console.log('Sending delete request for ID: ' + id);
        google.script.run.withSuccessHandler(function(res) {
          console.log('Delete result: ', res);
          if (!res.success) {
            console.error('Failed to delete file from Drive:', res.message);
          }
        }).deleteMediaFile(currentUser ? currentUser.token : '', id);
      } else {
        console.log('Could not extract ID from URL: ', urlField.value);
      }
    }
  }

  if (type === 'q') {
    parent = btn.closest('.mb-3');
    fileInp = parent.querySelector('.form-q-image-file');
    urlInp = parent.querySelector('.form-q-image');
    previewDiv = parent.querySelector('.q-image-preview');
    triggerDriveDelete(urlInp);
    if (fileInp) fileInp.value = '';
    if (urlInp) urlInp.value = '';
    if (previewDiv) {
      previewDiv.innerHTML = '';
      let oldMarkers = previewDiv.querySelectorAll('.creator-hs-marker');
      oldMarkers.forEach(function(m) { m.remove(); });
    }
    let card = btn.closest('.question-item-node');
    if (card && card.getAttribute('data-qtype') === 'hotspot') {
      card.querySelectorAll('.form-hs-x').forEach(inp => inp.value = '');
      card.querySelectorAll('.form-hs-y').forEach(inp => inp.value = '');
    }
  } else if (type === 'c') {
    parent = btn.closest('.col-md-6');
    fileInp = parent.querySelector('.form-choice-image-file');
    urlInp = parent.querySelector('.form-choice-image');
    previewDiv = parent.querySelector('.c-image-preview');
    triggerDriveDelete(urlInp);
    if (fileInp) fileInp.value = '';
    if (urlInp) urlInp.value = '';
    if (previewDiv) previewDiv.innerHTML = '';
  } else if (type === 'matching') {
    parent = btn.closest('.form-matching-pair');
    fileInp = parent.querySelector(side === 'left' ? '.form-matching-left-file' : '.form-matching-right-file');
    urlInp = parent.querySelector(side === 'left' ? '.form-matching-left' : '.form-matching-right');
    previewDiv = parent.querySelector(side === 'left' ? '.m-left-preview' : '.m-right-preview');
    triggerDriveDelete(urlInp);
    if (fileInp) fileInp.value = '';
    if (urlInp) urlInp.value = '';
    if (previewDiv) previewDiv.innerHTML = '';
  }
}


function uploadMatchingMedia(input, side) {
  const file = input.files[0];
  if (!file) return;
  
  // Enforce image, audio, or video uploads
  const allowedTypes = ['image/', 'audio/', 'video/'];
  const isValidType = allowedTypes.some(t => file.type.startsWith(t));
  if (!isValidType) {
     Swal.fire('ประเภทไฟล์ไม่ถูกต้อง', 'กรุณาอัปโหลดไฟล์รูปภาพ ไฟล์เสียง หรือไฟล์วิดีโอเท่านั้น', 'warning');
     input.value = '';
     return;
  }
  
  // Enforce size limit <= 10MB
  if (file.size > 10 * 1024 * 1024) {
     Swal.fire('ขนาดไฟล์ใหญ่เกินไป', 'ขนาดไฟล์จับคู่ต้องไม่เกิน 10MB', 'warning');
     input.value = '';
     return;
  }
  
  const parent = input.closest('.form-matching-pair');
  const hiddenInput = parent.querySelector(side === 'left' ? '.form-matching-left' : '.form-matching-right');
  const previewDiv = parent.querySelector(side === 'left' ? '.m-left-preview' : '.m-right-preview');
  const reader = new FileReader();
  
  reader.onload = function(e) {
    previewDiv.innerHTML = '<span class="spinner-border spinner-border-sm text-primary"></span> <span class="small text-muted">กำลังอัปโหลด...</span>';
    google.script.run
      .withSuccessHandler(function(res) {
        if (res.success) {
          hiddenInput.value = res.url;
          previewDiv.innerHTML = renderMedia(res.url, '50px');
          _examFormDirty = true;
        } else {
          previewDiv.innerHTML = '<span class="text-danger small">อัปโหลดไม่สำเร็จ: ' + escapeHtml(res.message) + '</span>';
          input.value = '';
        }
      })
      .withFailureHandler(function(err) {
        previewDiv.innerHTML = '<span class="text-danger small">อัปโหลดไม่สำเร็จ: ' + escapeHtml(err && err.message ? err.message : 'เชื่อมต่อเซิร์ฟเวอร์ล้มเหลว') + '</span>';
        input.value = '';
      })
      .uploadMediaToDrive(currentUser ? currentUser.token : '', e.target.result, 'matching_' + side + '_' + new Date().getTime() + '_' + file.name);
  };
  reader.readAsDataURL(file);
}

// ==========================================
// ADMIN: ดึงข้อสอบทั้งหมดเพื่อปริ้นท์/ดูเฉลย
// ==========================================
function loadAdminAllExams() {
  google.script.run
    .withSuccessHandler(function(exams) {
      globalAdminExamsData = exams || [];
      filterAdminAllExams();
    })
    .withFailureHandler(function(err) {
      console.warn('โหลดรายการข้อสอบทั้งหมดไม่สำเร็จ:', err);
    })
    .adminGetAllExams(currentUser ? currentUser.token : '');
}

function filterAdminAllExams() {
  var searchInp = document.getElementById('admin-search-allexam');
  var q = searchInp ? searchInp.value.trim().toLowerCase() : '';

  if (!q) {
    renderAdminAllExams(globalAdminExamsData);
    return;
  }

  var filtered = (globalAdminExamsData || []).filter(function(ex) {
    var id = String(ex.ExamID || '').toLowerCase();
    var name = String(ex.ExamName || '').toLowerCase();
    var subj = String(ex.SubjectID || '').toLowerCase();
    var tch = String(ex.TeacherName || ex.TeacherID || '').toLowerCase();
    var rooms = String(ex.Rooms || '').toLowerCase();
    return id.includes(q) || name.includes(q) || subj.includes(q) || tch.includes(q) || rooms.includes(q);
  });

  renderAdminAllExams(filtered);
}

function renderAdminAllExams(data) {
  var tbody = document.getElementById('tbl-admin-all-exams');
  if (!tbody) return;

  var list = (data !== undefined) ? data : globalAdminExamsData;
  var countEl = document.getElementById('admin-allexams-count');
  if (countEl) countEl.innerText = (list ? list.length : 0) + ' ชุด';

  var html = '';
  if (!list || list.length === 0) {
     tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4"><i class="bi bi-search fs-4 d-block mb-2 text-secondary opacity-50"></i>ไม่พบข้อมูลชุดข้อสอบที่ตรงกับการค้นหา</td></tr>';
     return;
  }
  list.forEach(function(ex) {
     html += `<tr>
       <td><span class="badge bg-light text-dark border fw-bold">${escapeHtml(ex.ExamID)}</span></td>
       <td class="fw-bold text-dark">${escapeHtml(ex.ExamName || '-')}</td>
       <td><span class="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle">${escapeHtml(ex.SubjectID || '-')}</span></td>
       <td><span class="badge bg-light text-dark border"><i class="bi bi-person-badge"></i> ${escapeHtml(ex.TeacherName || ex.TeacherID)}</span></td>
       <td><span class="badge bg-secondary bg-opacity-10 text-secondary border">${escapeHtml(ex.Rooms || '-')}</span></td>
       <td class="text-center text-nowrap">
         <button class="btn btn-sm btn-primary shadow-sm px-2.5 py-1 rounded-pill text-nowrap d-inline-flex align-items-center justify-content-center gap-1.5" style="font-size: 0.82rem; white-space: nowrap; line-height: 1.4;" onclick="printAdminExam('${ex.ExamID}')">
           <i class="bi bi-printer-fill"></i> ดู/พิมพ์เฉลย
         </button>
       </td>
     </tr>`;
  });
  tbody.innerHTML = html;
}

function printAdminExam(examId) {
  let exam = globalAdminExamsData.find(e => e.ExamID === examId);
  if (!exam) return Swal.fire('ข้อผิดพลาด', 'ไม่พบข้อมูลข้อสอบ', 'error');

  let questions = [];
  try { questions = JSON.parse(exam.QuestionsJSON); } 
  catch (e) { return Swal.fire('ข้อผิดพลาด', 'รูปแบบข้อสอบไม่ถูกต้อง', 'error'); }

  let html = `
  <!DOCTYPE html>
  <html lang="th">
  <head>
    <meta charset="UTF-8">
    <title>เฉลยข้อสอบ - ${exam.ExamName || exam.SubjectID}</title>
    <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
    ${'<' + 'script>'}
      window.MathJax = {
        tex: {
          inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
          displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']]
        },
        svg: { fontCache: 'global' }
      };
    ${'<' + '/script>'}
    ${'<' + 'script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js" id="MathJax-script" async><' + '/script>'}
    <style>
      body { font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; padding: 40px; line-height: 1.6; color: #333; max-width: 900px; margin: 0 auto; background: #f1f5f9; }
      .container { background: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
      h2, h3 { text-align: center; color: #1e3a8a; margin: 10px 0; }
      .header-info { text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px dashed #cbd5e1; }
      .question-box { margin-bottom: 30px; padding: 25px; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; page-break-inside: avoid; }
      .q-text { font-weight: 600; font-size: 18px; margin-bottom: 15px; color: #0f172a; }
      .correct-answer { background-color: #dcfce7; font-weight: 600; color: #166534; border-radius: 6px; padding: 4px 10px; display: inline-block; }
      .opt-list { list-style-type: none; padding-left: 0; margin-top: 15px; }
      .opt-item { margin-bottom: 10px; padding: 8px 12px; border-radius: 6px; }
      img { max-width: 300px; display: block; margin-top: 15px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
      .btn-print { display: block; width: 250px; margin: 0 auto 30px; padding: 15px; background: #2563eb; color: white; text-align: center; border: none; border-radius: 8px; font-size: 18px; font-family: inherit; cursor: pointer; font-weight: bold; box-shadow: 0 4px 6px rgba(37,99,235,0.2); transition: all 0.3s; }
      .btn-print:hover { background: #1d4ed8; transform: translateY(-2px); }
      .score-badge { float: right; font-size: 14px; color: #64748b; font-weight: normal; background: #e2e8f0; padding: 2px 8px; border-radius: 12px; }
      @page { size: A4 portrait; margin: 8mm; }
      @media print {
        body { background: white; padding: 0; }
        .container { box-shadow: none; padding: 0; }
        .btn-print { display: none; }
        .question-box { border: none; border-bottom: 1px solid #ccc; border-radius: 0; background: transparent; padding: 15px 0; }
      }
    </style>
  </head>
  <body>
    <div class="container">
      <button class="btn-print" onclick="window.print()"> พิมพ์ / โหลดเป็น PDF</button>
      <div class="header-info">
        <h2>เฉลยชุดข้อสอบ: ${escapeHtml(exam.ExamName || '-')}</h2>
        <h3>วิชา: ${escapeHtml(exam.SubjectID || '-')}</h3>
        <p style="font-size: 16px; margin-top: 15px;">ผู้สอน: <strong>${escapeHtml(exam.TeacherName || exam.TeacherID)}</strong><br>
        ห้องสอบที่เปิด: <strong>${escapeHtml(exam.Rooms || '-')}</strong> | จำนวน: <strong>${questions.length} ข้อ</strong></p>
      </div>
  `;
  let qNum = 1;
  questions.forEach((q, idx) => {
    if (q.type === 'section_header') {
      let mediaHtml = '';
      if (q.q_image && isValidMediaUrl(q.q_image)) {
        mediaHtml = `<div style="text-align: center; margin-top: 10px;"><img src="${escapeHtml(q.q_image.split('#')[0])}" style="max-height: 200px; display: inline-block;" /></div>`;
      }
      html += `
        <div style="background: linear-gradient(135deg, #1e3a8a 0%, #172554 100%); color: white; padding: 15px; border-radius: 8px; margin-bottom: 20px; margin-top: 30px; font-weight: bold; font-size: 20px; page-break-after: avoid; page-break-inside: avoid;">
           ${escapeHtml(q.question)}
          ${mediaHtml}
        </div>
      `;
      return;
    }

    html += `<div class="question-box">`;
    html += `<div class="q-text">${qNum}. <span class="math-content">${renderMathMarkdown(q.question)}</span> <span class="score-badge">${escapeHtml(q.score || 1)} คะแนน</span></div>`;
    
    // ตรวจสอบรูปภาพโจทย์
    if (q.q_image && isValidMediaUrl(q.q_image)) {
        html += `<img src="${escapeHtml(q.q_image.split('#')[0])}" alt="Image" />`;
    }

    if (q.type === 'objective' || !q.type) {
      html += `<ul class="opt-list">`;
      (q.options || []).forEach((opt, oIdx) => {
       
        let isCorrect = (parseInt(q.correct) === oIdx);
        let cls = isCorrect ? 'correct-answer' : '';
        let icon = isCorrect ? '(คำตอบที่ถูกต้อง)' : '';
        html += `<li class="opt-item ${cls}">${oIdx + 1}) <span class="math-content">${renderMathMarkdown(opt)}</span> <strong>${icon}</strong></li>`;
        
        // ตรวจสอบรูปภาพตัวเลือก
        if (q.opt_images && q.opt_images[oIdx] && isValidMediaUrl(q.opt_images[oIdx])) {
            html += `<img src="${escapeHtml(q.opt_images[oIdx].split('#')[0])}" style="max-width:200px;"/>`;
        }
      });
      html += `</ul>`;
    } else {
      html += `<div style="margin-top: 15px; padding: 15px; background: #f0f9ff; border: 1px dashed #0284c7; border-radius: 8px; color: #0284c7; font-weight: 500;"> [ ข้อสอบอัตนัย / แบบเขียนตอบ ] - ตรวจคำตอบตามดุลยพินิจของผู้สอน</div>`;
    }
    html += `</div>`;
    qNum++;
  });

  html += `</div></body></html>`;

  let printWin = window.open('', '_blank');
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
}

// ==========================================
// [NEW] ฟังก์ชัน BACKUP, RESTORE และ EXPORT EXCEL
// ==========================================

// 1. ฟังก์ชันโหลดเก็บไฟล์สำรองลงคอมพิวเตอร์ (.json)
function backupTeacherExam(examId) {
  var exam = localExamBankStore.find(function(e) { return e.examId === examId; });
  if (!exam) return Swal.fire('ข้อผิดพลาด', 'ไม่พบข้อมูลชุดข้อสอบ', 'error');

  var backupData = JSON.stringify(exam, null, 2);
  var blob = new Blob([backupData], { type: "application/json" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'Backup_Exam_' + (exam.examName || examId) + '.json';
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);

  Swal.fire({ icon: 'success', title: 'ดาวน์โหลดไฟล์สำรองสำเร็จ', text: 'โหลดไฟล์ (.json) ลงในเครื่องแล้ว', timer: 2000, showConfirmButton: false });
}

// 2. ฟังก์ชันอัปโหลดไฟล์เพื่อกู้คืนข้อสอบ (.json)
function restoreTeacherExam(input) {
  var file = input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var examData = JSON.parse(e.target.result);
      if (!examData.questionsJson) throw new Error('รูปแบบไฟล์ไม่ถูกต้อง');

      var payload = {
        token: currentUser ? currentUser.token : '',
        examId: '', 
        examName: (examData.examName || 'ข้อสอบนำเข้า') + ' (กู้คืน)',
        subjectId: examData.subjectId || '',
        term: examData.term || '', type: examData.type || 'สอบ',
        timeLimit: parseInt(examData.timeLimit) || 60,
        rooms: '', 
        teacherId: currentUser.uid, teacherName: currentUser.name,
        questionsJson: examData.questionsJson || '[]'
      };

      Swal.fire({ title: 'กำลังนำเข้าไฟล์สำรอง...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
      google.script.run.withSuccessHandler(function(res) {
        if (res.success) { Swal.fire('สำเร็จ', 'นำเข้าชุดข้อสอบจากไฟล์สำรองเรียบร้อยแล้ว', 'success'); loadTeacherExamsTable(); } 
        else { Swal.fire('ข้อผิดพลาด', res.message, 'error'); }
      }).saveTeacherExamV2(payload);

    } catch(err) { Swal.fire('ล้มเหลว', 'ไฟล์ที่นำเข้าไม่ใช่รูปแบบไฟล์ Backup ข้อสอบของระบบนี้', 'error'); }
    input.value = '';
  };
  reader.readAsText(file);
}

// 3. ฟังก์ชันส่งออกโจทย์ข้อสอบเป็น Excel (.xlsx)
function exportTeacherExamToExcel(examId) {
  var exam = localExamBankStore.find(function(e) { return e.examId === examId; });
  if (!exam) return Swal.fire('ข้อผิดพลาด', 'ไม่พบข้อมูลชุดข้อสอบ', 'error');

  var questions = [];
  try { questions = JSON.parse(exam.questionsJson); } 
  catch(e) { return Swal.fire('ข้อผิดพลาด', 'รูปแบบข้อสอบในระบบไม่ถูกต้อง', 'error'); }

  // สร้างหัวตาราง (เหมือนกับเทมเพลตเป๊ะๆ)
  var ws_data = [
    ['ประเภท (objective/subjective)','โจทย์คำถาม','URL รูปภาพ/สื่อโจทย์ (เว้นได้)','ตัวเลือก 1','URL รูป/สื่อตัวเลือก 1','ตัวเลือก 2','URL รูป/สื่อตัวเลือก 2','ตัวเลือก 3','URL รูป/สื่อตัวเลือก 3','ตัวเลือก 4','URL รูป/สื่อตัวเลือก 4','เฉลย (เลข 1-4)','คะแนน']
  ];

  // นำคำถามแต่ละข้อมาใส่ใน Excel
  questions.forEach(function(q) {
    var type = q.type || 'objective';
    var text = q.question || '';
    var qImg = q.q_image || '';
    var score = (q.score !== undefined && q.score !== null && !isNaN(parseFloat(q.score))) ? parseFloat(q.score) : 1;
    var opts = q.options || ['', '', '', ''];
    var optImgs = q.opt_images || ['', '', '', ''];
    var correct = (q.correct !== undefined && q.correct !== null && q.correct !== '') ? (parseInt(q.correct) + 1) : '';

    if (type === 'subjective') {
      ws_data.push(['subjective', text, qImg, '', '', '', '', '', '', '', '', '', score]);
    } else {
      ws_data.push([
        'objective', text, qImg,
        opts[0] || '', optImgs[0] || '',
        opts[1] || '', optImgs[1] || '',
        opts[2] || '', optImgs[2] || '',
        opts[3] || '', optImgs[3] || '',
        correct, score
      ]);
    }
  });

  // สร้างไฟล์และดาวน์โหลด
  var ws = XLSX.utils.aoa_to_sheet(ws_data);
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ExamData');
  
  var fileName = (exam.examName || exam.examId) + '_Template.xlsx';
  XLSX.writeFile(wb, fileName);
}
// =========================================================================
// [NEW] PRIVATE QUESTION BANK (ระบบคลังข้อสอบส่วนตัวของครู)
// =========================================================================
let currentQuestionBank = [];

function openQuestionBankModal() {
  const modalEl = document.getElementById('modal-question-bank');
  const modal = new bootstrap.Modal(modalEl);
  modal.show();
  loadQuestionBank();
}

function loadQuestionBank() {
  const container = document.getElementById('qb-list-container');
  container.innerHTML = `<div class="text-center text-muted p-5"><div class="spinner-border text-primary spinner-border-sm mb-2"></div><br>กำลังโหลดคลังข้อสอบ...</div>`;
  
  google.script.run
    .withSuccessHandler((res) => {
      currentQuestionBank = res || [];
      filterQuestionBank();
    })
    .withFailureHandler((err) => {
      container.innerHTML = `<div class="alert alert-danger text-center p-3">โหลดข้อมูลล้มเหลว: ${escapeHtml(err.message)}</div>`;
    })
    .teacherGetQuestionBank(currentUser ? currentUser.token : '', currentUser.uid);
}

function filterQuestionBank() {
  const qTypeFilter = document.getElementById('qb-filter-type').value;
  const searchText = document.getElementById('qb-search-text').value.toLowerCase().trim();
  const tagFilter = document.getElementById('qb-filter-tag').value.toLowerCase().trim();
  
  const filtered = currentQuestionBank.filter((item) => {
    if (qTypeFilter && item.questionType !== qTypeFilter) return false;
    if (searchText && !item.questionText.toLowerCase().includes(searchText)) return false;
    if (tagFilter && !item.category.toLowerCase().includes(tagFilter)) return false;
    return true;
  });
  
  renderQuestionBankList(filtered);
}

function getQuestionTypeName(type) {
  const map = {
    objective: 'ปรนัย',
    essay: 'อัตนัย',
    truefalse: 'ถูก/ผิด',
    fillinblank: 'เติมคำ',
    cloze: 'Cloze Test',
    matching: 'จับคู่',
    ordering: 'เรียงลำดับ',
    shortanswer: 'คำตอบสั้น',
    reading: 'อ่านบทความ',
    listening: 'ฟังเสียง',
    imagebased: 'ดูภาพแล้วตอบ',
    categorization: 'จัดกลุ่ม',
    inlinecloze: 'เลือกเติมคำ',
    hotspot: 'ชี้จุดบนภาพ',
    errorident: 'หาคำผิด',
    matrixgrid: 'ตารางความสัมพันธ์'
  };
  return map[type] || type;
}

function renderQuestionBankList(questions) {
  const container = document.getElementById('qb-list-container');
  if (questions.length === 0) {
    container.innerHTML = `<div class="text-center text-muted p-5 bg-white border rounded">ไม่มีคำถามในคลังที่ตรงกับเงื่อนไขการค้นหา</div>`;
    updateImportButtonCount();
    return;
  }
  
  let html = '';
  questions.forEach((item) => {
    const typeLabel = getQuestionTypeName(item.questionType);
    html += `
      <div class="card bg-white border border-slate-200 shadow-sm p-3 d-flex flex-row justify-content-between align-items-center gap-3 qb-item-card">
        <div class="d-flex align-items-start gap-3" style="flex: 1; min-width: 0;">
          <input type="checkbox" class="form-check-input qb-select-cb mt-1" data-qb-id="${item.id}" onchange="updateImportButtonCount()" style="transform: scale(1.2); cursor: pointer;">
          <div style="min-width: 0;">
            <div class="d-flex align-items-center gap-2 mb-1 flex-wrap">
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle fw-bold" style="font-size:0.75rem;">${escapeHtml(typeLabel)}</span>
              ${item.category && item.category.trim() !== '' && item.category.trim().toLowerCase() !== 'ทั่วไป' && item.category.trim() !== typeLabel ? `<span class="badge bg-success-subtle text-success border border-success-subtle fw-medium" style="font-size:0.75rem;"><i class="bi bi-tag"></i> ${escapeHtml(item.category)}</span>` : ''}
              <small class="text-muted" style="font-size:0.7rem;">${escapeHtml(item.timestamp)}</small>
            </div>
            <div class="text-slate-800 fw-medium text-truncate-2" style="font-size:0.9rem;">${escapeHtml(item.questionText)}</div>
          </div>
        </div>
        <div class="d-flex gap-1 flex-shrink-0">
          <button type="button" class="btn btn-sm btn-outline-primary d-flex align-items-center gap-1" onclick="previewQuestionFromBank('${item.id}')" title="ดูตัวอย่างข้อสอบ"><i class="bi bi-eye"></i> ดูตัวอย่าง</button>
          <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteQuestionFromBank('${item.id}')" title="ลบออกจากคลัง"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    `;
  });
  
  container.innerHTML = html;
  updateImportButtonCount();
}

function updateImportButtonCount() {
  const checked = document.querySelectorAll('.qb-select-cb:checked');
  const btn = document.getElementById('btn-import-questions');
  if (btn) {
    btn.innerText = `นำเข้าคำถามที่เลือก (${checked.length})`;
    btn.disabled = checked.length === 0;
  }
}

function deleteQuestionFromBank(qbId) {
  Swal.fire({
    title: 'ยืนยันการลบ?',
    text: 'คุณแน่ใจว่าต้องการลบข้อคำถามนี้ออกจากคลังข้อสอบส่วนตัวหรือไม่?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'ลบออก',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#ef4444'
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({ title: 'กำลังลบ...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
      google.script.run
        .withSuccessHandler((res) => {
          if (res.success) {
            Swal.fire('ลบสำเร็จ', res.message, 'success');
            loadQuestionBank();
          } else {
            Swal.fire('ล้มเหลว', res.message, 'error');
          }
        })
        .withFailureHandler((err) => {
          Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
        })
        .teacherDeleteQuestionFromBank(currentUser ? currentUser.token : '', qbId, currentUser.uid, currentUser.name);
    }
  });
}

function importSelectedQuestions() {
  const checkedCbs = document.querySelectorAll('.qb-select-cb:checked');
  if (checkedCbs.length === 0) return;
  
  let count = 0;
  checkedCbs.forEach((cb) => {
    const qbId = cb.getAttribute('data-qb-id');
    const qbItem = currentQuestionBank.find((item) => item.id === qbId);
    if (qbItem) {
      try {
        const questionObj = JSON.parse(qbItem.questionData);
        addNewQuestionField(questionObj);
        count++;
      } catch (e) {
        console.error('Error importing question:', e);
      }
    }
  });
  
  reIndexQuestionTitles();
  
  const modalEl = document.getElementById('modal-question-bank');
  const modal = bootstrap.Modal.getInstance(modalEl);
  if (modal) modal.hide();
  
  Swal.fire('สำเร็จ', `นำเข้าข้อสอบจากคลังเข้าสู่ชุดปัจจุบันเรียบร้อยแล้ว จำนวน ${count} ข้อ`, 'success');
}

function saveIndividualQuestionToBank(btn) {
  const card = btn.closest('.question-item-node');
  const indexStr = card.querySelector('.text-title-index').innerText;
  const qIndex = parseInt(indexStr.replace(/[^0-9]/g, '')) - 1;
  const questionObj = serializeQuestionNode(card, qIndex);
  if (!questionObj) return;
  
  Swal.fire({
    title: 'บันทึกเข้าคลังข้อสอบ',
    input: 'text',
    inputLabel: 'หมวดหมู่ / ป้ายกำกับ (เช่น บทที่ 1, คำศัพท์, แกรมม่า)',
    inputValue: 'ทั่วไป',
    showCancelButton: true,
    inputPlaceholder: 'กรอกป้ายกำกับ...',
    confirmButtonText: 'บันทึก',
    cancelButtonText: 'ยกเลิก',
    inputValidator: (value) => {
      if (!value) {
        return 'กรุณากรอกหมวดหมู่/ป้ายกำกับ';
      }
    }
  }).then((result) => {
    if (result.isConfirmed) {
      const category = result.value.trim();
      const subjectId = document.getElementById('form-subject-id').value.trim();
      
      Swal.fire({ title: 'กำลังบันทึก...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
      
      google.script.run
        .withSuccessHandler((res) => {
          if (res.success) {
            Swal.fire('สำเร็จ', res.message, 'success');
          } else {
            Swal.fire('ล้มเหลว', res.message, 'error');
          }
        })
        .withFailureHandler((err) => {
          Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
        })
        .teacherSaveQuestionToBank(currentUser ? currentUser.token : '', currentUser.uid, currentUser.name, subjectId, category, JSON.stringify(questionObj));
    }
  });
}

function serializeQuestionNode(node, qIndex) {
  const qType = node.getAttribute('data-qtype');
  const rawQText = node.querySelector('.form-q-text').value;
  const qImg = node.querySelector('.form-q-image').value.trim();
  const rawScore = parseFloat(node.querySelector('.form-q-score').value);
  const qScore = qType === 'section_header' ? 0 : (!isNaN(rawScore) && rawScore >= 0 ? Math.round(rawScore * 10000) / 10000 : 1);
  if (!rawQText || !rawQText.trim()) {
    Swal.fire('แจ้งเตือน', 'กรุณากรอกโจทย์คำถามในข้อที่ ' + (qIndex + 1), 'warning');
    return null;
  }
  const qText = rawQText.replace(/\s+$/, '');
  const questionObj = { type: qType, question: qText, q_image: qImg, score: qScore };
  if (['objective', 'reading', 'listening', 'imagebased'].indexOf(qType) !== -1) {
    const choices = []; const choiceImgs = [];
    node.querySelectorAll('.form-choice-text').forEach(function(inp) { choices.push(inp.value.trim()); });
    node.querySelectorAll('.form-choice-image').forEach(function(inp) { choiceImgs.push(inp.value.trim()); });
    const nonEmptyCount = choices.filter(function(c, idx) { return c !== '' || (choiceImgs[idx] && choiceImgs[idx] !== ''); }).length;
    if (nonEmptyCount < 2) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกข้อความหรือใส่รูปภาพตัวเลือกอย่างน้อย 2 ตัวเลือกในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    const checkedBoxes = Array.from(node.querySelectorAll('.check-correct-choice:checked, .radio-correct-choice:checked'));
    if (checkedBoxes.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณาเลือกตัวเลือกเฉลยที่ถูกต้องอย่างน้อย 1 ตัวเลือกในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    for (let b = 0; b < checkedBoxes.length; b++) {
      const cIdx = parseInt(checkedBoxes[b].value, 10);
      if (!choices[cIdx] && !(choiceImgs[cIdx] && choiceImgs[cIdx] !== '')) {
        Swal.fire('แจ้งเตือน', 'ตัวเลือกเฉลยที่เลือก (ตัวเลือกที่ ' + (cIdx + 1) + ') ในข้อที่ ' + (qIndex + 1) + ' ยังไม่มีข้อความหรือรูปภาพ', 'warning');
        return null;
      }
    }
    questionObj.options = choices;
    questionObj.opt_images = choiceImgs;
    if (checkedBoxes.length === 1) {
      questionObj.correct = parseInt(checkedBoxes[0].value);
    } else {
      questionObj.correct = checkedBoxes.map(function(cb) { return parseInt(cb.value); });
    }
    
    if (qType === 'reading' || node.querySelector('.form-q-passage')?.value?.trim()) {
      const passageEl = node.querySelector('.form-q-passage');
      const rawPassage = passageEl ? passageEl.value : '';
      if (qType === 'reading' && (!rawPassage || !rawPassage.trim())) {
        Swal.fire('แจ้งเตือน', 'กรุณากรอกบทความ/Passage ในข้อที่ ' + (qIndex + 1), 'warning');
        return null;
      }
      if (rawPassage && rawPassage.trim()) {
        questionObj.passage = rawPassage.replace(/\s+$/, '');
      }
    }
  } else if (qType === 'truefalse') {
    const multiSwitch = node.querySelector('.check-tf-multi-switch');
    const isMultiTF = multiSwitch && multiSwitch.checked;
    if (isMultiTF) {
      const tfRows = node.querySelectorAll('.form-tf-statement-row');
      const tfItems = [];
      for (let r = 0; r < tfRows.length; r++) {
        const row = tfRows[r];
        const stmtText = row.querySelector('.form-tf-stmt-text').value.trim();
        const checkedRadio = row.querySelector('.form-tf-stmt-radio:checked');
        if (!stmtText) {
          Swal.fire('แจ้งเตือน', 'กรุณากรอกข้อความย่อยที่ ' + (r + 1) + ' ในข้อที่ ' + (qIndex + 1), 'warning');
          return null;
        }
        if (!checkedRadio) {
          Swal.fire('แจ้งเตือน', 'กรุณาเลือกเฉลย ถูก/ผิด สำหรับข้อความย่อยที่ ' + (r + 1) + ' ในข้อที่ ' + (qIndex + 1), 'warning');
          return null;
        }
        tfItems.push({
          text: stmtText,
          correct: (checkedRadio.value === 'true')
        });
      }
      if (tfItems.length < 2) {
        Swal.fire('แจ้งเตือน', 'โหมดชุดข้อความย่อยต้องมีอย่างน้อย 2 ข้อในข้อที่ ' + (qIndex + 1), 'warning');
        return null;
      }
      questionObj.tfItems = tfItems;
      questionObj.correct = tfItems[0].correct;
    } else {
      const tfRadio = node.querySelector('.radio-tf-correct:checked');
      if (!tfRadio) {
        Swal.fire('แจ้งเตือน', 'กรุณาเลือกคำตอบ ถูก หรือ ผิด ในข้อที่ ' + (qIndex + 1), 'warning');
        return null;
      }
      questionObj.correct = (tfRadio.value === 'true');
    }
  } else if (qType === 'fillinblank') {
    const fillVal = node.querySelector('.form-q-fillblank').value.trim();
    if (!fillVal) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกเฉลยคำตอบเติมคำในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.correct = fillVal;
  } else if (qType === 'cloze') {
    const clozeVal = node.querySelector('.form-q-clozeblanks').value.trim();
    if (!clozeVal) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกเฉลยตามลำดับในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.blanks = clozeVal.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
  } else if (qType === 'matching') {
    const pairs = [];
    node.querySelectorAll('.form-matching-pair').forEach(function(pNode) {
      const left = pNode.querySelector('.form-matching-left').value.trim();
      const right = pNode.querySelector('.form-matching-right').value.trim();
      if (left && right) pairs.push({ left: left, right: right });
    });
    if (pairs.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกข้อมูลคู่จับคู่อย่างน้อย 1 คู่ในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.pairs = pairs;
  } else if (qType === 'ordering') {
    const items = [];
    node.querySelectorAll('.form-ordering-item').forEach(function(inp) {
      const val = inp.value.trim();
      if (val) items.push(val);
    });
    if (items.length < 2) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกข้อมูลลำดับอย่างน้อย 2 ขั้นตอนในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.items = items;
    questionObj.correctOrder = items.map(function(_, idx) { return idx; });
  } else if (qType === 'categorization') {
    const cats = node.querySelector('.form-cat-categories').value.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
    if (cats.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกหมวดหมู่อย่างน้อย 1 หมวดหมู่ในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    const items = [];
    const itemTexts = node.querySelectorAll('.form-cat-item-text');
    const itemCats = node.querySelectorAll('.form-cat-item-category');
    for (let idx = 0; idx < itemTexts.length; idx++) {
      const txt = itemTexts[idx].value.trim();
      const cat = itemCats[idx].value;
      if (txt && cat) {
        items.push({ text: txt, category: cat });
      }
    }
    if (items.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกรายการและหมวดหมู่อย่างน้อย 1 รายการในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.categories = cats;
    questionObj.items = items;
  } else if (qType === 'inlinecloze') {
    const dropdowns = [];
    const correct = [];
    const groups = node.querySelectorAll('.form-ic-group');
    for (let gIdx = 0; gIdx < groups.length; gIdx++) {
      const grp = groups[gIdx];
      const opts = grp.querySelector('.form-ic-options').value.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
      const corr = grp.querySelector('.form-ic-correct').value;
      if (opts.length > 0 && corr !== '') {
        dropdowns.push(opts);
        correct.push(parseInt(corr));
      }
    }
    if (dropdowns.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกตัวเลือกและระบุเฉลยในช่องว่างอย่างน้อย 1 ช่องในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.dropdowns = dropdowns;
    questionObj.correct = correct;
  } else if (qType === 'hotspot') {
    const hotspots = [];
    const rows = node.querySelectorAll('.form-hs-target-row');
    for (let hsIdx = 0; hsIdx < rows.length; hsIdx++) {
      const row = rows[hsIdx];
      const hx = row.querySelector('.form-hs-x').value;
      const hy = row.querySelector('.form-hs-y').value;
      const hTol = row.querySelector('.form-hs-tolerance').value;
      if (hx !== '' && hy !== '') {
        hotspots.push({
          x: parseFloat(hx),
          y: parseFloat(hy),
          tolerance: parseFloat(hTol) || 8
        });
      }
    }
    if (hotspots.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณาเพิ่มจุดเป้าหมายและคลิกปักหมุดบนภาพอย่างน้อย 1 จุดในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.hotspots = hotspots;
  } else if (qType === 'errorident') {
    const choices = [];
    node.querySelectorAll('.form-ei-option').forEach(function(inp) { choices.push(inp.value.trim()); });
    const correctSel = node.querySelector('.form-ei-correct').value;
    if (choices.filter(function(c) { return c !== ''; }).length < 2) {
      Swal.fire('แจ้งเตือน', 'กรุณากรอกตัวเลือกคำที่ผิดอย่างน้อย 2 ตัวเลือกในข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    questionObj.options = choices;
    questionObj.correct = parseInt(correctSel);
  } else if (qType === 'matrixgrid') {
    const rows = [];
    node.querySelectorAll('.form-matrix-row').forEach(function(inp) { if (inp.value.trim()) rows.push(inp.value.trim()); });
    const cols = [];
    node.querySelectorAll('.form-matrix-col').forEach(function(inp) { if (inp.value.trim()) cols.push(inp.value.trim()); });
    if (rows.length === 0 || cols.length === 0) {
      Swal.fire('แจ้งเตือน', 'กรุณาระบุกรอบข้อมูล แถว และ คอลัมน์ ในตารางความสัมพันธ์ข้อที่ ' + (qIndex + 1), 'warning');
      return null;
    }
    
    const correctMatrix = [];
    for (let r = 0; r < rows.length; r++) {
      const rowArr = [];
      for (let c = 0; c < cols.length; c++) {
        const cb = node.querySelector(`.form-matrix-grid-cb[data-row="${r}"][data-col="${c}"]`);
        rowArr.push(cb ? cb.checked : false);
      }
      correctMatrix.push(rowArr);
    }
    questionObj.rows = rows;
    questionObj.columns = cols;
    questionObj.correct = correctMatrix;
  }
  return questionObj;
}

function previewQuestionFromBank(qbId) {
  const item = currentQuestionBank.find(i => i.id === qbId);
  if (!item) return;
  
  let qObj;
  try {
    qObj = JSON.parse(item.questionData);
  } catch (e) {
    Swal.fire('ข้อผิดพลาด', 'ข้อมูลข้อสอบเสียหาย ไม่สามารถพรีวิวได้', 'error');
    return;
  }
  
  const typeLabel = getQuestionTypeName(qObj.type);
  let html = `
    <div class="text-start" style="font-family: inherit;">
      <div class="mb-3 p-3 bg-light rounded border border-light-subtle">
        <div class="mb-2">
          <span class="badge bg-primary-subtle text-primary border border-primary-subtle fw-bold mb-1">${typeLabel}</span>
          <span class="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25 fw-semibold mb-1"><i class="bi bi-star"></i> คะแนนเต็ม: ${formatScore(qObj.score !== undefined ? qObj.score : 1)} คะแนน</span>
        </div>
        <div class="fs-6 fw-bold text-dark math-content lh-base">${getRenderedQuestionHtml(qObj, false)}</div>
      </div>
  `;
  
  if (qObj.q_image && isValidMediaUrl(qObj.q_image)) {
    html += `<div class="text-center my-3 p-2 border rounded bg-white">${renderMedia(qObj.q_image, '200px', 'img-fluid border')}</div>`;
  }
  
  let answerHtml = '';
  const qType = qObj.type;
  
  if (['objective', 'reading', 'listening', 'imagebased'].indexOf(qType) !== -1) {
    answerHtml += '<div class="d-flex flex-column gap-2 mt-2">';
    const opts = qObj.options || [];
    const optImgs = qObj.opt_images || [];
    opts.forEach((opt, oIdx) => {
      const isCorrect = (oIdx === qObj.correct);
      answerHtml += `
        <div class="p-3 border rounded d-flex align-items-start gap-2 ${isCorrect ? 'border-success bg-success bg-opacity-10 text-success fw-bold' : 'bg-white'}">
          <span class="badge ${isCorrect ? 'bg-success' : 'bg-secondary'} rounded-circle mt-1">${oIdx + 1}</span>
          <div class="flex-grow-1">
            <div class="math-content">${renderMathMarkdown(opt)}</div>
            ${optImgs[oIdx] && isValidMediaUrl(optImgs[oIdx]) ? `<div class="mt-2">${renderMedia(optImgs[oIdx], '100px', 'img-fluid border')}</div>` : ''}
          </div>
          ${isCorrect ? '<span class="ms-auto text-success fw-bold"><i class="bi bi-check-circle-fill"></i> เฉลยข้อที่ถูก</span>' : ''}
        </div>`;
    });
    answerHtml += '</div>';
  } else if (qType === 'truefalse') {
    answerHtml += `
      <div class="d-flex gap-2 mt-2">
        <div class="p-3 border rounded flex-grow-1 text-center ${qObj.correct === true ? 'border-success bg-success bg-opacity-10 text-success fw-bold' : 'bg-white'}">
          <i class="bi bi-check-circle-fill"></i> ถูก (True) ${qObj.correct === true ? ' (เฉลย)' : ''}
        </div>
        <div class="p-3 border rounded flex-grow-1 text-center ${qObj.correct === false ? 'border-success bg-success bg-opacity-10 text-success fw-bold' : 'bg-white'}">
          <i class="bi bi-x-circle-fill"></i> ผิด (False) ${qObj.correct === false ? ' (เฉลย)' : ''}
        </div>
      </div>`;
  } else if (qType === 'fillinblank') {
    answerHtml += `<div class="p-3 border border-success bg-success bg-opacity-10 text-success rounded-3 mt-2">
      <div class="small fw-bold"><i class="bi bi-check-circle-fill"></i> เฉลยคำตอบเติมคำ:</div>
      <div class="fs-6 mt-1 fw-bold">${escapeHtml(qObj.correct)}</div>
    </div>`;
  } else if (qType === 'cloze') {
    answerHtml += `<div class="p-3 border border-success bg-success bg-opacity-10 text-success rounded-3 mt-2">
      <div class="small fw-bold"><i class="bi bi-check-circle-fill"></i> เฉลยคำตอบตามช่องว่าง:</div>
      <ol class="mb-0 mt-1 pl-3">
        ${qObj.blanks ? qObj.blanks.map((b, bIdx) => `<li>ช่องที่ ${bIdx+1}: <span class="fw-bold">${escapeHtml(b)}</span></li>`).join('') : ''}
      </ol>
    </div>`;
  } else if (qType === 'matching') {
    answerHtml += '<div class="d-flex flex-column gap-2 mt-2">';
    const pairs = qObj.pairs || [];
    pairs.forEach((pair, pIdx) => {
      answerHtml += `
        <div class="p-3 border rounded bg-white shadow-sm d-flex justify-content-between align-items-center">
          <div class="math-content text-dark" style="flex:1;"><strong>คู่ที่ ${pIdx+1}:</strong> ${renderMathMarkdown(pair.left)}</div>
          <div class="text-success px-3 fs-5">↔</div>
          <div class="math-content text-success fw-bold" style="flex:1; text-align:right;">${renderMathMarkdown(pair.right)}</div>
        </div>`;
    });
    answerHtml += '</div>';
  } else if (qType === 'ordering') {
    answerHtml += '<div class="d-flex flex-column gap-2 mt-2">';
    const items = qObj.items || [];
    items.forEach((item, idx) => {
      answerHtml += `
        <div class="p-3 border rounded bg-white shadow-sm d-flex align-items-center gap-3">
          <span class="badge bg-success rounded-circle">${idx + 1}</span>
          <div class="math-content flex-grow-1">${renderMathMarkdown(item)}</div>
          <span class="text-success small fw-bold"><i class="bi bi-check-circle-fill"></i> อันดับ ${idx+1}</span>
        </div>`;
    });
    answerHtml += '</div>';
  } else if (qType === 'categorization') {
    answerHtml += '<div class="d-flex flex-column gap-2 mt-2">';
    const cats = qObj.categories || [];
    const items = qObj.items || [];
    cats.forEach((cat) => {
      const matchItems = items.filter(it => it.category === cat).map(it => it.text);
      answerHtml += `
        <div class="p-3 border rounded bg-white shadow-sm">
          <div class="fw-bold text-success mb-2"><i class="bi bi-folder-check"></i> หมวดหมู่: [${escapeHtml(cat)}]</div>
          <div class="math-content text-secondary ps-3">${matchItems.length > 0 ? escapeHtml(matchItems.join(', ')) : 'ไม่มีรายการ'}</div>
        </div>`;
    });
    answerHtml += '</div>';
  } else if (qType === 'inlinecloze') {
    answerHtml += '<div class="d-flex flex-column gap-2 mt-2">';
    const drops = qObj.dropdowns || [];
    const correct = qObj.correct || [];
    drops.forEach((opts, dIdx) => {
      const corrIdx = correct[dIdx];
      const corrText = opts[corrIdx] || 'ไม่ระบุ';
      answerHtml += `
        <div class="p-3 border rounded bg-white shadow-sm">
          <span class="fw-bold text-dark">ช่องคำตอบที่ ${dIdx+1}:</span> เฉลย = <span class="text-success fw-bold">${escapeHtml(corrText)}</span>
          <div class="text-muted small mt-1">ตัวเลือกทั้งหมด: ${escapeHtml(opts.join(', '))}</div>
        </div>`;
    });
    answerHtml += '</div>';
  } else if (qType === 'hotspot') {
    answerHtml += `<div class="p-3 border border-success bg-success bg-opacity-10 text-success rounded-3 mt-2">
      <div class="small fw-bold"><i class="bi bi-geo-alt-fill"></i> พิกัดเป้าหมายการชี้จุด (${qObj.hotspots ? qObj.hotspots.length : 0} จุด):</div>
      <ul class="mb-0 mt-1 pl-3">
        ${qObj.hotspots ? qObj.hotspots.map((hs, idx) => `<li>จุดที่ ${idx+1}: พิกัด X: ${hs.x}%, Y: ${hs.y}% (ระยะเบี่ยงเบน: ${hs.tolerance}px)</li>`).join('') : ''}
      </ul>
    </div>`;
  } else if (qType === 'errorident') {
    answerHtml += '<div class="d-flex flex-column gap-2 mt-2">';
    const opts = qObj.options || [];
    opts.forEach((opt, oIdx) => {
      const isCorrect = (oIdx === qObj.correct);
      answerHtml += `
        <div class="p-3 border rounded d-flex align-items-center gap-2 ${isCorrect ? 'border-success bg-success bg-opacity-10 text-success fw-bold' : 'bg-white'}">
          <span class="badge ${isCorrect ? 'bg-success' : 'bg-secondary'} rounded-circle">${String.fromCharCode(65 + oIdx)}</span>
          <div class="flex-grow-1 math-content">${escapeHtml(opt)}</div>
          ${isCorrect ? '<span class="ms-auto text-success fw-bold"><i class="bi bi-check-circle-fill"></i> เฉลยจุดที่ผิด</span>' : ''}
        </div>`;
    });
    answerHtml += '</div>';
  } else if (qType === 'matrixgrid') {
    answerHtml += '<div class="table-responsive mt-2"><table class="table table-bordered table-sm text-center mb-0 bg-white" style="font-size: 0.85rem;">';
    answerHtml += '<thead class="bg-light"><tr><th></th>' + qObj.columns.map(c => `<th>${escapeHtml(c)}</th>`).join('') + '</tr></thead><tbody>';
    qObj.rows.forEach((r, rIdx) => {
      answerHtml += `<tr><td class="fw-bold align-middle text-start ps-2">${escapeHtml(r)}</td>`;
      qObj.columns.forEach((c, cIdx) => {
        const checked = qObj.correct[rIdx] && qObj.correct[rIdx][cIdx];
        answerHtml += `<td class="align-middle">${checked ? '<span class="text-success fw-bold fs-5"></span>' : '-'}</td>`;
      });
      answerHtml += '</tr>';
    });
    answerHtml += '</tbody></table></div>';
  } else {
    answerHtml += `<div class="p-3 border border-warning bg-warning bg-opacity-10 text-warning-emphasis rounded-3 mt-2">
      <div class="small fw-bold"><i class="bi bi-pencil-square"></i> ข้อสอบข้อเขียนอัตนัย:</div>
      <div class="mt-1 small">นักเรียนต้องพิมพ์อธิบายคำตอบด้วยตนเอง คุณครูต้องตรวจให้คะแนนผ่านแผงจัดการคะแนนหลังสอบเสร็จ</div>
    </div>`;
  }
  
  html += answerHtml + '</div>';
  
  Swal.fire({
    title: '<i class="bi bi-eye"></i> ดูตัวอย่างข้อสอบ',
    html: html,
    width: '650px',
    confirmButtonText: 'ปิดพรีวิว',
    didOpen: () => {
      triggerMathJax(Swal.getHtmlContainer());
    }
  });
}

// ==========================================
// Auto-load Drive Media (MutationObserver)
// ทำงานทุกจุดที่มี .drive-media-wrap ถูก inject
// ==========================================
function loadSingleDriveMedia(wrap) {
  if (wrap.getAttribute('data-loaded')) return;
  wrap.setAttribute('data-loaded', '1');
  var driveId = wrap.getAttribute('data-driveid');
  var el  = wrap.querySelector('.drive-media-el');
  var msg = wrap.querySelector('.drive-load-msg');
  if (!driveId || !el) return;
  if (msg) msg.innerHTML = '<i class="bi bi-cloud-download"></i> กำลังโหลดสื่อ...';
  google.script.run
    .withSuccessHandler(function(res) {
      if (res && res.success) {
        el.src = res.dataUrl;
        el.load();
        if (msg) msg.style.display = 'none';
      } else {
        if (msg) msg.innerHTML = '<span class="text-danger"><i class="bi bi-exclamation-triangle"></i> โหลดสื่อไม่สำเร็จ</span>';
      }
    })
    .withFailureHandler(function() {
      if (msg) msg.innerHTML = '<span class="text-danger"><i class="bi bi-exclamation-triangle"></i> โหลดสื่อไม่สำเร็จ</span>';
    })
    .getMediaBase64(currentUser ? currentUser.token : '', driveId);
}

function loadAllDriveMedia() {
  document.querySelectorAll('.drive-media-wrap:not([data-loaded])').forEach(function(w) {
    loadSingleDriveMedia(w);
  });
}

(function initDriveMediaObserver() {
  if (typeof MutationObserver === 'undefined') return;
  var obs = new MutationObserver(function(mutations) {
    mutations.forEach(function(m) {
      m.addedNodes.forEach(function(node) {
        if (node.nodeType !== 1) return;
        var wraps = node.classList && node.classList.contains('drive-media-wrap')
          ? [node]
          : Array.from(node.querySelectorAll ? node.querySelectorAll('.drive-media-wrap:not([data-loaded])') : []);
        wraps.forEach(function(w) { loadSingleDriveMedia(w); });
      });
    });
  });
  obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
})();

// ==========================================
// SAFE IN-PAGE EXAM IMAGE LIGHTBOX, WATERMARK & SESSION GUARD
// ==========================================
var _lbScale = 1;
var _lbPanX = 0;
var _lbPanY = 0;
var _lbIsDragging = false;
var _lbStartX = 0;
var _lbStartY = 0;
var _lbPinchDist = 0;

function applyExamLightboxTransform() {
  const img = document.getElementById('exam-lightbox-img');
  const label = document.getElementById('exam-lb-zoom-label');
  if (img) {
    img.style.transform = `translate3d(${_lbPanX}px, ${_lbPanY}px, 0) scale(${_lbScale})`;
  }
  if (label) {
    label.innerText = Math.round(_lbScale * 100) + '%';
  }
}

function resetExamLightbox() {
  _lbScale = 1;
  _lbPanX = 0;
  _lbPanY = 0;
  applyExamLightboxTransform();
}

function zoomExamLightbox(delta) {
  const nextScale = Math.min(4, Math.max(1, Math.round((_lbScale + delta) * 100) / 100));
  _lbScale = nextScale;
  if (_lbScale <= 1) {
    _lbPanX = 0;
    _lbPanY = 0;
  }
  applyExamLightboxTransform();
}

function openExamImageLightboxFromEl(wrapEl, ev) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  if (!wrapEl) return;
  const img = wrapEl.querySelector('img');
  if (!img) return;
  const src = img.getAttribute('data-zoom-src') || img.src;
  openExamImageLightboxByUrl(src, ev);
}

function openExamImageLightboxByUrl(url, ev) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  if (!url) return;
  const lb = document.getElementById('exam-image-lightbox');
  const lbImg = document.getElementById('exam-lightbox-img');
  if (!lb || !lbImg) return;
  lbImg.src = getHighResMediaUrl(url, 2000);
  resetExamLightbox();
  lb.classList.remove('hidden');
}

function closeExamImageLightbox() {
  const lb = document.getElementById('exam-image-lightbox');
  if (lb) lb.classList.add('hidden');
  resetExamLightbox();
}

(function bindExamLightboxInteractions() {
  const stage = document.getElementById('exam-lb-stage');
  if (!stage) return;

  stage.addEventListener('wheel', function(e) {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.25 : -0.25;
    zoomExamLightbox(step);
  }, { passive: false });

  stage.addEventListener('mousedown', function(e) {
    if (e.target && e.target.id === 'exam-lightbox-img' && _lbScale > 1) {
      _lbIsDragging = true;
      _lbStartX = e.clientX - _lbPanX;
      _lbStartY = e.clientY - _lbPanY;
      e.preventDefault();
    }
  });
  window.addEventListener('mousemove', function(e) {
    if (!_lbIsDragging) return;
    _lbPanX = e.clientX - _lbStartX;
    _lbPanY = e.clientY - _lbStartY;
    applyExamLightboxTransform();
  });
  window.addEventListener('mouseup', function() {
    _lbIsDragging = false;
  });

  stage.addEventListener('touchstart', function(e) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      _lbPinchDist = Math.hypot(dx, dy);
    } else if (e.touches.length === 1 && _lbScale > 1) {
      _lbIsDragging = true;
      _lbStartX = e.touches[0].clientX - _lbPanX;
      _lbStartY = e.touches[0].clientY - _lbPanY;
    }
  }, { passive: true });

  stage.addEventListener('touchmove', function(e) {
    if (e.touches.length === 2 && _lbPinchDist > 0) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / _lbPinchDist;
      _lbPinchDist = dist;
      _lbScale = Math.min(4, Math.max(1, Math.round(_lbScale * ratio * 100) / 100));
      applyExamLightboxTransform();
    } else if (e.touches.length === 1 && _lbIsDragging && _lbScale > 1) {
      e.preventDefault();
      _lbPanX = e.touches[0].clientX - _lbStartX;
      _lbPanY = e.touches[0].clientY - _lbStartY;
      applyExamLightboxTransform();
    }
  }, { passive: false });

  stage.addEventListener('touchend', function() {
    _lbIsDragging = false;
    _lbPinchDist = 0;
  });
})();

function clearAllRenderedExamAnswers() {
  var container = document.getElementById('exam-questions-container');
  if (!container) return;
  container.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach(function(el) { el.checked = false; });
  container.querySelectorAll('input[type="text"], textarea').forEach(function(el) { el.value = ''; });
  container.querySelectorAll('select').forEach(function(el) { el.selectedIndex = 0; });
  container.querySelectorAll('.answer-option-label').forEach(function(lbl) {
    lbl.classList.remove('border-primary', 'bg-primary', 'bg-opacity-10');
  });
  container.querySelectorAll('.question-student-node').forEach(function(card) {
    card.removeAttribute('data-hs-clicks');
    var mk = card.querySelector('.student-hs-markers-container');
    if (mk) mk.innerHTML = '';
  });
  if (typeof updateQuestionPaletteStatus === 'function') updateQuestionPaletteStatus();
}

function startExamSessionHeartbeat() {
  stopExamSessionHeartbeat();
  if (!currentUser || !currentUser.token) return;
  _examSessionHeartbeat = setInterval(function() {
    if (!examInProgress || !currentUser || !currentUser.token) return;
    if (typeof google === 'undefined' || !google.script || !google.script.run) return;
    google.script.run
      .withSuccessHandler(function(res) {
        if (examInProgress && res && res.valid === false) {
          examInProgress = false;
          if (examTimerInterval) clearInterval(examTimerInterval);
          stopExamSessionHeartbeat();
          removeAntiCheatListeners();
          closeExamImageLightbox();
          exitExamFullscreen();
          Swal.fire({
            icon: 'error',
            title: 'ตรวจพบการเข้าสู่ระบบซ้อน',
            text: 'บัญชีนี้ถูกเข้าสู่ระบบจากอุปกรณ์อื่น ระบบจำเป็นต้องออกจากหน้าสอบ',
            allowOutsideClick: false
          }).then(function() {
            currentUser = null;
            document.getElementById('view-exam-room').classList.add('hidden');
            document.getElementById('view-login').classList.remove('hidden');
          });
        }
      })
      .checkStudentSessionAlive(currentUser.token);
  }, 45000);
}

function stopExamSessionHeartbeat() {
  if (_examSessionHeartbeat) {
    clearInterval(_examSessionHeartbeat);
    _examSessionHeartbeat = null;
  }
}

// ==========================================
// Global Error Handler — ป้องกัน JS พัง
// ==========================================
window.onerror = function(msg, src, line, col, err) {
  const errorMsg = String(msg || '');
  // กรอง Error ที่เกิดจาก Browser Extension ภายนอกของผู้ใช้ (เช่น Chrome Extension Content Scripts)
  if (errorMsg.includes('message channel closed') || errorMsg.includes('A listener indicated an asynchronous response')) {
    return true; // suppress third-party extension error
  }
  console.error('[GlobalError]', msg, 'at', src, 'line', line);
  return false;
};
window.addEventListener('unhandledrejection', function(e) {
  const reasonStr = e && e.reason ? String(e.reason.message || e.reason) : '';
  // กรอง Error ที่เกิดจากการสื่อสารข้าม Background ของ Browser Extension
  if (reasonStr.includes('message channel closed') || reasonStr.includes('A listener indicated an asynchronous response')) {
    e.preventDefault();
    return;
  }
  console.error('[UnhandledPromise]', e.reason);
  e.preventDefault();
});