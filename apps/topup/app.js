/**
 * @fileoverview Frontend Client Application Controller for School Smart Wallet & Mifare 1K.
 */

// Global State
const AppState = {
  currentTab: 'dashboard',
  scannedAccount: null,
  transferSource: null,
  transferTarget: null,
  activeQrRequestId: null,
  qrPollTimer: null,
  liveTxTimer: null,
  rfidBuffer: '',
  lastKeyTime: 0,
  checkResetTimer: null,
  checkCountdownInterval: null
};

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  try {
    const cachedDir = localStorage.getItem('SCHOOL_WALLET_DIR');
    if (cachedDir) window.LocalAccountDirectory = JSON.parse(cachedDir);
  } catch (e) {}

  if (window.lucide) {
    lucide.createIcons();
  }
  setupRFIDGlobalListener();
  initWebNFC();
  setupAutoFocusLock();
  loadDashboardData();
  startLiveTxPoller();
  updateStaffAuthUI();
});

/* ==========================================================================
   AUTO-FOCUS LOCK MANAGER
   ========================================================================== */
function maintainScannerFocus() {
  if (document.querySelector('.swal2-container')) return; // Do not interrupt modals

  if (AppState.currentTab === 'check') {
    const input = document.getElementById('checkCardInput');
    if (input && document.activeElement !== input) {
      input.focus();
    }
  } else if (AppState.currentTab === 'topup') {
    const formState = document.getElementById('topupFormState');
    if (formState && formState.style.display !== 'none') {
      const input = document.getElementById('topupAmountInput');
      if (input && document.activeElement !== input) {
        input.focus();
      }
    }
  } else if (AppState.currentTab === 'topup-qr') {
    const input = document.getElementById('qrTopUpCardInput');
    const qrAmount = document.getElementById('qrAmountInput');
    if (input && (!qrAmount || !qrAmount.matches(':focus')) && document.activeElement !== input) {
      input.focus();
    }
  }
}

function setupAutoFocusLock() {
  // Whenever user clicks anywhere on the page (outside other inputs/buttons), lock focus back to scan box
  document.addEventListener('click', (e) => {
    const interactive = e.target.closest('button, a, select, textarea, input:not(.ui-rfid-input-field), .swal2-popup');
    if (!interactive) {
      setTimeout(maintainScannerFocus, 50);
    }
  });

  // When window/tab gains focus, lock focus back
  window.addEventListener('focus', () => {
    setTimeout(maintainScannerFocus, 100);
  });
}

/* ==========================================================================
   RFID / NFC MIFARE 1K HARDWARE LISTENER (13.56 MHz)
   ========================================================================== */
function setupRFIDGlobalListener() {
  document.addEventListener('keydown', (e) => {
    // If modal is open, ignore global listener
    if (document.querySelector('.swal2-container')) return;

    const targetTag = e.target ? (e.target.tagName || '').toLowerCase() : '';
    const isEditingInput = (targetTag === 'input' || targetTag === 'textarea') && !e.target.classList.contains('ui-rfid-input-field');

    const currentTime = Date.now();
    const timeDiff = currentTime - AppState.lastKeyTime;
    AppState.lastKeyTime = currentTime;

    // Reset buffer if delay between keystrokes exceeds 80ms (manual typing vs fast RFID scanner)
    if (timeDiff > 80 && AppState.rfidBuffer.length > 0) {
      AppState.rfidBuffer = '';
    }

    if (e.key === 'Enter') {
      if (isEditingInput && AppState.rfidBuffer.length < 8) {
        AppState.rfidBuffer = '';
        return; // Allow native input Enter behavior (e.g. submit topup)
      }
      if (AppState.rfidBuffer.length >= 4) {
        e.preventDefault();
        const scannedUID = AppState.rfidBuffer.trim();
        AppState.rfidBuffer = '';
        handleCardScanned(scannedUID);
      }
    } else if (e.key.length === 1) {
      AppState.rfidBuffer += e.key;
    }
  });
}

async function initWebNFC() {
  if ('NDEFReader' in window) {
    try {
      const ndef = new NDEFReader();
      await ndef.scan();
      const statusBadge = document.getElementById('rfidStatusText');
      if (statusBadge) statusBadge.innerText = 'Web NFC & USB Active';
      
      ndef.addEventListener('reading', ({ serialNumber }) => {
        if (serialNumber) {
          const hexUID = serialNumber.replace(/:/g, '').toUpperCase();
          handleCardScanned(hexUID);
        }
      });
    } catch (err) {
      console.log('Web NFC not initialized:', err);
    }
  }
}

function handleCardScanned(cardUID) {
  playBeep();

  switch (AppState.currentTab) {
    case 'dashboard':
    case 'check':
      const checkInput = document.getElementById('checkCardInput');
      if (checkInput) checkInput.value = cardUID;
      executeCheckBalance(cardUID);
      if (AppState.currentTab === 'dashboard') switchTab('check');
      break;

    case 'transfer':
      handleTransferCardTap(cardUID);
      break;

    case 'topup-qr':
      const qrInput = document.getElementById('qrTopUpCardInput');
      if (qrInput) qrInput.value = cardUID;
      loadAccountForQRTopUp(cardUID);
      break;

    case 'topup':
      if (!isStaffLoggedIn()) {
        showAutoDismissError('กรุณาเข้าสู่ระบบ', 'กรุณาลงชื่อเข้าใช้เจ้าหน้าที่การเงินก่อนแตะบัตรเติมเงินสด', 2500);
        const uInput = document.getElementById('cashierUsernameInput');
        if (uInput) uInput.focus();
        break;
      }
      loadAccountForCashTopUp(cardUID);
      break;
  }
}

