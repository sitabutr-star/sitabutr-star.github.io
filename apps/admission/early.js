    document.addEventListener("DOMContentLoaded", function() {
        const d = new Date();
        const thMonths = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
        const currentYearBE = d.getFullYear() + 543;
        
        document.querySelectorAll('.auto-year-be').forEach(el => {
            if(el.tagName === 'INPUT') { el.value = currentYearBE; } else { el.innerText = currentYearBE; }
        });

        document.getElementById('app_date_picker').addEventListener('change', function() {
            if(!this.value) return;
            const dateObj = new Date(this.value);
            document.getElementById('app_date').value = dateObj.getDate();
            document.getElementById('app_month').value = thMonths[dateObj.getMonth()];
            document.getElementById('app_year').value = dateObj.getFullYear() + 543;
        });

        if (!document.getElementById('app_date').value) {
            let yyyy = d.getFullYear();
            let mm = String(d.getMonth() + 1).padStart(2, '0');
            let dd = String(d.getDate()).padStart(2, '0');
            let picker = document.getElementById('app_date_picker');
            if(picker) { picker.value = `${yyyy}-${mm}-${dd}`; picker.dispatchEvent(new Event('change')); }
        }
    });

    function toggleCurriculum() {
        const level = document.querySelector('input[name="level"]:checked');
        const section = document.getElementById('curriculum-section');
        if (!section) return;
        if (level && (level.value === 'มัธยม' || level.value === 'ประถม')) {
            section.style.display = 'flex';
            filterAndPopulateCurriculumDropdown(level.value);
        } else {
            section.style.display = 'none';
            let sel = document.getElementById('level_curriculum');
            if (sel) sel.value = '';
        }
        syncCurriculumToReport();
    }

    let curriculumCache = null;

    function getReadableCurriculumName(idOrName, callback) {
        if (!idOrName) return callback('');
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrName.trim());
        if (!isUuid) return callback(idOrName);

        if (curriculumCache) {
            const found = curriculumCache.find(c => c.id === idOrName.trim());
            const label = found ? (found.programName || found.gradeLevel || idOrName) : idOrName;
            return callback(label);
        }

        if (typeof google !== 'undefined' && google.script && google.script.run && google.script.run.getAvailableCurriculums) {
            google.script.run.withSuccessHandler(list => {
                curriculumCache = list || [];
                const found = curriculumCache.find(c => c.id === idOrName.trim());
                const label = found ? (found.programName || found.gradeLevel || idOrName) : idOrName;
                callback(label);
            }).getAvailableCurriculums();
        } else {
            callback(idOrName);
        }
    }

    function renderClassTypeBox(selectedCurrVal) {
        const container = document.getElementById('regClassTypeCheckboxes');
        if (!container) return;

        getReadableCurriculumName(selectedCurrVal || '', function(targetLabel) {
            const targetText = (targetLabel || selectedCurrVal || '').trim();

            const renderItems = function(list) {
                container.innerHTML = '';
                let items = [];
                const level = document.querySelector('input[name="level"]:checked');
                const levelVal = level ? level.value : '';

                if (list && list.length > 0) {
                    list.forEach(c => {
                        const name = (c.programName || c.gradeLevel || c.id).trim();
                        const gl = (c.gradeLevel || '').toString().toLowerCase();
                        
                        let matchLevel = false;
                        if (levelVal === 'ประถม') {
                            matchLevel = gl.includes('ประถม') || gl.includes('p');
                        } else if (levelVal === 'มัธยม') {
                            matchLevel = gl.includes('มัธยม') || gl.includes('ม.') || gl.includes('m');
                        } else {
                            matchLevel = true;
                        }

                        if (matchLevel && name && !items.some(it => it.name === name)) {
                            items.push({ id: c.id, name: name });
                        }
                    });
                }

                if (items.length === 0) {
                    items = [
                        { id: 'normal', name: 'ห้องเรียนปกติ' },
                        { id: 'cec', name: 'ห้องเรียน CEC' }
                    ];
                }

                items.forEach(item => {
                    const isMatch = (targetText !== '') && (
                        item.id === selectedCurrVal ||
                        item.name === targetText ||
                        targetText.includes(item.name) ||
                        item.name.includes(targetText)
                    );
                    
                    const boxHtml = isMatch ? '<span class="custom-box"></span>' : '<span class="custom-box"></span>';
                    const lbl = document.createElement('span');
                    lbl.style.cssText = 'display:inline-flex; align-items:center; gap:4px; margin:0; cursor:default; font-size:0.88em; font-weight:500; color:#000;';
                    lbl.innerHTML = `${boxHtml} ${item.name}`;
                    container.appendChild(lbl);
                });
            };

            if (curriculumCache) {
                renderItems(curriculumCache);
            } else if (typeof google !== 'undefined' && google.script && google.script.run && google.script.run.getAvailableCurriculums) {
                google.script.run.withSuccessHandler(function(list) {
                    curriculumCache = list || [];
                    renderItems(curriculumCache);
                    if (typeof applyTranslation === 'function' && typeof currentLang !== 'undefined' && currentLang !== 'th') {
                        applyTranslation(currentLang);
                    }
                }).getAvailableCurriculums();
            } else {
                renderItems([]);
            }
            if (typeof applyTranslation === 'function' && typeof currentLang !== 'undefined' && currentLang !== 'th') {
                applyTranslation(currentLang);
            }
        });
    }

    function syncCurriculumToReport() {
        const level = document.querySelector('input[name="level"]:checked');
        let currVal = '';
        if (level && (level.value === 'มัธยม' || level.value === 'ประถม')) {
            let sel = document.getElementById('level_curriculum');
            if (sel) currVal = sel.value || '';
        }

        getReadableCurriculumName(currVal, function(label) {
            const rc = document.getElementById('reg_curriculum');
            if (rc) rc.value = label;
            renderClassTypeBox(currVal);
        });
    }

    function filterAndPopulateCurriculumDropdown(levelType, savedVal) {
        const sel = document.getElementById('level_curriculum');
        if (!sel) return;

        if (!savedVal) {
            savedVal = sel.getAttribute('data-saved-val') || '';
        }

        sel.innerHTML = '<option value="">-- กรุณาเลือกหลักสูตร --</option>';
        if (!curriculumCache) return;

        const filtered = curriculumCache.filter(function(c) {
            const gl = (c.gradeLevel || '').toString().toLowerCase();
            if (levelType === 'ประถม') {
                return gl.includes('ประถม') || gl.includes('p');
            } else if (levelType === 'มัธยม') {
                return gl.includes('มัธยม') || gl.includes('ม.') || gl.includes('m');
            }
            return false;
        });

        if (filtered.length > 0) {
            filtered.forEach(function(c) {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = c.programName || c.id;
                sel.appendChild(opt);
            });
        } else {
            sel.innerHTML += '<option value="" disabled>ไม่พบหลักสูตรสำหรับระดับชั้นนี้</option>';
        }

        if (savedVal) {
            sel.value = savedVal;
            sel.removeAttribute('data-saved-val');
        }
        syncCurriculumToReport();
        if (typeof applyTranslation === 'function' && typeof currentLang !== 'undefined' && currentLang !== 'th') {
            applyTranslation(currentLang);
        }
    }

    // โหลดหลักสูตรจากระบบหลักสูตรหลัก (CURRICULUM_DB_ID) แบบ dynamic
    function loadCurriculums(savedVal) {
        if (typeof google === 'undefined' || !google.script) return;
        google.script.run
            .withSuccessHandler(function(list) {
                curriculumCache = list || [];
                const level = document.querySelector('input[name="level"]:checked');
                if (level && (level.value === 'มัธยม' || level.value === 'ประถม')) {
                    filterAndPopulateCurriculumDropdown(level.value, savedVal);
                }
            })
            .getAvailableCurriculums();
    }

    function copyAddress() {
        if(document.getElementById('copyAddr').checked) {
            document.getElementById('c_house').value = document.getElementsByName('p_house')[0].value;
            document.getElementById('c_moo').value = document.getElementsByName('p_moo')[0].value;
            document.getElementById('c_village').value = document.getElementsByName('p_village')[0].value;
            document.getElementById('c_soi').value = document.getElementsByName('p_soi')[0].value;
            document.getElementById('c_road').value = document.getElementsByName('p_road')[0].value;
            document.getElementById('c_phone').value = document.getElementsByName('p_phone')[0].value;
            var pv = document.getElementsByName('p_province')[0].value;
            var dv = document.getElementsByName('p_district')[0].value;
            var sv = document.getElementsByName('p_subdistrict')[0].value;
            var zv = document.getElementsByName('p_zip')[0].value;
            if (window.SitabutrThaiAddress) {
                window.SitabutrThaiAddress.setValues('adm_curr', { province: pv, district: dv, subdistrict: sv, zip: zv });
            } else {
                document.getElementById('c_province').value = pv;
                document.getElementById('c_district').value = dv;
                document.getElementById('c_subdistrict').value = sv;
                document.getElementById('c_zip').value = zv;
            }
        } else {
            ['c_house','c_moo','c_village','c_soi','c_road','c_zip','c_phone'].forEach(id => document.getElementById(id).value = "");
            if (window.SitabutrThaiAddress) window.SitabutrThaiAddress.setValues('adm_curr', {});
        }
    }
    
    function copyAddressToFather() {
        if(document.getElementById('copyAddrFather').checked) {
            document.getElementsByName('f_house')[0].value = document.getElementsByName('p_house')[0].value;
            document.getElementsByName('f_moo')[0].value = document.getElementsByName('p_moo')[0].value;
            document.getElementsByName('f_village')[0].value = document.getElementsByName('p_village')[0].value;
            document.getElementsByName('f_soi')[0].value = document.getElementsByName('p_soi')[0].value;
            document.getElementsByName('f_road')[0].value = document.getElementsByName('p_road')[0].value;
            var pv = document.getElementsByName('p_province')[0].value;
            var dv = document.getElementsByName('p_district')[0].value;
            var sv = document.getElementsByName('p_subdistrict')[0].value;
            var zv = document.getElementsByName('p_zip')[0].value;
            if (window.SitabutrThaiAddress) {
                window.SitabutrThaiAddress.setValues('adm_father', { province: pv, district: dv, subdistrict: sv, zip: zv });
            } else {
                document.getElementsByName('f_prov')[0].value = pv;
                document.getElementsByName('f_dist')[0].value = dv;
                document.getElementsByName('f_sub')[0].value = sv;
                document.getElementsByName('f_zip')[0].value = zv;
            }
        } else {
            ['f_house','f_moo','f_village','f_soi','f_road','f_zip'].forEach(name => document.getElementsByName(name)[0].value = "");
            if (window.SitabutrThaiAddress) window.SitabutrThaiAddress.setValues('adm_father', {});
        }
    }
    
    function copyAddressToMother() {
        if(document.getElementById('copyAddrMother').checked) {
            document.getElementsByName('m_house')[0].value = document.getElementsByName('p_house')[0].value;
            document.getElementsByName('m_moo')[0].value = document.getElementsByName('p_moo')[0].value;
            document.getElementsByName('m_village')[0].value = document.getElementsByName('p_village')[0].value;
            document.getElementsByName('m_soi')[0].value = document.getElementsByName('p_soi')[0].value;
            document.getElementsByName('m_road')[0].value = document.getElementsByName('p_road')[0].value;
            var pv = document.getElementsByName('p_province')[0].value;
            var dv = document.getElementsByName('p_district')[0].value;
            var sv = document.getElementsByName('p_subdistrict')[0].value;
            var zv = document.getElementsByName('p_zip')[0].value;
            if (window.SitabutrThaiAddress) {
                window.SitabutrThaiAddress.setValues('adm_mother', { province: pv, district: dv, subdistrict: sv, zip: zv });
            } else {
                document.getElementsByName('m_prov')[0].value = pv;
                document.getElementsByName('m_dist')[0].value = dv;
                document.getElementsByName('m_sub')[0].value = sv;
                document.getElementsByName('m_zip')[0].value = zv;
            }
        } else {
            ['m_house','m_moo','m_village','m_soi','m_road','m_zip'].forEach(name => document.getElementsByName(name)[0].value = "");
            if (window.SitabutrThaiAddress) window.SitabutrThaiAddress.setValues('adm_mother', {});
        }
    }
    
    function previewImage(event) {
        let reader = new FileReader();
        reader.onload = function() {
            let output = document.getElementById('photo-preview');
            if (output) { output.src = reader.result; output.style.display = 'block'; }
            let uploadPreview = document.getElementById('upload-photo-preview');
            let previewBox = document.getElementById('photo-upload-preview-box');
            if (uploadPreview) { uploadPreview.src = reader.result; uploadPreview.style.display = 'inline-block'; }
            if (previewBox) { previewBox.style.display = 'block'; }
        }
        if(event.target.files && event.target.files[0]) reader.readAsDataURL(event.target.files[0]);
    }

    const cvs = document.getElementById('sigCanvas'), ctx = cvs ? cvs.getContext('2d') : null;
    if (cvs) {
        cvs.width = cvs.parentElement && cvs.parentElement.offsetWidth > 0 ? cvs.parentElement.offsetWidth : (cvs.offsetWidth || 280);
    }
    let draw = false;
    let isSigDrawn = false;
    if (ctx) {
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#1e3a8a";
    }

    if (cvs) {
        cvs.onmousedown = (e) => { draw = true; isSigDrawn = true; ctx.beginPath(); ctx.moveTo(e.offsetX, e.offsetY); };
        cvs.onmousemove = (e) => { if(draw){ ctx.lineTo(e.offsetX, e.offsetY); ctx.stroke(); } };
        cvs.onmouseup = cvs.onmouseout = () => draw = false;
        
        cvs.addEventListener('touchstart', e => { 
            e.preventDefault(); 
            draw = true; 
            isSigDrawn = true;
            const r = cvs.getBoundingClientRect(); 
            ctx.beginPath(); 
            ctx.moveTo(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top); 
        }, {passive:false});
        
        cvs.addEventListener('touchmove', e => { 
            e.preventDefault(); 
            if(draw){ 
                const r = cvs.getBoundingClientRect(); 
                ctx.lineTo(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top); 
                ctx.stroke(); 
            } 
        }, {passive:false});
        
        cvs.addEventListener('touchend', () => draw = false);
    }
    
    function clearSig() { if(ctx) { ctx.clearRect(0,0,1000,1000); } isSigDrawn = false; }

    // Responsive orientation change & resize handler preserving signatures
    window.addEventListener('resize', function() {
        clearTimeout(window._sigResizeTimer);
        window._sigResizeTimer = setTimeout(function() {
            if (cvs && cvs.parentElement) {
                const newW = cvs.parentElement.offsetWidth;
                if (newW > 50 && Math.abs(newW - cvs.width) > 15) {
                    const temp = document.createElement('canvas');
                    temp.width = cvs.width;
                    temp.height = cvs.height;
                    const tCtx = temp.getContext('2d');
                    tCtx.drawImage(cvs, 0, 0);

                    cvs.width = newW;
                    if (ctx) {
                        ctx.lineWidth = 2.5;
                        ctx.lineCap = "round";
                        ctx.strokeStyle = "#1e3a8a";
                        ctx.drawImage(temp, 0, 0);
                    }
                }
            }
        }, 200);
    });

    /**
     * บีบอัดรูปภาพฝั่ง Client ก่อนอัปโหลด (รองรับมือถือความละเอียดสูง)
     * คงขนาดไม่เกิน 1600px และ JPEG 0.82 คุณภาพชัดเจน ขนาดลดลง 90-95%
     * ไฟล์ PDF จะถูกส่งต่อโดยตรงไม่แปลง
     */
    const compressImageIfNeeded = (file) => new Promise((resolve) => {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            resolve(file);
            return;
        }
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            URL.revokeObjectURL(url);
            const MAX_DIM = 1600;
            let w = img.width;
            let h = img.height;
            if (w > MAX_DIM || h > MAX_DIM) {
                if (w > h) {
                    h = Math.round((h * MAX_DIM) / w);
                    w = MAX_DIM;
                } else {
                    w = Math.round((w * MAX_DIM) / h);
                    h = MAX_DIM;
                }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const cctx = canvas.getContext('2d');
            cctx.drawImage(img, 0, 0, w, h);
            canvas.toBlob((blob) => {
                if (blob && blob.size < file.size) {
                    resolve(new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", { type: "image/jpeg" }));
                } else {
                    resolve(file);
                }
            }, 'image/jpeg', 0.82);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file);
        };
        img.src = url;
    });

    const getBase64 = async (file) => {
        if (!file) return null;
        let processedFile = file;
        if (file.type && file.type.startsWith('image/')) {
            try {
                processedFile = await compressImageIfNeeded(file);
            } catch(e) {
                processedFile = file;
            }
        }
        return new Promise((res, rej) => {
            const reader = new FileReader();
            reader.onload = () => res({ name: processedFile.name, mimeType: processedFile.type, data: reader.result.split(',')[1] });
            reader.onerror = e => rej(e);
            reader.readAsDataURL(processedFile);
        });
    };

    function goToDashboard() {
        const btn = document.getElementById('btnBack');
        btn.innerHTML = "กำลังกลับหน้าหลัก... ";
        google.script.run.withSuccessHandler(url => { window.top.location.href = url; }).getAppUrl();
    }

    async function submitData() {
        const form = document.getElementById('applicationForm');
        const formData = new FormData(form);
        let payload = {};
        for (let [k, v] of formData.entries()) if (!(v instanceof File)) payload[k] = v;

        // ตรวจสอบความถูกต้องของข้อมูลจำเป็น (Client Pre-validation)
        if (!payload.level) {
            toastWarning(getT("กรุณาเลือกระดับชั้นที่ต้องการสมัครเรียน"));
            return;
        }
        const studentId = (payload.student_id || "").trim();
        if (!studentId || studentId.length < 13 || (window.SitabutrFormGate && !window.SitabutrFormGate.validateThaiId(studentId))) {
            toastWarning(getT("กรุณากรอกเลขประจำตัวประชาชน 13 หลักให้ครบถ้วนถูกต้อง"));
            return;
        }
        if (window.SitabutrFormGate) {
            const cd = window.SitabutrFormGate.checkCooldown('admission', 60);
            if (!cd.allowed) {
                toastWarning("กรุณารออีก " + cd.waitSeconds + " วินาที ก่อนส่งใบสมัครอีกครั้ง");
                return;
            }
        }
        const studentName = (payload.student_name_th || "").trim();
        if (!studentName) {
            toastWarning(getT("กรุณากรอกชื่อ-นามสกุลของผู้สมัครเรียน"));
            return;
        }
        let sigData = cvs.toDataURL("image/png");
        if (!isSigDrawn && (!sigData || sigData.length < 1000)) {
            toastWarning(getT("กรุณาลงลายมือชื่อผู้ปกครองในช่องลายเซ็นก่อนส่งใบสมัคร"));
            return;
        }

        const btn = document.getElementById('submitBtn');
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + getT('กำลังเตรียมข้อมูลและอัปโหลดไฟล์...'); btn.disabled = true;
        try {
            payload.signature = sigData;

            const fileFields = ['student_photo', 'doc_transcript_1', 'doc_transcript_6', 'doc_transcript_7', 'doc_house_student', 'doc_house_father', 'doc_house_mother', 'doc_house_parent', 'doc_id_student', 'doc_id_father', 'doc_id_mother', 'doc_id_parent', 'doc_birth_student', 'doc_name_student', 'doc_name_father', 'doc_name_mother', 'doc_name_parent'];
            for(let key of fileFields) {
                let el = document.getElementById(key);
                if(el && el.files[0]) payload[key] = await getBase64(el.files[0]);
            }

            google.script.run.withSuccessHandler(()=>{
                if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('admission');
                showPopup({
                    type: 'success',
                    title: getT('สำเร็จ'),
                    message: getT('ส่งใบสมัครเรียนสำเร็จ! ทางโรงเรียนได้รับข้อมูลการสมัครของคุณแล้ว'),
                    okText: getT('ตกลง'),
                    onOk: () => {
                        google.script.run.withSuccessHandler(url => { window.top.location.href = url; }).getAppUrl();
                    }
                });
            }).withFailureHandler(e=>{
                toastError(getT("เกิดข้อผิดพลาด: ") + e.message); btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> ' + getT('ยืนยันส่งใบสมัครเรียนออนไลน์'); btn.disabled = false;
            }).processRegistration(payload);
        } catch(e) { toastError(getT("เกิดข้อผิดพลาดในการทำรายการ กรุณาลองใหม่อีกครั้ง")); btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> ' + getT('ยืนยันส่งใบสมัครเรียนออนไลน์'); btn.disabled = false; }
    }

    function hideMainLoader() {
        const loader = document.getElementById('mainLoader');
        if (loader) loader.style.display = 'none';
    }

    document.addEventListener("DOMContentLoaded", function() {
        let loaderDismissed = false;

        // Hard failsafe: always hide loader within 300ms to unblock form interaction
        setTimeout(function() {
            if (!loaderDismissed) {
                hideMainLoader();
                loaderDismissed = true;
            }
        }, 300);

        // โหลดรายการหลักสูตรทันทีเมื่อหน้าเว็บพร้อม (ไม่รอโหลดข้อมูลนักเรียน)
        loadCurriculums();

        function getParams() {
            let params = {};
            try {
                const urlParams = new URLSearchParams(window.location.search);
                params.print_id = urlParams.get('print_id') || "";
                params.edit_id  = urlParams.get('edit_id') || "";
                params.auto_id  = urlParams.get('auto_id') || "";
                params.doc_type = urlParams.get('doc_type') || "";
            } catch(e){}
            return params;
        }

        const directParams = getParams();
        let pId = directParams.print_id ? directParams.print_id.trim() : "";
        let eId = directParams.edit_id  ? directParams.edit_id.trim()  : "";
        let aId = directParams.auto_id  ? directParams.auto_id.trim()  : "";

        // For normal new registration (no params): hide loader immediately
        if (pId === "" && eId === "") {
            hideMainLoader();
            loaderDismissed = true;
        }

        function initFormLogic(pId, eId, aId) {
            if (pId === "" && eId === "") { hideMainLoader(); loaderDismissed = true; return; }
            if (loaderDismissed) return;
            loaderDismissed = true;

            if (pId !== "") {
                document.getElementById('loaderTitle').innerHTML = 'กำลังสร้างเอกสารรายงาน PDF... ';
                document.getElementById('loaderSubtitle').innerHTML = 'ระบบกำลังรวบรวมไฟล์และจัดหน้ากระดาษ A4 ครับ';

                document.getElementById('submitBtn').style.display = 'none';
                document.getElementById('btnBack').style.display = 'none';
                document.querySelectorAll('.upload-area').forEach(el => el.style.display = 'none');
                document.querySelectorAll('.btn-red').forEach(btn => btn.style.display = 'none');

                document.querySelectorAll('input, select').forEach(el => {
                    if(el.type !== 'radio' && el.type !== 'checkbox') {
                        el.style.border = 'none'; el.style.borderBottom = '1px dotted #000'; el.style.background = 'transparent'; el.style.boxShadow = 'none'; el.readOnly = true;
                    } else { el.disabled = true; }
                });

                google.script.run.withSuccessHandler(data => {
                    if(!data || Object.keys(data).length === 0) {
                        document.getElementById('mainLoader').innerHTML = '<h2 style="color:red;">ไม่พบฐานข้อมูลผู้สมัคร!</h2><p>รหัสอ้างอิง: ' + pId + '</p>';
                        return;
                    }
                    populateForm(data);
                    hideMainLoader();
                    document.body.classList.add('pdf-view-mode');

                    const docType = (directParams.doc_type || "").trim();
                    const appSec = document.getElementById('applicationFormSection');
                    const enrollSec = document.getElementById('enrollmentFormSection');

                    if (docType === 'enrollment') {
                        if (appSec) appSec.style.display = 'none';
                        if (enrollSec) {
                            enrollSec.style.display = 'block';
                            enrollSec.style.borderTop = 'none';
                            enrollSec.style.marginTop = '0';
                            enrollSec.style.paddingTop = '0';
                        }
                    } else {
                        if (appSec) appSec.style.display = 'block';
                        if (enrollSec) enrollSec.style.display = 'block';
                    }

                    // แสดง PDF Viewer Toolbar แบบ floating
                    const toolbar = document.createElement('div');
                    toolbar.id = 'pdfViewerToolbar';
                    toolbar.className = 'no-print';
                    toolbar.style.cssText = [
                        'position:fixed', 'top:0', 'left:0', 'width:100%', 'z-index:9999',
                        'background:#1e293b', 'color:#fff',
                        'display:flex', 'align-items:center', 'justify-content:space-between',
                        'padding:10px 24px', 'box-shadow:0 4px 20px rgba(0,0,0,0.35)',
                        'font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;'
                    ].join(';');

                    const docTitle = (docType === 'enrollment') ? 'ใบมอบตัวนักเรียน' : 'ใบสมัครเข้าเรียน (ฉบับเต็ม)';
                    const nameText = (data.student_name_th || data.student_id || 'ใบสมัครนักเรียน');
                    toolbar.innerHTML = `
                        <div style="display:flex;align-items:center;gap:10px;">
                            <span style="font-size:1.3em;"></span>
                            <div>
                                <div style="font-weight:700;font-size:1em;color:#f8fafc;">PDF Viewer - ${docTitle}</div>
                                <div style="font-size:0.78em;color:#94a3b8;">${nameText}</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:10px;align-items:center;">
                            <button onclick="window.print()" style="background:#3b82f6;border:none;color:#fff;padding:8px 20px;border-radius:8px;cursor:pointer;font-size:0.92em;font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;display:inline-flex;align-items:center;gap:6px;font-weight:600;"> พิมพ์ / บันทึก PDF</button>
                            <button onclick="window.close()" style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);color:#f1f5f9;padding:8px 16px;border-radius:8px;cursor:pointer;font-size:0.92em;font-family:TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;"> ปิด</button>
                        </div>
                    `;
                    document.body.insertBefore(toolbar, document.body.firstChild);

                    // เพิ่ม padding-top ให้เนื้อหาไม่ถูก toolbar บัง
                    document.body.style.paddingTop = '60px';

                }).withFailureHandler(err => {
                    document.getElementById('mainLoader').innerHTML = '<h2 style="color:red;">เกิดข้อผิดพลาด</h2><p>' + err.message + '</p>';
                }).getRawDataForPrint(pId);
            } 
            else if (eId !== "" && aId !== "") {
                document.getElementById('loaderTitle').innerHTML = 'กำลังดึงประวัติการสมัคร... ';
                document.getElementById('loaderSubtitle').innerHTML = 'ระบบกำลังเตรียมช่องข้อมูลเดิมเพื่อแก้ไขครับ';
                
                document.getElementById('mainFormTitle').innerText = "แก้ไขข้อมูลใบสมัคร";
                document.title = "แก้ไขข้อมูล - โรงเรียนสีตบุตรบำรุง";
                const btn = document.getElementById('submitBtn');
                btn.innerHTML = " บันทึกแก้ไขและเขียนทับข้อมูลเดิม";
                btn.classList.remove('btn-green');
                btn.classList.add('btn-yellow');
                btn.onclick = () => saveEditData(aId, eId);

                google.script.run.withSuccessHandler(data => {
                    if(!data || Object.keys(data).length === 0) {
                        document.getElementById('mainLoader').innerHTML = '<h2 style="color:red;">ไม่พบข้อมูลนักเรียนคนดังกล่าว!</h2><p>รหัสอ้างอิง: ' + eId + '</p>';
                        return;
                    }
                    populateForm(data); 
                    document.getElementById('mainLoader').style.display = 'none';
                }).withFailureHandler(err => {
                    document.getElementById('mainLoader').innerHTML = '<h2 style="color:red;">เกิดข้อผิดพลาดในการโหลดข้อมูล</h2><p>' + err.message + '</p>';
                }).getRawDataForPrint(eId);
            } else {
                hideMainLoader();
            }
        }

        // Try print/edit mode via google.script.url.getLocation
        if (pId !== "" || eId !== "") {
            initFormLogic(pId, eId, aId);
        } else if (typeof google !== 'undefined' && google.script && google.script.url && google.script.url.getLocation) {
            google.script.url.getLocation(function(loc) {
                let gPId = loc.parameter.print_id ? loc.parameter.print_id.toString().trim() : "";
                let gEId = loc.parameter.edit_id  ? loc.parameter.edit_id.toString().trim()  : "";
                let gAId = loc.parameter.auto_id  ? loc.parameter.auto_id.toString().trim()  : "";
                // Only activate print/edit loader if params are present
                if (gPId !== "" || gEId !== "") {
                    loaderDismissed = false; // re-enable so initFormLogic can run
                    initFormLogic(gPId, gEId, gAId);
                }
                // else: normal form - already hidden above
            });
        }
        // else: already hidden by top-of-function check
    });

    function populateForm(data) {
        if(!data) return;
        
        function safeSetValue(selector, value) {
            let el = document.querySelector(selector);
            if (el) el.value = value || "";
        }
        function safeSetByNameValue(name, value) {
            let elements = document.getElementsByName(name);
            if (elements.length > 0) {
                if (elements[0].type === 'radio' || elements[0].type === 'checkbox') {
                    for (let i = 0; i < elements.length; i++) {
                        if (elements[i].value === value) elements[i].checked = true;
                    }
                } else { elements[0].value = value || ""; }
            }
        }

        for(let key in data) { safeSetByNameValue(key, data[key]); }
        
        if (data.app_date && data.app_month && data.app_year) {
            const thMonths = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
            let mIndex = thMonths.indexOf(data.app_month) + 1;
            if (mIndex > 0) {
                let mm = String(mIndex).padStart(2, '0');
                let dd = String(data.app_date).padStart(2, '0');
                let yyyy = parseInt(data.app_year) - 543;
                let picker = document.getElementById('app_date_picker');
                if(picker) picker.value = `${yyyy}-${mm}-${dd}`;
            }
        }

        let photoSrc = "";
        if (data.photoUrl) {
            if (data.photoUrl.includes("uc?export=view&id=")) {
                let fId = data.photoUrl.split("id=")[1].split("&")[0];
                photoSrc = "https://drive.google.com/thumbnail?id=" + fId + "&sz=w1000";
            } else { photoSrc = data.photoUrl; }
        } else if (data.photo && data.photo.data) {
            photoSrc = "data:" + data.photo.mimeType + ";base64," + data.photo.data;
        }

        if (photoSrc) {
            let p1 = document.getElementById('photo-preview'); if(p1) { p1.src = photoSrc; p1.style.display = 'block'; }
            let p2 = document.getElementById('reg-photo-preview'); if(p2) { p2.src = photoSrc; p2.style.display = 'block'; }
            let p3 = document.getElementById('upload-photo-preview'); if(p3) { p3.src = photoSrc; p3.style.display = 'inline-block'; }
            let pbox = document.getElementById('photo-upload-preview-box'); if(pbox) { pbox.style.display = 'block'; }
        }

        let sigSrc1 = "";
        if (data.sigUrl) {
            if (data.sigUrl.includes("uc?export=view&id=")) {
                let fId = data.sigUrl.split("id=")[1].split("&")[0];
                sigSrc1 = "https://drive.google.com/thumbnail?id=" + fId + "&sz=w1000";
            } else { sigSrc1 = data.sigUrl; }
        } else if (data.signature && data.signature.length > 3000) { sigSrc1 = data.signature; }
        
        if (sigSrc1) {
            if(typeof ctx !== 'undefined' && sigSrc1.startsWith('data:')) {
                let img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0); img.src = sigSrc1;
            }
            let s1 = document.getElementById('print-sig-preview'); if(s1) { s1.src = sigSrc1; s1.style.display = 'block'; }
            let s2 = document.getElementById('reg-sig-preview'); if(s2) { s2.src = sigSrc1; s2.style.display = 'block'; }
        }

        if(data.staffEnrollDate) safeSetValue('input[name="reg_enroll_date"]', data.staffEnrollDate);
        if(data.staffStudentID) safeSetValue('input[name="student_id_auto"]', data.staffStudentID);
        
        // Staff sign inside print template
        let staffSigSrc = "";
        if (data.staffSigUrl) {
             if (data.staffSigUrl.includes("uc?export=view&id=")) {
                let fId = data.staffSigUrl.split("id=")[1].split("&")[0];
                staffSigSrc = "https://drive.google.com/thumbnail?id=" + fId + "&sz=w1000";
            } else { staffSigSrc = data.staffSigUrl; }
        } else if (data.staffSignature) { staffSigSrc = data.staffSignature; }
        
        if (staffSigSrc) {
            let s = document.getElementById('staff-sig-print');
            if(s) { s.src = staffSigSrc; s.style.display = 'block'; }
        }

        // Director sign inside print template
        let dirSigSrc = "";
        if (data.dirSigUrl) {
             if (data.dirSigUrl.includes("uc?export=view&id=")) {
                let fId = data.dirSigUrl.split("id=")[1].split("&")[0];
                dirSigSrc = "https://drive.google.com/thumbnail?id=" + fId + "&sz=w1000";
            } else { dirSigSrc = data.dirSigUrl; }
        } else if (data.dirSignature) { dirSigSrc = data.dirSignature; }
        
        if (dirSigSrc) {
            let d = document.getElementById('dir-sig-print');
            if(d) { d.src = dirSigSrc; d.style.display = 'block'; }
        }

        // Check off [] Director decision
        if (data.dirStatus === 'อนุมัติให้รับเข้าเรียน') {
            let el = document.getElementById('chk_dir_approve'); if(el) el.innerHTML = '';
        } else if (data.dirStatus === 'ไม่อนุมัติ') {
            let el = document.getElementById('chk_dir_reject'); if(el) el.innerHTML = '';
        }

        // Check off documents completed
        if (data.docStatus === 'เอกสารครบถ้วน') {
            let el = document.getElementById('chk_status_complete'); if(el) el.innerHTML = '';
        } else if (data.docStatus === 'เอกสารไม่ครบ') {
            let el = document.getElementById('chk_status_incomplete'); if(el) el.innerHTML = '';
        }

        // Check off attached document grids
        const docFieldsCheck = ['doc_transcript_1', 'doc_transcript_6', 'doc_transcript_7', 'doc_house_student', 'doc_house_father', 'doc_house_mother', 'doc_house_parent', 'doc_id_student', 'doc_id_father', 'doc_id_mother', 'doc_id_parent', 'doc_birth_student', 'doc_name_student', 'doc_name_father', 'doc_name_mother', 'doc_name_parent'];
        docFieldsCheck.forEach(field => {
            if(data[field + '_url'] || data[field]) { 
                 let el = document.getElementById(`chk_${field}`);
                 if(el) el.innerHTML = '';
            }
        });

        if(data.photoUrl || data.student_photo) {
            let el = document.getElementById('chk_doc_photo_yes'); if(el) el.innerHTML = '';
        } else {
            let el = document.getElementById('chk_doc_photo_no'); if(el) el.innerHTML = '';
        }

        safeSetValue('input[name="reg_parent"]', data.consent_parent);
        safeSetValue('input[name="reg_parent_print"]', data.consent_parent);
        safeSetValue('input[name="reg_relation"]', data.consent_relation);

        if(data.level) {
            let shortLevel = data.level;
            
            if (data.level_curriculum) {
                let sel = document.getElementById('level_curriculum');
                if (sel) sel.setAttribute('data-saved-val', data.level_curriculum);
            }

            // Set radio in application form (Page 1)
            let appLevelRadio = document.querySelector(`input[name="level"][value="${shortLevel}"]`);
            if(appLevelRadio) {
                appLevelRadio.checked = true;
                appLevelRadio.dispatchEvent(new Event('change'));
            }
            // Show year text next to level
            if(shortLevel === 'อนุบาล' || shortLevel === 'เตรียมอนุบาล') safeSetValue('input[name="level_k"]', data.level_k);
            if(shortLevel === 'ประถม') safeSetValue('input[name="level_p"]', data.level_p);
            if(shortLevel === 'มัธยม') safeSetValue('input[name="level_m"]', data.level_m);
            // Set radio in enrollment form (Page 2)
            let regLevelRadio = document.querySelector(`input[name="reg_level"][value="${shortLevel}"]`);
            if(regLevelRadio) regLevelRadio.checked = true;
            if(shortLevel === 'อนุบาล') safeSetValue('input[name="reg_level_k"]', data.level_k);
            if(shortLevel === 'ประถม') safeSetValue('input[name="reg_level_p"]', data.level_p);
            if(shortLevel === 'มัธยม') safeSetValue('input[name="reg_level_m"]', data.level_m);
            
            if (shortLevel === 'มัธยม' || shortLevel === 'ประถม') {
                let sm = document.getElementById('curriculum-section');
                if (sm) sm.style.display = 'flex';
                if (data.level_curriculum) {
                    let sel = document.getElementById('level_curriculum');
                    if (sel) sel.value = data.level_curriculum;
                }
            }
        }

        // ดึงประเภทนักเรียน (นักเรียนใหม่ / นักเรียนเก่า) มาแสดงในกล่องแบบสี่เหลี่ยม custom-box
        const boxNew = document.getElementById('box_student_new');
        const boxOld = document.getElementById('box_student_old');
        if (boxNew && boxOld) {
            if (data.staffStudentType === 'นักเรียนใหม่') {
                boxNew.innerHTML = '';
                boxOld.innerHTML = '';
            } else if (data.staffStudentType === 'นักเรียนเก่า') {
                boxNew.innerHTML = '';
                boxOld.innerHTML = '';
            }
        }

        // ดึงชื่อหลักสูตร / ประเภทห้องเรียน จากทุกแหล่งข้อมูลมาเติมในใบมอบตัวเสมอ
        const finalCurr = data.staffClassType || data.level_curriculum || "";
        if (finalCurr) {
            getReadableCurriculumName(finalCurr, function(label) {
                let rc = document.getElementById('reg_curriculum');
                if (rc) rc.value = label;
            });
            renderClassTypeBox(finalCurr);
        }

        if (data.student_name_th) {
            let nameFull = data.student_name_th.trim();
            let nameOnly = nameFull;
            if (nameFull.startsWith('เด็กชาย') || nameFull.startsWith('ด.ช.')) {
                let r = document.querySelector('input[name="title_name"][value="เด็กชาย"]'); if(r) r.checked = true;
                nameOnly = nameFull.replace(/^(เด็กชาย|ด\.ช\.\s*)/, '').trim(); safeSetValue('input[name="name_boy"]', nameOnly);
            } else if (nameFull.startsWith('เด็กหญิง') || nameFull.startsWith('ด.ญ.')) {
                let r = document.querySelector('input[name="title_name"][value="เด็กหญิง"]'); if(r) r.checked = true;
                nameOnly = nameFull.replace(/^(เด็กหญิง|ด\.ญ\.\s*)/, '').trim(); safeSetValue('input[name="name_girl"]', nameOnly);
            } else if (nameFull.startsWith('นาย')) {
                let r = document.querySelector('input[name="title_name"][value="นาย"]'); if(r) r.checked = true;
                nameOnly = nameFull.replace(/^นาย\s*/, '').trim(); safeSetValue('input[name="name_mr"]', nameOnly);
            } else if (nameFull.startsWith('นางสาว') || nameFull.startsWith('น.ส.')) {
                let r = document.querySelector('input[name="title_name"][value="นางสาว"]'); if(r) r.checked = true;
                nameOnly = nameFull.replace(/^(นางสาว|น\.ส\.\s*)/, '').trim(); safeSetValue('input[name="name_miss"]', nameOnly);
            } else { safeSetValue('input[name="name_boy"]', nameOnly); }
            safeSetValue('input[name="reg_student_name1"]', nameOnly);
            safeSetValue('input[name="reg_student_name2"]', nameOnly);
        }

        buildDocAttachments(data);

        // โหลดหลักสูตรใหม่พร้อม pre-select ค่าที่บันทึกไว้ (สำหรับโหมดแก้ไข)
        if (data.level_curriculum) {
            loadCurriculums(data.level_curriculum);
        }
    }

    function buildDocAttachments(data) {
        const container = document.getElementById('doc-attachments-section');
        if (!container) return;
        container.innerHTML = '';

        const docFields = [
            { key: 'doc_transcript_1_url',       label: 'หลักฐานแสดงผลการเรียน (ปพ.1)' },
            { key: 'doc_transcript_6_url',       label: 'หลักฐานแสดงผลการเรียน (ปพ.6)' },
            { key: 'doc_transcript_7_url',       label: 'หลักฐานแสดงผลการเรียน (ปพ.7)' },
            { key: 'doc_house_student_url',      label: 'สำเนาทะเบียนบ้าน (นักเรียน)' },
            { key: 'doc_house_father_url',       label: 'สำเนาทะเบียนบ้าน (บิดา)' },
            { key: 'doc_house_mother_url',       label: 'สำเนาทะเบียนบ้าน (มารดา)' },
            { key: 'doc_house_parent_url',       label: 'สำเนาทะเบียนบ้าน (ผู้ปกครอง)' },
            { key: 'doc_id_student_url',         label: 'สำเนาบัตรประชาชน (นักเรียน)' },
            { key: 'doc_id_father_url',          label: 'สำเนาบัตรประชาชน (บิดา)' },
            { key: 'doc_id_mother_url',          label: 'สำเนาบัตรประชาชน (มารดา)' },
            { key: 'doc_id_parent_url',          label: 'สำเนาบัตรประชาชน (ผู้ปกครอง)' },
            { key: 'doc_birth_student_url',      label: 'สำเนาสูติบัตร (นักเรียน)' },
            { key: 'doc_name_student_url',       label: 'ใบเปลี่ยนชื่อ-สกุล (นักเรียน)' },
            { key: 'doc_name_father_url',        label: 'ใบเปลี่ยนชื่อ-สกุล (บิดา)' },
            { key: 'doc_name_mother_url',        label: 'ใบเปลี่ยนชื่อ-สกุล (มารดา)' },
            { key: 'doc_name_parent_url',        label: 'ใบเปลี่ยนชื่อ-สกุล (ผู้ปกครอง)' },
        ];

        let hasAny = false;
        let pagesHtml = '';

        docFields.forEach(f => {
            let url = data[f.key];
            if (!url) return;
            if (url.includes('uc?export=view&id=')) {
                let fId = url.split('id=')[1].split('&')[0];
                url = 'https://drive.google.com/thumbnail?id=' + fId + '&sz=w1000';
            }
            hasAny = true;
            pagesHtml += `
                <div class="print-only page-break doc-attach-page" style="text-align:center;">
                    <p style="font-weight:bold; font-size:1.1em; margin-bottom:8px; color:#1e3a8a; border-bottom:1px solid #000; padding-bottom:4px;">
                        ${f.label}
                    </p>
                    <img src="${url}" 
                          style="max-width:100%; max-height:240mm; object-fit:contain; border:1px solid #ccc;"
                          onerror="this.parentElement.style.display='none'">
                </div>`;
        });

        if (hasAny) {
            container.innerHTML = pagesHtml;
        }
    }

    async function saveEditData(autoId, studentIdCard) {
        const btn = document.getElementById('submitBtn');
        btn.innerHTML = "กำลังบันทึกการแก้ไข... "; btn.disabled = true;
        try {
            const form = document.getElementById('applicationForm'), formData = new FormData(form);
            let payload = { edit_auto_id: autoId, student_id: studentIdCard };
            for (let [k, v] of formData.entries()) if (!(v instanceof File)) payload[k] = v;
            let sigData = cvs.toDataURL("image/png"); if(sigData.length > 3000) payload.signature = sigData;

            const fileFields = ['student_photo', 'doc_transcript_1', 'doc_transcript_6', 'doc_transcript_7', 'doc_house_student', 'doc_house_father', 'doc_house_mother', 'doc_house_parent', 'doc_id_student', 'doc_id_father', 'doc_id_mother', 'doc_id_parent', 'doc_birth_student', 'doc_name_student', 'doc_name_father', 'doc_name_mother', 'doc_name_parent'];
            for(let key of fileFields) {
                let el = document.getElementById(key);
                if(el && el.files[0]) payload[key] = await getBase64(el.files[0]);
            }

            google.script.run.withSuccessHandler(()=>{
                if (window.SitabutrFormGate) window.SitabutrFormGate.recordSubmit('admission');
                alert("บันทึกการแก้ไขข้อมูลผู้สมัครเสร็จสมบูรณ์! สามารถปิดแท็บนี้ได้ครับ"); window.close(); 
            }).withFailureHandler(e=>{
                alert("เกิดข้อผิดพลาด: "+e.message); btn.innerHTML = " บันทึกแก้ไขและเขียนทับข้อมูลเดิม"; btn.disabled = false;
            }).updateRegistrationData(payload);
        } catch(e) { alert("เกิดข้อผิดพลาด กรุณาลองใหม่"); btn.innerHTML = " บันทึกแก้ไขและเขียนทับข้อมูลเดิม"; btn.disabled = false; }
    }

    document.addEventListener('DOMContentLoaded', function() {
        if (window.SitabutrFormGate) window.SitabutrFormGate.initGate('admission');
    });
