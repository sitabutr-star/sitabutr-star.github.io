/**
 * ==============================================================================
 * ระบบนิเทศการสอน โรงเรียนสีตบุตรบำรุง
 * Js_Controller.html - รวมศูนย์การทำงานฝั่ง Client (ครบทั้ง 8 โมดูล + Slide-in Toast + Modal)
 * ==============================================================================
 */

// ==============================================================================
//  เกณฑ์ประเมินรูบริค (Rubric Criteria 3 ส่วน 16 ตัวชี้วัด)
// ==============================================================================
const EVAL_CRITERIA = [
  { 
    section: "ส่วนที่ 1 การเตรียมการสอน / แผนการจัดการเรียนรู้", 
    items: [
      { id: "1.1", text: "มีแผนการจัดการเรียนรู้ที่ชัดเจนและสอดคล้องกับหลักสูตร" },
      { id: "1.2", text: "มีการแจ้งถึงวิธีการเรียน/กิจกรรม/งานที่ต้องทำ" },
      { id: "1.3", text: "มีการทบทวน เชื่อมโยงกับเรื่องที่เรียนผ่านมา" }
    ]
  },
  { 
    section: "ส่วนที่ 2 การจัดกิจกรรมการเรียนการสอน", 
    items: [
      { id: "2.1", text: "เป็นไปตามแผนการจัดการเรียนรู้ที่ออกแบบไว้" },
      { id: "2.2", text: "จัดกิจกรรมครบทุกกิจกรรมที่ออกแบบ" },
      { id: "2.3", text: "มีการใช้สื่อ นวัตกรรม ตามที่กำหนดในแผน" },
      { id: "2.4", text: "เป็นคำถามที่กระตุ้นให้เกิดการทำงาน" },
      { id: "2.5", text: "มีส่วนร่วมในการแสดงความคิดเห็น" },
      { id: "2.6", text: "มอบหมายงานเป็นรายบุคคล/กลุ่ม อย่างเหมาะสม" },
      { id: "2.7", text: "มีการสอดแทรกคุณธรรม/จริยธรรม" },
      { id: "2.8", text: "มีการวัดประเมินผลตามที่ออกแบบไว้" },
      { id: "2.9", text: "ให้ผู้เรียนร่วมกันสรุปบทเรียน/ครูสรุปบทเรียน" }
    ]
  },
  { 
    section: "ส่วนที่ 3 บรรยากาศโดยทั่วไปในชั้นเรียน", 
    items: [
      { id: "3.1", text: "ความสะอาดของห้องเรียน (พื้น/ผนัง/มาตรการต่างๆ)" },
      { id: "3.2", text: "มีป้ายนิเทศ/สื่อ/อุปกรณ์การเรียนที่เหมาะสม" },
      { id: "3.3", text: "ปฏิสัมพันธ์ระหว่างครูกับนักเรียนเชิงบวก" },
      { id: "3.4", text: "การควบคุมชั้นเรียน/การดูแลช่วยเหลือนักเรียน" }
    ]
  }
];

let sigPadEval = null;
let sigPadAdmin = null;
let sigPadPlan = null;
let myChart = null;
let fullCal = null;
let selDate = "";
let calculatedTotalScore = 0;
let evalSupervisionsCache = {};
let supervisorListCache = [];
let currentEvaluationState = {
  isEvaluated: false,
  existingImageUrl: '',
  existingSignature: ''
};

/**
 * ป้องกัน XSS Injection สำหรับการแสดงผลข้อความในตารางและ Modal
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * ย่อขนาดรูปภาพฝั่งเบราว์เซอร์อัตโนมัติก่อนส่งขึ้นคลาวด์ (Client-Side Image Compression)
 * ป้องกันรูปถ่ายขนาดใหญ่ (8-15MB) ทำให้ระบบหลุด/Timeout และประหยัด Bandwidth
 */
function compressImage(file, maxWidth, quality, callback) {
  if (!file || !file.type.match(/image.*/)) {
    return callback(null);
  }
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      let width = img.width;
      let height = img.height;
      const maxDim = maxWidth || 1280;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality || 0.75);
      callback(compressedDataUrl);
    };
    img.onerror = function() {
      callback(e.target.result);
    };
    img.src = e.target.result;
  };
  reader.onerror = function() {
    callback(null);
  };
  reader.readAsDataURL(file);
}

// ==============================================================================
//  เริ่มต้นระบบเมื่อโหลดหน้าเว็บเสร็จสมบูรณ์
// ==============================================================================
window.addEventListener('DOMContentLoaded', () => {
  // เริ่มต้นโมดูลแจ้งเตือน Toast และ Popup Modal
  if (typeof SbtToast !== 'undefined') SbtToast.init();
  if (typeof SbtModal !== 'undefined') SbtModal.init();

  // กำหนดค่าและขนาดปากกาลายเซ็นดิจิทัลทั้ง 3 ตัว เป็นสีน้ำเงินทางการทั้งระบบ (#003399)
  const canvasEval = document.getElementById('sig-canvas-eval');
  if (canvasEval) {
    sigPadEval = new SignaturePad(canvasEval, { penColor: "#003399", minWidth: 1.5, maxWidth: 3.2 });
  }

  const canvasAdmin = document.getElementById('sig-canvas-admin');
  if (canvasAdmin) {
    sigPadAdmin = new SignaturePad(canvasAdmin, { penColor: "#003399", minWidth: 1.5, maxWidth: 3.2 });
  }

  const canvasPlan = document.getElementById('sig-canvas-plan');
  if (canvasPlan) {
    sigPadPlan = new SignaturePad(canvasPlan, { penColor: "#003399", minWidth: 1.5, maxWidth: 3.2 });
  }

  // สร้างตารางรูบริค โหลดรายชื่อกรรมการ และโหลดข้อมูลแดชบอร์ดเริ่มต้น
  buildRubricTable();
  loadSupervisorMgmt(true);
  loadDash(true);

  // ปรับขนาด Canvas เมื่อหน้าจอเปลี่ยนขนาด
  window.addEventListener('resize', () => {
    resizeCanvas('sig-canvas-eval', sigPadEval);
    resizeCanvas('sig-canvas-admin', sigPadAdmin);
    resizeCanvas('sig-canvas-plan', sigPadPlan);
  });

  // ปรับขนาด Canvas อัตโนมัติเมื่อเปิดหน้าต่างโมดอลลงนามตรวจแผน
  const planModalEl = document.getElementById('planSignModal');
  if (planModalEl) {
    planModalEl.addEventListener('shown.bs.modal', () => {
      resizeCanvas('sig-canvas-plan', sigPadPlan);
    });
  }

  // ดักฟังการเปลี่ยนค่าครูผู้รับการนิเทศ และผู้นิเทศในแบบฟอร์มประเมิน
  const evIdSelect = document.getElementById('ev_id');
  if (evIdSelect) {
    evIdSelect.addEventListener('change', () => {
      updateSupervisorOptionsForSelectedAppointment();
    });
  }

  const evNameSelect = document.getElementById('ev_name');
  if (evNameSelect) {
    evNameSelect.addEventListener('change', () => {
      const selectedId = document.getElementById('ev_id') ? document.getElementById('ev_id').value : '';
      if (selectedId && evNameSelect.value) {
        checkAndLoadExistingEval(selectedId, evNameSelect.value);
      } else {
        resetEvalFormFields(false);
      }
    });
  }

  // เด้งแจ้งเตือนหน้าต่างขั้นตอนการใช้งานระบบทันทีเมื่อเข้าหน้าเว็บ
  setTimeout(() => {
    openSystemGuideModal();
  }, 450);
});

/**
 * ตัวช่วยปรับขนาด Canvas ให้คมชัดตาม Device Pixel Ratio
 */
function resizeCanvas(canvasId, padInstance) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !padInstance) return;
  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  const width = canvas.offsetWidth;
  const height = canvas.offsetHeight;
  if (width === 0 || height === 0) return;

  const data = padInstance.toData();
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  padInstance.clear();
  if (data && data.length > 0) {
    padInstance.fromData(data);
  }
}

/**
 * สลับแท็บหน้าจอการทำงาน (Navigation)
 */
function showSec(id, el) {
  if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) {
    id = 'teach';
  }
  document.querySelectorAll('.sbt-glass-card').forEach(s => s.classList.remove('active-section'));
  document.querySelectorAll('.sbt-menu-btn').forEach(n => n.classList.remove('active'));

  const targetSec = document.getElementById(id);
  if (targetSec) targetSec.classList.add('active-section');
  if (el) el.classList.add('active');

  const titleMap = {
    'dash': 'แผงควบคุมระบบหลักสูตรและการนิเทศ',
    'teach': 'ส่งรายงานแผนการสอน',
    'acad': 'ตรวจสอบและรับรองแผนการสอน',
    'cal': 'ปฏิทินนัดหมายการนิเทศ',
    'eval': 'แบบฟอร์มประเมินการนิเทศ',
    'approve': 'อนุมัติรายงานผลการประเมิน',
    'mgmt': 'ตั้งค่าคณะกรรมการผู้นิเทศ',
    'tests': 'ตรวจสอบและทดสอบระบบนิเทศการสอน'
  };
  if (titleMap[id]) {
    const pageTitleEl = document.getElementById('page-title');
    if (pageTitleEl) {
      pageTitleEl.innerText = titleMap[id];
    }
  }

  // ซ่อนแถบเมนูในโหมดมือถือเมื่อเลือกแท็บเรียบร้อยแล้ว
  if (window.innerWidth < 992) {
    toggleSidebar(false);
  }

  // เลื่อนหน้าจอขึ้นบนสุดอย่างนุ่มนวล
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // แจ้งเตือนผู้นิเทศก่อนเริ่มการประเมินทุกครั้งที่เข้ามาประเมิน
  if (id === 'eval') {
    showEvalNoticeModal();
  }

  // ปรับขนาด Canvas และ Calendar ให้เหมาะสมกับขนาดกล่อง
  setTimeout(() => {
    if (id === 'eval') resizeCanvas('sig-canvas-eval', sigPadEval);
    if (id === 'approve') resizeCanvas('sig-canvas-admin', sigPadAdmin);
    if (id === 'acad') resizeCanvas('sig-canvas-plan', sigPadPlan);
    if (id === 'cal' && fullCal) fullCal.render();
  }, 120);
}

/**
 * แสดง Popup แจ้งเตือนผู้นิเทศก่อนเริ่มการประเมินทุกครั้งที่เข้ามาประเมิน
 */
function showEvalNoticeModal() {
  if (typeof SbtModal !== 'undefined' && SbtModal.show) {
    SbtModal.show({
      title: 'ข้อตกลงและคำชี้แจงการประเมินการนิเทศ',
      iconUrl: 'https://cdn-icons-png.flaticon.com/512/2089/2089784.png',
      body: 
        '<div class="text-center py-2">' +
          '<div class="mb-3">' +
            '<img src="https://cdn-icons-png.flaticon.com/512/2089/2089784.png" style="width: 52px; height: 52px;" alt="Notice">' +
          '</div>' +
          '<h5 class="fw-bold text-navy mb-1">คำชี้แจงสำหรับคณะกรรมการผู้นิเทศ</h5>' +
          '<p class="text-secondary small mb-3">ระบบนิเทศการสอน โรงเรียนสีตบุตรบำรุง</p>' +
          '<div class="p-3 rounded-3 text-start mb-3" style="background: #fff8e1; border: 1px solid #ffe082; font-size: 0.88rem; line-height: 1.6;">' +
            '<div class="fw-bold mb-1" style="color: #b45309;">' +
              '<strong>ข้อควรระวังสำคัญก่อนเริ่มประเมิน:</strong>' +
            '</div>' +
            '<ul class="mb-0 ps-3 text-dark">' +
              '<li>เมื่อท่านกด <strong>"บันทึกและส่งผลการประเมิน"</strong> แล้ว ระบบจะทำการบันทึกข้อมูลเข้าสู่ฐานข้อมูลทันที และ <strong><span class="text-danger fw-bold">"ห้ามกลับมาแก้ไขข้อมูลได้ในทุกกรณี"</span></strong></li>' +
              '<li>กรุณาตรวจสอบความถูกต้องของคะแนนรูบริกครบทั้ง 16 ข้อ ข้อคิดเห็น/ข้อเสนอแนะ และลงลายมือชื่อผู้นิเทศให้ครบถ้วนก่อนส่ง</li>' +
              '<li>รายการใดที่เคยส่งผลการประเมินแล้ว ระบบจะทำการล็อกแบบฟอร์มแสดงเป็นข้อมูลแบบอ่านอย่างเดียว (Read-only) โดยไม่สามารถแก้ไขหรือประเมินซ้ำได้</li>' +
            '</ul>' +
          '</div>' +
          '<p class="small text-muted mb-0">กดปุ่ม <b>"รับทราบและเริ่มประเมิน"</b> เพื่อเข้าสู่แบบประเมิน</p>' +
        '</div>',
      confirmText: 'รับทราบและเริ่มประเมิน',
      confirmBtnClass: 'sbt-btn sbt-btn-primary',
      showCancel: false
    });
  }
}

/**
 * เปิดหน้าต่างโมดอลหมายเหตุและขั้นตอนการใช้งานระบบ (System Guide Modal)
 */
function openSystemGuideModal() {
  const guideModalEl = document.getElementById('systemGuideModal');
  if (guideModalEl) {
    const modalInstance = bootstrap.Modal.getOrCreateInstance(guideModalEl);
    modalInstance.show();
  }
}

/**
 * ควบคุมการเปิด-ปิด Sidebar บนอุปกรณ์มือถือ (Drawer Navigation)
 */
function toggleSidebar(show) {
  const sidebar = document.getElementById('sbt-sidebar');
  const overlay = document.getElementById('sbt-sidebar-overlay');
  if (!sidebar || !overlay) return;

  if (show === undefined) {
    sidebar.classList.toggle('show');
    overlay.classList.toggle('show');
  } else if (show) {
    sidebar.classList.add('show');
    overlay.classList.add('show');
  } else {
    sidebar.classList.remove('show');
    overlay.classList.remove('show');
  }
}

/**
 * ตัวแสดง Global Loading Spinner พร้อมแถบโหลดความคืบหน้า แจ้งระยะเวลา และระบบป้องกันการค้างอัตโนมัติ
 */
let spinnerTimeout = null;
let spinnerInterval = null;
let spinnerStartTime = null;