function playBeep(freq = 1200) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.1;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch (e) {}
}

/* ==========================================================================
   TAB NAVIGATION
   ========================================================================== */
function switchTab(tabId) {
  AppState.currentTab = tabId;

  // Clear QR poll timer if navigating away
  if (AppState.qrPollTimer) {
    clearInterval(AppState.qrPollTimer);
    AppState.qrPollTimer = null;
  }

  // Update top home button state
  const homeBtn = document.getElementById('topHomeBtn');
  if (homeBtn) {
    if (tabId === 'dashboard') {
      homeBtn.classList.add('active');
    } else {
      homeBtn.classList.remove('active');
    }
  }

  // Switch active tab view
  document.querySelectorAll('#school-app-root .ui-tab-content').forEach(el => {
    el.classList.remove('active');
  });
  const targetTab = document.getElementById(`tab-${tabId}`);
  if (targetTab) targetTab.classList.add('active');

  // Scroll to top smoothly
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (tabId === 'dashboard') {
    loadDashboardData();
  } else if (tabId === 'topup') {
    updateStaffAuthUI();
  }

  if (window.lucide) lucide.createIcons();
  setTimeout(maintainScannerFocus, 100);
}

/* ==========================================================================
   DASHBOARD & DATA RPC
   ========================================================================== */
function loadDashboardData() {
  google.script.run
    .withSuccessHandler((res) => {
      if (res && res.success && res.data) {
        const d = res.data;
        if (d.clientDirectory && Object.keys(d.clientDirectory).length > 0) {
          window.LocalAccountDirectory = d.clientDirectory;
          try {
            localStorage.setItem('SCHOOL_WALLET_DIR', JSON.stringify(d.clientDirectory));
          } catch (e) {}
        }

        if (document.getElementById('statStudentCount')) {
          document.getElementById('statStudentCount').innerText = d.totalCards || d.totalStudents || 0;
        }
        if (document.getElementById('statTotalBalance')) {
          document.getElementById('statTotalBalance').innerText = '฿' + Number(d.totalCirculatingBalance || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 });
        }
        if (document.getElementById('statTotalTxCount')) {
          document.getElementById('statTotalTxCount').innerText = d.totalTransactions || d.todayTxCount || 0;
        }

        renderDashboardTransactions(d.recentTransactions || []);
      } else {
        renderDashboardTransactions([]);
      }
    })
    .withFailureHandler((err) => {
      console.warn('Dashboard load fallback:', err);
      renderDashboardTransactions([]);
    })
    .apiGetInitialData();
}

function startLiveTxPoller() {
  if (AppState.liveTxTimer) clearInterval(AppState.liveTxTimer);

  AppState.liveTxTimer = setInterval(() => {
    // Only poll when visible AND actively on the dashboard
    if (document.visibilityState === 'visible' && AppState.currentTab === 'dashboard') {
      google.script.run
        .withSuccessHandler((res) => {
          if (res && res.success && res.data) {
            renderDashboardTransactions(res.data.recentTransactions || []);
            if (document.getElementById('statTotalTxCount')) {
              document.getElementById('statTotalTxCount').innerText = res.data.totalCount || 0;
            }
          }
        })
        .withFailureHandler(() => {})
        .apiGetLiveTransactions(15);
    }
  }, 10000);
}

function renderDashboardTransactions(transactions) {
  const container = document.getElementById('recentTxTableBody');
  if (!container) return;

  if (!transactions || transactions.length === 0) {
    container.innerHTML = `<tr><td colspan="7" class="ui-empty-state">ไม่มีรายการธุรกรรมในระบบขณะนี้</td></tr>`;
    return;
  }

  const rows = transactions.map(t => {
    const timeStr = t.DateTime || t.dateTime || (t.Timestamp ? new Date(t.Timestamp).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '-');
    const txId = t.TxId || t.txId || t.TxID || '-';
    
    let typeBadge = `<span class="ui-badge ui-badge-primary">${t.TxType || 'ธุรกรรม'}</span>`;
    const txTypeStr = String(t.TxType || t.txType || '');
    if (txTypeStr.includes('เติมเงิน') || txTypeStr.includes('TOPUP')) {
      typeBadge = `<span class="ui-badge ui-badge-success" style="background:#e0f2fe; color:#0284c7; font-weight:600;"> เติมเงิน QR</span>`;
    } else if (txTypeStr.includes('โอนเงิน (ออก)') || txTypeStr.includes('TRANSFER_OUT') || txTypeStr.includes('โอนเงินให้') || txTypeStr.includes('(ออก)')) {
      typeBadge = `<span class="ui-badge ui-badge-warning" style="background:#fffbeb; color:#d97706; font-weight:600;"> โอนเงินออก</span>`;
    } else if (txTypeStr.includes('รับโอน') || txTypeStr.includes('TRANSFER_IN') || txTypeStr.includes('รับโอนเงินจาก') || txTypeStr.includes('(เข้า)')) {
      typeBadge = `<span class="ui-badge ui-badge-success" style="background:#ecfdf5; color:#059669; font-weight:600;"> รับโอนเงิน</span>`;
    }

    const holder = t.HolderName || t.holderName || (t.TargetStudentId ? `รหัส ${t.TargetStudentId}` : (t.StudentId ? `รหัส ${t.StudentId}` : '-'));
    const stdId = t.StudentId || t.studentId || t.TargetStudentId || t.SourceStudentId || '-';
    const isDebit = txTypeStr.includes('ออก') || txTypeStr.includes('OUT');
    const amountVal = Number(t.Amount !== undefined ? t.Amount : (t.amount || 0));
    const balanceVal = Number(t.BalanceAfter !== undefined && t.BalanceAfter !== '' ? t.BalanceAfter : (t.balanceAfter || 0));

    return `
      <tr>
        <td style="font-size:0.85rem; color:#475569; white-space:nowrap;">${timeStr}</td>
        <td><strong style="font-family:monospace; color:#334155; font-size:0.88rem;">${txId}</strong></td>
        <td>${typeBadge}</td>
        <td>
          <div style="font-weight:600; color:#1e293b;">${holder}</div>
          <div style="font-size:0.78rem; color:#64748b;">รหัส: ${stdId}</div>
        </td>
        <td>
          <strong style="color: ${isDebit ? '#dc2626' : '#16a34a'}; font-size: 1rem;">
            ${isDebit ? '-' : '+'}฿${amountVal.toFixed(2)}
          </strong>
        </td>
        <td style="font-weight:700; color:#1e3a8a;">฿${balanceVal.toFixed(2)}</td>
        <td><span class="ui-badge ui-badge-success" style="font-size:0.75rem; padding:0.2rem 0.5rem;">สำเร็จ</span></td>
      </tr>
    `;
  }).join('');

  container.innerHTML = rows;
}

