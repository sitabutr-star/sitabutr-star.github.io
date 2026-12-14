    const defaultAvatar = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';

    // State Variables
    const initialPage = 'home';
    let currentStudentId = '';
    let loadedCandidates = [];
    let modalBsInstance = null;
    let tempBase64Photo = '';
    let tempPhotoFileName = '';
    let activePhotoTab = 'upload';
    let typingTimer;
    const doneTypingInterval = 200;
    let isLoggingIn = false;
    let isSubmittingVote = false;

    function getBallotSortedCandidates(list) {
      return [...list].sort((a, b) => {
        const isZeroA = String(a.number).trim() === '0';
        const isZeroB = String(b.number).trim() === '0';
        if (isZeroA && !isZeroB) return 1;
        if (!isZeroA && isZeroB) return -1;
        const numA = parseInt(a.number, 10);
        const numB = parseInt(b.number, 10);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return String(a.number).localeCompare(String(b.number));
      });
    }

    function escapeHtml(text) {
      if (!text) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function showLoading(show, message) {
      const el = document.getElementById('loading');
      const textEl = document.getElementById('loading-text');
      if (textEl && message) textEl.innerText = message;
      if (el) el.style.display = show ? 'block' : 'none';
    }

    // ฟังก์ชันสลับหน้าจอ (View Switching)
    function showLoginSection() {
      isLoggingIn = false;
      isSubmittingVote = false;
      document.getElementById('login-section').classList.remove('hidden');
      document.getElementById('vote-section').classList.add('hidden');
      document.getElementById('admin-section').classList.add('hidden');
      document.getElementById('app-top-bar').classList.remove('hidden');
      document.getElementById('admin-gear-btn').classList.remove('hidden');
      currentStudentId = '';
      sessionStorage.removeItem('ELECTION_ADMIN_UNLOCKED');
      focusInput();
    }

    function showVoteSection(fullName) {
      document.getElementById('login-section').classList.add('hidden');
      document.getElementById('vote-section').classList.remove('hidden');
      document.getElementById('admin-section').classList.add('hidden');
      // ซ่อนปุ่มฟันเฟืองมุมบนขวาเมื่อเข้าหน้าลงคะแนน เพื่อความเป็นระเบียบเรียบร้อยของนักเรียน
      document.getElementById('admin-gear-btn').classList.add('hidden');
      document.getElementById('voterName').innerText = fullName;
    }

    function showAdminSection() {
      document.getElementById('login-section').classList.add('hidden');
      document.getElementById('vote-section').classList.add('hidden');
      document.getElementById('admin-section').classList.remove('hidden');
      document.getElementById('app-top-bar').classList.add('hidden'); // Admin section มี Header ของตัวเองแล้ว
      loadAdminCandidates();
    }

    /**
     * ตรวจสอบรหัส PIN 6 ตัวอักษรเพื่อเข้าใช้งานหน้าจัดการผู้สมัคร (Admin Portal)
     */
    function requestAdminAccess() {
      const ssoUser = (window.SitabutrSSO && typeof window.SitabutrSSO.getUser === 'function') ? window.SitabutrSSO.getUser() : null;
      if (sessionStorage.getItem('ELECTION_ADMIN_UNLOCKED') === 'true' || (ssoUser && !ssoUser.isGuest)) {
        sessionStorage.setItem('ELECTION_ADMIN_UNLOCKED', 'true');
        showAdminSection();
        return;
      }

      Swal.fire({
        title: '<i class="fas fa-lock text-primary me-2"></i>เข้าสู่ระบบจัดการผู้สมัคร',
        html: `
          <div class="text-start mt-2">
            <label class="form-label fw-bold text-secondary small mb-1">รหัส PIN ผู้ดูแลระบบ (6 หลัก)</label>
            <div class="input-group mb-2">
              <input type="password" id="swal-admin-pin" class="form-control form-control-lg text-center fw-bold" 
                     maxlength="6" autocomplete="off" placeholder="••••••" 
                     style="letter-spacing: 0.35rem; font-size: 1.5rem; border-radius: 10px 0 0 10px;">
              <button class="btn btn-outline-secondary" type="button" id="swal-toggle-pin" style="border-radius: 0 10px 10px 0;">
                <i class="fas fa-eye" id="swal-eye-icon"></i>
              </button>
            </div>
            <div class="d-flex justify-content-between align-items-center mb-2 px-1">
              <small class="text-muted" style="font-size: 0.8rem;">
                <i class="fas fa-info-circle me-1"></i>ตัวเลข พิมพ์ใหญ่ พิมพ์เล็ก หรือสัญลักษณ์
              </small>
              <small id="swal-pin-count" class="badge bg-light text-secondary border">0 / 6</small>
            </div>
            <div class="alert alert-light border small text-muted mb-0 py-2 px-3" style="border-radius: 8px; font-size: 0.78rem;">
              <i class="fas fa-shield-alt text-primary me-1"></i> กรอกรหัส PIN จำนวน 6 หลัก (ตัวเลข พิมพ์ใหญ่ พิมพ์เล็ก หรือรูปแบบใดก็ได้ตามที่ตั้งไว้ใน ฐานข้อมูลกลาง)
            </div>
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-check-circle me-1"></i> ยืนยัน (เข้าใช้งาน)',
        cancelButtonText: '<i class="fas fa-times me-1"></i> ยกเลิก',
        confirmButtonColor: '#0d6efd',
        cancelButtonColor: '#6c757d',
        showLoaderOnConfirm: true,
        didOpen: () => {
          const pinInput = document.getElementById('swal-admin-pin');
          const toggleBtn = document.getElementById('swal-toggle-pin');
          const eyeIcon = document.getElementById('swal-eye-icon');
          const countBadge = document.getElementById('swal-pin-count');

          if (pinInput) {
            pinInput.focus();
            pinInput.addEventListener('input', () => {
              const len = pinInput.value.length;
              if (countBadge) {
                countBadge.innerText = len + ' / 6';
                if (len === 6) {
                  countBadge.className = 'badge bg-success text-white border';
                } else {
                  countBadge.className = 'badge bg-light text-secondary border';
                }
              }
            });
            pinInput.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                Swal.clickConfirm();
              }
            });
          }

          if (toggleBtn && pinInput && eyeIcon) {
            toggleBtn.addEventListener('click', () => {
              if (pinInput.type === 'password') {
                pinInput.type = 'text';
                eyeIcon.classList.remove('fa-eye');
                eyeIcon.classList.add('fa-eye-slash');
              } else {
                pinInput.type = 'password';
                eyeIcon.classList.remove('fa-eye-slash');
                eyeIcon.classList.add('fa-eye');
              }
            });
          }
        },
        preConfirm: () => {
          const pinInput = document.getElementById('swal-admin-pin');
          const enteredPin = pinInput ? pinInput.value : '';

          if (!enteredPin || enteredPin.length !== 6) {
            Swal.showValidationMessage('กรุณากรอกรหัส PIN ให้ครบ 6 หลัก');
            return false;
          }

          return new Promise((resolve) => {
            google.script.run
              .withSuccessHandler((res) => {
                if (res && res.valid) {
                  resolve(true);
                } else {
                  Swal.showValidationMessage((res && res.message) ? res.message : 'รหัส PIN ไม่ถูกต้อง');
                  resolve(false);
                }
              })
              .withFailureHandler((err) => {
                Swal.showValidationMessage('เกิดข้อผิดพลาดในการตรวจสอบรหัส: ' + (err && err.message ? err.message : err));
                resolve(false);
              })
              .verifyAdminPin(enteredPin);
          });
        },
        allowOutsideClick: () => !Swal.isLoading()
      }).then((result) => {
        if (result && result.isConfirmed) {
          sessionStorage.setItem('ELECTION_ADMIN_UNLOCKED', 'true');
          showAdminSection();
        } else {
          setTimeout(focusInput, 150);
        }
      });
    }

    // จัดการโฟกัสช่องสแกน/พิมพ์รหัสอัตโนมัติ
    function focusInput() {
      const inputEl = document.getElementById('inputValue');
      const loginSec = document.getElementById('login-section');
      if (inputEl && loginSec && !loginSec.classList.contains('hidden')) {
        if (typeof Swal === 'undefined' || !Swal.isVisible()) {
          inputEl.focus();
        }
      }
    }

    window.addEventListener('DOMContentLoaded', () => {
      modalBsInstance = new bootstrap.Modal(document.getElementById('candidateModal'));
      focusInput();

      // อุ่นเครื่อง GAS container และแคชในเบื้องหลัง เพื่อให้การสแกนบัตรคนแรกเร็วทันที
      if (!initialPage || initialPage === 'home') {
        try {
          google.script.run.warmElectionCaches();
        } catch (eWarm) {}
      }

      // รองรับ ?page=admin
      if (initialPage === 'admin') {
        requestAdminAccess();
      }
    });

    window.addEventListener('load', focusInput);
    window.addEventListener('focus', focusInput);

    document.addEventListener('click', (e) => {
      if (e.target.tagName !== 'A' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
        focusInput();
      }
    });

    document.addEventListener('keydown', () => {
      const loginSec = document.getElementById('login-section');
      const inputEl = document.getElementById('inputValue');
      if (loginSec && !loginSec.classList.contains('hidden') && inputEl) {
        if (typeof Swal !== 'undefined' && Swal.isVisible()) return;
        if (document.activeElement !== inputEl) {
          inputEl.focus();
        }
      }
    });

    // ตรวจจับการพิมพ์ด้วยมือ
    document.getElementById('inputValue').addEventListener('input', function () {
      clearTimeout(typingTimer);
      const val = this.value.trim();
      if (val.length >= 5) { 
        typingTimer = setTimeout(handleLogin, doneTypingInterval);
      }
    });

    // ตรวจจับปุ่ม Enter จากเครื่องอ่าน RFID
    document.getElementById('inputValue').addEventListener('keypress', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(typingTimer);
        const val = this.value.trim();
        if (val.length >= 5) {
          handleLogin();
        }
      }
    });

    function handleLogin() {
      if (isLoggingIn) return;
      const val = document.getElementById('inputValue').value.trim();
      if (!val) return;

      isLoggingIn = true;
      showLoading(true, 'กำลังตรวจสอบสิทธิ์...');
      google.script.run
        .withSuccessHandler((response) => {
          isLoggingIn = false;
          if (response.success) {
            currentStudentId = response.studentId;
            document.getElementById('inputValue').value = ''; 
            loadCandidatesForVoting(response.fullName, response.candidates);
          } else {
            showLoading(false);
            document.getElementById('inputValue').value = '';
            Swal.fire({ 
              title: 'แจ้งเตือน', 
              text: response.message, 
              icon: 'warning', 
              confirmButtonText: 'ตกลง',
              didClose: focusInput 
            }).then(() => focusInput());
          }
        })
        .withFailureHandler((error) => {
          isLoggingIn = false;
          showLoading(false);
          Swal.fire({ 
            title: 'ข้อผิดพลาดระบบ', 
            text: error.message, 
            icon: 'error', 
            didClose: focusInput 
          }).then(() => focusInput());
        })
        .checkLogin(val);
    }

    function renderVotingCandidates(fullName, candidates) {
      loadedCandidates = candidates || [];
      const sortedBallot = getBallotSortedCandidates(loadedCandidates);
      let html = '';
      sortedBallot.forEach(c => {
        const imgUrl = c.image ? escapeHtml(c.image) : defaultAvatar;
        const cNumber = escapeHtml(c.number);
        const cName = escapeHtml(c.name);
        const isAbstain = String(c.number).trim() === '0';

        if (isAbstain) {
          html += `
            <div class="col-md-4 col-sm-6 mb-4">
              <div class="card card-candidate shadow h-100 bg-light border-secondary" onclick="triggerVote('${cNumber}')" style="cursor: pointer;">
                <div class="position-relative">
                  <img src="${imgUrl}" class="card-img-top candidate-img" alt="${cName}" onerror="this.onerror=null;this.src=defaultAvatar;" style="opacity: 0.85;">
                  <span class="badge bg-secondary position-absolute top-0 start-0 m-2 px-3 py-1 fs-6 rounded-pill shadow-sm">
                    <i class="fas fa-ban me-1"></i> งดออกเสียง
                  </span>
                </div>
                <div class="card-body d-flex flex-column text-center p-3">
                  <h1 class="text-secondary fw-bold display-6 mb-0">เบอร์ 0</h1>
                  <h4 class="card-title fw-bold text-muted mt-2 mb-3">${cName}</h4>
                  <button type="button" class="btn btn-secondary mt-auto btn-lg fw-bold" style="border-radius: 10px;">
                    <i class="fas fa-ban me-2"></i>ไม่ประสงค์ลงคะแนน (เบอร์ 0)
                  </button>
                </div>
              </div>
            </div>
          `;
        } else {
          html += `
            <div class="col-md-4 col-sm-6 mb-4">
              <div class="card card-candidate shadow h-100 bg-white border-primary-subtle" onclick="triggerVote('${cNumber}')" style="cursor: pointer;">
                <img src="${imgUrl}" class="card-img-top candidate-img" alt="${cName}" onerror="this.onerror=null;this.src=defaultAvatar;">
                <div class="card-body d-flex flex-column text-center p-3">
                  <h1 class="text-danger fw-bold display-6 mb-0">เบอร์ ${cNumber}</h1>
                  <h4 class="card-title fw-bold text-dark mt-2 mb-3">${cName}</h4>
                  <button type="button" class="btn btn-success mt-auto btn-lg fw-bold" style="border-radius: 10px;">
                    <i class="fas fa-check-circle me-2"></i>ลงคะแนนเบอร์ ${cNumber}
                  </button>
                </div>
              </div>
            </div>
          `;
        }
      });
      document.getElementById('candidate-list').innerHTML = html;
      showVoteSection(fullName);
      showLoading(false);
    }

    function loadCandidatesForVoting(fullName, candidates) {
      if (Array.isArray(candidates) && candidates.length > 0) {
        renderVotingCandidates(fullName, candidates);
        return;
      }
      google.script.run
        .withSuccessHandler((cands) => {
          renderVotingCandidates(fullName, cands);
        })
        .withFailureHandler((error) => {
          showLoading(false);
          Swal.fire({ title: 'ข้อผิดพลาดระบบ', text: 'ไม่สามารถโหลดรายชื่อผู้สมัครได้: ' + error.message, icon: 'error' });
        })
        .getCandidates();
    }

    function triggerVote(candidateNumber) {
      if (isSubmittingVote) return;
      const c = loadedCandidates.find(item => String(item.number).trim() === String(candidateNumber).trim());
      if (!c) return;

      Swal.fire({
        title: 'ยืนยันการลงคะแนน?',
        html: `คุณกำลังลงคะแนนให้<br><h2 class="text-primary fw-bold mt-2">เบอร์ ${escapeHtml(c.number)}</h2><h4 class="text-dark">${escapeHtml(c.name)}</h4><hr><span class="text-danger small">* ยืนยันแล้วจะไม่สามารถแก้ไขได้</span>`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#198754',
        cancelButtonColor: '#dc3545',
        confirmButtonText: '<i class="fas fa-check"></i> ยืนยันการลงคะแนน',
        cancelButtonText: 'ยกเลิก',
        reverseButtons: true
      }).then((result) => {
        if (result.isConfirmed) {
          if (isSubmittingVote) return;
          isSubmittingVote = true;
          showLoading(true, 'กำลังบันทึกคะแนนโหวต...');
          google.script.run
            .withSuccessHandler((res) => {
              showLoading(false);
              isSubmittingVote = false;
              if (res.success) {
                Swal.fire({
                  title: 'สำเร็จ!',
                  text: 'บันทึกการลงคะแนนของคุณเรียบร้อยแล้ว',
                  icon: 'success',
                  timer: 1000,
                  timerProgressBar: true,
                  showConfirmButton: true,
                  confirmButtonText: 'เสร็จสิ้น (คนถัดไป)',
                  confirmButtonColor: '#198754',
                  didClose: focusInput
                }).then(() => {
                  showLoginSection();
                });
              } else {
                Swal.fire({ title: 'ข้อผิดพลาด', text: res.message, icon: 'error', didClose: focusInput }).then(() => focusInput());
              }
            })
            .withFailureHandler((error) => {
              showLoading(false);
              isSubmittingVote = false;
              Swal.fire({ title: 'ข้อผิดพลาดระบบ', text: 'ไม่สามารถบันทึกผลโหวตได้: ' + error.message, icon: 'error', didClose: focusInput }).then(() => focusInput());
            })
            .submitVote(currentStudentId, c.number);
        }
      });
    }

    // ==================== ADMIN CANDIDATE MANAGEMENT ====================

    function loadAdminCandidates() {
      google.script.run
        .withSuccessHandler((candidates) => {
          loadedCandidates = candidates || [];
          renderAdminCandidateList(loadedCandidates);
        })
        .withFailureHandler((err) => {
          Swal.fire('ข้อผิดพลาด', 'ไม่สามารถโหลดรายชื่อผู้สมัครได้: ' + err.message, 'error');
        })
        .getCandidates();
    }

    function renderAdminCandidateList(candidates) {
      document.getElementById('admin-stat-candidates').innerText = candidates.length;
      const totalVoters = candidates.reduce((sum, c) => sum + (parseInt(c.score, 10) || 0), 0);
      document.getElementById('admin-stat-voters').innerText = totalVoters.toLocaleString();

      const container = document.getElementById('admin-candidates-list');
      if (candidates.length === 0) {
        container.innerHTML = `
          <div class="text-center py-5 bg-white rounded-4 shadow-sm border">
            <i class="fas fa-user-slash text-muted fs-1 mb-2"></i>
            <h5 class="fw-bold text-secondary">ยังไม่มีข้อมูลผู้สมัครในระบบ</h5>
            <p class="text-muted small">คลิกปุ่ม "+ เพิ่มผู้สมัครใหม่" ด้านบนเพื่อเริ่มลงทะเบียนผู้สมัคร</p>
          </div>
        `;
        return;
      }

      const sorted = getBallotSortedCandidates(candidates);
      let html = '';
      sorted.forEach(c => {
        const score = parseInt(c.score, 10) || 0;
        const percent = totalVoters === 0 ? 0 : ((score / totalVoters) * 100).toFixed(1);
        const imgUrl = c.image ? escapeHtml(c.image) : defaultAvatar;
        const hasVotes = score > 0;
        const cNum = escapeHtml(c.number);
        const cName = escapeHtml(c.name);

        let imgBadge = '';
        if (c.image && c.image.includes('lh3.googleusercontent.com')) {
          imgBadge = '<span class="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1"><i class="fab fa-google-drive me-1"></i> Google Drive</span>';
        } else if (c.image) {
          imgBadge = '<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1"><i class="fas fa-link me-1"></i> URL ภายนอก</span>';
        } else {
          imgBadge = '<span class="badge bg-light text-muted border px-2 py-1">รูปเริ่มต้น</span>';
        }

        let deleteBtnHtml = '';
        if (hasVotes) {
          deleteBtnHtml = `
            <button class="btn btn-light text-muted border btn-sm fw-semibold disabled" disabled title="มีผลโหวตแล้ว ห้ามลบ" style="border-radius: 8px; opacity: 0.65; cursor: not-allowed;">
              <i class="fas fa-lock me-1"></i> ลบ
            </button>
            <span class="badge bg-danger-subtle text-danger border border-danger-subtle" style="font-size: 0.72rem;">
              <i class="fas fa-shield-alt me-1"></i>มีผลโหวตแล้ว (ห้ามลบ)
            </span>
          `;
        } else {
          deleteBtnHtml = `
            <button class="btn btn-outline-danger btn-sm fw-bold px-3 py-1 shadow-sm" style="border-radius: 8px;" onclick="confirmDeleteCandidate('${cNum}')">
              <i class="fas fa-trash-alt me-1"></i> ลบ
            </button>
            <span class="badge bg-success-subtle text-success border border-success-subtle" style="font-size: 0.72rem;">
              <i class="fas fa-check-circle me-1"></i>สามารถลบได้
            </span>
          `;
        }

        html += `
          <div class="admin-candidate-card" style="border-left-color: ${hasVotes ? '#0d6efd' : '#94a3b8'};">
            <div class="admin-avatar-wrapper">
              <img src="${imgUrl}" class="admin-avatar" alt="${cName}" onerror="this.onerror=null;this.src=defaultAvatar;">
              <div class="admin-number-badge">${cNum}</div>
            </div>

            <div class="admin-candidate-info">
              <div class="admin-candidate-name">
                ${cName}
                ${cNum === '0' ? '<span class="badge bg-secondary ms-1">ไม่ประสงค์ลงคะแนน</span>' : ''}
              </div>
              <div class="progress mt-1" style="height: 14px; background: #e9ecef; border-radius: 6px;">
                <div class="progress-bar bg-primary" style="width: ${percent}%;">${parseFloat(percent) >= 12 ? percent + '%' : ''}</div>
              </div>
            </div>

            <div class="text-center d-none d-md-block" style="width: 150px;">
              ${imgBadge}
            </div>

            <div class="text-end d-none d-md-block" style="width: 140px; padding-right: 20px;">
              <div class="fs-4 fw-bold text-dark tabular">${score.toLocaleString()}</div>
              <div class="small text-muted tabular">${percent}% เสียง</div>
            </div>

            <div class="admin-action-group">
              <button class="btn btn-outline-primary btn-sm fw-bold px-3 py-1" style="border-radius: 8px;" onclick="openEditCandidateModal('${cNum}')">
                <i class="fas fa-edit me-1"></i> แก้ไข
              </button>
              ${deleteBtnHtml}
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
    }

    function switchPhotoTab(tab) {
      activePhotoTab = tab;
      const tabUploadBtn = document.getElementById('tab-upload-btn');
      const tabUrlBtn = document.getElementById('tab-url-btn');
      const panelUpload = document.getElementById('photoTabUpload');
      const panelUrl = document.getElementById('photoTabUrl');

      if (tab === 'upload') {
        tabUploadBtn.classList.add('active');
        tabUploadBtn.classList.remove('text-muted');
        tabUrlBtn.classList.remove('active');
        tabUrlBtn.classList.add('text-muted');
        panelUpload.classList.remove('d-none');
        panelUrl.classList.add('d-none');
      } else {
        tabUrlBtn.classList.add('active');
        tabUrlBtn.classList.remove('text-muted');
        tabUploadBtn.classList.remove('active');
        tabUploadBtn.classList.add('text-muted');
        panelUrl.classList.remove('d-none');
        panelUpload.classList.add('d-none');
      }
      updateLiveCardPreview();
    }

    function openAddCandidateModal() {
      document.getElementById('modalFormMode').value = 'create';
      document.getElementById('modalOriginalNumber').value = '';
      document.getElementById('candidateModalTitle').innerText = 'เพิ่มผู้สมัครสภานักเรียนใหม่';
      document.getElementById('modalBadgeIcon').innerHTML = '<i class="fas fa-user-plus text-white"></i>';

      // Auto-suggest next positive integer (max positive + 1)
      let maxNum = 0;
      loadedCandidates.forEach(c => {
        const n = parseInt(c.number, 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      });
      const nextNum = maxNum + 1;

      const numInput = document.getElementById('modalCandidateNumber');
      numInput.value = nextNum;
      numInput.removeAttribute('readonly');
      numInput.classList.remove('bg-light');

      document.getElementById('modalCandidateName').value = '';
      document.getElementById('modalPhotoFileInput').value = '';
      document.getElementById('modalPhotoUrlInput').value = '';
      tempBase64Photo = '';
      tempPhotoFileName = '';

      switchPhotoTab('upload');
      document.getElementById('fileCompressStatus').innerHTML = '<i class="fas fa-compress-arrows-alt me-1 text-primary"></i> บีบอัดอัตโนมัติไม่เกิน 800×800px JPEG';

      onCandidateNumberInput();
      updateLiveCardPreview();
      modalBsInstance.show();
    }

    function openEditCandidateModal(candidateNumber) {
      const c = loadedCandidates.find(item => String(item.number).trim() === String(candidateNumber).trim());
      if (!c) return;

      document.getElementById('modalFormMode').value = 'edit';
      document.getElementById('modalOriginalNumber').value = c.number;
      document.getElementById('candidateModalTitle').innerText = `แก้ไขข้อมูลผู้สมัคร เบอร์ ${c.number}`;
      document.getElementById('modalBadgeIcon').innerHTML = '<i class="fas fa-user-edit text-white"></i>';

      const numInput = document.getElementById('modalCandidateNumber');
      numInput.value = c.number;

      const score = parseInt(c.score, 10) || 0;
      const feedback = document.getElementById('candidateNumberFeedback');

      if (score > 0) {
        numInput.setAttribute('readonly', 'true');
        numInput.classList.add('bg-light');
        feedback.innerHTML = `<span class="text-danger fw-semibold"><i class="fas fa-lock me-1"></i> มีคะแนนโหวตแล้ว (${score} คะแนน) ไม่สามารถแก้ไขหมายเลขผู้สมัครได้</span>`;
      } else {
        numInput.removeAttribute('readonly');
        numInput.classList.remove('bg-light');
        feedback.innerHTML = '<span class="text-success"><i class="fas fa-check-circle me-1"></i> หมายเลขนี้ยังไม่มีผลโหวต สามารถแก้ไขได้</span>';
      }

      document.getElementById('modalCandidateName').value = c.name;
      document.getElementById('modalPhotoFileInput').value = '';
      document.getElementById('modalPhotoUrlInput').value = c.image || '';
      tempBase64Photo = '';
      tempPhotoFileName = '';

      if (c.image) {
        switchPhotoTab('url');
      } else {
        switchPhotoTab('upload');
      }

      updateLiveCardPreview();
      modalBsInstance.show();
    }

    function onCandidateNumberInput() {
      const mode = document.getElementById('modalFormMode').value;
      const origNum = document.getElementById('modalOriginalNumber').value;
      const inputVal = document.getElementById('modalCandidateNumber').value.trim();
      const feedback = document.getElementById('candidateNumberFeedback');

      if (inputVal === '') {
        feedback.innerHTML = '<span class="text-danger"><i class="fas fa-exclamation-circle me-1"></i> กรุณาระบุหมายเลขผู้สมัคร</span>';
        updateLiveCardPreview();
        return;
      }

      const duplicate = loadedCandidates.find(c => String(c.number).trim() === inputVal);
      if (duplicate && (mode === 'create' || (mode === 'edit' && inputVal !== origNum))) {
        feedback.innerHTML = `<span class="text-danger fw-semibold"><i class="fas fa-times-circle me-1"></i> หมายเลข ${escapeHtml(inputVal)} มีผู้สมัคร (${escapeHtml(duplicate.name)}) ใช้อยู่แล้ว</span>`;
      } else {
        if (inputVal === '0') {
          feedback.innerHTML = '<span class="text-secondary"><i class="fas fa-info-circle me-1"></i> เบอร์ 0: ไม่ประสงค์ลงคะแนน</span>';
        } else {
          feedback.innerHTML = `<span class="text-success"><i class="fas fa-check-circle me-1"></i> เบอร์ ${escapeHtml(inputVal)} พร้อมใช้งาน</span>`;
        }
      }
      updateLiveCardPreview();
    }

    // ฟังก์ชันบีบอัดรูปภาพด้วย HTML5 Canvas (ไม่เกิน 800×800px, JPEG 0.85)
    function compressImageFile(file, maxDim, quality) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            let width = img.width;
            let height = img.height;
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
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve({
              dataUrl: dataUrl,
              width: width,
              height: height,
              sizeKb: Math.round(dataUrl.length * 0.75 / 1024)
            });
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function handlePhotoFileSelected(input) {
      const file = input.files && input.files[0];
      if (!file) return;

      const statusEl = document.getElementById('fileCompressStatus');
      statusEl.innerHTML = '<i class="fas fa-spinner fa-spin text-primary me-1"></i> กำลังบีบอัดไฟล์ภาพ...';

      compressImageFile(file, 800, 0.85)
        .then(result => {
          tempBase64Photo = result.dataUrl;
          tempPhotoFileName = file.name;
          statusEl.innerHTML = `<i class="fas fa-check-circle text-success me-1"></i> บีบอัดเสร็จแล้ว (${result.width}×${result.height}px, ประมาณ ${result.sizeKb} KB)`;
          updateLiveCardPreview();
        })
        .catch(err => {
          statusEl.innerHTML = `<span class="text-danger"><i class="fas fa-exclamation-triangle me-1"></i> ไม่สามารถประมวลผลรูปได้: ${err.message}</span>`;
        });
    }

    function handlePhotoUrlChanged() {
      updateLiveCardPreview();
    }

    function updateLiveCardPreview() {
      const numVal = document.getElementById('modalCandidateNumber').value.trim();
      const nameVal = document.getElementById('modalCandidateName').value.trim();

      document.getElementById('previewCardNumber').innerText = numVal !== '' ? `เบอร์ ${numVal}` : 'เบอร์ -';
      document.getElementById('previewCardName').innerText = nameVal !== '' ? nameVal : 'ชื่อ - นามสกุล';

      let imgSrc = defaultAvatar;
      if (activePhotoTab === 'upload' && tempBase64Photo) {
        imgSrc = tempBase64Photo;
      } else if (activePhotoTab === 'url') {
        const urlVal = document.getElementById('modalPhotoUrlInput').value.trim();
        if (urlVal) imgSrc = urlVal;
      } else {
        const origNum = document.getElementById('modalOriginalNumber').value;
        const origCand = loadedCandidates.find(c => String(c.number).trim() === String(origNum).trim());
        if (origCand && origCand.image) imgSrc = origCand.image;
      }

      document.getElementById('previewCardImage').src = imgSrc;
    }

    function submitCandidateForm() {
      const mode = document.getElementById('modalFormMode').value;
      const originalNumber = document.getElementById('modalOriginalNumber').value;
      const number = document.getElementById('modalCandidateNumber').value.trim();
      const name = document.getElementById('modalCandidateName').value.trim();

      if (number === '') {
        Swal.fire('ข้อผิดพลาด', 'กรุณาระบุหมายเลขผู้สมัคร', 'warning');
        return;
      }
      if (!name) {
        Swal.fire('ข้อผิดพลาด', 'กรุณาระบุชื่อ-นามสกุล ผู้สมัคร', 'warning');
        return;
      }

      const payload = {
        mode: mode,
        originalNumber: originalNumber,
        number: number,
        name: name,
        image: (activePhotoTab === 'url') ? document.getElementById('modalPhotoUrlInput').value.trim() : '',
        base64Image: (activePhotoTab === 'upload') ? tempBase64Photo : '',
        fileName: tempPhotoFileName
      };

      showLoading(true, 'กำลังบันทึกข้อมูลผู้สมัครลง ฐานข้อมูลกลาง...');
      google.script.run
        .withSuccessHandler((res) => {
          showLoading(false);
          if (res.success) {
            modalBsInstance.hide();
            Swal.fire({
              title: 'สำเร็จ!',
              text: res.message,
              icon: 'success',
              timer: 2000,
              showConfirmButton: false
            });
            if (Array.isArray(res.candidates)) {
              loadedCandidates = res.candidates;
              renderAdminCandidateList(loadedCandidates);
            } else {
              loadAdminCandidates();
            }
          } else {
            if (res.errorCode === 'DRIVE_AUTH_REQUIRED') {
              Swal.fire({
                icon: 'warning',
                title: 'ต้องการการอนุญาตสิทธิ์ Google Drive',
                html: '<div class="text-start fs-6 lh-base">' +
                      '<p class="mb-2">เนื่องจากระบบเพิ่งเพิ่มฟังก์ชันอัปโหลดไฟล์ไปยัง Google Drive บัญชี Google ผู้ดูแลต้องกดยอมรับสิทธิ์ครั้งแรกใน ฐานข้อมูลกลาง ก่อนครับ</p>' +
                      '<div class="p-2 bg-light rounded-2 border mb-3 small">' +
                      '<strong>วิธีเปิดสิทธิ์ (ทำครั้งเดียว):</strong><br>' +
                      '1. เปิด ฐานข้อมูลกลาง เลือกระบบเลือกตั้ง<br>' +
                      '2. ไปที่เมนู <strong> ระบบเลือกตั้ง</strong> ด้านบน<br>' +
                      '3. กด <strong> อนุญาตสิทธิ์ Google Drive (อัปโหลดรูป)</strong> แล้วกดยืนยันสิทธิ์' +
                      '</div>' +
                      '<p class="mb-0 text-muted">หรือท่านสามารถเลือก <strong>"ใช้วิธีวางลิงก์ URL รูปภาพแทน"</strong> เพื่อบันทึกผู้สมัครท่านนี้ได้ทันทีโดยไม่ต้องรอเปิดสิทธิ์ครับ</p>' +
                      '</div>',
                showDenyButton: true,
                confirmButtonText: 'เข้าใจแล้ว',
                denyButtonText: '<i class="fas fa-link me-1"></i> สลับไปใช้วางลิงก์ URL แทน',
                denyButtonColor: '#0d6efd'
              }).then(choice => {
                if (choice.isDenied) {
                  switchPhotoTab('url');
                  const urlInput = document.getElementById('modalPhotoUrlInput') || document.getElementById('candidatePhotoUrl');
                  if (urlInput) urlInput.focus();
                }
              });
              return;
            }
            Swal.fire('ข้อผิดพลาด', res.message, 'error');
          }
        })
        .withFailureHandler((err) => {
          showLoading(false);
          Swal.fire('ข้อผิดพลาดระบบ', 'ไม่สามารถบันทึกผู้สมัครได้: ' + err.message, 'error');
        })
        .saveCandidate(payload);
    }

    function confirmDeleteCandidate(candidateNumber) {
      const c = loadedCandidates.find(item => String(item.number).trim() === String(candidateNumber).trim());
      if (!c) return;

      Swal.fire({
        title: 'ยืนยันการลบผู้สมัคร?',
        html: `คุณต้องการลบผู้สมัคร <b>เบอร์ ${escapeHtml(c.number)} (${escapeHtml(c.name)})</b> ออกจากระบบใช่หรือไม่?<br><span class="text-danger small">* การกระทำนี้ไม่สามารถย้อนกลับได้</span>`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-trash-alt"></i> ยืนยันการลบ',
        cancelButtonText: 'ยกเลิก',
        reverseButtons: true
      }).then((result) => {
        if (result.isConfirmed) {
          showLoading(true, 'กำลังลบผู้สมัคร...');
          google.script.run
            .withSuccessHandler((res) => {
              showLoading(false);
              if (res.success) {
                Swal.fire({
                  title: 'สำเร็จ!',
                  text: res.message,
                  icon: 'success',
                  timer: 2000,
                  showConfirmButton: false
                });
                if (Array.isArray(res.candidates)) {
                  loadedCandidates = res.candidates;
                  renderAdminCandidateList(loadedCandidates);
                } else {
                  loadAdminCandidates();
                }
              } else {
                Swal.fire('ข้อผิดพลาด', res.message, 'error');
              }
            })
            .withFailureHandler((err) => {
              showLoading(false);
              Swal.fire('ข้อผิดพลาดระบบ', 'ไม่สามารถลบผู้สมัครได้: ' + err.message, 'error');
            })
            .deleteCandidate(c.number);
        }
      });
    }

    // ==================== NEW RESET & NEW ELECTION ROUND HANDLERS ====================

    function handleResetVotes() {
      const totalVoters = loadedCandidates.reduce((sum, c) => sum + (parseInt(c.score, 10) || 0), 0);
      const totalCands = loadedCandidates.length;

      Swal.fire({
        title: ' ยืนยันการรีเซ็ตคะแนนโหวต?',
        html: `
          <div class="text-start p-3 bg-light rounded-3 border mb-3">
            <div class="mb-2"><i class="fas fa-info-circle text-primary me-2"></i><b>สถานะปัจจุบัน:</b></div>
            <ul class="mb-0 ps-3 text-secondary">
              <li>จำนวนผู้ลงคะแนนทั้งหมด: <strong class="text-danger">${totalVoters.toLocaleString()} คะแนน</strong></li>
              <li>จำนวนผู้สมัครในระบบ: <strong class="text-dark">${totalCands} เบอร์</strong></li>
            </ul>
          </div>
          <div class="alert alert-warning small text-start mb-0">
            <i class="fas fa-exclamation-triangle me-1"></i> ระบบจะล้างประวัติการลงคะแนนในฐานข้อมูล <b>Logs</b> ทั้งหมด และปรับคะแนนสะสมของผู้สมัครทุกท่านเป็น <b>0</b> (รายชื่อผู้สมัครยังคงอยู่ครบถ้วน)
          </div>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ffc107',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<span class="text-dark fw-bold"><i class="fas fa-check me-1"></i> ยืนยัน รีเซ็ตคะแนนเป็น 0</span>',
        cancelButtonText: 'ยกเลิก',
        reverseButtons: true
      }).then((result) => {
        if (result.isConfirmed) {
          showLoading(true, 'กำลังรีเซ็ตคะแนนโหวตทั้งหมด...');
          google.script.run
            .withSuccessHandler((res) => {
              showLoading(false);
              if (res.success) {
                Swal.fire({
                  title: 'สำเร็จ!',
                  text: res.message,
                  icon: 'success',
                  timer: 2000,
                  showConfirmButton: false
                });
                if (Array.isArray(res.candidates)) {
                  loadedCandidates = res.candidates;
                  renderAdminCandidateList(loadedCandidates);
                } else {
                  loadAdminCandidates();
                }
              } else {
                Swal.fire('ข้อผิดพลาด', res.message, 'error');
              }
            })
            .withFailureHandler((err) => {
              showLoading(false);
              Swal.fire('ข้อผิดพลาดระบบ', 'ไม่สามารถรีเซ็ตคะแนนได้: ' + err.message, 'error');
            })
            .resetAllVotes();
        }
      });
    }

    function handleResetElectionRound() {
      const totalVoters = loadedCandidates.reduce((sum, c) => sum + (parseInt(c.score, 10) || 0), 0);
      const totalCands = loadedCandidates.length;

      Swal.fire({
        title: 'ล้างข้อมูลเพื่อเริ่มรอบการเลือกตั้งใหม่',
        html: `
          <div class="alert alert-danger text-start small mb-3 p-3">
            <div class="fw-bold fs-6 mb-2"><i class="fas fa-radiation-alt me-2"></i>คำเตือนความปลอดภัยขั้นสูงสุด!</div>
            <div>การกระทำนี้จะล้างข้อมูลถาวร:</div>
            <ul class="mb-0 ps-3 mt-1">
              <li>ประวัติการลงคะแนนใน <b>Logs</b> ทั้งหมด (${totalVoters.toLocaleString()} คะแนน)</li>
              <li>รายชื่อผู้สมัครในฐานข้อมูล <b>Candidates</b> ทั้งหมด (${totalCands} เบอร์)</li>
            </ul>
          </div>
          <div class="text-start bg-light p-3 rounded-3 border mb-3">
            <div class="form-check mb-2">
              <input class="form-check-input" type="checkbox" id="swal-keep-abstain" checked style="cursor: pointer;">
              <label class="form-check-label fw-bold text-dark" for="swal-keep-abstain" style="cursor: pointer;">
                คงรายชื่อ "เบอร์ 0 (ไม่ประสงค์ลงคะแนน)" ไว้
              </label>
              <div class="text-muted small ps-4">เก็บบัตรไม่ประสงค์ลงคะแนนไว้สำหรับรอบใหม่โดยไม่ต้องสร้างใหม่</div>
            </div>
            <hr class="my-2 text-muted">
            <div class="form-check">
              <input class="form-check-input border-danger" type="checkbox" id="swal-confirm-round-reset" style="cursor: pointer;">
              <label class="form-check-label text-danger fw-bold" for="swal-confirm-round-reset" style="cursor: pointer;">
                ยืนยันว่าต้องการล้างข้อมูลทั้งหมดเพื่อเริ่มลงสมัครรอบใหม่
              </label>
            </div>
          </div>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-redo-alt me-1"></i> ยืนยันเริ่มรอบใหม่',
        cancelButtonText: 'ยกเลิก',
        reverseButtons: true,
        preConfirm: () => {
          const confirmBox = document.getElementById('swal-confirm-round-reset');
          if (!confirmBox || !confirmBox.checked) {
            Swal.showValidationMessage('กรุณาติ๊กยืนยันความปลอดภัยในช่องสีแดงก่อนดำเนินการ');
            return false;
          }
          const keepAbstainBox = document.getElementById('swal-keep-abstain');
          return {
            keepAbstain: keepAbstainBox ? keepAbstainBox.checked : true
          };
        }
      }).then((result) => {
        if (result.isConfirmed && result.value) {
          const keepAbstain = result.value.keepAbstain;
          showLoading(true, 'กำลังล้างข้อมูลและเริ่มรอบการเลือกตั้งใหม่...');
          google.script.run
            .withSuccessHandler((res) => {
              showLoading(false);
              if (res.success) {
                Swal.fire({
                  title: 'สำเร็จ!',
                  text: res.message,
                  icon: 'success',
                  timer: 2500,
                  showConfirmButton: false
                });
                if (Array.isArray(res.candidates)) {
                  loadedCandidates = res.candidates;
                  renderAdminCandidateList(loadedCandidates);
                } else {
                  loadAdminCandidates();
                }
              } else {
                Swal.fire('ข้อผิดพลาด', res.message, 'error');
              }
            })
            .withFailureHandler((err) => {
              showLoading(false);
              Swal.fire('ข้อผิดพลาดระบบ', 'ไม่สามารถเริ่มรอบใหม่ได้: ' + err.message, 'error');
            })
            .resetElectionRound({ keepAbstain: keepAbstain });
        }
      });
    }

    function handleRefreshStudentCache() {
      showLoading(true, 'กำลังอัปเดตและสร้างแคชรายชื่อนักเรียน...');
      google.script.run
        .withSuccessHandler((res) => {
          showLoading(false);
          if (res.success) {
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: res.message,
              showConfirmButton: false,
              timer: 3000
            });
          } else {
            Swal.fire('แจ้งเตือน', res.message, 'warning');
          }
        })
        .withFailureHandler((err) => {
          showLoading(false);
          Swal.fire('ข้อผิดพลาดระบบ', err.message, 'error');
        })
        .refreshStudentCache();
    }