function showLoadingSpinner(show, titleMsg, subtitleMsg) {
  const loader = document.getElementById('sbt-global-loader');
  if (!loader) return;

  const barEl = document.getElementById('sbt-loader-bar');
  const percentEl = document.getElementById('sbt-loader-percent');
  const timeEl = document.getElementById('sbt-loader-time');
  const titleEl = document.getElementById('sbt-loader-title');
  const subtitleEl = document.getElementById('sbt-loader-subtitle');

  if (show) {
    if (titleEl) titleEl.innerText = titleMsg || 'กำลังประมวลผลข้อมูล...';
    if (subtitleEl) subtitleEl.innerText = subtitleMsg || 'กรุณารอสักครู่ ระบบกำลังบันทึกและซิงค์ข้อมูล';
    if (barEl) barEl.style.width = '8%';
    if (percentEl) percentEl.innerText = '8%';
    if (timeEl) timeEl.innerText = '0.0 วินาที';

    loader.style.display = 'flex';
    spinnerStartTime = Date.now();

    if (spinnerInterval) clearInterval(spinnerInterval);
    if (spinnerTimeout) clearTimeout(spinnerTimeout);

    // อัปเดตแถบโหลดและระยะเวลาที่ใช้ไปทุกๆ 100ms
    spinnerInterval = setInterval(() => {
      const elapsedMs = Date.now() - spinnerStartTime;
      const elapsedSec = (elapsedMs / 1000).toFixed(1);
      if (timeEl) timeEl.innerText = elapsedSec + ' วินาที';

      // จำลองการเพิ่มขึ้นของเปอร์เซ็นต์ตามระยะเวลาทั่วไปของ ระบบฐานข้อมูลกลาง
      let pct = 8;
      if (elapsedMs < 1000) {
        pct = Math.round(8 + (elapsedMs / 1000) * 32); // 0-1s -> 8% ถึง 40%
      } else if (elapsedMs < 3000) {
        pct = Math.round(40 + ((elapsedMs - 1000) / 2000) * 35); // 1-3s -> 40% ถึง 75%
      } else if (elapsedMs < 6000) {
        pct = Math.round(75 + ((elapsedMs - 3000) / 3000) * 17); // 3-6s -> 75% ถึง 92%
      } else {
        pct = Math.min(98, Math.round(92 + ((elapsedMs - 6000) / 6000) * 6)); // 6s+ -> ถึง 98%
      }

      if (barEl) barEl.style.width = pct + '%';
      if (percentEl) percentEl.innerText = pct + '%';
    }, 100);

    // ป้องกันหน้าจอค้างเด็ดขาด หากผ่านไป 15 วินาทีไม่มีการตอบรับ ให้ปิดตัวโหลดอัตโนมัติ
    spinnerTimeout = setTimeout(() => {
      showLoadingSpinner(false);
    }, 15000);
  } else {
    // เมื่อทำงานสำเร็จ: ให้แท่งโหลดขยับเต็ม 100% ครู่หนึ่งแล้วจึงซ่อน
    if (barEl) barEl.style.width = '100%';
    if (percentEl) percentEl.innerText = '100%';
    if (spinnerInterval) {
      clearInterval(spinnerInterval);
      spinnerInterval = null;
    }
    if (spinnerTimeout) {
      clearTimeout(spinnerTimeout);
      spinnerTimeout = null;
    }
    setTimeout(() => {
      if (loader && !spinnerInterval) {
        loader.style.display = 'none';
        if (barEl) barEl.style.width = '0%';
      }
    }, 280);
  }
}

// ==============================================================================
// โมดูลที่ 1: แผงควบคุม (DASHBOARD)
// ==============================================================================
let dashUpcomingCache = {};
let isDashLoading = false;

function loadDash(isSilent) {
  if (isSilent && isDashLoading) return;
  isDashLoading = true;
  if (!isSilent) {
    showLoadingSpinner(true, 'กำลังโหลดข้อมูลแดชบอร์ด...', 'ระบบกำลังสรุปข้อมูลคิวนิเทศและสถิติล่าสุด');
  }
  google.script.run.withSuccessHandler(str => {
    isDashLoading = false;
    if (!isSilent) showLoadingSpinner(false);
    try {
      const d = JSON.parse(str);
      document.getElementById('k0').innerText = (d.pending || 0) + (d.completed || 0);
      document.getElementById('k1').innerText = d.pending || 0;
      document.getElementById('k2').innerText = d.completed || 0;

      // ตารางคิว Real-time
      const rtBody = document.getElementById('rtBody');
      if (rtBody) {
        rtBody.innerHTML = '';
        dashUpcomingCache = {};
        if (!d.upcoming || d.upcoming.length === 0) {
          rtBody.innerHTML = '<tr><td colspan="3" class="py-4 text-muted fs-6">ไม่มีนัดหมายนิเทศที่รอดำเนินการ</td></tr>';
        } else {
          d.upcoming.forEach(u => {
            dashUpcomingCache[u.id] = u;
            let dateStr = '-';
            if (u.date && u.date !== '-') {
              const dObj = new Date(u.date);
              dateStr = isNaN(dObj.getTime()) ? u.date : dObj.toLocaleDateString('th-TH');
            }

            let statusBadge = '';
            let statusActionBtns = '';

            if (u.status === 'ไม่อนุมัติ') {
              if (u.isSupervisionReject || !u.isPlan) {
                // กรณีผู้บริหารไม่อนุมัติผลการประเมิน
                statusBadge = '<span class="sbt-status-badge sbt-badge-danger">ผู้บริหารไม่อนุมัติ</span>';
                statusActionBtns = 
                  '<div class="mt-1 d-flex flex-column align-items-center gap-1" style="max-width: 250px; margin: 0 auto;">' +
                    '<div class="p-2 rounded-2 text-start" style="font-size: 0.76rem; background: #fff1f2; border: 1px solid #fecdd3; color: #9f1239; line-height: 1.35; width: 100%; word-break: break-word;">' +
                      '<div style="font-weight: 700; display: flex; align-items: center; gap: 4px; margin-bottom: 2px;">' +
                        '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 12px; height: 12px;" alt="Notice">' +
                        '<span>หมายเหตุ / เหตุผล:</span>' +
                      '</div>' +
                      '<div>' + escapeHtml(u.comment || 'ไม่มีการระบุเหตุผล') + '</div>' +
                    '</div>' +
                    '<button type="button" class="sbt-btn sbt-btn-danger" style="padding: 2px 10px; font-size: 0.75rem; line-height: 1.2;" onclick="viewSupervisionRejectComment(\'' + escapeHtml(u.id) + '\', \'' + escapeHtml(u.teacher) + '\', \'' + escapeHtml(u.subject) + '\', \'' + escapeHtml(u.comment || '') + '\')">' +
                      '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 11px; height: 11px; margin-right: 3px; vertical-align: middle;">ดูหมายเหตุเต็ม' +
                    '</button>' +
                  '</div>';
              } else {
                // กรณีไม่อนุมัติแผนการสอน (ฝ่ายวิชาการ)
                statusBadge = '<span class="sbt-status-badge sbt-badge-danger">ไม่อนุมัติแผน</span>';
                statusActionBtns = 
                  '<div class="mt-1 d-flex flex-column align-items-center gap-1" style="max-width: 250px; margin: 0 auto;">' +
                    (u.comment ? 
                      '<div class="p-2 rounded-2 text-start" style="font-size: 0.76rem; background: #fff1f2; border: 1px solid #fecdd3; color: #9f1239; line-height: 1.35; width: 100%; word-break: break-word;">' +
                        '<b>หมายเหตุ:</b> ' + escapeHtml(u.comment) +
                      '</div>' : '') +
                    '<button type="button" class="sbt-btn sbt-btn-primary" style="padding: 3px 10px; font-size: 0.78rem; line-height: 1.2;" onclick="openReuploadModal(\'' + escapeHtml(u.id) + '\')">' +
                      '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 12px; height: 12px; margin-right: 4px; vertical-align: middle;">อัปโหลดแก้ไข' +
                    '</button>' +
                  '</div>';
              }
            } else if (u.status === 'รอตรวจสอบ') {
              statusBadge = '<span class="sbt-status-badge sbt-badge-warning">รอตรวจแผนการสอน</span>';
              if (u.planLink) {
                statusActionBtns = 
                  '<div class="mt-1">' +
                    '<a href="' + encodeURI(u.planLink) + '" target="_blank" class="sbt-btn sbt-btn-outline" style="padding: 2px 8px; font-size: 0.75rem; line-height: 1.3; text-decoration: none;">' +
                      '<img src="https://cdn-icons-png.flaticon.com/512/709/709612.png" style="width: 11px; height: 11px; margin-right: 3px; vertical-align: middle;">ดูไฟล์แผน' +
                    '</a>' +
                  '</div>';
              }
            } else if (u.status === 'อนุมัติแล้ว' || u.status === 'นิเทศเสร็จสิ้น' || u.status === 'เสร็จสิ้นสมบูรณ์') {
              statusBadge = '<span class="sbt-status-badge sbt-badge-success">ผ่านการนิเทศ</span>';
              if (u.status === 'อนุมัติแล้ว' && !u.isCompleted) {
                statusActionBtns = 
                  '<div class="mt-1">' +
                    '<button type="button" class="sbt-btn sbt-btn-primary" style="padding: 3px 10px; font-size: 0.78rem; line-height: 1.2;" onclick="showSec(\'cal\'); loadCal();">' +
                      '<img src="https://cdn-icons-png.flaticon.com/512/3652/3652191.png" style="width: 12px; height: 12px; margin-right: 4px; vertical-align: middle;">จองนัดหมาย' +
                    '</button>' +
                  '</div>';
              }
            } else if (u.status === 'รอการประเมิน' || u.status === 'รอรับการนิเทศ') {
              const doneCount = u.doneCount || 0;
              statusBadge = '<span class="sbt-status-badge sbt-badge-danger">รอรับการนิเทศ (' + doneCount + '/3)</span>';
              
              if (u.evaluators && u.evaluators.length > 0) {
                let evalListHtml = '<div class="mt-2 d-flex flex-column gap-1 text-start" style="min-width: 175px;">';
                u.evaluators.forEach(ev => {
                  const isDone = ev.done;
                  const safeName = escapeHtml(ev.name || ('กรรมการ ' + ev.no));

                  if (isDone) {
                    evalListHtml += 
                      '<div class="d-flex align-items-center justify-content-between p-1 px-2 rounded-2" style="background: rgba(39, 174, 96, 0.08); border: 1px solid rgba(39, 174, 96, 0.3);">' +
                        '<span class="small text-truncate me-2" style="font-size: 0.76rem; color: #1e7e34;" title="' + safeName + '">' +
                          '<strong>คนที่ ' + ev.no + ':</strong> ' + safeName +
                        '</span>' +
                        '<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; font-size: 0.68rem; font-weight: 600; color: #166534; background-color: #dcfce7; border: 1px solid #86efac; border-radius: 9999px; white-space: nowrap; user-select: none; cursor: default;">' +
                          '<span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background-color: #16a34a;"></span>ประเมินแล้ว' +
                        '</span>' +
                      '</div>';
                  } else {
                    evalListHtml += 
                      '<div class="d-flex align-items-center justify-content-between p-1 px-2 rounded-2" style="background: rgba(243, 156, 18, 0.08); border: 1px solid rgba(243, 156, 18, 0.3);">' +
                        '<span class="small text-truncate me-2" style="font-size: 0.76rem; color: #b7791f;" title="' + safeName + '">' +
                          '<strong>คนที่ ' + ev.no + ':</strong> ' + safeName +
                        '</span>' +
                        '<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; font-size: 0.68rem; font-weight: 600; color: #92400e; background-color: #fef3c7; border: 1px solid #fde68a; border-radius: 9999px; white-space: nowrap; user-select: none; cursor: default;">' +
                          '<span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background-color: #f59e0b;"></span>ยังไม่ประเมิน' +
                        '</span>' +
                      '</div>';
                  }
                });
                evalListHtml += '</div>';
                statusActionBtns = evalListHtml;
              } else {
                statusActionBtns = '';
              }
            } else if (u.status === 'รออนุมัติจากผู้บริหาร') {
              statusBadge = '<span class="sbt-status-badge sbt-badge-warning">รออนุมัติผล (3/3)</span>';
              let evalSummaryHtml = '';
              if (u.evaluators && u.evaluators.length > 0) {
                evalSummaryHtml = '<div class="mt-2 d-flex flex-column gap-1 text-start" style="min-width: 175px;">';
                u.evaluators.forEach(ev => {
                  const safeName = escapeHtml(ev.name || ('กรรมการ ' + ev.no));
                  evalSummaryHtml += 
                    '<div class="d-flex align-items-center justify-content-between p-1 px-2 rounded-2" style="background: rgba(39, 174, 96, 0.08); border: 1px solid rgba(39, 174, 96, 0.3);">' +
                      '<span class="small text-truncate me-2" style="font-size: 0.76rem; color: #1e7e34;" title="' + safeName + '">' +
                        '<strong>คนที่ ' + ev.no + ':</strong> ' + safeName +
                      '</span>' +
                      '<span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; font-size: 0.68rem; font-weight: 600; color: #166534; background-color: #dcfce7; border: 1px solid #86efac; border-radius: 9999px; white-space: nowrap; user-select: none; cursor: default;">' +
                        '<span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background-color: #16a34a;"></span>ประเมินแล้ว' +
                      '</span>' +
                    '</div>';
                });
                evalSummaryHtml += '</div>';
              }
              statusActionBtns = 
                evalSummaryHtml +
                '<div class="mt-2">' +
                  '<button type="button" class="sbt-btn sbt-btn-primary w-100" style="padding: 4px 10px; font-size: 0.78rem; line-height: 1.2;" onclick="showSec(\'approve\'); loadApprovals();">' +
                    '<img src="https://cdn-icons-png.flaticon.com/512/2912/2912773.png" style="width: 12px; height: 12px; margin-right: 4px; vertical-align: middle;">อนุมัติผล' +
                  '</button>' +
                '</div>';
            } else {
              statusBadge = '<span class="sbt-status-badge sbt-badge-warning">' + escapeHtml(u.status || 'รอรับการนิเทศ') + '</span>';
            }

            let periodDisplay = escapeHtml(u.period || '-');
            if (u.isPlan) {
              let tagClass = 'bg-light text-primary border';
              if (u.status === 'ไม่อนุมัติ') tagClass = 'bg-danger text-white';
              else if (u.status === 'อนุมัติแล้ว') tagClass = 'bg-success text-white';
              else if (u.status === 'รอตรวจสอบ') tagClass = 'bg-warning text-dark';
              periodDisplay = '<span class="badge rounded-pill ' + tagClass + '" style="font-size: 0.75rem; font-weight: 500; padding: 4px 10px;">' + periodDisplay + '</span>';
            } else {
              periodDisplay = 'คาบ ' + periodDisplay;
            }

            rtBody.innerHTML += '<tr>' +
              '<td>' +
                '<div class="fw-bold text-navy">' + escapeHtml(dateStr) + '</div>' +
                '<div class="text-success small fw-semibold">' + periodDisplay + '</div>' +
              '</td>' +
              '<td>' +
                '<div class="fw-bold">' + escapeHtml(u.teacher || '-') + '</div>' +
                '<div class="text-muted small">' + escapeHtml(u.subject || '-') + '</div>' +
              '</td>' +
              '<td>' +
                statusBadge +
                statusActionBtns +
              '</td>' +
            '</tr>';
          });
        }
      }

      // ตารางประวัติเอกสาร PDF
      const compBody = document.getElementById('dashCompletedBody');
      if (compBody) {
        compBody.innerHTML = '';
        if (!d.completedList || d.completedList.length === 0) {
          compBody.innerHTML = '<tr><td colspan="5" class="py-4 text-muted fs-6">ยังไม่มีประวัติการพิมพ์เอกสาร</td></tr>';
        } else {
          d.completedList.forEach(cl => {
            const dStr = cl.date ? new Date(cl.date).toLocaleDateString('th-TH') : '-';
            const rawLink = cl.pdfLink || '';
            const safeLink = encodeURI(rawLink);
            
            let reportBtn = '<button type="button" class="sbt-btn sbt-btn-outline" style="padding: 5px 12px; font-size: 0.82rem;" disabled>' +
              '<img src="https://cdn-icons-png.flaticon.com/512/337/337946.png" style="width: 14px; height: 14px; object-fit: contain; opacity: 0.4; margin-right: 4px;" alt="Doc">' +
              '<span class="text-muted">ไม่มีรายงาน</span>' +
              '</button>';

            if (cl.id || (rawLink && rawLink !== '#' && rawLink.trim() !== '')) {
              reportBtn = '<button type="button" class="sbt-btn sbt-btn-outline" style="padding: 5px 12px; font-size: 0.82rem; border-color: #0f2b5c; color: #0f2b5c; font-weight: 500; display: inline-flex; align-items: center; gap: 4px;" onclick="openEvaluationReportModal(\'' + escapeHtml(cl.id || '') + '\', \'' + safeLink + '\')">' +
                '<img src="https://cdn-icons-png.flaticon.com/512/709/709612.png" style="width: 13px; height: 13px; vertical-align: middle;" alt="Browser">' +
                '<span>เปิดดูในเบราว์เซอร์</span>' +
                '</button>';
            }

            compBody.innerHTML += '<tr>' +
              '<td>' + escapeHtml(dStr) + '</td>' +
              '<td class="fw-bold">' + escapeHtml(cl.teacher || '-') + '</td>' +
              '<td>' + escapeHtml(cl.subject || '-') + '</td>' +
              '<td><span class="fw-bold fs-6 text-success">' + escapeHtml(cl.score || 0) + '%</span></td>' +
              '<td>' + reportBtn + '</td>' +
            '</tr>';
          });
        }
      }
    } catch (e) {
      console.error("loadDash parse error:", e);
    }
  }).withFailureHandler(err => {
    isDashLoading = false;
    if (!isSilent) showLoadingSpinner(false);
    console.error("loadDash error:", err);
  }).getDashboardData();
}

