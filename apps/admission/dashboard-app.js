        // URL injected at render time from server — no async call needed
        let currentUrl = './dashboard.html';
        let user = {}, currentId = "", currentIdCard = "", fullData = [];

        function getValidAppUrl() {
            // currentUrl is set by getAppUrl() backend call — always prefer it
            return currentUrl || '';
        }

        // Convert Gregorian date from picker to Thai Buddhist date text
        document.getElementById('staffEnrollDateInput').addEventListener('change', function() {
            if(!this.value) { document.getElementById('staffEnrollDate').value = ""; return; }
            const d = new Date(this.value);
            const thMonths = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
            document.getElementById('staffEnrollDate').value = d.getDate() + " " + thMonths[d.getMonth()] + " " + (d.getFullYear() + 543);
        });

        // Format and restrict staffStudentID to 5 digits max with Real-time Duplicate Checking
        let idCheckTimeout = null;
        let lastCheckedId = "";
        let isStudentIdDuplicate = false;

        function triggerCheckStudentIdDuplicate() {
            const inputEl = document.getElementById('staffStudentID');
            if (!inputEl) return;
            const val = (inputEl.value || '').trim();
            if (val.length < 5) {
                isStudentIdDuplicate = false;
                inputEl.style.borderColor = '#3b82f6';
                inputEl.style.boxShadow = '0 2px 8px rgba(59,130,246,0.15)';
                if (val.length > 0) {
                    updateStudentIdBadge('กำลังกรอก (' + val.length + '/5 หลัก)', 'warning');
                } else {
                    updateStudentIdBadge('รอเจ้าหน้าที่กรอกรหัส', 'warning');
                }
                return;
            }

            if (val === lastCheckedId) return;
            lastCheckedId = val;

            updateStudentIdBadge('กำลังตรวจสอบเลขซ้ำในฐานข้อมูล...', 'info');
            inputEl.style.borderColor = '#3b82f6';

            google.script.run
                .withSuccessHandler(res => {
                    if (!res) return;
                    if (!res.available) {
                        isStudentIdDuplicate = true;
                        inputEl.style.borderColor = '#ef4444';
                        inputEl.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.25)';
                        updateStudentIdBadge('เลขซ้ำกับ: ' + res.studentName, 'danger');
                        showSitaToast(res.message, 'error', 'ตรวจพบเลขประจำตัวซ้ำในฐานข้อมูล');
                    } else {
                        isStudentIdDuplicate = false;
                        inputEl.style.borderColor = '#10b981';
                        inputEl.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.25)';
                        updateStudentIdBadge('ใช้งานได้ (ไม่ซ้ำ)', 'success');
                    }
                })
                .withFailureHandler(err => {
                    updateStudentIdBadge('ตรวจสอบไม่สำเร็จ: ' + err.message, 'warning');
                })
                .checkStudentIDAvailability(val, currentIdCard);
        }

        document.getElementById('staffStudentID').addEventListener('input', function() {
            this.value = this.value.replace(/\D/g, '').slice(0, 5);
            clearTimeout(idCheckTimeout);
            idCheckTimeout = setTimeout(triggerCheckStudentIdDuplicate, 350);
        });

        document.getElementById('staffStudentID').addEventListener('blur', function() {
            triggerCheckStudentIdDuplicate();
        });

        function refreshStats() {
            google.script.run.withSuccessHandler(res => {
                // Update landing page counters
                const t1 = document.getElementById('statTotal');
                if(t1) t1.innerText = res.total;
                const p1 = document.getElementById('statPending');
                if(p1) p1.innerText = res.pending;
            }).getDashboardStats();
        }
        refreshStats();

        // Reset and go home
        function goHome() {
            stopAutoRefresh();
            user = {}; 
            document.getElementById('password').value = '';
            document.getElementById('username').value = '';
            
            // Reset evaluation sections
            document.getElementById('staffDiv').style.display = 'none';
            document.getElementById('dirDiv').style.display = 'none';

            document.getElementById('dashboardSection').style.display = 'none';
            document.getElementById('loginSection').style.display = 'none';
            document.getElementById('modalSection').style.display = 'none';
            document.getElementById('adminPanel').style.display = 'none';
            document.getElementById('backupPanel').style.display = 'none';
            
            // Hide sidebar config options on logout
            const mal = document.getElementById('menuAdminLink');
            if (mal) mal.style.display = 'none';
            const mbl = document.getElementById('menuBackupLink');
            if (mbl) mbl.style.display = 'none';
            
            document.getElementById('landingSection').style.display = 'block';
            refreshStats();
        }

        // Sidebar Navigation scroll animation
        function scrollToSection(elementId) {
            const section = document.getElementById(elementId);
            if(section) {
                // Update active link style
                document.querySelectorAll('.menu-item').forEach(link => {
                    link.classList.remove('active');
                });
                
                const activeLink = document.querySelector(`.menu-item[href="#${elementId}"]`);
                if(activeLink) {
                    activeLink.classList.add('active');
                } else if(elementId === 'table-section' && document.getElementById('menuTable')) {
                    document.getElementById('menuTable').classList.add('active');
                } else if(elementId === 'backupPanel' && document.getElementById('menuBackupLink')) {
                    document.getElementById('menuBackupLink').classList.add('active');
                } else if(elementId === 'adminPanel' && document.getElementById('menuAdminLink')) {
                    document.getElementById('menuAdminLink').classList.add('active');
                }
                
                section.scrollIntoView({ behavior: 'smooth' });
            }
        }



        let activePdfUrl = "";

        // ใช้ anchor.click() แทน window.open() เพื่อหลีก popup blocker ใน GAS iframe
        function openInNewTab(url) {
            const a = document.createElement('a');
            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }

        function printDirect(idx) {
            const row = fullData[idx];
            if (!row) return alert('ไม่พบข้อมูลผู้สมัคร กรุณารีเฟรชตารางข้อมูลอีกครั้งครับ');
            if (!currentUrl) return alert('ไม่พบ URL กรุณารีเฟรหน้าใหม่');
            activePdfUrl = currentUrl + '?page=form&print_id=' + encodeURIComponent(row[3]);
            openInNewTab(activePdfUrl);
        }

        function openEnrollmentForm(idx) {
            const row = fullData[idx];
            if (!row) return alert('ไม่พบข้อมูลผู้สมัคร กรุณารีเฟรชตารางข้อมูลอีกครั้งครับ');
            if (!currentUrl) return alert('ไม่พบ URL กรุณารีเฟรหน้าใหม่');
            openInNewTab(currentUrl + '?page=form&print_id=' + encodeURIComponent(row[3]) + '&doc_type=enrollment');
        }

        function printStudentForm() {
            const row = fullData[currentId];
            if (!row) return alert('ไม่พบข้อมูลผู้สมัคร กรุณารีเฟรชตารางข้อมูลอีกครั้งครับ');
            if (!currentUrl) return alert('ไม่พบ URL กรุณารีเฟรหน้าใหม่');
            activePdfUrl = currentUrl + '?page=form&print_id=' + encodeURIComponent(row[3]);
            openInNewTab(activePdfUrl);
        }

        function editStudentForm(idx) {
            const row = fullData[idx];
            if (!row) return alert('ไม่พบข้อมูลผู้สมัคร กรุณารีเฟรชตารางข้อมูลอีกครั้งครับ');
            if (!currentUrl) return alert('ไม่พบ URL กรุณารีเฟรหน้าใหม่');
            openInNewTab(currentUrl + '?page=form&edit_id=' + encodeURIComponent(row[3]) + '&auto_id=' + encodeURIComponent(row[0]));
        }

        function goToForm() {
            if (!currentUrl) return alert('ไม่พบ URL กรุณารีเฟรหน้าใหม่');
            openInNewTab(currentUrl + '?page=form');
        }

        function closePdfViewer() {
            // No-op for backwards compatibility
        }



        function showLogin() { 
            document.getElementById('landingSection').style.display = 'none'; 
            document.getElementById('loginSection').style.display = 'block'; 
        }

        let autoSyncTimer = null;
        function startAutoRefresh() {
            stopAutoRefresh();
            // Automatically clear cache and refresh data every 60 seconds
            autoSyncTimer = setInterval(() => {
                const dash = document.getElementById('dashboardSection');
                if (dash && dash.style.display !== 'none') {
                    google.script.run
                        .withSuccessHandler(() => {
                            loadTable(true);
                            refreshStats();
                        })
                        .clearSystemCache();
                }
            }, 60000);
        }

        function stopAutoRefresh() {
            if (autoSyncTimer) {
                clearInterval(autoSyncTimer);
                autoSyncTimer = null;
            }
        }

        function login() {
            const u = document.getElementById('username').value;
            const p = document.getElementById('password').value;
            if(!u) return alert("กรุณาเลือกตำแหน่งผู้ใช้งานก่อนเข้าสู่ระบบครับ");
            if(!p) return alert("กรุณากรอกรหัสผ่านด้วยครับ");
            google.script.run.withSuccessHandler(res => {
                if(res.success) {
                    user = res.user;
                    document.getElementById('loginSection').style.display = 'none';
                    document.getElementById('dashboardSection').style.display = 'flex';
                    document.getElementById('roleLabel').innerText = `(${user.name})`;
                    
                    // Show settings based on role
                    if(user.role === 'admin') {
                        document.getElementById('adminPanel').style.display = 'block';
                        document.getElementById('menuAdminLink').style.display = 'flex';
                    }
                    if(user.role === 'academic' || user.role === 'admin') {
                        document.getElementById('backupPanel').style.display = 'block';
                        document.getElementById('menuBackupLink').style.display = 'flex';
                    }
                    // Auto clear cache and refresh on login
                    clearAppCache(true);
                    startAutoRefresh();
                } else alert("รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่อีกครั้ง");
            }).checkLogin(u, p);
        }

        let filteredData = [];
        let currentPage = 1;
        let pageSize = 20;

        function showSitaToast(msg, type = 'info', title = '') {
            if (type === 'success') toastSuccess(msg, title || 'สำเร็จ');
            else if (type === 'error') toastError(msg, title || 'เกิดข้อผิดพลาด');
            else if (type === 'warning') toastWarning(msg, title || 'คำเตือน');
            else toastInfo(msg, title || 'แจ้งเตือน');
        }

        function clearAppCache(silent = false) {
            const btn = document.getElementById('btnClearCache');
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>กำลังล้างแคช...</span>'; }
            google.script.run
                .withSuccessHandler(res => {
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-broom"></i> <span>ล้างแคชระบบ</span>'; }
                    if (!silent) {
                        showSitaToast(res.message || 'ล้างแคชระบบสำเร็จแล้ว', 'success');
                    }
                    loadTable(silent);
                })
                .withFailureHandler(err => {
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-broom"></i> <span>ล้างแคชระบบ</span>'; }
                    if (!silent) {
                        showSitaToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
                    }
                })
                .clearSystemCache();
        }

        function loadTable(silent = false) {
            if (!silent || !fullData || fullData.length === 0) {
                document.getElementById('tableBody').innerHTML = '<tr><td colspan="6" align="center" style="padding: 24px; color: var(--text-muted);"><i class="fa-solid fa-spinner fa-spin" style="margin-right: 8px; color: var(--primary-blue);"></i> กำลังโหลดข้อมูลรายการใบสมัคร...</td></tr>';
            }
            google.script.run.withSuccessHandler(data => {
                fullData = data || [];
                applyFilters();
            }).withFailureHandler(e => {
                document.getElementById('tableBody').innerHTML = `<tr><td colspan="6" align="center" style="padding: 24px; color: #ef4444; font-weight: 600;"><i class="fa-solid fa-circle-exclamation" style="margin-right: 8px;"></i> เกิดข้อผิดพลาดเชื่อมต่อเซิร์ฟเวอร์: ${escapeHtml(e.message)}</td></tr>`;
            }).getDashboardData();
        }

        function applyFilters() {
            currentPage = 1;
            renderFilteredTable();
        }

        function renderFilteredTable() {
            const searchInput = document.getElementById('tableSearchInput');
            const docSelect = document.getElementById('filterDocStatus');
            const dirSelect = document.getElementById('filterDirStatus');

            const q = (searchInput ? searchInput.value : '').toLowerCase().trim();
            const docFilter = (docSelect ? docSelect.value : 'ALL');
            const dirFilter = (dirSelect ? dirSelect.value : 'ALL');

            filteredData = [];
            for (let i = 0; i < fullData.length; i++) {
                const r = fullData[i];
                const id = (r[0] || '').toString().toLowerCase();
                const name = (r[4] || '').toString().toLowerCase();
                const level = (r[2] || '').toString().toLowerCase();
                const idCard = (r[3] || '').toString().toLowerCase();
                const phone = (r[5] || '').toString().toLowerCase();
                const docStat = (r[20] || 'รอตรวจสอบ').toString();
                const dirStat = (r[21] || 'รอพิจารณา').toString();

                if (q) {
                    const matchQ = id.includes(q) || name.includes(q) || level.includes(q) || idCard.includes(q) || phone.includes(q);
                    if (!matchQ) continue;
                }
                if (docFilter !== 'ALL' && docStat !== docFilter) continue;
                if (dirFilter !== 'ALL' && dirStat !== dirFilter) continue;

                filteredData.push({ row: r, origIdx: i });
            }

            const totalFiltered = filteredData.length;
            const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
            if (currentPage > totalPages) currentPage = totalPages;

            const countEl = document.getElementById('filterResultCount');
            if (countEl) {
                countEl.textContent = `แสดง ${totalFiltered} จากทั้งหมด ${fullData.length} รายการ`;
            }

            const start = (currentPage - 1) * pageSize;
            const end = start + pageSize;
            const pageRows = filteredData.slice(start, end);

            let html = '';
            if (pageRows.length > 0) {
                pageRows.forEach(item => {
                    const r = item.row;
                    const i = item.origIdx;
                    let docTxt = r[20] || 'รอตรวจสอบ', dirTxt = r[21] || 'รอพิจารณา';
                    
                    let badgeClass1 = 'badge-gray';
                    if (docTxt === 'เอกสารครบถ้วน') badgeClass1 = 'badge-green';
                    else if (docTxt === 'เอกสารไม่ครบ') badgeClass1 = 'badge-orange';
                    
                    let badgeClass2 = 'badge-gray';
                    if (dirTxt === 'อนุมัติให้รับเข้าเรียน') badgeClass2 = 'badge-blue';
                    else if (dirTxt === 'ไม่อนุมัติ') badgeClass2 = 'badge-orange';
                    
                    let rJson = {}; 
                    try { rJson = JSON.parse(r[r.length - 1] || "{}"); } catch(e){}

                    // นำเข้าข้อมูลได้ทันทีโดยไม่ต้องรอผู้อำนวยการอนุมัติ (ตราบใดที่ไม่ได้ถูกตั้งสถานะไม่อนุมัติ)
                    const canImport   = (r[21] !== 'ไม่อนุมัติ');

                    // Action Rows setup
                    let row1 = `<button class="act-view" onclick="openModal(${i})"><i class="fa-solid fa-magnifying-glass"></i> ตรวจสอบ</button>
                                <button class="act-enroll" onclick="openEnrollmentForm(${i})"><i class="fa-solid fa-print"></i> พิมพ์เอกสาร</button>`;
                    let row2 = "";
                    if(user.role === 'academic' || user.role === 'admin') {
                        row2 = `<button class="act-edit" onclick="editStudentForm(${i})"><i class="fa-solid fa-pen-to-square"></i> แก้ไข</button>
                                <button class="act-del"  onclick="delRow(${i}, '${r[3]}')"><i class="fa-solid fa-trash-can"></i> ลบ</button>`;
                    }
                    let actionBtns = `<div class="btn-group">
                                        <div class="btn-row">${row1}</div>
                                        ${row2 ? `<div class="btn-row">${row2}</div>` : ""}
                                      </div>`;
                    html += `<tr>
                        <td style="font-weight: 700; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; color: var(--primary-blue);">${r[0]}</td>
                        <td style="font-weight: 600;">${r[4]}</td>
                        <td>${r[2]}</td>
                        <td><span class="badge ${badgeClass1}">${docTxt}</span></td>
                        <td><span class="badge ${badgeClass2}">${dirTxt}</span></td>
                        <td class="action-td" align="center">${actionBtns}</td>
                    </tr>`;
                });
                document.getElementById('tableBody').innerHTML = html;
            } else {
                document.getElementById('tableBody').innerHTML = '<tr><td colspan="6" align="center">ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา</td></tr>';
            }

            // Update pagination buttons
            const pageInfo = document.getElementById('pageInfo');
            if (pageInfo) pageInfo.textContent = `หน้า ${currentPage} / ${totalPages}`;
            const btnPrev = document.getElementById('btnPrevPage');
            if (btnPrev) btnPrev.disabled = (currentPage <= 1);
            const btnNext = document.getElementById('btnNextPage');
            if (btnNext) btnNext.disabled = (currentPage >= totalPages);
        }

        function prevPage() {
            if (currentPage > 1) {
                currentPage--;
                renderFilteredTable();
            }
        }

        function nextPage() {
            const totalPages = Math.ceil(filteredData.length / pageSize);
            if (currentPage < totalPages) {
                currentPage++;
                renderFilteredTable();
            }
        }

        function changePageSize(val) {
            pageSize = parseInt(val, 10) || 20;
            currentPage = 1;
            renderFilteredTable();
        }

        // ดึงรายชื่อหลักสูตรที่ไม่ซ้ำจากระบบหลักสูตร (CURRICULUM_DB_ID) มาแสดงที่ปุ่ม Radio เพียงจุดเดียว
        function fetchAndPopulateCurriculums(savedVal, studentLevel) {
            if (typeof google !== 'undefined' && google.script && google.script.run && google.script.run.getAvailableCurriculums) {
                google.script.run.withSuccessHandler(function(currList) {
                    const radioBox = document.getElementById('staffClassTypeRadioContainer');
                    if (!currList || currList.length === 0 || !radioBox) return;

                    // กรองตามระดับชั้น (มัธยม หรือ ประถม)
                    let filtered = currList;
                    if (studentLevel) {
                        filtered = currList.filter(c => {
                            const gl = (c.gradeLevel || '').toString().toLowerCase();
                            if (studentLevel === 'ประถม') {
                                return gl.includes('ประถม') || gl.includes('p');
                            } else if (studentLevel === 'มัธยม') {
                                return gl.includes('มัธยม') || gl.includes('ม.') || gl.includes('m');
                            }
                            return true;
                        });
                    }

                    radioBox.innerHTML = '';
                    filtered.forEach(c => {
                        const cid = c.id;
                        const displayName = c.programName || cid;
                        const isChecked = (savedVal && (savedVal === cid || savedVal === c.programName || savedVal === displayName)) ? 'checked' : '';
                        const lbl = document.createElement('label');
                        lbl.style.cssText = 'font-weight:normal; margin:0; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; padding: 5px 12px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:0.9em; transition: all 0.2s;';
                        lbl.innerHTML = `<input type="radio" name="staffClassType" value="${cid}" style="width: auto; margin:0;" ${isChecked}> ${displayName}`;
                        radioBox.appendChild(lbl);
                    });
                }).getAvailableCurriculums();
            }
        }

        function updateStudentIdBadge(text, type) {
            const badge = document.getElementById('studentIdStatusBadge');
            if (!badge) return;
            if (!text || type === 'none') {
                badge.style.display = 'none';
                return;
            }
            badge.style.display = 'inline-block';
            badge.textContent = text;
            if (type === 'success') {
                badge.style.background = '#dcfce7';
                badge.style.color = '#15803d';
                badge.style.border = '1px solid #86efac';
            } else if (type === 'info') {
                badge.style.background = '#eff6ff';
                badge.style.color = '#1d4ed8';
                badge.style.border = '1px solid #bfdbfe';
            } else if (type === 'warning') {
                badge.style.background = '#fef3c7';
                badge.style.color = '#b45309';
                badge.style.border = '1px solid #fde68a';
            } else {
                badge.style.background = '#f1f5f9';
                badge.style.color = '#475569';
                badge.style.border = '1px solid #cbd5e1';
            }
        }

        function fetchNextAvailableStudentId(isManualClick = false) {
            const inputEl = document.getElementById('staffStudentID');
            const btn = document.getElementById('btnAutoAssignID');
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>กำลังตรวจสอบ...</span>'; }
            updateStudentIdBadge('กำลังค้นหาเลขว่าง...', 'info');

            google.script.run
                .withSuccessHandler(res => {
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> <span>ออกเลขอัตโนมัติ</span>'; }
                    if (res && res.success && res.studentId) {
                        if (inputEl) inputEl.value = res.studentId;
                        updateStudentIdBadge('รันเลขอัตโนมัติ #' + res.studentId, 'success');
                        if (isManualClick) {
                            showSitaToast('ออกรหัสประจำตัวนักเรียนใหม่ ' + res.studentId + ' สำเร็จ (ตรวจสอบไม่ซ้ำและนำเลขว่างกลับมาใช้)', 'success');
                        }
                    } else {
                        updateStudentIdBadge('ออกเลขอัตโนมัติไม่สำเร็จ', 'warning');
                        if (isManualClick) {
                            showSitaToast((res && res.message) || 'ไม่สามารถออกเลขประจำตัวได้', 'warning');
                        }
                    }
                })
                .withFailureHandler(err => {
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> <span>ออกเลขอัตโนมัติ</span>'; }
                    updateStudentIdBadge('เกิดข้อผิดพลาด', 'warning');
                    if (isManualClick) {
                        showSitaToast('เกิดข้อผิดพลาดในการรันเลข: ' + err.message, 'error');
                    }
                })
                .generateNextAvailableStudentID();
        }

        function fetchExistingStudentId(idCard, isManualClick = false) {
            const inputEl = document.getElementById('staffStudentID');
            const btn = document.getElementById('btnAutoAssignID');
            if (!idCard) {
                updateStudentIdBadge('ไม่พบเลขบัตรประชาชน', 'warning');
                return;
            }
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>กำลังค้นหาเลขเดิม...</span>'; }
            updateStudentIdBadge('กำลังค้นหาเลขประจำตัวเดิม...', 'info');

            const studentName = (document.getElementById('mName') ? document.getElementById('mName').innerText : '').trim();

            google.script.run
                .withSuccessHandler(res => {
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> <span>ดึงเลขเดิม</span>'; }
                    if (res && res.found && res.studentId) {
                        if (inputEl) inputEl.value = res.studentId;
                        updateStudentIdBadge('พบเลขเดิม: #' + res.studentId + ' (' + (res.source || 'ฐานข้อมูล') + ')', 'success');
                        showSitaToast('พบเลขประจำตัวเดิม #' + res.studentId + (res.studentName ? ' (' + res.studentName + ')' : ''), 'info', 'ดึงข้อมูลสำเร็จ');
                    } else {
                        updateStudentIdBadge('ไม่พบเลขเดิมในฐานข้อมูล', 'warning');
                        if (isManualClick) {
                            showSitaToast('ไม่พบประวัตินักเรียนเก่าในฐานข้อมูล ท่านสามารถกรอกเองหรือคลิกรันเลขใหม่ได้', 'warning', 'ไม่พบข้อมูล');
                        }
                    }
                })
                .withFailureHandler(err => {
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> <span>ดึงเลขเดิม</span>'; }
                    updateStudentIdBadge('ค้นหาไม่สำเร็จ', 'warning');
                    if (isManualClick) {
                        showSitaToast('เกิดข้อผิดพลาดในการค้นหา: ' + err.message, 'error');
                    }
                })
                .lookupExistingStudentID(idCard, studentName);
        }

        function onStudentTypeChanged(val) {
            // ไม่รันเลขอัตโนมัติ ให้เจ้าหน้าที่เป็นผู้กำหนดและกรอกเลขประจำตัวเอง
        }

        function handleAutoAssignStudentID() {
            const selectedTypeEl = document.querySelector('input[name="staffStudentType"]:checked');
            const studentType = selectedTypeEl ? selectedTypeEl.value : 'นักเรียนใหม่';
            if (studentType === 'นักเรียนเก่า') {
                fetchExistingStudentId(currentIdCard, true);
            } else {
                fetchNextAvailableStudentId(true);
            }
        }

