const SCHOOL_LOGO_URL = "../../assets/school-logo.png";
document.addEventListener('DOMContentLoaded', () => { 
    const imgs = document.querySelectorAll('#sidebarLogoImg, #appLogoImg, .school-logo'); 
    imgs.forEach(img => { if (img) img.src = SCHOOL_LOGO_URL; }); 
});

        function getPP1Selector(selector) {
            if (!selector || typeof selector !== 'string') return selector;
            if (window.currentPP1Level === 'junior') {
                return selector.replace(/#(tblYear[1-6]Editor|prtTableCol[1-3])/g, '#$1Junior');
            }
            if (window.currentPP1Level === 'senior') {
                return selector.replace(/#(tblYear[1-6]Editor|prtTableCol[1-3])/g, '#$1Senior');
            }
            return selector;
        }

        //  Helper function to get elements with level suffix
        window.currentPP1Level = 'primary';
        function getPP1El(id) {
            if (window.currentPP1Level === 'junior') { var e = document.getElementById(id + 'Junior'); if (e) return e; }
            if (window.currentPP1Level === 'senior') { var e = document.getElementById(id + 'Senior'); if (e) return e; }
            return document.getElementById(id);
        }
        window.onerror = function(message, source, lineno, colno, error) {
            alert(" Global JS Error: " + message + " at line " + lineno + ":" + colno + "\n\nStack: " + (error ? error.stack : 'N/A'));
            return false;
        };
        
        function logPP1Debug(msg) {
            console.log("[PP1_DEBUG] " + msg);
            const el = document.getElementById('pp1-debug-log');
            if (el) {
                el.innerHTML += "\n> " + msg;
            }
        }
        let globalReportData = null;

        function formatNationalID(id) {
            if (!id) return '-';
            let str = String(id).replace(/\D/g, '');
            if (str.length === 13) {
                return `${str.slice(0, 1)}-${str.slice(1, 5)}-${str.slice(5, 10)}-${str.slice(10, 12)}-${str.slice(12, 13)}`;
            }
            return id;
        }
 // เก็บข้อมูลรายงานชั่วคราว
        
        // Default Term Dates (Local Storage)
        const DEFAULT_SETTINGS = {
            schoolYear: (new Date().getFullYear() + 543).toString(),
            t1Start: new Date().getFullYear() + '-05-16',
            t1End: new Date().getFullYear() + '-10-10',
            t2Start: new Date().getFullYear() + '-11-01',
            t2End: (new Date().getFullYear() + 1) + '-03-31'
        };

        // DOM Elements
        const currentDateSpan = document.getElementById('currentDate');
        const roomSelect = document.getElementById('roomSelect');
        const reportTerm = document.getElementById('reportTerm');
        
        const btnSettingsHeader = document.getElementById('btnSettingsHeader');
        
        const dashboardSection = document.getElementById('dashboard-section');
        const btnOpenPP5 = document.getElementById('btnOpenPP5');
        const backToDashboardBtn = document.getElementById('backToDashboardBtn');

        const setupSection = document.getElementById('setup-section');
        const generateReportBtn = document.getElementById('generateReportBtn');
        const backToSetupReportBtn = document.getElementById('backToSetupReportBtn');
        
        const reportSection = document.getElementById('report-section');
        const reportTablesContainer = document.getElementById('report-tables-container');
        const loadingSection = document.getElementById('loading');
        
        const settingsModal = document.getElementById('settingsModal');
        const closeSettingsBtn = document.getElementById('closeSettingsBtn');
        const saveSettingsBtn = document.getElementById('saveSettingsBtn');
        
        // Sidebar DOM Elements
        const sidebarDashboardBtn = document.getElementById('sidebar-dashboard-btn');
        const sidebarPP5Btn = document.getElementById('sidebar-pp5-btn');
        const sidebarSettingsBtn = document.getElementById('sidebar-settings-btn');
        
        // Section Navigator Helper
        function showSection(sectionId) {
            hideAllSections();
            if (sectionId !== 'pp5-academic' && typeof stopPP5Realtime === 'function') {
                stopPP5Realtime();
            }
            if (loadingSection) loadingSection.style.display = 'none';

            // จัดการคลาสและสไตล์พิมพ์ของ ปพ.5 ล่วงหน้า
            if (sectionId !== 'report') {
                document.body.classList.remove('pp5-print-mode');
                const style = document.getElementById('pp5-page-style');
                if (style) style.remove();
            } else {
                document.body.classList.add('pp5-print-mode');
                let style = document.getElementById('pp5-page-style');
                if (!style) {
                    style = document.createElement('style');
                    style.id = 'pp5-page-style';
                    style.innerHTML = '@media print { @page { size: A4 landscape; margin: 0; } }';
                    document.head.appendChild(style);
                }
            }

            document.querySelectorAll(getPP1Selector('.sidebar-menu-item')).forEach(item => {
                item.classList.remove('active');
            });

            const viewHeaderTitle = document.getElementById('view-header-title');
            const btnHomeHeader = document.getElementById('btnHomeHeader');

            if (sectionId === 'dashboard') {
                if (dashboardSection) dashboardSection.style.display = 'block';
                if (sidebarDashboardBtn) sidebarDashboardBtn.classList.add('active');
                if (btnHomeHeader) btnHomeHeader.style.display = 'none';
                if (viewHeaderTitle) viewHeaderTitle.textContent = 'แผงข้อมูลระบบเอกสารสำคัญ';
            } else {
                if (btnHomeHeader) btnHomeHeader.style.display = 'inline-flex';
                if (sectionId === 'setup') {
                    if (setupSection) setupSection.style.display = 'block';
                    if (sidebarPP5Btn) sidebarPP5Btn.classList.add('active');
                    if (viewHeaderTitle) viewHeaderTitle.textContent = 'ตั้งค่ารายงานบัญชีเรียกชื่อ';
                } else if (sectionId === 'report') {
                    if (reportSection) reportSection.style.display = 'block';
                    if (sidebarPP5Btn) sidebarPP5Btn.classList.add('active');
                    if (viewHeaderTitle) viewHeaderTitle.textContent = 'รายงานบัญชีเรียกชื่อ';
                } else if (sectionId === 'pp1') {
                    const pp1Section = document.getElementById('pp1-section');
                    if (pp1Section) pp1Section.style.display = 'block';
                    const sidebarPP1Btn = document.getElementById('sidebar-pp1-btn');
                    if (sidebarPP1Btn) sidebarPP1Btn.classList.add('active');
                    if (viewHeaderTitle) viewHeaderTitle.textContent = 'รายงานระเบียนแสดงผลการเรียน (ปพ.1)';
                } else if (sectionId === 'pp5-academic') {
                    const pp5s = document.getElementById('pp5-academic-setup-section');
                    if (pp5s) pp5s.style.display = 'block';
                    const pp5r = document.getElementById('pp5-academic-report-section');
                    if (pp5r) pp5r.style.display = 'none';
                    const sb = document.getElementById('sidebar-pp5-academic-btn');
                    if (sb) sb.classList.add('active');
                    if (viewHeaderTitle) viewHeaderTitle.textContent = 'รายงาน ปพ.5 (ผลการพัฒนาคุณภาพผู้เรียน)';
                }
            }
        }

        // Stats Card Updater
        function updateStatsFromSettings() {
            const s = getSettings();
            const statYearSpan = document.getElementById('stat-year');
            if (statYearSpan) {
                statYearSpan.textContent = s.schoolYear ? `ปีการศึกษา ${s.schoolYear}` : '-';
            }
        }
        
        // Initialize
        document.addEventListener('DOMContentLoaded', () => {
            const today = new Date();
            if (currentDateSpan) {
                currentDateSpan.textContent = today.toLocaleDateString('th-TH', { 
                    year: 'numeric', month: 'long', day: 'numeric' 
                });
            }
            
            // Load Settings and update stats card
            loadSettingsToForm();
            updateStatsFromSettings();
            syncTermSelectsWithSettings();
            
            // Sidebar Event Listeners (Safely guarded)
            if (sidebarDashboardBtn) sidebarDashboardBtn.addEventListener('click', () => showSection('dashboard'));
            if (sidebarPP5Btn) sidebarPP5Btn.addEventListener('click', () => showSection('setup'));
            const sidebarPP1Btn = document.getElementById('sidebar-pp1-btn');
            if (sidebarPP1Btn) {
                sidebarPP1Btn.addEventListener('click', () => showSection('pp1'));
            }
            if (sidebarSettingsBtn) {
                sidebarSettingsBtn.addEventListener('click', () => {
                    loadSettingsToForm();
                    settingsModal.style.display = 'flex';
                });
            }

            // Quick Actions Settings Listener
            const btnOpenSettings = document.getElementById('btnOpenSettings');
            if (btnOpenSettings) {
                btnOpenSettings.addEventListener('click', () => {
                    loadSettingsToForm();
                    settingsModal.style.display = 'flex';
                });
            }

            // PP1 Event Listeners & Modal Controls
            const btnOpenPP1 = document.getElementById('btnOpenPP1');
            if (btnOpenPP1) {
                btnOpenPP1.addEventListener('click', () => showSection('pp1'));
            }

            // PP5 Academic Listeners
            const btnOpenPP5Academic = document.getElementById('btnOpenPP5Academic');
            if (btnOpenPP5Academic) {
                btnOpenPP5Academic.addEventListener('click', () => {
                    syncTermSelectsWithSettings();
                    showSection('pp5-academic');
                    populatePP5AcadRooms();
                });
            }
            const sidebarPP5AcadBtn = document.getElementById('sidebar-pp5-academic-btn');
            if (sidebarPP5AcadBtn) {
                sidebarPP5AcadBtn.addEventListener('click', () => {
                    syncTermSelectsWithSettings();
                    showSection('pp5-academic');
                    populatePP5AcadRooms();
                });
            }
            const pp5AcadBackBtn = document.getElementById('pp5AcadBackToDashboardBtn');
            if (pp5AcadBackBtn) pp5AcadBackBtn.addEventListener('click', () => showSection('dashboard'));
            const pp5RoomSel = document.getElementById('pp5AcadRoomSelect');
            const pp5TermSel = document.getElementById('pp5AcadTermSelect');
            if (pp5RoomSel) pp5RoomSel.addEventListener('change', fetchPP5AcademicSubjects);
            if (pp5TermSel) pp5TermSel.addEventListener('change', fetchPP5AcademicSubjects);
            const pp5GenBtn = document.getElementById('pp5AcadGenerateBtn');
            if (pp5GenBtn) pp5GenBtn.addEventListener('click', generatePP5AcademicReport);

            const pp1BackToDashboardBtn = document.getElementById('pp1BackToDashboardBtn');
            if (pp1BackToDashboardBtn) {
                pp1BackToDashboardBtn.addEventListener('click', () => showSection('dashboard'));
            }

            const infoModal = document.getElementById('infoModal');
            const closeInfoModalBtn = document.getElementById('closeInfoModalBtn');
            const infoModalTitle = document.getElementById('infoModalTitle');
            const infoModalBody = document.getElementById('infoModalBody');

            function showInfoModal(title, message) {
                if (infoModal && infoModalTitle && infoModalBody) {
                    infoModalTitle.innerHTML = `<i class="fa-solid fa-circle-info" style="color: var(--accent-color);"></i> ${title}`;
                    infoModalBody.textContent = message;
                    infoModal.style.display = 'flex';
                } else {
                    alert(message);
                }
            }

            if (closeInfoModalBtn && infoModal) {
                closeInfoModalBtn.addEventListener('click', () => {
                    infoModal.style.display = 'none';
                });
            }

            // Sub-buttons of PP1
            const btnPP1Primary = document.getElementById('btnPP1Primary');
            const btnPP1Junior = document.getElementById('btnPP1Junior');
            const btnPP1Senior = document.getElementById('btnPP1Senior');

            // btnPP1Primary click listener is handled at the bottom with loadPrimaryRooms()
            if (btnPP1Junior) {
                btnPP1Junior.addEventListener('click', () => {
                    document.getElementById('pp1-section').style.display = 'none';
                    document.getElementById('pp1-junior-setup-section').style.display = 'block';
                    loadJuniorRooms();
                });
            }
            if (btnPP1Senior) {
                btnPP1Senior.addEventListener('click', () => {
                    document.getElementById('pp1-section').style.display = 'none';
                    document.getElementById('pp1-senior-setup-section').style.display = 'block';
                    loadSeniorRooms();
                });
            }

            // Load Data from ฐานข้อมูลกลาง
            if (typeof google !== 'undefined' && google.script) {
                loadingSection.style.display = 'block';
                dashboardSection.style.display = 'none';
                setupSection.style.display = 'none';
                
                google.script.run
                    .withSuccessHandler(function(data) {
                        try {
                            if (!data) throw new Error("Data is null or undefined");
                            
                            // โหลดรายชื่อห้องใน Select และสร้างปุ่มลัด
                            if(data.rooms) {
                                // ลบตัวเลือกเดิมออกก่อน
                                roomSelect.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
                                data.rooms.forEach(opt => {
                                    const option = document.createElement('option');
                                    option.value = opt;
                                    option.textContent = opt;
                                    roomSelect.appendChild(option);
                                });

                                // อัปเดตการ์ดสถิติห้อง
                                const statRoomsCount = document.getElementById('stat-rooms-count');
                                if (statRoomsCount) statRoomsCount.textContent = `${data.rooms.length} ห้องเรียน`;

                                // สร้างปุ่มด่วนสำหรับห้องเรียน
                                const quickRoomsContainer = document.getElementById('quick-rooms-container');
                                if (quickRoomsContainer) {
                                    quickRoomsContainer.innerHTML = '';
                                    data.rooms.forEach(opt => {
                                        const btn = document.createElement('button');
                                        btn.type = 'button';
                                        btn.className = 'quick-room-btn';
                                        btn.innerHTML = `<i class="fa-solid fa-chalkboard-user"></i><span>ห้อง ${opt}</span>`;
                                        btn.addEventListener('click', () => {
                                            roomSelect.value = opt;
                                            showSection('setup');
                                        });
                                        quickRoomsContainer.appendChild(btn);
                                    });
                                }
                            }
                            
                            loadingSection.style.display = 'none';
                            showSection('dashboard');
                            if (typeof window.__applyDocumentsInitialView === 'function') window.__applyDocumentsInitialView();
                        } catch (e) {
                            console.error(e);
                            alert('เกิดข้อผิดพลาดขณะเตรียมข้อมูลเริ่มต้น: ' + e.message);
                            loadingSection.style.display = 'none';
                            showSection('dashboard');
                            if (typeof window.__applyDocumentsInitialView === 'function') window.__applyDocumentsInitialView();
                        }
                    })
                    .withFailureHandler(function(error) {
                        console.error(error);
                        alert('ไม่สามารถโหลดข้อมูลจากฐานข้อมูลได้: ' + error.message);
                        loadingSection.style.display = 'none';
                        showSection('dashboard');
                        if (typeof window.__applyDocumentsInitialView === 'function') window.__applyDocumentsInitialView();
                    })
                    .getInitialData();
            } else {
                console.log('Local Preview Mode: Simulating database...');
                setTimeout(() => {
                    // จำลองข้อมูลห้องเรียนสำหรับทดสอบภายนอก ระบบฐานข้อมูลกลาง
                    const mockRooms = ["ม.1/1", "ม.1/2", "ม.2/1", "ม.2/2", "ม.3/1", "ม.3/2"];
                    roomSelect.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
                    mockRooms.forEach(opt => {
                        const option = document.createElement('option');
                        option.value = opt;
                        option.textContent = opt;
                        roomSelect.appendChild(option);
                    });

                    const statRoomsCount = document.getElementById('stat-rooms-count');
                    if (statRoomsCount) statRoomsCount.textContent = `${mockRooms.length} ห้องเรียน`;

                    const quickRoomsContainer = document.getElementById('quick-rooms-container');
                    if (quickRoomsContainer) {
                        quickRoomsContainer.innerHTML = '';
                        mockRooms.forEach(opt => {
                            const btn = document.createElement('button');
                            btn.type = 'button';
                            btn.className = 'quick-room-btn';
                            btn.innerHTML = `<i class="fa-solid fa-chalkboard-user"></i><span>ห้อง ${opt}</span>`;
                            btn.addEventListener('click', () => {
                                roomSelect.value = opt;
                                showSection('setup');
                            });
                            quickRoomsContainer.appendChild(btn);
                        });
                    }

                    loadingSection.style.display = 'none';
                    showSection('dashboard');
                    if (typeof window.__applyDocumentsInitialView === 'function') window.__applyDocumentsInitialView();
                }, 600);
            }
        });

        // Settings Logic (Centralized in Supabase via documents-api)
        let cachedServerTerms = null;
        function getSettings() {
            return cachedServerTerms || DEFAULT_SETTINGS;
        }
        if (window.SitabutrAPI && typeof window.SitabutrAPI.call === 'function') {
            window.SitabutrAPI.call('documents-api', 'getSchoolTerms', []).then((res) => {
                if (res && res.terms) {
                    cachedServerTerms = res.terms;
                    syncTermSelectsWithSettings();
                    updateStatsFromSettings();
                }
            }).catch(() => {});
        }

        
        // =====================================================
        // Sync Term Selects with School Settings
        // =====================================================
        function syncTermSelectsWithSettings() {
            const s = getSettings();
            const year = s.schoolYear || (new Date().getFullYear() + 543).toString();
            const nextYr = (parseInt(year) + 1).toString();
            const prevYr = (parseInt(year) - 1).toString();

            const optionsHtml = `
                <option value="1/${year}" selected>1/${year} (ภาคเรียนที่ 1/${year} - ปัจจุบัน)</option>
                <option value="2/${year}">2/${year} (ภาคเรียนที่ 2/${year})</option>
                <option value="1/${nextYr}">1/${nextYr} (ภาคเรียนที่ 1/${nextYr})</option>
                <option value="2/${nextYr}">2/${nextYr} (ภาคเรียนที่ 2/${nextYr})</option>
                <option value="1/${prevYr}">1/${prevYr} (ภาคเรียนที่ 1/${prevYr})</option>
                <option value="2/${prevYr}">2/${prevYr} (ภาคเรียนที่ 2/${prevYr})</option>
            `;

            const pp6Yr = document.getElementById('pp6YearSelect');
            if (pp6Yr && year) {
                if (![...pp6Yr.options].some(o => o.value === year)) {
                    const opt = document.createElement('option');
                    opt.value = year;
                    opt.textContent = year;
                    pp6Yr.insertBefore(opt, pp6Yr.firstChild);
                }
                pp6Yr.value = year;
            }

            const pp5AcadSel = document.getElementById('pp5AcadTermSelect');
            if (pp5AcadSel) pp5AcadSel.innerHTML = optionsHtml;

            const statYear = document.getElementById('stat-year');
            if (statYear) statYear.textContent = 'พ.ศ. ' + year;
        }

        function loadSettingsToForm() {
            const s = getSettings();
            document.getElementById('schoolYearSetting').value = s.schoolYear || (new Date().getFullYear() + 543).toString();
            document.getElementById('term1Start').value = s.t1Start;
            document.getElementById('term1End').value = s.t1End;
            document.getElementById('term2Start').value = s.t2Start;
            document.getElementById('term2End').value = s.t2End;
        }

        if (btnSettingsHeader) {
            btnSettingsHeader.addEventListener('click', () => {
                loadSettingsToForm();
                settingsModal.style.display = 'flex';
            });
        }

        closeSettingsBtn.addEventListener('click', () => {
            settingsModal.style.display = 'none';
        });

        saveSettingsBtn.addEventListener('click', () => {
            const s = {
                schoolYear: document.getElementById('schoolYearSetting').value,
                t1Start: document.getElementById('term1Start').value,
                t1End: document.getElementById('term1End').value,
                t2Start: document.getElementById('term2Start').value,
                t2End: document.getElementById('term2End').value
            };
            cachedServerTerms = s;
            try { localStorage.removeItem('schoolTerms'); } catch (_e) {}
            if (window.SitabutrAPI && typeof window.SitabutrAPI.call === 'function') {
                window.SitabutrAPI.call('documents-api', 'saveSchoolTerms', [s]).catch(() => {});
            }
            settingsModal.style.display = 'none';
            updateStatsFromSettings();
            syncTermSelectsWithSettings();
            alert('บันทึกการตั้งค่าแล้ว');
        });

        backToSetupReportBtn.addEventListener('click', () => {
            showSection('setup');
        });

        btnOpenPP5.addEventListener('click', () => {
            showSection('setup');
        });

        if (backToDashboardBtn) {
            backToDashboardBtn.addEventListener('click', () => {
                showSection('dashboard');
            });
        }

        // Report Generation
        generateReportBtn.addEventListener('click', () => {
            const room = roomSelect.value;
            const term = reportTerm.value;
            const settings = getSettings();
            
            if (!room) { alert('กรุณาเลือกห้องเรียน'); return; }
            
            let startDateStr, endDateStr;
            if (term === 'all') {
                startDateStr = settings.t1Start;
                endDateStr = settings.t2End;
            } else {
                startDateStr = term === '1' ? settings.t1Start : settings.t2Start;
                endDateStr = term === '1' ? settings.t1End : settings.t2End;
            }
            
            if(!startDateStr || !endDateStr) {
                alert('กรุณาไปตั้งค่าวันที่เปิด-ปิดเทอมให้เรียบร้อยก่อนดึงรายงาน');
                return;
            }

            setupSection.style.display = 'none';
            loadingSection.style.display = 'block';
            
            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(reportData) {
                        console.log("Report Data Received:", reportData);
                        globalReportData = reportData;
                        renderTermReportTables(reportData, term);
                        loadingSection.style.display = 'none';
                        showSection('report');
                    })
                    .withFailureHandler(function(error) {
                        alert('เกิดข้อผิดพลาดในการดึงข้อมูลรายงาน: ' + error.message);
                        loadingSection.style.display = 'none';
                        showSection('setup');
                    })
                    .getTermReportData(room, startDateStr, endDateStr);
            } else {
                // จำลองพรีวิวผลงานหน้าจอเมื่อไม่ได้ทำงานบน GAS
                setTimeout(() => {
                    const mockReportData = {
                        room: room,
                        students: [
                            { number: 1, name: "นายสมชาย ใจดี", id: "1001" },
                            { number: 2, name: "นางสาวสมศรี สวยงาม", id: "1002" },
                            { number: 3, name: "นายมานะ อดทน", id: "1003" }
                        ],
                        records: [
                            { dateKey: new Date().getFullYear() + "-5-16", number: 1, status: "present", remark: "" },
                            { dateKey: new Date().getFullYear() + "-5-16", number: 2, status: "late", remark: "" },
                            { dateKey: new Date().getFullYear() + "-5-16", number: 3, status: "leave", remark: "" },
                            { dateKey: new Date().getFullYear() + "-5-17", number: 1, status: "present", remark: "" },
                            { dateKey: new Date().getFullYear() + "-5-17", number: 2, status: "present", remark: "" },
                            { dateKey: new Date().getFullYear() + "-5-17", number: 3, status: "absent", remark: "" },
                            { dateKey: new Date().getFullYear() + "-5-18", number: 1, status: "", remark: "วันพืชมงคล" },
                            { dateKey: new Date().getFullYear() + "-5-18", number: 2, status: "", remark: "วันพืชมงคล" },
                            { dateKey: new Date().getFullYear() + "-5-18", number: 3, status: "", remark: "วันพืชมงคล" }
                        ]
                    };
                    globalReportData = mockReportData;
                    renderTermReportTables(mockReportData, term);
                    loadingSection.style.display = 'none';
                    showSection('report');
                }, 800);
            }
        });
        
        let globalMonthsList = [];
        let globalAttendanceMap = {};
        let globalHolidayMap = {};

        function renderTermReportTables(data, term) {
            reportTablesContainer.innerHTML = '';
            globalReportData = data;
            
            let startDate, endDate;
            const settings = getSettings();
            if (term === 'all') {
                startDate = new Date(settings.t1Start);
                endDate = new Date(settings.t2End);
            } else {
                startDate = new Date(settings[term === '1' ? 't1Start' : 't2Start']);
                endDate = new Date(settings[term === '1' ? 't1End' : 't2End']);
            }
            
            // ปีการศึกษา ดึงจากการตั้งค่า หรือ คำนวณจากเทอม 1
            const startYearDate = new Date(settings.t1Start);
            const yearTh = settings.schoolYear || (startYearDate.getFullYear() + 543);
            
            // คำนวณคำนำหน้าระดับชั้นและเลขห้องให้ถูกต้องตามประเภทห้องเรียน
            let levelPrefix = 'ระดับชั้น';
            let roomNumber = data.room.trim();
            if (roomNumber.startsWith('ป.') || roomNumber.includes('ประถม')) {
                levelPrefix = 'ระดับชั้นประถมศึกษาปีที่ ';
                roomNumber = roomNumber.replace(/^ป\.\s*/, '').replace(/ประถมศึกษาปีที่\s*/, '').trim();
            } else if (roomNumber.startsWith('ม.') || roomNumber.includes('มัธยม')) {
                levelPrefix = 'ระดับชั้นมัธยมศึกษาปีที่ ';
                roomNumber = roomNumber.replace(/^ม\.\s*/, '').replace(/มัธยมศึกษาปีที่\s*/, '').trim();
            } else if (roomNumber.startsWith('อ.') || roomNumber.includes('อนุบาล')) {
                levelPrefix = 'ระดับชั้นอนุบาลศึกษาปีที่ ';
                roomNumber = roomNumber.replace(/^อ\.\s*/, '').replace(/อนุบาลศึกษาปีที่\s*/, '').trim();
            } else {
                levelPrefix = 'ระดับชั้น ';
            }
            const termText = term === 'all' ? '' : ` ภาคเรียนที่ ${term}`;
            
            document.getElementById('report-title').innerHTML = `<i class="fa-solid fa-file-invoice"></i> บัญชีเรียกชื่อ - ${levelPrefix}${roomNumber}${termText} ปีการศึกษา ${yearTh}`;

            const monthNamesTh = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
            
            // หาค่าเดือนทั้งหมดและจำนวนวัน
            let currentMonth = new Date(startDate);
            currentMonth.setDate(1);
            const endMonthDate = new Date(endDate);
            const monthsList = [];
            
            while (currentMonth <= endMonthDate || (currentMonth.getFullYear() === endMonthDate.getFullYear() && currentMonth.getMonth() === endMonthDate.getMonth())) {
                const year = currentMonth.getFullYear();
                const month = currentMonth.getMonth();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                
                monthsList.push({
                    key: `${year}-${month}`,
                    year: year,
                    month: month,
                    days: daysInMonth,
                    name: `${monthNamesTh[month]} ${year + 543}`
                });
                currentMonth.setMonth(currentMonth.getMonth() + 1);
            }
            
            globalMonthsList = monthsList;
            
            // สร้าง Map ของการเช็คชื่อ และ Map วันหยุด
            const attendanceMap = {};
            const holidayMap = {};
            data.records.forEach(rec => {
                const num = parseInt(rec.number) || 0; // ป้องกัน string ที่มีช่องว่าง
                if (!attendanceMap[num]) attendanceMap[num] = {};
                attendanceMap[num][rec.dateKey] = rec.status ? rec.status.toString().trim() : '';
                
                // ดึงวันหยุดจากหมายเหตุ (remark) ของเซิร์ฟเวอร์
                if (rec.remark && rec.remark.toString().trim() !== '') {
                    holidayMap[rec.dateKey] = rec.remark.toString().trim();
                }
            });
            globalAttendanceMap = attendanceMap;
            globalHolidayMap = holidayMap;
            
            // ==========================================
            // 1. สร้างตารางแบบ "ยาวพรืดทั้งปี" สำหรับแสดงบนหน้าจอเว็บ (ซ่อนตอนปรินท์)
            // ==========================================
            let webHTML = `<div class="table-responsive screen-only-table">
                <table class="attendance-table report-table" id="main-report-table">
                    <thead>
                        <tr>
                            <th rowspan="2" style="width: 50px;">เลขที่</th>
                            <th rowspan="2" style="width: 200px;">ชื่อ-สกุล</th>`;
            
            monthsList.forEach(m => {
                webHTML += `<th colspan="${m.days}">${m.name}</th>`;
            });
            webHTML += `<th colspan="5">สรุปผลการมาเรียน</th></tr><tr>`;
            
            monthsList.forEach(m => {
                for(let d = 1; d <= m.days; d++) {
                    webHTML += `<th class="col-day">${d}</th>`;
                }
            });
            webHTML += `<th>มา</th><th>สาย</th><th>ลา</th><th>ขาด</th><th>หยุด</th></tr></thead><tbody>`;
            
            data.students.forEach((student, sIdx) => {
                let totals = { present:0, late:0, leave:0, absent:0, holiday:0 };
                
                webHTML += `<tr>
                    <td>${student.number}</td>
                    <td class="text-left" style="white-space: nowrap;">${student.name}</td>`;
                
                monthsList.forEach(m => {
                    for(let d = 1; d <= m.days; d++) {
                        const dateStr = `${m.year}-${m.month}-${d}`;
                        
                        // ตรวจสอบวันหยุด / ผสานเซลล์
                        if (holidayMap[dateStr]) {
                            if (sIdx === 0) {
                                webHTML += `<td class="col-day" rowspan="${data.students.length}" style="vertical-align: middle; text-align: center; background-color: #fef08a;">
                                    <span style="writing-mode: vertical-rl; text-orientation: mixed; white-space: nowrap; font-size: 11px; font-weight: 500; letter-spacing: 1px;">${holidayMap[dateStr]}</span>
                                </td>`;
                            }
                            totals.holiday++;
                            continue;
                        }
                        
                        const status = attendanceMap[student.number] && attendanceMap[student.number][dateStr];
                        
                        let displayChar = '';
                        let cellStyle = '';
                        if (status === 'present' || status === 'มา') { 
                            displayChar = 'ม'; 
                            cellStyle = 'background-color: #dcfce7; color: #166534; font-weight: bold;'; 
                            totals.present++; 
                        }
                        else if (status === 'late' || status === 'สาย') { 
                            displayChar = 'ส'; 
                            cellStyle = 'background-color: #ffedd5; color: #9a3412; font-weight: bold;'; 
                            totals.late++; 
                        }
                        else if (status === 'leave' || status === 'ลา') { 
                            displayChar = 'ล'; 
                            cellStyle = 'background-color: #dbeafe; color: #1e40af; font-weight: bold;'; 
                            totals.leave++; 
                        }
                        else if (status === 'absent' || status === 'ขาด') { 
                            displayChar = 'ข'; 
                            cellStyle = 'background-color: #fee2e2; color: #991b1b; font-weight: bold;'; 
                            totals.absent++; 
                        }
                        
                        webHTML += `<td class="col-day" style="vertical-align: middle; ${cellStyle}">${displayChar}</td>`;
                    }
                });
                
                webHTML += `
                    <td style="font-weight: bold; background-color: #f8fafc;">${totals.present}</td>
                    <td style="font-weight: bold; background-color: #f8fafc;">${totals.late}</td>
                    <td style="font-weight: bold; background-color: #f8fafc;">${totals.leave}</td>
                    <td style="font-weight: bold; background-color: #f8fafc;">${totals.absent}</td>
                    <td style="font-weight: bold; background-color: #f8fafc;">${totals.holiday}</td>
                </tr>`;
            });
            webHTML += `</tbody></table></div>`;

            // ==========================================
            // 2. สร้างตารางแบบ "แยกเดือน" สำหรับสั่งปรินท์ (ซ่อนบนหน้าจอ)
            // บังคับ 2 เดือน ต่อ 1 หน้า A4
            // ==========================================
            let printHTML = `<div class="print-only-tables" style="display: none;">`;
            
            // คำนวณยอดรวมทั้งปีของแต่ละคนไว้ก่อนสำหรับหน้าปริ้นท์
            const studentTotals = {};
            data.students.forEach(student => {
                studentTotals[student.number] = { present:0, late:0, leave:0, absent:0, holiday:0 };
                monthsList.forEach(m => {
                    for(let d = 1; d <= m.days; d++) {
                        const dateStr = `${m.year}-${m.month}-${d}`;
                        if (holidayMap[dateStr]) {
                            studentTotals[student.number].holiday++;
                            continue;
                        }
                        const status = attendanceMap[student.number] && attendanceMap[student.number][dateStr];
                        if (status === 'present' || status === 'มา') studentTotals[student.number].present++;
                        else if (status === 'late' || status === 'สาย') studentTotals[student.number].late++;
                        else if (status === 'leave' || status === 'ลา') studentTotals[student.number].leave++;
                        else if (status === 'absent' || status === 'ขาด') studentTotals[student.number].absent++;
                    }
                });
            });

            // ฟังก์ชันย่อยสำหรับสร้าง HTML ของแต่ละเดือน
            function getMonthTableHTML(m, isLastMonth) {
                let html = `
                <div class="month-print-container" style="page-break-inside: avoid; margin-bottom: 5px;">
                    <div class="report-month-title">
                        <h3 style="text-align: left; margin-bottom: 5px; font-weight: 700; font-size: 14px; color: black;">เดือน ${m.name}</h3>
                    </div>
                    <div class="table-responsive">
                        <table class="attendance-table report-table pp5-print-table" style="table-layout: fixed !important;">
                            <thead>
                                <tr>
                                    <th rowspan="2" class="col-no">เลขที่</th>
                                    <th rowspan="2" class="col-name">ชื่อ-สกุล</th>
                                    <th colspan="${m.days}">${m.name}</th>
                                    ${isLastMonth ? `<th colspan="5">สรุปผลการมาเรียน</th>` : ''}
                                </tr>
                                <tr>`;
                
                for(let d = 1; d <= m.days; d++) {
                    html += `<th class="col-day">${d}</th>`;
                }
                
                if (isLastMonth) {
                    html += `
                                    <th class="col-sum">มา</th>
                                    <th class="col-sum">สาย</th>
                                    <th class="col-sum">ลา</th>
                                    <th class="col-sum">ขาด</th>
                                    <th class="col-sum">หยุด</th>`;
                }
                
                html += `
                                </tr>
                            </thead>
                            <tbody>`;
                
                data.students.forEach((student, sIdx) => {
                    html += `<tr>
                        <td class="col-no">${student.number}</td>
                        <td class="col-name text-left">${student.name}</td>`;
                    
                    for(let d = 1; d <= m.days; d++) {
                        const dateStr = `${m.year}-${m.month}-${d}`;
                        
                        if (holidayMap[dateStr]) {
                            if (sIdx === 0) {
                                html += `<td class="col-day" rowspan="${data.students.length}" style="vertical-align: middle; text-align: center; background-color: transparent;">
                                    <span style="writing-mode: vertical-rl; text-orientation: mixed; white-space: nowrap; font-size: 9px; line-height: 1.1;">${holidayMap[dateStr]}</span>
                                </td>`;
                            }
                            continue;
                        }
                        
                        const status = attendanceMap[student.number] && attendanceMap[student.number][dateStr];
                        
                        let displayChar = '';
                        if (status === 'present' || status === 'มา') displayChar = 'ม';
                        else if (status === 'late' || status === 'สาย') displayChar = 'ส';
                        else if (status === 'leave' || status === 'ลา') displayChar = 'ล';
                        else if (status === 'absent' || status === 'ขาด') displayChar = 'ข';
                        
                        html += `<td class="col-day" style="vertical-align: middle;">${displayChar}</td>`;
                    }
                    
                    if (isLastMonth) {
                        const totals = studentTotals[student.number];
                        html += `
                            <td class="col-sum" style="font-weight: bold;">${totals.present}</td>
                            <td class="col-sum" style="font-weight: bold;">${totals.late}</td>
                            <td class="col-sum" style="font-weight: bold;">${totals.leave}</td>
                            <td class="col-sum" style="font-weight: bold;">${totals.absent}</td>
                            <td class="col-sum" style="font-weight: bold;">${totals.holiday}</td>`;
                    }
                    
                    html += `</tr>`;
                });
                
                html += `</tbody></table></div></div>`;
                return html;
            }

            // ========================================================
            // คำนวณขนาดช่องเซลล์อัจฉริยะ อ้างอิงจากจำนวนนักเรียนจริง
            // ========================================================
            const studentCount = data.students.length;
            const N = studentCount;

            // สเปคกระดาษ: A4 แนวนอน พิมพ์ขอบ 1 ซม. ทั้ง 4 ด้าน
            // พื้นที่พิมพ์สุทธิ: กว้าง 277มม. × สูง 190มม.
            // พื้นที่แนวตั้งสุทธิหลังหักส่วนที่ไม่ใช่แถวตาราง:
            //   หัวหน้า (ชื่อรายงาน):       ~10มม.
            //   2 × หัวเดือน (h3):           ~10มม. 
            //   2 × 2 แถวหัวตาราง (thead):   4 × cellH
            //   2 × N แถวนักเรียน (tbody):   2N × cellH
            //   ช่องว่างกั้นกลาง:            ~5มม.
            //   Safety margin:                ~5มม.
            // พื้นที่สำหรับแถวทั้งหมด = 190 - 10 - 10 - 5 - 5 = 160มม.
            // จำนวนแถวทั้งหมด (ในหน้า 2 เดือน) = 2*(2+N) แถว
            // cellH ที่เหมาะสม = 160 / (2*(2+N)) มม.

            const availableHeightMm = 160;
            const totalRows = 2 * (2 + N);
            let cellHeightMm = availableHeightMm / totalRows;

            // จำกัดขนาดความสูง:
            //   ขั้นต่ำ 4.5มม.  → ตัวหนังสือขนาด ~10px ยังอ่านสบาย
            //   สูงสุด 10.0มม.  → สำหรับห้องที่มีนักเรียนน้อยมาก
            cellHeightMm = Math.max(4.5, Math.min(10.0, cellHeightMm));
            const cellHeightCm = cellHeightMm / 10;

            // ขนาดฟอนต์ในตาราง: คำนวณสัมพันธ์กับความสูงช่อง
            // ช่อง 4.5มม. → ฟอนต์ 9px | ช่อง 10มม. → ฟอนต์ 13px
            const fontSizePx = Math.round(cellHeightMm * 1.4 + 3);
            const clampedFontPx = Math.max(9, Math.min(13, fontSizePx));

            // ขนาดฟอนต์ชื่อนักเรียน (ใหญ่กว่าช่องตัวเลขเล็กน้อย)
            const nameFontPx = Math.min(clampedFontPx + 1, 14);

            // ความกว้างคอลัมน์ชื่อนักเรียน: คำนวณตามขนาดฟอนต์ที่ได้
            // ฟอนต์ 9px → ชื่อ 40มม. | ฟอนต์ 13px → ชื่อ 58มม.
            const nameWidthMm = Math.round(nameFontPx * 4.2);
            const nameWidthCm = nameWidthMm / 10;

            // ความกว้างคอลัมน์เลขที่: fixed ตามฟอนต์
            const noWidthMm = Math.max(8, Math.round(nameFontPx * 0.8));
            const noWidthCm = noWidthMm / 10;

            // พื้นที่เหลือสำหรับวันที่และสรุป (กว้างสุทธิ 270มม. สำรอง 7มม. ขอบขวา)
            const safePrintWidth = 270;
            const remainWidthMm = safePrintWidth - nameWidthMm - noWidthMm;
            // คอลัมน์วัน: 31 วัน + 5 สรุป = 36 ช่อง
            let cellWidthMm = remainWidthMm / 36;
            cellWidthMm = Math.max(4.0, Math.min(8.0, cellWidthMm));
            const cellWidthCm = cellWidthMm / 10;

            // อัปเดต CSS Variables สำหรับใช้ในสไตล์ปริ้นท์
            document.documentElement.style.setProperty('--pp5-cell-width', `${cellWidthCm}cm`);
            document.documentElement.style.setProperty('--pp5-cell-height', `${cellHeightCm}cm`);
            document.documentElement.style.setProperty('--pp5-name-width', `${nameWidthCm}cm`);
            document.documentElement.style.setProperty('--pp5-no-width', `${noWidthCm}cm`);
            document.documentElement.style.setProperty('--pp5-font-size', `${clampedFontPx}px`);
            document.documentElement.style.setProperty('--pp5-name-font', `${nameFontPx}px`);
            document.documentElement.style.setProperty('--pp5-scale', '1');
            // ความกว้างตารางรวมเดือนสุดท้าย (31 วัน + 5 สรุป) = 36 ช่อง
            const tableWidthCm = noWidthCm + nameWidthCm + (36 * cellWidthCm);
            document.documentElement.style.setProperty('--pp5-table-width', `${tableWidthCm.toFixed(2)}cm`);

            // วนลูปจับคู่เดือนทีละ 2 เดือน
            for (let i = 0; i < monthsList.length; i += 2) {
                const m1 = monthsList[i];
                const m2 = monthsList[i + 1];
                
                printHTML += `
                <div class="print-page-container">
                    <div class="print-page-content" style="width: 277mm; height: 190mm;">
                        <div style="text-align: center; margin-bottom: 6px; font-weight: bold; font-size: 14px; color: black; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
                            บัญชีเรียกชื่อ - ระดับชั้นมัธยมศึกษาปีที่ ${roomNumber} ${termText} ปีการศึกษา ${yearTh}
                        </div>`;
                
                printHTML += getMonthTableHTML(m1, i === monthsList.length - 1);
                
                if (m2) {
                    printHTML += getMonthTableHTML(m2, i + 1 === monthsList.length - 1);
                }
                
                printHTML += `
                    </div>
                </div>`;
            }
            printHTML += `</div>`;
            
            reportTablesContainer.innerHTML = webHTML + printHTML;
            
            showSection('report');
        }

        // จัดการส่งออก Excel
        document.getElementById('exportExcelBtn').addEventListener('click', () => {
            if (!globalReportData || globalMonthsList.length === 0) {
                alert("ไม่มีข้อมูลที่จะส่งออก");
                return;
            }
            
            // สร้างโครงสร้างข้อมูลสำหรับ SheetJS (AoA = Array of Arrays)
            const aoa = [];
            const row1 = ["เลขที่", "ชื่อ-สกุล"];
            const row2 = ["", ""];
            
            // แถวหัวตาราง (1 และ 2)
            globalMonthsList.forEach(m => {
                row1.push(m.name);
                for(let d=1; d < m.days; d++) row1.push(""); // ขยายเซลล์ว่างสำหรับการผสานเซลล์
                for(let d=1; d <= m.days; d++) row2.push(d);
            });
            row1.push("สรุปผลการมาเรียน", "", "", "", "");
            row2.push("มา", "สาย", "ลา", "ขาด", "หยุด");
            
            aoa.push(row1, row2);
            
            // ข้อมูลนักเรียน
            globalReportData.students.forEach((student, sIdx) => {
                let totals = { present:0, late:0, leave:0, absent:0, holiday:0 };
                const row = [student.number, student.name];
                
                globalMonthsList.forEach(m => {
                    for(let d=1; d <= m.days; d++) {
                        const dateStr = `${m.year}-${m.month}-${d}`;
                        
                        if (globalHolidayMap[dateStr]) {
                            // เขียนข้อความวันหยุดเฉพาะแถวแรกของนักเรียนเพื่อกันข้อความซ้อนกันตอนผสานเซลล์
                            const displayChar = (sIdx === 0) ? globalHolidayMap[dateStr] : '';
                            row.push(displayChar);
                            totals.holiday++;
                            continue;
                        }
                        
                        const status = globalAttendanceMap[student.number] && globalAttendanceMap[student.number][dateStr];
                        let displayChar = ' '; // ใช้ ' ' (ช่องว่าง) เพื่อกันเซลล์พังตอนส่งออก
                        if (status === 'present' || status === 'มา') { displayChar = 'ม'; totals.present++; }
                        else if (status === 'late' || status === 'สาย') { displayChar = 'ส'; totals.late++; }
                        else if (status === 'leave' || status === 'ลา') { displayChar = 'ล'; totals.leave++; }
                        else if (status === 'absent' || status === 'ขาด') { displayChar = 'ข'; totals.absent++; }
                        row.push(displayChar);
                    }
                });
                row.push(totals.present, totals.late, totals.leave, totals.absent, totals.holiday);
                aoa.push(row);
            });
            
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet(aoa);
            
            // ผสานเซลล์ (Merge Cells) หัวกระดาษ
            ws['!merges'] = [];
            let colIndex = 2; // เริ่มคอลัมน์ C
            globalMonthsList.forEach(m => {
                ws['!merges'].push({ s: {r:0, c:colIndex}, e: {r:0, c:colIndex + m.days - 1} });
                colIndex += m.days;
            });
            ws['!merges'].push({ s: {r:0, c:colIndex}, e: {r:0, c:colIndex + 4} }); // สรุปผล
            ws['!merges'].push({ s: {r:0, c:0}, e: {r:1, c:0} }); // เลขที่
            ws['!merges'].push({ s: {r:0, c:1}, e: {r:1, c:1} }); // ชื่อ-สกุล
            
            // เพิ่มการผสานเซลล์แนวตั้งสำหรับวันหยุดใน Excel
            let currentCol = 2; // เริ่มคอลัมน์ C (ดัชนี 2)
            globalMonthsList.forEach(m => {
                for (let d = 1; d <= m.days; d++) {
                    const dateStr = `${m.year}-${m.month}-${d}`;
                    if (globalHolidayMap[dateStr]) {
                        // ผสานแนวตั้งตั้งแต่แถวที่ 2 (ดัชนี 2) ถึงแถวสุดท้ายของนักเรียน
                        const startRow = 2;
                        const endRow = 2 + globalReportData.students.length - 1;
                        ws['!merges'].push({
                            s: { r: startRow, c: currentCol },
                            e: { r: endRow, c: currentCol }
                        });
                    }
                    currentCol++;
                }
            });
            
            const range = XLSX.utils.decode_range(ws['!ref']);
            const totalCols = range.e.c + 1;
            
            // ตั้งค่าความกว้าง
            const cols = [ { wch: 8 }, { wch: 30 } ];
            for(let i = 2; i < totalCols; i++) cols.push({ wch: 4 });
            ws['!cols'] = cols;
            
            // แช่แข็งคอลัมน์/แถว
            ws['!views'] = [{ state: 'frozen', xSplit: 2, ySplit: 2 }];
            
            // ตกแต่ง Cells ด้วย xlsx-js-style
            for(let R = range.s.r; R <= range.e.r; ++R) {
                for(let C = range.s.c; C <= range.e.c; ++C) {
                    const cell_ref = XLSX.utils.encode_cell({c:C, r:R});
                    
                    if (!ws[cell_ref]) ws[cell_ref] = { t: "s", v: " " };
                    else if (ws[cell_ref].v === undefined || ws[cell_ref].v === null || ws[cell_ref].v === "") {
                        ws[cell_ref].t = "s"; ws[cell_ref].v = " ";
                    }
                    
                    if (!ws[cell_ref].s) ws[cell_ref].s = {};
                    
                    ws[cell_ref].s.border = {
                        top: { style: "thin", color: { rgb: "000000" } },
                        bottom: { style: "thin", color: { rgb: "000000" } },
                        left: { style: "thin", color: { rgb: "000000" } },
                        right: { style: "thin", color: { rgb: "000000" } }
                    };
                    
                    ws[cell_ref].s.alignment = { horizontal: "center", vertical: "center" };
                    if (C === 1 && R >= 2) ws[cell_ref].s.alignment.horizontal = "left";
                    
                    if (R === 0 || R === 1) {
                        ws[cell_ref].s.font = { bold: true };
                        ws[cell_ref].s.fill = { fgColor: { rgb: "E9ECEF" } }; 
                    }
                }
            }
            
            XLSX.utils.book_append_sheet(wb, ws, "ปพ.5");
            const roomName = document.getElementById('roomSelect').value;
            XLSX.writeFile(wb, `รายงาน_ปพ.5_${roomName}.xlsx`);
        });
        // ==========================================
        // ระบบจัดการ ปพ.1 ประถม (Frontend Logic)
        // ==========================================
        
        let selectedStudentDetails = null;
        let selectedStudentCurriculums = [null, null, null, null, null, null]; // [Year1, Year2, Year3, Year4, Year5, Year6]
        let currentGradeBand = null; // { band: 'P1_P6', longNames: [...], shortNames: [...] }
        let frontImageOverlayBase64 = '';
        let backImageOverlayBase64 = '';

        // เชื่อมโยงปุ่มเข้าสู่ระบบ ปพ.1
        document.getElementById('btnOpenPP1').addEventListener('click', () => {
            hideAllSections();
            document.getElementById('pp1-section').style.display = 'block';
        });

        const _pp1BackBtn = document.getElementById('pp1BackToDashboardBtn');
        if (_pp1BackBtn) {
            _pp1BackBtn.addEventListener('click', () => {
                hideAllSections();
                document.getElementById('dashboard-section').style.display = 'block';
            });
        }

        document.getElementById('btnPP1Primary').addEventListener('click', () => {
            document.getElementById('pp1-section').style.display = 'none';
            document.getElementById('pp1-primary-setup-section').style.display = 'block';
            
            // โหลดรายชื่อห้องเรียนระดับประถม (ที่ขึ้นต้นด้วย ป.)
            loadPrimaryRooms();
        });

        document.getElementById('pp1PrimaryBackToSelectBtn').addEventListener('click', () => {
            const targetId = 'pp1-' + (window.currentPP1Level || 'primary') + '-setup-section';
            const targetEl = document.getElementById(targetId) || document.getElementById('pp1-primary-setup-section');
            if (targetEl) targetEl.style.display = 'none';
            const pp1Sec = document.getElementById('pp1-section');
            if (pp1Sec) pp1Sec.style.display = 'block';
        });

        getPP1El('pp1GradeBackToSetupBtn').addEventListener('click', () => {
            document.getElementById('pp1-primary-grade-section').style.display = 'none';
            document.getElementById('pp1-primary-setup-section').style.display = 'block';
        });

        // ฟังก์ชันควบคุมการปิดเปิด Spinner โหลดข้อมูล
        function showLoading(show) {
            const loading = document.getElementById('loading');
            if (loading) {
                loading.style.display = show ? 'block' : 'none';
            }
        }

        // ฟังก์ชันล้างฟอร์ม/สลับหน้าทั้งหมด
        function hideAllSections() {
            document.getElementById('dashboard-section').style.display = 'none';
            document.getElementById('setup-section').style.display = 'none';
            document.getElementById('report-section').style.display = 'none';
            document.getElementById('pp1-section').style.display = 'none';
            const pp1Setup = document.getElementById(`pp1-${window.currentPP1Level}-setup-section`); if (pp1Setup) pp1Setup.style.display = 'none';
            const pp1PriGrade = document.getElementById('pp1-primary-grade-section'); if (pp1PriGrade) pp1PriGrade.style.display = 'none';
            const pp1JunSetup = document.getElementById('pp1-junior-setup-section'); if (pp1JunSetup) pp1JunSetup.style.display = 'none';
            const pp1JunGrade = document.getElementById('pp1-junior-grade-section'); if (pp1JunGrade) pp1JunGrade.style.display = 'none';
            const pp1SenSetup = document.getElementById('pp1-senior-setup-section'); if (pp1SenSetup) pp1SenSetup.style.display = 'none';
            const pp1SenGrade = document.getElementById('pp1-senior-grade-section'); if (pp1SenGrade) pp1SenGrade.style.display = 'none';
            const pp5AcadSetup = document.getElementById('pp5-academic-setup-section'); if (pp5AcadSetup) pp5AcadSetup.style.display = 'none';
            const pp5AcadReport = document.getElementById('pp5-academic-report-section'); if (pp5AcadReport) pp5AcadReport.style.display = 'none';
            const pp6SetupEl = document.getElementById('pp6-setup-section'); if (pp6SetupEl) pp6SetupEl.style.display = 'none';
            const pp6ReportEl = document.getElementById('pp6-report-section'); if (pp6ReportEl) pp6ReportEl.style.display = 'none';
        }

        // โหลดห้องเรียนประถม (ดึงข้อมูลต่อจาก #roomSelect หลักที่ถูกโหลดแล้วเพื่อความรวดเร็วและปลอดภัย)
        function loadPrimaryRooms() {
            const roomSelect = document.getElementById('pp1PrimaryRoomSelect');
            roomSelect.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
            
            // อ่านตัวเลือกทั้งหมดจาก dropdown ห้องเรียนหลักของ ปพ.5
            const mainRoomSelect = document.getElementById('roomSelect');
            let rooms = [];
            if (mainRoomSelect && mainRoomSelect.options.length > 1) {
                rooms = Array.from(mainRoomSelect.options)
                             .map(opt => opt.value)
                             .filter(val => val !== "");
            }
            
            // คัดเอาเฉพาะระดับชั้นที่ขึ้นต้นด้วย ป.
            const primaryRooms = rooms.filter(r => r && r.startsWith('ป.'));
            
            if (primaryRooms.length > 0) {
                primaryRooms.forEach(room => {
                    roomSelect.innerHTML += `<option value="${room}">${room}</option>`;
                });
            } else {
                // หากไม่มีข้อมูล (เช่น โลคอลพรีวิว) ให้เปิดใช้ระดับชั้นจำลองของระดับประถมศึกษา
                console.log('Local Preview Mode: Simulating primary rooms...');
                const mockPrimaryRooms = ["ป.1/1", "ป.1/2", "ป.2/1", "ป.3/1", "ป.3/2", "ป.4/1", "ป.4/2", "ป.5/1", "ป.5/2", "ป.6/1", "ป.6/2"];
                mockPrimaryRooms.forEach(room => {
                    roomSelect.innerHTML += `<option value="${room}">${room}</option>`;
                });
            }
        }

        // โหลดห้องเรียนมัธยมต้น — อ่านจาก roomSelect หลัก กรอง ม.1-ม.3
        function loadJuniorRooms() {
            const roomSelect = document.getElementById('pp1JuniorRoomSelect');
            if (!roomSelect) return;
            roomSelect.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
            const mainRoomSelect = document.getElementById('roomSelect');
            const rooms = mainRoomSelect
                ? Array.from(mainRoomSelect.options).map(o => o.value).filter(v => v)
                : [];
            // กรอง ม.1, ม.2, ม.3 (รองรับ ม.1, ม.1/1, มัธยมศึกษาปีที่ 1)
            const filtered = rooms.filter(r => /ม\.?([1-3])[^0-9]|ม\.?([1-3])$/.test(r) || /ปีที่\s*([1-3])/.test(r));
            const target = filtered.length > 0 ? filtered : rooms.filter(r => r.startsWith('ม.') || r.includes('มัธยม'));
            if (target.length > 0) {
                target.forEach(r => { roomSelect.innerHTML += `<option value="${r}">${r}</option>`; });
            } else {
                // fallback: แสดงทุกห้องจาก roomSelect
                rooms.forEach(r => { roomSelect.innerHTML += `<option value="${r}">${r}</option>`; });
            }
        }

        // โหลดห้องเรียนมัธยมปลาย — อ่านจาก roomSelect หลัก กรอง ม.4-ม.6
        function loadSeniorRooms() {
            const roomSelect = document.getElementById('pp1SeniorRoomSelect');
            if (!roomSelect) return;
            roomSelect.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
            const mainRoomSelect = document.getElementById('roomSelect');
            const rooms = mainRoomSelect
                ? Array.from(mainRoomSelect.options).map(o => o.value).filter(v => v)
                : [];
            const filtered = rooms.filter(r => /ม\.([4-6])[^0-9]|ม\.([4-6])$/.test(r));
            const target = filtered.length > 0 ? filtered : rooms.filter(r => r.startsWith('ม.'));
            if (target.length > 0) {
                target.forEach(r => { roomSelect.innerHTML += `<option value="${r}">${r}</option>`; });
            } else {
                rooms.forEach(r => { roomSelect.innerHTML += `<option value="${r}">${r}</option>`; });
            }
        }

        // เมื่อเลือกห้องเรียนแล้ว ให้โหลดนักเรียนในห้องนั้น

        
        document.getElementById('pp1PrimaryRoomSelect').addEventListener('change', (e) => {
            const room = e.target.value;
            const studentSelect = document.getElementById('pp1PrimaryStudentSelect');
            studentSelect.innerHTML = '<option value="">-- กำลังโหลดรายชื่อ... --</option>';
            
            if (!room) {
                studentSelect.innerHTML = '<option value="">-- กรุณาเลือกนักเรียน (เลือกห้องเรียนก่อน) --</option>';
                return;
            }
            
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run.withSuccessHandler((students) => {
                    studentSelect.innerHTML = '<option value="">-- กรุณาเลือกนักเรียน --</option>';
                    if (students && students.length > 0) {
                        students.forEach(student => {
                            studentSelect.innerHTML += `<option value="${student.id}">เลขที่ ${student.number} - ${student.name}</option>`;
                        });
                    } else {
                        studentSelect.innerHTML = '<option value="">-- ไม่พบนักเรียนในห้องนี้ --</option>';
                    }
                }).getStudentsByRoom(room);
            } else {
                // โหมดจำลองในโลคอล (Local Preview Mode)
                console.log('Local Preview Mode: Simulating students list...');
                const mockStudents = [
                    { id: '31215', number: 1, name: 'เด็กชายพสิษฐ์ นาคประยูร' },
                    { id: '31216', number: 2, name: 'เด็กหญิงกัญญาณัฐ แสนสุข' },
                    { id: '31217', number: 3, name: 'เด็กชายธนากร ดีใจ' }
                ];
                studentSelect.innerHTML = '<option value="">-- กรุณาเลือกนักเรียน --</option>';
                mockStudents.forEach(student => {
                    studentSelect.innerHTML += `<option value="${student.id}">เลขที่ ${student.number} - ${student.name}</option>`;
                });
            }
        });

        // ตัวสร้างโปรไฟล์นักเรียนจำลอง/ดีฟอลต์เพื่อความปลอดภัยหากหาประวัติในสเปรดชีตไม่เจอ
        function createDefaultStudentProfile(studentId, room) {
            let selectId = 'pp1PrimaryStudentSelect';
            if (window.currentPP1Level === 'junior') selectId = 'pp1JuniorStudentSelect';
            else if (window.currentPP1Level === 'senior') selectId = 'pp1SeniorStudentSelect';
            const studentSelect = document.getElementById(selectId) || document.getElementById('pp1PrimaryStudentSelect');
            const selectedOption = (studentSelect && studentSelect.selectedIndex >= 0) ? studentSelect.options[studentSelect.selectedIndex] : null;
            const selectedText = selectedOption ? selectedOption.text : '';
            
            let parsedName = 'นักเรียน';
            let parsedNumber = '';
            
            if (selectedText) {
                // รูปแบบ: "เลขที่ X - เด็กชายสมชาย ยอดรัก"
                const matchNum = selectedText.match(/เลขที่\s*(\d+)/);
                if (matchNum) parsedNumber = matchNum[1];
                
                const nameParts = selectedText.split(' - ');
                if (nameParts.length > 1) {
                    parsedName = nameParts[1];
                }
            }
            
            return {
                id: studentId,
                number: parsedNumber,
                room: room,
                nationalId: '',
                title: '',
                firstName: parsedName,
                lastName: '',
                gender: '',
                birthDate: '',
                religion: '',
                nationality: '',
                dateOfEntry: '',
                prevSchool: '',
                prevSchoolProvince: '',
                fatherTitle: '',
                fatherName: '',
                fatherLastName: '',
                motherTitle: '',
                motherName: '',
                motherLastName: ''
            };
        }

        // ตัวคุมโหลดวิชาหลักสูตรและเปิดเข้าหน้าแก้ไขเกรด
        function loadCurriculumsAndOpen(studentInfo) {
            logPP1Debug("loadCurriculumsAndOpen started for student ID: " + studentInfo.id);
            selectedStudentDetails = studentInfo;
            
            // โหลดรายวิชาตามหลักสูตรทั้ง 6 ระดับชั้นคู่ขนาน (ป.1 - ป.6)
            let loadCount = 0;
            selectedStudentCurriculums = [null, null, null, null, null, null];
            
            currentGradeBand.longNames.forEach((gradeName, index) => {
                logPP1Debug("Requesting curriculum for: " + gradeName);
                if (typeof google !== 'undefined' && google.script && google.script.run) {
                    google.script.run
                        .withSuccessHandler((result) => {
                            loadCount++;
                            logPP1Debug("Curriculum success for " + gradeName + " (loadCount: " + loadCount + ", status: " + (result ? result.status : 'null') + ")");
                            if (result && result.status === "success") {
                                selectedStudentCurriculums[index] = result;
                            } else {
                                selectedStudentCurriculums[index] = { status: "empty", subjects: [] };
                            }
                            
                            if (loadCount === 6) {
                                logPP1Debug("All 6 curriculums loaded. Calling renderPP1GradePanel...");
                                showLoading(false);
                                renderPP1GradePanel();
                            }
                        })
                        .withFailureHandler((err) => {
                            console.warn("getCurriculumByGrade failed for:", gradeName, err);
                            loadCount++;
                            logPP1Debug("Curriculum failure for " + gradeName + " (error: " + err.message + ")");
                            selectedStudentCurriculums[index] = { status: "empty", subjects: [] };
                            if (loadCount === 6) {
                                logPP1Debug("All 6 curriculums loaded (with failures). Calling renderPP1GradePanel...");
                                showLoading(false);
                                renderPP1GradePanel();
                            }
                        })
                        .getCurriculumByGrade(gradeName, studentInfo.id);
                } else {
                    loadCount++;
                    logPP1Debug("Local simulation load curriculum for " + gradeName + " (loadCount: " + loadCount + ")");
                    selectedStudentCurriculums[index] = { status: "empty", subjects: [] };
                    if (loadCount === 6) {
                        showLoading(false);
                        renderPP1GradePanel();
                    }
                }
            });
        }

        // เปิดแผงควบคุมผลการเรียน & พิมพ์ ปพ.1
        document.getElementById('pp1PrimaryOpenGradePanelBtn').addEventListener('click', () => {
            const studentId = document.getElementById('pp1PrimaryStudentSelect').value;
            const room = document.getElementById('pp1PrimaryRoomSelect').value;
            
            if (!studentId || !room) {
                showModal("กรุณาเลือกข้อมูล", "กรุณาเลือกห้องเรียนและนักเรียนให้ครบถ้วน");
                return;
            }
            
            showLoading(true);
            
            // หาช่วงปีการศึกษาและระดับเกรดแบนด์ ป.1-6
            currentGradeBand = getGradeBand(room);
            if (!currentGradeBand) {
                showLoading(false);
                showModal("ผิดพลาด", "ระบบรองรับเฉพาะการออก ปพ.1 ในห้องเรียนระดับประถมศึกษา (ป.1 - ป.6) เท่านั้น");
                return;
            }
            
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                // เรียกประวัตินักเรียนจาก Server จริง พร้อมตัวช่วย Failover
                google.script.run
                    .withSuccessHandler((studentInfo) => {
                        if (!studentInfo) {
                            console.warn("Student details not found, using default empty profile");
                            studentInfo = createDefaultStudentProfile(studentId, room);
                        }
                        loadCurriculumsAndOpen(studentInfo);
                    })
                    .withFailureHandler((err) => {
                        console.error("Failed to load student details, using default empty profile:", err);
                        const studentInfo = createDefaultStudentProfile(studentId, room);
                        loadCurriculumsAndOpen(studentInfo);
                    })
                    .getStudentFullDetails(studentId);
            } else {
                // โหมดจำลองในโลคอล (Local Preview Mode)
                console.log('Local Preview Mode: Simulating student data and curriculum...');
                const studentInfo = createDefaultStudentProfile(studentId, room);
                loadCurriculumsAndOpen(studentInfo);
            }
        });

        // เกรดแบนด์ประถมศึกษา ป.1 - ป.6
        function getGradeBand(room) {
            if (room.startsWith('ป.')) {
                return {
                    band: 'P1_P6',
                    longNames: ["ประถมศึกษาปีที่ 1", "ประถมศึกษาปีที่ 2", "ประถมศึกษาปีที่ 3", "ประถมศึกษาปีที่ 4", "ประถมศึกษาปีที่ 5", "ประถมศึกษาปีที่ 6"],
                    shortNames: ["ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6"]
                };
            }
            return null;
        }

        // แสดงหน้าข้อมูล แก้ไข ปพ.1
        function renderPP1GradePanel(level = "primary") {
            window.currentPP1Level = level;
            try {
            logPP1Debug("renderPP1GradePanel started");
            document.getElementById(`pp1-${window.currentPP1Level}-setup-section`).style.display = 'none';
            document.getElementById(`pp1-${window.currentPP1Level}-grade-section`).style.display = 'grid';
            
            // แสดงข้อมูลโปรไฟล์แบบปลอดภัยรองรับค่าว่าง
            const pTitle = selectedStudentDetails.title || '';
            const pFirst = selectedStudentDetails.firstName || '';
            const pLast = selectedStudentDetails.lastName || '';
            getPP1El('lblStudentName').innerText = (pTitle + pFirst + ' ' + pLast).trim() || 'ไม่ระบุชื่อ';
            getPP1El('lblStudentID').innerText = selectedStudentDetails.id || '-';
            getPP1El('lblStudentNationalID').innerText = formatNationalID(selectedStudentDetails.nationalId) || '-';
            getPP1El('lblStudentRoom').innerText = selectedStudentDetails.room || '-';
            getPP1El('lblStudentGradeBand').innerText = currentGradeBand.shortNames.join(' - ');

            // ตั้งชื่อหัวข้อตารางรายปี
            for (let y = 1; y <= 6; y++) {
                const titleEl = getPP1El(`lblYear${y}Title`);
                if (titleEl) {
                    titleEl.innerHTML = `<span class="year-title-text">ปีการศึกษาที่ ${y} (${currentGradeBand.shortNames[y - 1]})</span>
                        <button class="btn btn-sm btn-danger btn-clear-transfer" data-year="${y}" style="font-size: 10px; padding: 2px 5px; float: right;" title="คลิกเพื่อล้างวิชานี้และทำเครื่องหมายว่าเป็นวิชาของโรงเรียนเดิม">
                            <i class="fa-solid fa-eraser"></i> ล้างวิชา (ย้ายร.ร.)
                        </button>`;
                        
                    const clearBtn = titleEl.querySelector('.btn-clear-transfer');
                    if (clearBtn) {
                        clearBtn.addEventListener('click', function() {
                            if(confirm(`ยืนยันการล้างข้อมูล ป.${y} เพื่อกรอกวิชาของโรงเรียนเดิมใช่หรือไม่?\n\nเมื่อล้างแล้ว ปีนี้จะถูกส่งไปบันทึกเมื่อกดปุ่ม [บันทึกวิชาย้ายโรงเรียน]`)) {
                                const inputs = document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody input`));
                                inputs.forEach(input => input.value = '');
                                const card = document.querySelector(getPP1Selector(`#tblYear${y}Editor`)).parentElement;
                                card.dataset.isCustom = "true";
                                card.style.border = "2px dashed #28a745";
                                titleEl.querySelector('.year-title-text').innerHTML += ' <span style="color: #28a745; font-size: 12px;">(วิชาโรงเรียนเดิม)</span>';
                                this.style.display = 'none'; // ซ่อนปุ่มเมื่อล้างแล้ว
                                
                                // แสดงปุ่มเพิ่มลดแถว
                                let rowControls = card.querySelector('.row-controls');
                                if (!rowControls) {
                                    rowControls = document.createElement('div');
                                    rowControls.className = 'row-controls';
                                    rowControls.style.marginTop = '10px';
                                    rowControls.style.display = 'flex';
                                    rowControls.style.gap = '5px';
                                    rowControls.style.justifyContent = 'center';
                                    
                                    const btnAdd = document.createElement('button');
                                    btnAdd.className = 'btn btn-sm btn-outline-success';
                                    btnAdd.innerHTML = '<i class="fa-solid fa-plus"></i> เพิ่มแถว';
                                    btnAdd.onclick = function() {
                                        const tbody = document.querySelector(getPP1Selector(`#tblYear${y}Editor tbody`));
                                        const rowHTML = `
                                            <tr data-cat="พื้นฐาน">
                                                <td><input type="text" class="subj-code form-control" style="height: 26px;" value="" placeholder="รหัส" oninput="syncDataToPrintPreview()"></td>
                                                <td><input type="text" class="subj-name form-control" style="height: 26px;" value="" placeholder="ชื่อวิชา" oninput="syncDataToPrintPreview()"></td>
                                                <td><input type="text" class="subj-hours form-control" style="height: 26px;" value="" placeholder="ชม." oninput="syncDataToPrintPreview()"></td>
                                                <td>
                                                    <select class="subj-grade form-control" style="height: 26px; padding: 2px 4px; font-size: 12px; line-height: 1.2; color: #000;" onchange="this.parentElement.parentElement.dataset.cat = (this.value === 'ผ' || this.value === 'มผ') ? 'กิจกรรม' : 'พื้นฐาน'; syncDataToPrintPreview();">
                                                        <option value="" disabled selected>เลือก...</option>
                                                        <optgroup label="เกรดปกติ">
                                                            <option value="4">4</option>
                                                            <option value="3.5">3.5</option>
                                                            <option value="3">3</option>
                                                            <option value="2.5">2.5</option>
                                                            <option value="2">2</option>
                                                            <option value="1.5">1.5</option>
                                                            <option value="1">1</option>
                                                            <option value="0">0</option>
                                                        </optgroup>
                                                        <optgroup label="กิจกรรม">
                                                            <option value="ผ">ผ (ผ่าน)</option>
                                                            <option value="มผ">มผ (ไม่ผ่าน)</option>
                                                        </optgroup>
                                                    </select>
                                                </td>
                                            </tr>
                                        `;
                                        tbody.insertAdjacentHTML('beforeend', rowHTML);
                                    };
                                    
                                    const btnDel = document.createElement('button');
                                    btnDel.className = 'btn btn-sm btn-outline-danger';
                                    btnDel.innerHTML = '<i class="fa-solid fa-minus"></i> ลบแถว';
                                    btnDel.onclick = function() {
                                        const tbody = document.querySelector(getPP1Selector(`#tblYear${y}Editor tbody`));
                                        if (tbody.children.length > 0) {
                                            tbody.removeChild(tbody.lastElementChild);
                                            syncDataToPrintPreview();
                                        }
                                    };
                                    
                                    rowControls.appendChild(btnAdd);
                                    rowControls.appendChild(btnDel);
                                    card.appendChild(rowControls);
                                }
                                rowControls.style.display = 'flex';
                            }
                        });
                    }
                }
            }

            // เคลียร์ฟิลด์ข้อมูลการตัดสิน
            const _s = (id, val) => { const el = getPP1El(id); if (el) el.value = val; };
            _s('sumGraduationDate', '');
            _s('sumExitDate', '');
            let defaultReason = "จบการศึกษาภาคบังคับ";
            if (window.currentPP1Level === 'primary') defaultReason = "จบการศึกษาระดับประถมศึกษา";
            _s('sumExitReason', defaultReason);
            _s('onetThai', '');
            _s('onetMath', '');
            _s('onetSci', '');
            _s('onetEng', '');
            
            // เคลียร์/รีเซ็ตประเมินการอ่าน/คุณลักษณะ 6 ปี
            for (let y = 1; y <= 6; y++) {
                const readEl = getPP1El(`sumReadY${y}`);
                if (readEl) readEl.value = "1";
                const charEl = getPP1El(`sumCharY${y}`);
                if (charEl) charEl.value = "1";
            }

            
            // แสดงรายการตารางแก้ไขรายวิชา
            logPP1Debug("Calling buildEditorTables...");
            buildEditorTables();
            
            // ซิงค์ข้อมูลเข้า Preview
            logPP1Debug("Calling syncDataToPrintPreview...");
            syncDataToPrintPreview();
            
            // ดึงประวัติเข้าหน้าแก้ไขด้วย
            loadPP1SummaryData();
            switchPP1Tab('tab-editor');
            logPP1Debug("renderPP1GradePanel completed successfully");
            } catch (err) {
                alert(" เกิดข้อผิดพลาดใน renderPP1GradePanel:\n" + err.message);
                console.error(err);
            }
        }

        // สร้างตารางรายวิชาสำหรับกรอกผลการเรียน
        function buildEditorTables() {
            try {
            logPP1Debug("buildEditorTables started");
            for (let y = 1; y <= 6; y++) {
                const tbody = document.querySelector(getPP1Selector(`#tblYear${y}Editor tbody`));
                if (!tbody) {
                    logPP1Debug("Year " + y + ": tbody element not found!");
                    continue;
                }
                tbody.innerHTML = '';
                
                const curr = selectedStudentCurriculums[y - 1];
                let subjects = (curr && curr.subjects) ? curr.subjects : [];
                logPP1Debug("Year " + y + ": curr status = " + (curr ? curr.status : 'null') + ", subjects count = " + subjects.length);
                
                // --- จัดการ UI ของวิชาย้ายโรงเรียน (isTransfer) เมื่อโหลดประวัติกลับมา ---
                const card = tbody.parentElement.parentElement;
                const titleEl = getPP1El(`lblYear${y}Title`);
                let rowControls = card.querySelector('.row-controls');
                
                if (curr && curr.isTransfer) {
                    card.dataset.isCustom = "true";
                    card.style.border = "2px dashed #28a745";
                    if (titleEl) {
                        const titleText = titleEl.querySelector('.year-title-text');
                        if (titleText && !titleText.innerHTML.includes('วิชาโรงเรียนเดิม')) {
                            titleText.innerHTML += ' <span style="color: #28a745; font-size: 12px;">(วิชาโรงเรียนเดิม)</span>';
                        }
                        const clearBtn = titleEl.querySelector('.btn-clear-transfer');
                        if(clearBtn) clearBtn.style.display = 'none';
                    }
                    
                    // สร้างปุ่มเพิ่ม/ลบแถวหากยังไม่มี
                    if (!rowControls) {
                        rowControls = document.createElement('div');
                        rowControls.className = 'row-controls';
                        rowControls.style.marginTop = '10px';
                        rowControls.style.display = 'flex';
                        rowControls.style.gap = '5px';
                        rowControls.style.justifyContent = 'center';
                        
                        const btnAdd = document.createElement('button');
                        btnAdd.className = 'btn btn-sm btn-outline-success';
                        btnAdd.innerHTML = '<i class="fa-solid fa-plus"></i> เพิ่มแถว';
                        btnAdd.onclick = function() {
                            const tbody = document.querySelector(getPP1Selector(`#tblYear${y}Editor tbody`));
                            const rowHTML = `
                                <tr data-cat="พื้นฐาน">
                                    <td><input type="text" class="subj-code form-control" style="height: 26px;" value="" placeholder="รหัส" oninput="syncDataToPrintPreview()"></td>
                                    <td><input type="text" class="subj-name form-control" style="height: 26px;" value="" placeholder="ชื่อวิชา" oninput="syncDataToPrintPreview()"></td>
                                    <td><input type="text" class="subj-hours form-control" style="height: 26px;" value="" placeholder="ชม." oninput="syncDataToPrintPreview()"></td>
                                    <td>
                                        <select class="subj-grade form-control" style="height: 26px; padding: 2px 4px; font-size: 12px; line-height: 1.2; color: #000;" onchange="this.parentElement.parentElement.dataset.cat = (this.value === 'ผ' || this.value === 'มผ') ? 'กิจกรรม' : 'พื้นฐาน'; syncDataToPrintPreview();">
                                            <option value="" disabled selected>เลือก...</option>
                                            <optgroup label="เกรดปกติ">
                                                <option value="4">4</option>
                                                <option value="3.5">3.5</option>
                                                <option value="3">3</option>
                                                <option value="2.5">2.5</option>
                                                <option value="2">2</option>
                                                <option value="1.5">1.5</option>
                                                <option value="1">1</option>
                                                <option value="0">0</option>
                                            </optgroup>
                                            <optgroup label="กิจกรรม">
                                                <option value="ผ">ผ (ผ่าน)</option>
                                                <option value="มผ">มผ (ไม่ผ่าน)</option>
                                            </optgroup>
                                        </select>
                                    </td>
                                </tr>
                            `;
                            tbody.insertAdjacentHTML('beforeend', rowHTML);
                        };
                        
                        const btnDel = document.createElement('button');
                        btnDel.className = 'btn btn-sm btn-outline-danger';
                        btnDel.innerHTML = '<i class="fa-solid fa-minus"></i> ลบแถว';
                        btnDel.onclick = function() {
                            const tbody = document.querySelector(getPP1Selector(`#tblYear${y}Editor tbody`));
                            if (tbody.children.length > 0) {
                                tbody.removeChild(tbody.lastElementChild);
                                syncDataToPrintPreview();
                            }
                        };
                        
                        rowControls.appendChild(btnAdd);
                        rowControls.appendChild(btnDel);
                        card.appendChild(rowControls);
                    }
                    rowControls.style.display = 'flex';
                } else {
                    // ไม่ใช่วิชาย้ายโรงเรียน
                    card.dataset.isCustom = "false";
                    card.style.border = "";
                    if (titleEl) {
                        const titleText = titleEl.querySelector('.year-title-text');
                        if (titleText) {
                            titleText.innerHTML = `ปีการศึกษาที่ ${y} (${currentGradeBand.shortNames[y - 1]})`;
                        }
                        const clearBtn = titleEl.querySelector('.btn-clear-transfer');
                        if(clearBtn) clearBtn.style.display = 'inline-block';
                    }
                    if (rowControls) {
                        rowControls.style.display = 'none';
                    }
                }
                
                // หากหลักสูตรว่างเปล่า ให้สร้างช่องเปล่าแถวดีฟอลต์ (14 แถว) เพื่อให้คุณครูพิมพ์เองได้
                if (subjects.length === 0) {
                    logPP1Debug("Year " + y + ": subjects length is 0, creating 14 empty fallback rows");
                    for (let i = 0; i < 14; i++) {
                        let defaultCat = 'พื้นฐาน';
                        if (i >= 9 && i <= 11) defaultCat = 'เพิ่มเติม';
                        if (i >= 12) defaultCat = 'กิจกรรมพัฒนาผู้เรียน';
                        
                        subjects.push({
                            category: defaultCat,
                            subjectCodeS1: '',
                            subjectNameS1: '',
                            periodsS1: 0,
                            creditsS1: 0,
                            mocked: true
                        });
                    }
                }
                
                // Ensure the 4th Learner Development Activity exists
                let actCount = subjects.filter(s => s.category === 'กิจกรรมพัฒนาผู้เรียน').length;
                if (actCount < 4) {
                    // Add the missing activities to reach 4
                    for (let i = actCount; i < 4; i++) {
                        let missingName = '';
                        let missingHr = 0;
                        if (i === 0) { missingName = 'กิจกรรมแนะแนว'; missingHr = 40; }
                        else if (i === 1) { missingName = 'กิจกรรมนักเรียน'; missingHr = 40; }
                        else if (i === 2) { missingName = 'กิจกรรมชุมนุม'; missingHr = 40; }
                        else if (i === 3) { missingName = 'กิจกรรมเพื่อสังคมและสาธารณประโยชน์'; missingHr = 10; }
                        
                        subjects.push({
                            category: 'กิจกรรมพัฒนาผู้เรียน',
                            subjectCodeS1: '',
                            subjectNameS1: missingName,
                            periodsS1: (curr && curr.isTransfer) ? missingHr : (missingHr/40), // usually hours/40
                            creditsS1: 0,
                            mocked: true
                        });
                    }
                }
                
                subjects.forEach((sub, index) => {
                    const isActivity = sub.category === 'กิจกรรมพัฒนาผู้เรียน';
                    let gradeInput = '';
                    
                    if (isActivity) {
                        gradeInput = `<select class="form-control subj-grade" style="padding: 2px 4px; font-size:12px; height: 26px;" onchange="syncDataToPrintPreview()">
                            <option value="">-</option>
                            <option value="ผ">ผ</option>
                            <option value="มผ">มผ</option>
                        </select>`;
                    } else {
                        gradeInput = `<input type="text" class="subj-grade form-control" style="height: 26px;" placeholder="เกรด" oninput="syncDataToPrintPreview()">`;
                    }
                    
                    const codeVal = sub.subjectCodeS1 || '';
                    const nameVal = sub.subjectNameS1 || '';
                    // คำนวณชั่วโมงเรียนรายปี: ถ้าย้ายโรงเรียน (isTransfer) ใช้ค่าเดิมที่กรอกมาเลย ถ้าเป็นหลักสูตรปกติ ให้คูณ 40 (จากสัปดาห์เป็นปี)
                    let periodsVal = '';
                    if (sub.periodsS1) {
                        periodsVal = (curr && curr.isTransfer) ? sub.periodsS1 : (sub.periodsS1 * 40);
                    }
                    
                    const rowHTML = `
                        <tr data-cat="${sub.category}">
                            <td><input type="text" class="subj-code form-control" style="height: 26px;" value="${codeVal}" placeholder="รหัส" oninput="syncDataToPrintPreview()"></td>
                            <td><input type="text" class="subj-name form-control" style="height: 26px;" value="${nameVal}" placeholder="ชื่อวิชา" oninput="syncDataToPrintPreview()"></td>
                            <td><input type="text" class="subj-hours form-control" style="height: 26px;" value="${periodsVal}" placeholder="ชม." oninput="syncDataToPrintPreview()"></td>
                            <td>${gradeInput}</td>
                        </tr>
                    `;
                    tbody.innerHTML += rowHTML;
                });
            }
            } catch (err) {
                alert(" เกิดข้อผิดพลาดใน buildEditorTables:\n" + err.message);
                console.error(err);
            }
        }

        // ฟังก์ชันช่วยเหลือคุณครู: ก๊อปปี้วิชาจากปีการศึกษาที่มีข้อมูล ไปยังปีอื่นๆ โดยเปลี่ยนเลขชั้นเรียนในรหัสวิชา/ชื่อวิชาให้อัตโนมัติ
        function handlePP1AutoFillSubjects() {
            const maxYears = (window.currentPP1Level === 'junior' || window.currentPP1Level === 'senior') ? 3 : 6;
            // หาปีที่มีวิชาหลักในระบบ (เช่น มีรหัสวิชามากกว่า 0)
            let sourceYear = -1;
            for (let y = 1; y <= maxYears; y++) {
                const codes = Array.from(document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody input.subj-code`))).map(i => i.value.trim());
                const activeCodes = codes.filter(c => c !== '');
                if (activeCodes.length > 0) {
                    sourceYear = y;
                    break;
                }
            }
            
            if (sourceYear === -1) {
                showModal("แนะนำการใช้งาน", "กรุณากรอกรหัสวิชาและชื่อวิชาของปีใดปีหนึ่งก่อน เพื่อใช้เป็นต้นแบบในการก๊อปปี้ไปยังปีอื่นครับ");
                return;
            }
            
            const srcRows = document.querySelectorAll(getPP1Selector(`#tblYear${sourceYear}Editor tbody tr`));
            
            // หาว่ามีปีไหนบ้างที่ถูกกรอกข้อมูลไว้แล้ว (เพื่อป้องกันการเขียนทับข้อมูลนักเรียนย้ายมา)
            let yearsWithData = [];
            for (let y = 1; y <= maxYears; y++) {
                if (y === sourceYear) continue;
                const codes = Array.from(document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody input.subj-code`))).map(i => i.value.trim());
                if (codes.some(c => c !== '')) {
                    yearsWithData.push(y);
                }
            }
            
            let overwrite = false;
            if (yearsWithData.length > 0) {
                const prefix = window.currentPP1Level === 'senior' ? 'ม.' : (window.currentPP1Level === 'junior' ? 'ม.' : 'ป.');
                const offset = window.currentPP1Level === 'senior' ? 3 : 0;
                const yearList = yearsWithData.map(y => `${prefix}${y + offset}`).join(', ');
                const msg = `ระบบพบว่า ${yearList} มีวิชากรอกไว้แล้ว (อาจเป็นข้อมูลจากโรงเรียนเดิมของนักเรียนที่ย้ายมา)\n\nคลิก [OK] เพื่อ "ข้าม" ปีเหล่านั้น (เก็บข้อมูลเดิมไว้)\nคลิก [Cancel] เพื่อ "เขียนทับ" ใหม่ทั้งหมด`;
                const keepOld = window.confirm(msg);
                overwrite = !keepOld;
            }
            
            for (let y = 1; y <= maxYears; y++) {
                if (y === sourceYear) continue;
                
                // หากเป็นปีที่มีข้อมูลอยู่แล้ว และผู้ใช้เลือกไม่เขียนทับ ให้ข้ามปีนี้ไปเลย
                if (yearsWithData.includes(y) && !overwrite) {
                    continue;
                }
                
                const targetRows = document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody tr`));
                
                srcRows.forEach((srcRow, idx) => {
                    if (idx >= targetRows.length) return;
                    
                    const srcCode = srcRow.querySelector('.subj-code').value.trim();
                    const srcName = srcRow.querySelector('.subj-name').value.trim();
                    const srcHours = srcRow.querySelector('.subj-hours').value.trim();
                    
                    if (srcCode) {
                        let newCode = srcCode;
                        const match = srcCode.match(/^([ก-๙a-zA-Z]+)(\d)(.*)$/);
                        if (match) {
                            const prefix = match[1];
                            const numStr = match[3];
                            const targetDigit = (window.currentPP1Level === 'senior') ? (y + 3) : y;
                            newCode = prefix + targetDigit + numStr;
                        }
                        
                        let newName = srcName;
                        const nameMatch = srcName.match(/^(.*?)(\d+)$/);
                        if (nameMatch) {
                            const baseName = nameMatch[1];
                            const targetDigit = (window.currentPP1Level === 'senior') ? (y + 3) : y;
                            newName = baseName + targetDigit;
                        }
                        
                        targetRows[idx].querySelector('.subj-code').value = newCode;
                        targetRows[idx].querySelector('.subj-name').value = newName;
                        targetRows[idx].querySelector('.subj-hours').value = srcHours;
                    }
                });
            }
            
            showModal("จำลองรายวิชาเสร็จสิ้น", "ระบบคัดลอกวิชาและแปลงรหัสวิชากับชื่อวิชาตามระดับชั้นให้อัตโนมัติแล้วครับ");
            syncDataToPrintPreview();
        }

        ['btnPP1AutoFillSubjects', 'btnPP1AutoFillSubjectsJunior', 'btnPP1AutoFillSubjectsSenior'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', handlePP1AutoFillSubjects);
        });

        // สลับแท็บระบบ ปพ.1
                function switchPP1Tab(tabId) {
            let suffix = '';
            if (window.currentPP1Level === 'junior') suffix = '-junior';
            if (window.currentPP1Level === 'senior') suffix = '-senior';
            
            const baseTabId = tabId.replace('-junior','').replace('-senior','');
            
            let section = document;
            if (window.currentPP1Level === 'junior') section = document.getElementById('pp1-junior-grade-section') || document;
            else if (window.currentPP1Level === 'senior') section = document.getElementById('pp1-senior-grade-section') || document;
            else section = document.getElementById('pp1-primary-grade-section') || document;

            section.querySelectorAll('.pp1-tab-btn').forEach(btn => btn.classList.remove('active'));
            section.querySelectorAll('.pp1-tab-content').forEach(c => c.classList.remove('active'));
            
            const btn = document.getElementById(baseTabId + '-btn' + suffix);
            if (btn) btn.classList.add('active');
            
            const content = document.getElementById('pp1-' + baseTabId + suffix);
            if (content) content.classList.add('active');
            
            if (baseTabId === 'tab-preview-front' || baseTabId === 'tab-preview-back') {
                syncDataToPrintPreview();
            }
        }

        function applyAutoFit(elementId, text, thresholdLength) {
            const el = document.getElementById(elementId);
            if (!el) return;
            const str = (text || '').trim();
            
            // Get text alignment to determine transform origin
            const align = window.getComputedStyle(el).textAlign;
            const origin = align === 'center' ? 'center' : (align === 'right' ? 'right' : 'left');
            
            // Inject span for isolated scaling
            el.innerHTML = `<span style="display: inline-block; transform-origin: ${origin}; white-space: nowrap;">${str || '-'}</span>`;
            const span = el.querySelector('span');
            
            if (str.length > thresholdLength) {
                const ratio = thresholdLength / str.length;
                let scale = ratio * 1.35; // Generous buffer
                if (scale > 1) scale = 1;
                if (scale < 0.4) scale = 0.4;
                
                // Use scaleX for horizontal compression (keeps font height readable!)
                span.style.transform = `scaleX(${scale})`;
            }
        }

        // ซิงค์ข้อมูลจากหน้าแก้ไขไปลงในหน้าพรีวิวสำหรับพิมพ์
        function syncDataToPrintPreview() {
            if (!selectedStudentDetails) return;
            
            // 1. ซิงค์ประวัตินักเรียน (ด้านหน้า)
            const t = selectedStudentDetails.title || '';
            const f = selectedStudentDetails.firstName || '';
            const l = selectedStudentDetails.lastName || '';
            applyAutoFit('prtStudentName', (t + f).trim(), 18);
            applyAutoFit('prtStudentLastName', l, 18);
            getPP1El('prtStudentID').innerText = selectedStudentDetails.id || '-';
            getPP1El('prtStudentNationalID').innerText = formatNationalID(selectedStudentDetails.nationalId) || '-';
            
            // แปลงวันเกิด
            const bDate = parseThaiDateString(selectedStudentDetails.birthDate);
            if (bDate && !isNaN(bDate.getTime())) {
                getPP1El('prtBirthDay').innerText = bDate.getDate();
                const thMonths = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
                getPP1El('prtBirthMonth').innerText = thMonths[bDate.getMonth()];
                getPP1El('prtBirthYear').innerText = bDate.getFullYear() + 543;
            } else {
                getPP1El('prtBirthDay').innerText = '-';
                getPP1El('prtBirthMonth').innerText = '-';
                getPP1El('prtBirthYear').innerText = '-';
            }
            
            getPP1El('prtStudentGender').innerText = selectedStudentDetails.gender || '-';
            applyAutoFit('prtStudentNat', selectedStudentDetails.nationality, 6);
            getPP1El('prtStudentRel').innerText = selectedStudentDetails.religion || '-';
            
            const fName = (selectedStudentDetails.fatherTitle || '') + (selectedStudentDetails.fatherName || '') + ' ' + (selectedStudentDetails.fatherLastName || '');
            const mName = (selectedStudentDetails.motherTitle || '') + (selectedStudentDetails.motherName || '') + ' ' + (selectedStudentDetails.motherLastName || '');
            applyAutoFit('prtFatherName', fName, 22);
            applyAutoFit('prtMotherName', mName, 22);

            // วันเข้าเรียนเดิมและข้อมูลประถมเดิม
            getPP1El('prtDateOfEntry').innerText = selectedStudentDetails.dateOfEntry ? formatDateThaiSimple(selectedStudentDetails.dateOfEntry) : '-';
            applyAutoFit('prtPrevSchool', selectedStudentDetails.prevSchool, 22);
            applyAutoFit('prtPrevSchoolProvince', selectedStudentDetails.prevSchoolProvince, 15);
            getPP1El('prtLastGrade').innerText = currentGradeBand.longNames[0] || '-';

            // 2. ซิงค์ตารางรายวิชาทั้ง 6 ปี
            syncSubjectTablesToPrint();
            
            // 3. ซิงค์หน้าหลัง (กิจกรรม, ผลการตัดสิน, GPAX, ONET)
            syncBackSummaryToPrint();
        }

        // ซิงค์ตารางรายวิชาลงบนหน้าพรีวิวพิกัดพิมพ์ (6 ปี 3 คอลัมน์)
        function syncSubjectTablesToPrint() {
            const schoolYearInput = getSettings().schoolYear || '';
            const baseYear = parseInt(schoolYearInput) || 2569;
            const roomMatch = selectedStudentDetails.room ? selectedStudentDetails.room.match(/ป\.(\d+)/) : null;
            const currentLevel = roomMatch ? parseInt(roomMatch[1], 10) : 6;
            
            let admYear = null;
            if (selectedStudentDetails && selectedStudentDetails.dateOfEntry) {
                let m = selectedStudentDetails.dateOfEntry.match(/25\d{2}/);
                if (m) admYear = parseInt(m[0], 10);
            }
            const startYear = admYear ? admYear : (baseYear - (currentLevel - 1));

            const columnMappings = [
                { col: 1, years: [1, 2] },
                { col: 2, years: [3, 4] },
                { col: 3, years: [5, 6] }
            ];

            window.maxDenseLevel = 0; // Initialize global dense level
            columnMappings.forEach(mapping => {
                const printTbody = document.querySelector(getPP1Selector(`#prtTableCol${mapping.col} tbody`));
                if (!printTbody) return;
                printTbody.innerHTML = '';
                let rowCount = 0;
                
                mapping.years.forEach(y => {
                    const targetYear = startYear + (y - 1);
                    // Insert Year Header Row as DATA
                    printTbody.innerHTML += `
                        <tr>
                            <td class="subj-name" style="font-weight: bold; border-top: 1px solid transparent;">ปีการศึกษา ${targetYear} ประถมศึกษาปีที่ ${y}</td>
                            <td style="border-top: 1px solid transparent;"></td>
                            <td style="border-top: 1px solid transparent;"></td>
                        </tr>
                    `;
                    rowCount++;

                    let hasAddedBasic = false;
                    let hasAddedAdditional = false;
                    let currentCategory = 'พื้นฐาน'; // Track category

                    const editorRows = document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody tr`));
                    editorRows.forEach(row => {
                        const codeEl = row.querySelector('.subj-code');
                        const nameEl = row.querySelector('.subj-name');
                        const hoursEl = row.querySelector('.subj-hours');
                        const gradeSelect = row.querySelector('.subj-grade');
                        
                        const code = codeEl ? codeEl.value.trim() : '';
                        const name = nameEl ? nameEl.value.trim() : '';
                        const hours = hoursEl ? hoursEl.value.trim() : '';
                        const grade = gradeSelect ? gradeSelect.value.trim() : '';
                        
                        const isCategory = (!code && !hours && !grade) || name === 'รายวิชาพื้นฐาน' || name === 'รายวิชาเพิ่มเติม';
                        
                        if (name || code) {
                            if (isCategory) {
                                if (name === 'รายวิชาพื้นฐาน') { hasAddedBasic = true; currentCategory = 'พื้นฐาน'; }
                                if (name === 'รายวิชาเพิ่มเติม') { hasAddedAdditional = true; currentCategory = 'เพิ่มเติม'; }
                            } else if (code) {
                                const isBasic = code.length >= 4 && code.charAt(3) === '1';
                                const isAdditional = code.length >= 4 && code.charAt(3) === '2';
                                
                                if (isBasic) currentCategory = 'พื้นฐาน';
                                if (isAdditional) currentCategory = 'เพิ่มเติม';
                                
                                if (isBasic && !hasAddedBasic) {
                                    printTbody.innerHTML += `<tr><td class="subj-name" style="border-top: 1px solid transparent;"><span style="font-weight:bold;">รายวิชาพื้นฐาน</span></td><td style="border-top: 1px solid transparent;"></td><td style="border-top: 1px solid transparent;"></td></tr>`;
                                    hasAddedBasic = true;
                                } else if (isAdditional && !hasAddedAdditional) {
                                    printTbody.innerHTML += `<tr><td class="subj-name" style="border-top: 1px solid transparent;"><span style="font-weight:bold;">รายวิชาเพิ่มเติม</span></td><td style="border-top: 1px solid transparent;"></td><td style="border-top: 1px solid transparent;"></td></tr>`;
                                    hasAddedAdditional = true;
                                }
                            }
                            
                            // User Request: Do not show additional subjects without a subject code on the front page
                            if (!isCategory && !code) {
                                return; // Skip rendering this row on the front page
                            }

                            const nameDisplay = isCategory ? `<span style="font-weight:bold;">${name}</span>` : name.replace(/\s+\d+$/, '');
                            
                            let nameStyle = "white-space: nowrap;";
                            // ลดความบีบอัดตัวอักษรลงหน่อย เพื่อให้อ่านง่ายขึ้น
                            if (nameDisplay.length > 30) {
                                nameStyle += " letter-spacing: -0.7px;";
                            } else if (nameDisplay.length > 23) {
                                nameStyle += " letter-spacing: -0.4px;";
                            }
                            
                            // จัดระยะห่างรหัสวิชากับชื่อวิชาให้ห่างกัน 0.1 ซม. (1mm) ตามสั่ง
                            const codeSpan = code ? `<span class="subj-code" style="margin-right: 1mm;">${code}</span>` : '';
                            
                            const printRowHTML = `
                                <tr>
                                    <td class="subj-name" style="border-top: 1px solid transparent; ${nameStyle}">${codeSpan}${nameDisplay}</td>
                                    <td style="border-top: 1px solid transparent;">${hours}</td>
                                    <td style="font-weight:bold; border-top: 1px solid transparent;">${grade}</td>
                                </tr>
                            `;
                            printTbody.innerHTML += printRowHTML;
                            rowCount++;
                        }
                    });
                });

                // Calculate dynamic dense level for this column
                let limit1 = 35, limit2 = 45, limit3 = 55;
                // Column 3 has less space due to the signature block (20mm)
                if (mapping.col === 3) {
                    limit1 = 28;
                    limit2 = 38;
                    limit3 = 48;
                }
                
                let colDenseLevel = 0;
                if (rowCount >= limit3) colDenseLevel = 3;
                else if (rowCount >= limit2) colDenseLevel = 2;
                else if (rowCount >= limit1) colDenseLevel = 1;
                
                // Track maximum dense level across ALL columns to keep them exactly uniform
                if (colDenseLevel > window.maxDenseLevel) {
                    window.maxDenseLevel = colDenseLevel;
                }

                // Post-process padding for the column: Use a single stretching row to draw vertical lines down
                if (mapping.col !== 3) {
                    printTbody.innerHTML += `
                        <tr style="height: 100%;">
                            <td style="border-top: 1px solid transparent; border-bottom: none;"></td>
                            <td style="border-top: 1px solid transparent; border-bottom: none;"></td>
                            <td style="border-top: 1px solid transparent; border-bottom: none;"></td>
                        </tr>
                    `;
                }
                if (mapping.col === 3) {
                    // Stretching padding row for Column 3 (No bottom border needed as we have a fixed horizontal line)
                    printTbody.innerHTML += `
                        <tr style="height: 100%;">
                            <td class="subj-name" style="border-top: 1px solid transparent; border-bottom: none;"></td>
                            <td style="border-top: 1px solid transparent; border-bottom: none;"></td>
                            <td style="border-top: 1px solid transparent; border-bottom: none;"></td>
                        </tr>
                    `;
                } else {
                    // Stretching padding row for Column 1 & 2
                    printTbody.innerHTML += `
                        <tr style="height: 100%;">
                            <td class="subj-name" style="border-top: 1px solid transparent;"></td>
                            <td style="border-top: 1px solid transparent;"></td>
                            <td style="border-top: 1px solid transparent;"></td>
                        </tr>
                    `;
                }
            });

            // GLOBALLY apply the highest required dense class to ALL tables so font sizes and spacing match perfectly
            [1, 2, 3].forEach(col => {
                const tableEl = getPP1El(`prtTableCol${col}`);
                if (tableEl) {
                    tableEl.parentElement.classList.remove('dense-1', 'dense-2', 'dense-3'); // If it was on wrapper
                    tableEl.classList.remove('dense-1', 'dense-2', 'dense-3'); // Or on table
                    if (window.maxDenseLevel > 0) {
                        tableEl.classList.add(`dense-${window.maxDenseLevel}`);
                    }
                }
            });

            // Force exact fit via CSS transform scale uniformly across ALL tables
            setTimeout(() => {
                let minScale = 1;
                
                // First pass: Find the MOST squished scale required across any column
                [1, 2, 3].forEach(col => {
                    const table = getPP1El(`prtTableCol${col}`);
                    if (!table) return;
                    const wrapper = table.parentElement;
                    
                    // Reset scale
                    table.style.transform = 'none';
                    table.style.width = '100%';
                    
                    const wrapperH = wrapper.offsetHeight;
                    const tableH = table.offsetHeight;
                    
                    if (wrapperH > 0 && tableH > wrapperH) {
                        const scale = wrapperH / tableH;
                        if (scale < minScale) minScale = scale;
                    }
                });
                
                // Second pass: Apply that minimum scale globally to ALL columns for 100% uniformity
                [1, 2, 3].forEach(col => {
                    const table = getPP1El(`prtTableCol${col}`);
                    if (table) {
                        table.style.transformOrigin = 'top left';
                        if (minScale < 1) {
                            table.style.transform = `scaleY(${minScale})`;
                        } else {
                            table.style.transform = 'none';
                        }
                    }
                });
            }, 10);
        }
        
        // Ensure some spacing before the next function
        function syncBackSummaryToPrint() {
            // วันจบ/วันออก
            const gradDate = getPP1El('sumGraduationDate').value;
            const exitDate = getPP1El('sumExitDate').value;
            const exitReason = getPP1El('sumExitReason').value;
            
            if (document.getElementById('prtBackGraduationDate')) document.getElementById('prtBackGraduationDate').innerText = formatDateThaiSimple(gradDate) || '-';
            if (document.getElementById('prtBackExitDate')) document.getElementById('prtBackExitDate').innerText = formatDateThaiSimple(exitDate) || '-';
            if (document.getElementById('prtBackExitReason')) document.getElementById('prtBackExitReason').innerText = exitReason || '-';

            // Populate front page fields as well
            if (getPP1El('prtGradDate')) getPP1El('prtGradDate').innerText = formatDateThaiSimple(gradDate) || '';
            if (getPP1El('prtLeaveDate')) getPP1El('prtLeaveDate').innerText = formatDateThaiSimple(exitDate) || '';
            if (getPP1El('prtLeaveReason')) getPP1El('prtLeaveReason').innerText = exitReason || '';

            // ซิงค์ผลการประเมินการอ่าน/คุณลักษณะ สำหรับ 6 ปีการศึกษา
            const thRating = ["ไม่ผ่าน", "ผ่าน", "ดี", "ดีเยี่ยม"];
            let maxRead = 0;
            let maxChar = 0;
            

            
            for (let y = 1; y <= 6; y++) {
                const readEl = getPP1El(`sumReadY${y}`);
                if (readEl) maxRead = Math.max(maxRead, parseInt(readEl.value, 10) || 0);
                
                const charEl = getPP1El(`sumCharY${y}`);
                if (charEl) maxChar = Math.max(maxChar, parseInt(charEl.value, 10) || 0);
            }
            
            // ดึงข้อมูลจาก UI สรุปผลการประเมินจบหลักสูตรที่ผู้ใช้เลือก
            const finalCore = getPP1El('finalSumCore').value || '-';
            const finalRead = getPP1El('finalSumRead').value || '-';
            const finalChar = getPP1El('finalSumChar').value || '-';
            const finalAct = getPP1El('finalSumAct').value || '-';
            
            
            
            
            
            
            if (getPP1El('prtSumCoreResult')) getPP1El('prtSumCoreResult').innerText = finalCore;
            if (getPP1El('prtSumReadResult')) getPP1El('prtSumReadResult').innerText = finalRead;
            if (getPP1El('prtSumCharResult')) getPP1El('prtSumCharResult').innerText = finalChar;
            if (getPP1El('prtSumActResult')) getPP1El('prtSumActResult').innerText = finalAct;

            // ซิงค์ O-NET
            if (getPP1El('prtOnetThai')) getPP1El('prtOnetThai').innerText = getPP1El('onetThai').value || '-';
            if (getPP1El('prtOnetMath')) getPP1El('prtOnetMath').innerText = getPP1El('onetMath').value || '-';
            if (getPP1El('prtOnetSci')) getPP1El('prtOnetSci').innerText = getPP1El('onetSci').value || '-';
            if (getPP1El('prtOnetEng')) getPP1El('prtOnetEng').innerText = getPP1El('onetEng').value || '-';

            // คำนวณและดึงผลสรุปชั่วโมงและผลเรียนสะสมกลุ่มสาระ (GPAX)
            calculatePP1Metrics();
        }

        // คำนวณสรุปกลุ่มสาระ GPA/GPAX รายวิชาพื้นฐาน (คำนวณเฉพาะ ป.4 - ป.6)
        
    function autoScaleTableCells() {
        // Find all print tables
        const tables = document.querySelectorAll(getPP1Selector('#pp1-back-container table'));
        tables.forEach(table => {
            const cells = table.querySelectorAll('th, td');
            cells.forEach(cell => {
                if (!cell.textContent.trim()) return;
                
                // Keep reducing font size if content is overflowing
                let currentSize = parseFloat(window.getComputedStyle(cell).fontSize);
                const minSize = 7;
                
                // To check overflow on a td, we can compare scrollHeight and clientHeight
                // but we need to ensure the cell has a fixed height set by CSS/HTML.
                // If it's overflowing vertically or horizontally:
                while ((cell.scrollHeight > cell.clientHeight + 1 || cell.scrollWidth > cell.clientWidth + 1) && currentSize > minSize) {
                    currentSize -= 0.5;
                    cell.style.fontSize = currentSize + 'px';
                }
            });
        });
    }
    
    function calculatePP1Metrics() {
            const gpaxData = {
                'ภาษาไทย': { hours: 0, points: 0, count: 0 },
                'คณิตศาสตร์': { hours: 0, points: 0, count: 0 },
                'วิทยาศาสตร์': { hours: 0, points: 0, count: 0 },
                'สังคมศึกษา': { hours: 0, points: 0, count: 0 },
                'สุขศึกษา': { hours: 0, points: 0, count: 0 },
                'ศิลปะ': { hours: 0, points: 0, count: 0 },
                'การงานอาชีพ': { hours: 0, points: 0, count: 0 },
                'ภาษาต่างประเทศ': { hours: 0, points: 0, count: 0 },
                'IS': { hours: 0, points: 0, count: 0 }
            };
            
            // กิจกรรมพัฒนาผู้เรียน รายปี (6 ปี)
            const actData = [];
            for (let i = 0; i < 6; i++) {
                actData.push({ guideHr: 40, scoutHr: 40, clubHr: 40, socialHr: 40, guideRes: '-', scoutRes: '-', clubRes: '-', socialRes: '-' });
            }

            let totalCoreHours = 0;
            let totalCorePoints = 0;
            let totalCoreWeight = 0;
            
            let actPassCount = 0;
            let actTotalCount = 0;


            
            for (let y = 1; y <= 6; y++) {
                const rows = document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody tr`));
                
                rows.forEach(row => {
                    const cat = row.getAttribute('data-cat');
                    const code = row.querySelector('.subj-code').value.trim();
                    const name = row.querySelector('.subj-name').value.trim();
                    const hours = parseFloat(row.querySelector('.subj-hours').value) || 0;
                    const gradeVal = row.querySelector('.subj-grade').value.trim();
                    const grade = parseFloat(gradeVal);
                    
                    if (!code && !name) return;
                    
                    if (cat === 'กิจกรรมพัฒนาผู้เรียน') {
                        actTotalCount++;
                        if (gradeVal === 'ผ') actPassCount++;
                        
                        const idx = y - 1;
                        if (name.includes('แนะแนว')) {
                            actData[idx].guideRes = gradeVal || '-';
                            if (hours) actData[idx].guideHr = hours;
                        } else if (name.includes('ลูกเสือ') || name.includes('เนตรนารี') || name.includes('นักเรียน')) {
                            actData[idx].scoutRes = gradeVal || '-';
                            if (hours) actData[idx].scoutHr = hours;
                        } else if (name.includes('ชุมนุม') || name.includes('ชมรม')) {
                            actData[idx].clubRes = gradeVal || '-';
                            if (hours) actData[idx].clubHr = hours;
                        } else {
                            actData[idx].socialRes = gradeVal || '-';
                            if (hours) actData[idx].socialHr = hours;
                        }
                        return;
                    }
                    
                    // คำนวณสะสม GPAX เฉพาะ ป.4 - ป.6 (ปีที่ 4, 5, 6)
                    if (cat === 'พื้นฐาน' && !isNaN(grade)) {
                        const weight = hours / 40.0;
                        
                        if (y >= 4) {
                            totalCoreHours += hours;
                            totalCorePoints += (grade * weight);
                            totalCoreWeight += weight;
                        }
                        
                        // แมปสาระสะสมรายกลุ่มสาระ (แสดงแยกสะสมเฉพาะ ป.4 - ป.6)
                        if (y >= 4) {
                            const prefix = code.charAt(0);
                            let mappedKey = null;
                            
                            if (prefix === 'ท') mappedKey = 'ภาษาไทย';
                            else if (prefix === 'ค') mappedKey = 'คณิตศาสตร์';
                            else if (prefix === 'ว') mappedKey = 'วิทยาศาสตร์';
                            else if (prefix === 'ส') mappedKey = 'สังคมศึกษา';
                            else if (prefix === 'พ') mappedKey = 'สุขศึกษา';
                            else if (prefix === 'ศ') mappedKey = 'ศิลปะ';
                            else if (prefix === 'ง') mappedKey = 'การงานอาชีพ';
                            else if (prefix === 'อ' || prefix === 'จ' || prefix === 'ต' || prefix === 'ฝ') mappedKey = 'ภาษาต่างประเทศ';
                            else if (code.startsWith('IS') || name.includes('IS')) mappedKey = 'IS';
                            
                            if (mappedKey) {
                                gpaxData[mappedKey].hours += hours;
                                gpaxData[mappedKey].points += (grade * weight);
                                gpaxData[mappedKey].count += weight;
                            }
                        }
                    }
                });
            }

            // ซิงค์ตารางคะแนนรวมเฉลี่ลกลุ่มสาระ GPAX (หน้าหลัง)
            const mapGroupKeys = [
                { key: 'ภาษาไทย', hrId: 'gpaxHrThai', valId: 'gpaxValThai' },
                { key: 'คณิตศาสตร์', hrId: 'gpaxHrMath', valId: 'gpaxValMath' },
                { key: 'วิทยาศาสตร์', hrId: 'gpaxHrSci', valId: 'gpaxValSci' },
                { key: 'สังคมศึกษา', hrId: 'gpaxHrSoc', valId: 'gpaxValSoc' },
                { key: 'สุขศึกษา', hrId: 'gpaxHrHealth', valId: 'gpaxValHealth' },
                { key: 'ศิลปะ', hrId: 'gpaxHrArt', valId: 'gpaxValArt' },
                { key: 'การงานอาชีพ', hrId: 'gpaxHrOcc', valId: 'gpaxValOcc' },
                { key: 'ภาษาต่างประเทศ', hrId: 'gpaxHrLang', valId: 'gpaxValLang' },
                { key: 'IS', hrId: 'gpaxHrIS', valId: 'gpaxValIS' }
            ];

            mapGroupKeys.forEach(m => {
                const group = gpaxData[m.key];
                const hrEl = document.getElementById(m.hrId);
                const valEl = document.getElementById(m.valId);
                if (group.hours > 0) {
                    if (hrEl) hrEl.innerText = group.hours;
                    const avg = group.points / group.count;
                    if (valEl) valEl.innerText = avg.toFixed(2);
                } else {
                    if (hrEl) hrEl.innerText = '-';
                    if (valEl) valEl.innerText = '-';
                }
            });

            // เกรดเฉลี่ยสะสมรวม GPAX และระบบ 70/30
            let gpaxVal = 0;
            const gpaxHrTotal = document.getElementById('gpaxHrTotal');
            const gpaxValTotal = document.getElementById('gpaxValTotal');
            if (totalCoreWeight > 0) {
                gpaxVal = totalCorePoints / totalCoreWeight;
                if (gpaxHrTotal) gpaxHrTotal.innerText = totalCoreHours;
                if (gpaxValTotal) gpaxValTotal.innerText = gpaxVal.toFixed(2);
                // ไม่ต้องเซ็ต prtSumCoreResult ตรงนี้แล้ว ดึงจาก UI แทน
            } else {
                if (gpaxHrTotal) gpaxHrTotal.innerText = '-';
                if (gpaxValTotal) gpaxValTotal.innerText = '-';
            }

            // คำนวณสัดส่วน 70/30
            const gpaxPct = gpaxVal * 25.0; // แปลงเกรด 4.0 เป็นเปอร์เซ็นต์สูงสุด 100
            const gpaxPortion = gpaxPct * 0.70;
            
            const thOnet = parseFloat(getPP1El('onetThai').value) || 0;
            const mathOnet = parseFloat(getPP1El('onetMath').value) || 0;
            const sciOnet = parseFloat(getPP1El('onetSci').value) || 0;
            const engOnet = parseFloat(getPP1El('onetEng').value) || 0;
            
            let onetAvg = 0;
            let onetSubjects = 0;
            if (thOnet > 0 || getPP1El('onetThai').value.trim() !== "") onetSubjects++;
            if (mathOnet > 0 || getPP1El('onetMath').value.trim() !== "") onetSubjects++;
            if (sciOnet > 0 || getPP1El('onetSci').value.trim() !== "") onetSubjects++;
            if (engOnet > 0 || getPP1El('onetEng').value.trim() !== "") onetSubjects++;
            
            if (onetSubjects > 0) {
                onetAvg = (thOnet + mathOnet + sciOnet + engOnet) / 4.0;
            }
            const onetPortion = onetAvg * 0.30;
            const combinedTotal = gpaxPortion + onetPortion;
            
            const el7030Gpax = getPP1El('prt7030Gpax');
            const el7030Onet = getPP1El('prt7030Onet');
            const el7030Total = getPP1El('prt7030Total');
            
            if (el7030Gpax) el7030Gpax.innerText = (gpaxVal > 0) ? gpaxPortion.toFixed(2) : '-';
            if (el7030Onet) el7030Onet.innerText = (onetSubjects > 0) ? onetPortion.toFixed(2) : '-';
            
            if (el7030Total) {
                if (gpaxVal > 0 && onetSubjects > 0) {
                    el7030Total.innerText = combinedTotal.toFixed(2);
                } else if (gpaxVal > 0) {
                    el7030Total.innerText = gpaxPortion.toFixed(2);
                } else if (onetSubjects > 0) {
                    el7030Total.innerText = onetPortion.toFixed(2);
                } else {
                    el7030Total.innerText = '-';
                }
            }

            // ไม่ต้องเซ็ต prtSumActResult ตรงนี้แล้ว ดึงจาก UI แทน
            
            // วาดข้อมูลกิจกรรมพัฒนาผู้เรียน 6 ปี
            const schoolYearInput = getSettings().schoolYear || '';
            const baseYear = parseInt(schoolYearInput) || 2569;
            const roomMatch = selectedStudentDetails.room ? selectedStudentDetails.room.match(/ป\.(\d+)/) : null;
            const currentLevel = roomMatch ? parseInt(roomMatch[1], 10) : 6;
            
            let admYear = null;
            if (selectedStudentDetails && selectedStudentDetails.dateOfEntry) {
                let m = selectedStudentDetails.dateOfEntry.match(/25\d{2}/);
                if (m) admYear = parseInt(m[0], 10);
            }
            const startYear = admYear ? admYear : (baseYear - (currentLevel - 1));


            
            for (let y = 1; y <= 6; y++) {
                const idx = y - 1;
                const d = actData[idx];
                const targetYear = startYear + (y - 1);
                
                const lbl = document.getElementById(`lblBackActYear${y}`);
                if (lbl) {
                    lbl.innerHTML = `<strong>ปีการศึกษา</strong> ${targetYear}`;
                }
                
                const valGuide = document.getElementById(`actValY${y}_1`);
                const valScout = document.getElementById(`actValY${y}_2`);
                const valClub = document.getElementById(`actValY${y}_3`);
                const valSocial = document.getElementById(`actValY${y}_4`);
                
                const hrGuide = document.getElementById(`actHrY${y}_1`);
                const hrScout = document.getElementById(`actHrY${y}_2`);
                const hrClub = document.getElementById(`actHrY${y}_3`);
                const hrSocial = document.getElementById(`actHrY${y}_4`);
                
                if (valGuide) valGuide.innerText = d.guideRes;
                if (valScout) valScout.innerText = d.scoutRes;
                if (valClub) valClub.innerText = d.clubRes;
                if (valSocial) valSocial.innerText = d.socialRes;
                
                if (hrGuide) hrGuide.innerText = d.guideHr || 40;
                if (hrScout) hrScout.innerText = d.scoutHr || 40;
                if (hrClub) hrClub.innerText = d.clubHr || 30;
                if (hrSocial) hrSocial.innerText = d.socialHr || 10;
            }
        }

        // ซิงค์ค่า O-NET ทันทีเวลาพิมพ์กรอก
        function syncOnetToPrint() {
            if (getPP1El('prtOnetThai')) getPP1El('prtOnetThai').innerText = getPP1El('onetThai').value || '-';
            if (getPP1El('prtOnetMath')) getPP1El('prtOnetMath').innerText = getPP1El('onetMath').value || '-';
            if (getPP1El('prtOnetSci')) getPP1El('prtOnetSci').innerText = getPP1El('onetSci').value || '-';
            if (getPP1El('prtOnetEng')) getPP1El('prtOnetEng').innerText = getPP1El('onetEng').value || '-';
            calculatePP1Metrics();
        }

        function parseThaiDateString(dateVal) {
            if (!dateVal) return null;
            if (dateVal instanceof Date) return dateVal;
            
            const str = dateVal.toString().trim();
            if (!str) return null;
            
            // ตรวจสอบฟอร์แมต DD/MM/YYYY หรือ DD/MM/YY
            const parts = str.split('/');
            if (parts.length === 3) {
                const d = parseInt(parts[0], 10);
                const m = parseInt(parts[1], 10) - 1; // month is 0-indexed
                let y = parseInt(parts[2], 10);
                if (y > 2400) y -= 543; // แปลง พ.ศ. เป็น ค.ศ.
                return new Date(y, m, d);
            }
            
            // ตรวจสอบฟอร์แมต ISO YYYY-MM-DD
            const isoParts = str.split('-');
            if (isoParts.length === 3 && isoParts[0].length === 4) {
                let y = parseInt(isoParts[0], 10);
                if (y > 2400) y -= 543;
                const m = parseInt(isoParts[1], 10) - 1;
                const d = parseInt(isoParts[2], 10);
                return new Date(y, m, d);
            }
            
            // ลองใช้ตัวแปลงปกติของ JavaScript
            let d = new Date(str);
            if (!isNaN(d.getTime())) {
                if (d.getFullYear() > 2400) {
                    d = new Date(d.getFullYear() - 543, d.getMonth(), d.getDate());
                }
                return d;
            }
            
            return null;
        }

        // ฟอร์แมตวันที่ไทยแบบง่าย เช่น 2026-07-01 หรือ 01/07/2569 -> 1 กรกฎาคม 2569
        function formatDateThaiSimple(dateStr) {
            const date = parseThaiDateString(dateStr);
            if (!date || isNaN(date.getTime())) return dateStr;
            const days = date.getDate();
            const thMonths = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
            const yearTH = date.getFullYear() + 543;
            return `${days} ${thMonths[date.getMonth()]} ${yearTH}`;
        }

        // ==========================================
        // ระบบอัปโหลดและควบคุมภาพสอบทาน (Overlay Calibration)
        // ==========================================

        ['', 'Junior', 'Senior'].forEach(suffix => {
            const scanUploadEl = document.getElementById('pp1ScanUpload' + suffix);
            if (scanUploadEl) {
                scanUploadEl.addEventListener('change', (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const imgBase64 = event.target.result;
                        const activeTabEl = document.querySelector(getPP1Selector('.pp1-tab-btn.active'));
                        const activeTabId = activeTabEl ? activeTabEl.id : '';
                        
                        if (activeTabId.includes('back')) {
                            backImageOverlayBase64 = imgBase64;
                            const el = getPP1El('pp1OverlayBack');
                            if (el) el.style.backgroundImage = `url(${imgBase64})`;
                            const chk = getPP1El('pp1ChkOverlay');
                            if (chk && chk.checked && el) {
                                el.style.display = 'block';
                            }
                        } else if (activeTabId.includes('front')) {
                            frontImageOverlayBase64 = imgBase64;
                            const el = getPP1El('pp1OverlayFront');
                            if (el) el.style.backgroundImage = `url(${imgBase64})`;
                            const chk = getPP1El('pp1ChkOverlay');
                            if (chk && chk.checked && el) {
                                el.style.display = 'block';
                            }
                        } else {
                            frontImageOverlayBase64 = imgBase64;
                            const el = getPP1El('pp1OverlayFront');
                            if (el) el.style.backgroundImage = `url(${imgBase64})`;
                            showModal("บันทึกภาพซ้อนทับแล้ว", "ระบบบันทึกรูปภาพไว้สำหรับพรีวิว ปพ.1 (ด้านหน้า) แล้วครับ หากต้องการตั้งฉากหลังหน้าหลัง ให้คลิกไปที่แท็บ พรีวิวหน้าพิมพ์ (หลัง) แล้วคลิกเลือกรูปสแกนหน้าหลังอีกครั้งครับ");
                        }
                    };
                    reader.readAsDataURL(file);
                });
            }

            const chkOverlayEl = document.getElementById('pp1ChkOverlay' + suffix);
            if (chkOverlayEl) {
                chkOverlayEl.addEventListener('change', (e) => {
                    const show = e.target.checked;
                    const overlayFront = getPP1El('pp1OverlayFront');
                    const overlayBack = getPP1El('pp1OverlayBack');
                    
                    if (show) {
                        if (frontImageOverlayBase64 && overlayFront) overlayFront.style.display = 'block';
                        if (backImageOverlayBase64 && overlayBack) overlayBack.style.display = 'block';
                    } else {
                        if (overlayFront) overlayFront.style.display = 'none';
                        if (overlayBack) overlayBack.style.display = 'none';
                    }
                });
            }

            const rangeOpacityEl = document.getElementById('pp1RangeOpacity' + suffix);
            if (rangeOpacityEl) {
                rangeOpacityEl.addEventListener('input', (e) => {
                    const val = e.target.value;
                    const lbl = getPP1El('pp1LblOpacity');
                    if (lbl) lbl.innerText = val;
                    
                    const opacityVal = val / 100.0;
                    const overlayFront = getPP1El('pp1OverlayFront');
                    const overlayBack = getPP1El('pp1OverlayBack');
                    if (overlayFront) overlayFront.style.opacity = opacityVal;
                    if (overlayBack) overlayBack.style.opacity = opacityVal;
                });
            }

            const zoomFrontEl = document.getElementById('pp1ZoomFront' + suffix);
            if (zoomFrontEl) {
                zoomFrontEl.addEventListener('input', (e) => {
                    const val = e.target.value;
                    const lbl = getPP1El('lblZoomFront');
                    if (lbl) lbl.innerText = val + '%';
                    const page = getPP1El('pp1PageFront');
                    if (page) {
                        page.style.transform = `scale(${val / 100.0})`;
                        page.style.transformOrigin = 'top center';
                        page.style.zoom = `${val / 100.0}`;
                    }
                });
            }

            const zoomBackEl = document.getElementById('pp1ZoomBack' + suffix);
            if (zoomBackEl) {
                zoomBackEl.addEventListener('input', (e) => {
                    const val = e.target.value;
                    const lbl = getPP1El('lblZoomBack');
                    if (lbl) lbl.innerText = val + '%';
                    const page = getPP1El('pp1PageBack');
                    if (page) {
                        page.style.transform = `scale(${val / 100.0})`;
                        page.style.transformOrigin = 'top center';
                        page.style.zoom = `${val / 100.0}`;
                    }
                });
            }
        });

        // ระบบสั่งพิมพ์ (Print Triggering)
        // ==========================================

        // ฟังก์ชันบันทึกหลักสูตรนักเรียนย้ายโรงเรียน
        function handlePP1SaveTransfer() {
            if (!selectedStudentDetails || !selectedStudentDetails.id) {
                showModal("แจ้งเตือน", "กรุณาเลือกนักเรียนก่อนครับ");
                return;
            }
            
            const customData = [];
            let customCount = 0;
            let skippedCount = 0;
            const maxYears = (window.currentPP1Level === 'junior' || window.currentPP1Level === 'senior') ? 3 : 6;
            
            for (let y = 1; y <= maxYears; y++) {
                const tableEl = document.querySelector(getPP1Selector(`#tblYear${y}Editor`));
                if (!tableEl) continue;
                const card = tableEl.parentElement;
                if (card && card.dataset.isCustom === "true") {
                    customCount++;
                    const gradeName = currentGradeBand.longNames[y - 1];
                    const rows = document.querySelectorAll(getPP1Selector(`#tblYear${y}Editor tbody tr`));
                    let sortOrder = 1;
                    rows.forEach(row => {
                        const codeEl = row.querySelector('.subj-code');
                        const nameEl = row.querySelector('.subj-name');
                        const hoursEl = row.querySelector('.subj-hours');
                        
                        if (!codeEl || !nameEl || !hoursEl) return;
                        
                        const code = codeEl.value.trim();
                        const name = nameEl.value.trim();
                        const hours = hoursEl.value.trim();
                        
                        if (code || name) {
                            const cat = row.getAttribute('data-cat') || 'พื้นฐาน';
                            customData.push({
                                gradeLevel: gradeName,
                                category: cat,
                                subjectCodeS1: code,
                                subjectNameS1: name,
                                periodsS1: parseFloat(hours) || 0,
                                sortOrder: sortOrder++
                            });
                        } else {
                            skippedCount++;
                        }
                    });
                }
            }
            
            if (customCount === 0) {
                showModal("ไม่สามารถบันทึกได้", "<b>สาเหตุ:</b> ยังไม่มีปีการศึกษาไหนถูกทำเครื่องหมายว่าเป็นวิชาโรงเรียนเดิมครับ<br><br><b>วิธีแก้ไข:</b> หากต้องการบันทึกวิชาย้ายโรงเรียน คุณครูต้องกดปุ่ม <b>[ล้างวิชา]</b> ที่หัวตารางของปีนั้นๆ ก่อนครับ");
                return;
            }
            
            if (customData.length === 0 && skippedCount > 0) {
                showModal("ไม่สามารถบันทึกได้", "<b>สาเหตุ:</b> คุณครูกดล้างวิชาไว้ แต่ยังไม่ได้กรอก 'รหัสวิชา' หรือ 'ชื่อวิชา' เลยแม้แต่แถวเดียวครับ (ระบบตัดแถวว่างทิ้งทั้งหมด)<br><br><b>วิธีแก้ไข:</b> โปรดระบุรหัสวิชาหรือชื่อวิชาอย่างน้อย 1 ช่องในแถวที่ต้องการบันทึกครับ");
                return;
            }
            
            showLoading(true, "กำลังบันทึกข้อมูลหลักสูตรย้ายโรงเรียน...");
            google.script.run
                .withSuccessHandler((result) => {
                    showLoading(false);
                    if (result && result.status === 'success') {
                        let msg = "บันทึกวิชาย้ายโรงเรียนสำหรับนักเรียนคนนี้เรียบร้อยแล้วครับ!<br>(บันทึกเฉพาะ " + customCount + " ปีการศึกษา, จำนวนทั้งหมด " + customData.length + " วิชา)";
                        if (skippedCount > 0) {
                            msg += "<br><br><span style='color:red;'><b>หมายเหตุ:</b> มี " + skippedCount + " แถวที่ถูกละเว้นไม่ได้บันทึก เนื่องจากไม่ได้ระบุรหัสวิชาหรือชื่อวิชาครับ</span>";
                        }
                        showModal("สำเร็จ", msg);
                    } else {
                        showModal("ไม่สามารถบันทึกได้ (เซิร์ฟเวอร์ปฏิเสธ)", "<b>สาเหตุจากระบบ:</b> " + (result ? result.message : "Unknown error"));
                    }
                })
                .withFailureHandler((err) => {
                    showLoading(false);
                    let cause = err.message;
                    if (cause.includes("Script function not found")) {
                        cause += "<br><br><span style='color:red;'><b>สาเหตุหลัก:</b> คุณครูอาจจะยังไม่ได้อัปเดตโค้ด Code.txt หรือลืมกด Deploy (การทำให้ใช้งานได้) ครับ ทำให้ระบบบนเว็บยังเป็นเวอร์ชันเก่าอยู่</span><br><br><b>วิธีแก้ไข:</b> ก๊อปปี้โค้ดใน Code.txt ไปวางใน ระบบฐานข้อมูลกลาง แล้วกด Deploy ใหม่อีกครั้งครับ";
                    }
                    showModal("ไม่สามารถบันทึกได้ (ข้อผิดพลาดของระบบ)", "<b>รายละเอียด:</b> " + cause);
                })
                .saveTransferCurriculum(selectedStudentDetails.id, customData);
        }

        ['btnPP1SaveTransfer', 'btnPP1SaveTransferJunior', 'btnPP1SaveTransferSenior'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', handlePP1SaveTransfer);
        });

    
        // ฟังก์ชันช่วยแสดง Modal แจ้งเตือนแบบครอบจักรวาล (รองรับ HTML)
        function showModal(title, message) {
            const infoModal = document.getElementById('infoModal');
            const infoModalTitle = document.getElementById('infoModalTitle');
            const infoModalBody = document.getElementById('infoModalBody');
            
            if (infoModal && infoModalTitle && infoModalBody) {
                infoModalTitle.innerHTML = `<i class="fa-solid fa-circle-info" style="color: var(--accent-color);"></i> ${title}`;
                infoModalBody.innerHTML = message;
                infoModal.style.display = 'flex';
                
                // ตรวจสอบว่ามีปุ่มปิดหรือไม่ ถ้ายังไม่มี event listener ให้ใส่เพิ่ม
                const closeBtn = document.getElementById('closeInfoModalBtn');
                if (closeBtn && !closeBtn.dataset.hasGlobalListener) {
                    closeBtn.addEventListener('click', () => {
                        infoModal.style.display = 'none';
                    });
                    closeBtn.dataset.hasGlobalListener = "true";
                }
            } else {
                // Fallback ถ้าไม่มี Modal ใน DOM
                const plainTextMsg = message.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
                alert(title + "\n\n" + plainTextMsg);
            }
        }

        function printPP5Report() {
            window.print();
        }

        // ข้อมูล heights เดิม สำหรับ restore หลังพิมพ์ PP1 หน้าหลัง
        const _pp1BackOrigHeights = {};

        function _pp1BackShrink() {
            // ย่อเฉพาะตอนพิมพ์ PP1 ด้านหลัง เพื่อให้อยู่ใน A4 (264mm content area)
            const shrinkMap = [
                { sel: '.prt-criteria-box',    prop: 'height', val: '44mm' },
                { sel: '.prt-onet-table',      prop: 'height', val: '29mm' },
                { sel: '.prt-proportion-table',prop: 'height', val: '22mm' },
                { sel: '.prt-graduation-box',  prop: 'height', val: '23mm' },
            ];
            shrinkMap.forEach(({ sel, prop, val }) => {
                document.querySelectorAll(sel).forEach((el, i) => {
                    const key = sel + '_' + i;
                    _pp1BackOrigHeights[key] = el.style[prop];
                    el.style.setProperty(prop, val, 'important');
                });
            });
        }

        function _pp1BackRestore() {
            const shrinkMap = [
                { sel: '.prt-criteria-box',    prop: 'height' },
                { sel: '.prt-onet-table',      prop: 'height' },
                { sel: '.prt-proportion-table',prop: 'height' },
                { sel: '.prt-graduation-box',  prop: 'height' },
            ];
            shrinkMap.forEach(({ sel, prop }) => {
                document.querySelectorAll(sel).forEach((el, i) => {
                    const key = sel + '_' + i;
                    el.style.removeProperty(prop);
                    if (_pp1BackOrigHeights[key]) el.style[prop] = _pp1BackOrigHeights[key];
                });
            });
        }

        window.addEventListener('beforeprint', () => {
            const reportSection = document.getElementById('report-section');
            if (reportSection && reportSection.style.display === 'block') {
                document.body.classList.add('pp5-print-mode');
                let style = document.getElementById('pp5-page-style');
                if (!style) {
                    style = document.createElement('style');
                    style.id = 'pp5-page-style';
                    style.innerHTML = '@media print { @page { size: A4 landscape; margin: 0; } }';
                    document.head.appendChild(style);
                }
            } else {
                // PP1 back page print — shrink heights to fit A4
                _pp1BackShrink();
            }
        });
        
        window.addEventListener('afterprint', () => {
            document.body.classList.remove('pp5-print-mode');
            const style = document.getElementById('pp5-page-style');
            if (style) style.remove();
            // Restore PP1 back page heights
            _pp1BackRestore();
        });
        //  PP1 มัธยมต้น — Wrapper + Event Listeners (Clone จาก Primary)
        function logPP1DebugJunior(msg) { console.log('[PP1 มัธยมต้น]', msg); }


        

        document.getElementById('pp1JuniorBackToSelectBtn').addEventListener('click', () => {
            document.getElementById('pp1-junior-setup-section').style.display = 'none';
            document.getElementById('pp1-section').style.display = 'block';
        });
        document.getElementById('pp1GradeBackToSetupBtnJunior').addEventListener('click', () => {
            document.getElementById('pp1-junior-grade-section').style.display = 'none';
            document.getElementById('pp1-junior-setup-section').style.display = 'block';
        });
        document.getElementById('pp1JuniorRoomSelect').addEventListener('change', (e) => {
            const room = e.target.value;
            const studentSelect = document.getElementById('pp1JuniorStudentSelect');
            studentSelect.innerHTML = '<option value="">-- กรุณาเลือกนักเรียน --</option>';
            if (!room) return;
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(students => {
                        (students||[]).forEach(s => { const o=document.createElement('option'); o.value=s.id; o.textContent=s.name; studentSelect.appendChild(o); });
                    }).withFailureHandler(function(e) { alert("Load Students Error: " + e.message); }).getStudentsByRoom(room);
            }
        });
        document.getElementById('pp1JuniorOpenGradePanelBtn').addEventListener('click', () => {
            const studentId = document.getElementById('pp1JuniorStudentSelect').value;
            const room      = document.getElementById('pp1JuniorRoomSelect').value;
            if (!studentId || !room) { showModal('กรุณาเลือกข้อมูล','กรุณาเลือกห้องเรียนและนักเรียนให้ครบถ้วน'); return; }
            showLoading(true);
            currentGradeBand = {
                band: 'M1_M3',
                longNames: ["มัธยมศึกษาปีที่ 1", "มัธยมศึกษาปีที่ 2", "มัธยมศึกษาปีที่ 3"],
                shortNames: ["ม.1", "ม.2", "ม.3"]
            };
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(si => { 
                        loadAndOpenJunior(si || createDefaultStudentProfile(studentId, room)); 
                    })
                    .withFailureHandler(() => { loadAndOpenJunior(createDefaultStudentProfile(studentId, room)); })
                    .getStudentFullDetails(studentId);
            } else { loadAndOpenJunior(createDefaultStudentProfile(studentId, room)); }
        });
        function loadAndOpenJunior(studentInfo) { selectedStudentDetails = studentInfo; renderPP1GradePanel('junior'); showLoading(false); }

        //  PP1 มัธยมปลาย — Wrapper + Event Listeners (Clone จาก Primary)
        function logPP1DebugSenior(msg) { console.log('[PP1 มัธยมปลาย]', msg); }


        

        document.getElementById('pp1SeniorBackToSelectBtn').addEventListener('click', () => {
            document.getElementById('pp1-senior-setup-section').style.display = 'none';
            document.getElementById('pp1-section').style.display = 'block';
        });
        document.getElementById('pp1GradeBackToSetupBtnSenior').addEventListener('click', () => {
            document.getElementById('pp1-senior-grade-section').style.display = 'none';
            document.getElementById('pp1-senior-setup-section').style.display = 'block';
        });
        document.getElementById('pp1SeniorRoomSelect').addEventListener('change', (e) => {
            const room = e.target.value;
            const studentSelect = document.getElementById('pp1SeniorStudentSelect');
            studentSelect.innerHTML = '<option value="">-- กรุณาเลือกนักเรียน --</option>';
            if (!room) return;
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(students => {
                        (students||[]).forEach(s => { const o=document.createElement('option'); o.value=s.id; o.textContent=s.name; studentSelect.appendChild(o); });
                    }).withFailureHandler(function(e) { alert("Load Students Error: " + e.message); }).getStudentsByRoom(room);
            }
        });
        document.getElementById('pp1SeniorOpenGradePanelBtn').addEventListener('click', () => {
            const studentId = document.getElementById('pp1SeniorStudentSelect').value;
            const room      = document.getElementById('pp1SeniorRoomSelect').value;
            if (!studentId || !room) { showModal('กรุณาเลือกข้อมูล','กรุณาเลือกห้องเรียนและนักเรียนให้ครบถ้วน'); return; }
            showLoading(true);
            currentGradeBand = {
                band: 'M4_M6',
                longNames: ["มัธยมศึกษาปีที่ 4", "มัธยมศึกษาปีที่ 5", "มัธยมศึกษาปีที่ 6"],
                shortNames: ["ม.4", "ม.5", "ม.6"]
            };
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                google.script.run
                    .withSuccessHandler(si => { loadAndOpenSenior(si||createDefaultStudentProfile(studentId,room)); })
                    .withFailureHandler(()  => { loadAndOpenSenior(createDefaultStudentProfile(studentId,room)); })
                    .getStudentFullDetails(studentId);
            } else { loadAndOpenSenior(createDefaultStudentProfile(studentId,room)); }
        });
        function loadAndOpenSenior(studentInfo) { selectedStudentDetails = studentInfo; renderPP1GradePanel('senior'); showLoading(false); }

    
        function savePP1SummaryData() {
            if (!selectedStudentDetails || !selectedStudentDetails.id) {
                alert('ข้อผิดพลาด: ไม่พบข้อมูลนักเรียน');
                return;
            }
            const studentId = selectedStudentDetails.id;
            const data = {
                finalSumCore: getPP1El('finalSumCore') ? getPP1El('finalSumCore').value : '',
                finalSumRead: getPP1El('finalSumRead') ? getPP1El('finalSumRead').value : '',
                finalSumChar: getPP1El('finalSumChar') ? getPP1El('finalSumChar').value : '',
                finalSumAct: getPP1El('finalSumAct') ? getPP1El('finalSumAct').value : '',
                sumGraduationDate: getPP1El('sumGraduationDate') ? getPP1El('sumGraduationDate').value : '',
                sumExitDate: getPP1El('sumExitDate') ? getPP1El('sumExitDate').value : '',
                sumExitReason: getPP1El('sumExitReason') ? getPP1El('sumExitReason').value : '',
                onetThai: getPP1El('onetThai') ? getPP1El('onetThai').value : '',
                onetMath: getPP1El('onetMath') ? getPP1El('onetMath').value : '',
                onetSci: getPP1El('onetSci') ? getPP1El('onetSci').value : '',
                onetEng: getPP1El('onetEng') ? getPP1El('onetEng').value : ''
            };
            
            // Also save reading/characteristics for years 1-6
            for (let y = 1; y <= 6; y++) {
                const readEl = getPP1El('sumReadY' + y);
                if (readEl) data['sumReadY' + y] = readEl.value;
                const charEl = getPP1El('sumCharY' + y);
                if (charEl) data['sumCharY' + y] = charEl.value;
            }

            
            google.script.run.withSuccessHandler(function(response) {
                if (response && response.status === 'success') {
                    // Saved successfully
                }
            }).savePP1SummaryData_backend(studentId, data);
            
            alert('บันทึกข้อมูลสรุปผลของนักเรียนเรียบร้อยแล้ว');
        }
        
        function loadPP1SummaryData() {
            if (!selectedStudentDetails || !selectedStudentDetails.id) return;
            const studentId = selectedStudentDetails.id;
            
            google.script.run.withSuccessHandler(function(response) {
                if (response && response.status === 'success' && response.data) {
                    try {
                        const data = response.data;
                        const fields = ['finalSumCore', 'finalSumRead', 'finalSumChar', 'finalSumAct', 'sumGraduationDate', 'sumExitDate', 'sumExitReason', 'onetThai', 'onetMath', 'onetSci', 'onetEng'];
                        fields.forEach(field => {
                            const el = getPP1El(field);
                            if (data[field] !== undefined && el) {
                                let val = data[field];
                                // Auto-migrate old default reason
                                if (field === 'sumExitReason' && val === 'สำเร็จการศึกษาตามหลักสูตร') {
                                    val = (window.currentPP1Level === 'primary') ? 'จบการศึกษาระดับประถมศึกษา' : 'จบการศึกษาภาคบังคับ';
                                }
                                el.value = val;
                            }
                        });
                        for (let y = 1; y <= 6; y++) {
                            if (data['sumReadY' + y] !== undefined && getPP1El('sumReadY' + y)) getPP1El('sumReadY' + y).value = data['sumReadY' + y];
                            if (data['sumCharY' + y] !== undefined && getPP1El('sumCharY' + y)) getPP1El('sumCharY' + y).value = data['sumCharY' + y];
                        }
                    } catch(e) {
                        console.error('Error loading saved summary data', e);
                    }
                }
                if (typeof syncBackSummaryToPrint === 'function') syncBackSummaryToPrint();
                if (typeof syncOnetToPrint === 'function') syncOnetToPrint();
            }).loadPP1SummaryData_backend(studentId);
        }

        // === เปิดหน้าหลัง ปพ.1 เป็น PDF ใน Tab ใหม่ ===
        function openPP1BackAsPDF(level) {
            const pageId = level === 'Junior' ? 'pp1PageBackJunior' : (level === 'Senior' ? 'pp1PageBackSenior' : 'pp1PageBack');
            const title = 'ปพ.1 ' + (level === 'Junior' ? 'มัธยมต้น' : (level === 'Senior' ? 'มัธยมปลาย' : 'ประถม')) + ' ด้านหลัง';
            openPP1AsPDF(pageId, title);
        }
        
        function openPP1AsPDF(pageId, title) {
            // ตั้งค่า level ให้ถูกต้องก่อน sync ข้อมูล
            if (pageId.includes('Senior')) {
                window.currentPP1Level = 'senior';
            } else if (pageId.includes('Junior')) {
                window.currentPP1Level = 'junior';
            } else {
                window.currentPP1Level = 'primary';
            }
            syncDataToPrintPreview();
            
            const originalEl = document.getElementById(pageId);
            if (!originalEl) { alert('ไม่พบ element: ' + pageId); return; }

            const isFront = pageId.includes('Front');

            const clone = originalEl.cloneNode(true);
            const origInputs = originalEl.querySelectorAll('input, textarea, select');
            const cloneInputs = clone.querySelectorAll('input, textarea, select');
            for (let i = 0; i < origInputs.length; i++) {
                if (cloneInputs[i].type === 'checkbox' || cloneInputs[i].type === 'radio') {
                    if (origInputs[i].checked) cloneInputs[i].setAttribute('checked', 'checked');
                } else {
                    cloneInputs[i].setAttribute('value', origInputs[i].value);
                    cloneInputs[i].value = origInputs[i].value;
                }
            }

            clone.style.transform = 'none';
            clone.style.zoom = '1';

            const overlay = clone.querySelector('.pp1-scan-overlay');
            if (overlay) overlay.style.display = 'none';

            // ไม่แตะ wrapper inline style ใน clone
            // layout จะถูกต้องบนหน้าจอ (display:flex, padding, width ครบ)
            // print: ใช้ JS beforeprint override ผ่าน setProperty() แทน

            // เก็บเฉพาะ font link จาก parent (ไม่ copy style sheets ทั้งหมดเพื่อป้องกัน @page conflict)
            const fontLinks = Array.from(document.querySelectorAll('link[rel="preconnect"], link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]'))
                                   .map(el => el.outerHTML).join('\n');

            // เก็บเฉพาะ CSS ของ pp1 elements จาก stylesheet (ไม่รวม @page rules)
            const pp1CssRules = Array.from(document.styleSheets)
                .filter(ss => { try { return ss.cssRules; } catch(e) { return false; } })
                .flatMap(ss => Array.from(ss.cssRules))
                .filter(rule => !(rule.cssText.startsWith('@page')))
                .map(rule => rule.cssText)
                .join('\n');
            const inlineStyles = Array.from(document.querySelectorAll('style'))
                .map(s => s.innerHTML.replace(/@page\s*\{[^\}]*\}/gi, ''))
                .join('\n');

            const printHtml = `<!DOCTYPE html>
<html>
<head>
    <title>PDF - ${title || 'ปพ.1'}</title>
    ${fontLinks}
    <style>
${inlineStyles}
    </style>
    <style>
        /* ===== PDF VIEWER OVERRIDE ===== */
        @page {
            size: A4 portrait;
            margin: 0;
        }

        html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #525659;
        }

        .app-layout, .main-wrapper, .sidebar, .header,
        .content-area, .page-header, .tab-nav {
            display: none !important;
        }

        #pdf-viewer-container {
            display: flex;
            justify-content: center;
            padding: 30px;
            min-height: 100vh;
        }

        .pp1-page-a4 {
            background: white !important;
            box-shadow: 0 0 15px rgba(0,0,0,0.5) !important;
            margin: 0 !important;
            transform: none !important;
            zoom: 1 !important;
            width: 210mm !important;
            height: 297mm !important;
            min-width: 210mm !important;
            min-height: 297mm !important;
            position: relative !important;
            overflow: hidden !important;
        }

        @media print {
            html, body {
                background: white !important;
                margin: 0 !important;
                padding: 0 !important;
            }
            body > * { display: none !important; }
            body > #pdf-viewer-container {
                display: block !important;
                padding: 0 !important;
                margin: 0 !important;
            }
            #pdf-viewer-container > * { display: block !important; }

            .pp1-page-a4 {
                box-shadow: none !important;
                width: 210mm !important;
                height: 297mm !important;
                min-width: unset !important;
                min-height: unset !important;
                overflow: hidden !important;
                margin: 0 !important;
                padding: 0 !important;
            }
        }
    </style>
</head>
<body>
    <div id="pdf-viewer-container">
        ${clone.outerHTML}
    </div>
    <scr` + `ipt>
        // บังคับให้เบราว์เซอร์ดาวน์โหลดฟอนต์ Sarabun ครบทุกน้ำหนักเพื่อความคมชัดและสระไม่เพี้ยน
        if (document.fonts && typeof document.fonts.load === 'function') {
            Promise.all([
                document.fonts.load('300 12px Sarabun'),
                document.fonts.load('400 12px Sarabun'),
                document.fonts.load('500 12px Sarabun'),
                document.fonts.load('600 12px Sarabun'),
                document.fonts.load('700 12px Sarabun'),
                document.fonts.load('800 12px Sarabun')
            ]).then(function() {
                // รอหน้าต่างเรนเดอร์ฟอนต์เสร็จสมบูรณ์
                setTimeout(function() { window.print(); }, 1000);
            }).catch(function() {
                setTimeout(function() { window.print(); }, 1200);
            });
        } else {
            setTimeout(function() { window.print(); }, 1500);
        }
    <\/script>
</body>
</html>`;

            const printWindow = window.open('', '_blank');
            if (printWindow) {
                printWindow.document.open();
                printWindow.document.write(printHtml);
                printWindow.document.close();
            } else {
                alert('กรุณาอนุญาต Pop-ups เพื่อเปิด PDF Viewer');
            }
        }

        function populatePP5AcadRooms() {
            google.script.run.withSuccessHandler(rooms => {
                const sel = document.getElementById('pp5AcadRoomSelect');
                sel.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
                rooms.forEach(r => sel.innerHTML += `<option value="${r}">${r}</option>`);
            }).getRoomsList();
        }
        
        function fetchPP5AcademicSubjects() {
            const room = document.getElementById('pp5AcadRoomSelect').value;
            const term = document.getElementById('pp5AcadTermSelect').value;
            const subjSel = document.getElementById('pp5AcadSubjectSelect');
            const genBtn = document.getElementById('pp5AcadGenerateBtn');
            
            if(!room || !term) {
                subjSel.disabled = true;
                genBtn.disabled = true;
                return;
            }
            
            subjSel.innerHTML = '<option value="">กำลังโหลดวิชาจากหลักสูตร...</option>';
            subjSel.disabled = true;
            genBtn.disabled = true;
            
            google.script.run.withSuccessHandler(subjects => {
                subjSel.innerHTML = '<option value="">-- เลือกรายวิชาหลักสูตร --</option>';
                if(subjects && subjects.length > 0) {
                    subjects.forEach(s => {
                        const code = typeof s === 'object' ? s.code : s;
                        const label = typeof s === 'object' ? s.label : s;
                        const cat = typeof s === 'object' ? (s.category || 'พื้นฐาน') : '';
                        subjSel.innerHTML += `<option value="${code}" data-cat="${cat}">${label}</option>`;
                    });
                    subjSel.disabled = false;
                    subjSel.onchange = function() {
                        genBtn.disabled = !this.value;
                        const selectedOpt = this.options[this.selectedIndex];
                        if (selectedOpt && selectedOpt.dataset && selectedOpt.dataset.cat) {
                            const cat = selectedOpt.dataset.cat;
                            const typeSel = document.getElementById('pp5AcadTypeSelect');
                            if (typeSel) {
                                typeSel.value = cat.includes('เพิ่มเติม') ? 'additional' : 'basic';
                            }
                        }
                    };
                } else {
                    subjSel.innerHTML = '<option value="">ไม่พบรายวิชาหลักสูตรในระดับชั้นนี้</option>';
                }
            }).getPP5AcademicSubjects(room, term);
        }
        
        function generatePP5AcademicReport() {
            const room = document.getElementById('pp5AcadRoomSelect').value;
            const term = document.getElementById('pp5AcadTermSelect').value;
            const subject = document.getElementById('pp5AcadSubjectSelect').value;
            const pType = document.getElementById('pp5AcadTypeSelect').value;
            const btn = document.getElementById('pp5AcadGenerateBtn');
            
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังดึงข้อมูล...';
            btn.disabled = true;
            
            google.script.run.withSuccessHandler(data => {
                btn.innerHTML = '<i class="fa-solid fa-print"></i> ดึงข้อมูลและดูรายงาน ปพ.5';
                btn.disabled = false;
                renderPP5Academic(data, room, term, subject, pType);
            }).withFailureHandler(err => {
                alert('Error: ' + err.message);
                btn.innerHTML = '<i class="fa-solid fa-print"></i> ดึงข้อมูลและดูรายงาน ปพ.5';
                btn.disabled = false;
            }).getPP5AcademicData(room, term, subject);
        }

        let pp5RealtimeTimer = null;
        let activePP5Params = null;

        function stopPP5Realtime() {
            if (pp5RealtimeTimer) {
                clearInterval(pp5RealtimeTimer);
                pp5RealtimeTimer = null;
            }
            activePP5Params = null;
        }

        function resetPP5AcademicToSetup() {
            stopPP5Realtime();
            document.getElementById('pp5-academic-setup-section').style.display = 'block';
            document.getElementById('pp5-academic-report-section').style.display = 'none';
        }

        function refreshPP5Realtime(isSilent = false) {
            const repSection = document.getElementById('pp5-academic-report-section');
            if (!activePP5Params || !repSection || repSection.style.display === 'none') return;
            const { room, term, subject, pType } = activePP5Params;
            const liveBadge = document.getElementById('pp5LiveBadge');
            if (liveBadge && !isSilent) {
                liveBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังซิงค์ข้อมูล Realtime...';
            }

            google.script.run.withSuccessHandler(data => {
                const currentRep = document.getElementById('pp5-academic-report-section');
                if (!activePP5Params || !currentRep || currentRep.style.display === 'none') return;
                if (liveBadge) {
                    const now = new Date();
                    const timeStr = now.toLocaleTimeString('th-TH');
                    liveBadge.innerHTML = `<i class="fa-solid fa-circle-dot" style="color:#10b981;"></i> <strong>Realtime Live Sync</strong> (อัปเดตล่าสุด ${timeStr})`;
                }
                renderPP5Academic(data, room, term, subject, pType, true);
            }).withFailureHandler(err => {
                if (liveBadge && !isSilent) {
                    liveBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:#ef4444;"></i> ข้อผิดพลาดซิงค์ Realtime`;
                }
            }).getPP5AcademicData(room, term, subject);
        }

        if (!window.pp5FocusListenerAdded) {
            window.pp5FocusListenerAdded = true;
            window.addEventListener('focus', () => {
                if (activePP5Params && document.getElementById('pp5-academic-report-section').style.display !== 'none') {
                    refreshPP5Realtime(false);
                }
            });
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && activePP5Params && document.getElementById('pp5-academic-report-section').style.display !== 'none') {
                    refreshPP5Realtime(false);
                }
            });
        }

        function renderPP5Academic(res, room, term, subject, pType, isRealtimeUpdate = false) {
            const pp5RepEl = document.getElementById('pp5-academic-report-section');
            if (isRealtimeUpdate && (!pp5RepEl || pp5RepEl.style.display === 'none')) return;
            document.getElementById('pp5-academic-setup-section').style.display = 'none';
            pp5RepEl.style.display = 'block';

            activePP5Params = { room, term, subject, pType };

            if (!isRealtimeUpdate) {
                if (pp5RealtimeTimer) clearInterval(pp5RealtimeTimer);
                pp5RealtimeTimer = setInterval(() => { if (!document.hidden) refreshPP5Realtime(true); }, 45000);
            }

            const area = document.getElementById('pp5-academic-print-area');

            if (!res || res.status === 'error') {
                area.innerHTML = `<p style="color:red;padding:20px;">เกิดข้อผิดพลาด: ${res ? res.message : 'ไม่ทราบ'}</p>`;
                return;
            }

            const students    = res.students || [];
            const subjectName = res.subjectName || subject;
            const teacherName = res.teacherName || '';
            const termNo      = res.termNo || term.split('/')[0];
            const year        = res.year  || term.split('/')[1];
            const scoreMax    = pType === 'basic' ? [60, 20, 20] : [70, 15, 15];
            const SCHOOL_NAME = 'โรงเรียนสีตบุตรบำรุง';
            const LOGO_URL    = '../../assets/school-logo.png';

            // ── ฟังก์ชันช่วย ──────────────────────────────────────────
            const fmt = v => (v === '' || v === null || v === undefined) ? '-' : v;

            // ── สถิติระดับผลการเรียน ──────────────────────────────────
            const grades = [4, 3.5, 3, 2.5, 2, 1.5, 1, 0, 'ร', 'มส', 'มก', 'ผ', 'มผ', 'อื่นๆ'];
            const gCount = {};
            grades.forEach(g => gCount[g] = 0);
            const total = students.length;

            const normalizeGradeKey = (val) => {
                if (val === '' || val === null || val === undefined) return null;
                let str = val.toString().trim();
                let num = parseFloat(str);
                if (!isNaN(num)) {
                    if (num >= 4) return 4;
                    if (num >= 3.5) return 3.5;
                    if (num >= 3) return 3;
                    if (num >= 2.5) return 2.5;
                    if (num >= 2) return 2;
                    if (num >= 1.5) return 1.5;
                    if (num >= 1) return 1;
                    return 0;
                }
                if (str === 'ร' || str.includes('ร')) return 'ร';
                if (str === 'มส' || str.includes('มส')) return 'มส';
                if (str === 'มก' || str.includes('มก')) return 'มก';
                if (str === 'ผ' || str === 'ผ่าน' || str.includes('ผ่าน')) return 'ผ';
                if (str === 'มผ' || str === 'ไม่ผ่าน' || str.includes('ไม่ผ่าน')) return 'มผ';
                return 'อื่นๆ';
            };

            students.forEach(s => {
                const key = normalizeGradeKey(s.grade);
                if (key !== null && gCount[key] !== undefined) {
                    gCount[key]++;
                }
            });
            const pct = g => total > 0 && gCount[g] > 0
                ? (gCount[g] / total * 100).toFixed(2)
                : '-';
            const cnt = g => gCount[g] > 0 ? gCount[g] : '-';

            // ── สถิติผลประเมิน 3 ด้าน ─────────────────────────────────
            const formatEval = (val) => {
                if (!val && val !== 0 && val !== '0') return '';
                let v = val.toString().trim();
                try {
                    if (v.startsWith('{') || v.includes('summary') || typeof val === 'object') {
                        let parsed = typeof val === 'object' ? val : JSON.parse(v);
                        if (parsed && parsed.summary !== undefined) v = parsed.summary.toString();
                        else if (parsed && parsed.grade !== undefined) v = parsed.grade.toString();
                        else if (parsed && parsed.score !== undefined) v = parsed.score.toString();
                    }
                } catch(e) {}
                if (v === '3' || v === '3.0' || v === 'ดีเยี่ยม') return 'ดีเยี่ยม';
                if (v === '2' || v === '2.0' || v === 'ดี') return 'ดี';
                if (v === '1' || v === '1.0' || v === 'ผ่าน') return 'ผ่าน';
                if (v === '0' || v === '0.0' || v === 'ไม่ผ่าน') return 'ไม่ผ่าน';
                if (v === '[object Object]') return '';
                return v;
            };

            const evalStat = (field) => {
                let d = { ex: 0, good: 0, pass: 0, fail: 0 };
                students.forEach(s => {
                    const v = formatEval(s[field]);
                    if (v === 'ดีเยี่ยม' || v === '3') d.ex++;
                    else if (v === 'ดี' || v === '2') d.good++;
                    else if (v === 'ผ่าน' || v === '1') d.pass++;
                    else if (v === 'ไม่ผ่าน' || v === '0') d.fail++;
                });
                return d;
            };
            const c1s = evalStat('c1');
            const c2s = evalStat('c2');
            const c3s = evalStat('c3');
            const evalPct = (n) => total > 0 && n > 0 ? (n/total*100).toFixed(2) : '-';
            const evalCnt = (n) => n > 0 ? n : '-';

            const evalTable = (title, stat) => `
            <table style="border-collapse:collapse;width:100%;font-size:10.5pt;">
              <thead>
                <tr>
                  <th colspan="3" style="border:1px solid #000;padding:3px 4px;text-align:center;font-weight:bold;font-size:10pt;">${title}</th>
                </tr>
                <tr>
                  <th style="border:1px solid #000;padding:3px 4px;text-align:center;font-size:10pt;">ระดับคุณภาพ</th>
                  <th style="border:1px solid #000;padding:3px 4px;text-align:center;font-size:10pt;">จำนวน</th>
                  <th style="border:1px solid #000;padding:3px 4px;text-align:center;font-size:10pt;">ร้อยละ</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="border:1px solid #000;padding:3px 6px;text-align:left;">ดีเยี่ยม (3)</td>
                  <td style="border:1px solid #000;padding:3px 4px;text-align:center;">${evalCnt(stat.ex)}</td>
                  <td style="border:1px solid #000;padding:3px 4px;text-align:center;">${evalPct(stat.ex)}</td>
                </tr>
                <tr>
                  <td style="border:1px solid #000;padding:3px 6px;text-align:left;">ดี (2)</td>
                  <td style="border:1px solid #000;padding:3px 4px;text-align:center;">${evalCnt(stat.good)}</td>
                  <td style="border:1px solid #000;padding:3px 4px;text-align:center;">${evalPct(stat.good)}</td>
                </tr>
                <tr>
                  <td style="border:1px solid #000;padding:3px 6px;text-align:left;">ผ่าน (1)</td>
                  <td style="border:1px solid #000;padding:3px 4px;text-align:center;">${evalCnt(stat.pass)}</td>
                  <td style="border:1px solid #000;padding:3px 4px;text-align:center;">${evalPct(stat.pass)}</td>
                </tr>
              </tbody>
            </table>`;

            // วันที่ลงนาม
            const today = new Date();
            const thDay  = today.getDate();
            const thMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
                              'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
            const thMonth = thMonths[today.getMonth()];
            const thYear  = today.getFullYear() + 543;

            // ── แปลงห้องให้เป็น ป.X/Y ─────────────────────────────────
            const roomDisplay = room.includes('/') && !room.includes('ป.')
                ? 'ป.' + room : room;

            // ============================================================
            // หน้าที่ 1 — สรุปทั้งห้อง
            // ============================================================
            const page1 = `
<div class="pp5-page-a4" style="font-family:'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;width:190mm;margin:0 auto;padding:0;box-sizing:border-box;color:#000;position:relative;">

  <!-- หัวเรื่อง -->
  <div style="text-align:right;font-size:10pt;margin-bottom:2px;">ปพ.5</div>
  <div style="text-align:center;margin-bottom:4px;">
    <img src="${LOGO_URL}" style="height:48px;" onerror="this.style.display='none'">
  </div>
  <div style="text-align:center;font-size:13pt;font-weight:bold;line-height:1.6;">
    แบบบันทึกผลการพัฒนาคุณภาพผู้เรียน<br>${SCHOOL_NAME}
  </div>
  <div style="margin:6px 0 4px 0;font-size:11pt;line-height:1.8;">
    <table style="width:100%;border:none;"><tr>
      <td style="width:50%;border:none;padding:0;"><span style="margin-left:30px;"><strong>ปีการศึกษา</strong> &nbsp; ${year}</span></td>
      <td style="width:50%;border:none;padding:0;text-align:center;"><strong>ชั้นปี</strong> &nbsp; ${roomDisplay}</td>
    </tr></table>
    <div style="margin-left:30px;"><strong>วิชา</strong> &nbsp; ${subject} ${subjectName !== subject ? subjectName : ''}</div>
    <div style="margin-left:30px;display:flex;align-items:center;">
      <strong>ครูผู้สอน</strong> &nbsp; 
      <input type="text" id="pp5_header_teacher" value="${teacherName || ''}" oninput="document.getElementById('pp5sig_teacher_full').value = this.value;" style="width:250px;border:none;border-bottom:1px dashed #999;font-family:inherit;font-size:11pt;background:transparent;margin-left:8px;">
    </div>
  </div>

  <!-- ตาราง 1: ระดับผลการเรียน -->
  <table style="border-collapse:collapse;width:100%;font-size:10.5pt;margin-top:6px;">
    <thead>
      <tr>
        <th rowspan="3" style="border:1px solid #000;padding:3px 4px;text-align:center;vertical-align:middle;width:11%;">จำนวน<br>นักเรียน</th>
        <th colspan="8" style="border:1px solid #000;padding:3px 4px;text-align:center;">ระดับผลการเรียน</th>
        <th colspan="6" style="border:1px solid #000;padding:3px 4px;text-align:center;">ผลการประเมิน</th>
      </tr>
      <tr>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">4</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">3.5</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">3</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">2.5</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">2</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">1.5</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">1</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">0</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">ร</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">มส</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">มก</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">ผ</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">มผ</th>
        <th style="border:1px solid #000;padding:3px 4px;text-align:center;">อื่นๆ</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="border:1px solid #000;padding:4px;text-align:center;font-weight:bold;">${total}</td>
        ${[4,3.5,3,2.5,2,1.5,1,0,'ร','มส','มก','ผ','มผ','อื่นๆ'].map(g =>
          `<td style="border:1px solid #000;padding:4px;text-align:center;">${cnt(g)}</td>`).join('')}
      </tr>
      <tr>
        <td style="border:1px solid #000;padding:3px 4px;text-align:center;font-size:9pt;">ร้อยละ</td>
        ${[4,3.5,3,2.5,2,1.5,1,0,'ร','มส','มก','ผ','มผ','อื่นๆ'].map(g =>
          `<td style="border:1px solid #000;padding:3px 2px;text-align:center;font-size:9pt;">${pct(g)}</td>`).join('')}
      </tr>
    </tbody>
  </table>

  <!-- ตาราง 2: ผลประเมิน 3 ด้าน -->
  <div style="display:flex;gap:6px;margin-top:8px;">
    <div style="flex:1;">${evalTable('ผลการประเมิน<br>คุณลักษณะอันพึงประสงค์', c1s)}</div>
    <div style="flex:1;">${evalTable('ผลการประเมิน<br>การอ่านคิดวิเคราะห์และเขียน', c2s)}</div>
    <div style="flex:1;">${evalTable('ผลการประเมิน<br>สมรรถนะที่สำคัญของผู้เรียน', c3s)}</div>
  </div>

  <!-- การอนุมัติผลการเรียน -->
  <div style="margin-top:10px;font-size:10.5pt;">การอนุมัติผลการเรียน</div>

  <!-- ลายเซ็น แถวที่ 1: ครูผู้สอน + หัวหน้าฝ่ายบริหารงานวิชาการ -->
  <div style="display:flex;margin-top:8px;gap:0;align-items:flex-end;">
    <div style="flex:1;text-align:center;font-size:10pt;padding:0 6px;">
      <div>ลงชื่อ <input id="pp5sig_teacher" type="text" placeholder="ลายมือชื่อ" style="width:55%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"></div>
      <div style="margin-top:3px;">( <input id="pp5sig_teacher_full" type="text" value="" placeholder="ชื่อ-นามสกุล" oninput="document.getElementById('pp5_header_teacher').value = this.value;" style="width:55%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"> )</div>
      <div style="margin-top:2px;">ครูผู้สอน</div>
    </div>
    <div style="flex:1;text-align:center;font-size:10pt;padding:0 6px;">
      <div>ลงชื่อ <input id="pp5sig_acad" type="text" placeholder="ลายมือชื่อ" style="width:50%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"></div>
      <div style="margin-top:3px;">( <input id="pp5sig_acad_full" type="text" value="นางวาสนา ศรีแสง" placeholder="ชื่อ-นามสกุล" style="width:50%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"> )</div>
      <div style="margin-top:2px;">หัวหน้าฝ่ายบริหารงานวิชาการ</div>
    </div>
  </div>

  <!-- ลายเซ็น แถวที่ 2: หัวหน้ากลุ่มสาระ + อนุมัติ/ไม่อนุมัติ -->
  <div style="display:flex;margin-top:10px;gap:0;align-items:flex-end;">
    <div style="flex:1;text-align:center;font-size:10pt;padding:0 6px;">
      <div>ลงชื่อ <input id="pp5sig_group" type="text" placeholder="ลายมือชื่อ" style="width:55%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"></div>
      <div style="margin-top:3px;">( <input id="pp5sig_group_full" type="text" value="" placeholder="ชื่อ-นามสกุล หัวหน้ากลุ่มสาระฯ" style="width:55%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"> )</div>
      <div style="margin-top:2px;">หัวหน้ากลุ่มสาระการเรียนรู้</div>
    </div>
    <div style="flex:1;font-size:10.5pt;padding:6px 12px;text-align:center;">
      <div style="margin-bottom:6px;"><input type="checkbox" id="pp5cb_approve" style="transform:scale(1.3);margin-right:6px;" checked> อนุมัติ &nbsp;&nbsp; <input type="checkbox" id="pp5cb_notapprove" style="transform:scale(1.3);margin-right:6px;"> ไม่อนุมัติ</div>
      <div>ลงชื่อ <input id="pp5sig_director" type="text" placeholder="ลายมือชื่อ" style="width:50%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"></div>
      <div style="margin-top:3px;">( <input id="pp5sig_director_full" type="text" value="${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').name : ''}" placeholder="ชื่อ-นามสกุล ผู้อำนวยการ" style="width:50%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"> )</div>
      <div style="margin-top:2px;">${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').title : 'ผู้อำนวยการโรงเรียน'}</div>
    </div>
  </div>

  <!-- ลายเซ็น: หัวหน้าฝ่ายวัดผล -->
  <div style="display:flex;margin-top:10px;gap:0;align-items:flex-end;">
    <div style="flex:1;text-align:center;font-size:10pt;padding:0 6px;">
      <div>ลงชื่อ <input id="pp5sig_eval" type="text" placeholder="ลายมือชื่อ" style="width:55%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"></div>
      <div style="margin-top:3px;">( <input id="pp5sig_eval_full" type="text" value="${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('academic_staff', 'หัวหน้าฝ่ายวัดผลและประเมินผล').name : ''}" placeholder="ชื่อ-นามสกุล หัวหน้าฝ่ายวัดผล" style="width:55%;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"> )</div>
      <div style="margin-top:2px;">${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('academic_staff', 'หัวหน้าฝ่ายวัดผลและประเมินผล').title : 'หัวหน้าฝ่ายวัดผลและประเมินผล'}</div>
    </div>
    <div style="flex:1;font-size:10pt;padding:6px 12px;display:flex;align-items:flex-end;justify-content:center;">
      <span>วันที่ <input id="pp5_date_day" type="number" min="1" max="31" value="${thDay}" style="width:36px;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;"> เดือน
        <select id="pp5_date_month" style="border:none;border-bottom:1px dashed #999;font-family:inherit;font-size:10pt;background:transparent;">
          ${['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'].map((m,i)=>`<option value="${m}" ${m===thMonth?'selected':''}>${m}</option>`).join('')}
        </select>
        พ.ศ. <input id="pp5_date_year" type="number" value="${thYear}" style="width:52px;border:none;border-bottom:1px dashed #999;text-align:center;font-family:inherit;font-size:10pt;background:transparent;">
      </span>
    </div>
  </div>

</div>`;

            // ============================================================
            // หน้าที่ 2 — รายบุคคล
            // ============================================================
            const ROWS = 40;
            let rows2 = '';
            for (let i = 0; i < ROWS; i++) {
                const s = students[i];
                if (s) {
                    const attPct = (s.attendancePct !== undefined && s.attendancePct !== null && s.attendancePct !== '') ? parseFloat(s.attendancePct).toFixed(2) : '0.00';
                    const summaryRes = (s.summaryResult === 'ผ' || s.summaryResult === 'ผ่าน') ? 'ผ่าน' : ((s.summaryResult === 'มผ' || s.summaryResult === 'ไม่ผ่าน') ? 'ไม่ผ่าน' : (parseFloat(s.grade) >= 1 ? 'ผ่าน' : (s.grade === '0' || s.grade === '0.0' ? 'ไม่ผ่าน' : 'ผ่าน')));
                    rows2 += `<tr>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;">${s.number}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;">${s.id}</td>
                        <td style="border:1px solid #000;padding:2px 3px;text-align:left;font-size:9pt;line-height:1.1;">${s.name}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;">${fmt(s.betweenTerm)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;">${fmt(s.midterm)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;">${fmt(s.final)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;">${fmt(s.total)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:9pt;font-weight:bold;">${fmt(s.grade)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:8.5pt;">${formatEval(s.c1)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:8.5pt;">${formatEval(s.c2)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:8.5pt;">${formatEval(s.c3)}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:8.5pt;">${attPct}</td>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;font-size:8.5pt;font-weight:bold;">${summaryRes}</td>
                    </tr>`;
                } else {
                    rows2 += `<tr>
                        <td style="border:1px solid #000;padding:2px 2px;text-align:center;height:17px;font-size:9pt;">${i+1}</td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                        <td style="border:1px solid #000;padding:2px;"></td>
                    </tr>`;
                }
            }

            const page2 = `
<div class="pp5-page-a4" style="font-family:'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;width:190mm;margin:0 auto;padding:0;box-sizing:border-box;color:#000;page-break-before:always;break-before:page;">
  <div style="text-align:center;font-size:10.5pt;font-weight:bold;margin-bottom:5px;">
    ประเมินผลการเรียน ${subjectName} ปีการศึกษา ${year} ภาคเรียนที่ ${termNo} ชั้น ${roomDisplay}
  </div>
  <table style="border-collapse:collapse;width:100%;table-layout:fixed;word-wrap:break-word;font-size:9pt;">
    <thead>
      <tr>
        <th rowspan="3" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;width:4%;">เลขที่</th>
        <th rowspan="3" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;width:8%;">เลขประจำตัว</th>
        <th rowspan="3" style="border:1px solid #000;padding:2px 2px;text-align:center;vertical-align:middle;width:31%;">ชื่อ-นามสกุล</th>
        <th colspan="5" style="border:1px solid #000;padding:2px 1px;text-align:center;width:30%;">การประเมินผลการเรียน</th>
        <th rowspan="2" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;width:4.5%;">
          <div style="writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;height:95px;font-size:8.5pt;line-height:1.2;">คุณลักษณะ<br>อันพึงประสงค์</div>
        </th>
        <th rowspan="2" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;width:4.5%;">
          <div style="writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;height:95px;font-size:8.5pt;line-height:1.2;">อ่าน คิดวิเคราะห์<br>และเขียน</div>
        </th>
        <th rowspan="2" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;width:4.5%;">
          <div style="writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;height:95px;font-size:8.5pt;line-height:1.2;">สมรรถนะ<br>ที่สำคัญ</div>
        </th>
        <th rowspan="2" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;width:4.5%;">
          <div style="writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;height:95px;font-size:8.5pt;line-height:1.2;">ร้อยละเวลา<br>ที่มาเรียน</div>
        </th>
        <th rowspan="2" style="border:1px solid #000;padding:2px 1px;text-align:center;vertical-align:middle;font-size:8.5pt;width:9%;">สรุป</th>
      </tr>
      <tr>
        <th style="border:1px solid #000;padding:2px 1px;text-align:center;font-size:8pt;width:6%;">ระหว่างภาค<br>(${scoreMax[0]})</th>
        <th style="border:1px solid #000;padding:2px 1px;text-align:center;font-size:8pt;width:6%;">กลางภาค<br>(${scoreMax[1]})</th>
        <th style="border:1px solid #000;padding:2px 1px;text-align:center;font-size:8pt;width:6%;">ปลายภาค<br>(${scoreMax[2]})</th>
        <th style="border:1px solid #000;padding:2px 1px;text-align:center;font-size:8pt;width:6%;">รวม<br>(100)</th>
        <th style="border:1px solid #000;padding:2px 1px;text-align:center;font-size:8pt;width:6%;">เกรด</th>
      </tr>
    </thead>
    <tbody>${rows2}</tbody>
  </table>
</div>`;

            area.innerHTML = page1 + page2;
        }

        