/**
 * เปิดดูไฟล์ PDF ผ่านแท็บใหม่ของเบราว์เซอร์
 */
function openPdfViewer(url) {
  if (!url || url === '#' || url.trim() === '') {
    if (typeof SbtToast !== 'undefined') {
      SbtToast.show('แจ้งเตือน', 'ไม่พบลิงก์เอกสาร PDF หรือกำลังอยู่ในระหว่างการจัดสร้างไฟล์', 'warning');
    }
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

// ตั้งเวลารีเฟรชแดชบอร์ดอัตโนมัติทุก 5 วินาทีแบบ Real-time (หยุดพักเมื่อผู้ใช้สลับแท็บเพื่อประหยัดโควตาและเน็ต)
setInterval(() => {
  if (document.hidden) return;
  const dashSec = document.getElementById('dash');
  if (dashSec && dashSec.classList.contains('active-section')) {
    loadDash(true);
  }
}, 5000);

// ==============================================================================
//  โมดูลที่ 2: ส่งแผนการสอน (TEACH)
// ==============================================================================
function processUpload() {
  const f = document.getElementById('t_file').files[0];
  const tn = document.getElementById('t_name').value.trim();
  const ts = document.getElementById('t_sub').value.trim();

  if (!f || !tn || !ts) {
    SbtToast.show('เตือน', 'กรุณากรอกชื่อครูผู้สอน รายวิชา และเลือกไฟล์ PDF ให้ครบถ้วน', 'warning');
    return;
  }

  if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
    SbtToast.show('รูปแบบไฟล์ไม่ถูกต้อง', 'กรุณาเลือกไฟล์เอกสารที่เป็นรูปแบบ PDF (.pdf) เท่านั้น', 'warning');
    return;
  }

  const maxFileSize = 15 * 1024 * 1024; // 15 MB
  if (f.size > maxFileSize) {
    SbtToast.show('ไฟล์มีขนาดใหญ่เกินไป', 'ขนาดไฟล์ PDF ต้องไม่เกิน 15 MB เพื่อป้องกันปัญหาเครือข่ายขัดข้อง', 'warning');
    return;
  }

  showLoadingSpinner(true, 'กำลังอัปโหลดแผนการสอน...', 'ระบบกำลังส่งไฟล์ PDF ไปยัง Google Drive และบันทึกข้อมูล');
  const reader = new FileReader();
  reader.onload = e => {
    google.script.run
      .withSuccessHandler(res => {
        showLoadingSpinner(false);
        SbtToast.show('สำเร็จ', res || 'อัปโหลดแผนการสอนเรียบร้อยแล้ว', 'success');
        document.getElementById('fileForm').reset();
        showSec('dash');
        loadDash(false);
      })
      .withFailureHandler(err => {
        showLoadingSpinner(false);
        SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
      })
      .uploadPdfAndSubmit({
        fileData: e.target.result,
        fileName: f.name,
        teacher: tn,
        subject: ts
      });
  };
  reader.readAsDataURL(f);
}

// ==============================================================================
// โมดูลที่ 3: ตรวจแผนการสอน (ACADEMIC REVIEW)
// ==============================================================================
let plansCache = {};

function loadAllPlans() {
  showLoadingSpinner(true, 'กำลังโหลดข้อมูลแผนการสอน...', 'ระบบกำลังดึงข้อมูลแผนการจัดการเรียนรู้จากฐานข้อมูล');
  google.script.run
    .withSuccessHandler(plans => {
      showLoadingSpinner(false);
      const b = document.getElementById('allPlansBody');
      if (!b) return;
      b.innerHTML = '';
      const chkAll = document.getElementById('selectAllPlans');
      if (chkAll) chkAll.checked = false;

      plansCache = {};

      if (!plans || plans.length === 0) {
        b.innerHTML = '<tr><td colspan="5" class="py-5 text-muted fs-6">ไม่มีข้อมูลแผนการสอนในระบบ</td></tr>';
        return;
      }

      plans.forEach(p => {
        plansCache[p.id] = p;
        let statusBadge = '<span class="sbt-status-badge sbt-badge-warning">รอตรวจสอบ</span>';
        if (p.status === 'อนุมัติแล้ว') {
          statusBadge = '<span class="sbt-status-badge sbt-badge-success">อนุมัติแล้ว</span>';
        } else if (p.status === 'ไม่อนุมัติ') {
          statusBadge = '<span class="sbt-status-badge sbt-badge-danger">ไม่อนุมัติ</span>';
        }

        const sigImg = p.signature ? ('<div class="mt-1"><img src="' + p.signature + '" style="max-height: 32px;" alt="Signature"></div>') : '';
        
        let actionBtn = '<button type="button" class="sbt-btn sbt-btn-outline me-2" style="padding: 5px 12px; font-size: 0.82rem;" disabled>ตรวจแล้ว</button>';
        if (p.status && p.status.indexOf('รอ') !== -1) {
          actionBtn = '<button type="button" class="sbt-btn sbt-btn-primary me-2" style="padding: 5px 12px; font-size: 0.82rem;" onclick="openPlanSign(\'' + escapeHtml(p.id) + '\')">ตรวจรับรอง</button>';
        } else if (p.status === 'ไม่อนุมัติ') {
          actionBtn = '<button type="button" class="sbt-btn sbt-btn-primary me-2" style="padding: 5px 12px; font-size: 0.82rem;" onclick="openReuploadModal(\'' + escapeHtml(p.id) + '\')"><img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 13px; height: 13px; margin-right: 4px; vertical-align: middle;">หมายเหตุ</button>';
        }

        const deleteBtn = '<button type="button" class="sbt-btn sbt-btn-danger" style="padding: 5px 10px; font-size: 0.82rem;" onclick="deleteSinglePlan(\'' + p.id + '\')" title="ลบแผนการสอนและไฟล์ใน Google Drive"><img src="https://cdn-icons-png.flaticon.com/512/3096/3096673.png" style="width: 14px; height: 14px;" alt="Delete"></button>';

        b.innerHTML += '<tr>' +
          '<td><input class="form-check-input plan-checkbox" type="checkbox" value="' + escapeHtml(p.id) + '"></td>' +
          '<td><div class="fw-bold">' + escapeHtml(p.teacher || '-') + '</div><div class="text-muted small">' + escapeHtml(p.subject || '-') + '</div></td>' +
          '<td><a href="' + encodeURI(p.link || '#') + '" target="_blank" class="sbt-btn sbt-btn-outline" style="padding: 4px 10px; font-size: 0.82rem;"><img src="https://cdn-icons-png.flaticon.com/512/709/709612.png" style="width: 14px; height: 14px; vertical-align: middle; margin-right: 4px;">ดูแผน</a></td>' +
          '<td>' + statusBadge + ' ' + sigImg + '</td>' +
          '<td>' + actionBtn + ' ' + deleteBtn + '</td>' +
          '</tr>';
      });
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .getAllPlans();
}

function toggleAllPlans(source) {
  document.querySelectorAll('.plan-checkbox').forEach(cb => cb.checked = source.checked);
}

function deleteSinglePlan(id) {
  const p = plansCache[id] || {};
  const teacher = p.teacher || '';
  const subject = p.subject || '';

  let detailHtml = '';
  if (teacher || subject) {
    detailHtml = '<div style="background: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 12px; padding: 14px 18px; margin: 14px 0; color: #1e293b;">' +
      '<div style="font-weight: 700; color: #9f1239; margin-bottom: 8px; font-size: 0.95rem; display: flex; align-items: center; gap: 6px;">' +
      '<img src="https://cdn-icons-png.flaticon.com/512/3389/3389081.png" style="width: 18px; height: 18px;" alt="Plan">' +
      '<span>รายละเอียดแผนการสอนที่ต้องการลบ:</span>' +
      '</div>' +
      '<div style="margin-bottom: 5px;"><strong>ครูผู้สอน:</strong> <span style="color: #0f2b5c; font-weight: 600;">' + (teacher || '-') + '</span></div>' +
      '<div><strong>วิชา / รหัสวิชา:</strong> <span style="color: #0f2b5c; font-weight: 600;">' + (subject || '-') + '</span></div>' +
      '</div>';
  } else {
    detailHtml = '<div style="background: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 12px; padding: 14px 18px; margin: 14px 0; color: #1e293b;">' +
      '<div><strong>รหัสแผนการสอน:</strong> ' + id + '</div>' +
      '</div>';
  }

  const message = '<p style="margin: 0; font-size: 1.05rem; color: #1e293b; font-weight: 500;">คุณต้องการลบข้อมูลแผนการสอนนี้ใช่หรือไม่?</p>' +
    detailHtml +
    '<div style="background: #f8fafc; border-left: 4px solid #ef4444; border-radius: 6px; padding: 10px 14px; color: #b91c1c; font-size: 0.88rem; display: flex; align-items: flex-start; gap: 8px; margin-top: 10px;">' +
    '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 16px; height: 16px; margin-top: 2px; flex-shrink: 0;" alt="Alert">' +
    '<span><strong>คำเตือน:</strong> เมื่อยืนยัน ระบบจะลบรายการในตาราง และ<strong>ลบไฟล์เอกสาร PDF ใน Google Drive ออกจากโฟลเดอร์ให้ด้วย</strong>โดยอัตโนมัติ</span>' +
    '</div>';

  if (typeof SbtModal !== 'undefined') {
    SbtModal.confirm(
      'ยืนยันการลบแผนการสอน',
      message,
      () => {
        showLoadingSpinner(true, 'กำลังลบแผนการสอนและไฟล์...', 'ระบบกำลังย้ายไฟล์ใน Google Drive ลงถังขยะและอัปเดตตาราง');
        google.script.run
          .withSuccessHandler(res => {
            showLoadingSpinner(false);
            SbtToast.show('ลบสำเร็จ', res || 'ลบแผนการสอนและไฟล์ในไดรฟ์เรียบร้อยแล้ว', 'success');
            loadAllPlans();
            loadDash();
          })
          .withFailureHandler(err => {
            showLoadingSpinner(false);
            SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
          })
          .deletePlans([id.toString()]);
      },
      null,
      'ลบแผนและไฟล์ในไดรฟ์',
      true
    );
  } else {
    if (confirm('คุณต้องการลบแผนการสอนของ ' + (teacher || '-') + ' (' + (subject || '-') + ') และลบไฟล์ใน Google Drive ใช่หรือไม่?')) {
      showLoadingSpinner(true, 'กำลังลบแผนการสอนและไฟล์...', 'ระบบกำลังย้ายไฟล์ใน Google Drive ลงถังขยะและอัปเดตตาราง');
      google.script.run
        .withSuccessHandler(res => {
          showLoadingSpinner(false);
          SbtToast.show('ลบสำเร็จ', res || 'ลบแผนการสอนเรียบร้อยแล้ว', 'success');
          loadAllPlans();
          loadDash();
        })
        .withFailureHandler(err => {
          showLoadingSpinner(false);
          SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
        })
        .deletePlans([id.toString()]);
    }
  }
}

function deleteSelectedPlans() {
  const checkboxes = document.querySelectorAll('.plan-checkbox:checked');
  if (checkboxes.length === 0) {
    SbtToast.show('เตือน', 'กรุณาติ๊กเลือกรายการแผนการสอนที่ต้องการลบก่อน', 'warning');
    return;
  }
  let ids = [];
  let teachersList = [];
  checkboxes.forEach(cb => {
    ids.push(cb.value);
    const p = plansCache[cb.value];
    if (p) teachersList.push((p.teacher || '-') + ' - ' + (p.subject || '-'));
  });

  const message = '<p style="margin: 0; font-size: 1.05rem; color: #1e293b; font-weight: 500;">คุณกำลังจะลบข้อมูลแผนการสอนจำนวน <strong style="color: #b91c1c;">' + ids.length + ' รายการ</strong></p>' +
    '<div style="background: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 12px; padding: 12px 16px; margin: 14px 0; max-height: 150px; overflow-y: auto; font-size: 0.92rem; color: #1e293b;">' +
    '<div style="font-weight: 700; color: #9f1239; margin-bottom: 6px;">รายการที่เลือก:</div>' +
    '<ul style="margin: 0; padding-left: 20px; color: #0f2b5c;">' +
    teachersList.map(t => '<li style="margin-bottom: 3px;">' + t + '</li>').join('') +
    '</ul>' +
    '</div>' +
    '<div style="background: #f8fafc; border-left: 4px solid #ef4444; border-radius: 6px; padding: 10px 14px; color: #b91c1c; font-size: 0.88rem; display: flex; align-items: flex-start; gap: 8px;">' +
    '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 16px; height: 16px; margin-top: 2px; flex-shrink: 0;" alt="Alert">' +
    '<span><strong>คำเตือน:</strong> ระบบจะลบรายการในฐานข้อมูลกลาง และ<strong>ลบไฟล์เอกสาร PDF ทั้งหมดใน Google Drive ออกจากโฟลเดอร์ให้ด้วย</strong></span>' +
    '</div>';

  if (typeof SbtModal !== 'undefined') {
    SbtModal.confirm(
      'ยืนยันลบแผนการสอน ' + ids.length + ' รายการ',
      message,
      () => {
        showLoadingSpinner(true, 'กำลังลบแผนการสอนและไฟล์ ' + ids.length + ' รายการ...', 'ระบบกำลังย้ายไฟล์ทั้งหมดใน Google Drive ลงถังขยะ');
        google.script.run
          .withSuccessHandler(res => {
            showLoadingSpinner(false);
            SbtToast.show('ลบสำเร็จ', res || 'ลบรายการที่เลือกและไฟล์ในไดรฟ์เรียบร้อยแล้ว', 'success');
            loadAllPlans();
            loadDash();
          })
          .withFailureHandler(err => {
            showLoadingSpinner(false);
            SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
          })
          .deletePlans(ids);
      },
      null,
      'ลบ ' + ids.length + ' รายการและไฟล์',
      true
    );
  } else {
    if (confirm('คุณกำลังจะลบข้อมูลแผนการสอนจำนวน ' + ids.length + ' รายการออกจากระบบและลบไฟล์ใน Google Drive ยืนยันหรือไม่?')) {
      showLoadingSpinner(true, 'กำลังลบแผนการสอนและไฟล์ ' + ids.length + ' รายการ...', 'ระบบกำลังย้ายไฟล์ทั้งหมดใน Google Drive ลงถังขยะ');
      google.script.run
        .withSuccessHandler(res => {
          showLoadingSpinner(false);
          SbtToast.show('ลบสำเร็จ', res || 'ลบรายการที่เลือกเรียบร้อยแล้ว', 'success');
          loadAllPlans();
          loadDash();
        })
        .withFailureHandler(err => {
          showLoadingSpinner(false);
          SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
        })
        .deletePlans(ids);
    }
  }
}

function openPlanSign(id) {
  document.getElementById('ps_id').value = id;
  const commentEl = document.getElementById('ps_comment');
  if (commentEl) commentEl.value = '';
  if (sigPadPlan) {
    sigPadPlan.clear();
  }
  const modalEl = document.getElementById('planSignModal');
  if (modalEl) {
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
    setTimeout(() => resizeCanvas('sig-canvas-plan', sigPadPlan), 250);
  }
}

function submitPlanReview(status) {
  const commentEl = document.getElementById('ps_comment');
  const comment = commentEl ? commentEl.value.trim() : '';

  if (status === 'ไม่อนุมัติ' && !comment) {
    SbtToast.show('กรุณาระบุเหตุผล', 'ในกรณีไม่อนุมัติแผน จำเป็นต้องระบุเหตุผล/สิ่งที่ต้องแก้ไข เพื่อให้ครูผู้สอนนำไปปรับปรุง', 'warning');
    if (commentEl) commentEl.focus();
    return;
  }

  if (!sigPadPlan || sigPadPlan.isEmpty()) {
    SbtToast.show('เตือน', 'กรุณาลงลายมือชื่อก่อนบันทึกผลการตรวจสอบแผน', 'warning');
    return;
  }
  showLoadingSpinner(true, 'กำลังบันทึกผลการตรวจแผน...', 'ระบบกำลังประทับลายเซ็นดิจิทัลและอัปเดตสถานะ');
  const id = document.getElementById('ps_id').value;
  const sigData = sigPadPlan.toDataURL();

  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      SbtToast.show('บันทึกสำเร็จ', res || 'บันทึกการตรวจแผนเรียบร้อยแล้ว', 'success');
      const modalEl = document.getElementById('planSignModal');
      if (modalEl) {
        const modalInstance = bootstrap.Modal.getInstance(modalEl) || bootstrap.Modal.getOrCreateInstance(modalEl);
        if (modalInstance) modalInstance.hide();
      }
      loadAllPlans();
      loadDash();
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
    })
    .reviewPlan(id, status, sigData, comment);
}

function viewPlanComment(id, teacher, subject, comment) {
  const p = (typeof plansCache !== 'undefined' && plansCache[id]) 
            || (typeof dashUpcomingCache !== 'undefined' && dashUpcomingCache[id]) 
            || {};
  const t = teacher || p.teacher || '-';
  const s = subject || p.subject || '-';
  const c = comment || p.comment || 'ไม่มีการระบุข้อความเหตุผล';

  const contentHtml = 
    '<div class="text-start" style="width: 100%;">' +
      '<div class="mb-3 p-3" style="background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">' +
        '<div style="font-weight: 700; color: #0f2b5c; font-size: 1rem;">' + escapeHtml(t) + '</div>' +
        '<div class="text-muted small">' + escapeHtml(s) + '</div>' +
      '</div>' +
      '<div class="p-3" style="background: #fff1f2; border-radius: 12px; border: 1.5px solid #fecdd3;">' +
        '<div style="font-weight: 700; color: #9f1239; font-size: 0.92rem; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">' +
          '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 18px; height: 18px;" alt="Warning">' +
          '<span>เหตุผล / สิ่งที่ต้องแก้ไข:</span>' +
        '</div>' +
        '<div style="color: #881337; font-size: 0.95rem; line-height: 1.5; white-space: pre-wrap; word-break: break-word;">' + escapeHtml(c) + '</div>' +
      '</div>' +
    '</div>';

  if (typeof SbtModal !== 'undefined' && SbtModal.show) {
    SbtModal.show({
      title: 'หมายเหตุผลการตรวจแผนการสอน',
      iconUrl: 'https://cdn-icons-png.flaticon.com/512/564/564619.png',
      body: contentHtml,
      html: contentHtml,
      message: contentHtml,
      showCancel: true,
      cancelText: 'ปิด',
      confirmText: 'อัปโหลดไฟล์ใหม่',
      confirmBtnClass: 'sbt-btn-primary',
      onConfirm: () => {
        openReuploadModal(id, t, s, c);
      }
    });
  } else {
    alert('เหตุผลที่ไม่ผ่าน:\n' + c);
    openReuploadModal(id, t, s, c);
  }
}

function viewSupervisionRejectComment(id, teacher, subject, comment) {
  const t = teacher || '-';
  const s = subject || '-';
  const c = comment || 'ไม่มีการระบุข้อความเหตุผล';

  const contentHtml = 
    '<div class="text-start" style="width: 100%;">' +
      '<div class="mb-3 p-3" style="background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">' +
        '<div style="font-weight: 700; color: #0f2b5c; font-size: 1rem;">' + escapeHtml(t) + '</div>' +
        '<div class="text-muted small">' + escapeHtml(s) + '</div>' +
      '</div>' +
      '<div class="p-3" style="background: #fff1f2; border-radius: 12px; border: 1.5px solid #fecdd3;">' +
        '<div style="font-weight: 700; color: #9f1239; font-size: 0.95rem; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">' +
          '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 20px; height: 20px;" alt="Warning">' +
          '<span>คำแนะนำและเหตุผลที่ผู้บริหารไม่อนุมัติ:</span>' +
        '</div>' +
        '<div style="color: #881337; font-size: 0.95rem; line-height: 1.6; white-space: pre-wrap; word-break: break-word;">' + escapeHtml(c) + '</div>' +
      '</div>' +
    '</div>';

  if (typeof SbtModal !== 'undefined' && SbtModal.show) {
    SbtModal.show({
      title: 'หมายเหตุผลการพิจารณาของผู้บริหาร',
      iconUrl: 'https://cdn-icons-png.flaticon.com/512/564/564619.png',
      body: contentHtml,
      confirmText: 'รับทราบและปิด'
    });
  } else {
    alert('คำแนะนำและเหตุผลที่ผู้บริหารไม่อนุมัติ:\n' + c);
  }
}

function openReuploadModal(id, teacher, subject, comment) {
  const p = (typeof plansCache !== 'undefined' && plansCache[id]) 
            || (typeof dashUpcomingCache !== 'undefined' && dashUpcomingCache[id]) 
            || {};
  const tName = teacher || p.teacher || '-';
  const sName = subject || p.subject || '-';
  const rComment = comment || p.comment || 'ไม่มีการระบุข้อความเหตุผล';

  const idEl = document.getElementById('reupload_id');
  if (idEl) idEl.value = id;

  const infoEl = document.getElementById('reupload_teacher_sub');
  if (infoEl) infoEl.innerHTML = escapeHtml(tName) + ' <span class="text-muted fw-normal">(' + escapeHtml(sName) + ')</span>';

  const reasonEl = document.getElementById('reupload_reason_text');
  if (reasonEl) reasonEl.innerText = rComment;

  const fileInput = document.getElementById('reupload_file');
  if (fileInput) fileInput.value = '';

  const modalEl = document.getElementById('reuploadPlanModal');
  if (modalEl) {
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
  }
}

function submitReuploadPlan() {
  const id = document.getElementById('reupload_id').value;
  const fileInput = document.getElementById('reupload_file');
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
    SbtToast.show('กรุณาเลือกไฟล์', 'กรุณาเลือกไฟล์แผนการสอนฉบับแก้ไข (.pdf)', 'warning');
    return;
  }

  const file = fileInput.files[0];
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    SbtToast.show('รูปแบบไฟล์ไม่ถูกต้อง', 'กรุณาเลือกไฟล์เอกสารนามสกุล .pdf เท่านั้น', 'warning');
    return;
  }

  const maxFileSize = 15 * 1024 * 1024; // 15 MB
  if (file.size > maxFileSize) {
    SbtToast.show('ไฟล์มีขนาดใหญ่เกินไป', 'ขนาดไฟล์ PDF ต้องไม่เกิน 15 MB เพื่อป้องกันปัญหาเครือข่ายขัดข้อง', 'warning');
    return;
  }

  showLoadingSpinner(true, 'กำลังอัปโหลดแผนฉบับแก้ไข...', 'ระบบกำลังแทนที่ไฟล์เดิมใน Google Drive และปรับสถานะ');
  const reader = new FileReader();
  reader.onload = function(e) {
    const fileData = e.target.result;
    google.script.run
      .withSuccessHandler(res => {
        showLoadingSpinner(false);
        SbtToast.show('ส่งแผนใหม่สำเร็จ', res || 'อัปโหลดแผนการสอนใหม่ทับไฟล์เดิมเรียบร้อยแล้ว', 'success');
        const modalEl = document.getElementById('reuploadPlanModal');
        if (modalEl) {
          const modalInstance = bootstrap.Modal.getInstance(modalEl) || bootstrap.Modal.getOrCreateInstance(modalEl);
          if (modalInstance) modalInstance.hide();
        }
        loadAllPlans();
        loadDash();
      })
      .withFailureHandler(err => {
        showLoadingSpinner(false);
        SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
      })
      .reuploadPlan(id, fileData, file.name);
  };
  reader.onerror = function() {
    showLoadingSpinner(false);
    SbtToast.show('ผิดพลาด', 'ไม่สามารถอ่านไฟล์ได้ กรุณาลองใหม่อีกครั้ง', 'error');
  };
  reader.readAsDataURL(file);
}

