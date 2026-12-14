    // Web App URL injected from Server
    const WEB_APP_URL = "./index.html";
    
    // System Page routing state
    let currentPage = 'dashboard';
    
    // Pagination state for manage page
    let currentLimit = 10;
    let currentPageNum = 1;
    let totalRecordsCount = 0;
    
    // Load dashboard or requested view on document load
    window.addEventListener('load', function() {
      const initialView = (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function' && window.SitabutrSSO.getView()) || 'dashboard';
      switchPage(initialView);
      if (initialView !== 'dashboard') {
        refreshDashboardStats();
      }
    });

    window.addEventListener('sitabutr:nav', function(e) {
      if (e && e.detail && e.detail.view) {
        switchPage(e.detail.view);
      }
    });
    
    // Page state router
    function switchPage(pageName) {
      currentPage = pageName;
      
      // Update sidebar active highlights
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      const activeNav = document.getElementById(`nav-${pageName}`);
      if (activeNav) activeNav.classList.add('active');
      
      // Update page displays
      document.querySelectorAll('.page-section').forEach(el => el.classList.remove('active'));
      const activePage = document.getElementById(`page-${pageName}`);
      if (activePage) activePage.classList.add('active');
      
      // Actions when switching to specific pages
      if (pageName === 'dashboard') {
        refreshDashboardStats();
      } else if (pageName === 'manage') {
        loadCurriculums(1);
      } else if (pageName === 'assign') {
        caInitPage();
      }
    }
    
    // Toast Messages
    function showToast(message, type = 'info') {
      const toastArea = document.getElementById('toast-area');
      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      
      let icon = 'info';
      if (type === 'success') icon = 'circle-check';
      if (type === 'error') icon = 'triangle-exclamation';
      
      toast.innerHTML = `
        <i class="fa-solid fa-${icon}" style="color:${type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#3B82F6'}"></i>
        <div style="font-size:0.9rem; font-weight:500;">${message}</div>
      `;
      
      toastArea.appendChild(toast);
      setTimeout(() => toast.classList.add('show'), 50);
      
      // Auto clear toast
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
      }, 3000);
    }
    
    // Show status modal
    function showStatusModal(title, desc, showSpinner = true, showProgressBar = false) {
      document.getElementById('modal-status-title').innerText = title;
      document.getElementById('modal-status-desc').innerText = desc;
      document.getElementById('modal-spinner').style.display = showSpinner ? 'block' : 'none';
      document.getElementById('modal-progress-wrapper').style.display = showProgressBar ? 'block' : 'none';
      document.getElementById('modal-btn-close').style.display = 'none';
      document.getElementById('status-modal').classList.add('show');
    }
    
    function updateModalProgress(percent, countText) {
      document.getElementById('modal-progress-fill').style.width = `${percent}%`;
      document.getElementById('modal-progress-percent').innerText = `${percent}%`;
      document.getElementById('modal-progress-count').innerText = countText;
    }
    
    function updateStatusModalDone(title, desc, success = true) {
      document.getElementById('modal-status-title').innerText = title;
      document.getElementById('modal-status-desc').innerText = desc;
      document.getElementById('modal-spinner').style.display = 'none';
      document.getElementById('modal-progress-wrapper').style.display = 'none';
      document.getElementById('modal-btn-close').style.display = 'inline-flex';
      
      if (success) {
        showToast(title, 'success');
      } else {
        showToast(title, 'error');
      }
    }
    
    function hideStatusModal() {
      document.getElementById('status-modal').classList.remove('show');
    }

    // ----------------------------------------------------
    // DASHBOARD & STATS ACTIONS
    // ----------------------------------------------------
    function refreshDashboardStats() {
      google.script.run
        .withSuccessHandler(function(stats) {
          document.getElementById('stat-total-curriculums').innerText = stats.total;
          document.getElementById('stat-latest-year').innerText = stats.latestYear;
          
          // Render grade breakdown
          const container = document.getElementById('grade-breakdown-container');
          container.innerHTML = '';
          
          if (!stats.byGrade || Object.keys(stats.byGrade).length === 0) {
            container.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding: 20px;">ไม่มีหลักสูตรในระบบในขณะนี้</div>`;
            return;
          }
          
          // Loop and render grade progresses
          Object.keys(stats.byGrade).forEach(grade => {
            const count = stats.byGrade[grade];
            const maxVal = Math.max(...Object.values(stats.byGrade));
            const percentage = (count / maxVal) * 100;
            
            const row = document.createElement('div');
            row.style.display = 'flex';
            row.style.alignItems = 'center';
            row.style.gap = '15px';
            row.innerHTML = `
              <div style="width: 160px; font-size: 0.85rem; font-weight: 600; color: var(--primary-color);">${grade}</div>
              <div style="flex-grow:1; background: rgba(255,255,255,0.4); height: 16px; border-radius: 8px; overflow:hidden; border: 1px solid rgba(255,255,255,0.5);">
                <div style="width:${percentage}%; height:100%; background:linear-gradient(90deg, var(--primary-light), var(--accent-color));"></div>
              </div>
              <div style="width: 80px; font-size: 0.85rem; font-weight: 700; text-align: right; color: var(--primary-color);">${count} หลักสูตร</div>
            `;
            container.appendChild(row);
          });
        })
        .withFailureHandler(function(err) {
          showToast('ไม่สามารถดึงข้อมูลสถิติได้: ' + err.message, 'error');
        })
        .getDashboardStats();
    }
    
    function runDatabaseSync() {
      refreshDashboardStats();
      showToast('ข้อมูลซิงค์จากฐานข้อมูลกลางอัตโนมัติแล้ว', 'success');
    }

    // ----------------------------------------------------
    // SUBJECT EDITOR / GRID CONTROLLERS
    // ----------------------------------------------------
    function openNewCurriculumForm() {
      // Clear values
      document.getElementById('editor-curriculum-id').value = '';
      document.getElementById('editor-grade-level').value = '';
      document.getElementById('editor-program-name').value = '';
      document.getElementById('editor-school-year').value = new Date().getFullYear() + 543;
      if (window.SitabutrAPI && typeof window.SitabutrAPI.getCentralAcademicTerm === 'function') {
        window.SitabutrAPI.getCentralAcademicTerm().then(function(t) {
          if (t && t.academicYear) document.getElementById('editor-school-year').value = t.academicYear;
        }).catch(function(){});
      }
      onCurriculumGradeChange();
      
      document.getElementById('editor-page-title').innerHTML = `<i class="fa-solid fa-file-signature"></i> สร้างโครงสร้างหลักสูตรรายวิชาใหม่`;
      
      clearEditorTable();
      // Pre-add 5 empty rows
      for (let i = 0; i < 5; i++) {
        addNewEditorRow();
      }
      
      switchPage('import');
    }
    
    function clearEditorTable() {
      document.getElementById('editor-table-body').innerHTML = '';
      calculateTotals();
    }
    
    const MOE_LEARNING_AREAS = [
      'ภาษาไทย', 'คณิตศาสตร์', 'วิทยาศาสตร์และเทคโนโลยี', 'สังคมศึกษา ศาสนา และวัฒนธรรม',
      'สุขศึกษาและพลศึกษา', 'ศิลปะ', 'การงานอาชีพ', 'ภาษาต่างประเทศ', 'กิจกรรมพัฒนาผู้เรียน'
    ];

    function detectLearningAreaByCode(code) {
      const c = String(code || '').trim();
      if (!c) return '';
      const ch = c.charAt(0);
      if (ch === 'ท') return 'ภาษาไทย';
      if (ch === 'ค') return 'คณิตศาสตร์';
      if (ch === 'ว') return 'วิทยาศาสตร์และเทคโนโลยี';
      if (ch === 'ส') return 'สังคมศึกษา ศาสนา และวัฒนธรรม';
      if (ch === 'พ') return 'สุขศึกษาและพลศึกษา';
      if (ch === 'ศ') return 'ศิลปะ';
      if (ch === 'ง') return 'การงานอาชีพ';
      if (ch === 'อ' || ch === 'จ') return 'ภาษาต่างประเทศ';
      if (ch === 'ก') return 'กิจกรรมพัฒนาผู้เรียน';
      return '';
    }

    function isPrimaryCurriculumGrade() {
      const g = (document.getElementById('editor-grade-level') || {}).value || '';
      return /ประถม|ป\./.test(g);
    }

    function onCurriculumGradeChange() {
      const isPri = isPrimaryCurriculumGrade();
      document.querySelectorAll('.th-credit-or-hour').forEach(th => {
        th.textContent = isPri ? 'ชั่วโมง/ปี' : 'หน่วยกิต';
      });
    }

    function onSubjectCodeOrPeriodInput(inputEl, termIdx) {
      const tr = inputEl.closest('tr');
      if (!tr) return;
      const code = (tr.querySelector(termIdx === 1 ? '.row-c1' : '.row-c2') || {}).value || '';
      const areaSel = tr.querySelector('.row-learning-area');
      const detected = detectLearningAreaByCode(code);
      if (areaSel && detected && !areaSel.dataset.manual) areaSel.value = detected;
      const pEl = tr.querySelector(termIdx === 1 ? '.row-p1' : '.row-p2');
      const crEl = tr.querySelector(termIdx === 1 ? '.row-cr1' : '.row-cr2');
      const cat = (tr.querySelector('.row-category') || {}).value || '';
      if (pEl && crEl && pEl.value !== '' && document.activeElement === pEl) {
        const p = parseFloat(pEl.value) || 0;
        if (cat === 'กิจกรรมพัฒนาผู้เรียน') crEl.value = isPrimaryCurriculumGrade() ? String(Math.round(p * 40)) : '0';
        else crEl.value = isPrimaryCurriculumGrade() ? String(Math.round(p * 40)) : (p * 0.5).toFixed(1);
      }
      calculateTotals();
    }

    function addNewEditorRow(data = null) {
      const tbody = document.getElementById('editor-table-body');
      const tr = document.createElement('tr');
      
      // Default empty values or populated data
      const cat = data ? data.category : 'พื้นฐาน';
      const area = (data && data.learning_area) ? data.learning_area : (detectLearningAreaByCode(data && (data.subject_code_s1 || data.subject_code_s2)) || 'ภาษาไทย');
      const c1 = data ? data.subject_code_s1 : '';
      const n1 = data ? data.subject_name_s1 : '';
      const p1 = data ? data.periods_s1 : '';
      const cr1 = data ? data.credits_s1 : '';
      const c2 = data ? data.subject_code_s2 : '';
      const n2 = data ? data.subject_name_s2 : '';
      const p2 = data ? data.periods_s2 : '';
      const cr2 = data ? data.credits_s2 : '';
      const areaOpts = MOE_LEARNING_AREAS.map(a => `<option value="${a}" ${area === a ? 'selected' : ''}>${a}</option>`).join('');
      
      tr.innerHTML = `
        <td class="col-center">
          <button class="btn btn-danger btn-icon-only" onclick="deleteEditorRow(this)" style="padding: 6px 10px; border-radius: 6px;"><i class="fa-solid fa-trash-can" style="font-size:0.8rem;"></i></button>
        </td>
        <td>
          <select class="row-category" onchange="calculateTotals()">
            <option value="พื้นฐาน" ${cat === 'พื้นฐาน' ? 'selected' : ''}>พื้นฐาน</option>
            <option value="เพิ่มเติม" ${cat === 'เพิ่มเติม' ? 'selected' : ''}>เพิ่มเติม</option>
            <option value="กิจกรรมพัฒนาผู้เรียน" ${cat === 'กิจกรรมพัฒนาผู้เรียน' ? 'selected' : ''}>กิจกรรมพัฒนาผู้เรียน</option>
          </select>
        </td>
        <td>
          <select class="row-learning-area" onchange="this.dataset.manual='1'">${areaOpts}</select>
        </td>
        <td><input type="text" class="row-c1" value="${c1}" placeholder="เช่น ท14101" oninput="onSubjectCodeOrPeriodInput(this, 1)"></td>
        <td><input type="text" class="row-n1" value="${n1}"></td>
        <td><input type="number" class="row-p1 col-center" value="${p1}" step="any" oninput="onSubjectCodeOrPeriodInput(this, 1)"></td>
        <td><input type="number" class="row-cr1 col-center" value="${cr1}" step="any" oninput="calculateTotals()"></td>
        <td><input type="text" class="row-c2" value="${c2}" placeholder="เช่น ท14101" oninput="onSubjectCodeOrPeriodInput(this, 2)"></td>
        <td><input type="text" class="row-n2" value="${n2}"></td>
        <td><input type="number" class="row-p2 col-center" value="${p2}" step="any" oninput="onSubjectCodeOrPeriodInput(this, 2)"></td>
        <td><input type="number" class="row-cr2 col-center" value="${cr2}" step="any" oninput="calculateTotals()"></td>
      `;
      tbody.appendChild(tr);
      calculateTotals();
    }
    
    function deleteEditorRow(btn) {
      btn.closest('tr').remove();
      calculateTotals();
    }
    
    function calculateTotals() {
      // Grand totals
      let p1Sum = 0;
      let cr1Sum = 0;
      let p2Sum = 0;
      let cr2Sum = 0;
      
      // Category subtotals
      let coreP1 = 0, coreCr1 = 0, coreP2 = 0, coreCr2 = 0;
      let addP1 = 0, addCr1 = 0, addP2 = 0, addCr2 = 0;
      let actP1 = 0, actP2 = 0;
      
      document.querySelectorAll('#editor-table-body tr').forEach(row => {
        const category = row.querySelector('.row-category').value;
        const learning_area = (row.querySelector('.row-learning-area') || {}).value || detectLearningAreaByCode(row.querySelector('.row-c1').value.trim()) || 'พื้นฐาน';
        const p1Val = parseFloat(row.querySelector('.row-p1').value);
        const cr1Val = parseFloat(row.querySelector('.row-cr1').value);
        const p2Val = parseFloat(row.querySelector('.row-p2').value);
        const cr2Val = parseFloat(row.querySelector('.row-cr2').value);
        
        const p1 = !isNaN(p1Val) ? p1Val : 0;
        const cr1 = !isNaN(cr1Val) ? cr1Val : 0;
        const p2 = !isNaN(p2Val) ? p2Val : 0;
        const cr2 = !isNaN(cr2Val) ? cr2Val : 0;
        
        p1Sum += p1;
        cr1Sum += cr1;
        p2Sum += p2;
        cr2Sum += cr2;
        
        if (category === 'พื้นฐาน') {
          coreP1 += p1;
          coreCr1 += cr1;
          coreP2 += p2;
          coreCr2 += cr2;
        } else if (category === 'เพิ่มเติม') {
          addP1 += p1;
          addCr1 += cr1;
          addP2 += p2;
          addCr2 += cr2;
        } else if (category === 'กิจกรรมพัฒนาผู้เรียน') {
          actP1 += p1;
          actP2 += p2;
        }
      });
      
      // Update DOM for subtotals
      document.getElementById('subtotal-p1-core').innerText = coreP1;
      document.getElementById('subtotal-cr1-core').innerText = coreCr1.toFixed(2);
      document.getElementById('subtotal-p2-core').innerText = coreP2;
      document.getElementById('subtotal-cr2-core').innerText = coreCr2.toFixed(2);
      
      document.getElementById('subtotal-p1-add').innerText = addP1;
      document.getElementById('subtotal-cr1-add').innerText = addCr1.toFixed(2);
      document.getElementById('subtotal-p2-add').innerText = addP2;
      document.getElementById('subtotal-cr2-add').innerText = addCr2.toFixed(2);
      
      document.getElementById('subtotal-p1-act').innerText = actP1;
      document.getElementById('subtotal-p2-act').innerText = actP2;
      
      // Update DOM for grand totals
      document.getElementById('total-periods-s1').innerText = p1Sum;
      document.getElementById('total-credits-s1').innerText = cr1Sum.toFixed(2);
      document.getElementById('total-periods-s2').innerText = p2Sum;
      document.getElementById('total-credits-s2').innerText = cr2Sum.toFixed(2);
    }
    
    // Save to Database
    function submitCurriculum() {
      const curriculumId = document.getElementById('editor-curriculum-id').value;
      const gradeLevel = document.getElementById('editor-grade-level').value;
      const programName = document.getElementById('editor-program-name').value;
      const schoolYear = document.getElementById('editor-school-year').value;
      
      if (!gradeLevel || !programName || !schoolYear) {
        showToast('กรุณากรอกข้อมูลหลักสูตรชั้นปีและห้องเรียนให้ครบถ้วน', 'warning');
        return;
      }
      
      // Extract subject details list
      const detailsList = [];
      let hasError = false;
      
      document.querySelectorAll('#editor-table-body tr').forEach(row => {
        const category = row.querySelector('.row-category').value;
        const learning_area = (row.querySelector('.row-learning-area') || {}).value || detectLearningAreaByCode(row.querySelector('.row-c1').value.trim()) || 'พื้นฐาน';
        const subject_code_s1 = row.querySelector('.row-c1').value.trim();
        const subject_name_s1 = row.querySelector('.row-n1').value.trim();
        const periods_s1 = row.querySelector('.row-p1').value !== '' ? parseFloat(row.querySelector('.row-p1').value) : '';
        const credits_s1 = row.querySelector('.row-cr1').value !== '' ? parseFloat(row.querySelector('.row-cr1').value) : '';
        const subject_code_s2 = row.querySelector('.row-c2').value.trim();
        const subject_name_s2 = row.querySelector('.row-n2').value.trim();
        const periods_s2 = row.querySelector('.row-p2').value !== '' ? parseFloat(row.querySelector('.row-p2').value) : '';
        const credits_s2 = row.querySelector('.row-cr2').value !== '' ? parseFloat(row.querySelector('.row-cr2').value) : '';
        
        // Skip entirely empty rows
        if (!subject_code_s1 && !subject_name_s1 && !subject_code_s2 && !subject_name_s2) {
          return;
        }
        
        detailsList.push({
          category,
          learning_area,
          subject_code_s1,
          subject_name_s1,
          periods_s1,
          credits_s1,
          subject_code_s2,
          subject_name_s2,
          periods_s2,
          credits_s2
        });
      });
      
      if (detailsList.length === 0) {
        showToast('กรุณากรอกข้อมูลอย่างน้อย 1 รายวิชา', 'warning');
        return;
      }
      
      showStatusModal('กำลังบันทึกข้อมูลหลักสูตร', 'กำลังบันทึกลงฐานข้อมูลกลางแบบ Realtime...');
      
      const metadata = {
        curriculum_id: curriculumId,
        grade_level: gradeLevel,
        program_name: programName,
        school_year: schoolYear,
        status: 'Active'
      };
      
      google.script.run
        .withSuccessHandler(function(res) {
          if (res.success) {
            updateStatusModalDone('บันทึกสำเร็จ', 'โครงสร้างหลักสูตรถูกเขียนบันทึกเรียบร้อยแล้ว', true);
            setTimeout(() => {
              hideStatusModal();
              switchPage('manage');
            }, 1000);
          } else {
            updateStatusModalDone('บันทึกไม่สำเร็จ', res.error, false);
          }
        })
        .withFailureHandler(function(err) {
          updateStatusModalDone('บันทึกล้มเหลว', err.message, false);
        })
        .saveCurriculumBatch(metadata, detailsList);
    }

    // ----------------------------------------------------
    // MANAGE DATATABLE & PAGINATION CONTROLLERS
    // ----------------------------------------------------
    function loadCurriculums(page) {
      currentPageNum = page;
      const grade = document.getElementById('filter-grade').value;
      const year = document.getElementById('filter-year').value;
      
      const tbody = document.getElementById('manage-table-body');
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin" style="margin-right:10px;"></i> กำลังโหลดข้อมูล...</td></tr>`;
      
      google.script.run
        .withSuccessHandler(function(res) {
          tbody.innerHTML = '';
          
          if (!res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-muted);">ไม่พบหลักสูตรตรงตามเกณฑ์ค้นหา</td></tr>`;
            updatePagination(0);
            return;
          }
          
          totalRecordsCount = res.totalCount;
          updatePagination(totalRecordsCount);
          
          res.data.forEach(item => {
            const tr = document.createElement('tr');
            
            // Format dates
            let updatedText = '-';
            if (item.updated_at) {
              const dt = new Date(item.updated_at);
              updatedText = `${dt.getDate()}/${dt.getMonth()+1}/${dt.getFullYear() + 543} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')} น.`;
            }
            
            tr.innerHTML = `
              <td style="font-weight:600; color:var(--primary-color);">${item.grade_level}</td>
              <td>${item.program_name}</td>
              <td class="col-center" style="font-weight:bold;">${item.school_year}</td>
              <td><span class="badge badge-success">${item.status}</span></td>
              <td style="font-size:0.8rem; color:var(--text-muted);">${updatedText}</td>
              <td class="actions-cell">
                <button class="btn btn-secondary btn-icon-only" title="แก้ไข" onclick="editCurriculum('${item.curriculum_id}')" style="padding:8px 10px;"><i class="fa-solid fa-pen-to-square"></i></button>
                <button class="btn btn-accent btn-icon-only" title="พิมพ์รายงาน" onclick="printCurriculum('${item.curriculum_id}')" style="padding:8px 10px;"><i class="fa-solid fa-print"></i></button>
                <button class="btn btn-danger btn-icon-only" title="ลบ" onclick="confirmDeleteCurriculum('${item.curriculum_id}', '${item.grade_level} ${item.program_name}')" style="padding:8px 10px;"><i class="fa-solid fa-trash-can"></i></button>
              </td>
            `;
            tbody.appendChild(tr);
          });
        })
        .withFailureHandler(function(err) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:#EF4444;">โหลดข้อมูลล้มเหลว: ${err.message}</td></tr>`;
          showToast('การดึงข้อมูลจากฐานข้อมูลล้มเหลว', 'error');
        })
        .getCurriculums(currentPageNum, currentLimit, grade, year);
    }
    
    function resetFilters() {
      document.getElementById('filter-grade').value = '';
      document.getElementById('filter-year').value = '';
      loadCurriculums(1);
    }
    
    function updatePagination(totalCount) {
      const startIdx = totalCount === 0 ? 0 : (currentPageNum - 1) * currentLimit + 1;
      let endIdx = currentPageNum * currentLimit;
      if (endIdx > totalCount) endIdx = totalCount;
      
      document.getElementById('pagination-info').innerText = `แสดงข้อมูล ${startIdx} ถึง ${endIdx} จาก ${totalCount} รายการ`;
      
      document.getElementById('btn-prev-page').disabled = (currentPageNum <= 1);
      document.getElementById('btn-next-page').disabled = (endIdx >= totalCount);
    }
    
    function prevPage() {
      if (currentPageNum > 1) {
        loadCurriculums(currentPageNum - 1);
      }
    }
    
    function nextPage() {
      const maxPage = Math.ceil(totalRecordsCount / currentLimit);
      if (currentPageNum < maxPage) {
        loadCurriculums(currentPageNum + 1);
      }
    }
    
    // Edit Curriculum Action
    function editCurriculum(curriculumId) {
      showStatusModal('กำลังดึงข้อมูลเพื่อแก้ไข', 'ดึงข้อมูลวิชา...');
      
      // Get all curriculums to locate metadata
      google.script.run
        .withSuccessHandler(function(res) {
          const item = res.data.find(x => x.curriculum_id === curriculumId);
          if (!item) {
            updateStatusModalDone('ข้อผิดพลาด', 'ไม่พบข้อมูลหลักสูตรที่เลือก', false);
            return;
          }
          
          // Populate metadata
          document.getElementById('editor-curriculum-id').value = item.curriculum_id;
          document.getElementById('editor-grade-level').value = item.grade_level;
          onCurriculumGradeChange();
          document.getElementById('editor-program-name').value = item.program_name;
          document.getElementById('editor-school-year').value = item.school_year;
          
          document.getElementById('editor-page-title').innerHTML = `<i class="fa-solid fa-file-signature"></i> แก้ไขโครงสร้างหลักสูตร: ${item.grade_level} (${item.program_name})`;
          
          // Fetch curriculum details
          google.script.run
            .withSuccessHandler(function(details) {
              clearEditorTable();
              
              if (details.length > 0) {
                details.forEach(det => {
                  addNewEditorRow(det);
                });
              } else {
                for (let i = 0; i < 5; i++) addNewEditorRow();
              }
              
              hideStatusModal();
              switchPage('import');
            })
            .withFailureHandler(function(err) {
              updateStatusModalDone('ดึงรายละเอียดล้มเหลว', err.message, false);
            })
            .getCurriculumDetails(curriculumId);
        })
        .withFailureHandler(function(err) {
          updateStatusModalDone('ดึงข้อมูลล้มเหลว', err.message, false);
        })
        .getCurriculums(1, 9999, '', ''); // search globally to find matching ID
    }
    
    // Print Action
    function printCurriculum(curriculumId) {
      if (WEB_APP_URL) {
        // Open immediately to avoid browser popup blocker
        const printUrl = `${WEB_APP_URL}?action=print&id=${curriculumId}`;
        window.open(printUrl, '_blank');
      } else {
        // Fallback for dev mode where webAppUrl might be empty
        showToast('กำลังเตรียมพิมพ์รายงาน...', 'info');
        google.script.run
          .withSuccessHandler(function(url) {
            if (url) {
              const printUrl = `${url}?action=print&id=${curriculumId}`;
              window.open(printUrl, '_blank');
            } else {
              showToast('ไม่สามารถสร้างลิงก์พิมพ์รายงานได้ กรุณา Deploy เว็บแอปก่อน', 'error');
            }
          })
          .withFailureHandler(function(err) {
            showToast('ล้มเหลว: ' + err.message, 'error');
          })
          .getUrl();
      }
    }
    
    // Delete Action
    function confirmDeleteCurriculum(curriculumId, name) {
      if (confirm(`คุณต้องการลบหลักสูตร "${name}" และวิชาที่เกี่ยวข้องทั้งหมดใช่หรือไม่? (การกระทำนี้ไม่สามารถยกเลิกได้)`)) {
        showStatusModal('กำลังลบข้อมูล', 'กำลังนำหลักสูตรออกจากฐานข้อมูล...');
        google.script.run
          .withSuccessHandler(function(res) {
            if (res.success) {
              updateStatusModalDone('ลบข้อมูลสำเร็จ', 'ลบหลักสูตรออกจากระบบแล้ว', true);
              setTimeout(() => {
                hideStatusModal();
                loadCurriculums(currentPageNum);
              }, 1000);
            } else {
              updateStatusModalDone('ลบข้อมูลไม่สำเร็จ', res.error, false);
            }
          })
          .withFailureHandler(function(err) {
            updateStatusModalDone('การลบล้มเหลว', err.message, false);
          })
          .deleteCurriculum(curriculumId);
      }
    }

    // ─── Curriculum Assignment Page ──────────────────────────────────────────
    var _caStudents = [];      // [{rowIndex, number, name, studentId, curriculumId}]
    var _caCurriculums = [];   // [{id, grade, program, year}]
    var _caInited = false;

    /** เรียกตอน switchPage('assign') — โหลด rooms+curriculums ครั้งแรก */
    function caInitPage() {
      if (_caInited) return;
      _caInited = true;
      google.script.run
        .withSuccessHandler(function(d) {
          // populate rooms dropdown
          const roomSel = document.getElementById('ca-room-sel');
          d.rooms.forEach(function(r) {
            const o = document.createElement('option');
            o.value = r; o.textContent = r;
            roomSel.appendChild(o);
          });
          _caCurriculums = d.curriculums;
          // populate bulk dropdown
          const bulkSel = document.getElementById('ca-bulk-curr');
          bulkSel.innerHTML = '<option value="">-- เลือกหลักสูตร --</option>';
          d.curriculums.forEach(function(c) {
            const o = document.createElement('option');
            o.value = c.id;
            o.textContent = c.grade + ' — ' + c.program + ' (' + c.year + ')';
            bulkSel.appendChild(o);
          });
        })
        .withFailureHandler(function(e) { caShowErr('โหลด rooms ไม่สำเร็จ: ' + e.message); })
        .getStudentsForAssign('');
    }

    /** โหลดนักเรียนตามห้องที่เลือก (Auto-load) */
    function caLoad() {
      const roomSel = document.getElementById('ca-room-sel');
      const room = roomSel.value;
      if (!room) return;

      roomSel.disabled = true;
      caShowLoadingState();
      caHideAlerts();

      google.script.run
        .withSuccessHandler(function(d) {
          roomSel.disabled = false;
          _caStudents = d.students;
          _caCurriculums = d.curriculums;
          caRenderTable();
        })
        .withFailureHandler(function(e) {
          roomSel.disabled = false;
          caShowErr('โหลดไม่สำเร็จ: ' + e.message);
          caRenderTable();
        })
        .getStudentsForAssign(room);
    }

    /** แสดง Loading state เมื่อกำลังดึงข้อมูลรายชื่อนักเรียน */
    function caShowLoadingState() {
      const empty = document.getElementById('ca-empty');
      const wrap  = document.getElementById('ca-table-wrap');
      const saveBtn = document.getElementById('ca-save-btn');
      const bulkBox = document.getElementById('ca-bulk-box');

      wrap.style.display = 'none';
      saveBtn.style.display = 'none';
      bulkBox.style.display = 'none';

      empty.style.display = 'block';
      empty.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin" style="font-size:42px;display:block;margin-bottom:14px;color:var(--primary-color)"></i>
        <p style="font-size:15px;font-weight:600;color:var(--primary-color)">กำลังโหลดรายชื่อนักเรียน...</p>
        <p style="font-size:13px;margin-top:4px;color:var(--text-muted)">โปรดรอสักครู่ ระบบกำลังค้นหาข้อมูล</p>
      `;
    }

    /** แสดงตาราง */
    function caRenderTable() {
      const empty = document.getElementById('ca-empty');
      const wrap  = document.getElementById('ca-table-wrap');
      const saveBtn = document.getElementById('ca-save-btn');
      const bulkBox = document.getElementById('ca-bulk-box');

      // คืนค่า empty state ปรกติ
      empty.innerHTML = `
        <i class="fa-solid fa-user-graduate" style="font-size:48px;display:block;margin-bottom:14px;color:var(--primary-light);opacity:.4"></i>
        <p style="font-size:15px;font-weight:500">เลือกห้องเรียนและกดโหลดรายชื่อ</p>
        <p style="font-size:13px;margin-top:4px;opacity:.7">ระบบจะแสดงรายชื่อนักเรียนพร้อมสถานะหลักสูตร</p>
      `;

      if (!_caStudents || _caStudents.length === 0) {
        empty.style.display = 'block'; wrap.style.display = 'none';
        saveBtn.style.display = 'none'; bulkBox.style.display = 'none';
        return;
      }

      empty.style.display = 'none'; wrap.style.display = 'block';
      saveBtn.style.display = 'inline-flex'; bulkBox.style.display = 'flex';

      // populate bulk dropdown (update ทุกครั้งที่โหลด)
      const bulkSel = document.getElementById('ca-bulk-curr');
      bulkSel.innerHTML = '<option value="">-- เลือกหลักสูตร --</option>';
      _caCurriculums.forEach(function(c) {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = c.grade + ' — ' + c.program + ' (' + c.year + ')';
        bulkSel.appendChild(o);
      });

      const tbody = document.getElementById('ca-tbody');
      tbody.innerHTML = '';
      _caStudents.forEach(function(s, i) {
        // สร้าง options ของหลักสูตร
        let opts = '<option value="">-- ยังไม่กำหนด --</option>';
        _caCurriculums.forEach(function(c) {
          const sel = s.curriculumId === c.id ? ' selected' : '';
          opts += `<option value="${c.id}"${sel}>${c.grade} — ${c.program} (${c.year})</option>`;
        });

        const hasCurr = !!s.curriculumId;
        const badge = hasCurr
          ? '<div style="display:inline-flex;flex-direction:column;align-items:center;padding:4px 10px;border-radius:8px;background:#dcfce7;color:#166534;border:1px solid #86efac;font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap"><i class="fa-solid fa-circle-check" style="font-size:13px;margin-bottom:2px"></i><span>กำหนดแล้ว</span></div>'
          : '<div style="display:inline-flex;flex-direction:column;align-items:center;padding:4px 10px;border-radius:8px;background:#fef9c3;color:#854d0e;border:1px solid #fde047;font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap"><i class="fa-solid fa-triangle-exclamation" style="font-size:13px;margin-bottom:2px"></i><span>ยังไม่กำหนด</span></div>';

        const evenBg = i % 2 === 0 ? 'background:rgba(255,255,255,.6)' : 'background:rgba(241,245,249,.5)';
        const tr = document.createElement('tr');
        tr.dataset.idx = i;
        tr.style.cssText = evenBg;
        tr.innerHTML = `
          <td style="padding:10px 8px;text-align:center;color:var(--text-muted);font-weight:600">${s.number}</td>
          <td style="padding:10px 8px;padding-left:18px;color:var(--text-dark);font-weight:500">${s.name}</td>
          <td style="padding:10px 8px;text-align:center">
            <select data-idx="${i}" onchange="caUpdateStudent(this)"
              style="padding:8px 12px;border:1.5px solid rgba(59,130,246,.25);border-radius:8px;font-size:13px;background:rgba(255,255,255,.8);color:var(--text-dark);font-family:inherit;min-width:240px;outline:none;cursor:pointer">
              ${opts}
            </select>
          </td>
          <td style="padding:10px 8px;text-align:center" id="ca-status-${i}">${badge}</td>`;
        tbody.appendChild(tr);
      });
    }

    /** อัปเดต curriculumId ของนักเรียนในหน่วยความจำเมื่อ Dropdown เปลี่ยน */
    function caUpdateStudent(sel) {
      const idx = parseInt(sel.dataset.idx);
      _caStudents[idx].curriculumId = sel.value;
      const statusCell = document.getElementById('ca-status-' + idx);
      if (statusCell) {
        statusCell.innerHTML = sel.value
          ? '<div style="display:inline-flex;flex-direction:column;align-items:center;padding:4px 10px;border-radius:8px;background:#dcfce7;color:#166534;border:1px solid #86efac;font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap"><i class="fa-solid fa-circle-check" style="font-size:13px;margin-bottom:2px"></i><span>กำหนดแล้ว</span></div>'
          : '<div style="display:inline-flex;flex-direction:column;align-items:center;padding:4px 10px;border-radius:8px;background:#fef9c3;color:#854d0e;border:1px solid #fde047;font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap"><i class="fa-solid fa-triangle-exclamation" style="font-size:13px;margin-bottom:2px"></i><span>ยังไม่กำหนด</span></div>';
      }
    }

    /** ฟังก์ชันเมื่อเปลี่ยนการเลือกห้องเรียน (Auto-load) */
    function caOnRoomChange(roomVal) {
      if (roomVal) {
        caLoad();
      } else {
        _caStudents = [];
        caRenderTable();
        caHideAlerts();
      }
    }

    /** กำหนดหลักสูตรให้ทั้งห้องพร้อมกัน */
    function caBulk() {
      const cid = document.getElementById('ca-bulk-curr').value;
      if (!cid) { caShowErr('กรุณาเลือกหลักสูตรที่ต้องการกำหนด'); return; }
      document.querySelectorAll('#ca-tbody select[data-idx]').forEach(function(sel) {
        sel.value = cid;
        caUpdateStudent(sel);
      });
      caHideAlerts();
    }

    /** บันทึก */
    function caSave() {
      const assignments = _caStudents.map(function(s) {
        return { rowIndex: s.rowIndex, curriculumId: s.curriculumId };
      });
      const btn = document.getElementById('ca-save-btn');
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึก...';
      caHideAlerts();

      google.script.run
        .withSuccessHandler(function(r) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกหลักสูตรทั้งหมด';
          document.getElementById('ca-ok').style.display = 'block';
          document.getElementById('ca-ok').innerHTML =
            '<i class="fa-solid fa-check-circle"></i> บันทึกเรียบร้อย ' + r.saved + ' รายการ';
        })
        .withFailureHandler(function(e) {
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกหลักสูตรทั้งหมด';
          caShowErr('บันทึกไม่สำเร็จ: ' + e.message);
        })
        .saveStudentCurriculums(assignments);
    }

    function caHideAlerts() {
      document.getElementById('ca-ok').style.display = 'none';
      document.getElementById('ca-err').style.display = 'none';
    }
    function caShowErr(msg) {
      document.getElementById('ca-err').style.display = 'block';
      document.getElementById('ca-err').innerHTML =
        '<i class="fa-solid fa-triangle-exclamation"></i> ' + msg;
    }