function openPDFViewer(htmlContent, title) {
    if (!htmlContent || !htmlContent.trim()) {
        alert('ไม่มีข้อมูลรายงานสำหรับพิมพ์');
        return;
    }
    const printWin = window.open('', '_blank');
    if (!printWin) {
        alert('กรุณาอนุญาต Pop-ups ในเบราว์เซอร์เพื่อเปิดหน้าพิมพ์รายงาน');
        return;
    }
    const doc = printWin.document;
    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${title || 'พิมพ์รายงาน'}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
    ${'<script src="https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js"></' + 'script>'}
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap');
        @page {
            size: A4 portrait;
            margin: 10mm !important;
        }
        * {
            box-sizing: border-box;
        }
        body {
            font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;
            margin: 0;
            padding: 0;
            background: #fff;
            color: #000;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .pp6-page, .pp6-secondary-page, .pp5-page-a4, .pp6-comments-page {
            box-sizing: border-box !important;
            width: 100% !important;
            max-width: 190mm !important;
            min-height: 250mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #fff !important;
            display: block !important;
            clear: both !important;
            float: none !important;
            position: relative !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
        }
        .pp6-comments-page {
            position: static !important;
        }
        .pp6-page + .pp6-page,
        .pp6-secondary-page + .pp6-secondary-page,
        .pp6-page + .pp6-secondary-page,
        .pp6-secondary-page + .pp6-page,
        .pp6-comments-page + .pp6-comments-page {
            page-break-before: always !important;
            break-before: page !important;
        }
        .pp6-page:last-child,
        .pp6-secondary-page:last-child,
        .pp5-page-a4:last-child,
        .pp6-comments-page:last-child,
        .pp6-last-page {
            page-break-after: auto !important;
            break-after: auto !important;
        }
        table, .pp6-sig, .pp6-header, .pp6-bottom {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
        }
        @media print {
            .no-print { display: none !important; }
            ::-webkit-input-placeholder { color: transparent !important; }
            ::-moz-placeholder { color: transparent !important; }
            :-ms-input-placeholder { color: transparent !important; }
            ::placeholder { color: transparent !important; }
            .pp6-page, .pp6-secondary-page, .pp5-page-a4, .pp6-comments-page {
                box-sizing: border-box !important;
                width: 100% !important;
                max-width: 190mm !important;
                min-height: 250mm !important;
                margin: 0 auto !important;
                padding: 0 !important;
                border: none !important;
                box-shadow: none !important;
                background: #fff !important;
                display: block !important;
                clear: both !important;
                float: none !important;
                position: relative !important;
                page-break-after: always !important;
                break-after: page !important;
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
            .pp6-comments-page {
                position: static !important;
            }
            .pp6-page + .pp6-page,
            .pp6-secondary-page + .pp6-secondary-page,
            .pp6-page + .pp6-secondary-page,
            .pp6-secondary-page + .pp6-page,
            .pp6-comments-page + .pp6-comments-page {
                page-break-before: always !important;
                break-before: page !important;
            }
            .pp6-page:last-child,
            .pp6-secondary-page:last-child,
            .pp5-page-a4:last-child,
            .pp6-comments-page:last-child,
            .pp6-last-page {
                page-break-after: auto !important;
                break-after: auto !important;
            }
        }
    </style>
</head>
<body>
    <div class="no-print" style="position:sticky; top:0; z-index:9999; background:#1e293b; color:#fff; padding:10px 16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.25); font-family:'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-weight:700; font-size:15px;">${title || 'เอกสารรายงาน A4 (มาตรฐาน 100%)'}</span>
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
            <button id="btnDlPdfStandalone" onclick="downloadAsPdfFile()" style="background:#dc2626; color:#fff; border:none; padding:6px 16px; border-radius:6px; font-size:14px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                <span> ดาวน์โหลดเป็นไฟล์ PDF</span>
            </button>
            <button onclick="window.print()" style="background:#0284c7; color:#fff; border:none; padding:6px 16px; border-radius:6px; font-size:14px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                <span> สั่งพิมพ์ (A4)</span>
            </button>
        </div>
    </div>
    <div id="pdfContentContainer">
        ${htmlContent}
    </div>
    <scr` + `ipt>
        window.focus();
        function downloadAsPdfFile() {
            var btn = document.getElementById('btnDlPdfStandalone');
            if (btn) { btn.disabled = true; btn.innerText = 'กำลังสร้างไฟล์ PDF...'; }
            var container = document.getElementById('pdfContentContainer');
            var pages = document.querySelectorAll('.pp6-page, .pp6-secondary-page, .pp5-page-a4, .pp6-comments-page');
            var target = container || (pages.length === 1 ? pages[0] : document.body);
            var opt = {
                margin: [10, 10, 10, 10],
                filename: '${title || "รายงาน_ปพ6"}.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2.5, useCORS: true, letterRendering: false, logging: false },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };
            html2pdf().set(opt).from(target).save().then(function() {
                if (btn) { btn.disabled = false; btn.innerText = ' ดาวน์โหลดเป็นไฟล์ PDF'; }
            }).catch(function(err) {
                alert('เกิดข้อผิดพลาดในการสร้าง PDF: ' + err);
                if (btn) { btn.disabled = false; btn.innerText = ' ดาวน์โหลดเป็นไฟล์ PDF'; }
            });
        }
        function triggerPrint() {
            window.focus();
            setTimeout(function() {
                window.print();
            }, 500);
        }
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(triggerPrint).catch(triggerPrint);
        } else {
            setTimeout(triggerPrint, 1200);
        }
    <\/script>
</body>
</html>`);
    doc.close();
    printWin.focus();
}


document.getElementById('pp5AcadPrintBtn')?.addEventListener('click', function() {
            const area = document.getElementById('pp5-academic-print-area');
            if (!area || !area.innerHTML.trim()) {
                alert('ไม่มีข้อมูลรายงานสำหรับพิมพ์');
                return;
            }
            
            // ป้องกันปัญหาพิมพ์แล้วข้อมูลที่พิมพ์เองหาย ต้อง copy ค่าจาก property ลง attribute ก่อนดึง innerHTML
            const inputs = area.querySelectorAll('input, select');
            inputs.forEach(el => {
                if (el.type === 'checkbox' || el.type === 'radio') {
                    if (el.checked) el.setAttribute('checked', 'checked');
                    else el.removeAttribute('checked');
                } else if (el.tagName === 'SELECT') {
                    const opts = el.querySelectorAll('option');
                    opts.forEach(opt => {
                        if (opt.value === el.value) opt.setAttribute('selected', 'selected');
                        else opt.removeAttribute('selected');
                    });
                } else {
                    el.setAttribute('value', el.value);
                }
            });

            // ลบคำว่า placeholder ออกจาก HTML ก่อนนำไปปริ้น เพื่อไม่ให้ติดคำว่า ลายมือชื่อ/ชื่อ-นามสกุล ไปด้วย
            let printHtml = area.innerHTML;
            printHtml = printHtml.replace(/placeholder="[^"]*"/g, '');

            openPDFViewer(printHtml, 'รายงาน ปพ.5');
        });


        // =====================================================
        // PP6 – สมุดรายงานผลการเรียนรายบุคคล & ความคิดเห็นเกี่ยวกับนักเรียน
        // =====================================================
        (function() {
            const btnSidebar   = document.getElementById('sidebar-pp6-btn');
            const btnDash      = document.getElementById('btnOpenPP6');
            
            const gradeSel     = document.getElementById('pp6GradeLevelSelect');
            const roomSel      = document.getElementById('pp6RoomSelect');
            const termSel      = document.getElementById('pp6TermSelect');
            const yearSel      = document.getElementById('pp6YearSelect');
            const stuSel       = document.getElementById('pp6StudentSelect');
            
            const genBtn       = document.getElementById('pp6GenerateBtn');
            const printRoomBtnSetup = document.getElementById('pp6PrintRoomBtnSetup');
            const printAllBtnSetup = document.getElementById('pp6PrintAllBtnSetup');
            
            const backSetupBtn = document.getElementById('pp6BackToSetupBtn');
            const printOneBtn  = document.getElementById('pp6PrintOneBtn');
            const backDashBtn  = document.getElementById('pp6BackToDashboardBtn');

            const tabReportBtn   = document.getElementById('pp6TabReportBtn');
            const tabCommentsBtn = document.getElementById('pp6TabCommentsBtn');
            const genBtnText     = document.getElementById('pp6GenerateBtnText');

            let currentPP6Mode = 'report'; // 'report' or 'comments'
            let cachedAllRooms = [];

            function setPP6Mode(mode) {
                currentPP6Mode = mode;
                if (mode === 'comments') {
                    if (tabReportBtn) {
                        tabReportBtn.className = 'btn btn-sm btn-outline-secondary';
                        tabReportBtn.style.cssText = 'font-weight:700; border-radius:20px; padding:7px 18px; border:1px solid #cbd5e1; background:#f8fafc; color:#334155;';
                    }
                    if (tabCommentsBtn) {
                        tabCommentsBtn.className = 'btn btn-sm btn-primary active';
                        tabCommentsBtn.style.cssText = 'font-weight:700; border-radius:20px; padding:7px 18px; background:var(--accent-color); color:#fff; border:none;';
                    }
                    if (genBtnText) genBtnText.textContent = 'ดูรายงานความคิดเห็น (หน้านี้)';
                } else {
                    if (tabReportBtn) {
                        tabReportBtn.className = 'btn btn-sm btn-primary active';
                        tabReportBtn.style.cssText = 'font-weight:700; border-radius:20px; padding:7px 18px; background:var(--primary-color); color:#fff; border:none;';
                    }
                    if (tabCommentsBtn) {
                        tabCommentsBtn.className = 'btn btn-sm btn-outline-secondary';
                        tabCommentsBtn.style.cssText = 'font-weight:700; border-radius:20px; padding:7px 18px; border:1px solid #cbd5e1; background:#f8fafc; color:#334155;';
                    }
                    if (genBtnText) genBtnText.textContent = 'ดูรายงานผลการเรียน (หน้านี้)';
                }
            }

            if (tabReportBtn) tabReportBtn.addEventListener('click', () => setPP6Mode('report'));
            if (tabCommentsBtn) tabCommentsBtn.addEventListener('click', () => setPP6Mode('comments'));

            function openPP6Setup(defaultMode) {
                hideAllSections();
                document.querySelectorAll('.sidebar-menu-item').forEach(b => b.classList.remove('active'));
                if (btnSidebar) btnSidebar.classList.add('active');
                syncTermSelectsWithSettings();
                setPP6Mode(defaultMode || 'report');
                document.getElementById('pp6-setup-section').style.display = 'block';
                populatePP6Rooms();
            }

            if (btnSidebar) btnSidebar.addEventListener('click', () => openPP6Setup('report'));
            if (btnDash)    btnDash.addEventListener('click', () => openPP6Setup('report'));
            if (backDashBtn) backDashBtn.addEventListener('click', () => showSection('dashboard'));

            function populatePP6Rooms() {
                google.script.run.withSuccessHandler(rooms => {
                    cachedAllRooms = rooms || [];
                    filterRoomsByGrade();
                }).getRoomsList();
            }

            function filterRoomsByGrade() {
                const selectedGrade = gradeSel ? gradeSel.value : '';
                roomSel.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
                
                let filtered = cachedAllRooms;
                if (selectedGrade) {
                    filtered = cachedAllRooms.filter(r => {
                        const nr = r.replace(/ประถมศึกษาปีที่\s*/g, 'ป.').replace(/มัธยมศึกษาปีที่\s*/g, 'ม.').replace(/อนุบาลปีที่\s*/g, 'อ.').replace(/\s+/g, '');
                        return nr.startsWith(selectedGrade) || r.startsWith(selectedGrade);
                    });
                }

                if (filtered.length > 0) {
                    const allLabel = selectedGrade ? `-- ทุกห้องในระดับชั้นนี้ (${filtered.length} ห้อง) --` : `-- ทุกห้องในทุกระดับชั้น (ทั้งหมด ${filtered.length} ห้อง) --`;
                    roomSel.innerHTML += `<option value="ALL">${allLabel}</option>`;
                }
                filtered.forEach(r => roomSel.innerHTML += `<option value="${r}">${r}</option>`);

                if (printAllBtnSetup) printAllBtnSetup.disabled = false;
                
                if (stuSel) {
                    stuSel.innerHTML = '<option value="">-- เลือกห้องเรียนก่อน --</option>';
                    stuSel.disabled = true;
                }
                if (genBtn) genBtn.disabled = true;
                if (printRoomBtnSetup) printRoomBtnSetup.disabled = true;
            }

            if (gradeSel) gradeSel.addEventListener('change', filterRoomsByGrade);

            if (roomSel) roomSel.addEventListener('change', function() {
                const room = this.value;
                if (genBtn) genBtn.disabled = !room;
                if (printRoomBtnSetup) printRoomBtnSetup.disabled = !room;
                if (printAllBtnSetup) printAllBtnSetup.disabled = false;

                if (!room) {
                    stuSel.disabled = true;
                    stuSel.innerHTML = '<option value="">-- เลือกห้องเรียนก่อน --</option>';
                    return;
                }

                if (room === 'ALL') {
                    stuSel.disabled = false;
                    stuSel.innerHTML = '<option value="ALL" selected>-- นักเรียนทุกคนในระดับชั้นนี้ --</option>';
                    return;
                }

                stuSel.disabled = true;
                stuSel.innerHTML = '<option value="">กำลังโหลดรายชื่อนักเรียน...</option>';

                google.script.run.withSuccessHandler(function(students) {
                    stuSel.innerHTML = '<option value="ALL" selected>-- ทุกคนในห้อง (พิมพ์ทั้งหมด) --</option>';
                    students.forEach(s => {
                        stuSel.innerHTML += `<option value="${s.id}">${s.number}. ${s.name}</option>`;
                    });
                    stuSel.disabled = false;
                }).withFailureHandler(err => {
                    stuSel.innerHTML = '<option value="">เกิดข้อผิดพลาดในการโหลด</option>';
                }).getStudentsByRoom(room);
            });

            let lastPP6Params = null;
            let pp6AutoTimer = null;
            let isPP6Fetching = false;

            function startPP6AutoSync() {
                stopPP6AutoSync();
                pp6AutoTimer = setInterval(function() {
                    const sec = document.getElementById('pp6-report-section');
                    if (sec && sec.style.display !== 'none' && lastPP6Params && !isPP6Fetching) {
                        silentRefreshPP6();
                    }
                }, 10000);
            }

            function stopPP6AutoSync() {
                if (pp6AutoTimer) {
                    clearInterval(pp6AutoTimer);
                    pp6AutoTimer = null;
                }
            }

            function silentRefreshPP6() {
                if (!lastPP6Params || isPP6Fetching) return;
                isPP6Fetching = true;
                const info = document.getElementById('pp6PageInfo');

                if (lastPP6Params.mode === 'comments') {
                    google.script.run.withSuccessHandler(function(res) {
                        isPP6Fetching = false;
                        if (!res || res.status !== 'success') return;
                        const area = document.getElementById('pp6-print-area');
                        if (!area) return;
                        const temp = document.createElement('div');
                        const uniquePages = [];
                        const seenPageKeys = new Set();
                        (res.pages || []).forEach(p => {
                            const cName = (p.name || '').replace(/เด็กชาย|เด็กหญิง|นาย|นางสาว|ด\.ช\.|ด\.ญ\./g, '').replace(/\s+/g, '');
                            const key = cName || p.studentId;
                            if (key && !seenPageKeys.has(key)) {
                                seenPageKeys.add(key);
                                uniquePages.push(p);
                            }
                        });
                        uniquePages.forEach((p, index) => {
                            const isLast = (index === uniquePages.length - 1);
                            temp.appendChild(buildPP6CommentsPage(p, lastPP6Params.term, lastPP6Params.room, lastPP6Params.year, isLast));
                        });
                        if (area.innerHTML !== temp.innerHTML) {
                            area.innerHTML = temp.innerHTML;
                        }
                        if (info) info.textContent = 'แสดง ' + uniquePages.length + ' หน้า (อัปเดตอัตโนมัติ )';
                    }).withFailureHandler(function() {
                        isPP6Fetching = false;
                    }).getPP6CommentsData(lastPP6Params.ids, lastPP6Params.room, lastPP6Params.term, lastPP6Params.year, lastPP6Params.grade);
                } else {
                    const termParam = (lastPP6Params.term || '1') + '/' + (lastPP6Params.year || '2569');
                    google.script.run.withSuccessHandler(function(res) {
                        isPP6Fetching = false;
                        if (!res || res.status !== 'success') return;
                        const area = document.getElementById('pp6-print-area');
                        if (!area) return;
                        const temp = document.createElement('div');
                        const uniquePages = [];
                        const seenPageKeys = new Set();
                        (res.pages || []).forEach(p => {
                            const cName = (p.name || '').replace(/เด็กชาย|เด็กหญิง|นาย|นางสาว|ด\.ช\.|ด\.ญ\./g, '').replace(/\s+/g, '');
                            const key = cName || p.id;
                            if (key && !seenPageKeys.has(key)) {
                                seenPageKeys.add(key);
                                uniquePages.push(p);
                            }
                        });
                        uniquePages.forEach((p, index) => {
                            const isLast = (index === uniquePages.length - 1);
                            const stuRoom = p.room || lastPP6Params.room;
                            if (p.isSecondary || (stuRoom && (stuRoom.includes('ม.') || stuRoom.includes('มัธยม')))) {
                                temp.appendChild(buildPP6SecondaryPage(p, termParam, stuRoom, isLast));
                            } else {
                                temp.appendChild(buildPP6Page(p, termParam, stuRoom, isLast));
                            }
                        });
                        if (area.innerHTML !== temp.innerHTML) {
                            area.innerHTML = temp.innerHTML;
                        }
                        if (info) info.textContent = 'แสดง ' + uniquePages.length + ' หน้า (อัปเดตอัตโนมัติ )';
                    }).withFailureHandler(function() {
                        isPP6Fetching = false;
                    }).getPP6Data(lastPP6Params.ids, lastPP6Params.room, termParam, lastPP6Params.year, lastPP6Params.grade);
                }
            }

            function getSelectedFilters() {
                const grade = gradeSel ? gradeSel.value : '';
                const room  = roomSel ? roomSel.value : '';
                const term  = termSel ? termSel.value : '1';
                const year  = yearSel ? yearSel.value : '2569';
                const stuId = stuSel ? stuSel.value : '';
                return { grade, room, term, year, stuId };
            }

            if (genBtn) genBtn.addEventListener('click', function() {
                const f = getSelectedFilters();
                if (!f.room) { alert('กรุณาเลือกห้องเรียนก่อน'); return; }
                const ids = (f.stuId && f.stuId !== 'ALL') ? [f.stuId] : [];
                lastPP6Params = { ids, room: f.room, term: f.term, year: f.year, grade: f.grade, mode: currentPP6Mode };
                executeRender(lastPP6Params, false);
            });

            if (printRoomBtnSetup) printRoomBtnSetup.addEventListener('click', function() {
                const f = getSelectedFilters();
                if (!f.room || f.room === 'ALL') { alert('กรุณาเลือกห้องเรียนที่ต้องการพิมพ์'); return; }
                lastPP6Params = { ids: [], room: f.room, term: f.term, year: f.year, grade: f.grade, mode: currentPP6Mode };
                executeRender(lastPP6Params, true);
            });

            if (printAllBtnSetup) printAllBtnSetup.addEventListener('click', function() {
                const f = getSelectedFilters();
                const targetRoom = f.room || 'ALL';
                lastPP6Params = { ids: [], room: targetRoom, term: f.term, year: f.year, grade: f.grade, mode: currentPP6Mode };
                executeRender(lastPP6Params, true);
            });

            function executeRender(params, printAfter) {
                if (params.mode === 'comments') {
                    loadAndRenderPP6Comments(params.ids, params.room, params.term, params.year, params.grade, printAfter);
                } else {
                    let roomForPP6 = params.room;
                    const termParam = (params.term || '1') + '/' + (params.year || '2569');
                    loadAndRenderPP6(params.ids, roomForPP6, termParam, printAfter, params.year, params.grade);
                }
            }

            const refreshBtn = document.getElementById('pp6RefreshBtn');
            if (refreshBtn) refreshBtn.addEventListener('click', function() {
                if (lastPP6Params) {
                    executeRender(lastPP6Params, false);
                } else {
                    const f = getSelectedFilters();
                    if (f.room) {
                        const ids = (f.stuId && f.stuId !== 'ALL') ? [f.stuId] : [];
                        lastPP6Params = { ids, room: f.room, term: f.term, year: f.year, grade: f.grade, mode: currentPP6Mode };
                        executeRender(lastPP6Params, false);
                    } else {
                        alert('กรุณาเลือกห้องเรียนก่อนทำการอัปเดตข้อมูล');
                    }
                }
            });

            if (backSetupBtn) backSetupBtn.addEventListener('click', function() {
                stopPP6AutoSync();
                document.getElementById('pp6-report-section').style.display = 'none';
                document.getElementById('pp6-setup-section').style.display = 'block';
            });

            if (printOneBtn) printOneBtn.addEventListener('click', function() {
                const area = document.getElementById('pp6-print-area');
                if (!area || !area.innerHTML.trim()) {
                    alert('ไม่มีข้อมูลรายงานสำหรับพิมพ์');
                    return;
                }
                const title = currentPP6Mode === 'comments' ? 'รายงานความคิดเห็นเกี่ยวกับนักเรียน' : 'รายงาน ปพ.6';
                openPDFViewer(area.innerHTML, title);
            });

            function downloadPP6File(customFilename) {
                const area = document.getElementById('pp6-print-area');
                if (!area || !area.innerHTML.trim()) {
                    alert('ไม่มีข้อมูลรายงานสำหรับดาวน์โหลด');
                    return;
                }
                const firstPage = area.querySelector('.pp6-page, .pp6-secondary-page, .pp6-comments-page');
                const targetElement = firstPage || area;

                let filename = customFilename;
                if (!filename) {
                    const sid = (lastPP6Params && lastPP6Params.ids && lastPP6Params.ids[0]) ? lastPP6Params.ids[0] : '';
                    filename = (currentPP6Mode === 'comments' ? 'ความคิดเห็น' : 'ปพ6') + (sid ? ('_' + sid) : '') + '.pdf';
                }

                const btn = document.getElementById('pp6DownloadBtn');
                const btnText = document.getElementById('pp6DownloadBtnText');
                let origText = btnText ? btnText.textContent : 'ดาวน์โหลดไฟล์ PDF';
                if (btn) {
                    if (btnText) btnText.textContent = 'กำลังสร้าง PDF...';
                    btn.disabled = true;
                }

                const opt = {
                    margin:       [10, 10, 10, 10],
                    filename:     filename,
                    image:        { type: 'jpeg', quality: 0.98 },
                    html2canvas:  { scale: 2, useCORS: true, letterRendering: false, logging: false, width: 718, windowWidth: 718 },
                    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
                };

                if (typeof html2pdf !== 'undefined') {
                    html2pdf().set(opt).from(targetElement).save().then(function() {
                        if (btn) {
                            if (btnText) btnText.textContent = origText;
                            btn.disabled = false;
                        }
                    }).catch(function(err) {
                        console.error('html2pdf error:', err);
                        if (btn) {
                            if (btnText) btnText.textContent = origText;
                            btn.disabled = false;
                        }
                        openPDFViewer(area.innerHTML, filename.replace('.pdf', ''));
                    });
                } else {
                    if (btn) {
                        if (btnText) btnText.textContent = origText;
                        btn.disabled = false;
                    }
                    openPDFViewer(area.innerHTML, filename.replace('.pdf', ''));
                }
            }

            const downloadBtn = document.getElementById('pp6DownloadBtn');
            if (downloadBtn) downloadBtn.addEventListener('click', () => downloadPP6File());


            function loadAndRenderPP6(studentIds, room, term, printAfter = false, year = '', grade = '', downloadAfter = false) {
                document.getElementById('pp6-setup-section').style.display = 'none';
                document.getElementById('pp6-report-section').style.display = 'block';
                const area = document.getElementById('pp6-print-area');
                area.innerHTML = '<div style="padding:40px;text-align:center;"><div class="spinner" style="margin:0 auto;"></div><p style="margin-top:12px;color:var(--primary-color);">กำลังดึงข้อมูลรายงาน ปพ.6...</p></div>';
                document.getElementById('pp6PageInfo').textContent = '';

                google.script.run.withSuccessHandler(function(res) {
                    if (!res || res.status !== 'success') {
                        area.innerHTML = '<p style="color:red;padding:20px;">เกิดข้อผิดพลาด: ' + (res ? res.message : 'unknown') + '</p>';
                        return;
                    }
                    const pages = res.pages || [];
                    area.innerHTML = '';
                    if (pages.length === 0) {
                        area.innerHTML = '<div style="padding:50px 20px;text-align:center;color:#64748b;background:#fff;border-radius:12px;margin:20px auto;max-width:550px;border:1px dashed #cbd5e1;box-shadow:0 1px 3px rgba(0,0,0,0.05);"><i class="fa-solid fa-circle-exclamation" style="font-size:38px;color:#f59e0b;margin-bottom:12px;"></i><h3 style="margin:0 0 8px 0;color:#1e293b;">ไม่พบข้อมูลผลการเรียน</h3><p style="color:#64748b;font-size:14px;margin:0;">ไม่พบข้อมูลรายงาน ปพ.6 ในปีการศึกษา/ภาคเรียนที่เลือก<br>กรุณาตรวจสอบรหัสนักเรียน หรือเลือกปีการศึกษา/ภาคเรียนอื่น</p></div>';
                        document.getElementById('pp6PageInfo').textContent = 'ไม่พบข้อมูล';
                        return;
                    }

                    const uniquePages = [];
                    const seenPageKeys = new Set();
                    pages.forEach(p => {
                        const cName = (p.name || '').replace(/เด็กชาย|เด็กหญิง|นาย|นางสาว|ด\.ช\.|ด\.ญ\./g, '').replace(/\s+/g, '');
                        const key = cName || p.id;
                        if (key && !seenPageKeys.has(key)) {
                            seenPageKeys.add(key);
                            uniquePages.push(p);
                        }
                    });

                    uniquePages.forEach((p, index) => {
                        const isLast = (index === uniquePages.length - 1);
                        const stuRoom = p.room || room;
                        if (p.isSecondary || (stuRoom && (stuRoom.includes('ม.') || stuRoom.includes('มัธยม')))) {
                            area.appendChild(buildPP6SecondaryPage(p, term, stuRoom, isLast));
                        } else {
                            area.appendChild(buildPP6Page(p, term, stuRoom, isLast));
                        }
                    });
                    document.getElementById('pp6PageInfo').textContent = 'แสดง ' + uniquePages.length + ' หน้า (อัปเดตอัตโนมัติ )';
                    startPP6AutoSync();
                    const stuName = uniquePages.length === 1 ? (uniquePages[0].name || '') : '';
                    const docTitle = 'รายงาน ปพ.6 ' + (stuName ? stuName : (room === 'ALL' ? (grade || 'ทั้งหมด') : ('ชั้น ' + room)));
                    if (printAfter) setTimeout(() => openPDFViewer(area.innerHTML, docTitle), 400);
                    if (downloadAfter) setTimeout(() => downloadPP6File(), 600);
                }).withFailureHandler(function(err) {
                    area.innerHTML = '<p style="color:red;padding:20px;">เกิดข้อผิดพลาด: ' + err.message + '</p>';
                }).getPP6Data(studentIds, room, term, year, grade);
            }

            function loadAndRenderPP6Comments(studentIds, room, term, year, grade, printAfter = false, downloadAfter = false) {
                document.getElementById('pp6-setup-section').style.display = 'none';
                document.getElementById('pp6-report-section').style.display = 'block';
                const area = document.getElementById('pp6-print-area');
                area.innerHTML = '<div style="padding:40px;text-align:center;"><div class="spinner" style="margin:0 auto;"></div><p style="margin-top:12px;color:var(--primary-color);">กำลังดึงข้อมูลความคิดเห็นเกี่ยวกับนักเรียน (Real-time)...</p></div>';
                document.getElementById('pp6PageInfo').textContent = '';

                google.script.run.withSuccessHandler(function(res) {
                    if (!res || res.status !== 'success') {
                        area.innerHTML = '<p style="color:red;padding:20px;">เกิดข้อผิดพลาด: ' + (res ? res.message : 'unknown') + '</p>';
                        return;
                    }
                    const pages = res.pages || [];
                    area.innerHTML = '';
                    if (pages.length === 0) {
                        area.innerHTML = '<div style="padding:50px;text-align:center;color:#64748b;"><h3>ไม่พบข้อมูลนักเรียนตามเงื่อนไขที่เลือก</h3></div>';
                        document.getElementById('pp6PageInfo').textContent = 'ไม่พบข้อมูล';
                        return;
                    }

                    const uniquePages = [];
                    const seenPageKeys = new Set();
                    pages.forEach(p => {
                        const cName = (p.name || '').replace(/เด็กชาย|เด็กหญิง|นาย|นางสาว|ด\.ช\.|ด\.ญ\./g, '').replace(/\s+/g, '');
                        const key = cName || p.studentId;
                        if (key && !seenPageKeys.has(key)) {
                            seenPageKeys.add(key);
                            uniquePages.push(p);
                        }
                    });

                    uniquePages.forEach((p, index) => {
                        const isLast = (index === uniquePages.length - 1);
                        area.appendChild(buildPP6CommentsPage(p, term, room, year, isLast));
                    });
                    document.getElementById('pp6PageInfo').textContent = 'แสดง ' + uniquePages.length + ' หน้า (อัปเดตอัตโนมัติ )';
                    startPP6AutoSync();
                    const docTitle = 'รายงานความคิดเห็นเกี่ยวกับนักเรียน ' + (room === 'ALL' ? (grade || '') : ('ห้อง ' + room));
                    if (printAfter) setTimeout(() => openPDFViewer(area.innerHTML, docTitle), 400);
                }).withFailureHandler(function(err) {
                    area.innerHTML = '<p style="color:red;padding:20px;">เกิดข้อผิดพลาด: ' + err.message + '</p>';
                }).getPP6CommentsData(studentIds, room, term, year, grade);
            }

            function buildPP6CommentsPage(p, term, room, year, isLast = false) {
                const div = document.createElement('div');
                div.className = 'pp6-comments-page' + (isLast ? ' pp6-last-page' : '');
                const breakAfter = isLast ? 'page-break-after:auto; break-after:auto;' : 'page-break-after:always; break-after:page;';
                div.style.cssText = `font-family:'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; width:100%; max-width:190mm; min-height:250mm; margin:0 auto; padding:0; box-sizing:border-box; color:#000; position:static; background:#fff; font-size:9.5pt; line-height:1.25; display:block; clear:both; page-break-inside:avoid; break-inside:avoid; ${breakAfter}`;

                const tc = p.teacherComments || {};
                const pc = p.parentComments || {};
                const termDisplay = p.term || term || '1';
                const yearDisplay = p.year || year || '2569';
                
                let roomDisplay = p.room || room || '';
                let rDigits = roomDisplay.replace(/ประถมศึกษาปีที่|มัธยมศึกษาปีที่|อนุบาลปีที่|เตรียมอนุบาล|ประถมศึกษา|มัธยมศึกษา|อนุบาล|ชั้น|ปีที่|ห้อง|ป\.|ม\.|อ\./g, '').trim();
                rDigits = rDigits.replace(/\s*\/\s*/g, '/');
                if (!/\d/.test(rDigits)) {
                    rDigits = '1/1';
                } else if (!rDigits.includes('/')) {
                    rDigits = rDigits + '/1';
                }

                let roomFormatted = '';
                if (roomDisplay.includes('เตรียมอนุบาล')) {
                    roomFormatted = 'เตรียมอนุบาล ' + rDigits;
                } else if (roomDisplay.includes('อนุบาล') || roomDisplay.includes('อ.')) {
                    roomFormatted = 'อนุบาลปีที่ ' + rDigits;
                } else if (roomDisplay.includes('มัธยม') || roomDisplay.includes('ม.')) {
                    roomFormatted = 'มัธยมศึกษาปีที่ ' + rDigits;
                } else {
                    roomFormatted = 'ประถมศึกษาปีที่ ' + rDigits;
                }
                roomDisplay = roomFormatted;

                const teacherSigText = (tc.teacherName && tc.teacherName.trim()) 
                    ? `................... ${tc.teacherName.trim()} ...................` 
                    : '............................................................';
                const directorSigText = '................... นายอริยะ กาญจนศิริสกุล ...................';
                const parentSigText = (pc.parentName && pc.parentName.trim()) 
                    ? `................... ${pc.parentName.trim()} ...................` 
                    : '............................................................';

                div.innerHTML = `
                    <div style="text-align:center; font-size:13pt; font-weight:bold; line-height:1.2; margin-bottom:3px;">
                        ความคิดเห็นเกี่ยวกับนักเรียน
                    </div>
                    <div style="text-align:center; font-size:9.5pt; line-height:1.2; margin-bottom:2px;">
                        ชื่อ <strong>${p.name || ''}</strong>
                    </div>
                    <div style="text-align:center; font-size:9.5pt; line-height:1.2; margin-bottom:8px;">
                        ชั้น <strong>${roomDisplay}</strong> &nbsp; ภาคเรียนที่ <strong>${termDisplay}</strong> &nbsp; ปีการศึกษา <strong>${yearDisplay}</strong>
                    </div>

                    <div style="text-align:center; font-size:10.5pt; font-weight:bold; margin-bottom:3px;">
                        ความคิดเห็นครูประจำชั้น
                    </div>

                    <table style="width:100%; border-collapse:collapse; font-size:9pt; line-height:1.2; margin-bottom:6px;">
                        <thead>
                            <tr style="background:#fafafa;">
                                <th style="border:1px solid #000; width:36%; padding:2.5px 5px; text-align:center; font-weight:bold; font-size:9pt;">เรื่อง</th>
                                <th style="border:1px solid #000; width:64%; padding:2.5px 5px; text-align:center; font-weight:bold; font-size:9pt;">ความคิดเห็น</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">1. ความเอาใจใส่การเรียนและ<br>ผลสัมฤทธิ์ทางการเรียน</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item1 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">2. หน้าที่รับผิดชอบทางโรงเรียน</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item2 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">3. การใช้เวลาว่าง</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item3 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">4. ความสัมพันธ์กับครูและเพื่อน</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item4 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">5. อุปนิสัย-บุคลิกภาพ</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item5 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">6. สุขภาพ</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item6 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">7. อื่น ๆ</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${tc.item7 || '&nbsp;'}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div class="pp6-sig" style="display:flex; justify-content:space-between; align-items:center; font-size:9pt; margin-top:6px; margin-bottom:8px; padding:0 5px;">
                        <div style="text-align:center; min-width:45%;">
                            ${teacherSigText} ครูประจำชั้น
                        </div>
                        <div style="text-align:center; min-width:45%;">
                            ${directorSigText} ผู้อำนวยการโรงเรียน
                        </div>
                    </div>

                    <div style="text-align:center; font-size:10.5pt; font-weight:bold; margin-bottom:3px; margin-top:4px;">
                        ความคิดเห็นผู้ปกครอง
                    </div>

                    <table style="width:100%; border-collapse:collapse; font-size:9pt; line-height:1.2; margin-bottom:6px;">
                        <thead>
                            <tr style="background:#fafafa;">
                                <th style="border:1px solid #000; width:36%; padding:2.5px 5px; text-align:center; font-weight:bold; font-size:9pt;">เรื่อง</th>
                                <th style="border:1px solid #000; width:64%; padding:2.5px 5px; text-align:center; font-weight:bold; font-size:9pt;">ความคิดเห็น</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">1. ความเอาใจใส่การเรียนและผลสัมฤทธิ์<br>ทางการเรียน</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item1 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">2. หน้าที่รับผิดชอบทางบ้าน</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item2 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">3. การใช้เวลาว่าง</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item3 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">4. ความสัมพันธ์กับผู้ปกครอง</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item4 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">5. อุปนิสัย-บุคลิกภาพ</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item5 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">6. สุขภาพ</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item6 || '&nbsp;'}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">7. อื่น ๆ</td>
                                <td style="border:1px solid #000; padding:2.5px 5px; vertical-align:top;">${pc.item7 || '&nbsp;'}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div class="pp6-sig" style="display:flex; justify-content:flex-end; font-size:9pt; margin-top:6px; padding-right:5px;">
                        <div style="text-align:center; min-width:45%;">
                            ${parentSigText} ผู้ปกครอง
                        </div>
                    </div>
                `;
                return div;
            }

            // PP.6 BUILDER FOR SECONDARY LEVEL (มัธยมศึกษา)
            function buildPP6SecondaryPage(p, term, room, isLast = false) {
                const div = document.createElement('div');
                div.className = 'pp6-page pp6-secondary-page' + (isLast ? ' pp6-last-page' : '');
                const breakAfter = isLast ? 'page-break-after: auto; break-after: auto;' : 'page-break-after: always; break-after: page;';
                div.style.cssText = `font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; width: 100%; max-width: 190mm; min-height: 250mm; margin: 0 auto; padding: 0; box-sizing: border-box; color: #000; position: relative; background: #fff; display: block; clear: both; page-break-inside: avoid; break-inside: avoid; ${breakAfter}`;

                const termParts = (term || '').toString().split('/');
                const termNo    = p.term || termParts[0] || '1';
                const year      = p.year || termParts[1] || '2568';

                let roomDisplay = p.room || room || '';
                let roomText = roomDisplay.replace(/มัธยมศึกษาปีที่|มัธยมศึกษา|ชั้น|ปีที่|ห้อง|ม\./g, '').trim();
                roomText = roomText.replace(/\s*\/\s*/g, '/');
                if (!/\d/.test(roomText)) {
                    let extractedGrade = '';
                    const subjList = p.subjects || [];
                    for (let s of subjList) {
                        const c = (s.code || s.subjectCodeS1 || s.subjectCode || '').toString().trim();
                        const m = c.match(/^[ก-ฮa-zA-Z]+(\d)/);
                        if (m) {
                            const d = parseInt(m[1]);
                            extractedGrade = (d >= 20 ? (d - 19) : (d >= 7 ? (d - 6) : d)).toString();
                            break;
                        }
                    }
                    roomText = extractedGrade ? (extractedGrade + '/1') : '1/1';
                } else if (!roomText.includes('/')) {
                    roomText = roomText + '/1';
                }

                const fmt = v => (v === '' || v === null || v === undefined) ? '' : v;
                const gradeStyle = g => {
                    if (!g) return '';
                    const n = parseFloat(g);
                    if (n < 1.5) return 'color:#dc2626;font-weight:bold;';
                    return 'font-weight:bold;';
                };

                const subjects = p.subjects || [];
                const subjectsBasic = subjects.filter(s => !s.category || s.category.includes('พื้นฐาน'));
                const subjectsExtra = subjects.filter(s => s.category && s.category.includes('เพิ่มเติม'));

                // เส้นตารางแบบประถม: ไม่มีเส้นคั่นแนวนอนระหว่างแถวในตาราง ยกเว้นแถวสุดท้ายของตาราง
                const renderRows = (list, isVeryLastSection = false) => list.map((s, idx) => {
                    const code = s.code || '';
                    const name = s.name || '';
                    const cred = (s.credits !== undefined && s.credits !== '' && s.credits !== null) ? parseFloat(s.credits).toFixed(1) : '';
                    const full = (s.score !== '' && s.score !== null && s.score !== undefined) ? '100' : (cred ? '100' : '');
                    const sc   = fmt(s.score);
                    const gr   = fmt(s.grade);
                    const bStyle = (isVeryLastSection && idx === list.length - 1) 
                        ? "border:1px solid #000;border-top:none;" 
                        : "border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;";
                    return `<tr>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${code}</td>
                        <td style="${bStyle}padding:2px 6px;text-align:left;">${name}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${cred}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${full}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${sc}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;${gradeStyle(gr)}">${gr}</td>
                    </tr>`;
                }).join('');

                const actList = p.activities || [
                    { name: 'แนะแนว', result: 'ผ่าน', remedial: '' },
                    { name: 'ลูกเสือ-เนตรนารี', result: 'ผ่าน', remedial: '' },
                    { name: 'ชุมนุม', result: 'ผ่าน', remedial: '' },
                    { name: 'กิจกรรมเพื่อสังคมและสาธารณประโยชน์', result: 'ผ่าน', remedial: '' }
                ];

                const actRows = actList.map((a, idx) => {
                    const bStyle = (idx === actList.length - 1) 
                        ? "border:1px solid #000;border-top:none;" 
                        : "border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;";
                    return `<tr>
                        <td style="${bStyle}padding:2px 6px;text-align:left;">${a.name}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${a.result || 'ผ่าน'}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${a.remedial || ''}</td>
                    </tr>`;
                }).join('');

                const q = p.qualityEvals || {};
                const evalText = v => {
                    if (!v) return 'ดีเยี่ยม';
                    let val = v;
                    if (typeof val === 'string' && val.trim().startsWith('{')) {
                        try {
                            const obj = JSON.parse(val);
                            if (obj.summary !== undefined && obj.summary !== null) val = obj.summary;
                        } catch(e) {}
                    } else if (typeof val === 'object' && val !== null) {
                        if (val.summary !== undefined && val.summary !== null) val = val.summary;
                    }
                    if (val == '3' || val === 3) return 'ดีเยี่ยม';
                    if (val == '2' || val === 2) return 'ดี';
                    if (val == '1' || val === 1) return 'ผ่าน';
                    if (val == '0' || val === 0) return 'ไม่ผ่าน';
                    return (val && typeof val === 'string' && val.length < 20) ? val : 'ดีเยี่ยม';
                };

                const homeroomTeacherName = p.homeroomTeacher || 'นายกัณฐกร สินเกตรา';

                div.innerHTML = `
                    <!-- ปพ.6 มุมขวาบนสุด -->
                    <div style="position:absolute; top:2mm; right:4mm; font-size:14px; font-weight:bold;">ปพ.6</div>

                    <!-- หัวรายงาน -->
                    <div class="pp6-header" style="text-align:center; margin-bottom:4px;">
                        <img src="${SCHOOL_LOGO_URL}" style="width:65px; height:65px; object-fit:contain; margin-bottom:2px;" alt="โลโก้"/>
                        <div style="font-size:15px; font-weight:normal; margin:1px 0;">โรงเรียนสีตบุตรบำรุง เขตปทุมวัน จังหวัดกรุงเทพมหานคร</div>
                        <div style="font-size:14.5px; font-weight:normal; margin:1px 0;">แบบรายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล</div>
                        <div style="font-size:14.5px; font-weight:normal; margin:1px 0;">ชั้นมัธยมศึกษาปีที่ ${roomText} ภาคเรียนที่ ${termNo} ปีการศึกษา ${year}</div>
                    </div>

                    <!-- ข้อมูลนักเรียน -->
                    <div style="display:flex; justify-content:space-between; font-size:14px; margin-bottom:4px; padding:0 4px;">
                        <span>ชื่อ - นามสกุล &nbsp;${p.name || ''}</span>
                        <span>เลขประจำตัว &nbsp;${p.id || ''}</span>
                    </div>

                    <!-- ตารางวิชาและเกรด 6 คอลัมน์ เส้นตารางและตำแหน่งข้อความแบบประถม -->
                    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:4px;">
                        <thead>
                            <tr>
                                <th rowspan="2" style="border:1px solid #000; width:14%; padding:2.5px 2px; text-align:center; font-weight:bold;">รหัสวิชา</th>
                                <th rowspan="2" style="border:1px solid #000; width:38%; padding:2.5px 4px; text-align:center; font-weight:bold;">รายวิชา</th>
                                <th rowspan="2" style="border:1px solid #000; width:16%; padding:2.5px 2px; text-align:center; font-weight:bold;">หน่วยกิต/หน่วย<br>น้ำหนัก</th>
                                <th colspan="2" style="border:1px solid #000; width:16%; padding:2px; text-align:center; font-weight:bold;">คะแนน</th>
                                <th rowspan="2" style="border:1px solid #000; width:16%; padding:2.5px 2px; text-align:center; font-weight:bold;">ระดับ<br>ผลการเรียน</th>
                            </tr>
                            <tr>
                                <th style="border:1px solid #000; width:8%; padding:2px; text-align:center; font-weight:bold;">เต็ม</th>
                                <th style="border:1px solid #000; width:8%; padding:2px; text-align:center; font-weight:bold;">ได้</th>
                            </tr>
                            <!-- รายวิชาพื้นฐาน ให้ตรงแนวกับคอลัมน์ รายวิชา เหมือนประถม -->
                            <tr>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:2.5px 6px; font-weight:bold;">รายวิชาพื้นฐาน</td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                            </tr>
                        </thead>
                        <tbody>
                            ${renderRows(subjectsBasic, false)}
                            <!-- รายวิชาเพิ่มเติม ให้ตรงแนวกับคอลัมน์ รายวิชา เหมือนประถม -->
                            <tr>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:2.5px 6px; font-weight:bold;">รายวิชาเพิ่มเติม</td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                            </tr>
                            ${renderRows(subjectsExtra, true)}
                        </tbody>
                    </table>

                    <!-- ส่วนสรุปผล 2 คอลัมน์ประกบกัน เส้นตารางแบบประถม -->
                    <table style="width:100%; border-collapse:collapse; margin-top:2px; font-size:12px;">
                        <tr>
                            <!-- ฝั่งซ้าย: กิจกรรมพัฒนาผู้เรียน + สรุปประเมินคุณภาพผู้เรียน (~62%) -->
                            <td style="width:62%; vertical-align:top; padding-right:4px;">
                                <!-- ตารางกิจกรรมพัฒนาผู้เรียน -->
                                <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:4px;">
                                    <thead>
                                        <tr>
                                            <th style="border:1px solid #000; padding:2px 4px; text-align:center; font-weight:bold;">กิจกรรมพัฒนาผู้เรียน</th>
                                            <th style="border:1px solid #000; padding:2px 4px; text-align:center; font-weight:bold; width:80px;">ผลการประเมิน</th>
                                            <th style="border:1px solid #000; padding:2px 4px; text-align:center; font-weight:bold; width:75px;">ผลซ่อมเสริม</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${actRows}
                                    </tbody>
                                </table>

                                <!-- ตารางสรุปประเมินคุณภาพผู้เรียน เส้นตารางแบบประถม -->
                                <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
                                    <thead>
                                        <tr>
                                            <th style="border:1px solid #000; padding:2px 4px; text-align:center; font-weight:bold;">สรุปประเมินคุณภาพผู้เรียน</th>
                                            <th style="border:1px solid #000; padding:2px 4px; text-align:center; font-weight:bold; width:80px;">ผลการประเมิน</th>
                                            <th style="border:1px solid #000; padding:2px 4px; text-align:center; font-weight:bold; width:75px;">ผลซ่อมเสริม</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:2px 5px;">ผลการประเมินการอ่านคิดวิเคราะห์และเขียนสื่อความ</td>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:2px 4px;">${evalText(q.c1)}</td>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:2px 4px;"></td>
                                        </tr>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:2px 5px;">ผลการประเมินคุณลักษณะอันพึงประสงค์ของสถานศึกษา</td>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:2px 4px;">${evalText(q.c2)}</td>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:2px 4px;"></td>
                                        </tr>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none; text-align:left; padding:2px 5px;">ผลการประเมินสมรรถนะสำคัญของผู้เรียน</td>
                                            <td style="border:1px solid #000;border-top:none; text-align:center; padding:2px 4px;">${evalText(q.c3)}</td>
                                            <td style="border:1px solid #000;border-top:none; text-align:center; padding:2px 4px;"></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>

                            <!-- ฝั่งขวา: สรุปผลการเรียน (~38%) เส้นตารางแบบประถม -->
                            <td style="width:38%; vertical-align:top; padding-left:4px;">
                                <table style="width:100%; border-collapse:collapse; font-size:12px;">
                                    <thead>
                                        <tr>
                                            <th colspan="2" style="border:1px solid #000; padding:2.5px 4px; text-align:center; font-weight:bold;">สรุปผลการเรียน</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:3px 6px;">ผลการเรียนเฉลี่ย</td>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:3px 6px; font-weight:bold; width:65px;">${fmt(p.gpa)}</td>
                                        </tr>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none; text-align:left; padding:3px 6px;">หน่วยกิตรวม</td>
                                            <td style="border:1px solid #000;border-top:none; text-align:center; padding:3px 6px; font-weight:bold; width:65px;">${fmt(p.totalCredits)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>
                        </tr>
                    </table>

                    <!-- ช่องเซ็นชื่อ 4 ช่อง ตามภาพ (2 แถว แถวละ 2 คน) -->
                    <div class="pp6-sig" style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:8px; text-align:center; font-size:12px;">
                        <div>
                            <div style="margin-bottom:2px;">ลงชื่อ ................................................................</div>
                            <div>( ${homeroomTeacherName} )</div>
                            <div>ครูประจำชั้น</div>
                        </div>
                        <div>
                            <div style="margin-bottom:2px;">ลงชื่อ ................................................................</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('academic_staff', 'หัวหน้าฝ่ายวัดผลและประเมินผล').formattedName : '(...........................................)'}</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('academic_staff', 'หัวหน้าฝ่ายวัดผลและประเมินผล').title : 'หัวหน้าฝ่ายวัดผลและประเมินผล'}</div>
                        </div>
                        <div style="margin-top:6px;">
                            <div style="margin-bottom:2px;">ลงชื่อ ................................................................</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_academic', 'หัวหน้าฝ่ายบริหารงานวิชาการ').formattedName : '(...........................................)'}</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_academic', 'หัวหน้าฝ่ายบริหารงานวิชาการ').title : 'หัวหน้าฝ่ายบริหารงานวิชาการ'}</div>
                        </div>
                        <div style="margin-top:6px;">
                            <div style="margin-bottom:2px;">ลงชื่อ ................................................................</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').formattedName : '(...........................................)'}</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').title : 'ผู้อำนวยการโรงเรียน'}</div>
                        </div>
                    </div>
                `;
                return div;
            }

            // EXACT ORIGINAL PP.6 BUILDER
            function buildPP6Page(p, term, room, isLast = false) {
                const div = document.createElement('div');
                div.className = 'pp6-page' + (isLast ? ' pp6-last-page' : '');
                const breakAfter = isLast ? 'page-break-after: auto; break-after: auto;' : 'page-break-after: always; break-after: page;';
                div.style.cssText = `font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; width: 190mm; max-width: 190mm; min-height: 260mm; margin: 0 auto; padding: 0; box-sizing: border-box; color: #000; position: relative; background: #fff; display: block; clear: both; page-break-inside: avoid; break-inside: avoid; ${breakAfter}`;

                const termParts = (term || '').toString().split('/');
                const termNo    = p.term || termParts[0] || '1';
                const year      = p.year || termParts[1] || '2568';

                let roomDisplay = p.room || room || '';
                let levelPrefix = 'ชั้นประถมศึกษาปีที่ ';
                if (roomDisplay.includes('เตรียมอนุบาล')) {
                    levelPrefix = 'ชั้นเตรียมอนุบาล ';
                } else if (roomDisplay.includes('อนุบาล') || roomDisplay.includes('อ.')) {
                    levelPrefix = 'ชั้นอนุบาลปีที่ ';
                } else if (roomDisplay.includes('มัธยม') || roomDisplay.includes('ม.')) {
                    levelPrefix = 'ชั้นมัธยมศึกษาปีที่ ';
                }

                let roomText = roomDisplay.replace(/ประถมศึกษาปีที่|มัธยมศึกษาปีที่|อนุบาลปีที่|เตรียมอนุบาล|ประถมศึกษา|มัธยมศึกษา|อนุบาล|ชั้น|ปีที่|ห้อง|ป\.|ม\.|อ\./g, '').trim();
                roomText = roomText.replace(/\s*\/\s*/g, '/');
                if (!/\d/.test(roomText)) {
                    let extractedGrade = '';
                    const subjList = p.subjects || [];
                    for (let s of subjList) {
                        const c = (s.subjectCodeS1 || s.subjectCode || s.code || '').toString().trim();
                        const m = c.match(/^[ก-ฮa-zA-Z]+(\d)/);
                        if (m) {
                            extractedGrade = m[1];
                            break;
                        }
                    }
                    roomText = extractedGrade ? (extractedGrade + '/1') : '1/1';
                } else if (!roomText.includes('/')) {
                    roomText = roomText + '/1';
                }

                const homeroomTeacherName = p.homeroomTeacher || 'นางสาวสุจิตรา วิทยากร';

                const fmt = v => (v === '' || v === null || v === undefined) ? '' : v;
                const gradeStyle = g => {
                    if (!g) return '';
                    const n = parseFloat(g);
                    if (n < 1.5) return 'color:#dc2626;font-weight:bold;';
                    return 'font-weight:bold;';
                };

                const getMoEHoursFront = (gradeLevel, subj) => {
                    const code = (subj.subjectCodeS1 || subj.subjectCode || '').toString().trim();
                    const name = (subj.subjectNameS1 || subj.subjectName || '').toString().trim();
                    
                    const gradeNum = parseInt((gradeLevel || '').toString().split('/')[0].replace(/[^0-9]/g, '')) || 1;
                    const isUpperPrimary = (gradeNum >= 4 && gradeNum <= 6);

                    // 1. อ้างอิงตามโครงสร้างหลักสูตรแกนกลางก่อนเป็นอันดับแรก (Priority 1)
                    if (code.includes('ท11101') || name.includes('ภาษาไทย')) return isUpperPrimary ? 160 : 200;
                    if (code.includes('ค11101') || name.includes('คณิตศาสตร์')) return isUpperPrimary ? 160 : 200;
                    if (code.includes('ว11101') || (name.includes('วิทยาศาสตร์') && !name.includes('คำนวณ'))) return 80;
                    if (code.includes('ว11102') || name.includes('วิทยาการคำนวณ') || name.includes('เทคโนโลยี')) return 40;
                    if (code.includes('ส11101') || (name.includes('สังคมศึกษา') && !name.includes('ประวัติศาสตร์'))) return 80;
                    if (code.includes('ส11102') || name.includes('ประวัติศาสตร์')) return 40;
                    if (code.includes('พ11101') || name.includes('สุขศึกษา') || name.includes('พลศึกษา')) return 80;
                    if (code.includes('ศ11101') || name.includes('ศิลปะ')) return 80;
                    if (code.includes('ง11101') || name.includes('การงาน')) return 40;
                    if (code.includes('อ11101') || (name.includes('ภาษาอังกฤษ') && !name.includes('เพิ่มเติม') && !name.includes('life'))) return isUpperPrimary ? 80 : 200;

                    // วิชาเพิ่มเติม
                    if (code.includes('ส11231') || name.includes('หน้าที่พลเมือง')) return 40;
                    if (code.includes('จ11201') || name.includes('จีนเพื่อการสื่อสาร')) return 120;
                    if (code.includes('จ11202') || name.includes('YCT')) return 80;
                    if (code.includes('อ11201') || name.includes('English for life')) return 80;

                    // 2. ถ้าไม่อยู่ในรายวิชาข้างต้น ค่อยดึงจากฐานข้อมูล
                    const p1   = parseFloat(subj.periodsS1) || 0;
                    const p2   = parseFloat(subj.periodsS2) || 0;
                    let sumP = (p1 + p2) > 0 ? (p1 + p2) : p1;
                    if (sumP > 10) return sumP;
                    if (p1 > 10) return p1;
                    if (sumP > 0 && sumP <= 10) return sumP * 40;
                    if (p1 > 0 && p1 <= 10) return p1 * 40;

                    return sumP || 40;
                };

                const subjectsBasic = (p.subjects || []).filter(s => !s.category || s.category.includes('พื้นฐาน'));
                const subjectsExtra = (p.subjects || []).filter(s => s.category && s.category.includes('เพิ่มเติม'));

                const renderRows = (list, isVeryLastSection = false) => list.map((s, idx) => {
                    const code = s.subjectCodeS1 || '';
                    const name = s.subjectNameS1 || '';
                    const gd   = (p.grades || {})[code] || {};
                    const hrs  = gd.hours !== undefined ? gd.hours : getMoEHoursFront(room, s);
                    const t1   = fmt(gd.t1);
                    const t2   = fmt(gd.t2);
                    const tot  = fmt(gd.total);
                    const gr   = fmt(gd.grade);
                    const rem  = fmt(gd.remedial);
                    const bStyle = (isVeryLastSection && idx === list.length - 1) 
                        ? "border:1px solid #000;border-top:none;" 
                        : "border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;";
                    return `<tr>
                        <td style="${bStyle}padding:2px 4px;text-align:center;overflow:hidden;word-break:break-word;">${code}</td>
                        <td style="${bStyle}padding:2px 6px;text-align:left;overflow:hidden;word-break:break-word;">${name}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${hrs}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${t1}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${t2}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${tot}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;${gradeStyle(gr)}">${gr}</td>
                        <td style="${bStyle}padding:2px 4px;text-align:center;">${rem}</td>
                    </tr>`;
                }).join('');

                const actList = p.activities || [];
                const actRows = actList.map((a, idx) => {
                    const bStyle = (idx === actList.length - 1) 
                        ? "border:1px solid #000;border-top:none;" 
                        : "border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;";
                    return `<tr>
                        <td style="${bStyle}padding:2.5px 6px;text-align:left;font-size:12.5px;overflow:hidden;word-break:break-word;">${a.name}</td>
                        <td style="${bStyle}padding:2.5px 4px;text-align:center;">${a.result||'ผ่าน'}</td>
                        <td style="${bStyle}padding:2.5px 4px;text-align:center;">${a.remedial||''}</td>
                    </tr>`;
                }).join('');

                const q = p.qualityEvals || {};
                const evalText = v => {
                    if (!v) return 'ดีเยี่ยม';
                    let val = v;
                    if (typeof val === 'string' && val.trim().startsWith('{')) {
                        try {
                            const obj = JSON.parse(val);
                            if (obj.summary !== undefined && obj.summary !== null) val = obj.summary;
                        } catch(e) {}
                    } else if (typeof val === 'object' && val !== null) {
                        if (val.summary !== undefined && val.summary !== null) val = val.summary;
                    }
                    if (val == '3' || val === 3) return 'ดีเยี่ยม';
                    if (val == '2' || val === 2) return 'ดี';
                    if (val == '1' || val === 1) return 'ผ่าน';
                    if (val == '0' || val === 0) return 'ไม่ผ่าน';
                    return (val && typeof val === 'string' && val.length < 20) ? val : 'ดีเยี่ยม';
                };

                const extraHeaderBorder = (subjectsExtra.length === 0)
                    ? "border:1px solid #000;border-top:none;"
                    : "border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;";

                div.innerHTML = `
                    <!-- ปพ.6 มุมขวาบนสุด -->
                    <div style="position:absolute; top:2mm; right:2mm; font-size:14px; font-weight:bold;">ปพ.6</div>

                    <!-- หัวรายงาน -->
                    <div class="pp6-header" style="text-align:center; margin-bottom:6px;">
                        <img src="${SCHOOL_LOGO_URL}" style="width:70px; height:70px; object-fit:contain; margin-bottom:4px;" alt="โลโก้"/>
                        <h2 style="font-size:16px; font-weight:normal; margin:2px 0;">โรงเรียนสีตบุตรบำรุง เขตปทุมวัน จังหวัดกรุงเทพมหานคร</h2>
                        <h3 style="font-size:15px; font-weight:normal; margin:2px 0;">แบบรายงานผลการพัฒนาคุณภาพผู้เรียนรายบุคคล</h3>
                        <h3 style="font-size:15px; font-weight:normal; margin:2px 0;">${levelPrefix}${roomText} ปีการศึกษา ${year}</h3>
                    </div>

                    <!-- ข้อมูลนักเรียน -->
                    <div style="display:flex; justify-content:space-between; font-size:14px; margin-bottom:6px; padding:0 2px;">
                        <span>ชื่อ – นามสกุล &nbsp;<strong>${p.name || ''}</strong></span>
                        <span>เลขประจำตัว &nbsp;<strong>${p.id || ''}</strong></span>
                    </div>

                    <!-- ตารางวิชาและเกรด -->
                    <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:6px; table-layout:fixed;">
                        <thead>
                            <tr>
                                <th rowspan="2" style="border:1px solid #000; width:12%; padding:2px; text-align:center; font-weight:bold; box-sizing:border-box;">รหัสวิชา</th>
                                <th rowspan="2" style="border:1px solid #000; width:32%; padding:2px; text-align:center; font-weight:bold; box-sizing:border-box;">รายวิชา</th>
                                <th rowspan="2" style="border:1px solid #000; width:8%; padding:2px; text-align:center; font-weight:bold; box-sizing:border-box;">ชั่วโมง<br>ต่อปี</th>
                                <th style="border:1px solid #000; width:11%; padding:2px 1px; text-align:center; font-weight:bold; font-size:12px; box-sizing:border-box;">ภาคเรียนที่ 1<br>(50)</th>
                                <th style="border:1px solid #000; width:11%; padding:2px 1px; text-align:center; font-weight:bold; font-size:12px; box-sizing:border-box;">ภาคเรียนที่ 2<br>(50)</th>
                                <th rowspan="2" style="border:1px solid #000; width:8%; padding:2px; text-align:center; font-weight:bold; box-sizing:border-box;">รวม<br>(100)</th>
                                <th rowspan="2" style="border:1px solid #000; width:8%; padding:2px; text-align:center; font-weight:bold; box-sizing:border-box;">เกรด<br>(4.0)</th>
                                <th rowspan="2" style="border:1px solid #000; width:10%; padding:2px; text-align:center; font-weight:bold; box-sizing:border-box;">ผลซ่อมเสริม</th>
                            </tr>
                            <tr></tr>
                            <!-- รายวิชาพื้นฐาน ให้ตรงแนวกับคอลัมน์ รายวิชา -->
                            <tr>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:2.5px 6px; font-weight:bold;">รายวิชาพื้นฐาน</td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                                <td style="border-left:1px solid #000;border-right:1px solid #000;border-top:none;border-bottom:none;"></td>
                            </tr>
                        </thead>
                        <tbody>
                            ${renderRows(subjectsBasic, false)}
                            <!-- รายวิชาเพิ่มเติม ให้ตรงแนวกับคอลัมน์ รายวิชา -->
                            <tr>
                                <td style="${extraHeaderBorder}"></td>
                                <td style="${extraHeaderBorder} text-align:left; padding:2.5px 6px; font-weight:bold;">รายวิชาเพิ่มเติม</td>
                                <td style="${extraHeaderBorder}"></td>
                                <td style="${extraHeaderBorder}"></td>
                                <td style="${extraHeaderBorder}"></td>
                                <td style="${extraHeaderBorder}"></td>
                                <td style="${extraHeaderBorder}"></td>
                                <td style="${extraHeaderBorder}"></td>
                            </tr>
                            ${renderRows(subjectsExtra, true)}
                        </tbody>
                    </table>

                    <!-- ตารางกิจกรรมและสรุปผลการเรียน -->
                    <table style="width:100%; border-collapse:collapse; margin-top:4px; font-size:13px; table-layout:fixed;">
                        <tr>
                            <!-- ฝั่งซ้าย: กิจกรรมพัฒนาผู้เรียน -->
                            <td style="width:58%; vertical-align:top; padding-right:4px; box-sizing:border-box;">
                                <table style="width:100%; border-collapse:collapse; font-size:13px; table-layout:fixed;">
                                    <thead>
                                        <tr>
                                            <th style="border:1px solid #000; padding:2.5px; text-align:center; font-weight:bold; width:54%; box-sizing:border-box;">กิจกรรมพัฒนาผู้เรียน</th>
                                            <th style="border:1px solid #000; padding:2.5px; text-align:center; font-weight:bold; width:24%; box-sizing:border-box;">ผลการประเมิน</th>
                                            <th style="border:1px solid #000; padding:2.5px; text-align:center; font-weight:bold; width:22%; box-sizing:border-box;">ผลซ่อมเสริม</th>
                                        </tr>
                                    </thead>
                                    <tbody>${actRows}</tbody>
                                </table>
                            </td>
                            <!-- ฝั่งขวา: สรุปผลการเรียน -->
                            <td style="width:42%; vertical-align:top; padding-left:4px; box-sizing:border-box;">
                                <table style="width:100%; border-collapse:collapse; font-size:13px; table-layout:fixed;">
                                    <thead>
                                        <tr>
                                            <th colspan="2" style="border:1px solid #000; padding:2.5px; text-align:center; font-weight:bold;">สรุปผลการเรียน</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:3px 8px; width:65%; box-sizing:border-box;">จำนวนเวลาเรียน</td>
                                            <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:3px 8px; font-weight:bold; width:35%; box-sizing:border-box;">${fmt(p.totalHours)}</td>
                                        </tr>
                                        <tr>
                                            <td style="border:1px solid #000;border-top:none; text-align:left; padding:3px 8px; width:65%; box-sizing:border-box;">ผลการเรียนเฉลี่ย</td>
                                            <td style="border:1px solid #000;border-top:none; text-align:center; padding:3px 8px; font-weight:bold; width:35%; box-sizing:border-box;">${fmt(p.gpa)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>
                        </tr>
                    </table>

                    <!-- ตารางสรุปประเมินคุณภาพผู้เรียน -->
                    <table style="width:100%; border-collapse:collapse; margin-top:4px; font-size:13px; table-layout:fixed;">
                        <thead>
                            <tr>
                                <th style="border:1px solid #000; padding:3px 6px; text-align:center; font-weight:bold; width:68%; box-sizing:border-box;">สรุปประเมินคุณภาพผู้เรียน</th>
                                <th style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold; width:17%; box-sizing:border-box;">ผลการประเมิน</th>
                                <th style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold; width:15%; box-sizing:border-box;">ผลซ่อมเสริม</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:3px 6px; font-size:12px; word-break:break-word; box-sizing:border-box;">ผลการประเมินการอ่านคิดวิเคราะห์และเขียนสื่อความ</td>
                                <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:3px; font-weight:bold; box-sizing:border-box;">${evalText(q.c2)}</td>
                                <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:3px; box-sizing:border-box;"></td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:left; padding:3px 6px; font-size:12px; word-break:break-word; box-sizing:border-box;">ผลการประเมินคุณลักษณะอันพึงประสงค์ของสถานศึกษา</td>
                                <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:3px; font-weight:bold; box-sizing:border-box;">${evalText(q.c1)}</td>
                                <td style="border:1px solid #000;border-top:none;border-bottom:none; text-align:center; padding:3px; box-sizing:border-box;"></td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000;border-top:none; text-align:left; padding:3px 6px; font-size:12px; word-break:break-word; box-sizing:border-box;">ผลการประเมินสมรรถนะสำคัญของผู้เรียน</td>
                                <td style="border:1px solid #000;border-top:none; text-align:center; padding:3px; font-weight:bold; box-sizing:border-box;">${evalText(q.c3)}</td>
                                <td style="border:1px solid #000;border-top:none; text-align:center; padding:3px; box-sizing:border-box;"></td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- ช่องเซ็นชื่อ 4 ช่อง -->
                    <div class="pp6-sig" style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; text-align:center; font-size:12.5px;">
                        <div>
                            <div style="margin-bottom:2px;">ลงชื่อ .....................................................</div>
                            <div>( ${homeroomTeacherName} )</div>
                            <div>ครูประจำชั้น</div>
                        </div>
                        <div>
                            <div style="margin-bottom:2px;">ลงชื่อ .....................................................</div>
                            <div>( นางอังคณา พรของอินทร์ )</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('academic_staff', 'หัวหน้าฝ่ายวัดผลและประเมินผล').title : 'หัวหน้าฝ่ายวัดผลและประเมินผล'}</div>
                        </div>
                        <div style="margin-top:4px;">
                            <div style="margin-bottom:2px;">ลงชื่อ .....................................................</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_academic', 'หัวหน้าฝ่ายบริหารงานวิชาการ').formattedName : '(...........................................)'}</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('head_academic', 'หัวหน้าฝ่ายบริหารงานวิชาการ').title : 'หัวหน้าฝ่ายบริหารงานวิชาการ'}</div>
                        </div>
                        <div style="margin-top:4px;">
                            <div style="margin-bottom:2px;">ลงชื่อ .....................................................</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').formattedName : '(...........................................)'}</div>
                            <div>${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').title : 'ผู้อำนวยการโรงเรียน'}</div>
                        </div>
                    </div>
                `;
                return div;
            }

            // ─── DIRECT EMBED / IFRAME VIEWER MODE ───
            function downloadCurrentPP6AsPDF() {
                const area = document.getElementById('pp6-print-area');
                if (!area || !area.innerHTML.trim()) {
                    alert('ไม่มีข้อมูลสำหรับสร้าง PDF');
                    return;
                }
                const btn = document.getElementById('pp6EmbedDownloadPdfBtn');
                if (btn) { btn.disabled = true; btn.innerText = 'กำลังสร้าง PDF...'; }
                const opt = {
                    margin: [10, 10, 10, 10],
                    filename: 'รายงาน_ปพ6.pdf',
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2.5, useCORS: true, letterRendering: false, logging: false },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                };
                if (typeof html2pdf !== 'undefined') {
                    html2pdf().set(opt).from(area).save().then(() => {
                        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> ดาวน์โหลด PDF'; }
                    }).catch(err => {
                        alert('สร้าง PDF ไม่สำเร็จ: ' + err);
                        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> ดาวน์โหลด PDF'; }
                    });
                } else {
                    window.print();
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> ดาวน์โหลด PDF'; }
                }
            }
            window.downloadCurrentPP6AsPDF = downloadCurrentPP6AsPDF;

            function checkAndInitPP6EmbedMode() {
                let params = {};
                try {
                    const cfgEl = document.getElementById('serverEmbedConfig');
                    if (cfgEl && cfgEl.getAttribute('data-params')) {
                        params = JSON.parse(decodeURIComponent(cfgEl.getAttribute('data-params')));
                    }
                } catch(e) {}

                try {
                    if (typeof window !== 'undefined' && window.location && window.location.search) {
                        const urlParams = new URLSearchParams(window.location.search);
                        if (urlParams.has('view') || urlParams.has('studentId') || urlParams.has('action')) {
                            params.view = params.view || urlParams.get('view') || urlParams.get('action') || '';
                            params.studentId = params.studentId || urlParams.get('studentId') || urlParams.get('id') || '';
                            params.term = params.term || urlParams.get('term') || '1';
                            params.year = params.year || urlParams.get('year') || '2569';
                            params.mode = params.mode || urlParams.get('mode') || 'report';
                            params.autoPrint = params.autoPrint || urlParams.get('print') || urlParams.get('autoPrint') || '';
                            params.download = params.download || urlParams.get('download') || '';
                        }
                    }
                } catch(e) {}

                if (!params || !params.studentId || (params.view !== 'pp6' && params.view !== 'view_pp6')) {
                    return; // Normal dashboard mode
                }

                // Activate Embed Mode
                document.body.classList.add('embed-mode');
                hideAllSections();
                const pp6Setup = document.getElementById('pp6-setup-section');
                if (pp6Setup) pp6Setup.style.display = 'none';
                const pp6Report = document.getElementById('pp6-report-section');
                if (pp6Report) pp6Report.style.display = 'block';

                // Configure Embed Controls Toolbar
                const embedControls = document.getElementById('pp6EmbedFilterControls');
                if (embedControls) embedControls.style.display = 'flex';

                const termSel = document.getElementById('pp6EmbedTermSelect');
                const yearSel = document.getElementById('pp6EmbedYearSelect');
                const modeSel = document.getElementById('pp6EmbedModeSelect');

                if (termSel && params.term) termSel.value = params.term;
                if (yearSel && params.year) {
                    const yrStr = params.year.toString().trim();
                    let found = false;
                    for (let i = 0; i < yearSel.options.length; i++) {
                        if (yearSel.options[i].value === yrStr) {
                            found = true;
                            break;
                        }
                    }
                    if (!found) {
                        const opt = new Option(yrStr, yrStr);
                        yearSel.add(opt);
                    }
                    yearSel.value = yrStr;
                }
                if (modeSel && params.mode) modeSel.value = params.mode;

                const runRender = function() {
                    const t = termSel ? termSel.value : (params.term || '1');
                    const y = yearSel ? yearSel.value : (params.year || '2569');
                    const m = modeSel ? modeSel.value : (params.mode || 'report');
                    const sid = params.studentId;
                    const termParam = t + '/' + y;
                    const shouldPrint = (params.autoPrint === '1' || params.autoPrint === 'true');
                    const shouldDownload = (params.download === '1' || params.download === 'true' || params.action === 'download_pdf');

                    if (shouldDownload) {
                        const area = document.getElementById('pp6-print-area');
                        if (area && !document.getElementById('dlStatusBanner')) {
                            area.insertAdjacentHTML('beforebegin', '<div id="dlStatusBanner" style="background:#ecfdf5; border:1px solid #10b981; color:#065f46; padding:10px 16px; border-radius:8px; margin-bottom:12px; font-weight:600; display:flex; align-items:center; gap:8px;"><i class="fa-solid fa-circle-check" style="font-size:18px; color:#10b981;"></i> <span>กำลังจัดเตรียมเอกสารและดาวน์โหลดไฟล์ PDF อัตโนมัติ... (หากการดาวน์โหลดไม่เริ่มขึ้น กรุณากดปุ่ม \"ดาวน์โหลดไฟล์ PDF\" ด้านบน)</span></div>');
                        }
                    }

                    if (m === 'comments') {
                        currentPP6Mode = 'comments';
                        lastPP6Params = { ids: [sid], room: '', term: t, year: y, grade: '', mode: 'comments' };
                        loadAndRenderPP6Comments([sid], '', t, y, '', shouldPrint, shouldDownload);
                    } else {
                        currentPP6Mode = 'report';
                        lastPP6Params = { ids: [sid], room: '', term: termParam, year: y, grade: '', mode: 'report' };
                        loadAndRenderPP6([sid], '', termParam, shouldPrint, y, '', shouldDownload);
                    }
                };

                if (termSel) termSel.addEventListener('change', runRender);
                if (yearSel) yearSel.addEventListener('change', runRender);
                if (modeSel) modeSel.addEventListener('change', runRender);

                // Initial render for the student
                runRender();
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', checkAndInitPP6EmbedMode);
            } else {
                setTimeout(checkAndInitPP6EmbedMode, 50);
            }

        })();
        // ─── end PP6 ───

        (function initDocumentsPortalNav() {
            function applyDocView(view) {
                if (!view) return;
                if (view !== 'pp5' && typeof stopPP5Realtime === 'function') stopPP5Realtime();
                var pp5Rep = document.getElementById('pp5-academic-report-section');
                if (pp5Rep && view !== 'pp5') pp5Rep.style.display = 'none';
                var pp5Setup = document.getElementById('pp5-academic-setup-section');
                if (pp5Setup && view !== 'pp5') pp5Setup.style.display = 'none';
                if (view === 'dashboard') {
                    if (typeof showSection === 'function') {
                        showSection('dashboard');
                        return;
                    }
                }
                var btnId = null;
                if (view === 'pp5-roll') btnId = 'btnOpenPP5';
                else if (view === 'pp1') btnId = 'btnOpenPP1';
                else if (view === 'pp5') btnId = 'btnOpenPP5Academic';
                else if (view === 'pp6') btnId = 'btnOpenPP6';
                else if (view === 'settings') btnId = 'btnOpenSettings';
                if (!btnId) return;
                var btn = document.getElementById(btnId);
                if (btn) btn.click();
            }
            window.__applyDocumentsInitialView = function() {
                var v = (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') ? window.SitabutrSSO.getView() : '';
                if (!v && document.body && document.body.classList.contains('embedded-in-portal')) v = 'pp5';
                if (v && v !== 'dashboard') applyDocView(v);
            };
            window.addEventListener('sitabutr:nav', function(ev) {
                var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
                applyDocView(v);
            });
        })();