// ==============================================================================
// โมดูลที่ 4: ปฏิทินนัดหมายการนิเทศ (CALENDAR)
// ==============================================================================
function loadCal() {
  if (fullCal) fullCal.destroy();
  const calEl = document.getElementById('calendar');
  if (!calEl) return;

  fullCal = new FullCalendar.Calendar(calEl, {
    initialView: 'dayGridMonth',
    locale: 'th',
    height: 'auto',
    contentHeight: 650,
    editable: true,
    dayMaxEvents: 3,
    moreLinkText: function(num) {
      return '+ อีก ' + num + ' รายการ';
    },
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,listMonth'
    },
    buttonText: {
      today: 'วันนี้',
      month: 'มุมมองเดือน',
      list: 'ตารางรายการ'
    },
    eventDidMount: function(info) {
      info.el.setAttribute('title', info.event.title + ' (คลิกเพื่อลบ หรือลากเพื่อเลื่อนวัน)');
      const mainEl = info.el.querySelector('.fc-event-main');
      if (mainEl && !mainEl.querySelector('.sbt-event-dot')) {
        const dot = document.createElement('span');
        dot.className = 'sbt-event-dot';
        const st = (info.event.extendedProps && info.event.extendedProps.status) || '';
        if (st === 'เสร็จสิ้นสมบูรณ์') {
          dot.style.backgroundColor = '#16a34a';
        } else if (st === 'รออนุมัติจากผู้บริหาร' || st.indexOf('อนุมัติ') !== -1) {
          dot.style.backgroundColor = '#f59e0b';
        } else {
          dot.style.backgroundColor = '#ef4444';
        }
        mainEl.prepend(dot);
      }
    },
    eventDrop: function(info) {
      const newDateStr = new Date(info.event.start).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
      if (typeof SbtModal !== 'undefined') {
        SbtModal.confirm(
          'ยืนยันการเลื่อนวันนัดหมาย?',
          'คุณต้องการเลื่อนวันนัดหมายของ <strong>' + info.event.title + '</strong> ไปเป็นวันที่ <strong>' + newDateStr + '</strong> ใช่หรือไม่?',
          () => {
            showLoadingSpinner(true, 'กำลังเลื่อนวันนัดหมาย...', 'ระบบกำลังอัปเดตวันนิเทศและปฏิทินของโรงเรียน');
            google.script.run
              .withSuccessHandler(() => {
                showLoadingSpinner(false);
                SbtToast.show('เลื่อนนัดหมายสำเร็จ', 'อัปเดตวันนัดหมายเรียบร้อยแล้ว', 'success');
                loadCal();
                loadDash();
              })
              .withFailureHandler(err => {
                showLoadingSpinner(false);
                info.revert();
                SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
              })
              .updateEventDate(info.event.id, info.event.startStr);
          },
          () => {
            info.revert();
          },
          'เลื่อนวันนัดหมาย'
        );
      } else {
        if (confirm('ต้องการเลื่อนวันนัดหมายเป็นวันที่ ' + info.event.startStr + ' หรือไม่?')) {
          showLoadingSpinner(true, 'กำลังเลื่อนวันนัดหมาย...', 'ระบบกำลังอัปเดตวันนิเทศและปฏิทินของโรงเรียน');
          google.script.run
            .withSuccessHandler(() => {
              showLoadingSpinner(false);
              SbtToast.show('เลื่อนนัดหมายสำเร็จ', 'อัปเดตวันนัดหมายเรียบร้อยแล้ว', 'success');
              loadCal();
              loadDash();
            })
            .updateEventDate(info.event.id, info.event.startStr);
        } else {
          info.revert();
        }
      }
    },
    eventClick: function(info) {
      const props = info.event.extendedProps || {};
      const teacher = props.teacher || '';
      const subject = props.subject || '';
      const period = props.period || '-';
      const status = props.status || 'รอการประเมิน';
      const sup1 = props.sup1 || '-';
      const sup2 = props.sup2 || '-';
      const sup3 = props.sup3 || '-';
      
      const eventDate = info.event.start ? new Date(info.event.start).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' }) : '-';

      let statusColor = '#dc2626';
      let statusBg = '#fee2e2';
      if (status === 'เสร็จสิ้นสมบูรณ์') {
        statusColor = '#15803d';
        statusBg = '#dcfce7';
      } else if (status === 'รออนุมัติจากผู้บริหาร') {
        statusColor = '#b45309';
        statusBg = '#fef3c7';
      }

      const detailHtml = '<div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin: 14px 0; color: #1e293b; text-align: left;">' +
        '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">' +
          '<span style="font-weight: 700; color: #0f2b5c; font-size: 1rem;">รายละเอียดการนัดหมาย</span>' +
          '<span style="background: ' + statusBg + '; color: ' + statusColor + '; padding: 3px 10px; border-radius: 9999px; font-weight: 700; font-size: 0.8rem;">' + escapeHtml(status) + '</span>' +
        '</div>' +
        '<div style="margin-bottom: 5px;"><strong>ครูผู้รับการนิเทศ:</strong> <span style="color: #0f2b5c; font-weight: 600;">' + escapeHtml(teacher) + '</span></div>' +
        '<div style="margin-bottom: 5px;"><strong>วิชา / ระดับชั้น:</strong> <span style="color: #0f2b5c; font-weight: 600;">' + escapeHtml(subject) + '</span></div>' +
        '<div style="margin-bottom: 5px;"><strong>วันที่นัดหมาย:</strong> ' + escapeHtml(eventDate) + ' (คาบ ' + escapeHtml(period) + ')</div>' +
        '<div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 0.88rem; color: #475569;">' +
          '<strong>คณะกรรมการผู้นิเทศ:</strong>' +
          '<ul style="margin: 4px 0 0 16px; padding: 0;">' +
            '<li>กรรมการ 1: ' + escapeHtml(sup1) + '</li>' +
            '<li>กรรมการ 2: ' + escapeHtml(sup2) + '</li>' +
            '<li>กรรมการ 3: ' + escapeHtml(sup3) + '</li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div style="background: #fff1f2; border-left: 4px solid #ef4444; border-radius: 6px; padding: 10px 14px; color: #b91c1c; font-size: 0.88rem; display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; text-align: left;">' +
        '<img src="https://cdn-icons-png.flaticon.com/512/564/564619.png" style="width: 16px; height: 16px; margin-top: 2px; flex-shrink: 0;" alt="Alert">' +
        '<span><strong>คำเตือน:</strong> หากยืนยันการลบ ระบบจะลบนัดหมายนี้และ<strong>ลบรูปภาพประเมิน รวมถึงไฟล์รายงาน PDF ใน Google Drive ออกจากโฟลเดอร์ให้ด้วย</strong></span>' +
      '</div>';

      if (typeof SbtModal !== 'undefined') {
        SbtModal.confirm(
          'ข้อมูลนัดหมายการนิเทศ',
          detailHtml,
          () => {
            showLoadingSpinner(true, 'กำลังลบนัดหมายการนิเทศ...', 'ระบบกำลังย้ายไฟล์ที่เกี่ยวข้องใน Google Drive ลงถังขยะ');
            google.script.run
              .withSuccessHandler(res => {
                showLoadingSpinner(false);
                SbtToast.show('ลบกำหนดการสำเร็จ', res || 'ลบนัดหมายและไฟล์ที่เกี่ยวข้องเรียบร้อยแล้ว', 'success');
                loadCal();
                loadDash();
              })
              .withFailureHandler(err => {
                showLoadingSpinner(false);
                SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
              })
              .deleteEvent(info.event.id);
          },
          null,
          'ลบกำหนดการและไฟล์ในไดรจ์',
          true
        );
      } else {
        if (confirm('คุณต้องการลบกำหนดการนิเทศของ ' + teacher + ' (' + subject + ') และลบไฟล์ใน Google Drive ใช่หรือไม่?')) {
          showLoadingSpinner(true, 'กำลังลบนัดหมายการนิเทศ...', 'ระบบกำลังย้ายไฟล์ที่เกี่ยวข้องใน Google Drive ลงถังขยะ');
          google.script.run
            .withSuccessHandler(res => {
              showLoadingSpinner(false);
              SbtToast.show('ลบกำหนดการสำเร็จ', res || 'ลบนัดหมายเรียบร้อยแล้ว', 'success');
              loadCal();
              loadDash();
            })
            .withFailureHandler(err => {
              showLoadingSpinner(false);
              SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
            })
            .deleteEvent(info.event.id);
        }
      }
    },
    dateClick: function(info) {
      selDate = info.dateStr;
      document.getElementById('selDate').innerText = new Date(selDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
      const bookModalEl = document.getElementById('bookModal');
      if (bookModalEl) {
        const modalInstance = bootstrap.Modal.getOrCreateInstance(bookModalEl);
        modalInstance.show();
      }
      showLoadingSpinner(true, 'กำลังโหลดรายชื่อแผนการสอน...', 'ระบบกำลังดึงแผนการสอนที่ผ่านการอนุมัติ');
      google.script.run
        .withSuccessHandler(plans => {
          showLoadingSpinner(false);
          const sel = document.getElementById('q_plan');
          sel.innerHTML = '<option value="">-- กรุณาเลือกครูผู้สอนและวิชา --</option>';
          if (plans && plans.length > 0) {
            plans.forEach(p => {
              sel.innerHTML += '<option value="' + p.teacher + '|||' + p.subject + '">' + p.teacher + ' (' + p.subject + ')</option>';
            });
          } else {
            sel.innerHTML = '<option value="">ไม่มีแผนที่ผ่านการอนุมัติ</option>';
          }
        })
        .withFailureHandler(err => {
          showLoadingSpinner(false);
          SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
        })
        .getApprovedPlansForBooking();
    }
  });

  showLoadingSpinner(true, 'กำลังโหลดปฏิทินนัดหมาย...', 'ระบบกำลังดึงข้อมูลนัดหมายและกิจกรรมการนิเทศ');
  google.script.run
    .withSuccessHandler(events => {
      showLoadingSpinner(false);
      if (events) {
        rawCalendarEvents = JSON.parse(events);
        applyCalFilter();
        fullCal.render();
      }
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .getCalendarEvents();
}

let rawCalendarEvents = [];
let activeCalStatusFilter = 'all';

function filterCalStatus(status, el) {
  activeCalStatusFilter = status;
  document.querySelectorAll('.sbt-cal-legend-badge').forEach(b => b.classList.remove('active-filter'));
  if (el) el.classList.add('active-filter');
  applyCalFilter();
}

function applyCalFilter() {
  if (!fullCal) return;
  fullCal.removeAllEvents();
  if (activeCalStatusFilter === 'all') {
    fullCal.addEventSource(rawCalendarEvents);
  } else {
    const filtered = rawCalendarEvents.filter(ev => {
      const st = (ev.extendedProps && ev.extendedProps.status) || '';
      return st === activeCalStatusFilter || (activeCalStatusFilter === 'รอการประเมิน' && st.indexOf('รอการประเมิน') !== -1);
    });
    fullCal.addEventSource(filtered);
  }
}

function confirmQuickBook() {
  const p = document.getElementById('q_plan').value;
  const per = document.getElementById('q_per').value.trim();
  const s1 = document.getElementById('q_s1').value;
  const s2 = document.getElementById('q_s2').value;
  const s3 = document.getElementById('q_s3').value;

  if (!p || !s1 || !s2 || !s3 || !per) {
    SbtToast.show('เตือน', 'กรุณาระบุข้อมูลคาบเรียน และเลือกกรรมการให้ครบทั้ง 3 ท่าน', 'warning');
    return;
  }

  const tea = p.split('|||')[0];
  const sub = p.split('|||')[1];

  showLoadingSpinner(true, 'กำลังบันทึกการนัดหมาย...', 'ระบบกำลังบันทึกคิวนิเทศ คาบเรียน และแต่งตั้งกรรมการ 3 ท่าน');
  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      SbtToast.show('จองคิวสำเร็จ', res || 'บันทึกนัดหมายการนิเทศเรียบร้อยแล้ว', 'success');
      const bookModalEl = document.getElementById('bookModal');
      if (bookModalEl) {
        const modalInstance = bootstrap.Modal.getInstance(bookModalEl) || bootstrap.Modal.getOrCreateInstance(bookModalEl);
        if (modalInstance) modalInstance.hide();
      }
      document.getElementById('q_per').value = '';
      loadCal();
      loadDash();
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
    })
    .quickBookSupervision(selDate, per, sub, tea, s1, s2, s3);
}