/* ==========================================================================
   AUTO-DISMISS ERROR ALERT HELPER (Auto-disappears in 2 seconds)
   ========================================================================== */
function showAutoDismissError(title, message, timerMs = 2000) {
  try {
    playBeep(400); // Alert sound
  } catch (e) {}

  Swal.fire({
    icon: 'error',
    title: title || 'ไม่พบข้อมูล',
    text: message || 'ไม่พบข้อมูลบัตรหรือรหัสในระบบ',
    timer: timerMs,
    timerProgressBar: true,
    showConfirmButton: false,
    didClose: () => {
      maintainScannerFocus();
    }
  });
}

/* ==========================================================================
   CHECK BALANCE WORKFLOW (Auto-dismiss in 3 seconds for continuous scanning)
   ========================================================================== */
function submitCheckBalance() {
  const input = document.getElementById('checkCardInput');
  const val = input ? input.value.trim() : '';
  if (!val) {
    showAutoDismissError('กรุณาแตะบัตร', 'นำบัตร Mifare 1K แตะที่เครื่องอ่าน', 2000);
    return;
  }
  executeCheckBalance(val);
}

function executeCheckBalance(identifier) {
  const inputField = document.getElementById('checkCardInput');
  if (inputField) inputField.disabled = true;

  const cleanId = String(identifier).trim().toUpperCase();
  const cleanStripped = cleanId.replace(/^0+/, '');

  // 1. INSTANT LOCAL DISPLAY (0.01s / 10ms)
  let hadLocal = false;
  if (window.LocalAccountDirectory) {
    const local = window.LocalAccountDirectory[cleanId] || window.LocalAccountDirectory[cleanStripped];
    if (local) {
      hadLocal = true;
      const localAccount = {
        cardUID: local.u || identifier,
        studentId: local.i || identifier,
        holderName: local.n,
        role: local.r || 'นักเรียน',
        classroom: local.c || '-',
        balance: local.b || 0
      };
      renderBalanceProfile(localAccount, []);
    }
  }

  // 2. BACKGROUND SERVER SYNC
  google.script.run
    .withSuccessHandler((res) => {
      if (inputField) inputField.disabled = false;
      if (res && res.success && res.data && res.data.account) {
        // Update local directory with latest server balance
        if (window.LocalAccountDirectory) {
          const acc = res.data.account;
          const uKey = String(acc.cardUID || '').toUpperCase();
          const iKey = String(acc.studentId || '').toUpperCase();
          if (window.LocalAccountDirectory[uKey]) window.LocalAccountDirectory[uKey].b = acc.balance;
          if (window.LocalAccountDirectory[iKey]) window.LocalAccountDirectory[iKey].b = acc.balance;
        }
        renderBalanceProfile(res.data.account, res.data.recentTransactions);
      } else {
        const cardHolder = document.getElementById('profileCardHolder');
        if (!cardHolder || cardHolder.style.display !== 'block' || !hadLocal) {
          showAutoDismissError('ไม่พบข้อมูล', (res && res.message) || `ไม่พบข้อมูลบัตรหรือรหัส: ${identifier}`, 2000);
        }
        if (inputField) {
          inputField.value = '';
          inputField.focus();
        }
      }
    })
    .withFailureHandler((err) => {
      if (inputField) inputField.disabled = false;
      const cardHolder = document.getElementById('profileCardHolder');
      if (!cardHolder || cardHolder.style.display !== 'block' || !hadLocal) {
        showAutoDismissError('เกิดข้อผิดพลาด', err.message, 2000);
      }
      if (inputField) inputField.focus();
    })
    .apiCheckBalance(identifier);
}

