/**
 * @fileoverview High-Performance Client Engine (CR80 300DPI Dual-Orientation, Custom PNG/JPG Template Import)
 * @author Senior ระบบฐานข้อมูลกลาง Architect
 */

// Global Application State (Encapsulated)
const App = {
  state: {
    currentView: 'generator', // Default view is now Card Generator
    students: [],
    teachers: [],
    oca: [],
    templates: [],
    specs: null,
    stats: {},
    systemStatus: null,
    selectedRole: 'student', // 'student' | 'teacher' | 'oca'
    selectedPerson: null,
    selectedTemplateId: 'tpl_student_portrait',
    activeSide: 'front', // 'front' | 'back'
    isFlipped: false
  },

  // Cache for loaded images
  imageCache: new Map(),

  // Key buffer for USB RFID Scanner detection
  rfidKeyBuffer: '',
  lastRfidKeyTime: 0,

  /**
   * Application Initializer
   */
  init() {
    console.log('[App] Initializing School ID Card Management System...');
    this.setupNavigation();
    this.setupRfidScannerListener();
    this.loadInitialData();
  },

  /**
   * Set up Global RFID USB Scanner Listener (Detects fast barcode/mifare keypad input)
   */
  setupRfidScannerListener() {
    window.addEventListener('keydown', (e) => {
      const activeEl = document.activeElement;
      if (activeEl && activeEl.tagName === 'INPUT' && activeEl.id !== 'modalMifareInput' && activeEl.type === 'text') {
        return;
      }

      const now = Date.now();
      if (now - this.lastRfidKeyTime > 300) {
        this.rfidKeyBuffer = '';
      }
      this.lastRfidKeyTime = now;

      if (e.key === 'Enter') {
        if (this.rfidKeyBuffer.length >= 4) {
          const scannedUid = this.rfidKeyBuffer.trim();
          this.handleRfidScanned(scannedUid);
          this.rfidKeyBuffer = '';
        }
      } else if (e.key && e.key.length === 1) {
        this.rfidKeyBuffer += e.key;
      }
    });
  },

  handleRfidScanned(rawUid) {
    console.log('[RFID Scanned]:', rawUid);
    const modal = document.getElementById('mifareModal');
    if (modal && modal.classList.contains('active')) {
      const input = document.getElementById('modalMifareInput');
      if (input) input.value = rawUid;
      this.showToast(`ตรวจพบ Mifare UID: ${rawUid}`, 'info');
      return;
    }

    const all = [...this.state.students, ...this.state.teachers, ...(this.state.oca || [])];
    const found = all.find(p => p.mifareUid && (p.mifareUid.toLowerCase() === rawUid.toLowerCase() || p.mifareUid === rawUid));
    if (found) {
      const isStudent = this.state.students.some(s => s.id === found.id);
      const isOca = (this.state.oca || []).some(o => o.id === found.id);
      this.state.selectedRole = isStudent ? 'student' : (isOca ? 'oca' : 'teacher');
      this.state.selectedPerson = found;
      this.state.selectedTemplateId = isStudent ? 'tpl_student_portrait' : (isOca ? 'tpl_oca_portrait' : 'tpl_teacher_portrait');
      this.navigateTo('generator');
      this.showToast(`พบข้อมูล: ${found.fullName} (${found.studentId || found.teacherId})`, 'success');
    } else {
      this.showToast(`สแกน Mifare UID: ${rawUid} (ยังไม่ได้ผูกกับบุคคลใด)`, 'info');
    }
  },

  setupNavigation() {
    document.querySelectorAll('.nav-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view) this.navigateTo(view);
      });
    });

    const mobileToggle = document.getElementById('mobileMenuBtn');
    const sidebar = document.querySelector('.app-sidebar');
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
      });
    }
  },

  navigateTo(viewName) {
    this.state.currentView = viewName;

    document.querySelectorAll('.nav-item-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });

    document.querySelectorAll('.view-section').forEach(view => {
      view.style.display = view.id === `view-${viewName}` ? 'block' : 'none';
    });

    const titleEl = document.getElementById('pageTitleText');
    if (titleEl) {
      const titles = {
        'generator': 'พิมพ์และออกบัตรประจำตัว (CR80 300DPI)',
        'template': 'นำเข้าและตั้งค่าเทมเพลต (หน้า - หลัง)',
        'data': 'จัดการข้อมูลนักเรียนและครู/บุคลากร'
      };
      titleEl.innerText = titles[viewName] || 'ระบบออกบัตรประจำตัว';
    }

    const sidebar = document.querySelector('.app-sidebar');
    if (sidebar) sidebar.classList.remove('mobile-open');

    if (viewName === 'generator') this.renderCardGeneratorView();
    if (viewName === 'template') this.renderTemplateEditorView();
    if (viewName === 'data') this.renderDataManagerView();
  },

  loadInitialData() {
    this.showLoading(true);

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          this.showLoading(false);
          if (res && res.success) {
            this.handleStateLoaded(res.data);
          } else {
            console.error('Initial state load failed:', res ? res.error : 'Unknown error');
            this.showToast('เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + (res ? res.error : ''), 'error');
          }
        })
        .withFailureHandler((err) => {
          this.showLoading(false);
          console.error('GAS RPC Error:', err);
          this.showToast('เชื่อมต่อเซิร์ฟเวอร์ขัดข้อง: ' + err.message, 'error');
        })
        .apiGetInitialState();
    } else {
      setTimeout(() => {
        this.showLoading(false);
        this.handleStateLoaded({
          students: [],
          teachers: [],
          templates: [
            {
              templateId: 'tpl_student_portrait',
              name: 'บัตรนักเรียน (แนวตั้ง)',
              role: 'student',
              orientation: 'portrait',
              width: 638,
              height: 1012,
              schoolTh: 'โรงเรียนสีตบุตรบำรุง',
              schoolEn: 'Sitabutr bamrung School',
              frontBgUrl: '',
              backBgUrl: ''
            },
            {
              templateId: 'tpl_teacher_portrait',
              name: 'บัตรครูและบุคลากร (แนวตั้ง)',
              role: 'teacher',
              orientation: 'portrait',
              width: 638,
              height: 1012,
              schoolTh: 'โรงเรียนสีตบุตรบำรุง',
              schoolEn: 'Sitabutr bamrung School',
              frontBgUrl: '',
              backBgUrl: ''
            }
          ]
        });
      }, 100);
    }
  },

  handleStateLoaded(data) {
    // บันทึก state เดิมก่อน reload
    const prevRole = this.state.selectedRole;
    const prevPersonId = this.state.selectedPerson ? this.state.selectedPerson.id : null;
    const prevView = this.state.currentView;

    this.state.students = data.students || [];
    this.state.teachers = data.teachers || [];
    this.state.oca = data.oca || [];
    this.state.templates = data.templates || [];
    this.state.specs = data.specs || {};
    this.state.systemStatus = data.systemStatus || null;

    // รับประกันว่ามี template OCA ใน state เสมอ
    if (!this.state.templates.some(t => t.role === 'oca')) {
      this.state.templates.push(
        {
          templateId: 'tpl_oca_portrait',
          name: 'บัตร OCA (แนวตั้ง) - โรงเรียนสีตบุตรบำรุง',
          role: 'oca',
          orientation: 'portrait',
          width: 638,
          height: 1012
        },
        {
          templateId: 'tpl_oca_landscape',
          name: 'บัตร OCA (แนวนอน) - โรงเรียนสีตบุตรบำรุง',
          role: 'oca',
          orientation: 'landscape',
          width: 1012,
          height: 638
        }
      );
    }

    // พยายามกู้ selectedPerson เดิมกลับมาจาก ID
    let restored = false;
    if (prevPersonId) {
      let list = [];
      if (prevRole === 'oca') list = this.state.oca;
      else if (prevRole === 'teacher') list = this.state.teachers;
      else list = this.state.students;

      const found = list.find(p => p.id === prevPersonId);
      if (found) {
        this.state.selectedPerson = found;
        this.state.selectedRole = prevRole;
        if (prevRole === 'oca') this.state.selectedTemplateId = 'tpl_oca_portrait';
        else if (prevRole === 'teacher') this.state.selectedTemplateId = 'tpl_teacher_portrait';
        else this.state.selectedTemplateId = 'tpl_student_portrait';
        restored = true;
      }
    }

    // ถ้าไม่พบคนเดิม ค่อย fallback ไปคนแรกตาม role เดิม
    if (!restored) {
      if (prevRole === 'oca' && this.state.oca.length > 0) {
        this.state.selectedPerson = this.state.oca[0];
        this.state.selectedRole = 'oca';
        this.state.selectedTemplateId = 'tpl_oca_portrait';
      } else if (prevRole === 'teacher' && this.state.teachers.length > 0) {
        this.state.selectedPerson = this.state.teachers[0];
        this.state.selectedRole = 'teacher';
        this.state.selectedTemplateId = 'tpl_teacher_portrait';
      } else if (this.state.students.length > 0) {
        this.state.selectedPerson = this.state.students[0];
        this.state.selectedRole = 'student';
        this.state.selectedTemplateId = 'tpl_student_portrait';
      } else if (this.state.teachers.length > 0) {
        this.state.selectedPerson = this.state.teachers[0];
        this.state.selectedRole = 'teacher';
        this.state.selectedTemplateId = 'tpl_teacher_portrait';
      } else if (this.state.oca.length > 0) {
        this.state.selectedPerson = this.state.oca[0];
        this.state.selectedRole = 'oca';
        this.state.selectedTemplateId = 'tpl_oca_portrait';
      }
    }

    // คง view เดิม ไม่ reset กลับไป generator
    if (prevView) this.state.currentView = prevView;

    const viewGen = document.getElementById('view-generator');
    if (viewGen) viewGen.style.display = 'block';

    this.populateCategoryFilter();
    this.filterAndPopulatePersonList();
    this.renderCardGeneratorView();
  },

  getActiveTemplate() {
    let tpl = this.state.templates.find(t => t.templateId === this.state.selectedTemplateId);
    if (!tpl || tpl.role !== this.state.selectedRole) {
      tpl = this.state.templates.find(t => t.role === this.state.selectedRole && t.orientation === 'portrait')
         || this.state.templates.find(t => t.role === this.state.selectedRole)
         || this.state.templates[0];
    }
    return tpl;
  },

  // =========================================================================
  // FILE IMPORT & TEMPLATE HANDLER (PNG & JPG - FRONT & BACK)
  // =========================================================================

  /**
   * Handle File Upload (PNG / JPG) for Front or Back template background
   */
  handleTemplateFileUpload(event, side) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (!file.type.match('image.*')) {
      alert('กรุณาเลือกไฟล์รูปภาพที่เป็นนามสกุล .PNG หรือ .JPG');
      return;
    }

    const tpl = this.getActiveTemplate();
    if (!tpl) return;

    const oldUrl = side === 'front' ? (tpl.frontBgUrl || '') : (tpl.backBgUrl || '');
    const mimeType = file.type || 'image/png';
    const category = side === 'front' ? 'template_front' : 'template_back';

    this.showLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64Data = e.target.result;

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler((res) => {
            this.showLoading(false);
            if (res && res.success && res.data) {
              if (side === 'front') tpl.frontBgUrl = res.data.url;
              else tpl.backBgUrl = res.data.url;

              this.imageCache.delete(oldUrl);
              this.imageCache.delete(res.data.url);

              this.updateTemplateEditorForm();
              this.renderTemplateEditorView();
              this.showToast(`บันทึกภาพเทมเพลต${side === 'front' ? 'ด้านหน้า' : 'ด้านหลัง'}สำเร็จ`, 'success');
            } else {
              this.showToast('อัปโหลดเทมเพลตไม่สำเร็จ: ' + (res ? res.error : 'Unknown error'), 'error');
            }
          })
          .withFailureHandler((err) => {
            this.showLoading(false);
            this.showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
          })
          .apiUploadImage(category, tpl.templateId, base64Data, mimeType, oldUrl);
      } else {
        if (side === 'front') tpl.frontBgUrl = base64Data;
        else tpl.backBgUrl = base64Data;
        this.showLoading(false);
        this.updateTemplateEditorForm();
        this.renderTemplateEditorView();
        this.showToast(`นำเข้าภาพเทมเพลต${side === 'front' ? 'ด้านหน้า' : 'ด้านหลัง'}เรียบร้อยแล้ว (Standalone)`, 'success');
      }
    };

    reader.readAsDataURL(file);
  },

  /**
   * Clear uploaded custom template background
   */
  clearTemplateBackground(side) {
    const tpl = this.getActiveTemplate();
    if (!tpl) return;

    if (side === 'front') {
      tpl.frontBgUrl = '';
      const input = document.getElementById('frontBgFileInput');
      if (input) input.value = '';
    } else {
      tpl.backBgUrl = '';
      const input = document.getElementById('backBgFileInput');
      if (input) input.value = '';
    }

    this.updateTemplateEditorForm();
    this.renderTemplateEditorView();
    this.showToast(`รีเซ็ตภาพเทมเพลต${side === 'front' ? 'ด้านหน้า' : 'ด้านหลัง'}แล้ว`, 'info');
  },

  updateTemplateEditorForm() {
    const tpl = this.getActiveTemplate();
    if (!tpl) return;

    const thInput = document.getElementById('tplSchoolThInput');
    const enInput = document.getElementById('tplSchoolEnInput');
    const frontBadge = document.getElementById('frontBgStatusBadge');
    const backBadge = document.getElementById('backBgStatusBadge');

    if (thInput) thInput.value = tpl.schoolTh || 'โรงเรียนสีตบุตรบำรุง';
    if (enInput) enInput.value = tpl.schoolEn || 'Sitabutr bamrung School';

    if (frontBadge) {
      frontBadge.innerText = tpl.frontBgUrl ? ' นำเข้าไฟล์แล้ว' : 'ใช้ค่าเริ่มต้น';
      frontBadge.style.color = tpl.frontBgUrl ? '#16a34a' : 'var(--text-muted)';
      frontBadge.style.fontWeight = tpl.frontBgUrl ? '600' : 'normal';
    }

    if (backBadge) {
      backBadge.innerText = tpl.backBgUrl ? ' นำเข้าไฟล์แล้ว' : 'ใช้ค่าเริ่มต้น';
      backBadge.style.color = tpl.backBgUrl ? '#16a34a' : 'var(--text-muted)';
      backBadge.style.fontWeight = tpl.backBgUrl ? '600' : 'normal';
    }
  },

  saveCurrentTemplate() {
    const tpl = this.getActiveTemplate();
    if (!tpl) return;

    this.showLoading(true);
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          this.showLoading(false);
          this.showToast('บันทึกเทมเพลตลงระบบเรียบร้อยแล้ว', 'success');
        })
        .withFailureHandler((err) => {
          this.showLoading(false);
          this.showToast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
        })
        .apiSaveTemplate(tpl);
    } else {
      this.showLoading(false);
      this.showToast('บันทึกเทมเพลตเรียบร้อยแล้ว (Standalone)', 'success');
    }
  },

  /**
   * Handle File Upload (PNG / JPG) for Front or Back template background from Generator View
   */
  handleGeneratorTemplateUpload(event, side) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (!file.type.match('image.*')) {
      alert('กรุณาเลือกไฟล์รูปภาพที่เป็นนามสกุล .PNG หรือ .JPG');
      event.target.value = '';
      return;
    }

    const MAX_SIZE = 1 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      const sizeMB = (file.size / 1024 / 1024).toFixed(2);
      this.showToast('ไฟล์ขนาด ' + sizeMB + ' MB เกินกำหนด — กรุณาใช้ไฟล์ไม่เกิน 1 MB', 'error');
      event.target.value = '';
      return;
    }

    const tpl = this.getActiveTemplate();
    if (!tpl) return;

    const oldUrl = side === 'front' ? (tpl.frontBgUrl || '') : (tpl.backBgUrl || '');
    const mimeType = file.type || 'image/png';
    const category = side === 'front' ? 'template_front' : 'template_back';

    this.showLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64Data = e.target.result;

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler((res) => {
            this.showLoading(false);
            if (res && res.success && res.data) {
              if (side === 'front') tpl.frontBgUrl = res.data.url;
              else tpl.backBgUrl = res.data.url;

              this.imageCache.delete(oldUrl);
              this.imageCache.delete(res.data.url);

              this.updateGeneratorTemplateBadges();
              this.renderCardGeneratorView();
              this.showToast(`บันทึกภาพเทมเพลต${side === 'front' ? 'ด้านหน้า' : 'ด้านหลัง'}สำเร็จ`, 'success');
            } else {
              this.showToast('อัปโหลดเทมเพลตไม่สำเร็จ: ' + (res ? res.error : 'Unknown error'), 'error');
            }
          })
          .withFailureHandler((err) => {
            this.showLoading(false);
            this.showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
          })
          .apiUploadImage(category, tpl.templateId, base64Data, mimeType, oldUrl);
      } else {
        if (side === 'front') tpl.frontBgUrl = base64Data;
        else tpl.backBgUrl = base64Data;
        this.showLoading(false);
        this.updateGeneratorTemplateBadges();
        this.renderCardGeneratorView();
        this.showToast(`นำเข้าภาพเทมเพลต${side === 'front' ? 'ด้านหน้า' : 'ด้านหลัง'}เรียบร้อยแล้ว (Standalone)`, 'success');
      }
    };

    reader.readAsDataURL(file);
  },

  /**
   * Clear template background from Generator View
   */
  clearGeneratorTemplateBackground(side) {
    const tpl = this.getActiveTemplate();
    if (!tpl) return;

    const oldUrl = side === 'front' ? (tpl.frontBgUrl || '') : (tpl.backBgUrl || '');
    if (side === 'front') {
      tpl.frontBgUrl = '';
      const input = document.getElementById('genFrontBgFileInput');
      if (input) input.value = '';
    } else {
      tpl.backBgUrl = '';
      const input = document.getElementById('genBackBgFileInput');
      if (input) input.value = '';
    }

    if (oldUrl) {
      this.imageCache.delete(oldUrl);
    }

    this.updateGeneratorTemplateBadges();
    this.renderCardGeneratorView();

    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run.apiSaveTemplate(tpl);
    }
    this.showToast(`รีเซ็ตภาพเทมเพลต${side === 'front' ? 'ด้านหน้า' : 'ด้านหลัง'}เป็นค่าเริ่มต้นแล้ว`, 'info');
  },

  /**
   * Update Generator Template Badges and Role Label
   */
  updateGeneratorTemplateBadges() {
    const tpl = this.getActiveTemplate();
    const role = this.state.selectedRole;

    const roleText = document.getElementById('genTemplateRoleText');
    if (roleText) {
      if (role === 'oca') roleText.innerText = 'บัตร OCA';
      else if (role === 'student') roleText.innerText = 'บัตรนักเรียน';
      else roleText.innerText = 'บัตรครู/บุคลากร';
    }

    const frontBadge = document.getElementById('genFrontBgBadge');
    if (frontBadge && tpl) {
      if (tpl.frontBgUrl) {
        frontBadge.innerText = ' มีเทมเพลต';
        frontBadge.style.background = '#dcfce7';
        frontBadge.style.color = '#15803d';
        frontBadge.style.fontWeight = '600';
      } else {
        frontBadge.innerText = 'ค่าเริ่มต้น';
        frontBadge.style.background = '#e2e8f0';
        frontBadge.style.color = '#475569';
        frontBadge.style.fontWeight = 'normal';
      }
    }

    const backBadge = document.getElementById('genBackBgBadge');
    if (backBadge && tpl) {
      if (tpl.backBgUrl) {
        backBadge.innerText = ' มีเทมเพลต';
        backBadge.style.background = '#dcfce7';
        backBadge.style.color = '#15803d';
        backBadge.style.fontWeight = '600';
      } else {
        backBadge.innerText = 'ค่าเริ่มต้น';
        backBadge.style.background = '#e2e8f0';
        backBadge.style.color = '#475569';
        backBadge.style.fontWeight = 'normal';
      }
    }
  },

  // =========================================================================
  // HIGH-RES CR80 300DPI CANVAS RENDER ENGINE
  // =========================================================================

  async loadImage(url) {
    if (!url) return null;
    if (this.imageCache.has(url)) {
      return this.imageCache.get(url);
    }

    // 1. Data URL (Base64) - โหลดตรงทันที 100% CORS-free
    if (url.startsWith('data:')) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.imageCache.set(url, img);
          resolve(img);
        };
        img.onerror = () => resolve(null);
        img.src = url;
      });
    }

    // 2. Google Drive URL - ห้ามโหลดตรงด้วย crossOrigin เพราะ Drive 302 redirect ไม่มี CORS header
    // ให้วิ่งผ่าน apiGetImageBase64 บนเซิร์ฟเวอร์โดยตรงเพื่อได้ Base64 ที่ไม่มีปัญหา CORS 100%
    const isDriveUrl = url.includes('drive.google.com') || url.includes('thumbnail?id=') || /^[a-zA-Z0-9-_]{25,}$/.test(url);
    if (isDriveUrl) {
      if (typeof google === 'undefined' || !google.script || !google.script.run) {
        return null;
      }

      return new Promise((resolve) => {
        google.script.run
          .withSuccessHandler((res) => {
            if (res && res.success && res.data) {
              const img = new Image();
              img.onload = () => {
                this.imageCache.set(url, img);
                resolve(img);
              };
              img.onerror = () => resolve(null);
              img.src = res.data;
            } else {
              resolve(null);
            }
          })
          .withFailureHandler(() => resolve(null))
          .apiGetImageBase64(url);
      });
    }

    // 3. รูปภาพจากภายนอกทั่วไป (เช่น postimg, cdn) ให้โหลดแบบ crossOrigin
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.imageCache.set(url, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  },

  async renderCardToCanvas(canvas, person, template, side = 'front') {
    if (!canvas || !person || !template) return;

    const ctx = canvas.getContext('2d');
    const isPortrait = template.orientation !== 'landscape';
    const width = isPortrait ? 638 : 1012;
    const height = isPortrait ? 1012 : 638;

    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);

    if (side === 'front') {
      await this.drawCardFront(ctx, person, template, width, height, isPortrait);
    } else {
      await this.drawCardBack(ctx, person, template, width, height, isPortrait);
    }
  },

  async drawCardFront(ctx, person, template, width, height, isPortrait) {
    const isTeacher = person && person.studentId ? false : (person && person.teacherId ? true : (template.role === 'teacher' || template.role === 'oca'));

    // 1. Background (Custom Uploaded Template or Default School Gradient)
    if (template.frontBgUrl) {
      const customBg = await this.loadImage(template.frontBgUrl);
      if (customBg) {
        ctx.drawImage(customBg, 0, 0, width, height);
      }
    } else {
      // Default School Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(0.5, '#f8fafc');
      bgGrad.addColorStop(1, '#edf2f7');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Navy Curved Top Header
      ctx.save();
      ctx.fillStyle = '#1c2052';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width, 0);
      if (isPortrait) {
        ctx.lineTo(width, 130);
        ctx.bezierCurveTo(width * 0.7, 135, width * 0.3, 210, 0, 225);
      } else {
        ctx.lineTo(width, 100);
        ctx.bezierCurveTo(width * 0.7, 105, width * 0.3, 120, 0, 125);
      }
      ctx.closePath();
      ctx.fill();

      // Header white stroke
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (isPortrait) {
        ctx.moveTo(width, 130);
        ctx.bezierCurveTo(width * 0.7, 135, width * 0.3, 210, 0, 225);
      } else {
        ctx.moveTo(width, 100);
        ctx.bezierCurveTo(width * 0.7, 105, width * 0.3, 120, 0, 125);
      }
      ctx.stroke();
      ctx.restore();

      // School Logo
      const logoImg = await this.loadImage('../../assets/school-logo.png');
      if (logoImg) {
        if (isPortrait) {
          ctx.drawImage(logoImg, 35, 20, 105, 105);
        } else {
          ctx.drawImage(logoImg, 35, 12, 80, 80);
        }
      }

      // Header Titles
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      const schoolTh = template.schoolTh || 'โรงเรียนสีตบุตรบำรุง';
      const schoolEn = template.schoolEn || 'Sitabutr bamrung School';

      if (isPortrait) {
        ctx.font = '700 28px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
        ctx.fillText(schoolTh, 160, 65);

        ctx.strokeStyle = '#eff6ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(160, 75);
        ctx.lineTo(580, 75);
        ctx.stroke();

        ctx.font = '400 20px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
        ctx.fillText(schoolEn, 162, 102);
      } else {
        ctx.font = '700 26px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
        ctx.fillText(schoolTh, 130, 50);
        ctx.font = '400 18px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
        ctx.fillText(schoolEn, 130, 76);
      }

      // Navy Curved Bottom Footer
      ctx.save();
      ctx.fillStyle = '#1c2052';
      ctx.beginPath();
      if (isPortrait) {
        ctx.moveTo(0, height);
        ctx.lineTo(width, height);
        ctx.lineTo(width, height - 130);
        ctx.bezierCurveTo(width * 0.7, height - 120, width * 0.3, height - 50, 0, height - 40);
      } else {
        ctx.moveTo(0, height);
        ctx.lineTo(width, height);
        ctx.lineTo(width, height - 80);
        ctx.bezierCurveTo(width * 0.7, height - 70, width * 0.3, height - 30, 0, height - 20);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (isPortrait) {
        ctx.moveTo(width, height - 130);
        ctx.bezierCurveTo(width * 0.7, height - 120, width * 0.3, height - 50, 0, height - 40);
      } else {
        ctx.moveTo(width, height - 80);
        ctx.bezierCurveTo(width * 0.7, height - 70, width * 0.3, height - 30, 0, height - 20);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Photo (ขนาดและตำแหน่งเท่ากัน 100% ทั้งครูและนักเรียน)
    const photoUrl = person.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80';
    const photoImg = await this.loadImage(photoUrl);

    // ขนาดและพิกัดรูปถ่ายเหมือนกันทุกประการ
    const photoBox = isPortrait
      ? { x: 194, y: 185, w: 250, h: 320 }
      : { x: 50, y: 145, w: 230, h: 300 };

    if (photoImg) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(photoBox.x - 3, photoBox.y - 3, photoBox.w + 6, photoBox.h + 6);
      ctx.restore();

      ctx.drawImage(photoImg, photoBox.x, photoBox.y, photoBox.w, photoBox.h);
    }

    // Helper for formatting citizen ID to 1-7399-00383-48-8
    const formatCitizenId = (id) => {
      if (!id) return '';
      const clean = String(id).replace(/[^0-9]/g, '');
      if (clean.length === 13) {
        return `${clean[0]}-${clean.slice(1, 5)}-${clean.slice(5, 10)}-${clean.slice(10, 12)}-${clean[12]}`;
      }
      return String(id);
    };

    // 3. Body Text Fields (Calibrated High-Legibility Typography with Zero Collision)
    const fontPrimary = '"Prompt", "Sarabun", "Tahoma", "Arial", sans-serif';
    ctx.fillStyle = '#000000';

    if (isPortrait) {
      if (!isTeacher) {
        // --- STUDENT PORTRAIT CARD (ขนาดฟอนต์หัวข้อเท่ากันทุกบรรทัด 28px) ---
        const fields = [
          { label: 'ชื่อ - สกุล :', labelSize: 28, val: person.fullName || '', valSize: 29, y: 590 },
          { label: 'ระดับชั้น :', labelSize: 28, val: person.level || '', valSize: 29, y: 660 },
          { label: 'เลขประจำตัว :', labelSize: 28, val: person.studentId || '', valSize: 30, y: 730 },
          { label: 'เลขประจำตัวประชาชน :', labelSize: 28, val: formatCitizenId(person.citizenId), valSize: 29, y: 800 }
        ];

        // คำนวณอัตราส่วน Auto-Fit สำหรับทั้งบัตรพร้อมกัน ป้องกันข้อความชนกัน 100%
        let cardScale = 1.0;
        const availableWidth = 540; // 595 - 45 - 10px buffer

        fields.forEach(f => {
          if (f.val) {
            ctx.font = `700 ${f.labelSize}px ${fontPrimary}`;
            const lWidth = ctx.measureText(f.label).width;

            ctx.font = `700 ${f.valSize}px ${fontPrimary}`;
            const vWidth = ctx.measureText(f.val).width;

            if (lWidth + vWidth + 20 > availableWidth) {
              const ratio = (availableWidth - 20) / (lWidth + vWidth);
              if (ratio < cardScale) cardScale = ratio;
            }
          }
        });
        cardScale = Math.max(0.70, Math.min(1.0, cardScale));

        // วาดข้อความทั้งหมดโดยใช้ scale เดียวกันทั้งบัตร
        fields.forEach(f => {
          const lSize = Math.round(f.labelSize * cardScale);
          const vSize = Math.round(f.valSize * cardScale);

          ctx.textAlign = 'left';
          ctx.font = `700 ${lSize}px ${fontPrimary}`;
          ctx.fillText(f.label, 45, f.y);

          if (f.val) {
            ctx.textAlign = 'right';
            ctx.font = `700 ${vSize}px ${fontPrimary}`;
            ctx.fillText(f.val, 595, f.y);
          }
        });

      } else {
        // --- TEACHER & OCA PORTRAIT CARD (ขนาดฟอนต์หัวข้อเท่ากันทุกบรรทัด 27px) ---
        const fields = [
          { label: 'ชื่อ - สกุล :', labelSize: 27, val: person.fullName || '', valSize: 28, y: 558 },
          { label: 'Name-surname :', labelSize: 24, val: person.fullNameEn || '', valSize: 25, y: 616 },
          { label: 'ตำแหน่ง :', labelSize: 27, val: person.position || '', valSize: 27, y: 674 },
          { label: 'รหัสประจำตัวบุคลากร :', labelSize: 27, val: person.teacherId || '', valSize: 29, y: 732 },
          { label: 'เลขประจำตัวประชาชน :', labelSize: 27, val: formatCitizenId(person.citizenId), valSize: 28, y: 790 }
        ];

        // คำนวณอัตราส่วน Auto-Fit สำหรับทั้งบัตรพร้อมกัน ป้องกันข้อความชนกัน 100%
        let cardScale = 1.0;
        const availableWidth = 540; // 595 - 45 - 10px buffer

        fields.forEach(f => {
          if (f.val) {
            ctx.font = `700 ${f.labelSize}px ${fontPrimary}`;
            const lWidth = ctx.measureText(f.label).width;

            ctx.font = `700 ${f.valSize}px ${fontPrimary}`;
            const vWidth = ctx.measureText(f.val).width;

            if (lWidth + vWidth + 20 > availableWidth) {
              const ratio = (availableWidth - 20) / (lWidth + vWidth);
              if (ratio < cardScale) cardScale = ratio;
            }
          }
        });
        cardScale = Math.max(0.70, Math.min(1.0, cardScale));

        // วาดข้อความทั้งหมดโดยใช้ scale เดียวกันทั้งบัตร
        fields.forEach(f => {
          const lSize = Math.round(f.labelSize * cardScale);
          const vSize = Math.round(f.valSize * cardScale);

          ctx.textAlign = 'left';
          ctx.font = `700 ${lSize}px ${fontPrimary}`;
          ctx.fillText(f.label, 45, f.y);

          if (f.val) {
            ctx.textAlign = 'right';
            ctx.font = `700 ${vSize}px ${fontPrimary}`;
            ctx.fillText(f.val, 595, f.y);
          }
        });
      }
    } else {
      // --- LANDSCAPE CARD ---
      if (!isTeacher) {
        // Student Landscape
        const fields = [
          { label: 'ชื่อ - สกุล :', labelSize: 28, val: person.fullName || '', valSize: 29, y: 205 },
          { label: 'ระดับชั้น :', labelSize: 28, val: person.level || '', valSize: 29, y: 270 },
          { label: 'เลขประจำตัว :', labelSize: 28, val: person.studentId || '', valSize: 30, y: 335 },
          { label: 'เลขประจำตัวประชาชน :', labelSize: 28, val: formatCitizenId(person.citizenId), valSize: 29, y: 400 }
        ];

        let cardScale = 1.0;
        const availableWidth = 640; // 960 - 310 - 10px buffer

        fields.forEach(f => {
          if (f.val) {
            ctx.font = `700 ${f.labelSize}px ${fontPrimary}`;
            const lWidth = ctx.measureText(f.label).width;

            ctx.font = `700 ${f.valSize}px ${fontPrimary}`;
            const vWidth = ctx.measureText(f.val).width;

            if (lWidth + vWidth + 20 > availableWidth) {
              const ratio = (availableWidth - 20) / (lWidth + vWidth);
              if (ratio < cardScale) cardScale = ratio;
            }
          }
        });
        cardScale = Math.max(0.70, Math.min(1.0, cardScale));

        fields.forEach(f => {
          const lSize = Math.round(f.labelSize * cardScale);
          const vSize = Math.round(f.valSize * cardScale);

          ctx.textAlign = 'left';
          ctx.font = `700 ${lSize}px ${fontPrimary}`;
          ctx.fillText(f.label, 310, f.y);

          if (f.val) {
            ctx.textAlign = 'right';
            ctx.font = `700 ${vSize}px ${fontPrimary}`;
            ctx.fillText(f.val, 960, f.y);
          }
        });

      } else {
        // Teacher Landscape
        const fields = [
          { label: 'ชื่อ - สกุล :', labelSize: 27, val: person.fullName || '', valSize: 28, y: 185 },
          { label: 'Name-surname :', labelSize: 24, val: person.fullNameEn || '', valSize: 25, y: 240 },
          { label: 'ตำแหน่ง :', labelSize: 27, val: person.position || '', valSize: 27, y: 295 },
          { label: 'รหัสบุคลากร :', labelSize: 27, val: person.teacherId || '', valSize: 29, y: 350 },
          { label: 'เลขประจำตัวประชาชน :', labelSize: 27, val: formatCitizenId(person.citizenId), valSize: 28, y: 405 }
        ];

        let cardScale = 1.0;
        const availableWidth = 640; // 960 - 310 - 10px buffer

        fields.forEach(f => {
          if (f.val) {
            ctx.font = `700 ${f.labelSize}px ${fontPrimary}`;
            const lWidth = ctx.measureText(f.label).width;

            ctx.font = `700 ${f.valSize}px ${fontPrimary}`;
            const vWidth = ctx.measureText(f.val).width;

            if (lWidth + vWidth + 20 > availableWidth) {
              const ratio = (availableWidth - 20) / (lWidth + vWidth);
              if (ratio < cardScale) cardScale = ratio;
            }
          }
        });
        cardScale = Math.max(0.70, Math.min(1.0, cardScale));

        fields.forEach(f => {
          const lSize = Math.round(f.labelSize * cardScale);
          const vSize = Math.round(f.valSize * cardScale);

          ctx.textAlign = 'left';
          ctx.font = `700 ${lSize}px ${fontPrimary}`;
          ctx.fillText(f.label, 310, f.y);

          if (f.val) {
            ctx.textAlign = 'right';
            ctx.font = `700 ${vSize}px ${fontPrimary}`;
            ctx.fillText(f.val, 960, f.y);
          }
        });
      }
    }
  },

  async drawCardBack(ctx, person, template, width, height, isPortrait) {
    const isTeacher = person && person.studentId ? false : (person && person.teacherId ? true : (template.role === 'teacher' || template.role === 'oca'));

    if (template.backBgUrl) {
      const customBackBg = await this.loadImage(template.backBgUrl);
      if (customBackBg) {
        ctx.drawImage(customBackBg, 0, 0, width, height);
      }
      return; // เมื่อมีภาพเทมเพลตด้านหลัง ให้แสดงเฉพาะภาพเทมเพลต ไม่วาดข้อความ/บาร์โค้ดทับ
    }

    // Default System Design (เมื่อไม่มีภาพเทมเพลตด้านหลัง)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    this.drawRoundedRect(ctx, 16, 16, width - 32, height - 32, 12, false, true);

    // Title
    ctx.fillStyle = '#1c2052';
    ctx.font = '700 24px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
    ctx.textAlign = 'center';
    const headerTitle = isTeacher ? 'ข้อกำหนดการใช้บัตรประจำตัวบุคลากร' : 'ข้อกำหนดการใช้บัตรประจำตัวนักเรียน';
    ctx.fillText(headerTitle, width / 2, 55);

    ctx.strokeStyle = '#00b4d8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 120, 68);
    ctx.lineTo(width / 2 + 120, 68);
    ctx.stroke();

    // Rules
    ctx.fillStyle = '#334155';
    ctx.font = '400 19px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
    ctx.textAlign = 'left';

    const rules = isTeacher ? [
      '1. บัตรนี้เป็นเอกสารประจำตัวครูและบุคลากร โรงเรียนสีตบุตรบำรุง',
      '2. ใช้สำหรับผ่านประตู เข้า-ออกอาคาร และระบบสารสนเทศ',
      '3. เป็นกรรมสิทธิ์ของโรงเรียน ต้องส่งคืนเมื่อพ้นสภาพการทำงาน',
      '4. หากพบเห็นบัตรนี้ กรุณาส่งคืนโรงเรียนสีตบุตรบำรุง'
    ] : [
      '1. บัตรนี้เป็นเอกสารแสดงตนของนักเรียนโรงเรียนสีตบุตรบำรุง',
      '2. ต้องพกบัตรนี้มาโรงเรียนทุกวันและแสดงต่อครูเมื่อได้รับการร้องขอ',
      '3. ใช้สำหรับบันทึกเวลาเรียน ยืมหนังสือ และบริการสารสนเทศ',
      '4. หากบัตรชำรุดหรือสูญหาย ให้ติดต่อฝ่ายธุรการทันที'
    ];

    let startY = 105;
    rules.forEach(rule => {
      ctx.fillText(rule, isPortrait ? 40 : 60, startY);
      startY += 30;
    });

    // Signature (from Central Signatories Registry + optional Electronic Signature PNG)
    const dirSig = (window.SitabutrAPI && typeof window.SitabutrAPI.getSignatory === 'function')
      ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง')
      : { formattedName: '( ............................................................ )', title: 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง', signatureData: '' };
    if (dirSig.signatureData) {
      try {
        const sigImg = await this.loadImage(dirSig.signatureData);
        if (sigImg) {
          const maxW = 160, maxH = 44;
          const ratio = Math.min(maxW / (sigImg.width || maxW), maxH / (sigImg.height || maxH));
          const dw = Math.round((sigImg.width || maxW) * ratio);
          const dh = Math.round((sigImg.height || maxH) * ratio);
          ctx.drawImage(sigImg, (width - dw) / 2, startY + 2, dw, dh);
        }
      } catch (_e) {}
    }
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 20px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dirSig.formattedName, width / 2, startY + 45);
    ctx.font = '400 18px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
    ctx.fillText(dirSig.title || 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง', width / 2, startY + 70);

    // Mifare UID & Barcode / QR Code (แสดงเฉพาะเมื่อใช้เทมเพลตเริ่มต้น)
    const mifareUid = person.mifareUid || 'E284920A';
    const cardId = person.studentId || person.teacherId || '31541';

    const barcodeY = isPortrait ? height - 210 : height - 150;
    this.drawSimpleBarcode(ctx, cardId, width / 2 - 130, barcodeY, 260, 46);

    ctx.font = '600 16px monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.fillText(`ID: ${cardId}`, width / 2, barcodeY + 62);

    const qrCanvas = this.generateQrCodeCanvas(mifareUid, 90);
    if (qrCanvas) {
      const qrY = isPortrait ? height - 120 : height - 100;
      ctx.drawImage(qrCanvas, width / 2 - 35, qrY, 70, 70);
    }

    ctx.font = '500 15px "TH Sarabun PSK", "TH Sarabun New", "Sarabun", sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText(`Mifare 1K UID: ${mifareUid} (13.56 MHz)`, width / 2, height - 20);
  },

  drawRoundedRect(ctx, x, y, width, height, radius, fill = false, stroke = true) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  },

  generateQrCodeCanvas(text, size = 100) {
    try {
      if (typeof qrcode !== 'undefined') {
        const qr = qrcode(0, 'M');
        qr.addData(text);
        qr.make();
        const moduleCount = qr.getModuleCount();
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const tileW = size / moduleCount;
        const tileH = size / moduleCount;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);

        ctx.fillStyle = '#1c2052';
        for (let row = 0; row < moduleCount; row++) {
          for (let col = 0; col < moduleCount; col++) {
            if (qr.isDark(row, col)) {
              ctx.fillRect(col * tileW, row * tileH, tileW + 0.5, tileH + 0.5);
            }
          }
        }
        return canvas;
      }
    } catch (e) {
      console.warn('QR Code generation error:', e);
    }
    return null;
  },

  drawSimpleBarcode(ctx, text, x, y, width, height) {
    ctx.save();
    ctx.fillStyle = '#111827';
    let currentX = x;
    const barWidth = 2.5;

    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
    }

    const pattern = Math.abs(hash).toString(2).padStart(32, '1');
    const totalBars = Math.floor(width / (barWidth * 1.8));

    for (let i = 0; i < totalBars; i++) {
      const bit = pattern[i % pattern.length];
      if (bit === '1') {
        const w = (i % 3 === 0) ? barWidth * 1.8 : barWidth;
        ctx.fillRect(currentX, y, w, height);
      }
      currentX += barWidth * 1.8;
    }
    ctx.restore();
  },

  // =========================================================================
  // CARD GENERATOR & BATCH PRINT VIEW
  // =========================================================================

  /**
   * Calculate numerical progression rank for classrooms
   */
  getClassroomRank(className) {
    if (!className) return 999999;
    const str = String(className).trim().toLowerCase();
    let baseRank = 50000;

    if (/เตรียม/i.test(str)) baseRank = 1000;
    else if (/อ(นุบาล)?\s*\.?\s*1/i.test(str)) baseRank = 2000;
    else if (/อ(นุบาล)?\s*\.?\s*2/i.test(str)) baseRank = 3000;
    else if (/อ(นุบาล)?\s*\.?\s*3/i.test(str)) baseRank = 4000;
    else if (/อนุบาล/i.test(str)) baseRank = 2500;
    else if (/ป(ระถม)?\s*\.?\s*1/i.test(str)) baseRank = 10000;
    else if (/ป(ระถม)?\s*\.?\s*2/i.test(str)) baseRank = 20000;
    else if (/ป(ระถม)?\s*\.?\s*3/i.test(str)) baseRank = 30000;
    else if (/ป(ระถม)?\s*\.?\s*4/i.test(str)) baseRank = 40000;
    else if (/ป(ระถม)?\s*\.?\s*5/i.test(str)) baseRank = 50000;
    else if (/ป(ระถม)?\s*\.?\s*6/i.test(str)) baseRank = 60000;
    else if (/ม(ัธยม)?\s*\.?\s*1/i.test(str)) baseRank = 100000;
    else if (/ม(ัธยม)?\s*\.?\s*2/i.test(str)) baseRank = 200000;
    else if (/ม(ัธยม)?\s*\.?\s*3/i.test(str)) baseRank = 300000;
    else if (/ม(ัธยม)?\s*\.?\s*4/i.test(str)) baseRank = 400000;
    else if (/ม(ัธยม)?\s*\.?\s*5/i.test(str)) baseRank = 500000;
    else if (/ม(ัธยม)?\s*\.?\s*6/i.test(str)) baseRank = 600000;

    const roomMatch = str.match(/\/(\d+)/);
    const roomNo = roomMatch ? parseInt(roomMatch[1], 10) : 0;
    return baseRank + roomNo;
  },

  /**
   * Populate Classroom (Students) or Position (Teachers/OCA) Filter Dropdown
   */
  populateCategoryFilter() {
    const role = this.state.selectedRole;
    let list = [];
    if (role === 'oca') list = this.state.oca || [];
    else if (role === 'teacher') list = this.state.teachers || [];
    else list = this.state.students || [];

    const filterSelect = document.getElementById('genCategoryFilter');
    const filterLabel = document.getElementById('genCategoryFilterLabel');
    const searchLabel = document.getElementById('genSearchLabel');

    if (filterLabel) {
      filterLabel.innerText = (role === 'student') ? 'กรองตามห้องเรียน (ชั้น/ห้อง)' : 'กรองตามตำแหน่ง';
    }
    if (searchLabel) {
      if (role === 'oca') searchLabel.innerText = 'ค้นหาชื่อ หรือ รหัสบุคลากร (OCA)';
      else if (role === 'teacher') searchLabel.innerText = 'ค้นหาชื่อ หรือ รหัสบุคลากร';
      else searchLabel.innerText = 'ค้นหาชื่อ หรือ เลขประจำตัวนักเรียน';
    }

    if (!filterSelect) return;

    // Collect unique classrooms (Students) or positions (Teachers/OCA)
    const uniqueCategories = new Set();
    list.forEach(p => {
      const val = (role === 'student') ? (p.classroom || p.level) : p.position;
      if (val && val.trim()) uniqueCategories.add(val.trim());
    });

    const defaultLabel = (role === 'student') 
      ? `-- แสดงทุกห้องเรียน (${list.length} คน) --` 
      : `-- แสดงทุกตำแหน่ง (${list.length} คน) --`;
    let optionsHtml = `<option value="ALL">${defaultLabel}</option>`;

    // Sort strictly: เตรียมอนุบาล -> อนุบาล -> ประถม -> มัธยม
    const sortedCategories = Array.from(uniqueCategories).sort((a, b) => {
      if (role === 'student') {
        return this.getClassroomRank(a) - this.getClassroomRank(b);
      }
      return a.localeCompare(b, 'th', { numeric: true });
    });

    sortedCategories.forEach(cat => {
      const count = list.filter(p => (role === 'student' ? (p.classroom === cat || p.level === cat) : p.position === cat)).length;
      optionsHtml += `<option value="${cat}">${role === 'student' ? 'ห้อง ' : 'ตำแหน่ง '}${cat} (${count} คน)</option>`;
    });

    filterSelect.innerHTML = optionsHtml;
  },

  syncRoleUI(role) {
    this.state.selectedRole = role;

    // Auto switch template orientation matching current or default portrait
    const currentTpl = this.state.templates.find(t => t.templateId === this.state.selectedTemplateId);
    const isLandscape = currentTpl && currentTpl.orientation === 'landscape';
    if (role === 'oca') {
      this.state.selectedTemplateId = isLandscape ? 'tpl_oca_landscape' : 'tpl_oca_portrait';
    } else if (role === 'student') {
      this.state.selectedTemplateId = isLandscape ? 'tpl_student_landscape' : 'tpl_student_portrait';
    } else {
      this.state.selectedTemplateId = isLandscape ? 'tpl_teacher_landscape' : 'tpl_teacher_portrait';
    }

    // Update Role Tab Buttons UI (Student, Teacher, OCA)
    const btnStudent = document.getElementById('btnRoleStudent');
    const btnTeacher = document.getElementById('btnRoleTeacher');
    const btnOca = document.getElementById('btnRoleOca');

    const updateBtn = (btn, isActive) => {
      if (!btn) return;
      if (isActive) {
        btn.style.background = '#eff6ff';
        btn.style.borderColor = 'var(--color-primary)';
        btn.style.color = 'var(--color-primary)';
        btn.style.fontWeight = '600';
      } else {
        btn.style.background = '#ffffff';
        btn.style.borderColor = 'var(--border-color)';
        btn.style.color = 'var(--text-main)';
        btn.style.fontWeight = 'normal';
      }
    };

    updateBtn(btnStudent, role === 'student');
    updateBtn(btnTeacher, role === 'teacher');
    updateBtn(btnOca, role === 'oca');

    const filterLabel = document.getElementById('genCategoryFilterLabel');
    const searchLabel = document.getElementById('genSearchLabel');
    if (filterLabel) {
      filterLabel.innerText = (role === 'student') ? 'กรองตามห้องเรียน (ชั้น/ห้อง)' : 'กรองตามตำแหน่ง';
    }
    if (searchLabel) {
      if (role === 'oca') searchLabel.innerText = 'ค้นหาชื่อ หรือ รหัสบุคลากร (OCA)';
      else if (role === 'teacher') searchLabel.innerText = 'ค้นหาชื่อ หรือ รหัสบุคลากร';
      else searchLabel.innerText = 'ค้นหาชื่อ หรือ เลขประจำตัวนักเรียน';
    }
    this.updateGeneratorTemplateBadges();
  },

  /**
   * Filter and Populate the Person Dropdown based on Classroom/Position + Search Query
   */
  filterAndPopulatePersonList() {
    const role = this.state.selectedRole;
    const filterSelect = document.getElementById('genCategoryFilter');
    const searchInput = document.getElementById('genPersonSearchInput');
    const personSelect = document.getElementById('genPersonSelect');
    const countText = document.getElementById('genPersonCountText');

    const selectedCategory = filterSelect ? filterSelect.value : 'ALL';
    const searchQuery = searchInput ? searchInput.value.trim().toLowerCase() : '';

    const matchPerson = (p) => {
      const idVal = String(p.studentId || p.teacherId || '').toLowerCase();
      const nameVal = String(p.fullName || '').toLowerCase();
      const citizenVal = String(p.citizenId || '').replace(/[^0-9]/g, '');
      const queryClean = searchQuery.replace(/[^0-9a-zA-Zก-๙]/g, '');
      return idVal.includes(searchQuery) || nameVal.includes(searchQuery) || (queryClean && citizenVal.includes(queryClean));
    };

    let filtered = [];
    let crossSearch = false;

    if (searchQuery) {
      // ค้นหาข้ามทั้ง 3 กลุ่ม
      const matchedStudents = (this.state.students || []).filter(p => matchPerson(p));
      const matchedTeachers = (this.state.teachers || []).filter(p => matchPerson(p));
      const matchedOca = (this.state.oca || []).filter(p => matchPerson(p));

      if (matchedStudents.length > 0 || matchedTeachers.length > 0 || matchedOca.length > 0) {
        crossSearch = true;
        // สร้าง combined list พร้อม role tag
        filtered = [
          ...matchedOca.map(p => ({ ...p, _role: 'oca' })),
          ...matchedTeachers.map(p => ({ ...p, _role: 'teacher' })),
          ...matchedStudents.map(p => ({ ...p, _role: 'student' }))
        ];
      }
    }

    if (!crossSearch) {
      // ไม่มี query → แสดงเฉพาะ role ปัจจุบัน + filter ห้องเรียน/ตำแหน่ง
      let list = [];
      if (role === 'oca') list = this.state.oca || [];
      else if (role === 'teacher') list = this.state.teachers || [];
      else list = this.state.students || [];

      filtered = list.filter(p => {
        if (selectedCategory && selectedCategory !== 'ALL') {
          const val = (role === 'student') ? (p.classroom || p.level) : p.position;
          if (val !== selectedCategory) return false;
        }
        return true;
      }).map(p => ({ ...p, _role: role }));
    }

    if (countText) {
      countText.innerText = filtered.length + ' คน';
    }

    if (personSelect) {
      if (filtered.length === 0) {
        personSelect.innerHTML = '<option value="">-- ไม่พบข้อมูลที่ตรงกับเงื่อนไข --</option>';
      } else if (crossSearch) {
        // แสดงแบบแบ่งกลุ่ม <optgroup>
        const students = filtered.filter(p => p._role === 'student');
        const teachers = filtered.filter(p => p._role === 'teacher');
        const ocaList = filtered.filter(p => p._role === 'oca');
        let html = '';
        if (ocaList.length > 0) {
          html += '<optgroup label="⭐ บุคลากร OCA">';
          html += ocaList.map(p =>
            `<option value="${p.id}">
              ${p.fullName} (รหัส: ${p.teacherId || '-'} | ${p.position || '-'})
            </option>`
          ).join('');
          html += '</optgroup>';
        }
        if (teachers.length > 0) {
          html += '<optgroup label="ครูและบุคลากร">';
          html += teachers.map(p =>
            `<option value="${p.id}">
              ${p.fullName} (รหัส: ${p.teacherId || '-'} | ${p.position || '-'})
            </option>`
          ).join('');
          html += '</optgroup>';
        }
        if (students.length > 0) {
          html += '<optgroup label=" นักเรียน">';
          html += students.map(p =>
            `<option value="${p.id}">
              ${p.fullName} (เลขประจำตัว: ${p.studentId} | ห้อง: ${p.classroom || '-'})
            </option>`
          ).join('');
          html += '</optgroup>';
        }
        personSelect.innerHTML = html;
      } else {
        personSelect.innerHTML = filtered.map(p =>
          `<option value="${p.id}">
            ${p.fullName} (${p._role === 'student' ? 'เลขประจำตัว: ' + p.studentId + ' | ห้อง: ' + (p.classroom || '-') : 'รหัส: ' + (p.teacherId || '-') + ' | ' + (p.position || '-')})
          </option>`
        ).join('');
      }
    }

    // Keep active person if in filtered, else select first
    if (filtered.length > 0) {
      const currentSelected = this.state.selectedPerson;
      let targetItem = null;

      if (currentSelected && filtered.some(p => p.id === currentSelected.id)) {
        targetItem = filtered.find(p => p.id === currentSelected.id);
      } else {
        targetItem = filtered[0];
      }

      if (targetItem) {
        const itemRole = targetItem._role || role;
        let targetList = [];
        if (itemRole === 'oca') targetList = this.state.oca || [];
        else if (itemRole === 'teacher') targetList = this.state.teachers || [];
        else targetList = this.state.students || [];

        this.state.selectedPerson = targetList.find(p => p.id === targetItem.id) || targetItem;
        if (personSelect) personSelect.value = targetItem.id;
        this.renderCardGeneratorView();
      }
    }
  },

  handleCategoryFilterChange() {
    this.filterAndPopulatePersonList();
    this.handlePersonSelectChange();
  },

  handlePersonSearchInput() {
    this.filterAndPopulatePersonList();
    this.handlePersonSelectChange();
  },

  handlePersonSelectChange() {
    const personSelect = document.getElementById('genPersonSelect');
    if (personSelect && personSelect.value) {
      const selectedId = personSelect.value;
      const currentRole = this.state.selectedRole;

      let found = null;
      let newRole = currentRole;

      if (currentRole === 'oca') {
        found = (this.state.oca || []).find(p => p.id === selectedId);
        newRole = 'oca';
      } else if (currentRole === 'teacher') {
        found = (this.state.teachers || []).find(p => p.id === selectedId);
        newRole = 'teacher';
      } else {
        found = (this.state.students || []).find(p => p.id === selectedId);
        newRole = 'student';
      }

      // If not found in current list (e.g. cross search), search in other lists
      if (!found) {
        found = (this.state.oca || []).find(p => p.id === selectedId);
        if (found) newRole = 'oca';
        else {
          found = (this.state.teachers || []).find(p => p.id === selectedId);
          if (found) newRole = 'teacher';
          else {
            found = (this.state.students || []).find(p => p.id === selectedId);
            if (found) newRole = 'student';
          }
        }
      }

      if (found) {
        if (newRole && newRole !== this.state.selectedRole) {
          this.syncRoleUI(newRole);
        }
        this.state.selectedPerson = found;
        this.renderCardGeneratorView();
      }
    }
  },

  renderCardGeneratorView() {
    const role = this.state.selectedRole;
    let list = [];
    if (role === 'oca') list = this.state.oca || [];
    else if (role === 'teacher') list = this.state.teachers || [];
    else list = this.state.students || [];

    if (!this.state.selectedPerson && list.length > 0) {
      this.state.selectedPerson = list[0];
    }
    const person = this.state.selectedPerson;
    const template = this.getActiveTemplate();

    this.updateGeneratorTemplateBadges();

    const canvasFront = document.getElementById('generatorCanvasFront');
    const canvasBack = document.getElementById('generatorCanvasBack');

    if (canvasFront && canvasBack && person && template) {
      this.renderCardToCanvas(canvasFront, person, template, 'front');
      this.renderCardToCanvas(canvasBack, person, template, 'back');
    }
  },

  toggleCardFlip() {
    const cardContainer = document.getElementById('previewFlipCard');
    if (cardContainer) {
      this.state.isFlipped = !this.state.isFlipped;
      cardContainer.classList.toggle('flipped', this.state.isFlipped);
    }
  },

  handleRoleChange(role) {
    this.syncRoleUI(role);

    const searchInput = document.getElementById('genPersonSearchInput');
    if (searchInput) searchInput.value = '';

    let list = [];
    if (role === 'oca') list = this.state.oca || [];
    else if (role === 'teacher') list = this.state.teachers || [];
    else list = this.state.students || [];

    if (list.length > 0) {
      this.state.selectedPerson = list[0];
    }

    this.populateCategoryFilter();
    this.filterAndPopulatePersonList();
    this.renderCardGeneratorView();
  },

  handleOrientationChange(orientation) {
    const role = this.state.selectedRole;
    if (role === 'oca') {
      this.state.selectedTemplateId = orientation === 'portrait' ? 'tpl_oca_portrait' : 'tpl_oca_landscape';
    } else if (role === 'student') {
      this.state.selectedTemplateId = orientation === 'portrait' ? 'tpl_student_portrait' : 'tpl_student_landscape';
    } else {
      this.state.selectedTemplateId = orientation === 'portrait' ? 'tpl_teacher_portrait' : 'tpl_teacher_landscape';
    }

    const cardContainer = document.getElementById('previewFlipCard');
    if (cardContainer) {
      cardContainer.classList.toggle('landscape', orientation === 'landscape');
    }

    this.renderCardGeneratorView();
  },

  downloadCurrentCardPng() {
    const side = this.state.isFlipped ? 'back' : 'front';
    const canvas = side === 'front' ? document.getElementById('generatorCanvasFront') : document.getElementById('generatorCanvasBack');
    if (!canvas) return;

    const person = this.state.selectedPerson || {};
    const filename = `Card_${person.fullName || 'ID'}_${side}_300DPI.png`;

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    this.showToast(`ดาวน์โหลด ${filename} เรียบร้อยแล้ว (300 DPI)`, 'success');
  },

  /**
   * Real-Time Student Photo Upload & Drive Old Photo Cleanup
   */
  handleDirectPhotoUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    // ตรวจขนาดไฟล์ไม่เกิน 1 MB
    const MAX_SIZE = 1 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      const sizeMB = (file.size / 1024 / 1024).toFixed(2);
      this.showToast('ไฟล์ขนาด ' + sizeMB + ' MB เกินกำหนด — กรุณาใช้ไฟล์ไม่เกิน 1 MB', 'error');
      event.target.value = '';
      return;
    }

    const person = this.state.selectedPerson;
    if (!person) {
      alert('กรุณาเลือกบุคคลที่ต้องการเปลี่ยนรูป');
      return;
    }

    const studentId = person.studentId || person.teacherId;
    const oldPhotoUrl = person.photoUrl || '';
    const mimeType = file.type || 'image/jpeg';

    this.showLoading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64Data = e.target.result;
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        const category = this.state.selectedRole === 'student' ? 'student_photo' : 'teacher_photo';
        google.script.run
          .withSuccessHandler((res) => {
            this.showLoading(false);
            if (res && res.success && res.data) {
              person.photoUrl = res.data.url;
              this.imageCache.delete(oldPhotoUrl);
              this.imageCache.delete(res.data.url);
              this.renderCardGeneratorView();
              this.showToast('อัปเดตรูปภาพบัตรสำเร็จ (Real-Time)', 'success');
            } else {
              this.showToast('อัปเดตรูปไม่สำเร็จ: ' + (res ? res.error : 'Unknown error'), 'error');
            }
          })
          .withFailureHandler((err) => {
            this.showLoading(false);
            this.showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
          })
          .apiUploadImage(category, studentId, base64Data, mimeType, oldPhotoUrl);
      } else {
        person.photoUrl = base64Data;
        this.showLoading(false);
        this.renderCardGeneratorView();
        this.showToast('อัปเดตรูปถ่ายสำเร็จ (Standalone)', 'success');
      }
    };
    reader.readAsDataURL(file);
  },

  async renderA4BatchPrint(side = 'front') {
    this.showLoading(true);
    const role = this.state.selectedRole;
    let list = [];
    if (role === 'oca') list = this.state.oca || [];
    else if (role === 'teacher') list = this.state.teachers || [];
    else list = this.state.students || [];
    const template = this.getActiveTemplate();

    const printArea = document.getElementById('print-target-area');
    if (!printArea) {
      this.showLoading(false);
      return;
    }

    printArea.innerHTML = '';
    const pageDiv = document.createElement('div');
    pageDiv.className = 'print-page-a4';

    for (const person of list) {
      const cardCanvas = document.createElement('canvas');
      cardCanvas.className = template.orientation === 'landscape' ? 'print-card-item' : 'print-card-item portrait';
      await this.renderCardToCanvas(cardCanvas, person, template, side);
      pageDiv.appendChild(cardCanvas);
    }

    printArea.appendChild(pageDiv);
    this.showLoading(false);

    setTimeout(() => {
      window.print();
    }, 300);
  },

  /**
   * Open Unified Card Print Center Modal
   */
  async openMifarePrintModal() {
    const person = this.state.selectedPerson;
    const template = this.getActiveTemplate();
    if (!person || !template) {
      this.showToast('กรุณาเลือกบุคคลและเทมเพลตก่อนสั่งพิมพ์', 'warning');
      return;
    }

    this.state.mifarePrintSide = 'front';
    const modal = document.getElementById('mifarePrintModal');
    if (modal) modal.classList.add('active');

    const nameEl = document.getElementById('printPreviewPersonName');
    if (nameEl) {
      nameEl.innerText = `* ตัวอย่างบัตรของ: ${person.fullName || ''} (${person.studentId || person.teacherId || ''})`;
    }

    this.updatePrintSummary();
    await this.renderMifarePrintPreview();
  },

  closeMifarePrintModal() {
    const modal = document.getElementById('mifarePrintModal');
    if (modal) modal.classList.remove('active');
  },

  async setMifarePrintPreviewSide(side) {
    this.state.mifarePrintSide = side;

    const btnFront = document.getElementById('btnPrintSideFront');
    const btnBack = document.getElementById('btnPrintSideBack');
    if (btnFront && btnBack) {
      if (side === 'front') {
        btnFront.style.background = 'var(--color-primary-light)';
        btnFront.style.color = 'var(--color-primary)';
        btnFront.style.borderColor = 'var(--color-primary)';
        btnBack.style.background = '#ffffff';
        btnBack.style.color = 'var(--text-main)';
        btnBack.style.borderColor = 'var(--border-color)';
      } else {
        btnBack.style.background = 'var(--color-primary-light)';
        btnBack.style.color = 'var(--color-primary)';
        btnBack.style.borderColor = 'var(--color-primary)';
        btnFront.style.background = '#ffffff';
        btnFront.style.color = 'var(--text-main)';
        btnFront.style.borderColor = 'var(--border-color)';
      }
    }

    await this.renderMifarePrintPreview();
  },

  /**
   * Update Dynamic Print Summary based on Scope and Target Medium
   */
  updatePrintSummary() {
    const scopeEl = document.getElementById('printScopeSelect');
    const targetEl = document.getElementById('printTargetSelect');
    const detailEl = document.getElementById('printSummaryDetail');
    const btnPrint = document.getElementById('btnExecutePrint');
    const filterSelect = document.getElementById('genCategoryFilter');

    if (!scopeEl || !targetEl || !detailEl) return;

    const scope = scopeEl.value; // 'single', 'room', 'all'
    const target = targetEl.value; // 'cr80_duplex', 'cr80_front', 'cr80_back', 'a4_front', 'a4_back'
    const role = this.state.selectedRole;
    const isStudent = role === 'student';
    let allList = [];
    if (role === 'oca') allList = this.state.oca || [];
    else if (role === 'teacher') allList = this.state.teachers || [];
    else allList = this.state.students || [];

    const selectedCategory = filterSelect ? filterSelect.value : 'ALL';

    let printList = [];
    let scopeLabel = '';

    if (scope === 'single') {
      const person = this.state.selectedPerson || allList[0];
      if (person) printList = [person];
      scopeLabel = `เฉพาะ ${person ? person.fullName : 'บุคคลที่เลือก'}`;
    } else if (scope === 'room') {
      if (selectedCategory && selectedCategory !== 'ALL') {
        printList = allList.filter(p => (isStudent ? (p.classroom === selectedCategory || p.level === selectedCategory) : p.position === selectedCategory));
        scopeLabel = isStudent ? `ห้อง ${selectedCategory}` : `ตำแหน่ง ${selectedCategory}`;
      } else {
        printList = allList;
        scopeLabel = isStudent ? 'นักเรียนทุกห้องเรียน' : (role === 'oca' ? 'บุคลากร OCA ทุกตำแหน่ง' : 'บุคลากรทุกตำแหน่ง');
      }
    } else {
      printList = allList;
      scopeLabel = isStudent ? `นักเรียนทั้งหมดในระบบ (${allList.length} คน)` : (role === 'oca' ? `บุคลากร OCA ทั้งหมด (${allList.length} คน)` : `บุคลากรทั้งหมด (${allList.length} คน)`);
    }

    const count = printList.length;
    let mediumDesc = '';
    let quantityDesc = '';

    if (target.startsWith('cr80')) {
      if (target === 'cr80_duplex') {
        mediumDesc = 'เครื่องพิมพ์บัตร PVC (CR80 สองหน้า Duplex)';
        quantityDesc = `จำนวน <strong>${count} ใบ</strong> (รวมพิมพ์ <strong>${count * 2} หน้า</strong>)`;
      } else if (target === 'cr80_front') {
        mediumDesc = 'เครื่องพิมพ์บัตร PVC (CR80 เฉพาะด้านหน้า)';
        quantityDesc = `จำนวน <strong>${count} ใบ</strong> (รวมพิมพ์ <strong>${count} หน้า</strong>)`;
      } else {
        mediumDesc = 'เครื่องพิมพ์บัตร PVC (CR80 เฉพาะด้านหลัง)';
        quantityDesc = `จำนวน <strong>${count} ใบ</strong> (รวมพิมพ์ <strong>${count} หน้า</strong>)`;
      }
    } else {
      const sheets = Math.ceil(count / 8);
      const face = target === 'a4_front' ? 'ด้านหน้า' : 'ด้านหลัง';
      mediumDesc = `พิมพ์รวมลงกระดาษ A4 (${face})`;
      quantityDesc = `จำนวน <strong>${count} คน</strong> (ใช้กระดาษประมาณ <strong>${sheets} แผ่น</strong> A4)`;
    }

    detailEl.innerHTML = `
      <div>• ขอบเขต: <strong>${scopeLabel}</strong></div>
      <div>• อุปกรณ์: <strong>${mediumDesc}</strong></div>
      <div>• ปริมาณ: ${quantityDesc}</div>
    `;

    if (btnPrint) {
      btnPrint.innerHTML = `<svg class="svg-icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg><span> สั่งพิมพ์ (${count} บัตร)</span>`;
    }
  },

  async renderMifarePrintPreview() {
    const canvas = document.getElementById('mifarePrintPreviewCanvas');
    const person = this.state.selectedPerson;
    const template = this.getActiveTemplate();
    const side = this.state.mifarePrintSide || 'front';

    if (canvas && person && template) {
      await this.renderCardToCanvas(canvas, person, template, side);
    }
  },

  /**
   * Execute Unified Print (Single, Room Batch, or Full School Batch)
   */
  async executeUnifiedPrint() {
    const scopeEl = document.getElementById('printScopeSelect');
    const targetEl = document.getElementById('printTargetSelect');
    const filterSelect = document.getElementById('genCategoryFilter');
    const template = this.getActiveTemplate();

    if (!scopeEl || !targetEl || !template) return;

    const scope = scopeEl.value; // 'single', 'room', 'all'
    const target = targetEl.value; // 'cr80_duplex', 'cr80_front', 'cr80_back', 'a4_front', 'a4_back'
    const role = this.state.selectedRole;
    let allList = [];
    if (role === 'oca') allList = this.state.oca || [];
    else if (role === 'teacher') allList = this.state.teachers || [];
    else allList = this.state.students || [];

    const selectedCategory = filterSelect ? filterSelect.value : 'ALL';

    let printList = [];
    if (scope === 'single') {
      if (this.state.selectedPerson) printList = [this.state.selectedPerson];
    } else if (scope === 'room') {
      if (selectedCategory && selectedCategory !== 'ALL') {
        printList = allList.filter(p => (role === 'student' ? (p.classroom === selectedCategory || p.level === selectedCategory) : p.position === selectedCategory));
      } else {
        printList = allList;
      }
    } else {
      printList = allList;
    }

    if (printList.length === 0) {
      this.showToast('ไม่พบรายชื่อสำหรับสั่งพิมพ์', 'warning');
      return;
    }

    this.showLoading(true);
    const printArea = document.getElementById('print-target-area');
    if (!printArea) {
      this.showLoading(false);
      return;
    }

    printArea.innerHTML = '';
    const isPortrait = template.orientation === 'portrait';

    let dynamicStyle = document.getElementById('dynamic-card-print-style');
    if (!dynamicStyle) {
      dynamicStyle = document.createElement('style');
      dynamicStyle.id = 'dynamic-card-print-style';
      document.head.appendChild(dynamicStyle);
    }

    // Branch A: CR80 Direct PVC Card Print (Single or Batch)
    if (target.startsWith('cr80')) {
      if (isPortrait) {
        dynamicStyle.innerHTML = `@page { size: 53.98mm 85.60mm; margin: 0mm !important; }`;
      } else {
        dynamicStyle.innerHTML = `@page { size: 85.60mm 53.98mm; margin: 0mm !important; }`;
      }

      const sidesToPrint = target === 'cr80_duplex' ? ['front', 'back'] : (target === 'cr80_back' ? ['back'] : ['front']);

      for (const person of printList) {
        for (const side of sidesToPrint) {
          const tempCanvas = document.createElement('canvas');
          await this.renderCardToCanvas(tempCanvas, person, template, side);

          const pageDiv = document.createElement('div');
          pageDiv.className = 'print-mifare-card-page';

          const img = document.createElement('img');
          img.className = isPortrait ? 'print-mifare-card-img portrait' : 'print-mifare-card-img landscape';
          img.src = tempCanvas.toDataURL('image/png', 1.0);

          pageDiv.appendChild(img);
          printArea.appendChild(pageDiv);
        }
      }
    }
    // Branch B: A4 Sheet Batch Print
    else {
      dynamicStyle.innerHTML = `@page { size: A4 portrait; margin: 8mm; }`;
      const side = target === 'a4_back' ? 'back' : 'front';

      // Group into 8 cards per A4 page
      const CARDS_PER_A4 = 8;
      for (let i = 0; i < printList.length; i += CARDS_PER_A4) {
        const chunk = printList.slice(i, i + CARDS_PER_A4);
        const pageDiv = document.createElement('div');
        pageDiv.className = 'print-page-a4';

        for (const person of chunk) {
          const cardCanvas = document.createElement('canvas');
          cardCanvas.className = isPortrait ? 'print-card-item portrait' : 'print-card-item';
          await this.renderCardToCanvas(cardCanvas, person, template, side);
          pageDiv.appendChild(cardCanvas);
        }

        printArea.appendChild(pageDiv);
      }
    }

    this.showLoading(false);
    this.closeMifarePrintModal();

    window.onafterprint = () => {
      const area = document.getElementById('print-target-area');
      if (area) area.innerHTML = '';
    };

    setTimeout(() => {
      window.print();
    }, 250);
  },

  printDirect() {
    this.openMifarePrintModal();
  },

  // =========================================================================
  // TEMPLATE EDITOR VIEW
  // =========================================================================

  renderTemplateEditorView() {
    const canvas = document.getElementById('templatePreviewCanvas');
    const template = this.getActiveTemplate();
    const person = this.state.selectedPerson || this.state.students[0];

    this.updateTemplateEditorForm();

    if (canvas && template && person) {
      this.renderCardToCanvas(canvas, person, template, this.state.activeSide);
    }
  },

  setTemplateSide(side) {
    this.state.activeSide = side;
    document.querySelectorAll('.btn-side-toggle').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.side === side);
    });
    this.renderTemplateEditorView();
  },

  // =========================================================================
  // DATA MANAGER & SPREADSHEET SYNC
  // =========================================================================

  renderDataManagerView() {
    const role = this.state.selectedRole;
    let list = [];
    if (role === 'oca') list = this.state.oca || [];
    else if (role === 'teacher') list = this.state.teachers || [];
    else list = this.state.students || [];

    const tbody = document.getElementById('dataTableBody');
    const headerEl = document.getElementById('dataColLevelOrPositionHeader');

    if (headerEl) {
      headerEl.innerText = role === 'student' ? 'ระดับชั้น' : 'หน้าที่/ตำแหน่ง';
    }

    this.updateDataTabsUI();

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 32px;">ไม่พบข้อมูล</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(item => `
      <tr>
        <td>
          <img src="${item.photoUrl || ''}" style="width: 38px; height: 48px; object-fit: cover; border-radius: 4px;" onerror="this.src='https://via.placeholder.com/40x50'">
        </td>
        <td><strong>${item.studentId || item.teacherId}</strong></td>
        <td>${item.fullName}</td>
        <td>${item.level || item.position || '-'}</td>
        <td>${item.citizenId || '-'}</td>
        <td>
          ${item.mifareUid ? `<span class="badge badge-primary">UID: ${item.mifareUid}</span>` : `<span class="badge" style="background:#fee2e2; color:#b91c1c;">ยังไม่ผูกบัตร</span>`}
        </td>
        <td>
          <button class="btn-secondary" style="padding: 4px 10px; font-size: 13px; gap: 4px;" onclick="App.openMifareModal('${role}', '${item.id}')">
            <svg class="svg-icon icon-sm" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <span>ผูก Mifare</span>
          </button>
        </td>
      </tr>
    `).join('');
  },

  updateDataTabsUI() {
    const role = this.state.selectedRole;
    const btnStudent = document.getElementById('dataTabStudent');
    const btnTeacher = document.getElementById('dataTabTeacher');
    const btnOca = document.getElementById('dataTabOca');

    const updateBtn = (btn, isActive) => {
      if (!btn) return;
      if (isActive) {
        btn.style.background = 'var(--color-primary-light)';
        btn.style.color = 'var(--color-primary)';
        btn.style.fontWeight = '600';
        btn.style.borderColor = 'var(--color-primary)';
      } else {
        btn.style.background = '#ffffff';
        btn.style.color = 'var(--text-main)';
        btn.style.fontWeight = 'normal';
        btn.style.borderColor = 'var(--border-color)';
      }
    };

    updateBtn(btnStudent, role === 'student');
    updateBtn(btnTeacher, role === 'teacher');
    updateBtn(btnOca, role === 'oca');
  },

  openMifareModal(role, id) {
    let list = [];
    if (role === 'oca') list = this.state.oca || [];
    else if (role === 'teacher') list = this.state.teachers || [];
    else list = this.state.students || [];

    const person = list.find(p => p.id === id);
    if (!person) return;

    document.getElementById('modalPersonName').innerText = person.fullName;
    document.getElementById('modalPersonId').innerText = person.studentId || person.teacherId;
    document.getElementById('modalMifareInput').value = person.mifareUid || '';
    document.getElementById('modalRoleId').value = role;
    document.getElementById('modalTargetId').value = id;

    const modal = document.getElementById('mifareModal');
    if (modal) modal.classList.add('active');

    setTimeout(() => {
      document.getElementById('modalMifareInput').focus();
    }, 100);
  },

  closeMifareModal() {
    const modal = document.getElementById('mifareModal');
    if (modal) modal.classList.remove('active');
  },

  openTemplateGuideModal() {
    const modal = document.getElementById('templateGuideModal');
    if (modal) modal.classList.add('active');
  },

  closeTemplateGuideModal() {
    const modal = document.getElementById('templateGuideModal');
    if (modal) modal.classList.remove('active');
  },

  saveMifareBinding() {
    const role = document.getElementById('modalRoleId').value;
    const id = document.getElementById('modalTargetId').value;
    const uid = document.getElementById('modalMifareInput').value.trim();

    if (!uid) {
      alert('กรุณากรอกหรือสแกน Mifare UID');
      return;
    }

    this.showLoading(true);
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          this.showLoading(false);
          if (res && res.success) {
            // อัปเดต mifareUid ใน memory ทันที ไม่ต้อง reload ทั้งหมด
            const list = role === 'student' ? this.state.students : (role === 'oca' ? this.state.oca : this.state.teachers);
            const target = list.find(p => p.id === id);
            if (target) target.mifareUid = uid;
            this.closeMifareModal();
            this.showToast('บันทึก Mifare UID เรียบร้อยแล้ว', 'success');
            this.renderCardGeneratorView();
          } else {
            const errMsg = (res && res.error) ? res.error : 'ไม่ทราบสาเหตุ';
            this.showToast('บันทึกไม่สำเร็จ: ' + errMsg, 'error');
            console.error('[saveMifareBinding] Server error:', res);
          }
        })
        .withFailureHandler((err) => {
          this.showLoading(false);
          this.showToast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
          console.error('[saveMifareBinding] RPC error:', err);
        })
        .apiLinkMifareUid(role, id, uid);
    } else {
      const list = role === 'student' ? this.state.students : (role === 'oca' ? this.state.oca : this.state.teachers);
      const target = list.find(p => p.id === id);
      if (target) target.mifareUid = uid;
      this.showLoading(false);
      this.closeMifareModal();
      this.showToast('บันทึก Mifare UID เรียบร้อยแล้ว (Standalone)', 'success');
      this.renderDataManagerView();
    }
  },

  // =========================================================================
  // GOOGLE SPREADSHEET CONNECT MODAL
  // =========================================================================

  openSpreadsheetModal() {
    const modal = document.getElementById('spreadsheetModal');
    if (modal) modal.classList.add('active');
  },

  closeSpreadsheetModal() {
    const modal = document.getElementById('spreadsheetModal');
    if (modal) modal.classList.remove('active');
  },

  connectSpreadsheetAction() {
    const input = document.getElementById('spreadsheetUrlInput');
    if (!input || !input.value.trim()) {
      alert('กรุณาระบุ Google Spreadsheet URL หรือ ID');
      return;
    }

    this.showLoading(true);
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          this.showLoading(false);
          if (res && res.success) {
            this.closeSpreadsheetModal();
            this.showToast(res.data.message || 'เชื่อมต่อ ฐานข้อมูลกลาง สำเร็จ', 'success');
            this.loadInitialData();
          } else {
            this.showToast(res ? res.error : 'เชื่อมต่อไม่สำเร็จ', 'error');
          }
        })
        .withFailureHandler((err) => {
          this.showLoading(false);
          this.showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
        })
        .apiConnectSpreadsheet(input.value.trim());
    } else {
      this.showLoading(false);
      this.closeSpreadsheetModal();
      this.showToast('จำลองการเชื่อมต่อ ฐานข้อมูลกลาง สำเร็จ (Standalone)', 'success');
    }
  },

  syncFolderPhotosAction() {
    this.showLoading(true);
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      google.script.run
        .withSuccessHandler((res) => {
          this.showLoading(false);
          if (res && res.success && res.data) {
            const { matchedStudents, matchedTeachers, totalIndexedFiles } = res.data;
            this.showToast(`ซิงค์รูปภาพสำเร็จ! แมปนักเรียน ${matchedStudents} คน, ครู ${matchedTeachers} คน (พบ ${totalIndexedFiles} รูปในโฟลเดอร์)`, 'success');
            this.loadInitialData();
          } else {
            this.showToast('การซิงค์รูปภาพไม่สำเร็จ: ' + (res ? res.error : 'Unknown error'), 'error');
          }
        })
        .withFailureHandler((err) => {
          this.showLoading(false);
          this.showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
        })
        .apiSyncFolderPhotos();
    } else {
      this.showLoading(false);
      this.showToast('จำลองการซิงค์รูปภาพจาก Google Drive สำเร็จ', 'success');
    }
  },

  // =========================================================================
  // BATCH MULTIPLE PHOTO UPLOAD
  // =========================================================================

  openBatchUploadModal() {
    const modal = document.getElementById('batchUploadModal');
    if (modal) modal.classList.add('active');

    this.state.selectedBatchFiles = [];
    const statusBox = document.getElementById('batchUploadStatusBox');
    const startBtn = document.getElementById('btnStartBatchUpload');
    const fileInput = document.getElementById('batchPhotosFileInput');
    if (statusBox) statusBox.style.display = 'none';
    if (startBtn) startBtn.style.display = 'none';
    if (fileInput) fileInput.value = '';
  },

  closeBatchUploadModal() {
    const modal = document.getElementById('batchUploadModal');
    if (modal) modal.classList.remove('active');
  },

  handleBatchFilesSelected(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    this.state.selectedBatchFiles = Array.from(files);
    const count = this.state.selectedBatchFiles.length;

    const statusBox = document.getElementById('batchUploadStatusBox');
    const countText = document.getElementById('batchUploadCountText');
    const percentText = document.getElementById('batchUploadPercentText');
    const progressBar = document.getElementById('batchProgressBar');
    const startBtn = document.getElementById('btnStartBatchUpload');

    if (statusBox) statusBox.style.display = 'block';
    if (countText) countText.innerText = `เลือกแล้ว ${count} ไฟล์รูปภาพ`;
    if (percentText) percentText.innerText = 'พร้อมเริ่มอัปโหลด';
    if (progressBar) progressBar.style.width = '0%';
    if (startBtn) {
      startBtn.style.display = 'inline-flex';
      startBtn.disabled = false;
      startBtn.innerHTML = `<svg class="svg-icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span>เริ่มอัปโหลด ${count} รูป</span>`;
    }
  },

  async startBatchUploadProcess() {
    const files = this.state.selectedBatchFiles || [];
    if (files.length === 0) return;

    const startBtn = document.getElementById('btnStartBatchUpload');
    const countText = document.getElementById('batchUploadCountText');
    const percentText = document.getElementById('batchUploadPercentText');
    const progressBar = document.getElementById('batchProgressBar');

    if (startBtn) startBtn.disabled = true;

    const total = files.length;
    let completed = 0;
    let successCount = 0;
    const CHUNK_SIZE = 5; // upload in chunks of 5

    const readFileAsBase64 = (file) => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve({
          fileName: file.name,
          mimeType: file.type || 'image/jpeg',
          base64Data: e.target.result
        });
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    };

    for (let i = 0; i < total; i += CHUNK_SIZE) {
      const chunkFiles = files.slice(i, i + CHUNK_SIZE);
      const payload = (await Promise.all(chunkFiles.map(f => readFileAsBase64(f)))).filter(Boolean);

      if (typeof google !== 'undefined' && google.script && google.script.run) {
        await new Promise((resolve) => {
          google.script.run
            .withSuccessHandler((res) => {
              if (res && res.success) {
                successCount += (res.data && res.data.uploadedCount) || payload.length;
              }
              resolve();
            })
            .withFailureHandler(() => resolve())
            .apiUploadBatchImages(payload);
        });
      } else {
        successCount += payload.length;
      }

      completed += chunkFiles.length;
      const pct = Math.round((completed / total) * 100);
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (percentText) percentText.innerText = `${pct}% (${completed}/${total})`;
      if (countText) countText.innerText = `กำลังบันทึกลงฐานข้อมูล (${completed}/${total} รูป)...`;
    }

    if (countText) countText.innerText = `อัปโหลดสำเร็จเรียบร้อย ${successCount} รูป!`;
    this.showToast(`อัปโหลดและจับคู่รูปภาพสำเร็จ ${successCount} รูป`, 'success');
    
    setTimeout(() => {
      this.closeBatchUploadModal();
      this.loadInitialData();
    }, 1200);
  },

  // =========================================================================
  // UI FEEDBACK
  // =========================================================================

  showLoading(show) {
    const spinner = document.getElementById('globalSpinner');
    if (spinner) spinner.style.display = show ? 'flex' : 'none';
  },

  showToast(message, type = 'info') {
    const toast = document.getElementById('globalToast');
    if (!toast) return;
    toast.innerText = message;
    toast.style.background = type === 'error' ? '#ef4444' : (type === 'success' ? '#10b981' : '#1d68e8');
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3500);
  }
};

// Start application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