// ==============================================================================
// ⭐ โมดูลที่ 5: บันทึกประเมินรูบริค (EVALUATION)
// ==============================================================================
function buildRubricTable() {
  const b = document.getElementById('rubricBody');
  if (!b) return;
  let html = '';
  EVAL_CRITERIA.forEach(sec => {
    html += '<tr>' +
      '<td colspan="6" class="sbt-rubric-section-header">' +
        '<img src="https://cdn-icons-png.flaticon.com/512/1828/1828884.png" style="width: 16px; height: 16px; vertical-align: middle; margin-right: 6px;" alt="Sec">' +
        sec.section +
      '</td>' +
      '</tr>';
    sec.items.forEach(item => {
      html += '<tr>' +
        '<td class="text-start ps-3 fw-semibold text-secondary">' + item.id + ' ' + item.text + '</td>' +
        '<td><input type="radio" name="rubric_' + item.id + '" value="5" class="sbt-radio-score" onchange="calcScore()"></td>' +
        '<td><input type="radio" name="rubric_' + item.id + '" value="4" class="sbt-radio-score" onchange="calcScore()"></td>' +
        '<td><input type="radio" name="rubric_' + item.id + '" value="3" class="sbt-radio-score" onchange="calcScore()"></td>' +
        '<td><input type="radio" name="rubric_' + item.id + '" value="2" class="sbt-radio-score" onchange="calcScore()"></td>' +
        '<td><input type="radio" name="rubric_' + item.id + '" value="1" class="sbt-radio-score" onchange="calcScore()"></td>' +
        '</tr>';
    });
  });
  b.innerHTML = html;
}

function calcScore() {
  let totalItems = 0;
  let points = 0;
  EVAL_CRITERIA.forEach(s => totalItems += s.items.length);
  document.querySelectorAll('.sbt-radio-score:checked').forEach(r => points += parseInt(r.value, 10));

  calculatedTotalScore = ((points / (totalItems * 5)) * 100).toFixed(2);
  const disp = document.getElementById('scoreDisplay');
  if (disp) disp.innerText = calculatedTotalScore;
}

function openEvalForSupervisor(id, evaluatorName) {
  showSec('eval');
  loadEvals(id, evaluatorName);
}

function resetEvalFormFields(isUserReset) {
  currentEvaluationState = {
    isEvaluated: false,
    existingImageUrl: '',
    existingSignature: ''
  };

  // ปลดล็อกเกณฑ์รูบริกทั้งหมด
  document.querySelectorAll('.sbt-radio-score').forEach(r => {
    r.checked = false;
    r.disabled = false;
    r.style.cursor = 'pointer';
  });

  const disp = document.getElementById('scoreDisplay');
  if (disp) disp.innerText = '0';
  calculatedTotalScore = 0;

  // ปลดล็อกกล่องข้อเสนอแนะ
  const feed = document.getElementById('ev_feed');
  if (feed) {
    feed.value = '';
    feed.readOnly = false;
    feed.disabled = false;
    feed.style.backgroundColor = '';
    feed.style.cursor = '';
  }

  // ปลดล็อกการเลือกรูปภาพ
  const imgInput = document.getElementById('ev_img');
  if (imgInput) {
    imgInput.value = '';
    imgInput.disabled = false;
    imgInput.style.cursor = '';
  }
  const imgPreview = document.getElementById('ev_img_preview');
  if (imgPreview) {
    imgPreview.style.display = 'none';
    imgPreview.innerHTML = '';
  }

  // ปลดล็อกกระดานลายเซ็น
  if (sigPadEval) {
    sigPadEval.clear();
    sigPadEval.on();
  }
  const clearSigBtn = document.getElementById('evalClearSigBtn') || document.querySelector('.sbt-clear-sig-btn');
  if (clearSigBtn) {
    clearSigBtn.disabled = false;
    clearSigBtn.style.display = 'inline-flex';
  }

  // ปลดล็อกปุ่มล้างฟอร์ม
  const resetBtn = document.getElementById('evalResetBtn');
  if (resetBtn) {
    resetBtn.disabled = false;
    resetBtn.style.opacity = '';
    resetBtn.style.cursor = '';
  }

  // ซ่อนแถบเตือนสถานะ
  const alertBanner = document.getElementById('evalStatusAlert');
  if (alertBanner) {
    alertBanner.style.display = 'none';
    alertBanner.innerHTML = '';
  }

  // ปลดล็อกและคืนค่าปุ่มส่งผลการประเมิน
  const submitText = document.getElementById('evalSubmitText');
  if (submitText) submitText.innerText = 'บันทึกและส่งผลการประเมิน';
  const submitIcon = document.getElementById('evalSubmitIcon');
  if (submitIcon) submitIcon.src = 'https://cdn-icons-png.flaticon.com/512/2874/2874091.png';
  const submitBtn = document.getElementById('evalSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.classList.remove('sbt-btn-success', 'sbt-btn-secondary');
    submitBtn.classList.add('sbt-btn-primary');
    submitBtn.style.cursor = '';
    submitBtn.style.opacity = '';
  }

  if (isUserReset) {
    const sId = document.getElementById('ev_id');
    if (sId) sId.value = '';
    const sName = document.getElementById('ev_name');
    if (sName) sName.value = '';
  }
}