function openModal(idx) {
            try {
                let row = fullData[idx];
                if(!row) return alert("ไม่พบข้อมูลผู้สมัคร กรุณารีเฟรชตารางข้อมูลอีกครั้งครับ");
                
                let rowJson = {};
                try { rowJson = JSON.parse(row[row.length - 1] || "{}"); } catch(e){}

                currentId = idx;
                currentIdCard = row[3]; 
                document.getElementById('mName').innerText = row[4];
                let eduText = `สำเร็จการศึกษาชั้น <strong>${row[6] || '-'}</strong> จากโรงเรียน <strong>${row[7] || '-'}</strong> อำเภอ/เขต <strong>${row[8] || '-'}</strong> จังหวัด <strong>${row[9] || '-'}</strong><br>เหตุผลที่ประสงค์จะย้ายโรงเรียน: <span style="color:#dc2626; font-weight:500;">${row[10] || '-'}</span>`;
                document.getElementById('mEducation').innerHTML = eduText;

                let links = [];
                const checkAndPush = (key, label) => { 
                    if(rowJson[key]) {
                        links.push(`<a href="${rowJson[key]}" target="_blank" class="menu-item active" style="padding: 6px 12px; font-size: 0.82em; display: inline-flex; align-items: center; gap: 6px; border-radius: 8px;"><i class="fa-solid fa-file-pdf"></i> ${label}</a>`); 
                    }
                };
                
                checkAndPush('photoUrl', 'รูปถ่าย');
                checkAndPush('doc_transcript_1_url', 'ปพ.1'); 
                checkAndPush('doc_transcript_6_url', 'ปพ.6'); 
                checkAndPush('doc_transcript_7_url', 'ปพ.7');
                checkAndPush('doc_house_student_url', 'ทะเบียนบ้าน (นร)'); 
                checkAndPush('doc_house_father_url', 'ทะเบียนบ้าน (บิดา)'); 
                checkAndPush('doc_house_mother_url', 'ทะเบียนบ้าน (มารดา)'); 
                checkAndPush('doc_house_parent_url', 'ทะเบียนบ้าน (ผปค)');
                checkAndPush('doc_id_student_url', 'บัตร ปชช (นร)'); 
                checkAndPush('doc_id_father_url', 'บัตร ปชช (บิดา)'); 
                checkAndPush('doc_id_mother_url', 'บัตร ปชช (มารดา)'); 
                checkAndPush('doc_id_parent_url', 'บัตร ปชช (ผปค)');
                checkAndPush('doc_birth_student_url', 'สูติบัตร');
                checkAndPush('doc_name_student_url', 'เปลี่ยนชื่อ (นร)'); 
                checkAndPush('doc_name_father_url', 'เปลี่ยนชื่อ (บิดา)'); 
                checkAndPush('doc_name_mother_url', 'เปลี่ยนชื่อ (มารดา)'); 
                checkAndPush('doc_name_parent_url', 'เปลี่ยนชื่อ (ผปค)');

                document.getElementById('mDocs').innerHTML = links.join(" ") || "<span style='color:gray;'>ไม่มีไฟล์เอกสารแนบในระบบ</span>";

                // Reset modal state
                document.getElementById('staffDiv').style.display = 'none';
                document.getElementById('dirDiv').style.display = 'none';
                document.getElementById('staffCanvas').style.display = 'none';
                document.getElementById('staffSigShow').style.display = 'none';
                document.getElementById('dirCanvas').style.display = 'none';
                document.getElementById('dirSigShow').style.display = 'none';
                document.getElementById('btnStaffClear').style.display = 'none';
                document.getElementById('btnDirClear').style.display = 'none';

                // Reset student ID state
                isStudentIdDuplicate = false;
                lastCheckedId = "";
                const inputIdEl = document.getElementById('staffStudentID');
                if (inputIdEl) {
                    inputIdEl.style.borderColor = '#3b82f6';
                    inputIdEl.style.boxShadow = '0 2px 8px rgba(59,130,246,0.15)';
                }
                updateStudentIdBadge('', 'none');

                // Unlock all controls by default
                document.getElementById('docStatus').disabled = false;
                document.getElementById('staffEnrollDateInput').disabled = false;
                document.getElementById('staffStudentID').readOnly = false;
                document.querySelectorAll('input[name="staffClassType"]').forEach(el => el.disabled = false);
                document.querySelectorAll('input[name="staffStudentType"]').forEach(el => el.disabled = false);
                document.querySelectorAll('input[name="dirStatusRadio"]').forEach(el => el.disabled = false);

                // แสดง Modal ก่อนเรียก initPad เพื่อให้ Canvas สามารถวัดขนาดความกว้างจริงของหน้าจอได้
                document.getElementById('dashboardSection').style.display = 'none';
                document.getElementById('modalSection').style.display = 'block';

                const btnModalImport = document.getElementById('btnModalImport');
                if (btnModalImport) {
                    btnModalImport.style.display = (user.role === 'academic' || user.role === 'admin') ? 'inline-flex' : 'none';
                    btnModalImport.disabled = false;
                    btnModalImport.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> ส่งเข้าฐานข้อมูล';
                }

                // Setup Academic Staff Evaluation view
                if (user.role === 'academic' || user.role === 'admin' || user.role === 'director') {
                    document.getElementById('staffDiv').style.display = 'block';
                    document.getElementById('docStatus').value = row[20] || '-';
                    
                    const savedCurrVal = rowJson.staffClassType || rowJson.curriculum_id || "";
                    const studentLevel = rowJson.level || "";
                    fetchAndPopulateCurriculums(savedCurrVal, studentLevel);
                    
                    document.getElementById('staffEnrollDate').value = rowJson.staffEnrollDate || "";
                    document.getElementById('staffEnrollDateInput').value = "";

                    // Populate student type (defaults to 'นักเรียนใหม่' if not specified)
                    const savedStudentType = rowJson.staffStudentType || 'นักเรียนใหม่';
                    document.querySelectorAll('input[name="staffStudentType"]').forEach(el => {
                        el.checked = (el.value === savedStudentType);
                    });

                    // Student ID resolution (เจ้าหน้าที่กรอกเอง ไม่รันเลขอัตโนมัติ)
                    const existingAssignedId = (rowJson.staffStudentID || '').toString().trim();
                    document.getElementById('staffStudentID').value = existingAssignedId;

                    if (existingAssignedId) {
                        updateStudentIdBadge('รหัสที่บันทึกแล้ว #' + existingAssignedId, 'secondary');
                    } else {
                        updateStudentIdBadge('รอเจ้าหน้าที่กรอกรหัส', 'warning');
                    }

                    const currVal = rowJson.staffClassType || rowJson.curriculum_id || "";
                    const selEl = document.getElementById('staffClassTypeSelect');
                    if (selEl) selEl.value = currVal;
                    document.querySelectorAll('input[name="staffClassType"]').forEach(el => {
                        el.checked = (el.value === currVal);
                        el.setAttribute('onchange', 'syncClassTypeFromRadio(this.value)');
                    });
                    document.getElementById('staffGradeLevel').value = rowJson.staffGradeLevel || "";
                    document.getElementById('staffClassRoom').value = rowJson.staffClassRoom || "";
                    
                    if(rowJson.staffSigUrl) {
                        document.getElementById('staffSigShow').src = rowJson.staffSigUrl;
                        document.getElementById('staffSigShow').style.display = 'block';
                    } else {
                        if (user.role === 'academic' || user.role === 'admin') {
                            document.getElementById('staffCanvas').style.display = 'block';
                        }
                    }

                    if (user.role === 'academic' || user.role === 'admin') {
                        document.getElementById('btnStaffClear').style.display = 'inline-block';
                        document.getElementById('staffCanvas').style.display = 'block';
                        initPad('staffCanvas');
                        if(rowJson.staffSigUrl) document.getElementById('staffCanvas').style.display = 'none';
                    } else if (user.role === 'director') {
                        // Director can view but not edit staff options
                        document.getElementById('docStatus').disabled = true;
                        document.getElementById('staffEnrollDateInput').disabled = true;
                        document.getElementById('staffStudentID').readOnly = true;
                        if (btnAutoId) btnAutoId.disabled = true;
                        document.querySelectorAll('input[name="staffClassType"]').forEach(el => el.disabled = true);
                        document.querySelectorAll('input[name="staffStudentType"]').forEach(el => el.disabled = true);
                    }
                }
                
                // Setup Director evaluation view
                if (user.role === 'director' || user.role === 'admin') {
                    document.getElementById('dirDiv').style.display = 'block';
                    let dStat = row[21] || '-';
                    document.querySelectorAll('input[name="dirStatusRadio"]').forEach(el => el.checked = (el.value === dStat));
                    
                    if(rowJson.dirSigUrl) {
                        document.getElementById('dirSigShow').src = rowJson.dirSigUrl;
                        document.getElementById('dirSigShow').style.display = 'block';
                    } else {
                        document.getElementById('dirCanvas').style.display = 'block';
                    }
                    document.getElementById('btnDirClear').style.display = 'inline-block';
                    document.getElementById('dirCanvas').style.display = 'block';
                    initPad('dirCanvas');
                    if(rowJson.dirSigUrl) document.getElementById('dirCanvas').style.display = 'none';
                }
            } catch(e) { alert("เกิดข้อผิดพลาดในการเปิดเอกสาร: " + e.message); }
        }

        function saveData() {
            let payload = { 
                rowIndex: currentId, 
                idCard: currentIdCard 
            };

            // Collect data based on role privileges
            if (user.role === 'academic' || user.role === 'admin') {
                payload.docStatus = document.getElementById('docStatus').value;
                payload.staffEnrollDate = document.getElementById('staffEnrollDate').value;
                let sIdVal = (document.getElementById('staffStudentID').value || '').trim();
                if (!sIdVal) {
                    return alert("กรุณาระบุเลขประจำตัวนักเรียนก่อนบันทึกข้อมูลครับ");
                }
                if (isStudentIdDuplicate) {
                    return alert("ไม่สามารถบันทึกข้อมูลได้: เลขประจำตัว " + sIdVal + " นี้ซ้ำกับนักเรียนในฐานข้อมูล\nกรุณาแก้ไขเป็นเลขอื่นก่อนบันทึกครับ");
                }
                if (/^\d{1,5}$/.test(sIdVal)) {
                    sIdVal = ("00000" + sIdVal).slice(-5);
                    document.getElementById('staffStudentID').value = sIdVal;
                }
                payload.staffStudentID = sIdVal;
                let staffClassType = document.querySelector('input[name="staffClassType"]:checked');
                payload.staffClassType = staffClassType ? staffClassType.value : "";
                let staffStudentType = document.querySelector('input[name="staffStudentType"]:checked');
                payload.staffStudentType = staffStudentType ? staffStudentType.value : "";
                payload.staffGradeLevel = document.getElementById('staffGradeLevel').value;
                payload.staffClassRoom = document.getElementById('staffClassRoom').value;

                if(document.getElementById('staffCanvas').style.display !== 'none') {
                    payload.staffSignature = document.getElementById('staffCanvas').toDataURL("image/png");
                }
            }

            if (user.role === 'director' || user.role === 'admin') {
                let dirStatusRadio = document.querySelector('input[name="dirStatusRadio"]:checked');
                payload.dirStatus = dirStatusRadio ? dirStatusRadio.value : "-";

                if(document.getElementById('dirCanvas').style.display !== 'none') {
                    payload.dirSignature = document.getElementById('dirCanvas').toDataURL("image/png");
                }
            }
            
            document.querySelector('#modalSection .btn-green').innerText = "กำลังบันทึกข้อมูล...";
            google.script.run.withSuccessHandler(() => {
                showSitaToast("บันทึกข้อมูลและประเมินผลการพิจารณาเรียบร้อยแล้ว", "success");
                document.querySelector('#modalSection .btn-green').innerText = "บันทึกข้อมูล";
                closeModal(); 
                loadTable();
            }).updateStudentStatus(payload);
        }

        function saveAndImport() {
            let gradeLevel = document.getElementById('staffGradeLevel').value;
            let classRoom = document.getElementById('staffClassRoom').value;
            let sIdVal = (document.getElementById('staffStudentID').value || '').trim();

            if (!sIdVal) {
                return alert("ไม่สามารถส่งเข้าฐานข้อมูลได้: กรุณาระบุเลขประจำตัวนักเรียนก่อนครับ");
            }
            if (isStudentIdDuplicate) {
                return alert("ไม่สามารถส่งเข้าฐานข้อมูลได้: เลขประจำตัว " + sIdVal + " นี้ซ้ำกับนักเรียนในฐานข้อมูล\nกรุณาแก้ไขเป็นเลขอื่นก่อนส่งเข้าฐานข้อมูลครับ");
            }
            if (!gradeLevel || !classRoom) {
                return alert("ยังไม่มีข้อมูล 'ระดับชั้น / ห้องเรียน'\nกรุณาระบุข้อมูลงานวิชาการให้ครบถ้วนก่อนส่งเข้าฐานข้อมูลครับ");
            }
            if (/^\d{1,5}$/.test(sIdVal)) {
                sIdVal = ("00000" + sIdVal).slice(-5);
                document.getElementById('staffStudentID').value = sIdVal;
            }

            let studentName = document.getElementById('mName').innerText || "นักเรียน";
            let roomText = gradeLevel + " / ห้อง " + classRoom;

            if (!confirm(`ยืนยันบันทึกข้อมูลและส่งประวัตินักเรียนเข้าสู่ระบบสารสนเทศส่วนกลาง?\n\nชื่อ: ${studentName}\nชั้นเรียน: ${roomText}\nเลขประจำตัว: ${sIdVal}\n\nเมื่อตกลง ข้อมูลจะถูกเขียนลง ฐานข้อมูลกลาง ปลายทางทันที`)) return;

            let btnImport = document.getElementById('btnModalImport');
            if (btnImport) { btnImport.disabled = true; btnImport.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกและส่งข้อมูล...'; }

            let payload = { 
                rowIndex: currentId, 
                idCard: currentIdCard,
                docStatus: document.getElementById('docStatus').value,
                staffEnrollDate: document.getElementById('staffEnrollDate').value,
                staffStudentID: sIdVal,
                staffGradeLevel: gradeLevel,
                staffClassRoom: classRoom
            };
            let staffClassType = document.querySelector('input[name="staffClassType"]:checked');
            payload.staffClassType = staffClassType ? staffClassType.value : "";
            let staffStudentType = document.querySelector('input[name="staffStudentType"]:checked');
            payload.staffStudentType = staffStudentType ? staffStudentType.value : "";

            if(document.getElementById('staffCanvas').style.display !== 'none') {
                payload.staffSignature = document.getElementById('staffCanvas').toDataURL("image/png");
            }

            google.script.run.withSuccessHandler(() => {
                let row = fullData[currentId];
                let importPayload = {
                    rawJson:         row ? (row[row.length - 1] || "{}") : "{}",
                    staffGradeLevel: gradeLevel,
                    staffClassRoom:  classRoom,
                    staffStudentID:  sIdVal,
                    staffEnrollDate: payload.staffEnrollDate || "",
                    staffClassType:  payload.staffClassType || ""
                };

                google.script.run
                    .withSuccessHandler(function(msg) {
                        showSitaToast(msg, "success");
                        if (btnImport) { btnImport.disabled = false; btnImport.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> บันทึกและส่งเข้าฐานข้อมูล'; }
                        closeModal();
                        loadTable();
                    })
                    .withFailureHandler(function(err) {
                        alert("เกิดข้อผิดพลาดในการนำเข้า: " + err.message);
                        if (btnImport) { btnImport.disabled = false; btnImport.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> บันทึกและส่งเข้าฐานข้อมูล'; }
                        closeModal();
                        loadTable();
                    })
                    .importToStudentSheet(importPayload);
            }).withFailureHandler(e => {
                alert("เกิดข้อผิดพลาดในการบันทึกข้อมูล: " + e.message);
                if (btnImport) { btnImport.disabled = false; btnImport.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> บันทึกและส่งเข้าฐานข้อมูล'; }
            }).updateStudentStatus(payload);
        }

        function importStudent(idx) {
            let row = fullData[idx];
            if (!row) return alert("ไม่พบข้อมูลผู้สมัครในระบบ กรุณารีเฟรชตารางใหม่ครับ");

            let rowJson = {};
            try { rowJson = JSON.parse(row[row.length - 1] || "{}"); } catch(e) {}

            // Validate staff inputs exist before calling import
            if (!rowJson.staffGradeLevel || !rowJson.staffClassRoom) {
                return alert("ยังไม่มีข้อมูล 'ระดับชั้น / ห้องเรียน'\nกรุณากดปุ่ม 'ตรวจสอบ' เพื่อกรอกข้อมูลงานวิชาการก่อนนำเข้าครับ");
            }
            if (!rowJson.staffStudentID) {
                return alert("ยังไม่มีรหัสเลขประจำตัวนักเรียน\nกรุณากดปุ่ม 'ตรวจสอบ' เพื่อออกรหัสเลขประจำตัวนักเรียนก่อนครับ");
            }

            let studentName = row[4] || "นักเรียน";
            let classRoom   = rowJson.staffGradeLevel + " / ห้อง " + rowJson.staffClassRoom;

            if (!confirm(`ยืนยันนำเข้าประวัตินักเรียนเข้าสู่ระบบสารสนเทศส่วนกลาง?\n\nชื่อ: ${studentName}\nชั้นเรียน: ${classRoom}\n\nเมื่อตกลง ข้อมูลจะถูกเขียนลง ฐานข้อมูลกลาง ปลายทางของทางโรงเรียน`)) return;

            let allImportBtns = document.querySelectorAll('.act-import');
            allImportBtns.forEach(b => { b.disabled = true; b.textContent = "กำลังเชื่อมโยง..."; });

            let payload = {
                rawJson:         row[row.length - 1] || "{}",
                staffGradeLevel: rowJson.staffGradeLevel || "",
                staffClassRoom:  rowJson.staffClassRoom  || "",
                staffStudentID:  rowJson.staffStudentID  || "",
                staffEnrollDate: rowJson.staffEnrollDate || "",
                staffClassType:  rowJson.staffClassType || rowJson.curriculum_id || ""
            };

            google.script.run
                .withSuccessHandler(function(msg) {
                    showSitaToast(msg, "success");
                    allImportBtns.forEach(b => { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> <span>ส่งเข้าฐานข้อมูล</span>'; });
                    loadTable();
                })
                .withFailureHandler(function(err) {
                    alert("เกิดข้อผิดพลาดทางเทคนิค: " + err.message);
                    allImportBtns.forEach(b => { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> <span>ส่งเข้าฐานข้อมูล</span>'; });
                })
                .importToStudentSheet(payload);
        }

        function delRow(idx, idCard) {
            let row = fullData[idx];
            let studentName = row ? row[4] : "นักเรียน";
            let level       = row ? row[2] : "";
            if(!confirm(
                `คำเตือน: ยืนยันการลบข้อมูลใบสมัครถาวร\n\n` +
                `ชื่อผู้สมัคร: ${studentName}\n` +
                `ระดับชั้นเรียน: ${level}\n\n` +
                `*หมายเหตุ: การลบนี้จะทำลายฐานข้อมูลและไฟล์เอกสารแนบทั้งหมดของนักเรียนท่านนี้ออกจาก ฐานข้อมูลกลางถาวรโดยไม่สามารถเรียกกู้คืนได้!`
            )) return;
            google.script.run.withSuccessHandler(()=>loadTable()).deleteApplication(idx, idCard);
        }

        function doBackup() {
            let msg = document.getElementById('backupMsg');
            msg.style.display = 'block';
            msg.className = 'msg-box';
            msg.style.backgroundColor = '#eff6ff';
            msg.style.borderColor = '#bfdbfe';
            msg.style.color = '#1d4ed8';
            msg.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>ระบบกำลังทำการคัดลอกและสำรองฐานข้อมูล กรุณารอสักครู่...</span>';
            
            google.script.run
                .withSuccessHandler(function(jsonStr) {
                    let now = new Date();
                    let ts = now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') + String(now.getDate()).padStart(2,'0') +
                              '_' + String(now.getHours()).padStart(2,'0') + String(now.getMinutes()).padStart(2,'0');
                    let blob = new Blob([jsonStr], {type:'application/json'});
                    let a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'school_backup_' + ts + '.json';
                    a.click();
                    msg.style.backgroundColor = '#f0fdf4';
                    msg.style.borderColor = '#bbf7d0';
                    msg.style.color = '#16a34a';
                    msg.innerHTML = '<i class="fa-solid fa-circle-check"></i> <span>สำรองข้อมูลใบสมัครสำเร็จ — ไฟล์ .json ถูกดาวน์โหลดลงเครื่องแล้ว</span>';
                })
                .withFailureHandler(function(err) {
                    msg.style.backgroundColor = '#fef2f2';
                    msg.style.borderColor = '#fecaca';
                    msg.style.color = '#dc2626';
                    msg.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> <span>ดำเนินการสำรองข้อมูลล้มเหลว: ' + escapeHtml(err.message) + '</span>';
                })
                .backupAllData();
        }

        function doRestore(input) {
            if (!input.files || !input.files[0]) return;
            let msg = document.getElementById('backupMsg');
            if (!confirm('คำเตือนความปลอดภัย:\n\nการ Restore จะนำเข้าไฟล์ภายนอกมาทับและเขียนแทนฐานข้อมูลปัจจุบันของระบบทั้งหมดโดยสมบูรณ์\n\nยืนยันนำเข้าข้อมูลนี้ใช่หรือไม่?')) {
                input.value = '';
                return;
            }
            let reader = new FileReader();
            reader.onload = function(e) {
                let jsonStr = e.target.result;
                try { JSON.parse(jsonStr); } catch(err) {
                    msg.style.display = 'block';
                    msg.className = 'msg-box';
                    msg.style.backgroundColor = '#fef2f2';
                    msg.style.borderColor = '#fecaca';
                    msg.style.color = '#dc2626';
                    msg.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> <span>ไฟล์ที่เลือกไม่ใช่รูปแบบ JSON กู้คืนระบบไม่สำเร็จ</span>';
                    input.value = '';
                    return;
                }
                msg.style.display = 'block';
                msg.className = 'msg-box';
                msg.style.backgroundColor = '#eff6ff';
                msg.style.borderColor = '#bfdbfe';
                msg.style.color = '#1d4ed8';
                msg.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>กำลังลบข้อมูลและอัปเดตฐานข้อมูลกลาง...</span>';
                
                google.script.run
                    .withSuccessHandler(function(res) {
                        msg.style.backgroundColor = '#f0fdf4';
                        msg.style.borderColor = '#bbf7d0';
                        msg.style.color = '#16a34a';
                        msg.innerHTML = '<i class="fa-solid fa-circle-check"></i> <span>กู้คืนข้อมูลระบบเสร็จสิ้นสมบูรณ์ — ' + escapeHtml(res) + '</span>';
                        input.value = '';
                        loadTable();
                    })
                    .withFailureHandler(function(err) {
                        msg.style.backgroundColor = '#fef2f2';
                        msg.style.borderColor = '#fecaca';
                        msg.style.color = '#dc2626';
                        msg.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> <span>กระบวนการกู้คืนล้มเหลว: ' + escapeHtml(err.message) + '</span>';
                        input.value = '';
                    })
                    .restoreAllData(jsonStr);
            };
            reader.readAsText(input.files[0]);
        }

        function changePass() {
            let u = document.getElementById('targetUser').value, p = document.getElementById('newPass').value;
            if(!p) return alert("กรุณากรอกรหัสผ่านใหม่ก่อนบันทึกครับ");
            google.script.run.withSuccessHandler(res => {
                alert(res ? "เปลี่ยนรหัสผ่านสิทธิ์ผู้ใช้งานสำเร็จเรียบร้อยแล้ว!" : "เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน");
                document.getElementById('newPass').value = '';
            }).updatePassword(u, p);
        }

        function closeModal() { 
            document.getElementById('modalSection').style.display = 'none'; 
            document.getElementById('dashboardSection').style.display = 'flex'; 
        }
        
        let pads = {};

        function getCanvasPoint(cvs, e) {
            const rect = cvs.getBoundingClientRect();
            const scaleX = cvs.width / (rect.width || 1);
            const scaleY = cvs.height / (rect.height || 1);

            let clientX = e.clientX;
            let clientY = e.clientY;

            if (e.touches && e.touches.length > 0) {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
            } else if (e.changedTouches && e.changedTouches.length > 0) {
                clientX = e.changedTouches[0].clientX;
                clientY = e.changedTouches[0].clientY;
            }

            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        }

        function initPad(id) {
            const cvs = document.getElementById(id);
            if(!cvs) return;
            const ctx = cvs.getContext('2d');
            
            // Ensure element is visible before reading rect
            const wasHidden = (cvs.style.display === 'none');
            if (wasHidden) cvs.style.display = 'block';

            // Get actual CSS rendered size bounded by max-width: 420px
            const rect = cvs.getBoundingClientRect();
            let displayW = Math.round(rect.width);
            if (!displayW || displayW < 50) {
                displayW = Math.min(420, (window.innerWidth < 450 ? Math.max(260, window.innerWidth - 60) : 400));
            }
            let displayH = Math.round(rect.height) || 150;
            
            // Set canvas buffer exactly to rendered size
            cvs.width = displayW;
            cvs.height = displayH;
            
            let draw = false;
            ctx.lineWidth = 2.5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "#1e3a8a"; // Ink color

            function start(e) {
                draw = true;
                const pos = getCanvasPoint(cvs, e);
                ctx.beginPath();
                ctx.moveTo(pos.x, pos.y);
            }

            function move(e) {
                if (!draw) return;
                const pos = getCanvasPoint(cvs, e);
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();
            }

            function stop() {
                if (draw) {
                    draw = false;
                    ctx.closePath();
                }
            }
            
            cvs.onmousedown = start;
            cvs.onmousemove = move;
            cvs.onmouseup = stop;
            cvs.onmouseleave = stop;
            
            cvs.addEventListener('touchstart', e => { 
                e.preventDefault(); 
                start(e);
            }, {passive:false});
            
            cvs.addEventListener('touchmove', e => { 
                e.preventDefault(); 
                move(e);
            }, {passive:false});
            
            cvs.addEventListener('touchend', e => {
                e.preventDefault();
                stop();
            }, {passive:false});

            pads[id] = ctx;
        }

        function clearCanvas(id) { 
            if(id === 'staffCanvas') {
                document.getElementById('staffSigShow').style.display = 'none';
                document.getElementById('staffCanvas').style.display = 'block';
            }
            if(id === 'dirCanvas') {
                document.getElementById('dirSigShow').style.display = 'none';
                document.getElementById('dirCanvas').style.display = 'block';
            }
            initPad(id);
        }

        /* ============================================================
           SITA NOTIFICATION ENGINE (Slide-in Right Toast + Progress Bar + Modal)
           ============================================================ */
        let _sitaToastCounter = 0;
        let _sitaModalOnOk = null;
        let _sitaModalOnCancel = null;

        function showToast(type, title, message, duration) {
            type = type || 'info';
            duration = duration || 4000;
            const container = document.getElementById('sitaToastContainer');
            if (!container) return;

            const icons = {
                success: '<i class="fa-solid fa-circle-check" style="color:#10b981;"></i>',
                error: '<i class="fa-solid fa-circle-xmark" style="color:#ef4444;"></i>',
                warning: '<i class="fa-solid fa-triangle-exclamation" style="color:#f59e0b;"></i>',
                info: '<i class="fa-solid fa-circle-info" style="color:#3b82f6;"></i>'
            };

            const toastId = 'sita-toast-' + (++_sitaToastCounter);
            const toast = document.createElement('div');
            toast.className = `sita-toast sita-toast-${type}`;
            toast.id = toastId;
            toast.setAttribute('role', 'alert');

            toast.innerHTML = `
                <div class="sita-toast-icon">${icons[type] || icons.info}</div>
                <div class="sita-toast-content">
                    ${title ? `<div class="sita-toast-title">${escapeHtml(title)}</div>` : ''}
                    ${message ? `<div class="sita-toast-msg">${escapeHtml(message)}</div>` : ''}
                </div>
                <span class="sita-toast-countdown" id="${toastId}-countdown" title="จะปิดอัตโนมัติ">${Math.ceil(duration / 1000)}s</span>
                <button type="button" class="sita-toast-close" onclick="closeToast('${toastId}')" aria-label="ปิด"><i class="fa-solid fa-xmark"></i></button>
                <div class="sita-toast-progress" id="${toastId}-bar" style="width:100%;"></div>
            `;

            container.appendChild(toast);

            // Slide-in right animation
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    toast.classList.add('sita-toast-show');
                });
            });

            // Animate progress bar countdown
            const progressBar = document.getElementById(`${toastId}-bar`);
            if (progressBar) {
                progressBar.style.transitionDuration = `${duration}ms`;
                progressBar.style.transitionTimingFunction = 'linear';
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        progressBar.style.width = '0%';
                    });
                });
            }

            // Real-time remaining seconds countdown
            let remainingMs = duration;
            const countdownEl = document.getElementById(`${toastId}-countdown`);
            const countdownInterval = setInterval(() => {
                remainingMs -= 200;
                if (remainingMs <= 0) {
                    clearInterval(countdownInterval);
                } else if (countdownEl) {
                    countdownEl.textContent = Math.ceil(remainingMs / 1000) + 's';
                }
            }, 200);
            toast._countdownInterval = countdownInterval;

            // Auto-dismiss timer
            let dismissTimer = setTimeout(() => {
                closeToast(toastId);
            }, duration);
            toast._dismissTimer = dismissTimer;

            // Pause countdown on hover
            toast.addEventListener('mouseenter', () => {
                clearTimeout(toast._dismissTimer);
                clearInterval(toast._countdownInterval);
                if (progressBar) {
                    const computedWidth = window.getComputedStyle(progressBar).width;
                    progressBar.style.transitionDuration = '0s';
                    progressBar.style.width = computedWidth;
                }
            });

            toast.addEventListener('mouseleave', () => {
                let resumeMs = 1500;
                if (countdownEl) countdownEl.textContent = Math.ceil(resumeMs / 1000) + 's';
                toast._countdownInterval = setInterval(() => {
                    resumeMs -= 200;
                    if (resumeMs <= 0) {
                        clearInterval(toast._countdownInterval);
                    } else if (countdownEl) {
                        countdownEl.textContent = Math.ceil(resumeMs / 1000) + 's';
                    }
                }, 200);

                toast._dismissTimer = setTimeout(() => {
                    closeToast(toastId);
                }, 1500);
                if (progressBar) {
                    progressBar.style.transitionDuration = '1.5s';
                    progressBar.style.width = '0%';
                }
            });
        }

        function closeToast(toastId) {
            const toast = document.getElementById(toastId);
            if (!toast) return;
            if (toast._dismissTimer) clearTimeout(toast._dismissTimer);
            if (toast._countdownInterval) clearInterval(toast._countdownInterval);
            toast.classList.remove('sita-toast-show');
            toast.classList.add('sita-toast-hide');
            setTimeout(() => {
                if (toast && toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 380);
        }

        function toastSuccess(msg, title = 'สำเร็จ') { showToast('success', title, msg); }
        function toastError(msg, title = 'เกิดข้อผิดพลาด') { showToast('error', title, msg, 6000); }
        function toastWarning(msg, title = 'คำเตือน') { showToast('warning', title, msg, 5000); }
        function toastInfo(msg, title = 'แจ้งเตือน') { showToast('info', title, msg); }

        function showPopup(opts) {
            opts = opts || {};
            const type = opts.type || 'info';
            const title = opts.title || (type === 'error' ? 'เกิดข้อผิดพลาด' : type === 'success' ? 'สำเร็จ' : 'แจ้งเตือน');
            const message = opts.message || '';
            const okText = opts.okText || 'ตกลง';
            const cancelText = opts.cancelText || 'ยกเลิก';

            _sitaModalOnOk = opts.onOk || null;
            _sitaModalOnCancel = opts.onCancel || null;

            const icons = {
                success: '<i class="fa-solid fa-circle-check" style="color:#10b981; font-size:2.6rem;"></i>',
                error: '<i class="fa-solid fa-circle-xmark" style="color:#ef4444; font-size:2.6rem;"></i>',
                warning: '<i class="fa-solid fa-triangle-exclamation" style="color:#f59e0b; font-size:2.6rem;"></i>',
                info: '<i class="fa-solid fa-circle-info" style="color:#3b82f6; font-size:2.6rem;"></i>',
                confirm: '<i class="fa-solid fa-circle-question" style="color:#3b82f6; font-size:2.6rem;"></i>'
            };

            const iconEl = document.getElementById('sitaModalIcon');
            const titleEl = document.getElementById('sitaModalTitle');
            const bodyEl = document.getElementById('sitaModalBody');
            const okBtn = document.getElementById('sitaModalOkBtn');
            const cancelBtn = document.getElementById('sitaModalCancelBtn');
            const backdrop = document.getElementById('sitaModalBackdrop');
            const modal = document.getElementById('sitaModal');

            if (iconEl) iconEl.innerHTML = icons[type] || icons.info;
            if (titleEl) titleEl.textContent = title;
            if (bodyEl) bodyEl.textContent = message;
            if (okBtn) {
                okBtn.textContent = okText;
                okBtn.onclick = function() {
                    closeSitaModal();
                    if (_sitaModalOnOk) _sitaModalOnOk();
                };
            }

            if (cancelBtn) {
                if (opts.showCancel || type === 'confirm' || opts.onCancel) {
                    cancelBtn.style.display = 'inline-block';
                    cancelBtn.textContent = cancelText;
                    cancelBtn.onclick = function() {
                        closeSitaModal();
                        if (_sitaModalOnCancel) _sitaModalOnCancel();
                    };
                } else {
                    cancelBtn.style.display = 'none';
                }
            }

            if (backdrop) backdrop.classList.add('sita-modal-active');
            if (modal) modal.classList.add('sita-modal-active');
        }

        function closeSitaModal() {
            const backdrop = document.getElementById('sitaModalBackdrop');
            const modal = document.getElementById('sitaModal');
            if (backdrop) backdrop.classList.remove('sita-modal-active');
            if (modal) modal.classList.remove('sita-modal-active');
        }

        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        // Bridge native alert to SITA Modal + Toast
        window.alert = function(msg) {
            const isSuccess = typeof msg === 'string' && (msg.includes('สำเร็จ') || msg.includes('เรียบร้อย'));
            const isError = typeof msg === 'string' && (msg.includes('ผิดพลาด') || msg.includes('ไม่ถูกต้อง') || msg.includes('ไม่พบ') || msg.includes('ล้มเหลว'));
            const type = isSuccess ? 'success' : isError ? 'error' : 'info';
            const title = isSuccess ? 'สำเร็จ' : isError ? 'แจ้งเตือน' : 'ระบบแจ้งเตือน';

            showPopup({
                type: type,
                title: title,
                message: String(msg)
            });
            showToast(type, title, String(msg));
        };

        // Responsive orientation change & resize handler preserving signatures
        window.addEventListener('resize', function() {
            clearTimeout(window._canvasResizeTimer);
            window._canvasResizeTimer = setTimeout(function() {
                ['staffCanvas', 'dirCanvas'].forEach(function(id) {
                    const cvs = document.getElementById(id);
                    if (cvs && cvs.style.display !== 'none') {
                        const rect = cvs.getBoundingClientRect();
                        const newW = Math.round(rect.width);
                        const newH = Math.round(rect.height) || 150;
                        if (newW > 50 && (Math.abs(newW - cvs.width) > 10 || Math.abs(newH - cvs.height) > 10)) {
                            const temp = document.createElement('canvas');
                            temp.width = cvs.width;
                            temp.height = cvs.height;
                            const tCtx = temp.getContext('2d');
                            tCtx.drawImage(cvs, 0, 0);

                            cvs.width = newW;
                            cvs.height = newH;
                            const ctx = cvs.getContext('2d');
                            ctx.lineWidth = 2.5;
                            ctx.lineCap = "round";
                            ctx.lineJoin = "round";
                            ctx.strokeStyle = "#1e3a8a";
                            ctx.drawImage(temp, 0, 0, newW, newH);
                        }
                    }
                });
            }, 200);
        });

        // Auto-SSO bypass for logged-in Portal Staff/Admin
        window.addEventListener('DOMContentLoaded', function() {
            const ssoUser = (window.SitabutrSSO && typeof window.SitabutrSSO.getUser === 'function') ? window.SitabutrSSO.getUser() : null;
            if (ssoUser && !ssoUser.isGuest) {
                const isAdm = Boolean(ssoUser.isAdmin || ssoUser.isSystemAdmin);
                user = { name: ssoUser.name || ssoUser.uid, role: isAdm ? 'admin' : 'academic', uid: ssoUser.uid };
                const ls = document.getElementById('loginSection');
                const land = document.getElementById('landingSection');
                const ds = document.getElementById('dashboardSection');
                if (ls) ls.style.display = 'none';
                if (land) land.style.display = 'none';
                if (ds) ds.style.display = 'flex';
                const rl = document.getElementById('roleLabel');
                if (rl) rl.innerText = `(${user.name})`;
                if (isAdm) {
                    if (document.getElementById('adminPanel')) document.getElementById('adminPanel').style.display = 'block';
                    if (document.getElementById('menuAdminLink')) document.getElementById('menuAdminLink').style.display = 'flex';
                }
                if (document.getElementById('backupPanel')) document.getElementById('backupPanel').style.display = 'block';
                if (document.getElementById('menuBackupLink')) document.getElementById('menuBackupLink').style.display = 'flex';
                if (typeof clearAppCache === 'function') clearAppCache(true);
                if (typeof startAutoRefresh === 'function') startAutoRefresh();
            }
        });
