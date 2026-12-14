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

  const urlRole = (new URLSearchParams(window.location.search).get("role") || "");
  let currentRole = "";
  const modalObj = new bootstrap.Modal(document.getElementById('appModal'));

  window.onload = function() {
    let r = urlRole;
    if (r === 'HEAD_HR') r = 'PERSONNEL';
    if (!r) r = 'PERSONNEL';
    
    currentRole = r;
    
    if (currentRole === 'ADMIN') {
      const ssoUser = (window.SitabutrSSO && typeof window.SitabutrSSO.getUser === 'function') ? window.SitabutrSSO.getUser() : null;
      if (ssoUser && !ssoUser.isGuest && (ssoUser.isAdmin || ssoUser.isSystemAdmin)) {
        document.getElementById('adminLoginOverlay').style.display = 'none';
        document.getElementById('dashboardSection').style.display = 'block';
      } else {
        document.getElementById('dashboardSection').style.display = 'none';
        document.getElementById('adminLoginOverlay').style.display = 'block';
        setTimeout(() => document.getElementById('adminPasswordInput').focus(), 100);
      }
    }
    
    let roleName = r === 'PERSONNEL' ? 'หัวหน้างานบุคคล' : r === 'DEPUTY' ? 'รองผู้อำนวยการ' : r === 'DIRECTOR' ? 'ผู้อำนวยการ' : 'แอดมิน';
    if (document.getElementById('roleLabel')) document.getElementById('roleLabel').innerText = roleName;
    if (document.getElementById('mobileRoleLabel')) document.getElementById('mobileRoleLabel').innerText = roleName;
    
    document.getElementById('nav-admin-data').style.display = (r === 'ADMIN') ? 'block' : 'none';
    document.getElementById('nav-personnel-report').style.display = 'block';
    document.getElementById('nav-pending').style.display = 'block';
    document.getElementById('nav-stats').style.display = 'block';
    document.getElementById('btnPrintStats').style.display = 'block';
    
    if(r === 'ADMIN') {
      new bootstrap.Tab(document.getElementById('admin-data-tab')).show(); 
      loadAdminData();
    } else {
      new bootstrap.Tab(document.getElementById('pending-tab')).show(); 
      loadPending();
    }
  };

  function logout() {
    const targetUrl = "./dashboard.html";
    const a = document.createElement('a');
    a.href = targetUrl;
    a.target = '_top';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      try { window.top.location.href = targetUrl; } catch(e) { window.open(targetUrl, "_top"); }
    }, 150);
  }

  /* ระบบ Toast Notification สไลด์จากขวา พร้อม Progress Bar นับเวลาถอยหลัง */
  function showToast(message, type = 'info', title = '', duration = 3500) {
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

  function loadPending() {
    const tbody = document.getElementById('pendingBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted"><div class="spinner-border text-primary spinner-border-sm mb-2"></div><br>โหลดข้อมูล...</td></tr>';
    google.script.run.withFailureHandler(err => { tbody.innerHTML = `<tr><td colspan="5" class="text-center py-5 text-danger fw-bold">Error: ${err.message}</td></tr>`; })
      .withSuccessHandler(function(data) {
      if (!data || data.length === 0) { tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted fw-bold">ไม่มีรายการค้างพิจารณา</td></tr>'; return; }
      let h = '';
      data.forEach(d => {
        let lateBadge = d.hasLateAttachment ? `<span class="badge bg-danger rounded-pill px-2 py-1 ms-2" style="font-size:11px;"><span class="circle-icon-sm bg-white blink-icon me-1"></span>มีเอกสารย้อนหลัง</span>` : '';
        h += `<tr>
          <td><b style="color: var(--primary-color); font-size:15px;">${d.name || '-'}</b>${lateBadge}<br><span class="text-muted" style="font-size:13px;">${d.position || '-'}</span></td>
          <td>${getTypeBadge(d.type || '-')}</td>
          <td class="fw-bold" style="font-size:14px; color:var(--text-main);">${d.dates || '-'}</td>
          <td class="text-muted" style="font-size:14px;">${d.reason || '-'}</td>
          <td class="text-center">
            <button class="btn-premium btn-premium-primary btn-premium-sm px-4" onclick="openAppModal('${d.rowIndex}')">ตรวจสอบ</button>
          </td>
        </tr>`;
      });
      tbody.innerHTML = h;
    }).getLeaveRequests(currentRole);
  }

  function loadStats() {
    const tbody = document.getElementById('statsBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted"><div class="spinner-border text-primary spinner-border-sm mb-2"></div><br>โหลดข้อมูล...</td></tr>';
    google.script.run.withFailureHandler(err => { tbody.innerHTML = `<tr><td colspan="5" class="text-center py-5 text-danger fw-bold">Error: ${err.message}</td></tr>`; })
      .withSuccessHandler(function(data) {
      if (!data || data.length === 0) { tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted">ไม่มีข้อมูลสถิติ</td></tr>'; return; }
      let h = '';
      data.forEach(s => {
        h += `<tr class="text-center">
          <td class="text-start"><b style="color: var(--primary-color); font-size:15px;">${s.name}</b><br><span class="text-muted" style="font-size:13px;">${s.position}</span></td>
          <td class="fw-bold fs-6 text-muted">${s.personal}</td><td class="fw-bold fs-6 text-muted">${s.sick}</td><td class="fw-bold fs-6 text-muted">${s.training}</td>
          <td class="fw-bold fs-5" style="color: var(--accent-color);">${s.total}</td>
        </tr>`;
      });
      tbody.innerHTML = h;
    }).getLeaveStatistics();
  }

  let currentPdfUrl = '';
  let currentPdfBase64 = '';
  let pdfModalObj = null;
  let attachModalObj = null;

  function renderPdfBase64(b64Data) {
    const loading = document.getElementById('pdfViewerLoading');
    const container = document.getElementById('pdfViewerContainer');
    container.innerHTML = '';
    if (loading) loading.style.display = 'block';

    try {
      const raw = atob(b64Data);
      const uint8 = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) uint8[i] = raw.charCodeAt(i);

      if (window.pdfjsLib && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https:/' + '/cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }

      pdfjsLib.getDocument({ data: uint8 }).promise.then(function(pdfDoc) {
        if (loading) loading.style.display = 'none';

        var renderPage = function(pageNum) {
          if (pageNum > pdfDoc.numPages) return;
          pdfDoc.getPage(pageNum).then(function(page) {
            var defaultViewport = page.getViewport({ scale: 1.0 });
            var desiredWidth = Math.min(800, window.innerWidth - 80);
            var scale = desiredWidth / defaultViewport.width;
            var viewport = page.getViewport({ scale: Math.max(scale, 1.3) });

            var canvas = document.createElement('canvas');
            canvas.className = 'pdf-page-canvas mb-3';
            canvas.style.maxWidth = '100%';
            canvas.style.height = 'auto';
            canvas.style.boxShadow = '0 6px 16px rgba(0,0,0,0.3)';
            canvas.style.borderRadius = '4px';
            canvas.style.background = '#ffffff';

            canvas.width = viewport.width;
            canvas.height = viewport.height;
            container.appendChild(canvas);

            var ctx = canvas.getContext('2d');
            page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function() {
              renderPage(pageNum + 1);
            });
          });
        };
        renderPage(1);
      }).catch(function(err) {
        if (loading) loading.style.display = 'none';
        container.innerHTML = '<div class="text-white text-center py-5">เกิดข้อผิดพลาดในการโหลด PDF: ' + err.message + '</div>';
      });
    } catch(e) {
      if (loading) loading.style.display = 'none';
      container.innerHTML = '<div class="text-white text-center py-5">ข้อมูลเอกสารไม่ถูกต้อง</div>';
    }
  }

  function openPdfViewer(pdfDataOrUrl, title = 'เอกสาร PDF') {
    if (!pdfModalObj) {
      pdfModalObj = new bootstrap.Modal(document.getElementById('pdfViewerModal'));
    }
    document.getElementById('pdfViewerTitle').innerText = title;
    const loading = document.getElementById('pdfViewerLoading');
    if (loading) loading.style.display = 'block';
    const container = document.getElementById('pdfViewerContainer');
    container.innerHTML = '';
    pdfModalObj.show();

    if (pdfDataOrUrl && typeof pdfDataOrUrl === 'object' && pdfDataOrUrl.base64) {
      currentPdfUrl = pdfDataOrUrl.url || '';
      currentPdfBase64 = pdfDataOrUrl.base64;
      renderPdfBase64(currentPdfBase64);
    } else if (typeof pdfDataOrUrl === 'string' && pdfDataOrUrl.length > 500 && !pdfDataOrUrl.startsWith('http')) {
      currentPdfUrl = '';
      currentPdfBase64 = pdfDataOrUrl;
      renderPdfBase64(currentPdfBase64);
    } else if (typeof pdfDataOrUrl === 'string' && pdfDataOrUrl.startsWith('http')) {
      currentPdfUrl = pdfDataOrUrl;
      google.script.run
        .withSuccessHandler(function(res) {
          if (res && res.base64) {
            currentPdfBase64 = res.base64;
            renderPdfBase64(res.base64);
          } else {
            if (loading) loading.style.display = 'none';
            container.innerHTML = '<div class="text-white text-center py-5">ไม่สามารถแปลงเอกสารได้</div>';
          }
        })
        .withFailureHandler(function(err) {
          if (loading) loading.style.display = 'none';
          container.innerHTML = '<div class="text-white text-center py-5">เกิดข้อผิดพลาด: ' + err.message + '</div>';
        })
        .getPdfBase64(pdfDataOrUrl);
    }
  }

  function printCurrentPdf() {
    const container = document.getElementById('pdfViewerContainer');
    const canvases = container.querySelectorAll('canvas');
    if (!canvases || canvases.length === 0) {
      showToast('กรุณารอเอกสารโหลดให้เสร็จก่อนพิมพ์', 'warning', 'แจ้งเตือน');
      return;
    }

    const printWin = window.open('', '_blank');
    if (!printWin) {
      window.print();
      return;
    }

    let printHtml = '<!DOCTYPE html><html><head><title>' + (document.getElementById('pdfViewerTitle').innerText || 'พิมพ์เอกสาร') + '</title>' +
      '<style>' +
      '@page { size: A4 portrait; margin: 8mm; }' +
      '* { box-sizing: border-box; }' +
      'html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; width: 100%; height: 100%; }' +
      '.page-box { width: 100vw; height: 100vh; margin: 0 !important; padding: 0 !important; display: flex; justify-content: center; align-items: center; overflow: hidden; page-break-inside: avoid; break-inside: avoid; }' +
      '.page-box:not(:last-of-type) { page-break-after: always; break-after: page; }' +
      '.page-box:last-of-type { page-break-after: auto; break-after: auto; }' +
      '.page-box img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block; margin: auto; }' +
      '</style></head><body>';

    canvases.forEach(function(c) {
      printHtml += '<div class="page-box"><img src="' + c.toDataURL('image/png') + '"></div>';
    });

    printHtml += '<scr' + 'ipt>window.onload = function() { setTimeout(function() { window.print(); window.onafterprint = function() { window.close(); }; }, 300); };</scr' + 'ipt></body></html>';

    printWin.document.open();
    printWin.document.write(printHtml);
    printWin.document.close();
  }

  function openCurrentPdfNewTab() {
    if (currentPdfUrl) {
      let targetUrl = currentPdfUrl;
      const driveMatch = currentPdfUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || currentPdfUrl.match(/id=([a-zA-Z0-9_-]+)/);
      if (driveMatch && driveMatch[1]) {
        targetUrl = 'https:/' + '/drive.google.com/file/d/' + driveMatch[1] + '/view';
      }
      window.open(targetUrl, '_blank');
    }
  }

  let adminDataList = [];
  function viewAdminAttachmentByIndex(idx) {
    if (adminDataList && adminDataList[idx]) {
      const d = adminDataList[idx];
      viewAdminAttachment(d.id, d.name, d.attachment);
    }
  }

  function viewAdminAttachment(id, name, attachmentStr) {
    if (!attachModalObj) {
      attachModalObj = new bootstrap.Modal(document.getElementById('attachmentViewerModal'));
    }
    document.getElementById('attachmentViewerTitle').innerText = `เอกสารแนบ - ${name} (ID: ${id})`;
    const body = document.getElementById('attachmentViewerBody');
    body.innerHTML = '';
    
    if (!attachmentStr) {
      body.innerHTML = '<div class="text-muted py-4">ไม่พบเอกสารแนบในระบบ</div>';
      attachModalObj.show();
      return;
    }
    
    const urls = attachmentStr.split(',').map(u => u.trim()).filter(Boolean);
    let html = '';
    urls.forEach((url, idx) => {
      let previewUrl = url;
      const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        previewUrl = 'https:/' + '/drive.google.com/uc?export=view&id=' + match[1];
      }
      html += `
        <div class="mb-3 p-3 border rounded-3 text-center" style="background: rgba(248, 250, 252, 0.8);">
          <div class="d-flex justify-content-between align-items-center mb-2 px-2">
            <span class="fw-bold text-muted small"><i class="fa-solid fa-image me-1"></i>เอกสารแนบที่ ${idx + 1}</span>
            <a href="${url}" target="_blank" class="btn-premium btn-premium-sm" style="font-size:11px; padding: 4px 12px;">
              <i class="fa-solid fa-up-right-from-square me-1"></i> เปิดไฟล์ต้นฉบับ
            </a>
          </div>
          <img src="${previewUrl}" class="img-fluid rounded shadow-sm" style="max-height: 500px; width: auto; object-fit: contain;" alt="Attachment ${idx+1}" onerror="this.onerror=null; this.src='${url}';">
        </div>
      `;
    });
    body.innerHTML = html;
    attachModalObj.show();
  }

  function printStatsPDF(btnElem) {
    var originalText = btnElem.innerHTML;
    btnElem.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> กำลังสร้างรายงาน...'; 
    btnElem.disabled = true;

    google.script.run
      .withSuccessHandler(function(url) {
        btnElem.innerHTML = originalText; 
        btnElem.disabled = false;
        showToast("สร้างรายงานสรุปสถิติ PDF เรียบร้อย", "success", "สำเร็จ");
        openPdfViewer(url, "รายงานสรุปสถิติการลางาน (A4)");
      })
      .withFailureHandler(function(err) { 
        showToast("ไม่สามารถสร้าง PDF ได้: " + err.message, "error", "เกิดข้อผิดพลาด"); 
        btnElem.innerHTML = originalText; 
        btnElem.disabled = false;
      })
      .generateStatisticsPDF();
  }

  function loadPersonnelReports() {
    const tbody = document.getElementById('reportPersonnelBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted"><div class="spinner-border text-primary spinner-border-sm mb-2"></div><br>โหลดข้อมูล...</td></tr>';
    google.script.run.withFailureHandler(err => { tbody.innerHTML = `<tr><td colspan="5" class="text-center py-5 text-danger fw-bold">Error: ${err.message}</td></tr>`; })
      .withSuccessHandler(function(data) {
      if (!data || data.length === 0) { tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted">ไม่มีเอกสาร</td></tr>'; return; }
      let h = '';
      data.forEach(d => {
        let lateBadge = d.hasLateAttachment ? `<br><span class="badge bg-danger rounded-pill px-2 py-1 mt-1" style="font-size: 11px;"><span class="circle-icon-sm bg-white blink-icon me-1"></span>มีเอกสารเพิ่ม</span>` : '';
        h += `<tr><td><b style="color: var(--primary-color); font-size:15px;">${d.name}</b></td>
          <td>${getTypeBadge(d.type)}</td><td class="fw-bold text-muted" style="font-size:14px;">${d.dates}</td>
          <td>${getStatusBadge(d.finalStatus)}${lateBadge}</td>
          <td class="text-center"><button class="btn-premium btn-premium-primary btn-premium-sm px-4" onclick="printDoc(${d.rowIndex}, this)">เปิดเอกสาร</button></td>
        </tr>`;
      });
      tbody.innerHTML = h;
    }).getApprovedRequestsForPersonnel(currentRole);
  }

  function printDoc(rowIndex, btnElem) {
    var originalText = btnElem.innerHTML;
    btnElem.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> กำลังโหลด...'; 
    btnElem.disabled = true;
    
    google.script.run
      .withSuccessHandler(function(url) {
        btnElem.innerHTML = originalText; 
        btnElem.disabled = false; 
        showToast("เปิดเอกสาร PDF เรียบร้อยแล้ว", "success", "สำเร็จ");
        openPdfViewer(url, "แบบฟอร์มใบคำขอลางาน (A4)");
      })
      .withFailureHandler(function(err) {
        showToast("เกิดข้อผิดพลาดในการสร้างเอกสาร: " + err.message, "error", "สร้าง PDF ล้มเหลว");
        btnElem.innerHTML = originalText; 
        btnElem.disabled = false;
      })
      .generateLeaveDocument(rowIndex);
  }

  function loadAdminData() {
    const tbody = document.getElementById('adminDataBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted"><div class="spinner-border text-primary spinner-border-sm mb-2"></div><br>โหลดข้อมูล...</td></tr>';
    google.script.run.withFailureHandler(err => { tbody.innerHTML = `<tr><td colspan="5" class="text-center py-5 text-danger fw-bold">Error: ${err.message}</td></tr>`; })
      .withSuccessHandler(function(data) {
      if (!data || data.length === 0) { tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted fw-bold">ไม่มีข้อมูลในระบบ</td></tr>'; return; }
      adminDataList = data;
      let h = '';
      data.forEach((d, idx) => {
        let attachBtn = '';
        if (d.attachment || d.hasLateAttachment) {
          let isLate = d.hasLateAttachment;
          attachBtn = `<button type="button" class="btn-premium btn-premium-sm ms-2 py-1 px-2 text-decoration-none" style="font-size: 11px; ${isLate ? 'border-color: rgba(239, 68, 68, 0.4); color: #dc2626;' : ''}" onclick="viewAdminAttachmentByIndex(${idx})">
            <i class="fa-solid fa-paperclip me-1"></i>${isLate ? '<span class="circle-icon-sm bg-danger blink-icon me-1"></span>ย้อนหลัง' : 'ดูไฟล์แนบ'}
          </button>`;
        }
        let dateDisplay = (d.dates && d.dates !== '-') ? d.dates : (d.date || '-');
        let submitSub = d.submitDate ? `<br><small class="text-muted" style="font-size:11px;"><i class="fa-regular fa-clock me-1"></i>ยื่นเมื่อ: ${d.submitDate}</small>` : '';
        h += `<tr><td><b style="color: var(--primary-color); font-size:14px;">${d.name}</b><br><span class="text-muted" style="font-size:12px;">ID: ${d.id}</span></td>
          <td>${getTypeBadge(d.type)}${attachBtn}</td>
          <td class="fw-bold text-muted" style="font-size:13px;">${dateDisplay}${submitSub}</td>
          <td>${getStatusBadge(d.finalStatus)}</td>
          <td class="text-center"><button class="btn-premium btn-premium-danger btn-premium-sm px-3" onclick="deleteData('${d.id}')">ลบ</button></td>
        </tr>`;
      });
      tbody.innerHTML = h;
    }).getAllLeaveRequestsForAdmin();
  }

  function deleteData(id) { 
    showConfirmModal({
      title: "ยืนยันการลบข้อมูล",
      message: "ต้องการลบข้อมูลใบลาฉบับนี้หรือไม่?\n(เอกสารแนบและไฟล์ PDF ใน Drive จะถูกย้ายลงถังขยะอัตโนมัติ)",
      iconType: "danger",
      confirmText: "ยืนยันลบข้อมูล",
      cancelText: "ยกเลิก",
      onConfirm: () => {
        google.script.run
          .withSuccessHandler(() => {
            showToast("ลบข้อมูลสำเร็จเรียบร้อยแล้ว", "success", "ลบสำเร็จ");
            loadAdminData();
          })
          .withFailureHandler((err) => {
            showToast("เกิดข้อผิดพลาด: " + err.message, "error", "ลบล้มเหลว");
          })
          .deleteLeaveRequestById(id);
      }
    });
  }

  function deleteAllData(btn) { 
    showConfirmModal({
      title: "คำเตือน: ลบข้อมูลทั้งหมด",
      message: "ข้อมูลใบลาทั้งหมดรวมถึงเอกสารแนบและไฟล์ PDF จะถูกลบทิ้งลงถังขยะ\nคุณแน่ใจหรือไม่ที่จะดำเนินการ?",
      iconType: "danger",
      confirmText: "ยืนยันลบทั้งหมด",
      cancelText: "ยกเลิก",
      onConfirm: () => {
        var originalText = btn.innerText; 
        btn.innerText = "กำลังดำเนินการ..."; 
        btn.disabled = true;
        google.script.run
          .withSuccessHandler((r) => { 
            showToast(r, "success", "ลบทั้งหมดสำเร็จ"); 
            btn.innerText = originalText; 
            btn.disabled = false;
            loadAdminData(); 
          })
          .withFailureHandler((err) => { 
            showToast("Error: " + err.message, "error", "ข้อผิดพลาด"); 
            btn.innerText = originalText; 
            btn.disabled = false;
          })
          .deleteLeaveRequestById('ALL'); 
      }
    });
  }

  function deleteStatsPDFs(btn) {
    showConfirmModal({
      title: "ยืนยันลบไฟล์ PDF สถิติ",
      message: "ต้องการย้ายไฟล์ \"รายงานสรุปสถิติ PDF\" ที่เคยพิมพ์ไว้ทั้งหมดลงถังขยะหรือไม่?",
      iconType: "warning",
      confirmText: "ยืนยันการลบ",
      cancelText: "ยกเลิก",
      onConfirm: () => {
        var originalText = btn.innerText; 
        btn.innerText = "กำลังลบ..."; btn.disabled = true;
        google.script.run
          .withSuccessHandler(function(res) {
            showToast(res, "success", "สำเร็จ"); 
            btn.innerText = originalText; 
            btn.disabled = false;
          })
          .withFailureHandler(function(err) {
            showToast("Error: " + err.message, "error", "ข้อผิดพลาด"); 
            btn.innerText = originalText; 
            btn.disabled = false;
          })
          .deleteStatsPDFs();
      }
    });
  }

  const modalCanvas = document.getElementById('approverSig');
  const mctx = modalCanvas.getContext('2d');
  let mdrawing = false;
  modalCanvas.width = 440; modalCanvas.height = 140;
  mctx.strokeStyle = "#0000FF"; mctx.lineWidth = 3; mctx.lineCap = "round";
  
  const getMPos = (e) => { 
    const rect = modalCanvas.getBoundingClientRect();
    return { x: ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left) * (modalCanvas.width / rect.width), 
             y: ((e.touches ? e.touches[0].clientY : e.clientY) - rect.top) * (modalCanvas.height / rect.height) };
  };
  
  modalCanvas.addEventListener('mousedown', (e) => { mdrawing = true; mctx.beginPath(); const p = getMPos(e); mctx.moveTo(p.x, p.y); });
  modalCanvas.addEventListener('mousemove', (e) => { if(!mdrawing) return; const p = getMPos(e); mctx.lineTo(p.x, p.y); mctx.stroke(); e.preventDefault(); });
  modalCanvas.addEventListener('mouseup', () => mdrawing = false);
  modalCanvas.addEventListener('mouseout', () => mdrawing = false);
  modalCanvas.addEventListener('touchstart', (e) => { mdrawing = true; mctx.beginPath(); const p = getMPos(e); mctx.moveTo(p.x, p.y); e.preventDefault(); });
  modalCanvas.addEventListener('touchmove', (e) => { if(!mdrawing) return; const p = getMPos(e); mctx.lineTo(p.x, p.y); mctx.stroke(); e.preventDefault(); });
  modalCanvas.addEventListener('touchend', () => mdrawing = false);
  function clearSig() { mctx.clearRect(0, 0, modalCanvas.width, modalCanvas.height); }

  function openAppModal(idx) { document.getElementById('modalRow').value = idx; document.getElementById('appComment').value = ""; clearSig(); modalObj.show(); }

  function submitDecision(act) {
    const sig = modalCanvas.toDataURL();
    if(act === 'APPROVE' && sig.length < 3000) { 
      showToast("กรุณาลงลายมือชื่อก่อนทำรายการ", "warning", "ตรวจสอบลายเซ็น"); 
      return; 
    }
    const row = document.getElementById('modalRow').value;
    const comm = document.getElementById('appComment').value;
    if(act === 'REJECT' && comm.trim() === "") { 
      showToast("กรุณาระบุเหตุผลการไม่อนุมัติ", "warning", "โปรดระบุเหตุผล"); 
      return; 
    }
    
    document.getElementById('btnOk').innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> กำลังบันทึก...'; 
    document.getElementById('btnOk').disabled = true;
    
    google.script.run
      .withSuccessHandler(function() {
        modalObj.hide(); 
        document.getElementById('btnOk').innerHTML = 'อนุมัติเอกสาร'; 
        document.getElementById('btnOk').disabled = false; 
        showToast(act === 'APPROVE' ? "อนุมัติคำขอสำเร็จเรียบร้อย" : "บันทึกการไม่อนุมัติเรียบร้อยแล้ว", "success", "บันทึกสำเร็จ");
        loadPending();
      })
      .withFailureHandler(function(err) {
        document.getElementById('btnOk').innerHTML = 'อนุมัติเอกสาร'; 
        document.getElementById('btnOk').disabled = false; 
        showToast("เกิดข้อผิดพลาด: " + err.message, "error", "บันทึกล้มเหลว");
      })
      .processApproval(row, currentRole, act, comm, sig);
  }
  
  function toggleAdminPasswordVisibility() {
    const input = document.getElementById('adminPasswordInput');
    const icon = document.getElementById('adminPasswordEyeIcon');
    if (input.type === 'password') {
      input.type = 'text';
      icon.className = 'fa-solid fa-eye-slash';
    } else {
      input.type = 'password';
      icon.className = 'fa-solid fa-eye';
    }
  }

  function submitAdminLogin() {
    let pwd = document.getElementById('adminPasswordInput').value;
    if (!pwd) {
      showToast("กรุณากรอกรหัสผ่านผู้ดูแลระบบ", "warning", "แจ้งเตือน");
      document.getElementById('adminPasswordInput').focus();
      return;
    }
    
    const btn = document.getElementById('adminLoginBtn');
    const origText = btn ? btn.innerHTML : '<i class="fa-solid fa-arrow-right-to-bracket me-2"></i>เข้าสู่ระบบ';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>กำลังตรวจสอบ...';
    }
    
    google.script.run
      .withSuccessHandler(function(isValid) {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = origText;
        }
        if (isValid) {
          document.getElementById('adminLoginOverlay').style.display = 'none';
          document.getElementById('dashboardSection').style.display = 'block';
          document.getElementById('nav-pending').style.display = 'block';
          document.getElementById('nav-stats').style.display = 'block';
          document.getElementById('nav-personnel-report').style.display = 'block';
          document.getElementById('nav-admin-data').style.display = 'block';
          new bootstrap.Tab(document.getElementById('admin-data-tab')).show();
          loadAdminData();
          showToast("เข้าสู่ระบบแอดมินสำเร็จ", "success", "ยินดีต้อนรับ");
        } else {
          showToast("รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง", "error", "เข้าสู่ระบบไม่สำเร็จ");
          document.getElementById('adminPasswordInput').value = '';
          document.getElementById('adminPasswordInput').focus();
        }
      })
      .withFailureHandler(function(err) {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = origText;
        }
        showToast("เกิดข้อผิดพลาด: " + err.message, "error", "ตรวจสอบไม่สำเร็จ");
      })
      .verifyAdminPassword(pwd.trim());
  }
  
  function changeAdminPassword() {
    let newPwd = prompt("กรุณาใส่รหัสผ่านใหม่ที่ต้องการ:");
    if (!newPwd || newPwd.trim() === "") return;
    if (newPwd.length < 4) {
      showToast("รหัสผ่านต้องมีความยาวอย่างน้อย 4 ตัวอักษร", "warning", "รหัสผ่านสั้นเกินไป");
      return;
    }
    google.script.run.withSuccessHandler(function(res) {
      showToast(res, "success", "สำเร็จ");
      setTimeout(() => (window.location.href = "./dashboard.html?page=dashboard&role=ADMIN"), 1500);
    }).updateAdminPassword(newPwd.trim());
  }