function resetEvalForm() {
  if (confirm('คุณต้องการล้างข้อมูลในแบบฟอร์มประเมินนี้ทั้งหมดหรือไม่?')) {
    resetEvalFormFields(true);
    SbtToast.show('รีเซ็ตสำเร็จ', 'ล้างข้อมูลฟอร์มเรียบร้อยแล้ว', 'info');
  }
}

function loadEvals(targetId, targetEvaluatorName) {
  showLoadingSpinner(true, 'กำลังโหลดข้อมูลการประเมิน...', 'ระบบกำลังดึงรายชื่อครูผู้สอนและกรรมการที่รอรับการนิเทศ');
  google.script.run
    .withSuccessHandler(list => {
      showLoadingSpinner(false);
      evalSupervisionsCache = {};
      const s = document.getElementById('ev_id');
      if (!s) return;
      s.innerHTML = '<option value="">-- เลือกครูผู้รับการนิเทศ --</option>';
      if (!list || list.length === 0) {
        s.innerHTML = '<option value="">(ยังไม่มีนัดหมายนิเทศในระบบ)</option>';
      } else {
        const pendingGroup = [];
        const completedGroup = [];

        list.forEach(i => {
          evalSupervisionsCache[i.id] = i;
          const dStr = i.date ? new Date(i.date).toLocaleDateString('th-TH') : '-';
          const optionText = 'ครูผู้สอน: ' + (i.teacher || '-') + ' (' + (i.subject || '-') + ') - วันที่ ' + dStr;
          if (i.status === 'รอการประเมิน') {
            pendingGroup.push({ id: i.id, text: optionText });
          } else {
            completedGroup.push({ id: i.id, text: optionText + ' [' + (i.status || 'ประเมินแล้ว') + ']' });
          }
        });

        if (pendingGroup.length > 0) {
          let g1 = '<optgroup label="นัดหมายที่รอการประเมิน">';
          pendingGroup.forEach(item => {
            g1 += '<option value="' + item.id + '">' + escapeHtml(item.text) + '</option>';
          });
          g1 += '</optgroup>';
          s.innerHTML += g1;
        }

        if (completedGroup.length > 0) {
          let g2 = '<optgroup label="ประเมินครบแล้ว (ดูประวัติ/ตรวจสอบ)">';
          completedGroup.forEach(item => {
            g2 += '<option value="' + item.id + '">' + escapeHtml(item.text) + '</option>';
          });
          g2 += '</optgroup>';
          s.innerHTML += g2;
        }
      }

      if (targetId) {
        s.value = targetId;
      }
      updateSupervisorOptionsForSelectedAppointment(targetEvaluatorName);
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .getSupervisionsForEval();
}

function updateSupervisorOptionsForSelectedAppointment(targetEvaluatorName) {
  const evId = document.getElementById('ev_id') ? document.getElementById('ev_id').value : '';
  const nameSelect = document.getElementById('ev_name');
  if (!nameSelect) return;

  const currentVal = targetEvaluatorName || nameSelect.value;
  const item = evalSupervisionsCache[evId];

  if (item && item.evaluators && item.evaluators.length > 0) {
    nameSelect.innerHTML = '<option value="">-- เลือกชื่อผู้นิเทศ (กรรมการ 3 ท่าน) --</option>';
    item.evaluators.forEach(ev => {
      const isDone = ev.done;
      const statusSuffix = isDone ? ' (ประเมินแล้ว )' : ' (ยังไม่ประเมิน )';
      const opt = document.createElement('option');
      opt.value = ev.name;
      opt.textContent = 'คนที่ ' + ev.no + ': ' + ev.name + statusSuffix;
      nameSelect.appendChild(opt);
    });

    if (supervisorListCache && supervisorListCache.length > 0) {
      const otherSupervisors = supervisorListCache.filter(sup => 
        !item.evaluators.some(ev => ev.name === sup.name)
      );
      if (otherSupervisors.length > 0) {
        const optGroup = document.createElement('optgroup');
        optGroup.label = 'ผู้นิเทศท่านอื่นในโรงเรียน';
        otherSupervisors.forEach(sup => {
          const opt = document.createElement('option');
          opt.value = sup.name;
          opt.textContent = sup.name;
          optGroup.appendChild(opt);
        });
        nameSelect.appendChild(optGroup);
      }
    }
  } else {
    nameSelect.innerHTML = '<option value="">-- เลือกชื่อผู้นิเทศ --</option>';
    if (supervisorListCache && supervisorListCache.length > 0) {
      supervisorListCache.forEach(sup => {
        const opt = document.createElement('option');
        opt.value = sup.name;
        opt.textContent = sup.name;
        nameSelect.appendChild(opt);
      });
    }
  }

  if (currentVal) {
    nameSelect.value = currentVal;
  }

  if (evId && nameSelect.value) {
    checkAndLoadExistingEval(evId, nameSelect.value);
  } else {
    resetEvalFormFields(false);
  }
}

function checkAndLoadExistingEval(evId, evaluatorName) {
  if (!evId || !evaluatorName) {
    resetEvalFormFields(false);
    return;
  }

  showLoadingSpinner(true, 'กำลังตรวจสอบข้อมูลการประเมิน...', 'ระบบกำลังค้นหาประวัติการประเมินของคุณ...');
  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      if (!res || !res.success) {
        resetEvalFormFields(false);
        return;
      }

      if (!res.isCommittee) {
        SbtToast.show('ข้อแนะนำ', res.message || 'ชื่อของคุณไม่ได้อยู่ในรายชื่อคณะกรรมการ 3 ท่านของนัดหมายนี้', 'warning');
      }

      if (res.evaluated) {
        currentEvaluationState = {
          isEvaluated: true,
          existingImageUrl: res.imageUrl || '',
          existingSignature: res.signature || ''
        };

        // Populate rubric scores
        if (res.rubricJson) {
          try {
            const rd = typeof res.rubricJson === 'string' ? JSON.parse(res.rubricJson) : res.rubricJson;
            Object.keys(rd).forEach(key => {
              const val = rd[key];
              const r = document.querySelector('input[name="rubric_' + key + '"][value="' + val + '"]');
              if (r) r.checked = true;
            });
          } catch (e) {
            console.error("Error parsing rubricJson:", e);
          }
        }

        calcScore();

        // ล็อกตัวเลือกรวมถึงเรดิโอรูบริกทั้ง 16 ข้อ (ห้ามแก้ไข)
        document.querySelectorAll('.sbt-radio-score').forEach(r => {
          r.disabled = true;
          r.style.cursor = 'not-allowed';
        });

        // ล็อกกล่องข้อเสนอแนะ (Read-only)
        const feedElem = document.getElementById('ev_feed');
        if (feedElem) {
          feedElem.value = res.feedback || '';
          feedElem.readOnly = true;
          feedElem.disabled = true;
          feedElem.style.backgroundColor = '#f1f5f9';
          feedElem.style.cursor = 'not-allowed';
        }

        // ล็อกลายเซ็น (ปิดการวาด และซ่อนปุ่มล้างลายเซ็น)
        if (res.signature && sigPadEval) {
          try {
            sigPadEval.fromDataURL(res.signature);
          } catch (e) {
            console.warn("fromDataURL error:", e);
          }
        }
        if (sigPadEval) {
          sigPadEval.off();
        }
        const clearSigBtn = document.getElementById('evalClearSigBtn') || document.querySelector('.sbt-clear-sig-btn');
        if (clearSigBtn) {
          clearSigBtn.disabled = true;
          clearSigBtn.style.display = 'none';
        }

        // ล็อกกล่องอัปโหลดรูปภาพ
        const imgInput = document.getElementById('ev_img');
        if (imgInput) {
          imgInput.disabled = true;
          imgInput.style.cursor = 'not-allowed';
        }

        const imgPreview = document.getElementById('ev_img_preview');
        if (imgPreview) {
          if (res.imageUrl) {
            imgPreview.style.display = 'block';
            imgPreview.innerHTML = 
              '<div class="d-flex align-items-center gap-2 p-2 rounded border bg-light mt-2" style="max-width: 450px;">' +
                '<img src="' + escapeHtml(res.imageUrl) + '" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px; border: 1px solid #ddd;" alt="Thumbnail" onerror="this.style.display=\'none\'">' +
                '<div class="small">' +
                  '<div class="fw-bold text-success"> ภาพหลักฐานการจัดกิจกรรมการเรียนรู้</div>' +
                  '<a href="' + escapeHtml(res.imageUrl) + '" target="_blank" class="text-primary text-decoration-none" style="font-size: 0.8rem;">คลิกเพื่อดูรูปภาพขนาดเต็ม (แท็บใหม่)</a>' +
                '</div>' +
              '</div>';
          } else {
            imgPreview.style.display = 'none';
            imgPreview.innerHTML = '';
          }
        }

        // ล็อกปุ่มล้างข้อมูลฟอร์ม
        const resetBtn = document.getElementById('evalResetBtn');
        if (resetBtn) {
          resetBtn.disabled = true;
          resetBtn.style.opacity = '0.5';
          resetBtn.style.cursor = 'not-allowed';
        }

        // แสดงแบนเนอร์แจ้งเตือนล็อกการประเมิน
        const alertBanner = document.getElementById('evalStatusAlert');
        if (alertBanner) {
          alertBanner.style.display = 'block';
          alertBanner.innerHTML = 
            '<div class="sbt-alert sbt-alert-danger p-3 rounded-3 shadow-sm d-flex align-items-center justify-content-between flex-wrap gap-2" style="border-left: 5px solid #dc3545; background: #fff5f5;">' +
              '<div class="d-flex align-items-center gap-2">' +
                '<img src="https://cdn-icons-png.flaticon.com/512/3064/3064155.png" style="width: 28px; height: 28px;" alt="Lock">' +
                '<div>' +
                  '<div class="fw-bold text-danger fs-6">ท่านได้ส่งผลการประเมินเรียบร้อยแล้ว (คะแนนที่บันทึกไว้: ' + escapeHtml(res.score || '0') + '%)</div>' +
                  '<div class="text-secondary small">ตามระเบียบระบบนิเทศ เมื่อผู้นิเทศส่งประเมินแล้ว <b>"ห้ามกลับมาแก้ไขในทุกกรณี"</b> แบบฟอร์มถูกล็อกไว้เป็นข้อมูลแบบอ่านอย่างเดียว (Read-only)</div>' +
                '</div>' +
              '</div>' +
              '<span class="badge bg-danger rounded-pill px-3 py-2 fs-6">ห้ามแก้ไข </span>' +
            '</div>';
        }

        // ล็อกปุ่มส่งผลการประเมิน
        const submitText = document.getElementById('evalSubmitText');
        if (submitText) submitText.innerText = 'บันทึกผลการประเมินแล้ว (ไม่สามารถแก้ไขได้)';
        const submitIcon = document.getElementById('evalSubmitIcon');
        if (submitIcon) submitIcon.src = 'https://cdn-icons-png.flaticon.com/512/3064/3064155.png';
        const submitBtn = document.getElementById('evalSubmitBtn');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.classList.remove('sbt-btn-primary', 'sbt-btn-success');
          submitBtn.classList.add('sbt-btn-secondary');
          submitBtn.style.cursor = 'not-allowed';
          submitBtn.style.opacity = '0.65';
        }

        // แสดง Popup แจ้งเตือนว่าบันทึกแล้วและห้ามแก้ไข
        if (typeof SbtModal !== 'undefined' && SbtModal.show) {
          SbtModal.show({
            title: 'ส่งผลการประเมินเรียบร้อยแล้ว (ห้ามแก้ไข)',
            iconUrl: 'https://cdn-icons-png.flaticon.com/512/3064/3064155.png',
            body: 
              '<div class="text-center py-2">' +
                '<div class="fs-5 fw-bold text-navy mb-2">ผู้นิเทศ: คุณ ' + escapeHtml(res.evaluatorName) + '</div>' +
                '<p class="mb-2">ได้ทำการประเมินคุณครู <b>' + escapeHtml(res.teacher || '') + '</b> เรียบร้อยแล้ว</p>' +
                '<div class="my-3 p-3 rounded-3 bg-light border d-inline-block px-4">' +
                  '<span class="text-muted small d-block">คะแนนผลการประเมินเดิมที่บันทึกไว้</span>' +
                  '<span class="fs-2 fw-bold text-success">' + escapeHtml(res.score || '0') + '%</span>' +
                '</div>' +
                '<div class="p-2 rounded-2 bg-danger bg-opacity-10 text-danger small fw-semibold mt-2">' +
                  'ระบบได้ทำการล็อกแบบฟอร์มไว้ ไม่สามารถแก้ไข เปลี่ยนแปลงคะแนน หรือส่งซ้ำได้' +
                '</div>' +
              '</div>',
            confirmText: 'รับทราบ (ดูข้อมูลเดิม)',
            confirmBtnClass: 'sbt-btn sbt-btn-primary',
            showCancel: false,
            onConfirm: function() {
              const banner = document.getElementById('evalStatusAlert');
              if (banner) banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          });
        }
      } else {
        resetEvalFormFields(false);
        const alertBanner = document.getElementById('evalStatusAlert');
        if (alertBanner) {
          alertBanner.style.display = 'block';
          alertBanner.innerHTML = 
            '<div class="sbt-alert sbt-alert-warning p-2 px-3 rounded-3 shadow-sm d-flex align-items-center gap-2" style="border-left: 5px solid #f39c12; background: #fef9e7;">' +
              '<img src="https://cdn-icons-png.flaticon.com/512/2089/2089784.png" style="width: 22px; height: 22px;" alt="Warning">' +
              '<div class="small">' +
                '<span class="fw-bold text-dark">สถานะ: ยังไม่ได้ประเมิน</span> ' +
                '<span class="text-secondary">(กรุณาให้คะแนนรูบริกทั้ง 16 ข้อ, ระบุข้อเสนอแนะ และลงลายมือชื่อด้านล่าง &bull; ส่งแล้วห้ามแก้ไข)</span>' +
              '</div>' +
            '</div>';
        }
      }
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .getEvaluationDetail(evId, evaluatorName);
}

function submitEval() {
  if (currentEvaluationState.isEvaluated) {
    SbtToast.show('ไม่อนุญาตให้แก้ไข', 'ท่านได้ทำการส่งผลการประเมินแล้ว ระบบไม่อนุญาตให้แก้ไขหรือส่งซ้ำ', 'error');
    return;
  }

  let rd = {};
  let totalCriteria = 0;
  let answered = 0;

  EVAL_CRITERIA.forEach(s => s.items.forEach(i => {
    totalCriteria++;
    const r = document.querySelector('input[name="rubric_' + i.id + '"]:checked');
    if (r) {
      rd[i.id] = parseInt(r.value, 10);
      answered++;
    }
  }));

  if (answered < totalCriteria) {
    SbtToast.show('ประเมินไม่ครบ', 'กรุณาประเมินรูบริคให้ครบทุกข้อ (ขาดอีก ' + (totalCriteria - answered) + ' ข้อ)', 'warning');
    return;
  }

  const isSigEmpty = sigPadEval ? sigPadEval.isEmpty() : true;
  if (isSigEmpty && !currentEvaluationState.existingSignature) {
    SbtToast.show('ขาดลายมือชื่อ', 'กรุณาลงลายมือชื่ออิเล็กทรอนิกส์ของผู้นิเทศก่อนส่งข้อมูล', 'warning');
    return;
  }

  const evId = document.getElementById('ev_id').value;
  const evName = document.getElementById('ev_name').value;
  const evFeed = document.getElementById('ev_feed').value.trim();

  if (!evId || !evName) {
    SbtToast.show('ข้อมูลไม่ครบ', 'กรุณาเลือกครูผู้รับการนิเทศ และระบุชื่อผู้นิเทศให้ถูกต้อง', 'warning');
    return;
  }

  const o = {
    id: evId,
    evaluatorName: evName,
    score: calculatedTotalScore,
    rubricJson: JSON.stringify(rd),
    feedback: evFeed,
    signature: (!isSigEmpty && sigPadEval) ? sigPadEval.toDataURL() : currentEvaluationState.existingSignature,
    existingImageUrl: currentEvaluationState.existingImageUrl
  };

  const f = document.getElementById('ev_img').files[0];
  const evSelect = document.getElementById('ev_id');
  const selectedTeacherText = (evSelect && evSelect.selectedOptions[0]) ? evSelect.selectedOptions[0].text : 'ครูผู้รับการนิเทศ';

  // Popup ยืนยันการส่งผลการประเมิน (เตือนว่าส่งแล้วห้ามแก้ไข)
  if (typeof SbtModal !== 'undefined' && SbtModal.show) {
    SbtModal.show({
      title: 'ยืนยันการส่งผลการประเมินการนิเทศ',
      iconUrl: 'https://cdn-icons-png.flaticon.com/512/1828/1828843.png',
      body: 
        '<div class="text-center py-2">' +
          '<p class="fs-6 mb-1 text-secondary">ท่านกำลังจะบันทึกผลการประเมินของ</p>' +
          '<div class="fw-bold text-navy fs-6 mb-2">' + escapeHtml(selectedTeacherText) + '</div>' +
          '<div class="p-3 rounded-3 text-start my-3" style="background: #fff8e1; border: 1px solid #ffe082; font-size: 0.86rem; line-height: 1.5;">' +
            '<div class="fw-bold text-danger mb-1">คำเตือนสำคัญ (ห้ามแก้ไข):</div>' +
            '<div class="text-dark">เมื่อท่านกดส่งผลการประเมินแล้ว ระบบจะทำการบันทึกข้อมูลและ <strong><span class="text-danger">"ห้ามกลับมาแก้ไขข้อมูลได้อีกในทุกกรณี"</span></strong> กรุณาตรวจสอบคะแนนรูบริกและข้อเสนอแนะให้ถูกต้องครบถ้วน</div>' +
          '</div>' +
          '<p class="text-muted small mb-0">ท่านต้องการยืนยันการบันทึกและส่งผลการประเมินใช่หรือไม่?</p>' +
        '</div>',
      showCancel: true,
      cancelText: 'กลับไปตรวจสอบ',
      confirmText: 'ยืนยันและส่งผลการประเมิน',
      confirmBtnClass: 'sbt-btn sbt-btn-primary',
      onConfirm: function() {
        showLoadingSpinner(true, 'กำลังบันทึกผลการประเมิน...', 'ระบบกำลังคำนวณคะแนนรูบริก 16 ข้อ และประมวลผลรูปภาพ');
        if (f) {
          compressImage(f, 1280, 0.75, function(compressedDataUrl) {
            o.imgData = compressedDataUrl;
            sendEvalData(o);
          });
        } else {
          sendEvalData(o);
        }
      }
    });
  } else {
    if (confirm('คำเตือน: เมื่อส่งผลการประเมินแล้วจะไม่สามารถกลับมาแก้ไขได้อีก ท่านต้องการยืนยันส่งหรือไม่?')) {
      showLoadingSpinner(true, 'กำลังบันทึกผลการประเมิน...', 'ระบบกำลังคำนวณคะแนนรูบริก 16 ข้อ และประมวลผลรูปภาพ');
      if (f) {
        compressImage(f, 1280, 0.75, function(compressedDataUrl) {
          o.imgData = compressedDataUrl;
          sendEvalData(o);
        });
      } else {
        sendEvalData(o);
      }
    }
  }
}

function sendEvalData(o) {
  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      SbtToast.show('ประเมินสำเร็จ', res || 'บันทึกข้อมูลการประเมินเรียบร้อยแล้ว', 'success');
      resetEvalFormFields(true);
      loadEvals();
      loadDash();
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
    })
    .submitIndividualEvaluation(o);
}