function renderBalanceProfile(account, history) {
  // Clear any existing active timer
  if (AppState.checkResetTimer) {
    clearTimeout(AppState.checkResetTimer);
    AppState.checkResetTimer = null;
  }
  if (AppState.checkCountdownInterval) {
    clearInterval(AppState.checkCountdownInterval);
    AppState.checkCountdownInterval = null;
  }

  // Play auditory feedback
  try {
    playBeep('success');
  } catch (e) {}

  const cardHolder = document.getElementById('profileCardHolder');
  cardHolder.style.opacity = '1';
  cardHolder.style.display = 'block';

  document.getElementById('profileHolderName').innerText = account.holderName;
  document.getElementById('profileRoleBadge').innerText = `${account.role} (${account.classroom})`;
  document.getElementById('profileStudentId').innerText = account.studentId;
  document.getElementById('profileCardUID').innerText = account.cardUID;
  document.getElementById('profileBalance').innerText = '฿' + Number(account.balance).toLocaleString('th-TH', { minimumFractionDigits: 2 });

  const historyContainer = document.getElementById('profileHistoryBody');
  const historyTitle = document.getElementById('profileHistoryTitle');
  if (!history || history.length === 0) {
    if (historyTitle) historyTitle.innerText = 'ประวัติธุรกรรมของบัตรนี้ (ยังไม่มีรายการ)';
    historyContainer.innerHTML = `<tr><td colspan="4" class="ui-empty-state">ยังไม่มีประวัติการทำธุรกรรมสำหรับบัตรนี้</td></tr>`;
  } else {
    if (historyTitle) historyTitle.innerText = `ประวัติธุรกรรมล่าสุดของบัตรนี้ (${history.length} รายการ)`;
    historyContainer.innerHTML = history.map(t => {
      const timeStr = t.DateTime || (t.Timestamp ? new Date(t.Timestamp).toLocaleDateString('th-TH') : '-');
      const isDebit = String(t.TxType || '').includes('ออก');
      return `
        <tr>
          <td style="font-size:0.85rem; color:#475569;">${timeStr}</td>
          <td><span class="ui-badge ui-badge-primary">${t.TxType}</span></td>
          <td style="font-weight:700; color: ${isDebit ? '#dc2626' : '#16a34a'};">${isDebit ? '-' : '+'}฿${Number(t.Amount).toFixed(2)}</td>
          <td>${t.Note || '-'}</td>
        </tr>
      `;
    }).join('');
  }

  // Animate 3.0s Progress Bar
  const progressBar = document.getElementById('checkTimerProgressBar');
  const countdownText = document.getElementById('checkCountdownText');
  if (progressBar) {
    progressBar.style.transition = 'none';
    progressBar.style.width = '100%';
    void progressBar.offsetWidth; // Force CSS reflow
    progressBar.style.transition = 'width 3s linear';
    progressBar.style.width = '0%';
  }

  let remainingMs = 3000;
  if (countdownText) countdownText.innerText = '3.0s';

  AppState.checkCountdownInterval = setInterval(() => {
    remainingMs -= 100;
    if (remainingMs <= 0) {
      clearInterval(AppState.checkCountdownInterval);
      AppState.checkCountdownInterval = null;
      if (countdownText) countdownText.innerText = '0.0s';
    } else {
      if (countdownText) countdownText.innerText = (remainingMs / 1000).toFixed(1) + 's';
    }
  }, 100);

  // Auto reset after 3 seconds
  AppState.checkResetTimer = setTimeout(() => {
    cardHolder.style.transition = 'opacity 0.3s ease';
    cardHolder.style.opacity = '0';
    setTimeout(() => {
      cardHolder.style.display = 'none';
      cardHolder.style.opacity = '1';
    }, 300);

    const input = document.getElementById('checkCardInput');
    if (input) {
      input.value = '';
      input.focus();
    }
  }, 3000);
}

/* ==========================================================================
   CARD-TO-CARD TRANSFER WORKFLOW
   ========================================================================== */
function handleTransferCardTap(cardUID) {
  if (!AppState.transferSource) {
    google.script.run
      .withSuccessHandler((res) => {
        if (res && res.success) {
          AppState.transferSource = res.data.account;
          document.getElementById('transferSourceBox').innerHTML = `
            <div style="font-weight: 700; color: #1e3a8a;">${res.data.account.holderName}</div>
            <div style="font-size:0.85rem; color:#64748b;">รหัส: ${res.data.account.studentId} | คงเหลือ: ฿${res.data.account.balance.toFixed(2)}</div>
          `;
          document.getElementById('transferStepGuide').innerText = 'ขั้นตอนที่ 2: แตะ "บัตรปลายทาง (ผู้รับโอน)"';
          Swal.fire({ icon: 'success', title: 'บันทึกบัตรผู้โอนแล้ว', text: `กรุณาแตะบัตรผู้รับโอน`, timer: 1500, showConfirmButton: false });
        } else {
          showAutoDismissError('ไม่พบข้อมูลผู้โอน', res.message || 'ไม่พบบัตรในระบบ', 2000);
        }
      })
      .apiCheckBalance(cardUID);
  } else if (!AppState.transferTarget) {
    if (AppState.transferSource.cardUID === cardUID || AppState.transferSource.studentId === cardUID) {
      showAutoDismissError('ไม่สามารถโอนได้', 'ไม่สามารถเลือกบัตรเดียวกันเป็นผู้รับโอนได้', 2000);
      return;
    }
    google.script.run
      .withSuccessHandler((res) => {
        if (res && res.success) {
          AppState.transferTarget = res.data.account;
          document.getElementById('transferTargetBox').innerHTML = `
            <div style="font-weight: 700; color: #16a34a;">${res.data.account.holderName}</div>
            <div style="font-size:0.85rem; color:#64748b;">รหัส: ${res.data.account.studentId} | คงเหลือ: ฿${res.data.account.balance.toFixed(2)}</div>
          `;
          document.getElementById('transferStepGuide').innerText = 'ขั้นตอนที่ 3: ระบุจำนวนเงินแล้วกดยืนยันการโอน';
          document.getElementById('transferAmountInput').focus();
        } else {
          showAutoDismissError('ไม่พบข้อมูลผู้รับโอน', res.message || 'ไม่พบบัตรในระบบ', 2000);
        }
      })
      .apiCheckBalance(cardUID);
  }
}

