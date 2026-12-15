        // Global Error Handler to catch & display errors gracefully
        window.addEventListener('error', function(event) {
            console.error('[Global Protected Error Caught]:', event.error || event.message);
            try {
                if (typeof showSlideToast === 'function') {
                    showSlideToast('ข้อผิดพลาดระบบ', (event.error && event.error.message) ? event.error.message : event.message, 'error', 7000);
                }
            } catch(e) {}
        });

        // Safe DOM Helper Functions
        // ระบบห้ามตัดศูนย์: คงเลข 0 นำหน้าเสมอ
        function normalizeStudentId(str) {
            if (str === undefined || str === null || str === '') return '';
            let s = String(str).trim();
            const digits = s.replace(/\D/g, '');
            if (!digits) return s;
            if (digits.length > 0 && digits.length < 5) {
                return digits.padStart(5, '0');
            }
            return digits;
        }

        function getElVal(id) {
            const el = document.getElementById(id);
            return el ? String(el.value || '').trim() : '';
        }
        function setElText(id, text) {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        }
        function setElHtml(id, content) {
            const el = document.getElementById(id);
            if (el) el.innerHTML = content;
        }

        // Slide-in Toast Notification from Right
        function showSlideToast(title, message, type, duration) {
            type = type || 'success';
            duration = duration || 3500;
            let container = document.getElementById('toastNotificationContainer');
            if (!container) {
                container = document.createElement('div');
                container.id = 'toastNotificationContainer';
                container.className = 'toast-notification-container';
                document.body.appendChild(container);
            }

            const toast = document.createElement('div');
            toast.className = 'slide-toast toast-' + type;
            
            let iconClass = 'fa-solid fa-circle-check';
            let iconColor = '#10b981';
            let borderColor = '#10b981';
            if (type === 'error') {
                iconClass = 'fa-solid fa-circle-xmark';
                iconColor = '#ef4444';
                borderColor = '#ef4444';
            } else if (type === 'warning') {
                iconClass = 'fa-solid fa-triangle-exclamation';
                iconColor = '#f59e0b';
                borderColor = '#f59e0b';
            } else if (type === 'info') {
                iconClass = 'fa-solid fa-circle-info';
                iconColor = '#0284c7';
                borderColor = '#0284c7';
            }

            toast.style.borderLeftColor = borderColor;

            toast.innerHTML = 
                '<div style="font-size: 24px; color: ' + iconColor + '; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">' +
                    '<i class="' + iconClass + '"></i>' +
                '</div>' +
                '<div style="flex: 1; min-width: 0;">' +
                    '<div style="font-weight: 700; font-size: 15px; color: #0f172a; margin-bottom: 2px;">' + title + '</div>' +
                    '<div style="font-size: 13px; color: #475569; line-height: 1.4; word-break: break-word;">' + message + '</div>' +
                '</div>' +
                '<button type="button" style="background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 16px; padding: 4px; display: flex; align-items: center;" onclick="this.parentElement.remove()">' +
                    '<i class="fa-solid fa-xmark"></i>' +
                '</button>';

            container.appendChild(toast);

            setTimeout(function() {
                toast.classList.add('hiding');
                setTimeout(function() {
                    if (toast.parentElement) {
                        toast.remove();
                    }
                }, 360);
            }, duration);
        }

        let currentStudents = [];
        let currentMode = ''; 
        let currentStep = 'mode'; // mode, setup, attendance

        // DOM Elements
        const attendanceDate = document.getElementById('attendanceDate');
        const currentDateSpan = document.getElementById('currentDate');
        const roomSelect = document.getElementById('roomSelect');
        const subjectSelect = document.getElementById('subjectSelect');
        const teacherSelect = document.getElementById('teacherSelect');
        const teachingContent = document.getElementById('teachingContent');
        
        const subjectPrintActions = document.getElementById('subject-print-actions');
        const btnPrintDailyReport = document.getElementById('btnPrintDailyReport');
        const btnPrintTermReport = document.getElementById('btnPrintTermReport');
        
        const subjectFields = document.getElementById('subject-fields');
        
        const btnModeHomeroom = document.getElementById('btn-mode-homeroom');
        const btnModeSubject = document.getElementById('btn-mode-subject');
        const btnHomeHeader = document.getElementById('btnHomeHeader');
        
        const modeSection = document.getElementById('mode-section');
        const setupSection = document.getElementById('setup-section');
        const setupTitle = document.getElementById('setup-title');
        
        const loadStudentsBtn = document.getElementById('loadStudentsBtn');
        const backToModeBtn = document.getElementById('backToModeBtn');
        
        const attendanceSection = document.getElementById('attendance-section');
        const loadingSection = document.getElementById('loading');
        
        const classTitle = document.getElementById('class-title');
        const studentList = document.getElementById('student-list');
        const backBtn = document.getElementById('backBtn');
        const submitBtn = document.getElementById('submitBtn');
        const markAllPresentBtn = document.getElementById('markAllPresent');
        
        const statusModal = document.getElementById('statusModal');
        const closeModalBtn = document.getElementById('closeModalBtn');
        
        const isHolidayCheckbox = document.getElementById('isHolidayCheckbox');
        const holidayRemarkGroup = document.getElementById('holiday-remark-group');
        const holidayRemark = document.getElementById('holidayRemark');
        const holidaySection = document.getElementById('holiday-section');

        // Sidebar link elements
        const navModeLink = document.getElementById('nav-mode-link');
        const navHomeroomLink = document.getElementById('nav-homeroom-link');
        const navSubjectLink = document.getElementById('nav-subject-link');

        // Initialize
        document.addEventListener('DOMContentLoaded', () => {
            const today = new Date();
            currentDateSpan.textContent = today.toLocaleDateString('th-TH', { 
                year: 'numeric', month: 'long', day: 'numeric' 
            });
            
            // Initialize Flatpickr for Date Input
            flatpickr("#attendanceDate", {
                locale: "th",
                dateFormat: "Y-m-d", // Hidden real value (YYYY-MM-DD)
                altInput: true,
                defaultDate: "today",
                formatDate: (date, format, locale) => {
                    if (format === "thai") {
                        const d = String(date.getDate()).padStart(2, '0');
                        const m = String(date.getMonth() + 1).padStart(2, '0');
                        const y = date.getFullYear() + 543;
                        return `${d}/${m}/${y}`;
                    }
                    return flatpickr.formatDate(date, format);
                },
                altFormat: "thai"
            });
            
            // Period selector chips toggle
            const periodChips = document.querySelectorAll('.period-chip');
            periodChips.forEach(chip => {
                chip.addEventListener('click', () => {
                    chip.classList.toggle('selected');
                });
            });
            
            // Load Data from ฐานข้อมูลกลาง
            if (typeof google !== 'undefined' && google.script) {
                loadingSection.style.display = 'block';
                modeSection.style.display = 'none';
                
                google.script.run
                    .withSuccessHandler(function(data) {
                        try {
                            console.log("Initial Data loaded:", data);
                            if (!data) throw new Error("Data is null or undefined");
                            
                            loadOptions(roomSelect, data.rooms || []);
                            loadOptions(subjectSelect, data.subjects || []);
                            loadOptions(teacherSelect, data.teachers || []);
                            window._myTeacherName = data.myTeacherName || '';
                            window._myHomeroomRooms = Array.isArray(data.myHomeroomRooms) ? data.myHomeroomRooms : [];
                            if (window._myTeacherName) {
                              const tOpts = Array.from(teacherSelect.options || []);
                              const mOpt = tOpts.find(o => o.value && (o.value === window._myTeacherName || o.value.includes(window._myTeacherName) || window._myTeacherName.includes(o.value)));
                              if (mOpt) teacherSelect.value = mOpt.value;
                              const tcName = document.getElementById('tc_teacher_name');
                              if (tcName && !tcName.value) tcName.value = window._myTeacherName;
                            }
                            if (window._myHomeroomRooms.length > 0 && roomSelect) {
                              roomSelect.value = window._myHomeroomRooms[0];
                            }
                            
                            // เก็บ URL สำหรับเปิดพอร์ทัลกรอกคะแนน
                            if (data.webAppUrl) window._webAppUrl = data.webAppUrl;
                            
                            loadingSection.style.display = 'none';
                            modeSection.style.display = 'block';
                            updateSidebarMenu('mode');
                            applyInitialAttendanceView();
                        } catch (e) {
                            console.error(e);
                            alert('เกิดข้อผิดพลาดขณะเตรียมข้อมูลเริ่มต้น: ' + e.message);
                            loadingSection.style.display = 'none';
                            modeSection.style.display = 'block';
                            updateSidebarMenu('mode');
                            applyInitialAttendanceView();
                        }
                    })
                    .withFailureHandler(function(error) {
                        console.error(error);
                        alert('ไม่สามารถโหลดข้อมูลจากฐานข้อมูลได้: ' + error.message);
                        loadingSection.style.display = 'none';
                        modeSection.style.display = 'block';
                        updateSidebarMenu('mode');
                        applyInitialAttendanceView();
                    })
                    .getInitialData();
            } else {
                // Mock data loading for local template testing
                console.log("Running in offline/local mock mode");
                const mockRooms = ["ม.1/1", "ม.1/2", "ม.2/1", "ม.3/1", "ม.4/1", "ม.5/1", "ม.6/1"];
                const mockSubjects = ["คณิตศาสตร์", "ภาษาไทย", "วิทยาศาสตร์", "ภาษาอังกฤษ", "สังคมศึกษา"];
                const mockTeachers = ["ครูสมศรี เรียนดี", "ครูมานะ ขยัน", "ครูสุดา น่ารัก"];
                
                loadOptions(roomSelect, mockRooms);
                loadOptions(subjectSelect, mockSubjects);
                loadOptions(teacherSelect, mockTeachers);
                updateSidebarMenu('mode');
                applyInitialAttendanceView();
            }
        });

        function navigateAttendanceView(view) {
            const viewMap = {
                'mode': 'nav-mode-link',
                'homeroom': 'nav-homeroom-link',
                'subject': 'nav-subject-link',
                'pp5-c1': 'nav-pp5-c1-link',
                'pp5-c2': 'nav-pp5-c2-link',
                'pp5-c3': 'nav-pp5-c3-link',
                'student-comments': 'nav-student-comments-link'
            };
            const targetId = viewMap[view];
            if (!targetId) return;
            const el = document.getElementById(targetId);
            if (el) el.click();
        }

        function applyInitialAttendanceView() {
            const initialView = window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function' ? window.SitabutrSSO.getView() : '';
            if (initialView) navigateAttendanceView(initialView);
        }

        window.addEventListener('sitabutr:nav', function(e) {
            if (e && e.detail && e.detail.view) {
                navigateAttendanceView(e.detail.view);
            }
        });

        function loadOptions(selectElement, optionsArray) {
            // Clear current options except first
            while (selectElement.options.length > 1) {
                selectElement.remove(1);
            }
            optionsArray.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt;
                option.textContent = opt;
                selectElement.appendChild(option);
            });
        }
        
        // Mode Selection Helper functions
        function selectHomeroomMode() {
            currentMode = 'homeroom';
            currentStep = 'setup';
            if (window._myHomeroomRooms && window._myHomeroomRooms.length > 0 && roomSelect && !roomSelect.value) {
                roomSelect.value = window._myHomeroomRooms[0];
            }
            modeSection.style.display = 'none';
            attendanceSection.style.display = 'none';
            setupSection.style.display = 'block';
            const pp5c = document.getElementById('pp5Container'); if(pp5c) pp5c.style.display = 'none'; const sc = document.getElementById('studentCommentsContainer'); if(sc) sc.style.display = 'none';
            btnHomeHeader.style.display = 'inline-block';
            
            setupTitle.innerHTML = '<i class="fa-solid fa-users-rays"></i> ตั้งค่าการเช็คชื่อโฮมรูม';
            subjectFields.style.display = 'none';
            subjectPrintActions.style.display = 'none';
            
            loadStudentsBtn.style.display = 'block';
            updateSidebarMenu('homeroom');
        }
        
        function selectSubjectMode() {
            currentMode = 'subject';
            currentStep = 'setup';
            modeSection.style.display = 'none';
            attendanceSection.style.display = 'none';
            setupSection.style.display = 'block';
            const pp5c = document.getElementById('pp5Container'); if(pp5c) pp5c.style.display = 'none'; const sc = document.getElementById('studentCommentsContainer'); if(sc) sc.style.display = 'none';
            btnHomeHeader.style.display = 'inline-block';
            
            setupTitle.innerHTML = '<i class="fa-solid fa-book-open"></i> ตั้งค่าการเช็คชื่อรายวิชา';
            subjectFields.style.display = 'flex';
            subjectPrintActions.style.display = 'flex';
            
            loadStudentsBtn.style.display = 'block';
            updateSidebarMenu('subject');

            // โหลดวิชาตามห้องที่เลือกปัจจุบัน
            if (roomSelect.value) loadSubjectsByRoom(roomSelect.value);
        }

        // โหลดวิชาจากหลักสูตรตามห้องเรียน
        function loadSubjectsByRoom(room) {
            if (!room || typeof google === 'undefined' || !google.script) return;
            subjectSelect.innerHTML = '<option value="">-- กำลังโหลดรายวิชา... --</option>';
            subjectSelect.disabled = true;
            google.script.run
                .withSuccessHandler(function(subjects) {
                    subjectSelect.innerHTML = '<option value="">-- กรุณาเลือกรายวิชา --</option>';
                    if (subjects && subjects.length > 0) {
                        subjects.forEach(function(s) {
                            const opt = document.createElement('option');
                            opt.value = s.code || s.label;
                            opt.textContent = s.label;
                            subjectSelect.appendChild(opt);
                        });
                    } else {
                        subjectSelect.innerHTML = '<option value="">-- ไม่พบวิชาในหลักสูตร --</option>';
                    }
                    subjectSelect.disabled = false;
                })
                .withFailureHandler(function(err) {
                    subjectSelect.innerHTML = '<option value="">-- โหลดวิชาไม่สำเร็จ --</option>';
                    subjectSelect.disabled = false;
                    console.error('loadSubjectsByRoom error:', err);
                })
                .getSubjectsByRoom(room);
        }

        // เมื่อเปลี่ยนห้อง และอยู่ใน subject mode ให้โหลดวิชาใหม่
        roomSelect.addEventListener('change', function() {
            if (currentMode === 'subject') {
                loadSubjectsByRoom(this.value);
            }
        });



        btnModeHomeroom.addEventListener('click', selectHomeroomMode);
        btnModeSubject.addEventListener('click', selectSubjectMode);

        function goHome() {
            currentMode = '';
            currentStep = 'mode';
            setupSection.style.display = 'none';
            attendanceSection.style.display = 'none';
            modeSection.style.display = 'block';
            const pp5c = document.getElementById('pp5Container'); if(pp5c) pp5c.style.display = 'none'; const sc = document.getElementById('studentCommentsContainer'); if(sc) sc.style.display = 'none';
            btnHomeHeader.style.display = 'none';
            
            // ล้างค่าข้อมูลของคาบเรียนและเนื้อหาการสอน
            document.querySelectorAll('.period-chip').forEach(chip => chip.classList.remove('selected'));
            if (teachingContent) {
                teachingContent.value = '';
            }
            updateSidebarMenu('mode');
        }
        
        backToModeBtn.addEventListener('click', goHome);
        btnHomeHeader.addEventListener('click', goHome);

        // Holiday Checkbox Logic
        isHolidayCheckbox.addEventListener('change', (e) => {
            if(e.target.checked) {
                holidayRemarkGroup.style.display = 'block';
                const holidayRadios = document.querySelectorAll('input[type="radio"][value="holiday"]');
                holidayRadios.forEach(radio => radio.checked = true);
            } else {
                holidayRemarkGroup.style.display = 'none';
                holidayRemark.value = '';
                const presentRadios = document.querySelectorAll('input[type="radio"][value="present"]');
                presentRadios.forEach(radio => radio.checked = true);
            }
        });

        // Load Students (for Attendance)
        loadStudentsBtn.addEventListener('click', () => {
            const room = roomSelect.value;
            const subject = subjectSelect.value;
            const teacher = teacherSelect.value;
            const dateStr = attendanceDate.value;

            if (!dateStr) {
                alert('กรุณาเลือกวันที่');
                return;
            }
            if (!room) {
                alert('กรุณาเลือกห้องเรียน');
                return;
            }
            
            let periodStr = "";
            if (currentMode === 'subject') {
                if (!subject) { alert('กรุณาเลือกรายวิชา'); return; }
                if (!teacher) { alert('กรุณาเลือกครูผู้สอน'); return; }
                periodStr = getSelectedPeriods();
                if (!periodStr) { alert('กรุณาเลือกคาบเรียนที่สอน'); return; }
            }

            setupSection.style.display = 'none';
            loadingSection.style.display = 'block';

            let titleText = `<i class="fa-solid fa-list-check"></i> รายชื่อนักเรียนห้อง ${room}`;
            if (currentMode === 'subject') {
                titleText += ` (${subject})`;
                holidaySection.style.display = 'none';
            } else {
                titleText += ` (โฮมรูม)`;
                holidaySection.style.display = 'block';
                isHolidayCheckbox.checked = false;
                holidayRemarkGroup.style.display = 'none';
                holidayRemark.value = '';
            }

            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(response) {
                        currentStudents = response.students;
                        renderStudentList(titleText, response.attendanceRecords || {});
                        
                        if (currentMode === 'subject') {
                            if (response.period) {
                                selectPeriodsFromString(response.period);
                            }
                            if (response.content) {
                                teachingContent.value = response.content;
                            }
                        }
                        
                        currentStep = 'attendance';
                        loadingSection.style.display = 'none';
                        attendanceSection.style.display = 'block';
                        updateSidebarMenu(currentMode);
                    })
                    .withFailureHandler(function(error) {
                        alert('เกิดข้อผิดพลาดในการดึงข้อมูลนักเรียนและข้อมูลการเช็คชื่อ: ' + error.message);
                        loadingSection.style.display = 'none';
                        setupSection.style.display = 'block';
                        currentStep = 'setup';
                        updateSidebarMenu(currentMode);
                    })
                    .getStudentsAndAttendance(room, dateStr, currentMode, subject, teacher, periodStr);
            } else {
                // Offline fallback testing
                setTimeout(() => {
                    currentStudents = [
                        { id: "1001", number: "1", name: "เด็กชายสมชาย ใจดี" },
                        { id: "1002", number: "2", name: "เด็กหญิงสมหญิง รักเรียน" },
                        { id: "1003", number: "3", name: "เด็กชายวิชัย เก่งกล้า" },
                        { id: "1004", number: "4", name: "เด็กหญิงวิภา สดใส" }
                    ];
                    renderStudentList(titleText, {});
                    currentStep = 'attendance';
                    loadingSection.style.display = 'none';
                    attendanceSection.style.display = 'block';
                    updateSidebarMenu(currentMode);
                }, 800);
            }
        });

        backBtn.addEventListener('click', () => {
            currentStep = 'setup';
            attendanceSection.style.display = 'none';
            setupSection.style.display = 'block';
            updateSidebarMenu(currentMode);
        });

        markAllPresentBtn.addEventListener('click', () => {
            isHolidayCheckbox.checked = false;
            holidayRemarkGroup.style.display = 'none';
            const presentRadios = document.querySelectorAll('input[type="radio"][value="present"]');
            presentRadios.forEach(radio => radio.checked = true);
        });

        submitBtn.addEventListener('click', () => {
            const results = [];
            let allChecked = true;
            const isHoliday = isHolidayCheckbox.checked;
            const remarkText = holidayRemark.value.trim();

            let periodVal = "";
            let contentVal = "";
            if (currentMode === 'subject') {
                periodVal = getSelectedPeriods();
                contentVal = teachingContent.value.trim();
                
                if (!periodVal) {
                    alert('กรุณาเลือกคาบเรียนที่สอน');
                    return;
                }
                if (!contentVal) {
                    alert('กรุณากรอกเนื้อหาการสอน');
                    return;
                }
            }

            currentStudents.forEach(student => {
                const radios = document.getElementsByName(`status-${student.id}`);
                let selectedStatus = null;
                for (const radio of radios) {
                    if (radio.checked) {
                        selectedStatus = radio.value;
                        break;
                    }
                }

                if (selectedStatus) {
                    let thStatus = "";
                    if(selectedStatus === "present") thStatus = "มา";
                    else if(selectedStatus === "late") thStatus = "สาย";
                    else if(selectedStatus === "leave") thStatus = "ลา";
                    else if(selectedStatus === "absent") thStatus = "ขาด";
                    else if(selectedStatus === "holiday") thStatus = "วันหยุด";

                    results.push({
                        date: attendanceDate.value,
                        mode: currentMode,
                        subject: currentMode === 'subject' ? subjectSelect.value : 'โฮมรูม',
                        teacher: currentMode === 'subject' ? teacherSelect.value : '-',
                        roomId: roomSelect.value,
                        studentId: student.id,
                        studentNumber: student.number,
                        studentName: student.name,
                        status: thStatus,
                        remark: (isHoliday && thStatus === "วันหยุด") ? remarkText : "",
                        period: periodVal,
                        content: contentVal
                    });
                } else {
                    allChecked = false;
                }
            });

            if (!allChecked) { alert('กรุณาเช็คชื่อนักเรียนให้ครบทุกคน'); return; }
            if (isHoliday && remarkText === "") { alert('กรุณาระบุหมายเหตุวันหยุด'); return; }

            attendanceSection.style.display = 'none';
            loadingSection.style.display = 'block';

            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(response) {
                        loadingSection.style.display = 'none';
                        goHome();
                        showModal('success', 'บันทึกสำเร็จ', 'ข้อมูลการเช็คชื่อถูกบันทึกลงระบบ Sheets เรียบร้อยแล้ว');
                    })
                    .withFailureHandler(function(error) {
                        loadingSection.style.display = 'none';
                        attendanceSection.style.display = 'block';
                        showModal('error', 'เกิดข้อผิดพลาด', 'ไม่สามารถบันทึกข้อมูลได้: ' + error.message);
                    })
                    .submitAttendance(results);
            } else {
                // Mock submit
                setTimeout(() => {
                    loadingSection.style.display = 'none';
                    goHome();
                    showModal('success', 'บันทึกสำเร็จ (ระบบจำลอง)', 'ข้อมูลเช็คชื่อสำเร็จแล้ว');
                }, 1000);
            }
        });

        closeModalBtn.addEventListener('click', () => {
            statusModal.style.display = 'none';
        });

        // Utils
        function renderStudentList(title, records = {}) {
            classTitle.innerHTML = title;
            studentList.innerHTML = '';
            
            let isAnyHoliday = false;
            let holidayRemarkText = '';

            currentStudents.forEach(student => {
                const tr = document.createElement('tr');
                const rec = records[student.id];
                const status = rec ? rec.status : '';
                const remark = rec ? rec.remark : '';
                
                if (status === 'วันหยุด') {
                    isAnyHoliday = true;
                    if (remark) holidayRemarkText = remark;
                }

                tr.innerHTML = `
                    <td class="text-center" style="font-weight: 600; color: var(--primary-navy);">${student.number}</td>
                    <td>
                        <div style="font-weight: 500;">${student.name} ${rec && rec.isPreFilled ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;background:#e0f2fe;color:#0369a1;font-size:11px;font-weight:700;"><i class="fa-solid fa-camera"></i> ${rec.remark || 'สแกนหน้าแล้ว'}</span>` : ''}</div>
                        <div style="font-size: 11px; color: var(--text-muted);">รหัสประจำตัว: ${student.id}</div>
                    </td>
                    <td class="text-center">
                        <div class="status-group">
                            <div class="status-option">
                                <input type="radio" id="present-${student.id}" name="status-${student.id}" value="present" ${status === 'มา' || status === '' ? 'checked' : ''}>
                                <label class="status-label" for="present-${student.id}"><i class="fa-solid fa-circle-check"></i> มา</label>
                            </div>
                            <div class="status-option">
                                <input type="radio" id="late-${student.id}" name="status-${student.id}" value="late" ${status === 'สาย' ? 'checked' : ''}>
                                <label class="status-label" for="late-${student.id}"><i class="fa-solid fa-clock"></i> สาย</label>
                            </div>
                            <div class="status-option">
                                <input type="radio" id="leave-${student.id}" name="status-${student.id}" value="leave" ${status === 'ลา' ? 'checked' : ''}>
                                <label class="status-label" for="leave-${student.id}"><i class="fa-solid fa-envelope"></i> ลา</label>
                            </div>
                            <div class="status-option">
                                <input type="radio" id="absent-${student.id}" name="status-${student.id}" value="absent" ${status === 'ขาด' ? 'checked' : ''}>
                                <label class="status-label" for="absent-${student.id}"><i class="fa-solid fa-circle-xmark"></i> ขาด</label>
                            </div>
                            <div class="status-option" style="${currentMode === 'homeroom' ? '' : 'display:none;'}">
                                <input type="radio" id="holiday-${student.id}" name="status-${student.id}" value="holiday" ${status === 'วันหยุด' ? 'checked' : ''}>
                                <label class="status-label" for="holiday-${student.id}"><i class="fa-solid fa-umbrella-beach"></i> วันหยุด</label>
                            </div>
                        </div>
                    </td>
                `;
                studentList.appendChild(tr);
            });
            
            // Auto check holiday if any record indicates it
            if (currentMode === 'homeroom' && isAnyHoliday) {
                isHolidayCheckbox.checked = true;
                holidayRemarkGroup.style.display = 'block';
                holidayRemark.value = holidayRemarkText;
            }
        }

        function updateSidebarMenu(activeStep) {
            navModeLink.classList.remove('active');
            navHomeroomLink.classList.remove('active');
            navSubjectLink.classList.remove('active');

            if (activeStep === 'mode') {
                navModeLink.classList.add('active');
                document.getElementById('main-heading-text').innerHTML = '<i class="fa-solid fa-chart-line"></i> แผงควบคุมระบบเช็คชื่อ';
                document.getElementById('main-subheading-text').textContent = 'ยินดีต้อนรับสู่ระบบเช็คชื่อนักเรียน โรงเรียนสีตบุตรบำรุง';
            } else if (activeStep === 'homeroom') {
                navHomeroomLink.classList.add('active');
                document.getElementById('main-heading-text').innerHTML = `<i class="fa-solid fa-users-rays"></i> เช็คชื่อโฮมรูม`;
                document.getElementById('main-subheading-text').textContent = 'บันทึกเวลาเรียน หรือวันหยุดของห้องเรียน (โฮมรูม)';
            } else if (activeStep === 'subject') {
                navSubjectLink.classList.add('active');
                document.getElementById('main-heading-text').innerHTML = `<i class="fa-solid fa-book-open"></i> เช็คชื่อรายวิชา`;
                document.getElementById('main-subheading-text').textContent = 'บันทึกวิชา คาบเรียนที่สอน และรายละเอียดเนื้อหา';
            }
        }

        // Sidebar link navigation clicks
        navModeLink.addEventListener('click', () => {
            goHome();
        });
        navHomeroomLink.addEventListener('click', () => {
            if (currentMode === 'homeroom' && currentStudents.length > 0 && currentStep === 'attendance') {
                setupSection.style.display = 'none';
                modeSection.style.display = 'none';
                attendanceSection.style.display = 'block';
                updateSidebarMenu('homeroom');
            } else {
                selectHomeroomMode();
            }
        });
        navSubjectLink.addEventListener('click', () => {
            if (currentMode === 'subject' && currentStudents.length > 0 && currentStep === 'attendance') {
                setupSection.style.display = 'none';
                modeSection.style.display = 'none';
                attendanceSection.style.display = 'block';
                updateSidebarMenu('subject');
            } else {
                selectSubjectMode();
            }
        });

        // เปิดพอร์ทัลกรอกคะแนนในแท็บใหม่ (แยกขาดจากระบบเช็คชื่อ)
        function openGradesPortal() {
            const base = window._webAppUrl || window.location.href.split('?')[0];
            window.open(base + '?page=grades', '_blank');
        }

        // --- ฟังก์ชันเครื่องมือจัดการคาบเรียนและวันที่ ---

        function getSelectedPeriods() {
            const selected = [];
            document.querySelectorAll('.period-chip.selected').forEach(chip => {
                selected.push(parseInt(chip.getAttribute('data-period')));
            });
            selected.sort((a, b) => a - b);
            if (selected.length === 0) return "";
            
            let isContiguous = true;
            for (let i = 1; i < selected.length; i++) {
                if (selected[i] !== selected[i-1] + 1) {
                    isContiguous = false;
                    break;
                }
            }
            
            if (isContiguous && selected.length > 1) {
                return `คาบที่ ${selected[0]}-${selected[selected.length - 1]}`;
            } else {
                return "คาบที่ " + selected.join(', ');
            }
        }

        function selectPeriodsFromString(periodStr) {
            document.querySelectorAll('.period-chip').forEach(chip => chip.classList.remove('selected'));
            if (!periodStr) return;
            
            const numStr = periodStr.replace('คาบที่', '').trim();
            if (numStr.includes('-')) {
                const parts = numStr.split('-');
                const start = parseInt(parts[0]);
                const end = parseInt(parts[1]);
                if (!isNaN(start) && !isNaN(end)) {
                    for (let i = start; i <= end; i++) {
                        const chip = document.querySelector(`.period-chip[data-period="${i}"]`);
                        if (chip) chip.classList.add('selected');
                    }
                }
            } else {
                const parts = numStr.split(',');
                parts.forEach(part => {
                    const num = parseInt(part.trim());
                    if (!isNaN(num)) {
                        const chip = document.querySelector(`.period-chip[data-period="${num}"]`);
                        if (chip) chip.classList.add('selected');
                    }
                });
            }
        }

        function formatDateThai(dateStr) {
            if (!dateStr) return '';
            const parts = dateStr.split('-');
            if (parts.length !== 3) return dateStr;
            const year = parseInt(parts[0]) + 543;
            const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
            const month = months[parseInt(parts[1]) - 1];
            return `${parseInt(parts[2])} ${month} ${year}`;
        }

        function showModal(type, title, message) {
            const iconEl = document.getElementById('modalIcon');
            const titleEl = document.getElementById('modalTitle');
            const msgEl = document.getElementById('modalMessage');

            iconEl.className = `modal-icon ${type}`;
            iconEl.innerHTML = type === 'success' ? '<i class="fa-regular fa-circle-check"></i>' : '<i class="fa-regular fa-circle-xmark"></i>';
            titleEl.textContent = title;
            msgEl.textContent = message;
            
            statusModal.style.display = 'flex';
        }

        // อีเวนต์ปุ่มพิมพ์รายงานประจำวันแบบสรุปสะสมห้องเรียน (ยาวลงมาทั้งวัน)
        btnPrintDailyReport.addEventListener('click', () => {
            const room = roomSelect.value;
            const dateStr = attendanceDate.value;
            
            if (!room) {
                alert('กรุณาเลือกห้องเรียน');
                return;
            }
            if (!dateStr) {
                alert('กรุณาเลือกวันที่');
                return;
            }
            
            if (typeof google === 'undefined' || !google.script) {
                alert('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ในขณะนี้');
                return;
            }
            
            // เปิดหน้าต่างใหม่ทันทีเพื่อเลี่ยง Pop-up Blocker
            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                alert('บราวเซอร์บล็อกหน้าต่าง Pop-up กรุณาอนุญาตสิทธิ์ Pop-up สำหรับหน้านี้แล้วลองอีกครั้ง');
                return;
            }
            printWindow.document.write('<html><head><title>กำลังโหลด...</title><link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet"><style>body{font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#f8fafc;color:#1e293b;}</style></head><body><div style="text-align:center;"><h2>กำลังเตรียมไฟล์พิมพ์รายงานประจำวัน...</h2><p>กรุณารอสักครู่</p></div></body></html>');
            
            google.script.run
                .withSuccessHandler(function(reportData) {
                    try {
                        if (!reportData.lessons || reportData.lessons.length === 0) {
                            printWindow.close();
                            alert('ไม่พบข้อมูลการเช็คชื่อวิชาเรียนใดๆ ของห้องเรียนนี้ในวันนี้');
                            return;
                        }
                        
                        const printHtml = generateDailySummaryReportHtml(reportData);
                        printWindow.document.open();
                        printWindow.document.write(printHtml);
                        printWindow.document.close();
                    } catch (e) {
                        printWindow.close();
                        alert('เกิดข้อผิดพลาดในการสร้างไฟล์พิมพ์รายงาน: ' + e.message);
                    }
                })
                .withFailureHandler(function(error) {
                    printWindow.close();
                    alert('เกิดข้อผิดพลาดในการโหลดรายงานประจำวัน: ' + error.message);
                })
                .getDailySummaryReportData(room, dateStr);
        });

        function generateDailySummaryReportHtml(reportData) {
            const { roomName, dateStr, totalStudents, lessons } = reportData;
            
            const lessonsHtml = lessons.map(lesson => {
                const absenteesNames = lesson.absentees.length > 0 
                    ? lesson.absentees.map(st => `เลขที่ ${st.number} ${st.name}`).join(', ')
                    : 'ไม่มีนักเรียนขาดเรียน';
                
                return `
                    <div class="lesson-card" style="border: 1px solid #000; padding: 15px; margin-bottom: 20px; border-radius: 8px; page-break-inside: avoid; background-color: #fff;">
                        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                            <tr>
                                <td width="50%" style="padding: 4px 0;"><strong>คาบเรียน:</strong> ${lesson.period}</td>
                                <td width="50%" style="padding: 4px 0;"><strong>วิชา:</strong> ${lesson.subject}</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0;"><strong>ครูผู้สอน:</strong> ${lesson.teacher}</td>
                                <td style="padding: 4px 0;"><strong>เนื้อหาการสอน:</strong> ${lesson.content || '-'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0;"><strong>นักเรียนเข้าเรียน:</strong> ${lesson.total - lesson.absentCount} / ${totalStudents} คน</td>
                                <td style="padding: 4px 0;"><strong>นักเรียนขาดเรียน:</strong> <span style="color: ${lesson.absentCount > 0 ? 'red' : 'green'}; font-weight: bold;">${lesson.absentCount}</span> คน</td>
                            </tr>
                            <tr>
                                <td colspan="2" style="padding-top: 10px; border-top: 1px dashed #ccc; margin-top: 5px;">
                                    <strong>รายชื่อนักเรียนที่ขาดเรียน:</strong> <span style="${lesson.absentCount > 0 ? 'color: red; font-weight: 600;' : 'color: green;'}">${absenteesNames}</span>
                                </td>
                            </tr>
                        </table>
                    </div>
                `;
            }).join('');
            
            return `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>รายงานสรุปการเข้าเรียนประจำวัน - ${roomName}</title>
                    <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
                    <style>
                        body { font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; padding: 20px; line-height: 1.4; color: #000; background-color: #fff; }
                        .header { text-align: center; margin-bottom: 25px; }
                        .header h2 { margin: 5px 0; font-size: 22px; }
                        .header h3 { margin: 5px 0; font-size: 18px; font-weight: normal; }
                        .lesson-card { page-break-inside: avoid; }
                        @media print {
                            body { padding: 0; }
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h2>รายงานสรุปผลการเข้าเรียนและการจัดกิจกรรมการเรียนรู้ประจำวัน</h2>
                        <h3>ระดับชั้น / ห้องเรียน: <strong>${roomName}</strong> &nbsp;&nbsp;&nbsp;&nbsp; ประจำวันที่: <strong>${dateStr}</strong></h3>
                    </div>
                    
                    <div style="margin-bottom: 20px; font-size: 15px; border-bottom: 2px solid #000; padding-bottom: 10px;">
                        <strong>จำนวนนักเรียนทั้งหมดในห้องเรียน:</strong> ${totalStudents} คน
                    </div>
                    
                    <div>
                        ${lessonsHtml}
                    </div>
                    
                    <div style="display: flex; justify-content: flex-end; margin-top: 40px; padding-right: 50px; font-size: 15px; page-break-inside: avoid;">
                        <div style="text-align: center;">
                            <p>ลงชื่อ............................................................ผู้รับรองรายงาน</p>
                            <p>(............................................................)</p>
                            <p>หัวหน้างานระดับชั้น / ผู้ตรวจสอบ</p>
                        </div>
                    </div>
                </body>
                </html>
            `;
        }

        // อีเวนต์ปุ่มพิมพ์รายงานทั้งปีการศึกษาจากหน้าฟอร์มรายวิชา (ดึงทุกวิชาของห้อง)
        btnPrintTermReport.addEventListener('click', () => {
            const room = roomSelect.value;
            
            if (!room) {
                alert('กรุณาเลือกห้องเรียน');
                return;
            }
            
            if (typeof google === 'undefined' || !google.script) {
                alert('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ในขณะนี้');
                return;
            }
            
            // เปิดหน้าต่างใหม่ทันทีเพื่อเลี่ยง Pop-up Blocker
            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                alert('บราวเซอร์บล็อกหน้าต่าง Pop-up กรุณาอนุญาตสิทธิ์ Pop-up สำหรับหน้านี้แล้วลองอีกครั้ง');
                return;
            }
            printWindow.document.write('<html><head><title>กำลังโหลด...</title><link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet"><style>body{font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#f8fafc;color:#1e293b;}</style></head><body><div style="text-align:center;"><h2>กำลังเตรียมไฟล์สำหรับพิมพ์รายงานสะสมทั้งปีการศึกษา...</h2><p>กรุณารอสักครู่ (ระบบกำลังประมวลผลข้อมูลทุกรายวิชา)</p></div></body></html>');
            
            google.script.run
                .withSuccessHandler(function(reportData) {
                    try {
                        if (!reportData.lessons || reportData.lessons.length === 0) {
                            printWindow.close();
                            alert('ยังไม่มีข้อมูลการเช็คชื่อสะสมในระบบสำหรับห้องเรียนนี้');
                            return;
                        }
                        
                        const printHtml = generateAcademicYearReportHtml(reportData, room);
                        printWindow.document.open();
                        printWindow.document.write(printHtml);
                        printWindow.document.close();
                    } catch (e) {
                        printWindow.close();
                        alert('เกิดข้อผิดพลาดในการสร้างไฟล์พิมพ์รายงาน: ' + e.message);
                    }
                })
                .withFailureHandler(function(error) {
                    printWindow.close();
                    alert('ไม่สามารถโหลดข้อมูลรายงานทั้งปีการศึกษาได้: ' + error.message);
                })
                .getAcademicYearReportData(room);
        });

        function generateAcademicYearReportHtml(reportData, room) {
            const { roomName, totalStudents, lessons } = reportData;
            
            const lessonsHtml = lessons.map(lesson => {
                const absenteesNames = lesson.absentees.length > 0 
                    ? lesson.absentees.map(st => `เลขที่ ${st.number} ${st.name}`).join(', ')
                    : 'ไม่มีนักเรียนขาดเรียน';
                
                return `
                    <div class="lesson-card" style="border: 1px solid #000; padding: 15px; margin-bottom: 20px; border-radius: 8px; page-break-inside: avoid; background-color: #fff;">
                        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                            <tr>
                                <td width="50%" style="padding: 4px 0;"><strong>วันที่สอน:</strong> ${lesson.date}</td>
                                <td width="50%" style="padding: 4px 0;"><strong>คาบเรียน:</strong> ${lesson.period}</td>
                            </tr>
                            <tr>
                                <td width="50%" style="padding: 4px 0;"><strong>วิชา:</strong> ${lesson.subject}</td>
                                <td width="50%" style="padding: 4px 0;"><strong>ครูผู้สอน:</strong> ${lesson.teacher}</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px 0;"><strong>เนื้อหาการสอน:</strong> ${lesson.content || '-'}</td>
                                <td style="padding: 4px 0;"><strong>นักเรียนเข้าเรียน:</strong> ${lesson.total - lesson.absentCount} / ${totalStudents} คน</td>
                            </tr>
                            <tr>
                                <td colspan="2" style="padding: 4px 0;">
                                    <strong>นักเรียนขาดเรียน:</strong> <span style="color: ${lesson.absentCount > 0 ? 'red' : 'green'}; font-weight: bold;">${lesson.absentCount}</span> คน
                                </td>
                            </tr>
                            <tr>
                                <td colspan="2" style="padding-top: 10px; border-top: 1px dashed #ccc; margin-top: 5px;">
                                    <strong>รายชื่อนักเรียนที่ขาดเรียน:</strong> <span style="${lesson.absentCount > 0 ? 'color: red; font-weight: 600;' : 'color: green;'}">${absenteesNames}</span>
                                </td>
                            </tr>
                        </table>
                    </div>
                `;
            }).join('');
            
            return `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>รายงานสรุปการเข้าเรียนสะสมปีการศึกษา - ${roomName}</title>
                    <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
                    <style>
                        body { font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; padding: 20px; line-height: 1.4; color: #000; background-color: #fff; }
                        .header { text-align: center; margin-bottom: 25px; }
                        .header h2 { margin: 5px 0; font-size: 22px; }
                        .header h3 { margin: 5px 0; font-size: 18px; font-weight: normal; }
                        .lesson-card { page-break-inside: avoid; }
                        @media print {
                            body { padding: 0; }
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h2>รายงานสรุปผลการเข้าเรียนและการจัดกิจกรรมการเรียนรู้สะสมปีการศึกษา</h2>
                        <h3>ระดับชั้น / ห้องเรียน: <strong>${roomName}</strong></h3>
                    </div>
                    
                    <div style="margin-bottom: 20px; font-size: 15px; border-bottom: 2px solid #000; padding-bottom: 10px;">
                        <strong>จำนวนนักเรียนทั้งหมดในห้องเรียน:</strong> ${totalStudents} คน
                    </div>
                    
                    <div>
                        ${lessonsHtml}
                    </div>
                    
                    <div style="display: flex; justify-content: flex-end; margin-top: 40px; padding-right: 50px; font-size: 15px; page-break-inside: avoid;">
                        <div style="text-align: center;">
                            <p>ลงชื่อ............................................................ผู้รับรองรายงาน</p>
                            <p>(............................................................)</p>
                            <p>หัวหน้างานระดับชั้น / ผู้ตรวจสอบ</p>
                        </div>
                    </div>
                </body>
                </html>
            `;
        }
            // ==========================================
        // PP5 Evaluation System Logic (Attendance Side)
        // ==========================================
        let currentPP5Data = [];
        let currentPP5Room = "";
        let currentPP5Subject = "";
        let currentPP5Term = "";
        let currentPP5Type = 'c1'; // c1, c2, c3

        let autoSaveTimer = null;
        function triggerAutoSave() {
            const btn = document.getElementById('btnSavePP5Evaluations');
            if(btn) {
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกอัตโนมัติ...';
                btn.style.background = '#f59e0b';
                btn.style.pointerEvents = 'none';
            }
            clearTimeout(autoSaveTimer);
            autoSaveTimer = setTimeout(() => {
                const evalsData = {};
                document.querySelectorAll('.pp5-student-row').forEach(tr => {
                    const id = tr.dataset.id;
                    let evObj = JSON.parse(tr.getAttribute('data-evalsobj') || '{}');
                    const autoSum = calculateAutoSummary(evObj);
                    if (autoSum !== null && autoSum !== undefined) {
                        evObj.summary = autoSum;
                    }
                    evalsData[id] = JSON.stringify(evObj);
                });
                google.script.run
                    .withSuccessHandler(function() {
                        if(btn) {
                            btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> บันทึกล่าสุด (อัตโนมัติ)';
                            btn.style.background = '#10b981';
                            btn.style.pointerEvents = 'auto';
                        }
                    })
                    .withFailureHandler(function(err) {
                        if(btn) {
                            btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> บันทึกออโต้ล้มเหลว';
                            btn.style.background = '#ef4444';
                            btn.style.pointerEvents = 'auto';
                        }
                        console.error('Auto-save failed', err);
                    })
                    .savePP5EvaluationSingle(currentPP5Room, currentPP5Subject, currentPP5Term, currentPP5Type, evalsData);
            }, 1500);
        }

        const rubricMeaning = {
            3: 'ดีเยี่ยม',
            2: 'ดี',
            1: 'ผ่าน',
            0: 'ไม่ผ่าน / ควรปรับปรุง'
        };

        function parseItem(itemStr) {
            const lines = itemStr.split('\n');
            const title = lines[0];
            const subs = lines.slice(1)
                .filter(l => l.trim().startsWith('-'))
                .map(l => l.trim().replace(/^-\s*/, ''));
            return { title, subs };
        }

        function calculateAutoSummary(evalsObj) {
            const cfg = criteriaConfig[currentPP5Type];
            if (!cfg || !cfg.items) return null;
            let total = 0, count = 0;
            cfg.items.forEach((itemStr, i) => {
                const { subs } = parseItem(itemStr);
                if (subs.length > 0) {
                    subs.forEach((s, j) => {
                        const v = evalsObj['q_' + i + '_' + j];
                        if (v !== undefined && v !== '') { total += parseInt(v); count++; }
                    });
                } else {
                    const v = evalsObj['q_' + i];
                    if (v !== undefined && v !== '') { total += parseInt(v); count++; }
                }
            });
            if (count === 0) return null;
            return Math.floor(total / count);
        }

        function renderSummaryCellHtml(evalsObj) {
            const sumVal = calculateAutoSummary(evalsObj);
            if (sumVal !== null && sumVal !== undefined) {
                const meaning = rubricMeaning[sumVal] || '';
                return '<div style="font-weight:bold; font-size:13px; color:#065f46; text-align:center;">' +
                    '<span style="font-size:15px; color:#047857; display:inline-block; background:#d1fae5; padding:3px 14px; border-radius:20px; border:1px solid #059669; font-weight:bold;">' + sumVal + '</span>' +
                    '<div style="font-size:11px; color:#047857; font-weight:normal; margin-top:2px;">' + meaning + '</div>' +
                    '</div>';
            }
            return '<div style="text-align:center; color:#94a3b8; font-size:13px;">-</div>';
        }

        function isStudentFullyEvaluated(evalsObj) {
            const cfg = criteriaConfig[currentPP5Type];
            if (!cfg || !cfg.items) return false;
            for (let i = 0; i < cfg.items.length; i++) {
                const { subs } = parseItem(cfg.items[i]);
                if (subs.length > 0) {
                    for (let j = 0; j < subs.length; j++) {
                        const v = evalsObj['q_' + i + '_' + j];
                        if (v === undefined || v === '') return false;
                    }
                } else {
                    const v = evalsObj['q_' + i];
                    if (v === undefined || v === '') return false;
                }
            }
            return true;
        }

        const pp5MenuMapping = {
            'c1': 'คุณลักษณะอันพึงประสงค์',
            'c2': 'อ่าน คิดวิเคราะห์ เขียน',
            'c3': 'สมรรถนะสำคัญของผู้เรียน'
        };

        function setupPP5Menu(type, elementId) {
            document.getElementById(elementId)?.addEventListener('click', function() {
                document.querySelectorAll('.menu-item').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                
                currentPP5Type = type;
                const mainHdr = document.getElementById('main-heading-text');
                if (mainHdr) mainHdr.innerHTML = `<i class="fa-solid fa-award"></i> ${pp5MenuMapping[type]} (ปพ.5)`;
                document.getElementById('pp5MainTitle').textContent = pp5MenuMapping[type];
                const evalHdr = document.getElementById('pp5EvalColHeader'); if(evalHdr) evalHdr.textContent = pp5MenuMapping[type];
                const evalName = document.getElementById('pp5ActiveEvalName'); if(evalName) evalName.textContent = pp5MenuMapping[type];
                
                // Hide other sections correctly
                const mode = document.getElementById('mode-section'); if(mode) mode.style.display = 'none';
                const hr = document.getElementById('setup-section'); if(hr) hr.style.display = 'none';
                const subj = document.getElementById('attendance-section'); if(subj) subj.style.display = 'none';
                
                // Show PP5
                const pp5c = document.getElementById('pp5Container'); if(pp5c) pp5c.style.display = 'block'; const sc = document.getElementById('studentCommentsContainer'); if(sc) sc.style.display = 'none';
                const pp5s = document.getElementById('pp5-setup-section'); if(pp5s) pp5s.style.display = 'block';
                const pp5g = document.getElementById('pp5-grade-eval-section'); if(pp5g) pp5g.style.display = 'none';
                
                // Populate rooms if not already
                const roomSel = document.getElementById('pp5RoomSelect');
                if (roomSel.options.length <= 1) {
                    google.script.run
                        .withSuccessHandler(function(rooms) {
                            rooms.forEach(r => {
                                const opt = document.createElement('option');
                                opt.value = r;
                                opt.textContent = r;
                                roomSel.appendChild(opt);
                            });
                        })
                        .getRoomsList();
                }
            });
        }

        setupPP5Menu('c1', 'nav-pp5-c1-link');
        setupPP5Menu('c2', 'nav-pp5-c2-link');
        setupPP5Menu('c3', 'nav-pp5-c3-link');

        // Setup logic
        document.getElementById('pp5RoomSelect')?.addEventListener('change', function() {
            const room = this.value;
            const subjectSelect = document.getElementById('pp5SubjectSelect');
            subjectSelect.innerHTML = '<option value="">-- กำลังโหลดวิชา... --</option>';
            subjectSelect.disabled = true;
            document.getElementById('pp5OpenPanelBtn').disabled = true;

            if (!room) {
                subjectSelect.innerHTML = '<option value="">-- เลือกรหัสวิชา --</option>';
                return;
            }

            google.script.run
                .withSuccessHandler(function(res) {
                    subjectSelect.innerHTML = '<option value="">-- เลือกรหัสวิชา --</option>';
                    if (res && res.status === 'success') {
                        res.subjects.forEach(subj => {
                            const opt = document.createElement('option');
                            opt.value = subj.subjectCodeS1;
                            opt.textContent = subj.subjectCodeS1 + ' - ' + subj.subjectNameS1;
                            // Defaults based on Curriculum DB
                            if (subj.category) opt.dataset.category = subj.category; 
                            subjectSelect.appendChild(opt);
                        });
                        subjectSelect.disabled = false;
                    } else {
                        subjectSelect.innerHTML = '<option value="">ไม่มีข้อมูลวิชา (' + res.message + ')</option>';
                    }
                })
                .withFailureHandler(function(err) {
                    subjectSelect.innerHTML = '<option value="">เกิดข้อผิดพลาด</option>';
                })
                .getCurriculumByGrade(room.split('/')[0], null);
        });

        document.getElementById('pp5SubjectSelect')?.addEventListener('change', function() {
            document.getElementById('pp5OpenPanelBtn').disabled = !this.value;
        });


        document.getElementById('pp5BackToSetupBtn')?.addEventListener('click', function() {
            document.getElementById('pp5-grade-eval-section').style.display = 'none';
            document.getElementById('pp5-setup-section').style.display = 'block';
        });

        document.getElementById('pp5OpenPanelBtn')?.addEventListener('click', function() {
            const term = document.getElementById('pp5TermSelect').value;
            const room = document.getElementById('pp5RoomSelect').value;
            const subjectSelect = document.getElementById('pp5SubjectSelect');
            const subject = subjectSelect.value;
            const subjectName = subjectSelect.options[subjectSelect.selectedIndex].text;

            currentPP5Room = room;
            currentPP5Subject = subject;
            currentPP5Term = term;

            document.getElementById('pp5SubjectTitle').textContent = subjectName;
            document.getElementById('pp5RoomTitle').textContent = 'ชั้น ' + room + ' | ' + term + ' | ' + pp5MenuMapping[currentPP5Type];

            document.getElementById('pp5-setup-section').style.display = 'none';
            document.getElementById('pp5-grade-eval-section').style.display = 'block';
            
            loadPP5Data(room, subject, term);
        });

        function loadPP5Data(room, subject, term) {
            const tbody = document.getElementById('pp5-eval-tbody');
            tbody.innerHTML = '<tr><td colspan="6" style="padding: 30px;"><div class="loading-spinner"></div><div>กำลังโหลดข้อมูล...</div></td></tr>';
            
            google.script.run
                .withSuccessHandler(function(res) {
                    currentPP5Data = res.students;
                    renderPP5Table(res.students);
                })
                .withFailureHandler(function(err) {
                    tbody.innerHTML = '<tr><td colspan="6" style="padding: 20px; color: red;">เกิดข้อผิดพลาด: ' + err.message + '</td></tr>';
                })
                .getPP5DataWithGrades(room, subject, term);
        }

        
        
        const criteriaConfig = {
            'c1': {
                name: 'คุณลักษณะอันพึงประสงค์',
                items: [
                    '1. รักชาติ ศาสน์ กษัตริย์\n- 1.1 เป็นพลเมืองดีของชาติ\n- 1.2 ธำรงไว้ซึ่งความเป็นชาติไทย\n- 1.3 ศรัทธา ยึดมั่น และปฏิบัติตนตามหลักศาสนา\n- 1.4 เคารพเทิดทูนสถาบันพระมหากษัตริย์',
                    '2. ซื่อสัตย์สุจริต\n- 2.1 ประพฤติตรงตามความเป็นจริงต่อตนเอง\n- 2.2 ประพฤติตรงตามความเป็นจริงต่อผู้อื่น',
                    '3. มีวินัย\n- 3.1 ปฏิบัติตามข้อตกลง กฎเกณฑ์ ระเบียบ ข้อบังคับ',
                    '4. ใฝ่เรียนรู้\n- 4.1 ตั้งใจ เพียรพยายามในการเรียน\n- 4.2 แสวงหาความรู้จากแหล่งเรียนรู้ต่างๆ',
                    '5. อยู่อย่างพอเพียง\n- 5.1 ดำเนินชีวิตอย่างพอประมาณ มีเหตุผล รอบคอบ มีคุณธรรม\n- 5.2 มีภูมิคุ้มกันในตัวที่ดี ปรับตัวเพื่ออยู่ในสังคมได้อย่างมีความสุข',
                    '6. มุ่งมั่นในการทำงาน\n- 6.1 ตั้งใจและรับผิดชอบในการปฏิบัติหน้าที่\n- 6.2 ทำงานด้วยความเพียรพยายามและอดทน',
                    '7. รักความเป็นไทย\n- 7.1 ภาคภูมิใจในขนบธรรมเนียมประเพณี ศิลปะ วัฒนธรรมไทย\n- 7.2 เห็นคุณค่าและใช้ภาษาไทยในการสื่อสารได้อย่างถูกต้องเหมาะสม\n- 7.3 อนุรักษ์และสืบทอดภูมิปัญญาไทย',
                    '8. มีจิตสาธารณะ\n- 8.1 ช่วยเหลือผู้อื่นด้วยความเต็มใจโดยไม่หวังผลตอบแทน\n- 8.2 เข้าร่วมกิจกรรมที่เป็นประโยชน์ต่อโรงเรียน ชุมชน และสังคม'
                ]
            },
            'c2': {
                name: 'อ่าน คิดวิเคราะห์ เขียน',
                items: [
                    '1. การอ่าน (คัดสรรสื่อ)\n- 1.1 สามารถคัดสรรสื่อที่ต้องการอ่านเพื่อหาข้อมูลสารสนเทศ',
                    '2. การอ่าน (จับใจความ)\n- 1.2 สามารถจับใจความสำคัญและประเด็นสนับสนุน รายละเอียด แง่มุมที่ซ่อนเร้น',
                    '3. การคิดวิเคราะห์ (วิเคราะห์วิจารณ์)\n- 2.1 สามารถวิเคราะห์ วิจารณ์ ความสมเหตุสมผล ความน่าเชื่อถือ',
                    '4. การคิดวิเคราะห์ (สรุปคุณค่า)\n- 2.2 สามารถสรุปคุณค่า แนวคิด แง่คิดที่ได้จากการอ่านและนำไปประยุกต์ใช้ในชีวิต',
                    '5. การเขียน (แสดงความคิดเห็น)\n- 3.1 สามารถแสดงความคิดเห็น โต้แย้ง สื่อสารผ่านการเขียนได้อย่างมีประสิทธิภาพ'
                ]
            },
            'c3': {
                name: 'สมรรถนะสำคัญของผู้เรียน',
                items: [
                    '1. ความสามารถในการสื่อสาร\n- รับและส่งสาร, วัฒนธรรมการใช้ภาษา',
                    '2. ความสามารถในการคิด\n- คิดวิเคราะห์, คิดสังเคราะห์, คิดสร้างสรรค์, คิดอย่างมีวิจารณญาณ',
                    '3. ความสามารถในการแก้ปัญหา\n- แก้ปัญหาอุปสรรคอย่างถูกต้องเหมาะสม, ใช้เหตุผลและคุณธรรม',
                    '4. ความสามารถในการใช้ทักษะชีวิต\n- กระบวนการต่างๆ ในการดำเนินชีวิต, การทำงานกลุ่ม',
                    '5. ความสามารถในการใช้เทคโนโลยี\n- เลือกใช้เทคโนโลยี, ทักษะกระบวนการทางเทคโนโลยี'
                ]
            }
        };

        function renderPP5TableHeader() {
    const thead = document.getElementById('pp5-thead');
    let html = '<tr style="background: var(--primary-navy); color: white;">' +
        '<th style="padding: 8px; border: 1px solid #cbd5e1; width: 5%; text-align: center;">เลขที่</th>' +
        '<th style="padding: 8px; border: 1px solid #cbd5e1; width: 10%; text-align: center;">รหัส</th>' +
        '<th style="padding: 8px; border: 1px solid #cbd5e1; text-align: left; width: 30%;">ชื่อ-นามสกุล</th>' +
        '<th style="padding: 8px; border: 1px solid #cbd5e1; width: 20%; text-align: center;">ประเมินแบบย่อย</th>' +
        '<th style="padding: 8px; border: 1px solid #cbd5e1; width: 15%; text-align: center;">สถานะ</th>' +
        '<th style="padding: 8px; border: 1px solid #cbd5e1; background: #0f766e; width: 20%; text-align: center;">สรุปผล</th>' +
        '</tr>';
    thead.innerHTML = html;
}

function renderPP5Table(students, category) {
    renderPP5TableHeader();
    const tbody = document.getElementById('pp5-eval-tbody');
    tbody.innerHTML = '';
    if (!students || students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="padding: 20px; text-align: center;">ไม่พบรายชื่อนักเรียนในห้องนี้</td></tr>';
        return;
    }
    currentRubricStudentsData = students;
    students.forEach((stu, stuIdx) => {
        const tr = document.createElement('tr');
        tr.className = 'pp5-student-row';
        tr.dataset.id = stu.id;
        let evalsObj = {};
        if (stu.evals && stu.evals[currentPP5Type]) {
            evalsObj = typeof stu.evals[currentPP5Type] === 'object' ? stu.evals[currentPP5Type] : { summary: stu.evals[currentPP5Type] };
        }
        tr.setAttribute('data-evalsobj', JSON.stringify(evalsObj));
        const isEvaluated = isStudentFullyEvaluated(evalsObj);
        const statusHtml = isEvaluated 
            ? '<span style="color:#16a34a;"><i class="fa-solid fa-check-circle"></i> ประเมินแล้ว</span>' 
            : '<span style="color:#ef4444;"><i class="fa-solid fa-circle-xmark"></i> ยังไม่ประเมิน</span>';
        const nameStr = stu.name && stu.name.trim() !== '' ? stu.name.trim() : (stu.studentName || stu.fullName || 'รหัส: ' + stu.id);
        const summaryCellHtml = renderSummaryCellHtml(evalsObj);
        let html = '<td style="border: 1px solid #cbd5e1; padding: 4px; text-align: center;">' + stu.number + '</td>' +
            '<td style="border: 1px solid #cbd5e1; padding: 4px; font-size: 12px; text-align: center;">' + stu.id + '</td>' +
            '<td style="border: 1px solid #cbd5e1; padding: 4px; text-align: left; font-size: 13px;">' + nameStr + '</td>' +
            '<td style="border: 1px solid #cbd5e1; padding: 4px; text-align: center;">' +
            '<button class="btn-rubric" style="padding: 6px 16px; font-size: 12px; color: white; background: #0ea5e9; border: none; border-radius: 20px; cursor: pointer; font-weight: 600;"><i class="fa-solid fa-list-check"></i> ประเมินย่อย</button>' +
            '</td>' +
            '<td class="eval-status" style="border: 1px solid #cbd5e1; padding: 4px; text-align: center; font-size: 12px; font-weight: bold;">' + statusHtml + '</td>' +
            '<td class="summary-td" style="border: 1px solid #cbd5e1; padding: 6px; background: #f0fdf4;">' + summaryCellHtml + '</td>';
        tr.innerHTML = html;
        tr.querySelector('.btn-rubric').addEventListener('click', () => openRubricModal(stuIdx));
        tbody.appendChild(tr);
    });
}

// Autofill logic
        document.querySelectorAll('.autofill-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const val = this.getAttribute('data-val');
                const cfg = criteriaConfig[currentPP5Type];
                document.querySelectorAll('.pp5-student-row').forEach(tr => {
                    let evObj = {};
                    try { evObj = JSON.parse(tr.getAttribute('data-evalsobj') || "{}"); } catch(e){}
                    if (cfg && cfg.items) {
                        cfg.items.forEach((itemStr, i) => {
                            const { subs } = parseItem(itemStr);
                            if (subs.length > 0) {
                                subs.forEach((s, j) => {
                                    evObj['q_' + i + '_' + j] = val;
                                });
                            } else {
                                evObj['q_' + i] = val;
                            }
                        });
                        evObj['summary'] = parseInt(val);
                    }
                    tr.setAttribute('data-evalsobj', JSON.stringify(evObj));

                    const sumTd = tr.querySelector('.summary-td');
                    if (sumTd) {
                        sumTd.innerHTML = renderSummaryCellHtml(evObj);
                    }

                    const stat = tr.querySelector('.eval-status');
                    if(stat) {
                        if(isStudentFullyEvaluated(evObj)) {
                            stat.innerHTML = '<span style="color:#16a34a;"><i class="fa-solid fa-check-circle"></i> ประเมินแล้ว</span>';
                        } else {
                            stat.innerHTML = '<span style="color:#ef4444;"><i class="fa-solid fa-circle-xmark"></i> ยังไม่ประเมิน</span>';
                        }
                    }
                });
                triggerAutoSave();
            });
        });

        document.getElementById('btnSavePP5Evaluations')?.addEventListener('click', function() {
            triggerAutoSave();
        });

        // =====================================================
        // Rubric Modal State & Functions
        // =====================================================
        let currentRubricStudentsData = [];
        let currentRubricStudentIndex = -1;
        let currentRubricState = {};

        function openRubricModal(stuIdx) {
            const stu = currentRubricStudentsData[stuIdx];
            if (!stu) return;
            currentRubricStudentIndex = stuIdx;

            const tr = document.querySelector('.pp5-student-row[data-id="' + stu.id + '"]');
            currentRubricState = tr ? JSON.parse(tr.getAttribute('data-evalsobj') || '{}') : {};

            const cfg = criteriaConfig[currentPP5Type];
            const nameStr = stu.name && stu.name.trim() !== '' ? stu.name.trim() : ('รหัส: ' + stu.id);
            document.getElementById('rubricModalTitle').textContent = 'ประเมิน: ' + nameStr;

            let bodyHtml = '';
            if (!cfg || !cfg.items) {
                bodyHtml = '<p style="color:red;">ไม่พบการตั้งค่าเกณฑ์สำหรับหัวข้อนี้</p>';
            } else {
                cfg.items.forEach((itemStr, idx) => {
                    const { title, subs } = parseItem(itemStr);
                    bodyHtml += '<div style="margin-bottom:12px; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:white;">';
                    bodyHtml += '<div style="background:#1e3a8a; color:white; padding:8px 12px; font-weight:bold; font-size:13.5px;">' + title + '</div>';

                    if (subs.length > 0) {
                        subs.forEach((subTitle, subIdx) => {
                            const qKey = 'q_' + idx + '_' + subIdx;
                            const curVal = currentRubricState[qKey] !== undefined ? String(currentRubricState[qKey]) : '';
                            bodyHtml += '<div style="padding:10px 12px; border-bottom:1px solid #f1f5f9; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">';
                            bodyHtml += '<div style="flex:1; min-width:220px; font-size:13px; color:#1e293b;">' + subTitle + '</div>';
                            bodyHtml += '<div style="display:flex; gap:8px; flex-wrap:wrap;">';
                            ['3','2','1','0'].forEach(v => {
                                const isActive = curVal === v;
                                const activeColor = (v === '3' ? '#10b981' : (v === '2' ? '#3b82f6' : (v === '1' ? '#f59e0b' : '#ef4444')));
                                const style = isActive
                                    ? 'background:' + activeColor + '; color:white; border-color:' + activeColor + ';'
                                    : 'background:white; color:#334155; border-color:#cbd5e1;';
                                bodyHtml += '<button onclick="setRubricVal(\'' + qKey + '\',\'' + v + '\',this)" style="width:32px; height:32px; border-radius:50%; border:1.5px solid; cursor:pointer; font-size:13px; font-weight:bold; font-family:inherit; display:inline-flex; align-items:center; justify-content:center; padding:0; ' + style + '">' + v + '</button>';
                            });
                            bodyHtml += '</div></div>';
                        });
                    } else {
                        const qKey = 'q_' + idx;
                        const curVal = currentRubricState[qKey] !== undefined ? String(currentRubricState[qKey]) : '';
                        bodyHtml += '<div style="padding:10px 12px; display:flex; justify-content:flex-end; align-items:center; gap:8px;">';
                        ['3','2','1','0'].forEach(v => {
                            const isActive = curVal === v;
                            const activeColor = (v === '3' ? '#10b981' : (v === '2' ? '#3b82f6' : (v === '1' ? '#f59e0b' : '#ef4444')));
                            const style = isActive
                                ? 'background:' + activeColor + '; color:white; border-color:' + activeColor + ';'
                                : 'background:white; color:#334155; border-color:#cbd5e1;';
                            bodyHtml += '<button onclick="setRubricVal(\'' + qKey + '\',\'' + v + '\',this)" style="width:32px; height:32px; border-radius:50%; border:1.5px solid; cursor:pointer; font-size:13px; font-weight:bold; font-family:inherit; display:inline-flex; align-items:center; justify-content:center; padding:0; ' + style + '">' + v + '</button>';
                        });
                        bodyHtml += '</div>';
                    }
                    bodyHtml += '</div>';
                });
            }
            document.getElementById('rubricModalBody').innerHTML = bodyHtml;
            updateRubricSummary();

            const modal = document.getElementById('rubricModal');
            modal.style.display = 'flex';

            document.getElementById('btnRubricSaveClose').onclick = function() {
                saveRubricStateToGrid();
            };
            document.getElementById('btnRubricSaveNext').onclick = function() {
                saveRubricStateToGrid();
                const next = currentRubricStudentIndex + 1;
                if (next < currentRubricStudentsData.length) {
                    openRubricModal(next);
                }
            };
        }

        function setRubricVal(qKey, val, btn) {
            currentRubricState[qKey] = val;
            const group = btn.parentElement;
            group.querySelectorAll('button').forEach(b => {
                b.style.background = 'white';
                b.style.color = '#334155';
                b.style.borderColor = '#cbd5e1';
            });
            const activeColor = (val === '3' ? '#10b981' : (val === '2' ? '#3b82f6' : (val === '1' ? '#f59e0b' : '#ef4444')));
            btn.style.background = activeColor;
            btn.style.color = 'white';
            btn.style.borderColor = activeColor;
            updateRubricSummary();
        }

        function updateRubricSummary() {
            const sumVal = calculateAutoSummary(currentRubricState);
            const sumEl = document.getElementById('rubricModalSummary');
            if (sumEl) {
                if (sumVal !== null && sumVal !== undefined) {
                    const meaning = rubricMeaning[sumVal] || '';
                    sumEl.innerHTML = '<span style="color:#0f766e; font-size:20px; font-weight:bold;">' + sumVal + '</span> <span style="font-size:14px; color:#0d9488; font-weight:normal;">(' + meaning + ')</span>';
                } else {
                    sumEl.textContent = '-';
                }
            }
        }

        function closeRubricModal() {
            document.getElementById('rubricModal').style.display = 'none';
        }

        function saveRubricStateToGrid() {
            const stu = currentRubricStudentsData[currentRubricStudentIndex];
            if (!stu) return;
            const tr = document.querySelector('.pp5-student-row[data-id="' + stu.id + '"]');
            if (tr) {
                const autoSum = calculateAutoSummary(currentRubricState);
                if (autoSum !== null && autoSum !== undefined) {
                    currentRubricState.summary = autoSum;
                }
                tr.setAttribute('data-evalsobj', JSON.stringify(currentRubricState));
                
                const sumTd = tr.querySelector('.summary-td');
                if (sumTd) {
                    sumTd.innerHTML = renderSummaryCellHtml(currentRubricState);
                }
                
                const stat = tr.querySelector('.eval-status');
                if (stat) {
                    if (isStudentFullyEvaluated(currentRubricState)) {
                        stat.innerHTML = '<span style="color:#16a34a;"><i class="fa-solid fa-check-circle"></i> ประเมินแล้ว</span>';
                    } else {
                        stat.innerHTML = '<span style="color:#ef4444;"><i class="fa-solid fa-circle-xmark"></i> ยังไม่ประเมิน</span>';
                    }
                }
                closeRubricModal();
                triggerAutoSave();
            }
        }


        // ==========================================
        // Student Comments Feature Logic (ตารางที่ 1 ครู & ตารางที่ 2 ผู้ปกครอง)
        // ==========================================
        let allAvailableRooms = [];
        let currentCommentsStudents = [];
        let currentTeacherCommentsMap = {};
        let currentParentCommentsMap = {};
        let currentAllTeacherCommentsMap = {};
        let currentAllParentCommentsMap = {};
        let activeCommentStudentId = null;

        // Auto-save & Auto-restore state in localStorage
        function saveCommentsStateToStorage() {
            try {
                if (commentsGradeSelect) localStorage.setItem('sc_grade', commentsGradeSelect.value || '');
                if (commentsRoomSelect) localStorage.setItem('sc_room', commentsRoomSelect.value || '');
                if (commentsTermSelect) localStorage.setItem('sc_term', commentsTermSelect.value || '');
                if (commentsYearInput) localStorage.setItem('sc_year', commentsYearInput.value || '');
                if (activeCommentStudentId) localStorage.setItem('sc_student_id', activeCommentStudentId);
            } catch (e) {}
        }

        function restoreCommentsStateFromStorage() {
            try {
                const savedGrade = localStorage.getItem('sc_grade');
                const savedRoom = localStorage.getItem('sc_room');
                const savedTerm = localStorage.getItem('sc_term');
                const savedYear = localStorage.getItem('sc_year');
                const savedStuId = localStorage.getItem('sc_student_id');

                if (savedGrade && commentsGradeSelect) {
                    commentsGradeSelect.value = savedGrade;
                }
                filterCommentsRooms();
                if (savedRoom && commentsRoomSelect) {
                    commentsRoomSelect.value = savedRoom;
                }
                if (savedTerm && commentsTermSelect) {
                    commentsTermSelect.value = savedTerm;
                }
                if (savedYear && commentsYearInput) {
                    commentsYearInput.value = savedYear;
                }
                if (savedStuId) {
                    activeCommentStudentId = savedStuId;
                }

                if (commentsRoomSelect && commentsRoomSelect.value) {
                    btnLoadStudentComments?.click();
                }
            } catch (e) {
                console.warn('Error restoring comments state', e);
            }
        }

        const navStudentCommentsLink = document.getElementById('nav-student-comments-link');
        const studentCommentsContainer = document.getElementById('studentCommentsContainer');
        const commentsGradeSelect = document.getElementById('commentsGradeSelect');
        const commentsRoomSelect = document.getElementById('commentsRoomSelect');
        const commentsTermSelect = document.getElementById('commentsTermSelect');
        const commentsYearInput = document.getElementById('commentsYearInput');
        const btnLoadStudentComments = document.getElementById('btnLoadStudentComments');
        const commentsWorkspace = document.getElementById('commentsWorkspace');
        const commentsStudentListContainer = document.getElementById('commentsStudentListContainer');
        const commentsStudentSearch = document.getElementById('commentsStudentSearch');
        const btnPrintAllCommentsRoom = document.getElementById('btnPrintAllCommentsRoom');
        const btnOpenParentFormModal = document.getElementById('btnOpenParentFormModal');
        const parentFormModal = document.getElementById('parentFormModal');
        const btnCloseParentFormModal = document.getElementById('btnCloseParentFormModal');
        const btnCreateParentGoogleForm = document.getElementById('btnCreateParentGoogleForm');
        const btnCopyParentFormUrl = document.getElementById('btnCopyParentFormUrl');
        const parentFormUrlInput = document.getElementById('parentFormUrlInput');

        const tabBtnTeacher = document.getElementById('tabBtnTeacher');
        const tabBtnParent = document.getElementById('tabBtnParent');
        const tabContentTeacher = document.getElementById('tabContentTeacher');
        const tabContentParent = document.getElementById('tabContentParent');

        const btnSaveCurrentStudent = document.getElementById('btnSaveCurrentStudent');
        const btnSaveBottomStudent = document.getElementById('btnSaveBottomStudent');
        const btnSaveAllRoomComments = document.getElementById('btnSaveAllRoomComments');
        const btnPrintCurrentStudent = document.getElementById('btnPrintCurrentStudent');

        // Sidebar Navigation
        navStudentCommentsLink?.addEventListener('click', function() {
            document.querySelectorAll('.menu-item').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            // Hide other sections
            if (typeof modeSection !== 'undefined' && modeSection) modeSection.style.display = 'none';
            if (typeof setupSection !== 'undefined' && setupSection) setupSection.style.display = 'none';
            if (typeof attendanceSection !== 'undefined' && attendanceSection) attendanceSection.style.display = 'none';
            if (document.getElementById('pp5Container')) {
                document.getElementById('pp5Container').style.display = 'none';
            }
            if (btnHomeHeader) btnHomeHeader.style.display = 'inline-block';

            // Show student comments
            if (studentCommentsContainer) studentCommentsContainer.style.display = 'block';

            setElHtml('main-heading-text', '<i class="fa-solid fa-comment-dots" style="color: var(--primary-blue);"></i> ความคิดเห็นเกี่ยวกับนักเรียน');
            setElText('main-subheading-text', 'บันทึกความคิดเห็นรายบุคคลตามแบบรายงานพัฒนาคุณภาพผู้เรียน (ตารางที่ 1 ครูประจำชั้น / ตารางที่ 2 ผู้ปกครอง)');

            // Populate rooms if needed and restore previous selection
            if (allAvailableRooms.length === 0) {
                if (typeof google !== 'undefined' && google.script) {
                    google.script.run
                        .withSuccessHandler(function(rooms) {
                            allAvailableRooms = rooms || [];
                            restoreCommentsStateFromStorage();
                        })
                        .getRoomsList();
                } else {
                    allAvailableRooms = ["ป.1/1", "ป.1/2", "ป.2/1", "ป.3/1", "ป.3/2", "ป.4/1", "ป.4/2", "ป.5/1", "ป.5/2", "ป.6/1", "ป.6/2", "ม.1/1", "ม.2/1", "ม.4/1", "อ.1/1", "อ.1/2", "อ.2/1", "อ.2/2", "อ.3/1", "อ.3/2", "เตรียมอนุบาล/1"];
                    restoreCommentsStateFromStorage();
                }
            } else {
                restoreCommentsStateFromStorage();
            }
        });

        // Filter Rooms based on Grade Selection
        function filterCommentsRooms() {
            const selectedGrade = commentsGradeSelect.value;
            commentsRoomSelect.innerHTML = '<option value="">-- กรุณาเลือกห้องเรียน --</option>';
            
            const filtered = allAvailableRooms.filter(room => {
                if (!selectedGrade) return true;
                return room.startsWith(selectedGrade);
            });

            filtered.forEach(r => {
                const opt = document.createElement('option');
                opt.value = r;
                opt.textContent = r;
                commentsRoomSelect.appendChild(opt);
            });
        }

        commentsGradeSelect?.addEventListener('change', function() {
            saveCommentsStateToStorage();
            filterCommentsRooms();
        });

        commentsRoomSelect?.addEventListener('change', function() {
            saveCommentsStateToStorage();
            activeCommentStudentId = null;
            if (this.value) {
                btnLoadStudentComments?.click();
            }
        });

        commentsTermSelect?.addEventListener('change', function() {
            saveCommentsStateToStorage();
            const newTerm = this.value;
            // สลับข้อมูลในหน่วยความจำทันที ไม่ต้องรอรีเฟรชหน้า
            if (Object.keys(currentAllTeacherCommentsMap).length > 0) {
                currentTeacherCommentsMap = {};
                for (const sId in currentAllTeacherCommentsMap) {
                    if (currentAllTeacherCommentsMap[sId] && currentAllTeacherCommentsMap[sId][newTerm]) {
                        currentTeacherCommentsMap[sId] = currentAllTeacherCommentsMap[sId][newTerm];
                    }
                }
            }
            if (Object.keys(currentAllParentCommentsMap).length > 0) {
                currentParentCommentsMap = {};
                for (const sId in currentAllParentCommentsMap) {
                    if (currentAllParentCommentsMap[sId] && currentAllParentCommentsMap[sId][newTerm]) {
                        currentParentCommentsMap[sId] = currentAllParentCommentsMap[sId][newTerm];
                    }
                }
            }
            renderStudentCommentsList();
            if (activeCommentStudentId) {
                selectCommentStudent(activeCommentStudentId);
            }
            
            // ดึงข้อมูลล่าสุดจากเซิร์ฟเวอร์แบบเบื้องหลัง
            const room = commentsRoomSelect ? commentsRoomSelect.value : '';
            if (room && typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        if (res && res.status === 'success') {
                            currentCommentsStudents = (res.students || []).map(s => Object.assign({}, s, { id: String(s.id) }));
                            currentTeacherCommentsMap = res.teacherComments || {};
                            currentParentCommentsMap = res.parentComments || {};
                            currentAllTeacherCommentsMap = res.allTeacherComments || {};
                            currentAllParentCommentsMap = res.allParentComments || {};
                            renderStudentCommentsList();
                            if (activeCommentStudentId) {
                                selectCommentStudent(activeCommentStudentId);
                            }
                        }
                    })
                    .getStudentCommentsData(room, newTerm);
            }
        });

        commentsYearInput?.addEventListener('change', function() {
            saveCommentsStateToStorage();
            if (commentsRoomSelect.value && document.getElementById('commentsWorkspace')?.style?.display !== 'none') {
                btnLoadStudentComments?.click();
            }
        });

        // Tab Switching
        tabBtnTeacher?.addEventListener('click', () => {
            tabBtnTeacher.classList.add('active');
            tabBtnTeacher.style.borderBottom = '3px solid var(--primary-blue)';
            tabBtnTeacher.style.color = 'var(--primary-blue)';
            
            tabBtnParent.classList.remove('active');
            tabBtnParent.style.borderBottom = '3px solid transparent';
            tabBtnParent.style.color = 'var(--text-muted)';
            
            tabContentTeacher.style.display = 'block';
            tabContentParent.style.display = 'none';
        });

        tabBtnParent?.addEventListener('click', () => {
            tabBtnParent.classList.add('active');
            tabBtnParent.style.borderBottom = '3px solid #047857';
            tabBtnParent.style.color = '#047857';
            
            tabBtnTeacher.classList.remove('active');
            tabBtnTeacher.style.borderBottom = '3px solid transparent';
            tabBtnTeacher.style.color = 'var(--text-muted)';
            
            tabContentParent.style.display = 'block';
            tabContentTeacher.style.display = 'none';
        });

        // Quick Chip Preset click -> append/replace text in target textarea
        document.querySelectorAll('.quick-chip').forEach(chip => {
            chip.addEventListener('click', function() {
                const targetId = this.getAttribute('data-target');
                const textToAdd = this.getAttribute('data-text');
                const textarea = document.getElementById(targetId);
                if (textarea) {
                    if (textarea.value.trim() === '' || textarea.value.trim() === '-') {
                        textarea.value = textToAdd;
                    } else if (!textarea.value.includes(textToAdd)) {
                        textarea.value += ' ' + textToAdd;
                    }
                    textarea.focus();
                }
            });
        });

        // Load Student Comments
        btnLoadStudentComments?.addEventListener('click', () => {
            const room = commentsRoomSelect.value;
            const term = commentsTermSelect.value;
            const year = commentsYearInput.value;

            if (!room) {
                alert('กรุณาเลือกห้องเรียน');
                return;
            }

            loadingSection.style.display = 'block';
            commentsWorkspace.style.display = 'none';
            if (btnPrintAllCommentsRoom) btnPrintAllCommentsRoom.disabled = true;

            saveCommentsStateToStorage();
            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        loadingSection.style.display = 'none';
                        if (res.status === 'success') {
                            // Ensure all student IDs are treated strictly as strings
                            currentCommentsStudents = (res.students || []).map(s => Object.assign({}, s, { id: String(s.id) }));
                            currentTeacherCommentsMap = res.teacherComments || {};
                            currentParentCommentsMap = res.parentComments || {};
                            currentAllTeacherCommentsMap = res.allTeacherComments || {};
                            currentAllParentCommentsMap = res.allParentComments || {};

                            // ตรวจสอบอัตโนมัติ: ถ้าเทอมที่เลือกไม่มีข้อมูล แต่เทอมอื่นมีข้อมูล ให้สลับเทอมอัตโนมัติทันที
                            const curTerm = commentsTermSelect.value;
                            const altTerm = curTerm === 'ภาคเรียนที่ 1' ? 'ภาคเรียนที่ 2' : 'ภาคเรียนที่ 1';
                            
                            let curCount = 0;
                            let altCount = 0;
                            for (const sid in currentAllTeacherCommentsMap) {
                                const m = currentAllTeacherCommentsMap[sid] || {};
                                if (m[curTerm] && (m[curTerm].topic_1 || m[curTerm].topic_2)) curCount++;
                                if (m[altTerm] && (m[altTerm].topic_1 || m[altTerm].topic_2)) altCount++;
                            }
                            
                            if (curCount === 0 && altCount > 0) {
                                commentsTermSelect.value = altTerm;
                                saveCommentsStateToStorage();
                                currentTeacherCommentsMap = {};
                                for (const sid in currentAllTeacherCommentsMap) {
                                    if (currentAllTeacherCommentsMap[sid] && currentAllTeacherCommentsMap[sid][altTerm]) {
                                        currentTeacherCommentsMap[sid] = currentAllTeacherCommentsMap[sid][altTerm];
                                    }
                                }
                                currentParentCommentsMap = {};
                                for (const sid in currentAllParentCommentsMap) {
                                    if (currentAllParentCommentsMap[sid] && currentAllParentCommentsMap[sid][altTerm]) {
                                        currentParentCommentsMap[sid] = currentAllParentCommentsMap[sid][altTerm];
                                    }
                                }
                                showSlideToast('สลับภาคเรียนอัตโนมัติ', 'พบข้อมูลที่เคยบันทึกไว้ใน ' + altTerm + ' (' + altCount + ' คน) ระบบจึงสลับมาแสดงให้อัตโนมัติครับ', 'info', 4500);
                            }

                            renderStudentCommentsList();
                            commentsWorkspace.style.display = 'block';
                            if (btnPrintAllCommentsRoom) btnPrintAllCommentsRoom.disabled = false;
                        } else {
                            showSlideToast('เกิดข้อผิดพลาด', res.message, 'error', 5000);
                        }
                    })
                    .withFailureHandler(function(err) {
                        loadingSection.style.display = 'none';
                        showSlideToast('โหลดข้อมูลล้มเหลว', err.message, 'error', 5000);
                    })
                    .getStudentCommentsData(room, term);
            } else {
                // Mock local testing
                loadingSection.style.display = 'none';
                currentCommentsStudents = [
                    { id: '31563', number: 1, name: 'เด็กชายภาสวินท์ อัมพุช' },
                    { id: '31564', number: 2, name: 'เด็กหญิงกัญญารัตน์ สมบูรณ์' },
                    { id: '31565', number: 3, name: 'เด็กชายธีรเดช เจริญผล' }
                ];
                currentTeacherCommentsMap = {
                    '31563': {
                        studentId: '31563', studentNo: 1, studentName: 'เด็กชายภาสวินท์ อัมพุช',
                        gradeLevel: 'ประถมศึกษาปีที่ 3', room: room, term: term, academicYear: year,
                        topic_1: 'สนใจและตั้งใจเรียนดีขึ้น เรียนรู้ช้าแต่มีความพยายามดี ผลการเรียน ปานกลาง',
                        topic_2: 'มาโรงเรียนสม่ำเสมอ มีความรับผิดชอบในการทำงาน',
                        topic_3: 'อ่านหนังสือ ทำการบ้าน กวาดบ้าน เล่นโทรศัพท์',
                        topic_4: 'มีความสัมพันธ์ที่ดีกับคุณครูและเพื่อนๆ',
                        topic_5: 'ร่าเริง แจ่มใส พูดเก่ง คุยเก่ง กล้าแสดงออก',
                        topic_6: 'สมบูรณ์ แข็งแรง',
                        topic_7: 'ว่ายน้ำ นักเรียนปฏิบัติกรรเชียงและท่าฟรีสไตล์ เทควันโด สามารถทำท่าชก ท่าเตะ และทำท่ารำได้',
                        teacherName: 'นางสาววิภาพร สดใส',
                        lastUpdated: '03/09/2568 15:30'
                    }
                };
                currentParentCommentsMap = {};
                renderStudentCommentsList();
                commentsWorkspace.style.display = 'block';
                if (btnPrintAllCommentsRoom) btnPrintAllCommentsRoom.disabled = false;
            }
        });

        // Render Student List in Left Navigator
        function renderStudentCommentsList() {
            if (!commentsStudentListContainer) return;
            commentsStudentListContainer.innerHTML = '';
            const term = commentsTermSelect ? commentsTermSelect.value : 'ภาคเรียนที่ 1';
            let teacherDoneCount = 0;
            let parentDoneCount = 0;

            const query = (commentsStudentSearch ? (commentsStudentSearch.value || '') : '').trim().toLowerCase();

            currentCommentsStudents.forEach((stu, idx) => {
                const sName = stu.name.toLowerCase();
                const sNum = String(stu.number);
                const sId = String(stu.id);

                const sidStr = normalizeStudentId(stu.id); // ระบบห้ามตัดศูนย์
                const otherTerm = term === 'ภาคเรียนที่ 1' ? 'ภาคเรียนที่ 2' : 'ภาคเรียนที่ 1';

                const tRec = currentTeacherCommentsMap[sidStr] || (currentAllTeacherCommentsMap[sidStr] && currentAllTeacherCommentsMap[sidStr][term]);
                const hasTeacherCur = !!(tRec && (tRec.topic_1 || tRec.topic_2 || tRec.topic_3));
                const tOtherRec = currentAllTeacherCommentsMap[sidStr] && currentAllTeacherCommentsMap[sidStr][otherTerm];
                const hasTeacherOther = !!(tOtherRec && (tOtherRec.topic_1 || tOtherRec.topic_2 || tOtherRec.topic_3));
                
                if (hasTeacherCur) teacherDoneCount++;

                const pRec = currentParentCommentsMap[sidStr] || (currentAllParentCommentsMap[sidStr] && currentAllParentCommentsMap[sidStr][term]);
                const hasParentCur = !!(pRec && (pRec.topic_1 || pRec.topic_2 || pRec.topic_3));
                const pOtherRec = currentAllParentCommentsMap[sidStr] && currentAllParentCommentsMap[sidStr][otherTerm];
                const hasParentOther = !!(pOtherRec && (pOtherRec.topic_1 || pOtherRec.topic_2 || pOtherRec.topic_3));

                if (hasParentCur) parentDoneCount++;

                if (query && !sName.includes(query) && !sNum.includes(query) && !sId.includes(query)) {
                    return;
                }

                // สีกำกับสถานะ: เขียว = มีในเทอมนี้, ฟ้า = มีในอีกเทอม, เทา = ยังไม่มี
                let dotTeacherColor = '#cbd5e1';
                let dotTeacherTitle = 'ครู: ยังไม่บันทึก';
                if (hasTeacherCur) {
                    dotTeacherColor = '#10b981';
                    dotTeacherTitle = 'ครู (' + term + '): บันทึกแล้ว';
                } else if (hasTeacherOther) {
                    dotTeacherColor = '#0284c7';
                    dotTeacherTitle = 'ครู: มีบันทึกใน ' + otherTerm + ' (คลิกเพื่อดู)';
                }

                let dotParentColor = '#cbd5e1';
                let dotParentTitle = 'ผู้ปกครอง: ยังไม่ส่ง';
                if (hasParentCur) {
                    dotParentColor = '#059669';
                    dotParentTitle = 'ผู้ปกครอง (' + term + '): ส่งแล้ว';
                } else if (hasParentOther) {
                    dotParentColor = '#06b6d4';
                    dotParentTitle = 'ผู้ปกครอง: มีส่งใน ' + otherTerm;
                }

                const isActive = (String(activeCommentStudentId) === sidStr);
                const item = document.createElement('div');
                item.className = 'student-nav-item' + (isActive ? ' active' : '');
                item.setAttribute('data-id', sidStr);
                item.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 8px; overflow: hidden;">
                        <span style="background: #f1f5f9; border-radius: 50%; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; flex-shrink: 0;">${stu.number}</span>
                        <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13.5px;">${stu.name}</div>
                    </div>
                    <div style="display: flex; gap: 4px; flex-shrink: 0;">
                        <span title="${dotTeacherTitle}" style="width: 10px; height: 10px; border-radius: 50%; background: ${dotTeacherColor}; display: inline-block;"></span>
                        <span title="${dotParentTitle}" style="width: 10px; height: 10px; border-radius: 50%; background: ${dotParentColor}; display: inline-block;"></span>
                    </div>
                `;

                item.addEventListener('click', () => {
                    selectCommentStudent(sidStr);
                });

                commentsStudentListContainer.appendChild(item);
            });

            setElHtml('commentsStudentCountBadge', `${currentCommentsStudents.length} คน <span style="font-size: 11px; opacity: 0.9; font-weight: normal;">(ครู ${teacherDoneCount}/${currentCommentsStudents.length})</span>`);

            // Select active or first student
            if (activeCommentStudentId && currentCommentsStudents.some(s => String(s.id) === String(activeCommentStudentId))) {
                selectCommentStudent(activeCommentStudentId);
            } else if (currentCommentsStudents.length > 0) {
                selectCommentStudent(currentCommentsStudents[0].id);
            }
        }

        commentsStudentSearch?.addEventListener('input', renderStudentCommentsList);

        // Switch term helper
        function switchCommentsTerm(targetTerm) {
            if (!targetTerm) return;
            commentsTermSelect.value = targetTerm;
            commentsTermSelect.dispatchEvent(new Event('change'));
        }

        // Select an active student to edit
        function selectCommentStudent(studentId) {
            const sidStr = normalizeStudentId(studentId); // ระบบห้ามตัดศูนย์
            activeCommentStudentId = sidStr;
            saveCommentsStateToStorage();

            const stu = currentCommentsStudents.find(s => String(s.id) === sidStr);
            if (!stu) return;

            // Highlight nav item
            document.querySelectorAll('.student-nav-item').forEach(el => {
                if (el.getAttribute('data-id') === sidStr) {
                    el.classList.add('active');
                } else {
                    el.classList.remove('active');
                }
            });

            // Update Header Info safely
            setElText('activeStudentNumberBadge', `เลขที่ ${stu.number || '-'}`);
            setElText('activeStudentFullName', stu.name || '-');
            const room = commentsRoomSelect ? commentsRoomSelect.value : '';
            const term = commentsTermSelect ? commentsTermSelect.value : 'ภาคเรียนที่ 1';
            const year = commentsYearInput ? commentsYearInput.value : '2569';
            setElText('activeStudentMetaInfo', `รหัส: ${normalizeStudentId(stu.id)} • ห้องเรียน: ${room} • ${term} ปีการศึกษา ${year}`);

            const termBadge = document.getElementById('activeStudentTermBadge');
            if (termBadge) {
                termBadge.innerHTML = `<i class="fa-solid fa-calendar-check"></i> ${term} / ${year}`;
            }

            if (btnSaveCurrentStudent) {
                btnSaveCurrentStudent.innerHTML = `<i class="fa-solid fa-save"></i> บันทึกข้อมูล (${term})`;
            }

            // Load Teacher data (current term or fallback to all maps)
            let tData = currentTeacherCommentsMap[sidStr];
            if (!tData && currentAllTeacherCommentsMap[sidStr]) {
                tData = currentAllTeacherCommentsMap[sidStr][term];
            }
            tData = tData || {};

            for (let i = 1; i <= 7; i++) {
                const el = document.getElementById(`tc_topic_${i}`);
                if (el) el.value = tData[`topic_${i}`] || '';
            }
            const tNameEl = document.getElementById('tc_teacher_name');
            if (tNameEl) tNameEl.value = tData.teacherName || '';

            // Load Parent data (current term or fallback)
            let pData = currentParentCommentsMap[sidStr];
            if (!pData && currentAllParentCommentsMap[sidStr]) {
                pData = currentAllParentCommentsMap[sidStr][term];
            }
            pData = pData || {};

            for (let i = 1; i <= 7; i++) {
                const el = document.getElementById(`pc_topic_${i}`);
                if (el) el.value = pData[`topic_${i}`] || '';
            }
            const pNameEl = document.getElementById('pc_parent_name');
            if (pNameEl) pNameEl.value = pData.parentName || '';
            const pRelEl = document.getElementById('pc_parent_relation');
            if (pRelEl && pData.parentRelation) pRelEl.value = pData.parentRelation;

            // ตรวจสอบว่ามีบันทึกในอีกเทอมหรือไม่
            const otherTerm = term === 'ภาคเรียนที่ 1' ? 'ภาคเรียนที่ 2' : 'ภาคเรียนที่ 1';
            const alertBox = document.getElementById('termSwitchAlertBox');
            const alertText = document.getElementById('termSwitchAlertText');
            const alertBtn = document.getElementById('btnSwitchToOtherTerm');
            
            const otherTeacherData = currentAllTeacherCommentsMap[sidStr] && currentAllTeacherCommentsMap[sidStr][otherTerm];
            const hasOtherTeacher = !!(otherTeacherData && (otherTeacherData.topic_1 || otherTeacherData.topic_2 || otherTeacherData.topic_3));

            if ((!tData.topic_1 && !tData.topic_2) && hasOtherTeacher) {
                if (alertBox) {
                    alertBox.style.display = 'block';
                    alertText.innerHTML = 'พบข้อมูลความคิดเห็นของ <strong>' + stu.name + '</strong> ที่เคยบันทึกไว้ใน <strong>' + otherTerm + '</strong> (ปัจจุบันท่านกำลังดู ' + term + ')';
                    if (alertBtn) alertBtn.onclick = function() { switchCommentsTerm(otherTerm); };
                }
            } else {
                if (alertBox) alertBox.style.display = 'none';
            }

            // Update status badges
            const parentBadge = document.getElementById('parentResponseStatusBadge');
            if (parentBadge) {
                parentBadge.style.borderRadius = '20px';
                parentBadge.style.padding = '6px 14px';
                parentBadge.style.display = 'inline-flex';
                parentBadge.style.alignItems = 'center';
                parentBadge.style.gap = '6px';
                if (pData && (pData.topic_1 || pData.topic_2)) {
                    parentBadge.style.background = '#d1fae5';
                    parentBadge.style.color = '#065f46';
                    parentBadge.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block;"></span> สถานะ: ได้รับคำตอบจากผู้ปกครองแล้ว (' + term + ')';
                } else {
                    parentBadge.style.background = '#fef3c7';
                    parentBadge.style.color = '#92400e';
                    parentBadge.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; display: inline-block;"></span> สถานะ: ยังไม่ได้รับคำตอบ (ครูสามารถช่วยกรอกได้)';
                }
            }

            const timestampText = document.getElementById('commentSaveTimestampText');
            if (tData && tData.lastUpdated) {
                timestampText.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> ครูบันทึกล่าสุดเมื่อ: <strong>${tData.lastUpdated}</strong> (${term})`;
            } else {
                timestampText.innerHTML = `ยังไม่มีประวัติการบันทึกของนักเรียนคนนี้ (${term})`;
            }
        }

        // Save Current Active Student Comment
        function saveCurrentStudentComment(callback) {
            if (!activeCommentStudentId) {
                alert('กรุณาเลือกนักเรียนก่อนบันทึก');
                return;
            }

            const stu = currentCommentsStudents.find(s => String(s.id) === String(activeCommentStudentId));
            if (!stu) {
                alert('ไม่พบข้อมูลนักเรียนที่เลือก กรุณาเลือกนักเรียนใหม่อีกครั้ง');
                return;
            }

            const room = commentsRoomSelect ? commentsRoomSelect.value : '';
            const term = commentsTermSelect ? commentsTermSelect.value : 'ภาคเรียนที่ 1';
            const year = commentsYearInput ? commentsYearInput.value : '2569';
            const grade = (commentsGradeSelect && commentsGradeSelect.value) ? commentsGradeSelect.value : (room.split('/')[0] || '');

            // Teacher data safely retrieved
            const teacherRecord = {
                studentId: normalizeStudentId(stu.id), // ระบบห้ามตัดศูนย์
                studentNo: stu.number,
                studentName: stu.name,
                gradeLevel: grade,
                room: room,
                term: term,
                academicYear: year,
                topic_1: getElVal('tc_topic_1'),
                topic_2: getElVal('tc_topic_2'),
                topic_3: getElVal('tc_topic_3'),
                topic_4: getElVal('tc_topic_4'),
                topic_5: getElVal('tc_topic_5'),
                topic_6: getElVal('tc_topic_6'),
                topic_7: getElVal('tc_topic_7'),
                teacherName: getElVal('tc_teacher_name')
            };

            // Parent data safely retrieved
            const parentRecord = {
                topic_1: getElVal('pc_topic_1'),
                topic_2: getElVal('pc_topic_2'),
                topic_3: getElVal('pc_topic_3'),
                topic_4: getElVal('pc_topic_4'),
                topic_5: getElVal('pc_topic_5'),
                topic_6: getElVal('pc_topic_6'),
                topic_7: getElVal('pc_topic_7'),
                parentName: getElVal('pc_parent_name'),
                parentRelation: getElVal('pc_parent_relation') || 'ผู้ปกครอง'
            };

            // Update in-memory maps
            currentTeacherCommentsMap[stu.id] = Object.assign({}, currentTeacherCommentsMap[stu.id] || {}, teacherRecord, {
                lastUpdated: new Date().toLocaleString('th-TH')
            });
            if (!currentAllTeacherCommentsMap[stu.id]) {
                currentAllTeacherCommentsMap[stu.id] = {};
            }
            currentAllTeacherCommentsMap[stu.id][term] = currentTeacherCommentsMap[stu.id];

            if (parentRecord.topic_1 || parentRecord.topic_2 || parentRecord.parentName) {
                currentParentCommentsMap[stu.id] = Object.assign({}, currentParentCommentsMap[stu.id] || {}, parentRecord);
                if (!currentAllParentCommentsMap[stu.id]) {
                    currentAllParentCommentsMap[stu.id] = {};
                }
                currentAllParentCommentsMap[stu.id][term] = currentParentCommentsMap[stu.id];
            }

            const btn = btnSaveCurrentStudent;
            const orig = `<i class="fa-solid fa-save"></i> บันทึกข้อมูล (${term})`;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึก...';
            btn.disabled = true;

            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        btn.innerHTML = `<i class="fa-solid fa-check"></i> บันทึก ${term} สำเร็จ`;
                        setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 1800);
                        
                        // Slide-in toast notification from right
                        showSlideToast('บันทึกข้อมูลสำเร็จ', 'บันทึกความคิดเห็น ' + stu.name + ' (' + term + ') เรียบร้อยแล้ว', 'success', 3500);

                        // Also save parent record if filled
                        if (parentRecord.topic_1 || parentRecord.topic_2 || parentRecord.parentName) {
                            google.script.run.saveParentComment(stu.id, room, term, parentRecord);
                        }

                        renderStudentCommentsList();
                        selectCommentStudent(activeCommentStudentId);
                        if (callback) callback();
                    })
                    .withFailureHandler(function(err) {
                        btn.innerHTML = orig;
                        btn.disabled = false;
                        showSlideToast('เกิดข้อผิดพลาดในการบันทึก', err.message, 'error', 5000);
                    })
                    .saveTeacherComments(room, term, [teacherRecord]);
            } else {
                setTimeout(() => {
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> บันทึกสำเร็จ (Mock)';
                    setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 1800);
                    showSlideToast('บันทึกข้อมูลสำเร็จ', 'บันทึกความคิดเห็น ' + stu.name + ' (' + term + ') เรียบร้อยแล้ว (Mock)', 'success', 3500);
                    renderStudentCommentsList();
                    selectCommentStudent(activeCommentStudentId);
                    if (callback) callback();
                }, 500);
            }
        }

        btnSaveCurrentStudent?.addEventListener('click', () => saveCurrentStudentComment());
        btnSaveBottomStudent?.addEventListener('click', () => saveCurrentStudentComment());

        // Save All Students in this room
        btnSaveAllRoomComments?.addEventListener('click', () => {
            const room = commentsRoomSelect.value;
            const term = commentsTermSelect.value;
            const year = commentsYearInput.value;
            const grade = commentsGradeSelect.value || room.split('/')[0];

            if (activeCommentStudentId) {
                const stu = currentCommentsStudents.find(s => String(s.id) === String(activeCommentStudentId));
                if (stu) {
                    currentTeacherCommentsMap[stu.id] = {
                        studentId: normalizeStudentId(stu.id), // ระบบห้ามตัดศูนย์
                        studentNo: stu.number,
                        studentName: stu.name,
                        gradeLevel: grade,
                        room: room,
                        term: term,
                        academicYear: year,
                        topic_1: getElVal('tc_topic_1'),
                        topic_2: getElVal('tc_topic_2'),
                        topic_3: getElVal('tc_topic_3'),
                        topic_4: getElVal('tc_topic_4'),
                        topic_5: getElVal('tc_topic_5'),
                        topic_6: getElVal('tc_topic_6'),
                        topic_7: getElVal('tc_topic_7'),
                        teacherName: getElVal('tc_teacher_name'),
                        lastUpdated: new Date().toLocaleString('th-TH')
                    };
                }
            }

            const records = [];
            currentCommentsStudents.forEach(stu => {
                const rec = currentTeacherCommentsMap[stu.id];
                if (rec) {
                    records.push(rec);
                }
            });

            if (records.length === 0) {
                alert('ยังไม่มีข้อมูลความคิดเห็นที่ถูกกรอก');
                return;
            }

            const btn = btnSaveAllRoomComments;
            const orig = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกทุกคน...';
            btn.disabled = true;

            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        btn.innerHTML = '<i class="fa-solid fa-check"></i> บันทึกครบทุกคนเรียบร้อย';
                        setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 2000);
                        showSlideToast('บันทึกทั้งห้องสำเร็จ', 'บันทึกความคิดเห็นนักเรียนห้อง ' + room + ' (' + term + ') ทั้งหมด ' + records.length + ' คน เรียบร้อยแล้ว', 'success', 4000);
                        renderStudentCommentsList();
                    })
                    .withFailureHandler(function(err) {
                        btn.innerHTML = orig;
                        btn.disabled = false;
                        showSlideToast('เกิดข้อผิดพลาด', err.message, 'error', 5000);
                    })
                    .saveTeacherComments(room, term, records);
            } else {
                setTimeout(() => {
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> บันทึกครบทุกคนเรียบร้อย (Mock)';
                    setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 2000);
                    showSlideToast('บันทึกทั้งห้องสำเร็จ', 'บันทึกความคิดเห็นห้อง ' + room + ' เรียบร้อยแล้ว (Mock)', 'success', 4000);
                }, 600);
            }
        });

        // แบบฟอร์มออนไลน์ Modal Logic & QR Code
        function renderParentFormQr(url) {
            const qrContainer = document.getElementById('parentFormQrContainer');
            const qrImg = document.getElementById('parentFormQrImg');
            const downloadLink = document.getElementById('btnDownloadQrCode');

            if (!url || !url.startsWith('http')) {
                if (qrContainer) qrContainer.style.display = 'none';
                return;
            }

            const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=' + encodeURIComponent(url);
            if (qrImg) qrImg.src = qrSrc;
            if (downloadLink) downloadLink.href = qrSrc;
            if (qrContainer) qrContainer.style.display = 'block';
        }

        parentFormUrlInput?.addEventListener('input', function() {
            renderParentFormQr(this.value.trim());
        });

        function openParentFormModalAction() {
            parentFormModal.style.display = 'flex';
            const statusAlert = document.getElementById('parentFormStatusAlert');
            const btnCreate = btnCreateParentGoogleForm;

            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        if (res && res.status === 'success' && res.formUrl) {
                            parentFormUrlInput.value = res.formUrl;
                            renderParentFormQr(res.formUrl);
                            
                            // แสดงสถานะว่าสร้างแล้ว / มีแบบฟอร์มในระบบแล้ว
                            if (statusAlert) {
                                statusAlert.style.display = 'block';
                                statusAlert.style.background = '#dcfce7';
                                statusAlert.style.border = '1px solid #86efac';
                                statusAlert.style.color = '#15803d';
                                statusAlert.innerHTML = `
                                    <div style="display: flex; align-items: flex-start; gap: 10px;">
                                        <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: #10b981; color: white; flex-shrink: 0; font-size: 14px;">
                                            <i class="fa-solid fa-circle-check"></i>
                                        </span>
                                        <div>
                                            <div style="font-weight: 700; color: #065f46; font-size: 14.5px;">
                                                มีแบบฟอร์มอยู่ในระบบแล้ว (สร้างเรียบร้อยแล้ว)
                                            </div>
                                            <div style="color: #047857; font-size: 12.5px; margin-top: 3px;">
                                                ระบบตรวจพบแบบฟอร์มเดิมและเชื่อมโยงกับฐานข้อมูล <code>ParentComments</code> เรียบร้อยแล้ว <strong>ไม่อนุญาตให้กดสร้างฟอร์มใหม่ซ้ำซ้อน</strong><br>
                                                กรณีผู้ปกครองส่งคำตอบซ้ำด้วยรหัสประจำตัวเดิม ระบบจะทำการ<strong>อัปเดตข้อมูลเดิมแทน</strong>อัตโนมัติ
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }
                            if (btnCreate) {
                                btnCreate.setAttribute('data-has-form', 'true');
                                btnCreate.innerHTML = '<i class="fa-solid fa-rotate"></i> อัปเดตห้อง & ซิงค์ชีต (ฟอร์มเดิม)';
                            }
                        } else {
                            if (statusAlert) {
                                statusAlert.style.display = 'block';
                                statusAlert.style.background = '#e0f2fe';
                                statusAlert.style.border = '1px solid #bae6fd';
                                statusAlert.style.color = '#0369a1';
                                statusAlert.innerHTML = `
                                    <div style="display: flex; align-items: flex-start; gap: 10px;">
                                        <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: #0284c7; color: white; flex-shrink: 0; font-size: 14px;">
                                            <i class="fa-solid fa-info"></i>
                                        </span>
                                        <div>
                                            <div style="font-weight: 700; color: #0369a1; font-size: 14.5px;">
                                                ยังไม่มีแบบฟอร์มในระบบ
                                            </div>
                                            <div style="color: #0284c7; font-size: 12.5px; margin-top: 3px;">
                                                ท่านสามารถกดปุ่ม "สร้างแบบฟอร์มอัตโนมัติ" ด้านล่างเพื่อสร้างฟอร์มครั้งแรก หรือวางลิงก์แบบฟอร์มเดิมที่มีอยู่แล้ว
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }
                            if (btnCreate) {
                                btnCreate.setAttribute('data-has-form', 'false');
                                btnCreate.innerHTML = '<i class="fa-solid fa-plus-circle"></i> สร้างแบบฟอร์มอัตโนมัติ';
                            }
                        }
                    })
                    .getParentFormSettings();
            } else {
                if (parentFormUrlInput.value) {
                    renderParentFormQr(parentFormUrlInput.value);
                }
            }
        }

        btnOpenParentFormModal?.addEventListener('click', openParentFormModalAction);
        document.getElementById('btnQuickOpenQrModal')?.addEventListener('click', openParentFormModalAction);

        btnCloseParentFormModal?.addEventListener('click', () => {
            parentFormModal.style.display = 'none';
        });

        document.getElementById('btnSaveParentFormUrl')?.addEventListener('click', () => {
            const url = parentFormUrlInput.value.trim();
            if (!url) {
                showSlideToast('แจ้งเตือน', 'กรุณากรอกลิงก์ แบบฟอร์มออนไลน์', 'warning', 3000);
                return;
            }
            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        if (res && res.status === 'success') {
                            renderParentFormQr(url);
                            showSlideToast('บันทึกลิงก์สำเร็จ', 'บันทึกลิงก์ แบบฟอร์มออนไลน์ ผู้ปกครองและปลดล็อคเรียบร้อยแล้ว', 'success', 3500);
                            openParentFormModalAction(); // รีเฟรชสถานะ
                        } else {
                            const errMsg = (res && res.message) ? res.message : 'ไม่สามารถดึงข้อมูลนักเรียนได้';
                            showSlideToast('เกิดข้อผิดพลาด', errMsg, 'error', 5000);
                        }
                    })
                    .withFailureHandler(function(err) {
                        showSlideToast('บันทึกลิงก์ล้มเหลว', err.message, 'error', 5000);
                    })
                    .saveParentFormUrl(url);
            } else {
                renderParentFormQr(url);
                showSlideToast('บันทึกลิงก์สำเร็จ', 'บันทึกลิงก์แบบฟอร์มผู้ปกครองเรียบร้อยแล้ว (Mock)', 'success', 3000);
            }
        });

        btnCopyParentFormUrl?.addEventListener('click', () => {
            if (!parentFormUrlInput.value || parentFormUrlInput.value.includes('...')) {
                showSlideToast('แจ้งเตือน', 'ยังไม่มีลิงก์แบบฟอร์ม กรุณาวางลิงก์แล้วกดบันทึก หรือกดสร้างแบบฟอร์มอัตโนมัติ', 'warning', 3500);
                return;
            }
            parentFormUrlInput.select();
            document.execCommand('copy');
            showSlideToast('คัดลอกสำเร็จ', 'คัดลอกลิงก์ แบบฟอร์มออนไลน์ เรียบร้อยแล้ว สามารถส่งต่อให้ผู้ปกครองได้เลยครับ', 'success', 3500);
        });

        document.getElementById('btnPrintQrCode')?.addEventListener('click', () => {
            const url = parentFormUrlInput.value.trim();
            if (!url) {
                alert('ยังไม่มีลิงก์แบบฟอร์ม');
                return;
            }
            const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=10&data=' + encodeURIComponent(url);
            const logoUrl = '../../assets/school-logo.png';

            const printWin = window.open('', '_blank', 'width=800,height=900');
            if (!printWin) {
                alert('กรุณาอนุญาตให้เปิดหน้าต่าง Pop-up เพื่อพิมพ์เอกสาร');
                return;
            }

            const printHtml = [
                '<!DOCTYPE html>',
                '<html lang="th">',
                '<head>',
                '    <meta charset="UTF-8">',
                '    <title>QR Code แบบฟอร์มความคิดเห็นผู้ปกครอง</title>',
                '    <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">',
                '    <style>',
                '        body {',
                '            font-family: "Sarabun", sans-serif;',
                '            text-align: center;',
                '            padding: 40px;',
                '            color: #1e293b;',
                '            margin: 0;',
                '        }',
                '        .logo {',
                '            width: 90px;',
                '            height: auto;',
                '            margin-bottom: 12px;',
                '        }',
                '        h1 {',
                '            font-size: 24px;',
                '            margin: 0 0 6px 0;',
                '            color: #0f172a;',
                '            font-weight: 700;',
                '        }',
                '        h2 {',
                '            font-size: 18px;',
                '            margin: 0 0 20px 0;',
                '            color: #475569;',
                '            font-weight: 500;',
                '        }',
                '        .qr-box {',
                '            display: inline-block;',
                '            padding: 20px;',
                '            border: 3px solid #0284c7;',
                '            border-radius: 16px;',
                '            background: #ffffff;',
                '            margin: 15px auto;',
                '            box-shadow: 0 4px 12px rgba(0,0,0,0.08);',
                '        }',
                '        .qr-img {',
                '            width: 280px;',
                '            height: 280px;',
                '            display: block;',
                '        }',
                '        .instruction {',
                '            font-size: 17px;',
                '            color: #0369a1;',
                '            font-weight: bold;',
                '            margin: 20px 0 10px 0;',
                '        }',
                '        .tips {',
                '            font-size: 14px;',
                '            color: #64748b;',
                '            max-width: 520px;',
                '            margin: 0 auto;',
                '            line-height: 1.6;',
                '        }',
                '        .link-box {',
                '            margin-top: 15px;',
                '            font-size: 12px;',
                '            color: #64748b;',
                '            word-break: break-all;',
                '        }',
                '        @media print {',
                '            body { padding: 25px; }',
                '            .no-print { display: none; }',
                '        }',
                '    </style>',
                '</head>',
                '<body>',
                '    <img src="' + logoUrl + '" class="logo" alt="School Logo">',
                '    <h1>โรงเรียนสีตบุตรบำรุง</h1>',
                '    <h2>แบบประเมินความคิดเห็นผู้ปกครองเกี่ยวกับนักเรียน (ตารางที่ 2)</h2>',
                '    <div class="qr-box">',
                '        <img src="' + qrSrc + '" class="qr-img" alt="QR Code">',
                '    </div>',
                '    <p class="instruction">',
                '         กรุณาใช้กล้องโทรศัพท์มือถือ หรือแอป LINE สแกน QR Code เพื่อตอบแบบประเมิน',
                '    </p>',
                '    <p class="tips">',
                '        ข้อมูลความคิดเห็นของท่านจะถูกนำไปใช้ประกอบสมุดรายงานผลการพัฒนาคุณภาพผู้เรียน (ปพ.) เพื่อร่วมมือกันพัฒนาศักยภาพของนักเรียน',
                '    </p>',
                '    <div class="link-box">',
                '        ลิงก์แบบฟอร์ม: ' + url,
                '    </div>',
                '    <div class="no-print" style="margin-top: 30px;">',
                '        <button onclick="window.print()" style="padding: 10px 24px; font-size: 16px; font-weight: bold; background: #0284c7; color: white; border: none; border-radius: 8px; cursor: pointer;">',
                '            สั่งพิมพ์เอกสารนี้ (Print)',
                '        </button>',
                '    </div>',
                '</body>',
                '</html>'
            ].join('\n');

            printWin.document.write(printHtml);
            printWin.document.close();
        });

        btnCreateParentGoogleForm?.addEventListener('click', () => {
            const btn = btnCreateParentGoogleForm;
            const hasForm = btn.getAttribute('data-has-form') === 'true' || !!(parentFormUrlInput.value && !parentFormUrlInput.value.includes('...'));
            
            // ถ้ามีแบบฟอร์มอยู่แล้ว แสดง Popup แจ้งเตือนสถานะมีฟอร์มแล้ว และไม่อนุญาตให้กดสร้างซ้ำ
            if (hasForm) {
                showModal(
                    'success',
                    'มีแบบฟอร์มในระบบแล้ว (สร้างเรียบร้อยแล้ว)',
                    'ระบบมี แบบฟอร์มออนไลน์ สำหรับผู้ปกครองอยู่แล้ว จึงไม่อนุญาตให้กดสร้างฟอร์มใหม่ เพื่อป้องกันชีตและฟอร์มซ้ำซ้อนครับ\n\nระบบจะทำการอัปเดตตัวเลือกห้องเรียนในแบบฟอร์มเดิม และจัดเรียงข้อมูลในฐานข้อมูล ParentComments ตามห้องและเลขที่ให้อัตโนมัติ'
                );
            }

            const orig = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังดำเนินการ...';
            btn.disabled = true;

            if (typeof google !== 'undefined' && google.script) {
                google.script.run
                    .withSuccessHandler(function(res) {
                        btn.innerHTML = orig;
                        btn.disabled = false;
                        if (res && res.status === 'success') {
                            if (res.publishedUrl) {
                                parentFormUrlInput.value = res.publishedUrl;
                                renderParentFormQr(res.publishedUrl);
                            }
                            
                            btn.setAttribute('data-has-form', 'true');
                            btn.innerHTML = '<i class="fa-solid fa-rotate"></i> อัปเดตห้อง & ซิงค์ชีต (ฟอร์มเดิม)';

                            const statusAlert = document.getElementById('parentFormStatusAlert');
                            if (statusAlert) {
                                statusAlert.style.display = 'block';
                                statusAlert.style.background = '#dcfce7';
                                statusAlert.style.border = '1px solid #86efac';
                                statusAlert.style.color = '#15803d';
                                statusAlert.innerHTML = `
                                    <div style="display: flex; align-items: flex-start; gap: 10px;">
                                        <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: #10b981; color: white; flex-shrink: 0; font-size: 14px;">
                                            <i class="fa-solid fa-circle-check"></i>
                                        </span>
                                        <div>
                                            <div style="font-weight: 700; color: #065f46; font-size: 14.5px;">
                                                มีแบบฟอร์มอยู่ในระบบแล้ว (สร้างเรียบร้อยแล้ว)
                                            </div>
                                            <div style="color: #047857; font-size: 12.5px; margin-top: 3px;">
                                                ระบบเชื่อมต่อกับชีต <code>ParentComments</code> เรียบร้อยแล้ว <strong>ไม่อนุญาตให้กดสร้างฟอร์มใหม่ซ้ำซ้อน</strong><br>
                                                กรณีผู้ปกครองส่งคำตอบซ้ำด้วยรหัสประจำตัวเดิม ระบบจะทำการ<strong>อัปเดตข้อมูลเดิมแทน</strong>อัตโนมัติ
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }

                            // Popup ยืนยันสถานะ
                            if (res.alreadyExists) {
                                showModal(
                                    'success',
                                    'สถานะ: มีแบบฟอร์มเดิมอยู่แล้ว',
                                    res.message || 'ระบบตรวจพบแบบฟอร์มเดิมอยู่แล้ว จึงไม่อนุญาตให้สร้างฟอร์มใหม่ซ้ำซ้อน โดยได้อัปเดตตัวเลือกห้องเรียนในฟอร์มเดิม และจัดเรียงข้อมูลในฐานข้อมูลตามห้องและเลขที่เรียบร้อยแล้ว'
                                );
                            } else {
                                showModal(
                                    'success',
                                    'สร้างแบบฟอร์มสำเร็จ',
                                    res.message || 'สร้างแบบฟอร์มใหม่และเชื่อมต่อกับชีต ParentComments เรียบร้อยแล้ว'
                                );
                            }

                            showSlideToast(
                                res.alreadyExists ? 'อัปเดตแบบฟอร์มเดิมสำเร็จ' : 'สร้างแบบฟอร์มสำเร็จ',
                                res.message || 'ระบบจัดการข้อมูลและจัดเรียงชีตเรียบร้อยแล้ว',
                                'success',
                                4000
                            );

                            if (commentsRoomSelect && commentsRoomSelect.value && document.getElementById('commentsWorkspace')?.style?.display !== 'none') {
                                btnLoadStudentComments?.click();
                            }
                        } else {
                            showSlideToast('เกิดข้อผิดพลาด', res ? res.message : 'ไม่สามารถดำเนินการได้', 'error', 5000);
                        }
                    })
                    .withFailureHandler(function(err) {
                        btn.innerHTML = orig;
                        btn.disabled = false;
                        if (err.message && err.message.includes('FormApp')) {
                            showSlideToast('จำเป็นต้องให้สิทธิ์ FormApp', 'กรุณาเปิด ระบบฐานข้อมูลกลาง แล้วกดยอมรับสิทธิ์ FormApp', 'warning', 6000);
                        } else {
                            showSlideToast('เกิดข้อผิดพลาด', err.message, 'error', 5000);
                        }
                    })
                    .setupParentGoogleForm();
            } else {
                setTimeout(() => {
                    btn.innerHTML = orig;
                    btn.disabled = false;
                    const mockUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSc-sample/viewform';
                    parentFormUrlInput.value = mockUrl;
                    renderParentFormQr(mockUrl);
                    showModal('success', 'สถานะ: มีแบบฟอร์มในระบบแล้ว (Mock)', 'ระบบมี แบบฟอร์มออนไลน์ อยู่แล้ว จึงไม่อนุญาตให้สร้างฟอร์มใหม่ซ้ำซ้อน และได้อัปเดตฐานข้อมูลเรียบร้อยแล้ว');
                    showSlideToast('อัปเดตสำเร็จ', 'อัปเดตแบบฟอร์มเดิมและจัดเรียงข้อมูลในฐานข้อมูลตามห้องและเลขที่เรียบร้อยแล้ว (Mock)', 'success', 3500);
                }, 1000);
            }
        });

        // ==========================================
        function generateStudentCommentReportHtml(studentsToPrint) {
            const room = commentsRoomSelect.value;
            const term = commentsTermSelect.value;
            const year = commentsYearInput.value;

            // Generate pages
            const pagesHtml = studentsToPrint.map(stu => {
                const tData = currentTeacherCommentsMap[stu.id] || {};
                const pData = currentParentCommentsMap[stu.id] || {};

                return `
                    <div class="print-page">
                        <div class="page-number">9</div>
                        
                        <div class="doc-header">
                            <h2 class="doc-title">ความคิดเห็นเกี่ยวกับนักเรียน</h2>
                            <div class="doc-meta">
                                <span>ชื่อ <strong>${stu.name}</strong></span>
                                <span>ชั้น <strong>${room}</strong></span>
                                <span>${term}</span>
                            </div>
                        </div>

                        <!-- Table 1: Teacher Comments -->
                        <div class="table-section-title">ความคิดเห็นครูประจำชั้น</div>
                        <table class="report-table">
                            <thead>
                                <tr>
                                    <th style="width: 38%;">เรื่อง</th>
                                    <th style="width: 62%;">ความคิดเห็น</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td class="topic-label">1. ความเอาใจใส่การเรียนและผลสัมฤทธิ์ทางการเรียน</td>
                                    <td class="comment-text">${tData.topic_1 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">2. หน้าที่รับผิดชอบทางโรงเรียน</td>
                                    <td class="comment-text">${tData.topic_2 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">3. การใช้เวลาว่าง</td>
                                    <td class="comment-text">${tData.topic_3 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">4. ความสัมพันธ์กับครูและเพื่อน</td>
                                    <td class="comment-text">${tData.topic_4 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">5. อุปนิสัย-บุคลิกภาพ</td>
                                    <td class="comment-text">${tData.topic_5 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">6. สุขภาพ</td>
                                    <td class="comment-text">${tData.topic_6 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">7. อื่น ๆ</td>
                                    <td class="comment-text">${tData.topic_7 || ''}</td>
                                </tr>
                            </tbody>
                        </table>

                        <!-- Teacher & Director Signatures -->
                        <div class="signature-row" style="margin-top: 15px; margin-bottom: 25px;">
                            <div class="sig-box">
                                <div class="sig-line">.................................................... ครูประจำชั้น</div>
                                <div class="sig-name">(${tData.teacherName || '....................................................'})</div>
                            </div>
                            <div class="sig-box">
                                <div class="sig-line">.................................................... ${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').title : 'ผู้อำนวยการโรงเรียน'}</div>
                                <div class="sig-name">${(window.SitabutrAPI && window.SitabutrAPI.getSignatory) ? window.SitabutrAPI.getSignatory('director', 'ผู้อำนวยการโรงเรียน').formattedName : '(....................................................)'}</div>
                            </div>
                        </div>

                        <!-- Table 2: Parent Comments -->
                        <div class="table-section-title">ความคิดเห็นผู้ปกครอง</div>
                        <table class="report-table">
                            <thead>
                                <tr>
                                    <th style="width: 38%;">เรื่อง</th>
                                    <th style="width: 62%;">ความคิดเห็น</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td class="topic-label">1.ความเอาใจใส่การเรียนและผลสัมฤทธิ์ทางการเรียน</td>
                                    <td class="comment-text">${pData.topic_1 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">2. หน้าที่รับผิดชอบทางบ้าน</td>
                                    <td class="comment-text">${pData.topic_2 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">3. การใช้เวลาว่าง</td>
                                    <td class="comment-text">${pData.topic_3 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">4. ความสัมพันธ์กับผู้ปกครอง</td>
                                    <td class="comment-text">${pData.topic_4 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">5. อุปนิสัย-บุคลิกภาพ</td>
                                    <td class="comment-text">${pData.topic_5 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">6. สุขภาพ</td>
                                    <td class="comment-text">${pData.topic_6 || ''}</td>
                                </tr>
                                <tr>
                                    <td class="topic-label">7. อื่น ๆ</td>
                                    <td class="comment-text">${pData.topic_7 || ''}</td>
                                </tr>
                            </tbody>
                        </table>

                        <!-- Parent Signature -->
                        <div class="signature-row" style="margin-top: 15px; justify-content: flex-end;">
                            <div class="sig-box" style="text-align: right;">
                                <div class="sig-line">.................................................... ผู้ปกครอง</div>
                                <div class="sig-name">(${pData.parentName || '....................................................'})</div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <!DOCTYPE html>
                <html lang="th">
                <head>
                    <meta charset="UTF-8">
                    <title>แบบรายงานความคิดเห็นเกี่ยวกับนักเรียน</title>
                    <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
                    <style>
                        @page {
                            size: A4 portrait;
                            margin: 8mm;
                        }
                        * {
                            box-sizing: border-box;
                            font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;
                        }
                        body {
                            margin: 0;
                            padding: 0;
                            background: #fff;
                            color: #000;
                            font-size: 14pt;
                            line-height: 1.4;
                        }
                        .print-page {
                            page-break-after: always;
                            position: relative;
                            min-height: 260mm;
                            padding-bottom: 20px;
                        }
                        .print-page:last-child {
                            page-break-after: avoid;
                        }
                        .page-number {
                            position: absolute;
                            top: 0;
                            right: 0;
                            font-size: 15pt;
                            font-weight: bold;
                        }
                        .doc-header {
                            text-align: center;
                            margin-top: 10px;
                            margin-bottom: 20px;
                        }
                        .doc-title {
                            font-size: 17pt;
                            font-weight: 600;
                            margin: 0 0 10px 0;
                        }
                        .doc-meta {
                            display: flex;
                            justify-content: center;
                            gap: 25px;
                            font-size: 14pt;
                        }
                        .table-section-title {
                            text-align: center;
                            font-size: 15pt;
                            font-weight: 600;
                            margin: 15px 0 8px 0;
                        }
                        .report-table {
                            width: 100%;
                            border-collapse: collapse;
                            border: 1px solid #000;
                            margin-bottom: 10px;
                        }
                        .report-table th, .report-table td {
                            border: 1px solid #000;
                            padding: 6px 10px;
                            vertical-align: top;
                            font-size: 13pt;
                        }
                        .report-table th {
                            text-align: center;
                            font-weight: 600;
                            background-color: #f8fafc;
                        }
                        .topic-label {
                            font-weight: 500;
                            width: 38%;
                        }
                        .comment-text {
                            width: 62%;
                            min-height: 28px;
                            white-space: pre-wrap;
                        }
                        .signature-row {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            margin-top: 15px;
                            padding: 0 20px;
                        }
                        .sig-box {
                            text-align: center;
                            font-size: 13pt;
                        }
                        .sig-line {
                            margin-bottom: 4px;
                        }
                        .sig-name {
                            font-size: 12pt;
                            color: #333;
                        }
                        @media print {
                            body {
                                -webkit-print-color-adjust: exact;
                                print-color-adjust: exact;
                            }
                        }
                    </style>
                </head>
                <body>
                    ${pagesHtml}
                    <script>
                        window.onload = function() {
                            window.print();
                        };
                    <\/script>
                </body>
                </html>
            `;
        }

        // Print handlers
        btnPrintCurrentStudent?.addEventListener('click', () => {
            if (!activeCommentStudentId) {
                alert('กรุณาเลือกนักเรียน');
                return;
            }
            const stu = currentCommentsStudents.find(s => String(s.id) === String(activeCommentStudentId));
            if (!stu) return;

            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                alert('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณากดอนุญาตป๊อปอัป');
                return;
            }

            const html = generateStudentCommentReportHtml([stu]);
            printWindow.document.open();
            printWindow.document.write(html);
            printWindow.document.close();
        });

        btnPrintAllCommentsRoom?.addEventListener('click', () => {
            if (currentCommentsStudents.length === 0) {
                alert('ไม่มีรายชื่อนักเรียน');
                return;
            }

            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                alert('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณากดอนุญาตป๊อปอัป');
                return;
            }

            const html = generateStudentCommentReportHtml(currentCommentsStudents);
            printWindow.document.open();
            printWindow.document.write(html);
            printWindow.document.close();
        });