// ==============================================================================
//  โมดูลที่ 6: อนุมัติผล (ผู้บริหาร) (APPROVE)
// ==============================================================================
function loadApprovals() {
  showLoadingSpinner(true, 'กำลังโหลดรายงานรออนุมัติ...', 'ระบบกำลังดึงข้อมูลผลการประเมินที่รอผู้บริหารลงนาม');
  google.script.run
    .withSuccessHandler(list => {
      showLoadingSpinner(false);
      const b = document.getElementById('approveBody');
      if (!b) return;
      b.innerHTML = '';
      if (!list || list.length === 0) {
        b.innerHTML = '<tr><td colspan="4" class="py-5 text-muted fs-6">ยังไม่มีรายงานผลการประเมินที่รออนุมัติ</td></tr>';
        return;
      }

      list.forEach(i => {
        const dStr = i.date ? new Date(i.date).toLocaleDateString('th-TH') : '-';
        b.innerHTML += '<tr>' +
          '<td>' + escapeHtml(dStr) + '</td>' +
          '<td><div class="fw-bold">' + escapeHtml(i.teacher || '-') + '</div><div class="text-muted small">' + escapeHtml(i.subject || '-') + '</div></td>' +
          '<td><span class="fw-bold fs-5 text-success">' + escapeHtml(i.avgScore || 0) + '%</span></td>' +
          '<td>' +
            '<button type="button" class="sbt-btn sbt-btn-primary" style="padding: 6px 16px; font-size: 0.88rem;" onclick="openAdminSign(\'' + escapeHtml(i.id) + '\')">' +
              '<img src="https://cdn-icons-png.flaticon.com/512/2921/2921222.png" style="width: 16px; height: 16px; vertical-align: middle; margin-right: 4px;" alt="Sign">' +
              '<span>ตรวจและเซ็นอนุมัติ</span>' +
            '</button>' +
          '</td>' +
          '</tr>';
      });
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .getPendingApprovals();
}

function toggleAdminDecision(decision) {
  const approveContainer = document.getElementById('adminApproveContainer');
  const rejectContainer = document.getElementById('adminRejectContainer');
  if (decision === 'approve') {
    if (approveContainer) approveContainer.style.display = 'block';
    if (rejectContainer) rejectContainer.style.display = 'none';
    setTimeout(() => resizeCanvas('sig-canvas-admin', sigPadAdmin), 100);
  } else {
    if (approveContainer) approveContainer.style.display = 'none';
    if (rejectContainer) rejectContainer.style.display = 'block';
    const commentBox = document.getElementById('admin_comment');
    if (commentBox) commentBox.focus();
  }
}

function openAdminSign(id) {
  document.getElementById('approve_id').value = id;
  const decisionApproveRadio = document.getElementById('decision_approve');
  if (decisionApproveRadio) decisionApproveRadio.checked = true;
  toggleAdminDecision('approve');

  const commentBox = document.getElementById('admin_comment');
  if (commentBox) commentBox.value = '';
  if (typeof sigPadAdmin !== 'undefined' && sigPadAdmin.clear) {
    sigPadAdmin.clear();
  }

  const signSection = document.getElementById('adminSignSection');
  if (signSection) {
    signSection.style.display = 'block';
    setTimeout(() => resizeCanvas('sig-canvas-admin', sigPadAdmin), 150);
    signSection.scrollIntoView({ behavior: 'smooth' });
  }
}

function confirmApprove() {
  const id = document.getElementById('approve_id').value;
  const isReject = document.getElementById('decision_reject') && document.getElementById('decision_reject').checked;

  // กรณีไม่อนุมัติ: บังคับระบุคำแนะนำ ไม่ต้องเซ็น
  if (isReject) {
    const comment = (document.getElementById('admin_comment').value || '').trim();
    if (!comment) {
      SbtToast.show('กรุณาระบุคำแนะนำ', 'กรุณาระบุคำแนะนำหรือเหตุผลที่ไม่อนุมัติ เพื่อส่งกลับให้ผู้รับการนิเทศแก้ไข', 'warning');
      document.getElementById('admin_comment').focus();
      return;
    }

    showLoadingSpinner(true, 'กำลังบันทึกผลการไม่อนุมัติ...', 'ระบบกำลังบันทึกคำแนะนำและส่งกลับสถานะการนิเทศ');
    google.script.run
      .withSuccessHandler(res => {
        showLoadingSpinner(false);
        const msg = (typeof res === 'object' && res.message) ? res.message : (res || 'บันทึกผลไม่อนุมัติเรียบร้อยแล้ว');
        SbtToast.show('ส่งกลับแก้ไข', msg, 'success');
        document.getElementById('adminSignSection').style.display = 'none';
        loadApprovals();
        loadDash();
      })
      .withFailureHandler(err => {
        showLoadingSpinner(false);
        SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
      })
      .rejectSupervisionByAdmin(id, comment);
    return;
  }

  // กรณีอนุมัติ: เซ็นชื่ออย่างเดียว (บังคับมีลายเซ็น)
  if (sigPadAdmin.isEmpty()) {
    SbtToast.show('เตือน', 'กรุณาประทับลายเซ็นผู้บริหารก่อนสั่งอนุมัติ', 'warning');
    return;
  }
  showLoadingSpinner(true, 'กำลังอนุมัติและสร้างรายงาน PDF...', 'ระบบกำลังประทับตราดิจิทัลและจัดทำเอกสารขนาด A4 ทางการ');
  const sigData = sigPadAdmin.toDataURL();

  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      const msg = (typeof res === 'object' && res.message) ? res.message : (res || 'ประทับตราและสร้างรายงาน PDF เรียบร้อยแล้ว');
      const pdfUrl = (typeof res === 'object' && res.pdfUrl) ? res.pdfUrl : null;
      
      SbtToast.show('อนุมัติสมบูรณ์', msg, 'success');
      document.getElementById('adminSignSection').style.display = 'none';
      
      if (typeof SbtModal !== 'undefined') {
        SbtModal.show({
          title: 'อนุมัติและจัดทำรายงานผลสำเร็จ',
          iconUrl: 'https://cdn-icons-png.flaticon.com/512/337/337946.png',
          body: '<div style="text-align: center; padding: 12px 0;">' +
                '<p style="font-weight: 700; font-size: 1.1rem; color: #0f2b5c; margin-bottom: 8px;">ออกเอกสารรายงานผลการนิเทศเรียบร้อยแล้ว</p>' +
                '<p style="color: #64748b; font-size: 0.9rem; margin-bottom: 20px;">ท่านสามารถเปิดดูรายงานในเบราว์เซอร์หรือสั่งพิมพ์เอกสาร A4 ได้ทันที</p>' +
                '<button type="button" class="sbt-btn sbt-btn-primary" style="display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 22px; font-weight: 600; font-size: 0.95rem;" onclick="openEvaluationReportModal(\'' + escapeHtml(id) + '\', \'' + escapeHtml(pdfUrl || '') + '\'); if (typeof SbtModal !== \'undefined\') SbtModal.close();">' +
                '<img src="https://cdn-icons-png.flaticon.com/512/709/709612.png" style="width: 18px; height: 18px;" alt="Browser">' +
                'เปิดดูรายงานในเบราว์เซอร์ทันที' +
                '</button>' +
                '</div>',
          confirmText: 'ปิดหน้าต่าง'
        });
      }
      
      loadApprovals();
      loadDash();
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .approveAndGeneratePDF(id, sigData);
}

// ==============================================================================
//  โมดูลที่ 7: ตั้งค่าคณะกรรมการ (SETTINGS)
// ==============================================================================
function loadSupervisorMgmt(isSilent) {
  if (!isSilent) {
    showLoadingSpinner(true, 'กำลังโหลดรายชื่อคณะกรรมการ...', 'ระบบกำลังดึงข้อมูลกรรมการผู้นิเทศจากฐานข้อมูล');
  }
  google.script.run
    .withSuccessHandler(list => {
      if (!isSilent) showLoadingSpinner(false);
      supervisorListCache = list || [];
      const b = document.getElementById('supTableBody');
      if (b) {
        b.innerHTML = '';
        if (!list || list.length === 0) {
          b.innerHTML = '<tr><td colspan="3" class="py-4 text-muted">ยังไม่มีรายชื่อคณะกรรมการ</td></tr>';
        } else {
          list.forEach(s => {
            b.innerHTML += '<tr>' +
              '<td class="fw-bold">' + escapeHtml(s.name || '-') + '</td>' +
              '<td>' + escapeHtml(s.position || '-') + '</td>' +
              '<td>' +
                '<button type="button" class="sbt-btn sbt-btn-danger" style="padding: 4px 12px; font-size: 0.82rem;" onclick="deleteSup(\'' + escapeHtml(s.id) + '\')">' +
                  '<img src="https://cdn-icons-png.flaticon.com/512/3096/3096673.png" style="width: 14px; height: 14px; vertical-align: middle; margin-right: 4px;" alt="Del">' +
                  'ลบ' +
                '</button>' +
              '</td>' +
              '</tr>';
          });
        }
      }

      // อัปเดต Dropdown กรรมการทุกจุดในระบบ
      document.querySelectorAll('.sup-select').forEach(sel => {
        const curVal = sel.value;
        sel.innerHTML = '<option value="">-- เลือกกรรมการผู้นิเทศ --</option>';
        if (list && list.length > 0) {
          list.forEach(s => {
            sel.innerHTML += '<option value="' + s.name + '">' + s.name + ' (' + (s.position || '-') + ')</option>';
          });
        }
        sel.value = curVal;
      });
    })
    .withFailureHandler(err => {
      if (!isSilent) showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
    })
    .getSupervisorsList();
}

function saveSupervisor() {
  const o = {
    id: document.getElementById('m_id').value,
    name: document.getElementById('m_name').value.trim(),
    position: document.getElementById('m_pos').value.trim()
  };

  if (!o.name) {
    SbtToast.show('เตือน', 'กรุณาระบุชื่อ-สกุลของกรรมการผู้นิเทศ', 'warning');
    return;
  }

  showLoadingSpinner(true, 'กำลังบันทึกข้อมูลกรรมการ...', 'ระบบกำลังบันทึกชื่อและตำแหน่งกรรมการผู้นิเทศ');
  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      SbtToast.show('บันทึกสำเร็จ', res || 'บันทึกข้อมูลกรรมการเรียบร้อยแล้ว', 'success');
      document.getElementById('m_id').value = '';
      document.getElementById('m_name').value = '';
      document.getElementById('m_pos').value = '';
      loadSupervisorMgmt();
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
    })
    .addOrUpdateSupervisor(o);
}