function resetTransferForm() {
  AppState.transferSource = null;
  AppState.transferTarget = null;
  document.getElementById('transferSourceBox').innerHTML = 'แตะบัตรต้นทาง หรือกรอกรหัส';
  document.getElementById('transferTargetBox').innerHTML = 'แตะบัตรปลายทาง หรือกรอกรหัส';
  document.getElementById('transferStepGuide').innerText = 'ขั้นตอนที่ 1: แตะ "บัตรต้นทาง (ผู้โอน)" ที่เครื่องอ่าน';
  document.getElementById('transferAmountInput').value = '';
}

function executeTransfer() {
  if (!AppState.transferSource || !AppState.transferTarget) {
    Swal.fire('ข้อมูลไม่ครบถ้วน', 'กรุณาแตะบัตรผู้โอนและบัตรผู้รับโอนให้ครบถ้วน', 'warning');
    return;
  }
  const amount = parseFloat(document.getElementById('transferAmountInput').value);
  if (isNaN(amount) || amount <= 0) {
    Swal.fire('ระบุยอดเงิน', 'กรุณาระบุจำนวนเงินที่ต้องการโอนให้ถูกต้อง', 'warning');
    return;
  }
  if (amount > AppState.transferSource.balance) {
    Swal.fire('ยอดเงินไม่พอ', `ยอดเงินในบัตรผู้โอนมีเพียง ฿${AppState.transferSource.balance.toFixed(2)}`, 'error');
    return;
  }

  Swal.fire({
    title: 'ยืนยันการโอนเงิน?',
    html: `โอนเงินจาก <strong>${AppState.transferSource.holderName}</strong><br>ไปยัง <strong>${AppState.transferTarget.holderName}</strong><br><br><span style="font-size:1.5rem; color:#1e3a8a; font-weight:700;">฿${amount.toFixed(2)}</span>`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'ยืนยันโอนเงิน',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#1a56db'
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({ title: 'กำลังประมวลผล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

      google.script.run
        .withSuccessHandler((res) => {
          if (res && res.success) {
            Swal.fire({
              icon: 'success',
              title: 'โอนเงินสำเร็จ!',
              html: `เลขที่ธุรกรรม: <strong>${res.data.txId}</strong><br>ยอดคงเหลือผู้โอน: ฿${res.data.source.balanceAfter.toFixed(2)}<br>ยอดคงเหลือผู้รับ: ฿${res.data.target.balanceAfter.toFixed(2)}`,
              confirmButtonText: 'ตกลง'
            });
            resetTransferForm();
            loadDashboardData();
          } else {
            Swal.fire('โอนเงินไม่สำเร็จ', res.message, 'error');
          }
        })
        .withFailureHandler((err) => {
          Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
        })
        .apiTransferFunds({
          sourceUID: AppState.transferSource.cardUID,
          targetUID: AppState.transferTarget.cardUID,
          amount: amount,
          note: 'โอนผ่าน Web App'
        });
    }
  });
}

/* ==========================================================================
   DYNAMIC PROMPTPAY QR TOP-UP WORKFLOW (Ref1 & Ref2)
   ========================================================================== */
function loadAccountForQRTopUp(cardUID) {
  google.script.run
    .withSuccessHandler((res) => {
      if (res && res.success) {
        const acc = res.data.account;
        document.getElementById('qrStudentInfo').innerHTML = `
          <strong>${acc.holderName}</strong> (${acc.studentId}) - ${acc.classroom}
        `;
      } else {
        showAutoDismissError('ไม่พบข้อมูล', res.message || 'ไม่พบข้อมูลบัตรในระบบ', 2000);
        document.getElementById('qrTopUpCardInput').value = '';
      }
    })
    .withFailureHandler((err) => {
      showAutoDismissError('ข้อผิดพลาด', err.message, 2000);
    })
    .apiCheckBalance(cardUID);
}

function generateDynamicQR() {
  const cardUID = document.getElementById('qrTopUpCardInput').value.trim();
  const amount = parseFloat(document.getElementById('qrAmountInput').value);

  if (!cardUID) {
    Swal.fire('กรุณาแตะบัตร', 'แตะบัตร Mifare หรือกรอกรหัสนักเรียน', 'warning');
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    Swal.fire('ระบุยอดเงิน', 'กรุณาระบุจำนวนเงิน', 'warning');
    return;
  }

  Swal.fire({ title: 'กำลังสร้าง PromptPay Dynamic QR...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

  google.script.run
    .withSuccessHandler((res) => {
      Swal.close();
      if (res && res.success) {
        const d = res.data;
        AppState.activeQrRequestId = d.requestId;

        document.getElementById('qrModalContainer').style.display = 'block';
        document.getElementById('qrStudentDisplayName').innerText = d.student.name;
        document.getElementById('qrAmountDisplay').innerText = '฿' + Number(d.amount).toFixed(2);
        document.getElementById('qrRef1').innerText = d.ref1 || '-';
        if (document.getElementById('qrRef2')) {
          document.getElementById('qrRef2').innerText = d.ref2 || d.requestId || '-';
        }
        const qrContainer = document.getElementById('qrCodeCanvas');
        qrContainer.innerHTML = '';
        if (typeof QRCode !== 'undefined') {
          new QRCode(qrContainer, {
            text: d.payload,
            width: 220,
            height: 220,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
          });
        } else {
          const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(d.payload)}`;
          qrContainer.innerHTML = `<img src="${qrUrl}" alt="PromptPay QR" style="width: 220px; height: 220px; border-radius: 8px;" />`;
        }

        // Start Live Status Poller
        startQRStatusPoller(d.requestId);
      } else {
        showAutoDismissError('ข้อผิดพลาด', res.message || 'ไม่สามารถสร้าง QR Code ได้', 2000);
      }
    })
    .withFailureHandler((err) => {
      showAutoDismissError('ข้อผิดพลาด', err.message, 2000);
    })
    .apiGeneratePromptPayQR({ cardUID, amount });
}

function startQRStatusPoller(requestId) {
  if (AppState.qrPollTimer) clearInterval(AppState.qrPollTimer);

  AppState.qrPollTimer = setInterval(() => {
    google.script.run
      .withSuccessHandler((res) => {
        if (res && res.success && res.data && res.data.status === 'COMPLETED') {
          clearInterval(AppState.qrPollTimer);
          AppState.qrPollTimer = null;
          playBeep(1600);

          document.getElementById('qrPollingStatus').innerHTML = `
            <span style="color:#16a34a; font-weight:700;">ได้รับยอดเงินเรียบร้อย! ระบบเติมเงินเข้าบัตรอัตโนมัติแล้ว</span>
          `;

          Swal.fire({
            icon: 'success',
            title: 'เติมเงินสำเร็จ!',
            html: `
              <div style="font-size:1rem; line-height:1.6;">
                <div>ผู้รับเงิน: <strong>โรงเรียนสีตบุตรบำรุง ( 2 )</strong></div>
                <div>ยอดเงินที่เติม: <strong style="color:#16a34a; font-size:1.3rem;">฿${Number(res.data.amount).toFixed(2)}</strong></div>
              </div>
            `,
            timer: 3500,
            timerProgressBar: true,
            confirmButtonText: 'เสร็จสิ้น'
          }).then(() => {
            closeQRModal();
            loadDashboardData();
          });
        }
      })
      .apiCheckRequestStatus(requestId);
  }, 3000);
}

/* ==========================================================================
   SAVE QR IMAGE & BANK APP DEEP LINK LAUNCHER
   ========================================================================== */
function saveQRImage() {
  const qrContainer = document.getElementById('qrCodeCanvas');
  if (!qrContainer) return;

  const canvas = qrContainer.querySelector('canvas');
  const img = qrContainer.querySelector('img');

  let dataUrl = '';
  if (canvas) {
    dataUrl = canvas.toDataURL('image/png');
  } else if (img && img.src) {
    dataUrl = img.src;
  }

  if (!dataUrl) {
    Swal.fire('ข้อผิดพลาด', 'ไม่พบภาพ QR Code กรุณารอสักครู่แล้วลองใหม่', 'warning');
    return;
  }

  const studentName = document.getElementById('qrStudentDisplayName').innerText || 'Student';
  const amount = document.getElementById('qrAmountDisplay').innerText || '0';
  const fileName = `PromptPay-QR-${studentName.replace(/\s+/g, '_')}-${amount.replace(/[^\d.]/g, '')}THB.png`;

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  Swal.fire({
    icon: 'success',
    title: 'บันทึกรูป QR Code แล้ว!',
    text: 'บันทึกลงคลังรูปภาพในเครื่องเรียบร้อย สามารถเปิดแอปธนาคารแล้วเลือกสแกนจากรูปภาพได้ทันที',
    timer: 2000,
    showConfirmButton: false
  });
}

function saveQRImageQuietly() {
  const qrContainer = document.getElementById('qrCodeCanvas');
  if (!qrContainer) return;

  const canvas = qrContainer.querySelector('canvas');
  const img = qrContainer.querySelector('img');
  let dataUrl = '';
  if (canvas) dataUrl = canvas.toDataURL('image/png');
  else if (img && img.src) dataUrl = img.src;

  if (dataUrl) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `PromptPay-QR-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

function openBankApp(scheme, bankName) {
  saveQRImageQuietly();

  Swal.fire({
    title: `เปิดแอป ${bankName}`,
    html: `
      <div style="font-size: 0.95rem; line-height: 1.6; text-align: left; background: #f8fafc; padding: 0.85rem; border-radius: 8px; border: 1px solid #e2e8f0;">
        <div style="color: #16a34a; font-weight: 700; margin-bottom: 0.25rem;">บันทึกรูป QR ลงคลังภาพแล้ว</div>
        <div>1. ระบบกำลังเปิดแอป <strong>${bankName}</strong></div>
        <div>2. ในแอปธนาคาร กด <strong>"สแกน"</strong> แล้วเลือกรูป QR จากอัลบั้มภาพ</div>
        <div>3. กดยืนยันโอนเงิน แล้วสลับกลับมาแนบสลิปที่นี่</div>
      </div>
    `,
    icon: 'info',
    showCancelButton: true,
    confirmButtonText: `เปิดแอป ${bankName}`,
    cancelButtonText: 'ปิด',
    confirmButtonColor: '#1e40af'
  }).then((result) => {
    if (result.isConfirmed) {
      window.location.href = scheme;
    }
  });
}

function closeQRModal() {
  if (AppState.qrPollTimer) {
    clearInterval(AppState.qrPollTimer);
    AppState.qrPollTimer = null;
  }
  AppState.activeQrRequestId = null;
  const container = document.getElementById('qrModalContainer');
  if (container) container.style.display = 'none';
  const qrAmt = document.getElementById('qrAmountInput');
  if (qrAmt) qrAmt.value = '';
  const qrCard = document.getElementById('qrTopUpCardInput');
  if (qrCard) qrCard.value = '';
  const qrStatus = document.getElementById('qrPollingStatus');
  if (qrStatus) {
    qrStatus.innerHTML = `
      <span class="ui-rfid-pulse"></span>
      <span>กำลังรอการชำระเงินผ่านแอปธนาคาร...</span>
    `;
  }
  maintainScannerFocus();
}

/* ==========================================================================
   CASH TOP-UP FUNCTIONS
   ========================================================================== */
function focusTopUpAmountInput() {
  setTimeout(() => {
    const input = document.getElementById('topupAmountInput');
    if (input) {
      input.value = '';
      input.focus();
      input.select();
    }
  }, 40);
}

function loadAccountForCashTopUp(cardUID) {
  if (!cardUID) return;

  const cleanId = String(cardUID).trim().toUpperCase();
  const cleanStripped = cleanId.replace(/^0+/, '');

  // 1. INSTANT LOCAL FORM SETUP (0ms)
  let hadLocal = false;
  if (window.LocalAccountDirectory) {
    const local = window.LocalAccountDirectory[cleanId] || window.LocalAccountDirectory[cleanStripped];
    if (local) {
      hadLocal = true;
      AppState.scannedAccount = {
        cardUID: local.u || cardUID,
        studentId: local.i || cardUID,
        holderName: local.n,
        role: local.r || 'นักเรียน',
        classroom: local.c || 'ไม่ระบุห้อง',
        balance: local.b || 0
      };
      document.getElementById('topupInitialState').style.display = 'none';
      document.getElementById('topupFormState').style.display = 'block';
      document.getElementById('topupStudentName').innerText = local.n || 'ไม่ระบุชื่อ';
      document.getElementById('topupClassroom').innerText = local.c || 'ไม่ระบุห้อง';
      document.getElementById('topupCurrentBalance').innerText = `฿${Number(local.b || 0).toLocaleString('th-TH', {minimumFractionDigits:2})}`;
      
      focusTopUpAmountInput();
    }
  }

  if (!hadLocal) {
    Swal.fire({ title: 'กำลังโหลดข้อมูล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  }
  
  google.script.run
    .withSuccessHandler(res => {
      if (res.success && res.data) {
        if (!hadLocal) Swal.close();
        AppState.scannedAccount = res.data;
        document.getElementById('topupInitialState').style.display = 'none';
        document.getElementById('topupFormState').style.display = 'block';
        document.getElementById('topupStudentName').innerText = res.data.holderName || 'ไม่ระบุชื่อ';
        document.getElementById('topupClassroom').innerText = res.data.classroom || 'ไม่ระบุห้อง';
        document.getElementById('topupCurrentBalance').innerText = `฿${Number(res.data.balance || 0).toLocaleString('th-TH', {minimumFractionDigits:2})}`;
        
        focusTopUpAmountInput();

        if (window.LocalAccountDirectory) {
          const uKey = String(res.data.cardUID || '').toUpperCase();
          const iKey = String(res.data.studentId || '').toUpperCase();
          if (window.LocalAccountDirectory[uKey]) window.LocalAccountDirectory[uKey].b = res.data.balance;
          if (window.LocalAccountDirectory[iKey]) window.LocalAccountDirectory[iKey].b = res.data.balance;
        }
      } else {
        showAutoDismissError('ไม่พบข้อมูลบัตร', (res && res.message) || 'ไม่พบข้อมูลบัตรนี้ในระบบ', 2000);
        resetCashTopUpForm();
      }
    })
    .withFailureHandler(err => {
      showAutoDismissError('การเชื่อมต่อขัดข้อง', err.message, 2000);
      resetCashTopUpForm();
    })
    .apiGetAccount(cardUID, true);
}

function setCashAmount(amt) {
  const input = document.getElementById('topupAmountInput');
  if (!input) return;
  if (amt === 0) {
    input.value = '0';
  } else {
    let current = Number(input.value) || 0;
    input.value = current + amt;
  }
  input.focus();
}

function resetCashTopUpForm() {
  AppState.scannedAccount = null;
  document.getElementById('topupInitialState').style.display = 'block';
  document.getElementById('topupFormState').style.display = 'none';
  document.getElementById('topupAmountInput').value = '0';
  maintainScannerFocus();
}

/* ==========================================================================
   STAFF CASHIER AUTHENTICATION
   ========================================================================== */
function getStaffSession() {
  try {
    const raw = sessionStorage.getItem('SCHOOL_STAFF_SESSION');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function isStaffLoggedIn() {
  const session = getStaffSession();
  return !!(session && session.username);
}

function updateStaffAuthUI() {
  const session = getStaffSession();
  const loginState = document.getElementById('topupLoginState');
  const activeState = document.getElementById('topupActiveState');
  const nameEl = document.getElementById('cashierDisplayName');
  const roleEl = document.getElementById('cashierDisplayRole');

  if (session && session.username) {
    if (loginState) loginState.style.display = 'none';
    if (activeState) activeState.style.display = 'block';
    if (nameEl) nameEl.innerText = `${session.fullName} (@${session.username})`;
    if (roleEl) roleEl.innerText = `สถานะ: เข้าสู่ระบบเคาน์เตอร์แล้ว (${session.role || 'CASHIER'})`;
    maintainScannerFocus();
  } else {
    if (loginState) loginState.style.display = 'block';
    if (activeState) activeState.style.display = 'none';
    const uInput = document.getElementById('cashierUsernameInput');
    if (uInput && AppState.currentTab === 'topup') {
      setTimeout(() => uInput.focus(), 80);
    }
  }

  if (window.lucide) {
    lucide.createIcons();
  }
}

function executeStaffLogin() {
  const uInput = document.getElementById('cashierUsernameInput');
  const pInput = document.getElementById('cashierPasswordInput');
  const btn = document.getElementById('cashierLoginBtn');

  const username = uInput ? uInput.value.trim() : '';
  const password = pInput ? pInput.value.trim() : '';
  if (pInput) pInput.value = '';

  if (!username || !password) {
    showAutoDismissError('กรุณากรอกข้อมูล', 'กรุณากรอกทั้งชื่อผู้ใช้งานและรหัสผ่าน', 2000);
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="ui-loading-spinner" style="width:16px;height:16px;margin-right:6px;"></span> กำลังตรวจสอบ...';
  }

  google.script.run
    .withSuccessHandler((res) => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="log-in" style="width: 18px; height: 18px;"></i> เข้าสู่ระบบเคาน์เตอร์';
      }
      if (res && res.success && res.user) {
        sessionStorage.setItem('SCHOOL_STAFF_SESSION', JSON.stringify(res.user));
        if (pInput) pInput.value = '';
        updateStaffAuthUI();
        Swal.fire({
          icon: 'success',
          title: 'เข้าสู่ระบบสำเร็จ',
          text: `ยินดีต้อนรับ ${res.user.fullName}`,
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        showAutoDismissError('เข้าสู่ระบบไม่สำเร็จ', res.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 2500);
      }
    })
    .withFailureHandler((err) => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="log-in" style="width: 18px; height: 18px;"></i> เข้าสู่ระบบเคาน์เตอร์';
      }
      showAutoDismissError('เกิดข้อผิดพลาด', err.message, 2500);
    })
    .apiStaffLogin(username, password);
}

function executeStaffLogout() {
  sessionStorage.removeItem('SCHOOL_STAFF_SESSION');
  resetCashTopUpForm();
  updateStaffAuthUI();
  Swal.fire({
    icon: 'info',
    title: 'ออกจากระบบแล้ว',
    text: 'กรุณาลงชื่อเข้าใช้ใหม่อีกครั้งเมื่อต้องการทำรายการ',
    timer: 1500,
    showConfirmButton: false
  });
}

function executeCashTopUp() {
  if (!AppState.scannedAccount) {
    return showAutoDismissError('แจ้งเตือน', 'กรุณาสแกนบัตรก่อน', 2000);
  }

  const staff = getStaffSession();
  if (!staff || !staff.username) {
    showAutoDismissError('กรุณาเข้าสู่ระบบ', 'กรุณาลงชื่อเข้าใช้เจ้าหน้าที่ก่อนทำรายการ', 2000);
    updateStaffAuthUI();
    return;
  }
  
  const amount = Number(document.getElementById('topupAmountInput').value);
  if (isNaN(amount) || amount <= 0) {
    return showAutoDismissError('แจ้งเตือน', 'กรุณาระบุจำนวนเงินที่ถูกต้อง', 2000);
  }

  const operatorString = `${staff.username} (${staff.fullName})`;

  Swal.fire({
    title: 'ยืนยันการเติมเงิน',
    html: `คุณกำลังเติมเงินสด <b>฿${amount.toLocaleString()}</b><br>ให้แก่ <b>${AppState.scannedAccount.holderName}</b><br><br><span style="font-size:0.85rem; color:#64748b;">เจ้าหน้าที่ผู้ทำรายการ: <strong>${staff.fullName}</strong></span>`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'ใช่, ยืนยัน',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#10b981'
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({ title: 'กำลังดำเนินการ...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      
      google.script.run
        .withSuccessHandler(res => {
          if (res.success) {
            Swal.fire({
              icon: 'success',
              title: 'เติมเงินสำเร็จ',
              html: `ยอดเงินปัจจุบัน: <b>฿${Number(res.data.balanceAfter).toLocaleString('th-TH', {minimumFractionDigits:2})}</b>`,
              timer: 2500,
              timerProgressBar: true,
              showConfirmButton: false
            });
            resetCashTopUpForm();
            loadDashboardData();
          } else {
            showAutoDismissError('ผิดพลาด', res.message || 'ไม่สามารถเติมเงินได้', 2000);
          }
        })
        .withFailureHandler(err => {
          showAutoDismissError('เชื่อมต่อขัดข้อง', err.message, 2000);
        })
        .apiDirectTopUp({
          cardUID: AppState.scannedAccount.cardUID,
          amount: amount,
          note: 'เติมเงินสดหน้าเคาน์เตอร์',
          operatorId: operatorString
        });
    }
  });
}

// Portal Left-Sidebar Sub-Menu Integration
(function() {
  function applyTopupPortalView(view) {
    if (!view) return;
    if (['check', 'topup', 'transfer', 'topup-qr', 'dashboard'].indexOf(view) !== -1 && typeof switchTab === 'function') {
      switchTab(view);
    }
  }
  window.addEventListener('sitabutr:nav', function(ev) {
    var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
    applyTopupPortalView(v);
  });
  document.addEventListener('DOMContentLoaded', function() {
    if (!isStaffLoggedIn() && window.SitabutrSSO && typeof window.SitabutrSSO.getUser === 'function') {
      var su = window.SitabutrSSO.getUser();
      if (su && !su.isGuest && su.uid) {
        try {
          sessionStorage.setItem('SCHOOL_STAFF_SESSION', JSON.stringify({
            username: su.uid,
            fullName: su.name || su.uid,
            role: (su.isAdmin || su.isSystemAdmin) ? 'ADMIN' : (su.roleGroup || 'STAFF')
          }));
          updateStaffAuthUI();
        } catch (_e) {}
      }
    }
    var iv = (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') ? window.SitabutrSSO.getView() : '';
    if (!iv && document.body && document.body.classList.contains('embedded-in-portal')) iv = 'check';
    if (iv) setTimeout(function() { applyTopupPortalView(iv); }, 120);
  });
})();
