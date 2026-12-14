  flatpickr(".datepicker", { altInput: true, altInputClass: "form-control", altFormat: "d/m/Y", dateFormat: "Y-m-d", locale: "th" });

  function toggleSidebarDrawer() {
    const sb = document.querySelector('.sidebar');
    const bd = document.getElementById('sidebarBackdrop');
    if (sb && bd) {
      sb.classList.toggle('sidebar-open');
      bd.classList.toggle('active');
    }
  }
  function closeSidebarDrawer() {
    const sb = document.querySelector('.sidebar');
    const bd = document.getElementById('sidebarBackdrop');
    if (sb && bd) {
      sb.classList.remove('sidebar-open');
      bd.classList.remove('active');
    }
  }
  window.toggleSidebarDrawer = toggleSidebarDrawer;
  window.closeSidebarDrawer = closeSidebarDrawer;

  const canvas = document.getElementById('requesterSig');
  const ctx = canvas.getContext('2d');
  let isDrawing = false;
  ctx.strokeStyle = "#0000FF"; ctx.lineWidth = 2.5; ctx.lineCap = "round";

  const getPos = (e) => { 
    const rect = canvas.getBoundingClientRect(); 
    return { x: ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left) * (canvas.width / rect.width), 
             y: ((e.touches ? e.touches[0].clientY : e.clientY) - rect.top) * (canvas.height / rect.height) }; 
  };
  const startDraw = (e) => { isDrawing = true; ctx.beginPath(); const p = getPos(e); ctx.moveTo(p.x, p.y); if (e.cancelable) e.preventDefault(); };
  const draw = (e) => { if (!isDrawing) return; const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); if (e.cancelable) e.preventDefault(); };
  const endDraw = () => { isDrawing = false; };
  canvas.addEventListener('mousedown', startDraw); canvas.addEventListener('mousemove', draw); canvas.addEventListener('mouseup', endDraw); canvas.addEventListener('mouseout', endDraw);
  canvas.addEventListener('touchstart', startDraw, { passive: false }); canvas.addEventListener('touchmove', draw, { passive: false }); canvas.addEventListener('touchend', endDraw, { passive: false });
  function clearSignature() { ctx.clearRect(0, 0, canvas.width, canvas.height); }

  /* ระบบ Toast Notification สไลด์จากขวา พร้อม Progress Bar นับเวลาถอยหลัง */
  function showToast(message, type = 'info', title = '', duration = 3000) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container-custom';
      document.body.appendChild(container);
    }

    const icons = {
      success: '',
      error: '',
      warning: '',
      info: ''
    };
    const defaultTitles = {
      success: 'ดำเนินการสำเร็จ',
      error: 'เกิดข้อผิดพลาด',
      warning: 'แจ้งเตือน',
      info: 'ข้อมูลระบบ'
    };

    const toast = document.createElement('div');
    toast.className = 'toast-card';
    toast.innerHTML = `
      <div class="toast-icon-circle toast-icon-${type}">${icons[type] || ''}</div>
      <div class="toast-content">
        <div class="toast-title">${title || defaultTitles[type] || ''}</div>
        <div class="toast-desc">${message}</div>
      </div>
      <button type="button" class="toast-close-btn">&times;</button>
      <div class="toast-progress-bar toast-progress-${type}" style="animation-duration: ${duration}ms;"></div>
    `;

    container.appendChild(toast);

    const closeToast = () => {
      if (toast.classList.contains('slide-out')) return;
      toast.classList.add('slide-out');
      setTimeout(() => { if (toast.parentElement) toast.remove(); }, 350);
    };

    const timeoutId = setTimeout(closeToast, duration);
    toast.querySelector('.toast-close-btn').onclick = () => {
      clearTimeout(timeoutId);
      closeToast();
    };
  }

  /* ระบบ Confirm Modal โมเดิร์น Glassmorphism แทน confirm() เดิม */
  function showConfirmModal({ title, message, iconType = 'warning', confirmText = 'ยืนยัน', cancelText = 'ยกเลิก', onConfirm }) {
    const existing = document.getElementById('customConfirmModal');
    if (existing) existing.remove();

    const iconColors = {
      warning: 'linear-gradient(135deg, #f59e0b, #d97706)',
      danger: 'linear-gradient(135deg, #ef4444, #dc2626)',
      info: 'linear-gradient(135deg, #3b82f6, #1d4ed8)'
    };
    const iconSymbol = iconType === 'danger' ? '' : iconType === 'warning' ? '' : '';

    const backdrop = document.createElement('div');
    backdrop.id = 'customConfirmModal';
    backdrop.className = 'custom-modal-backdrop';
    backdrop.innerHTML = `
      <div class="custom-confirm-card">
        <div class="circle-icon mx-auto mb-3" style="width: 52px; height: 52px; font-size: 22px; color: white; background: ${iconColors[iconType] || iconColors.warning}; box-shadow: 0 6px 16px rgba(0,0,0,0.12);">
          ${iconSymbol}
        </div>
        <h5 class="fw-bold mb-2" style="color: var(--primary-color);">${title || 'ยืนยันการทำรายการ'}</h5>
        <p class="text-muted mb-4" style="font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; font-size: 15px; white-space: pre-line;">${message}</p>
        <div class="d-flex justify-content-center gap-2">
          <button type="button" class="btn-premium px-4 py-2" id="confirmCancelBtn">${cancelText}</button>
          <button type="button" class="btn-premium btn-premium-primary px-4 py-2" id="confirmOkBtn">${confirmText}</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    document.getElementById('confirmCancelBtn').onclick = () => backdrop.remove();
    document.getElementById('confirmOkBtn').onclick = () => {
      backdrop.remove();
      if (typeof onConfirm === 'function') onConfirm();
    };
  }

  /* ฟังก์ชันจัดการอัปโหลดไฟล์ และ Base64 */
  function handleFormSubmit(e) {
    e.preventDefault();
    if(canvas.toDataURL().length < 3000) { 
      showToast("กรุณาเซ็นลายมือชื่อผู้ขอลาให้เรียบร้อยก่อนส่งคำขอ", "warning", "ตรวจสอบลายเซ็น");
      return; 
    }

    const btn = document.getElementById('submitBtn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> กำลังประมวลผลเอกสาร...';
    const form = document.getElementById('leaveForm');
    const fileInput = document.getElementById('attachment');
    const file = fileInput.files[0];

    const submitData = {
      name: form.name.value, position: form.position.value, leaveType: form.leaveType.value, 
      startDate: form.startDate.value, endDate: form.endDate.value, totalDays: form.totalDays.value,
      reason: form.reason.value, address: form.address.value, signature: canvas.toDataURL(), 
      phone: form.phone.value, returnDate: form.returnDate.value
    };

    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast("ขนาดไฟล์เอกสารแนบต้องไม่เกิน 5MB", "warning", "ไฟล์ขนาดใหญ่เกินไป");
        btn.disabled = false; btn.innerText = "ยืนยันการส่งคำขอ";
        return;
      }
      const reader = new FileReader();
      reader.onload = function(e) {
        submitData.attachment = {
          name: file.name,
          mimeType: file.type,
          data: e.target.result.split(',')[1] /* Base64 file content */
        };
        sendToGoogle(submitData, form, btn);
      };
      reader.readAsDataURL(file);
    } else {
      sendToGoogle(submitData, form, btn);
    }
  }

  function sendToGoogle(submitData, form, btn) {
    google.script.run.withSuccessHandler(function(response) {
      if(response.success) {
        showToast("ส่งคำขอลางานสำเร็จเรียบร้อยแล้ว", "success", "บันทึกสำเร็จ");
        document.getElementById('searchName').value = document.getElementById('reqName').value; 
        form.reset(); clearSignature(); document.getElementById('attachment').value = ""; loadRecentStatus(); 
      } else {
        showToast("เกิดข้อผิดพลาด: " + response.message, "error", "ไม่สามารถส่งคำขอได้");
      }
      btn.disabled = false; btn.innerText = "ยืนยันการส่งคำขอ";
    }).withFailureHandler(function(err) {
      showToast("ระบบขัดข้อง: " + err.message, "error", "เกิดข้อผิดพลาด");
      btn.disabled = false; btn.innerText = "ยืนยันการส่งคำขอ";
    }).submitLeaveRequest(submitData);
  }

  let allStatuses = [];
  function getStatusBadge(status) {
    if (status.includes("ไม่อนุมัติ") || status.includes("ยุติ") || status.includes("ปฏิเสธ")) {
      return `<span class="badge-status badge-reject"><span class="circle-icon" style="background:#dc2626; color:#fff;"></span>${status}</span>`;
    }
    if (status.includes("อนุมัติเสร็จสิ้น")) {
      return `<span class="badge-status badge-approve"><span class="circle-icon" style="background:#10b981; color:#fff;"></span>อนุมัติสำเร็จ</span>`;
    }
    return `<span class="badge-status badge-wait"><span class="circle-icon" style="background:#f59e0b; color:#fff;"></span>${status}</span>`;
  }

  function getTypeBadge(type) {
    if (String(type).includes("ป่วย")) {
      return `<span class="badge-pill-modern badge-type-sick"><span class="circle-icon-sm" style="background:#dc2626;"></span>${type}</span>`;
    }
    if (String(type).includes("กิจ")) {
      return `<span class="badge-pill-modern badge-type-personal"><span class="circle-icon-sm" style="background:#1868f0;"></span>${type}</span>`;
    }
    return `<span class="badge-pill-modern badge-type-training"><span class="circle-icon-sm" style="background:#059669;"></span>${type}</span>`;
  }

  function loadRecentStatus() {
    google.script.run.withSuccessHandler(function(data) {
      allStatuses = data; renderStatus(allStatuses);
    }).getRecentLeaveStatus();
  }

  function renderStatus(list) {
    let html = "";
    if(list.length === 0) html = `<div class="text-center text-muted mt-4">ยังไม่มีประวัติการยื่นเอกสาร</div>`;
    else {
      list.forEach((req, index) => {
        let delay = index * 0.05;
        let rejectHtml = req.rejectReason ? `
          <div class="mt-2 p-2 px-3 rounded-3" style="background: rgba(239, 68, 68, 0.07); border-left: 3px solid #ef4444; font-size: 13px;">
            <div class="d-flex align-items-center gap-1 fw-bold text-danger mb-1">
              <i class="fa-solid fa-circle-exclamation"></i>
              <span>เหตุผลที่ไม่อนุมัติ:</span>
            </div>
            <div class="text-secondary ps-3" style="font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">${req.rejectReason}</div>
          </div>
        ` : '';
        html += `<div class="status-item" style="animation-delay: ${delay}s;">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <div class="fw-bold position-relative" style="color: var(--primary-color); font-size: 15px;">
              ${req.hasAttachment ? `<span class="badge bg-danger rounded-pill px-2 py-1 me-1" style="font-size: 10px; vertical-align: middle;"><span class="circle-icon-sm bg-white blink-icon me-1"></span>มีเอกสารแนบ</span> ` : ''}${req.name}
            </div>
            <div style="flex-shrink: 0; margin-left: 8px;">${getStatusBadge(req.finalStatus)}</div>
          </div>
          <div class="d-flex justify-content-between align-items-center" style="margin-top: 8px;">
            <div style="font-size: 13px; color: var(--text-muted);">
              ${getTypeBadge(req.type)} 
              <span class="ms-2 opacity-75">ID: ${req.id}</span>
              ${req.dates ? `<div class="mt-1" style="font-size: 12px; color: var(--text-muted);"><i class="fa-regular fa-calendar me-1"></i>${req.dates}</div>` : ''}
            </div>
            <button class="btn-premium btn-premium-sm ms-2 align-self-start" onclick="triggerLateUpload('${req.id}', this)">แนบไฟล์เพิ่ม</button>
          </div>
          ${rejectHtml}
        </div>`;
      });
    }
    document.getElementById('statusContainer').innerHTML = html;
  }

  function filterStatus() {
    const keyword = document.getElementById('searchName').value.toLowerCase();
    renderStatus(allStatuses.filter(req => req.name.toLowerCase().includes(keyword)));
  }

  window.onload = loadRecentStatus;

  let currentLateReqId = null;
  function triggerLateUpload(reqId, btn) {
    currentLateReqId = reqId;
    let fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/' + '*';
    fileInput.onchange = function(e) {
      if (e.target.files && e.target.files[0]) {
        showConfirmModal({
          title: "ยืนยันแนบเอกสารเพิ่ม",
          message: "ต้องการแนบไฟล์รูปภาพนี้ย้อนหลังไปยังใบลาฉบับนี้หรือไม่?",
          iconType: "info",
          confirmText: "ยืนยันแนบไฟล์",
          cancelText: "ยกเลิก",
          onConfirm: () => {
            let file = e.target.files[0];
            let reader = new FileReader();
            
            let origHTML = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> กำลังอัปโหลด...';
            
            reader.onload = function(ev) {
              let attachData = { name: file.name, mimeType: file.type, data: ev.target.result.split(',')[1] };
              
              google.script.run
                .withFailureHandler(function(err) {
                  showToast("เกิดข้อผิดพลาด: " + err.message, "error", "อัปโหลดล้มเหลว");
                  btn.disabled = false;
                  btn.innerHTML = origHTML;
                })
                .withSuccessHandler(function(res) {
                  showToast(res, "success", "อัปโหลดสำเร็จ");
                  btn.disabled = false;
                  btn.innerHTML = origHTML;
                  loadRecentStatus();
                })
                .uploadLateAttachmentToSheet(currentLateReqId, attachData);
            };
            reader.readAsDataURL(file);
          }
        });
      }
    };
    fileInput.click();
  }

  // Portal Auto-SSO Pre-fill
  document.addEventListener('DOMContentLoaded', function() {
    if (window.SitabutrSSO && !window.SitabutrSSO.isGuest()) {
      var u = window.SitabutrSSO.getUser();
      if (u && u.name) {
        var reqName = document.getElementById('reqName');
        if (reqName && !reqName.value) reqName.value = u.name;
        var posInput = document.querySelector('input[name="position"]');
        if (posInput && !posInput.value) posInput.value = u.roleGroup || 'ครูและบุคลากรทางการศึกษา';
        var searchEl = document.getElementById('searchName');
        if (searchEl && !searchEl.value) {
          searchEl.value = u.name;
          if (typeof filterStatus === 'function') setTimeout(filterStatus, 350);
        }
        var tok = window.SitabutrSSO.getToken ? window.SitabutrSSO.getToken() : '';
        if (tok && window.SitabutrAPI && typeof window.SitabutrAPI.call === 'function') {
          window.SitabutrAPI.call('hr-api', 'getMyProfile', [tok]).then(function(res) {
            if (res && res.success && res.profile && res.profile.phone) {
              var ph = document.querySelector('input[name="phone"]');
              if (ph && !ph.value) ph.value = res.profile.phone;
            }
          }).catch(function() {});
        }
      }
    }
  });