function deleteSup(id) {
  if (confirm('คุณต้องการลบรายชื่อกรรมการท่านนี้หรือไม่?')) {
    showLoadingSpinner(true, 'กำลังลบข้อมูลกรรมการ...', 'ระบบกำลังปรับปรุงฐานข้อมูลคณะกรรมการ');
    google.script.run
      .withSuccessHandler(res => {
        showLoadingSpinner(false);
        SbtToast.show('ลบสำเร็จ', res || 'ลบข้อมูลเรียบร้อยแล้ว', 'success');
        loadSupervisorMgmt();
      })
      .withFailureHandler(err => {
        showLoadingSpinner(false);
        SbtToast.show('ผิดพลาด', err.message || err.toString(), 'error');
      })
      .deleteSupervisor(id);
  }
}

// ==============================================================================
//  โมดูลที่ 8: ตรวจสอบและทดสอบระบบนิเทศ (TESTS & DIAGNOSTICS)
// ==============================================================================
function loadSystemDiagnostics() {
  const out = document.getElementById('testOutputArea');
  if (out) {
    out.innerText = '=== ข้อมูลความพร้อมระบบนิเทศการสอน โรงเรียนสีตบุตรบำรุง ===\n' +
      '[] ระบบนิเทศการสอน: เชื่อมต่อฐานข้อมูลกลาง ถูกต้อง ปลอดภัย\n' +
      '[] การประมวลผลงานนิเทศ: กลไกทำงานต่อเนื่อง ป้องกันระบบหยุดชะงัก (Batch Engine)\n' +
      '[] คลังเอกสารแผนการสอนและรายงาน PDF: Google Drive พร้อมใช้งานสมบูรณ์\n' +
      '[] การรักษาความถูกต้องรหัสวิชาและข้อมูลครู: คงรูปเลขศูนย์นำหน้า 100% (Zero Preserved)\n' +
      '[] กำแพงความปลอดภัยหน้าจอ: .sbt-scope ปกป้องการแสดงผลและข้อมูล\n' +
      '[] ระบบแจ้งเตือนผล: Real-time Toast Notification พร้อมใช้งาน\n\n' +
      ' กดปุ่ม "ตรวจสอบความพร้อมระบบนิเทศ" ด้านบนเพื่อเริ่มการทดสอบสด';
  }
}

function runAutomatedTests() {
  const out = document.getElementById('testOutputArea');
  if (out) out.innerHTML = 'กำลังตรวจสอบความพร้อมระบบนิเทศการสอนอัตโนมัติ... กรุณารอสักครู่';
  showLoadingSpinner(true, 'กำลังตรวจสอบความพร้อมระบบ...', 'ระบบกำลังทดสอบโมดูลการทำงานและฐานข้อมูลทั้งหมด');

  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      if (res && res.success) {
        SbtToast.show('ระบบนิเทศพร้อมใช้งาน 100%', 'ผ่านการตรวจสอบ ' + res.summary.passed + '/' + res.summary.total + ' รายการ สมบูรณ์ ปลอดภัย', 'success');
      } else {
        SbtToast.show('ผลการทดสอบ', 'มีบางรายการต้องตรวจสอบ ดูรายละเอียดในหน้าจอ', 'warning');
      }

      if (out && res && res.results) {
        let text = '==================================================================\n' +
          'ผลการตรวจสอบและทดสอบระบบนิเทศการสอน (System Verification Summary)\n' +
          '==================================================================\n' +
          'ผลลัพธ์: ผ่าน ' + res.summary.passed + ' / ทั้งหมด ' + res.summary.total + ' รายการ (' + res.summary.passRate + '%)\n\n';
        res.results.forEach(t => {
          text += (t.passed ? '  [PASS] ' : '  [FAIL] ') + t.suite + ' - ' + t.testName + ' (' + t.durationMs + 'ms)\n';
          if (!t.passed) text += '       ข้อผิดพลาด: ' + t.message + '\n';
        });
        out.innerText = text;
      } else if (out) {
        out.innerText = JSON.stringify(res, null, 2);
      }
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      SbtToast.show('เกิดข้อผิดพลาดในการทดสอบ', err.message || err.toString(), 'error');
      if (out) out.innerText = 'เกิดข้อผิดพลาด: ' + err.toString();
    })
    .apiRunSelfTests();
}

// ==============================================================================
//  ระบบเปิดดูรายงานผลการนิเทศในเบราว์เซอร์ (Browser Report Viewer)
// ==============================================================================
let currentReportHtml = '';
let currentReportId = '';

function openEvaluationReportModal(id, pdfUrl) {
  if (!id && !pdfUrl) {
    SbtToast.show('ไม่พบข้อมูล', 'ไม่พบรหัสหรือไฟล์รายงานการนิเทศ', 'warning');
    return;
  }
  showLoadingSpinner(true, 'กำลังโหลดรายงานผลการนิเทศ...', 'ระบบกำลังจัดเตรียมเอกสารขนาด A4 หน้าเดียวเพื่อแสดงบนเบราว์เซอร์');

  google.script.run
    .withSuccessHandler(res => {
      showLoadingSpinner(false);
      if (!res || !res.success) {
        // Fallback: หากดึง HTML ไม่ได้ แต่มีลิงก์ PDF ให้เปิดแท็บใหม่
        if (pdfUrl && pdfUrl !== '#' && pdfUrl.trim() !== '') {
          window.open(pdfUrl, '_blank');
          return;
        }
        SbtToast.show('ข้อผิดพลาด', (res && res.message) ? res.message : 'ไม่สามารถโหลดรายงานผลได้', 'error');
        return;
      }

      currentReportHtml = res.html || '';
      currentReportId = id || '';

      const bodyElem = document.getElementById('evaluationReportModalBody');
      if (bodyElem) {
        bodyElem.innerHTML = `
          <div id="reportPrintContainer" style="max-width: 210mm; margin: 0 auto; background: #ffffff; padding: 10mm; box-shadow: 0 4px 16px rgba(0,0,0,0.1); border-radius: 4px; overflow-x: auto;">
            ${res.html}
          </div>
        `;
      }

      const newTabBtn = document.getElementById('btnReportNewTab');
      if (newTabBtn) {
        if (id) {
          newTabBtn.href = '?page=report&id=' + encodeURIComponent(id);
          newTabBtn.style.display = 'inline-flex';
        } else if (pdfUrl) {
          newTabBtn.href = pdfUrl;
          newTabBtn.style.display = 'inline-flex';
        } else {
          newTabBtn.style.display = 'none';
        }
      }

      const driveBtn = document.getElementById('btnReportDriveLink');
      const finalPdfUrl = pdfUrl || res.pdfUrl;
      if (driveBtn) {
        if (finalPdfUrl && finalPdfUrl !== '#' && finalPdfUrl.trim() !== '') {
          driveBtn.href = finalPdfUrl;
          driveBtn.style.display = 'inline-flex';
        } else {
          driveBtn.style.display = 'none';
        }
      }

      const footerInfo = document.getElementById('reportFooterInfo');
      if (footerInfo) {
        footerInfo.innerText = 'โรงเรียนสีตบุตรบำรุง • รายงานผลการนิเทศ: ' + (res.teacher || '') + ' (' + (res.subject || '') + ')';
      }

      const modalElem = document.getElementById('evaluationReportModal');
      if (modalElem && typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(modalElem).show();
      }
    })
    .withFailureHandler(err => {
      showLoadingSpinner(false);
      if (pdfUrl && pdfUrl !== '#' && pdfUrl.trim() !== '') {
        window.open(pdfUrl, '_blank');
      } else {
        SbtToast.show('เกิดข้อผิดพลาด', err.message || err.toString(), 'error');
      }
    })
    .getEvaluationReportHtml(id);
}

function printEvaluationReport() {
  const container = document.getElementById('reportPrintContainer');
  if (!container && !currentReportHtml) {
    SbtToast.show('เตือน', 'ไม่พบเนื้อหารายงานสำหรับพิมพ์', 'warning');
    return;
  }

  const printWindow = window.open('', '_blank', 'width=900,height=800');
  if (printWindow) {
    printWindow.document.open();
    let content = currentReportHtml || (container ? container.innerHTML : '');

    if (content.includes('</body>')) {
      content = content.replace('</body>', `
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 350);
          };
        <\/script>
      </body>`);
    } else {
      content = `<!DOCTYPE html>
      <html><head>
        <meta charset="utf-8">
        <title>พิมพ์รายงานผลการประเมินการนิเทศการสอนออนไลน์</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; background: #fff; padding: 0; margin: 0; color: #0f172a; }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head><body>
        ${content}
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 350);
          };
        <\/script>
      </body></html>`;
    }

    printWindow.document.write(content);
    printWindow.document.close();
  } else {
    window.print();
  }
}

// ผูกฟังก์ชันเข้ากับ window อย่างชัดเจน ป้องกัน ReferenceError
window.showSec = showSec;
window.toggleSidebar = toggleSidebar;
window.loadDash = loadDash;
window.openPdfViewer = openPdfViewer;
window.openEvaluationReportModal = openEvaluationReportModal;
window.printEvaluationReport = printEvaluationReport;
window.processUpload = processUpload;
window.loadAllPlans = loadAllPlans;
window.deleteSinglePlan = deleteSinglePlan;
window.deleteSelectedPlans = deleteSelectedPlans;
window.toggleAllPlans = toggleAllPlans;
window.openPlanSign = openPlanSign;
window.submitPlanReview = submitPlanReview;
window.viewPlanComment = viewPlanComment;
window.viewSupervisionRejectComment = viewSupervisionRejectComment;
window.openReuploadModal = openReuploadModal;
window.submitReuploadPlan = submitReuploadPlan;
window.loadCal = loadCal;
window.confirmQuickBook = confirmQuickBook;
window.loadEvals = loadEvals;
window.openEvalForSupervisor = openEvalForSupervisor;
window.checkAndLoadExistingEval = checkAndLoadExistingEval;
window.updateSupervisorOptionsForSelectedAppointment = updateSupervisorOptionsForSelectedAppointment;
window.calcScore = calcScore;
window.resetEvalForm = resetEvalForm;
window.showEvalNoticeModal = showEvalNoticeModal;
window.submitEval = submitEval;
window.loadApprovals = loadApprovals;
window.openAdminSign = openAdminSign;
window.confirmApprove = confirmApprove;
window.loadSupervisorMgmt = loadSupervisorMgmt;
window.saveSupervisor = saveSupervisor;
window.deleteSup = deleteSup;
window.loadSystemDiagnostics = loadSystemDiagnostics;
window.runAutomatedTests = runAutomatedTests;

(function initSupervisionPortalNav() {
  function applySupView(view) {
    if (!view) return;
    if (view === 'dashboard' || view === 'dash') {
      if (typeof showSec === 'function') showSec('dash');
      if (typeof loadDash === 'function') loadDash();
    } else if (view === 'teach') {
      if (typeof showSec === 'function') showSec('teach');
    } else if (view === 'acad') {
      if (typeof showSec === 'function') showSec('acad');
      if (typeof loadAllPlans === 'function') loadAllPlans();
    } else if (view === 'cal') {
      if (typeof showSec === 'function') showSec('cal');
      if (typeof loadCal === 'function') loadCal();
    } else if (view === 'eval') {
      if (typeof showSec === 'function') showSec('eval');
      if (typeof loadEvals === 'function') loadEvals();
    } else if (view === 'mgmt') {
      if (typeof showSec === 'function') showSec('mgmt');
      if (typeof loadSupervisorMgmt === 'function') loadSupervisorMgmt();
    } else if (view === 'report' || view === 'approve') {
      if (typeof showSec === 'function') showSec('approve');
      if (typeof loadApprovals === 'function') loadApprovals();
    }
  }
  function bootSupView() {
    if (window.SitabutrSSO && typeof window.SitabutrSSO.getUser === 'function') {
      var u = window.SitabutrSSO.getUser();
      if (u && !u.isGuest && u.name) {
        var tn = document.getElementById('t_name');
        if (tn && !tn.value) tn.value = u.name;
      }
    }
    if (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') {
      var v = window.SitabutrSSO.getView();
      if (!v && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) v = 'teach';
      if (v) applySupView(v);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { setTimeout(bootSupView, 80); });
  } else {
    setTimeout(bootSupView, 80);
  }
  window.addEventListener('sitabutr:nav', function(ev) {
    var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
    if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) v = 'teach';
    applySupView(v);
  });
})();
