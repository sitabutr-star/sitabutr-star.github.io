    function openMobileMenu() {}
    function closeMobileMenu() {}

    function formatNavyTime(date) {
      const d = date || (typeof getNavyNow === 'function' ? getNavyNow() : new Date());
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      const s = String(d.getSeconds()).padStart(2, '0');
      return h + ':' + m + ':' + s;
    }

    function formatNavyDate(date) {
      const d = date || (typeof getNavyNow === 'function' ? getNavyNow() : new Date());
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function updateKioskClockDisplay() {
      try {
        const offset = (window.APP_STATE && window.APP_STATE.navyTimeOffsetMs) || window._navyOffsetMs || 0;
        const now = new Date(Date.now() + offset);
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        const s = String(now.getSeconds()).padStart(2, '0');
        const lang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        const unitStr = (lang === 'th') ? ' น.' : '';
        const timeDigits = h + ':' + m + ':' + s;
        const timeStr = timeDigits + unitStr;
        const el = document.getElementById('kioskCurrentTimeDisplay');
        if (el) {
          el.innerHTML = '<span class="navy-clock-digits">' + timeDigits + '</span>' + (unitStr ? ' <span class="navy-clock-unit">น.</span>' : '');
        }
        const all = document.querySelectorAll('.kioskCurrentTimeDisplay');
        for (let i = 0; i < all.length; i++) {
          if (all[i] !== el) all[i].textContent = timeStr;
        }
      } catch (err) {
        console.error('Clock tick error:', err);
      }
    }

    if (!window._kioskClockInterval) {
      window._kioskClockInterval = setInterval(updateKioskClockDisplay, 1000);
    }

    function openDutyRulesModal() {
      const modal = document.getElementById('dutyRulesModal');
      if (modal) {
        modal.style.display = 'flex';
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
      }
    }

    function closeDutyRulesModal() {
      const modal = document.getElementById('dutyRulesModal');
      if (modal) {
        modal.style.opacity = '0';
        modal.style.visibility = 'hidden';
        setTimeout(function() { modal.style.display = 'none'; }, 200);
      }
    }

    function switchPane(paneId) {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const mainContentEl = document.querySelector('.duty-main');
      if (mainContentEl) mainContentEl.scrollTop = 0;
      document.querySelectorAll('.duty-content-pane').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.duty-nav__item, .duty-top-nav-btn').forEach(item => item.classList.remove('active'));
      const targetPane = document.getElementById(paneId);
      if (targetPane) targetPane.classList.add('active');
      const map = {
        'paneDashboard': 'navItemDashboard',
        'paneKiosk': 'navItemKiosk',
        'panePdfReport': 'navItemPdfReport',
        'paneLogs': 'navItemLogs',
        'paneStaff': 'navItemStaff',
        'paneShards': 'navItemShards',
        'paneAdmin': 'navItemAdmin'
      };
      const activeNavId = map[paneId];
      if (activeNavId) {
        document.querySelectorAll('#' + activeNavId).forEach(navEl => navEl.classList.add('active'));
      }
      const backHomeBtn = document.getElementById('navItemBackHome');
      if (backHomeBtn) {
        backHomeBtn.style.display = (paneId === 'panePdfReport') ? 'inline-flex' : 'none';
      }
      if (paneId === 'paneKiosk') {
        openDutyRulesModal();
      }
    }

    function selectDutySlot(slotId, evt) {
      if (evt && evt.stopPropagation) evt.stopPropagation();
      if (typeof window._fullSelectDutySlot === 'function' && window._fullSelectDutySlot !== selectDutySlot) {
        return window._fullSelectDutySlot(slotId, evt);
      }
      const slotMap = {
        'SLOT_1': { name: 'หน้าประตู 1', location: 'หน้าประตู 1', time: '07.00 - 08.00 น.', startTime: '07:00', endTime: '08:00' },
        'SLOT_2': { name: 'หน้าเสาธง', location: 'หน้าเสาธง', time: '07.50 - 09.00 น.', startTime: '07:50', endTime: '09:00' },
        'SLOT_3': { name: 'หน้าตึกปรีชาฯ (เช้า)', location: 'หน้าตึกปรีชาฯ', time: '07.00 - 08.00 น.', startTime: '07:00', endTime: '08:00' },
        'SLOT_4': { name: 'หน้าตึกปรีชาฯ (สาย)', location: 'หน้าตึกปรีชาฯ', time: '08.00 - 10.00 น.', startTime: '08:00', endTime: '10:00' },
        'SLOT_5': { name: 'โรงอาหาร', location: 'โรงอาหาร', time: '11.50 - 12.40 น.', startTime: '11:50', endTime: '12:40' },
        'SLOT_6': { name: 'สนามหน้าอาคารเรียน', location: 'สนามหน้าอาคารเรียน', time: '11.50 - 12.40 น.', startTime: '11:50', endTime: '12:40' },
        'SLOT_7': { name: 'หน้าตึกปรีชาฯ (เย็นช่วง 1)', location: 'หน้าตึกปรีชาฯ', time: '16.00 - 16.30 น.', startTime: '16:00', endTime: '16:30' },
        'SLOT_8': { name: 'ประตู 1 (เย็นช่วง 1)', location: 'ประตู 1', time: '16.00 - 16.30 น.', startTime: '16:00', endTime: '16:30' },
        'SLOT_9': { name: 'หน้าตึกปรีชาฯ (เย็นช่วง 2)', location: 'หน้าตึกปรีชาฯ', time: '16.30 - 17.00 น.', startTime: '16:30', endTime: '17:00' },
        'SLOT_10': { name: 'ประตู 1 (เย็นช่วง 2)', location: 'ประตู 1', time: '16.30 - 17.00 น.', startTime: '16:30', endTime: '17:00' },
        'SLOT_11': { name: 'หน้าตึกปรีชาฯ (ครูสอนคาบ 10)', location: 'หน้าตึกปรีชาฯ', time: '17.00 - 17.30 น.', startTime: '17:00', endTime: '17:30' }
      };
      const slot = slotMap[slotId];
      if (!slot) return;

      const now = typeof getNavyNow === 'function' ? getNavyNow() : new Date();
      const currentHhMm = formatNavyTime(now).slice(0, 5);

      if (currentHhMm < slot.startTime) {
        if (typeof showToast === 'function') {
          showToast('ยังไม่ถึงเวลาเวร', 'จุด "' + slot.name + '" เปิดบันทึกเวลา ' + slot.startTime + ' - ' + slot.endTime + ' น. ตามเวลามาตรฐาน ทร. (ขณะนี้เวลา ' + currentHhMm + ' น.)', 'warning', 4000);
        } else {
          alert('ยังไม่ถึงเวลาบันทึกเวรจุด ' + slot.name + ' (เปิด ' + slot.startTime + ' น.)');
        }
        return;
      }

      if (currentHhMm > slot.endTime) {
        if (typeof showToast === 'function') {
          showToast('หมดเวลาบันทึกเวร', 'จุด "' + slot.name + '" สิ้นสุดเวลาบันทึกแล้ว (' + slot.endTime + ' น.) ตามเวลามาตรฐาน ทร.', 'danger', 4500);
        } else {
          alert('หมดเวลาบันทึกเวรจุด ' + slot.name + ' แล้ว');
        }
        return;
      }

      if (window.APP_STATE) window.APP_STATE.selectedSlotId = slotId;
      const kioskShift = document.getElementById('kioskDutyShift');
      const kioskLoc = document.getElementById('kioskDutyLocation');
      if (kioskShift) {
        kioskShift.setAttribute('data-canonical-name', slot.name);
        const curLang = (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
        kioskShift.value = translateSlotName(slot.name, curLang);
      }
      if (kioskLoc) {
        kioskLoc.setAttribute('data-canonical-name', slot.location);
        kioskLoc.value = slot.location;
      }

      const banner = document.getElementById('kioskSelectedSlotBanner');
      if (banner) {
        banner.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
            <div>
              <span style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.85;">จุดเวรประจำการที่ท่านเลือก</span>
              <div style="font-size: 1.25rem; font-weight: 700; margin-top: 2px; display: flex; align-items: center; gap: 8px;">
                <img src="${slot.imageUrl || (typeof DUTY_STATION_IMAGES !== 'undefined' ? DUTY_STATION_IMAGES.gate_one : '')}" alt="" class="duty-slot-icon-circle duty-slot-icon-circle--active" style="width: 30px; height: 30px;">
                <span>${slot.name} &nbsp;<span style="font-size: 0.95rem; font-weight: 500; opacity: 0.92;">( ${slot.time})</span></span>
              </div>
              <div style="font-size: 0.8rem; opacity: 0.85; margin-top: 2px;">เทียบเวลามาตรฐาน ทร.</div>
            </div>
            <button type="button" class="duty-btn duty-btn--outline" onclick="backToSlotSelection()" style="padding: 6px 14px; font-size: 0.85rem; background: rgba(255,255,255,0.92); min-height: 36px; color: #0F172A;">
              ‹ เปลี่ยนจุดเวร
            </button>
          </div>
        `;
      }
      if (typeof clearKioskForm === 'function') clearKioskForm();
      showKioskFormPage();
    }

    function showKioskFormPage() {
      const slotGridCard = document.getElementById('dutySlotGridCard');
      const formCard = document.getElementById('kioskFormCard');
      if (slotGridCard) slotGridCard.style.display = 'none';
      if (formCard) {
        formCard.style.display = 'block';
        formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setTimeout(function() {
        const staffInput = document.getElementById('kioskStaffId');
        if (staffInput) staffInput.focus();
      }, 300);
    }

    const I18N_DICTIONARY = {
      th: {
        langName: 'ภาษาไทย',
        flag: '🇹🇭',
        schoolName: 'โรงเรียนสีตบุตรบำรุง',
        schoolSubtitle: 'ระบบบันทึกเวลาปฏิบัติหน้าที่เวรประจำวัน',
        navyTimeLabel: 'เวลามาตรฐาน ทร.',
        btnReport: 'รายงาน',
        btnBackHome: 'กลับหน้าหลัก',
        kioskHeroBadge: 'โรงเรียนสีตบุตรบำรุง • ประจำปีการศึกษา 2569',
        kioskHeroTitle: 'ระบบบันทึกเวลาปฏิบัติหน้าที่เวรประจำวัน',
        kioskHeroDesc: 'เลือกจุดเวรประจำการเพื่อลงเวลา ถ่ายภาพสด และรายงานเหตุการณ์ (เทียบเวลามาตรฐานประเทศไทย กรมอุทกศาสตร์ กองทัพเรือ)',
        kioskGridCardTitle: 'จุดเวรประจำการทั้งหมด (11 จุดเวร)',
        kioskGridCardSubtitle: 'กรุณากดปุ่ม "บันทึกลงเวร" ที่จุดประจำการของท่าน เพื่อเข้าสู่หน้าบันทึกเวลาและถ่ายภาพสด',
        statusOpen: 'เปิดบันทึก',
        statusUpcoming: 'ยังไม่ถึงเวลา',
        statusExpired: 'หมดเวลาเวรแล้ว',
        statusFull: 'ครบ 3 ท่าน',
        btnCheckIn: 'บันทึกลงเวร',
        quotaRecorded: ' บันทึกแล้ว:',
        quotaLeft: 'รับได้อีก',
        unitPersons: 'ท่าน',
        kioskFormTitle: 'จุดเวรประจำการที่ท่านเลือก',
        kioskFormSubtitle: 'กรุณากรอกรหัสพนักงาน หรือ เบอร์โทรศัพท์ ตรวจสอบชื่อ และถ่ายภาพประกอบ',
        btnChangeSlot: '‹ เปลี่ยนจุดเวร',
        lblDutyStatus: 'สถานะการปฏิบัติหน้าที่เวร:',
        statusNormalRadio: ' สถานะปกติ',
        statusSubRadio: 'สถานะเข้าเวรแทน',
        lblSubFor: 'ระบุว่าปฏิบัติหน้าที่แทนใคร (พิมพ์ค้นหาจากรหัสพนักงาน, เบอร์โทรศัพท์ หรือ ชื่อ):',
        lblSubForHint: '* พิมพ์รหัสพนักงาน, เบอร์โทร หรือชื่อเพื่อนครู',
        placeholderSubSearch: 'พิมพ์รหัสพนักงาน (เช่น SBS09, SB019, FD002), เบอร์โทร หรือชื่อ-สกุล...',
        btnSubClear: ' ล้าง',
        lblSubForSelected: 'ปฏิบัติหน้าที่แทนบุคลากร:',
        btnSubChange: 'เปลี่ยน',
        lblPhotoReqTitle: 'ข้อกำหนดสำคัญเรื่องการถ่ายภาพ:',
        lblPhotoReqDesc: 'คุณครูต้องถ่ายภาพให้ติดตนเองขณะปฏิบัติหน้าที่ ณ จุดประจำการจริง (หากไม่ถ่ายติดตนเองจะถือว่าขาดเวร)',
        lblPhotoField: 'ภาพถ่ายสดการปฏิบัติหน้าที่ (กล้องหน้า หรือ กล้องหลัง):',
        btnCamera: 'ถ่ายภาพขณะปฏิบัติหน้าที่ (กล้องมือถือ/อุปกรณ์)',
        lblStaffInput: 'รหัสพนักงาน หรือ เบอร์โทรศัพท์',
        placeholderStaffInput: 'กรอกรหัสพนักงาน (เช่น SBS09, SB019, FD002) หรือ เบอร์โทรศัพท์',
        lblName: 'ชื่อ - สกุล บุคลากร',
        placeholderName: 'จะแสดงอัตโนมัติเมื่อกรอกรหัสพนักงานหรือเบอร์โทร',
        lblDept: 'ฝ่าย / สังกัด',
        placeholderDept: 'ฝ่ายสังกัด',
        lblPhone: 'เบอร์โทรศัพท์ (ห้ามตัดศูนย์)',
        placeholderPhone: 'จะแสดงอัตโนมัติ (เช่น 0877055090)',
        lblSlotStation: 'จุดประจำการ (ล็อคตามจุดเวร)',
        lblNotes: 'บันทึกเหตุการณ์เวร (ครูบันทึก):',
        placeholderNotes: 'เช่น ปกติ, มีผู้ปกครองมาติดต่อ, ส่งสิ่งของ หรือเหตุการณ์สำคัญ',
        chipNormal: '+ เหตุการณ์ปกติ',
        chipParcel: '+ มีส่งสิ่งของจำนวนหนึ่ง',
        chipParents: '+ ผู้ปกครองมารับนักเรียนตามเวลา',
        chipRain: '+ ฝนตก',
        placeholderCameraPrompt: 'กดปุ่ม "ถ่ายภาพขณะปฏิบัติหน้าที่ (กล้องมือถือ/อุปกรณ์)"',
        placeholderCameraRule: '* ต้องถ่ายภาพให้ติดตนเองขณะปฏิบัติหน้าที่ (มิฉะนั้นถือว่าขาดเวร)',
        btnSubmitCheckIn: 'บันทึกการลงเวลาเวร',
        btnClearForm: 'ล้างแบบฟอร์ม',
        btnBackToSlots: '‹ ย้อนกลับไปเลือกจุดเวร',
        rulesModalTitle: 'ข้อควรรู้การบันทึกเวลาเวรประจำวัน',
        rulesModalSub: 'โรงเรียนสีตบุตรบำรุง • กรุณาอ่านทำความเข้าใจก่อนบันทึกลงเวร',
        rule1Title: '⏰ 1. ช่วงเวลาบันทึก (เปิดตามเวลาเวร):',
        rule1Text: 'ลงเวลาได้เฉพาะในช่วงเวลาเวรของจุดนั้นๆ เท่านั้น (หากยังไม่ถึงเวลาเวร หรือเลยเวลาเวรแล้ว ระบบจะล็อคไม่อนุญาตให้ลงเวร) อ้างอิงเวลามาตรฐานประเทศไทย กรมอุทกศาสตร์ กองทัพเรือ',
        rule2Title: ' 2. โควตาประจำจุด (จำกัดจุดละ 3 ท่าน):',
        rule2Text: 'แต่ละจุดประจำการจำกัดคุณครูไม่เกิน 3 ท่าน เมื่อบันทึกครบ 3 ท่านแล้ว ระบบจะปิดรับของจุดนั้นทันที',
        rule3Title: '🆔 3. รหัสพนักงาน หรือ เบอร์โทรศัพท์ (ค้นหาอัตโนมัติ):',
        rule3Text: 'กรอกรหัสพนักงาน (เช่น SBS09, SB019, FD002) หรือ เบอร์โทรศัพท์ ระบบจะดึงชื่อ-สกุล และฝ่ายให้อัตโนมัติใน 0.3 วินาที',
        rule4Title: ' 4. ภาพถ่ายสด (สำคัญมาก - กฎระเบียบโรงเรียน):',
        rule4Text: 'คุณครูต้องถ่ายภาพสดให้ติดตนเองขณะปฏิบัติหน้าที่ ณ จุดประจำการจริง (หากไม่ถ่ายติดตนเองจะถือว่าขาดเวร)',
        rule5Title: '5. การเข้าเวรแทน (ระบุชื่อเพื่อนครู):',
        rule5Text: 'หากมาปฏิบัติหน้าที่แทนเพื่อนครู ให้เลือกสถานะ "เข้าเวรแทน" และระบุชื่อเพื่อนครูที่ท่านมาปฏิบัติหน้าที่แทน',
        btnModalClose: 'รับทราบและเข้าใจข้อกำหนด (เข้าสู่การบันทึกเวร)',
        reportCardTitle: 'รายงานเวรประจำเดือน (Monthly Duty Report)',
        reportCardSubtitle: 'แบบบันทึกและสรุปการปฏิบัติหน้าที่เวรประจำเดือน โรงเรียนสีตบุตรบำรุง พร้อมภาพถ่ายสดและระบุวันเวลาประเทศไทย',
        reportRetentionTitle: 'หมายเหตุการจัดเก็บข้อมูลรายงานเวร:',
        reportRetentionDesc: 'ระบบจัดเก็บและแสดงผลข้อมูลรายงานการปฏิบัติหน้าที่เวรย้อนหลัง 3 เดือน (ข้อมูลบันทึกและภาพถ่ายที่มีอายุเกิน 3 เดือนจะถูกล้างออกจากระบบอัตโนมัติ เพื่อรักษาประสิทธิภาพของพื้นที่จัดเก็บข้อมูล)',
        signPreparedLabel: 'ลงชื่อผู้จัดทำรายงาน:',
        signDirectorLabel: 'ลงชื่อผู้อำนวยการโรงเรียน:',
        signClearBtn: 'ล้างลายเซ็น',
        signHint: ' วาดลายเซ็นที่นี่ (นิ้ว / ปากกา / เมาส์)',
        signNamePreparedPlaceholder: 'พิมพ์ชื่อ-นามสกุลผู้จัดทำ',
        signNameDirectorPlaceholder: 'พิมพ์ชื่อ-นามสกุลผู้อำนวยการ',
        reportPaperRetentionNote: '* หมายเหตุ: เอกสารรายงานนี้ดึงข้อมูลจากระบบบันทึกเวลาปฏิบัติหน้าที่เวรประจำวัน โรงเรียนสีตบุตรบำรุง ซึ่งมีนโยบายจัดเก็บและแสดงผลข้อมูลย้อนหลัง 3 เดือน',
        reportLangLabel: ' ภาษาเอกสารรายงาน:',
        btnReportModeDaily: 'รายงานประจำวัน',
        btnReportModeMonthly: ' รายงานสรุปประจำเดือน',
        reportThaiCalendarLabel: 'ปฏิทินไทย:',
        reportDayFilterLabel: 'เลือกวันที่:',
        reportAllDaysOption: 'ทุกวัน (ทั้งเดือน)',
        btnRefreshReport: 'รีเฟรชข้อมูล',
        btnPrintPdf: 'พิมพ์รายงาน / PDF',
        btnDeleteMonth: 'ลบการบันทึกเวรและรูปในเดือนนี้',
        reportTitleMain: 'โรงเรียนสีตบุตรบำรุง',
        reportTitleSub: 'แบบรายงานการปฏิบัติหน้าที่เวรประจำเดือน ประจำปีการศึกษา 2569',
        reportTitleSubDaily: 'แบบรายงานการปฏิบัติหน้าที่เวรประจำวัน ประจำปีการศึกษา 2569',
        noRecordsDailyText: 'ยังไม่มีข้อมูลการบันทึกเวรในวันที่เลือก',
        statTotalLogs: 'ลงเวลาทั้งหมด',
        statTotalStaff: 'บุคลากรที่เข้าเวร',
        statNormal: 'เข้าเวรปกติ',
        statSub: 'เข้าเวรแทน',
        statPhotos: 'ภาพถ่ายสดประกอบ',
        unitTimes: 'ครั้ง',
        unitPhotos: 'ภาพ',
        thIndex: 'ลำดับ',
        thDateTime: 'วันที่ & เวลา',
        thSlot: 'จุดประจำการ & รอบเวร',
        thStaff: 'ครูผู้ปฏิบัติหน้าที่',
        thPhoto: 'ภาพถ่ายขณะปฏิบัติหน้าที่',
        thStatus: 'สถานะ',
        thNotes: 'บันทึกเหตุการณ์เวร',
        statusNormal: 'ปกติ',
        statusSub: 'เข้าเวรแทน',
        noPhotoText: 'ไม่มีภาพถ่าย',
        noRecordsText: 'ยังไม่มีข้อมูลการบันทึกเวรในเดือนนี้',
        signPrepared: 'ผู้จัดทำรายงานสรุปประจำเดือน',
        signDirector: 'ผู้อำนวยการโรงเรียนสีตบุตรบำรุง',
        signDatePrefix: 'วันที่',
        btnBackHomeBottom: '‹ กลับสู่หน้าหลักบันทึกเวร',
        btnDeleteRow: 'ลบ',
        btnDeleteRowTitle: 'ลบรายการนี้และรูปภาพใน Drive',
        livePhotoLabel: ' ถ่ายสด',
        defaultDutyNotes: 'เหตุการณ์ปกติ',
        loadingReportText: 'กำลังดึงข้อมูลรายงานเวรประจำเดือน กรุณารอสักครู่...',
        modalCancel: 'ยกเลิก',
        modalConfirm: 'ยืนยันดำเนินการ'
      },
      zh: {
        langName: '中文',
        flag: '🇨🇳',
        schoolName: '喜达武学校 (Sitabutr Bumrung)',
        schoolSubtitle: '教师日常值班打卡考勤系统',
        navyTimeLabel: '海军标准时间',
        btnReport: '考勤报表',
        btnBackHome: '返回首页',
        kioskHeroBadge: '喜达武学校 • 2569学年度',
        kioskHeroTitle: '教师日常值班打卡考勤系统',
        kioskHeroDesc: '选择执勤岗位进行签到打卡、现场自拍及记录事件（依据泰国海军水文局官方标准时间校准）',
        kioskGridCardTitle: '所有值班岗位（共11个岗位）',
        kioskGridCardSubtitle: '请点击您所在执勤岗位的“登记值班”按钮，进入打卡与实拍拍照页面',
        statusOpen: '开放打卡',
        statusUpcoming: '尚未开放',
        statusExpired: '打卡已截止',
        statusFull: '已满额 (3人)',
        btnCheckIn: '登记值班',
        quotaRecorded: ' 已打卡:',
        quotaLeft: '剩余名额',
        unitPersons: '人',
        kioskFormTitle: '您所选择的值班岗位',
        kioskFormSubtitle: '请输入教师工号或手机号，核对姓名并拍摄现场执勤照片',
        btnChangeSlot: '‹ 更改岗位',
        lblDutyStatus: '值班出勤状态:',
        statusNormalRadio: ' 正常执勤',
        statusSubRadio: '代他人值班',
        lblSubFor: '注明代班对象（输入教师工号、手机号或姓名搜索）:',
        lblSubForHint: '* 请输入工号、手机号或教师姓名',
        placeholderSubSearch: '输入工号 (如 SBS09, SB019, FD002)、手机号或姓名...',
        btnSubClear: ' 清除',
        lblSubForSelected: '代班执勤对象:',
        btnSubChange: '更改',
        lblPhotoReqTitle: '照片拍照重要要求:',
        lblPhotoReqDesc: '执勤教师必须现场自拍且本人清晰出镜并在真实执勤岗位（未按规定出镜拍照者视作缺勤）',
        lblPhotoField: '现场实拍执勤照片（前置/后置镜头）:',
        btnCamera: '拍摄执勤实拍照（手机/设备相机）',
        lblStaffInput: '教师工号 或 手机号码',
        placeholderStaffInput: '输入教师工号 (如 SBS09, SB019, FD002) 或手机号码',
        lblName: '教师姓名',
        placeholderName: '输入工号或手机号后将自动显示',
        lblDept: '所属部门 / 组别',
        placeholderDept: '所属部门',
        lblPhone: '联络电话（保留首位0）',
        placeholderPhone: '自动显示 (如 0877055090)',
        lblSlotStation: '值班岗位 (按所选岗位锁定)',
        lblNotes: '执勤事件记录（教师填写）:',
        placeholderNotes: '如：一切正常、有家长来校、接收物品或重要事件',
        chipNormal: '+ 一切正常',
        chipParcel: '+ 接收一批快递物品',
        chipParents: '+ 家长按时接走学生',
        chipRain: '+ 下雨',
        placeholderCameraPrompt: '点击下方“拍摄执勤实拍照”按钮进行自拍',
        placeholderCameraRule: '* 必须自拍本人在执勤现场（未按规定出镜者视作缺勤）',
        btnSubmitCheckIn: '确认登记值班时间',
        btnClearForm: '清空表单',
        btnBackToSlots: '‹ 返回选择值班岗位',
        rulesModalTitle: '每日值班打卡须知',
        rulesModalSub: '喜达武学校 • 请在打卡前仔细阅读以下要求',
        rule1Title: '⏰ 1. 打卡时间段（按值班时间开放）:',
        rule1Text: '仅能在该岗位的具体值班时间段内进行打卡（若未到时间或已超时，系统将自动锁定禁止打卡），时间依据泰国海军水文局标准时间校准。',
        rule2Title: ' 2. 岗位配额（每处限额 3 人）:',
        rule2Text: '每个值班岗位限制执勤教师不超过 3 人，打卡满 3 人后系统将立即截止该岗位的打卡。',
        rule3Title: '🆔 3. 教师工号或手机号（自动检索）:',
        rule3Text: '输入工号（如 SBS09, SB019, FD002）或手机号，系统将在 0.3 秒内自动检索出教师姓名与所属部门。',
        rule4Title: ' 4. 现场实拍照片（极其重要 - 学校纪律）:',
        rule4Text: '教师打卡必须现场自拍且本人入镜，背景为真实执勤岗位（未按要求拍到本人者一律视作缺勤处理）。',
        rule5Title: '5. 代班考勤（注明被代班教师）:',
        rule5Text: '若代表其他教师值班，请勾选“代他人值班”状态，并搜索选择您所代班的教师姓名。',
        btnModalClose: '我已知晓并进入系统',
        reportCardTitle: '月度值班考勤报表 (Monthly Duty Report)',
        reportCardSubtitle: '喜达武学校教师每月值班出勤汇总报表，附现场实拍照及泰国标准时间',
        reportRetentionTitle: '值班考勤数据存储说明:',
        reportRetentionDesc: '系统保留并展示近 3 个月的值班考勤报表数据与现场照片，超过 3 个月的历史记录与照片将自动清理，以确保系统性能与云端存储效率。',
        signPreparedLabel: '制表人签名:',
        signDirectorLabel: '校长签名:',
        signClearBtn: '清除签名',
        signHint: ' 请在此处签名 (手指 / 触控笔 / 鼠标)',
        signNamePreparedPlaceholder: '输入制表人姓名',
        signNameDirectorPlaceholder: '输入校长姓名',
        reportPaperRetentionNote: '* 备注：此考勤报表由喜达武学校教师日常值班系统生成，系统依据校规设定保留近 3 个月的考勤档案记录。',
        reportLangLabel: ' 报表语言选择:',
        btnReportModeDaily: '每日值班报表',
        btnReportModeMonthly: ' 月度汇总报表',
        reportThaiCalendarLabel: '日历筛选:',
        reportDayFilterLabel: '选择日期:',
        reportAllDaysOption: '全天 (整个月)',
        btnRefreshReport: '刷新数据',
        btnPrintPdf: '打印报表 / PDF',
        btnDeleteMonth: '删除本月记录与照片',
        reportTitleMain: '喜达武学校 (Sitabutr Bumrung School)',
        reportTitleSub: '教师值班考勤月度汇总报表 2569学年度',
        reportTitleSubDaily: '教师值班考勤每日报表 2569学年度',
        noRecordsDailyText: '所选日期尚无值班考勤记录',
        statTotalLogs: '打卡总次数',
        statTotalStaff: '值班教师人数',
        statNormal: '正常值班',
        statSub: '代值班',
        statPhotos: '现场照片数',
        unitTimes: '次',
        unitPhotos: '张',
        thIndex: '序号',
        thDateTime: '日期与时间',
        thSlot: '值班岗位与时间段',
        thStaff: '执勤教师',
        thPhoto: '执勤实拍证明',
        thStatus: '状态',
        thNotes: '执勤事件记录',
        statusNormal: '正常',
        statusSub: '代值班',
        noPhotoText: '暂无照片',
        noRecordsText: '本月暂无值班考勤打卡记录',
        signPrepared: '月度报表编制人',
        signDirector: '喜达武学校校长',
        signDatePrefix: '日期',
        btnBackHomeBottom: '‹ 返回值班打卡首页',
        btnDeleteRow: '删除',
        btnDeleteRowTitle: '从云端硬盘删除此条目与照片',
        livePhotoLabel: ' 现场实拍',
        defaultDutyNotes: '执勤情况良好，一切正常',
        loadingReportText: '正在获取月度值班考勤数据，请稍候...',
        modalCancel: '取消',
        modalConfirm: '确认执行'
      },
      en: {
        langName: 'English',
        flag: '🇬🇧',
        schoolName: 'Sitabutr Bumrung School',
        schoolSubtitle: 'Daily Teacher Duty Attendance Logging System',
        navyTimeLabel: 'Navy Time',
        btnReport: 'Reports',
        btnBackHome: 'Back to Home',
        kioskHeroBadge: 'Sitabutr Bumrung School • Academic Year 2026',
        kioskHeroTitle: 'Daily Duty Attendance Logging System',
        kioskHeroDesc: 'Select your duty station to check in, capture live photo, and report incidents (calibrated with Royal Thai Navy standard time)',
        kioskGridCardTitle: 'All Duty Stations (11 Stations)',
        kioskGridCardSubtitle: 'Please click "Check-In Duty" on your assigned station to open check-in form and camera',
        statusOpen: 'Open',
        statusUpcoming: 'Upcoming',
        statusExpired: 'Expired',
        statusFull: 'Full (3 Staff)',
        btnCheckIn: 'Check-In Duty',
        quotaRecorded: ' Checked-in:',
        quotaLeft: 'Available',
        unitPersons: 'staff',
        kioskFormTitle: 'Selected Duty Station',
        kioskFormSubtitle: 'Please enter Staff ID or Phone Number, verify name, and capture photo',
        btnChangeSlot: '‹ Change Station',
        lblDutyStatus: 'Duty Attendance Status:',
        statusNormalRadio: ' Regular Duty',
        statusSubRadio: 'Substitute Duty',
        lblSubFor: 'Specify Covered Teacher (Search by Staff ID, Phone, or Name):',
        lblSubForHint: '* Type Staff ID, Phone, or Teacher Name',
        placeholderSubSearch: 'Type Staff ID (e.g. SBS09, SB019, FD002), phone, or name...',
        btnSubClear: ' Clear',
        lblSubForSelected: 'Covering Duty For:',
        btnSubChange: 'Change',
        lblPhotoReqTitle: 'Important Photo Verification Requirement:',
        lblPhotoReqDesc: 'Teachers must take a live photo showing themselves actively on-duty at the station (failure to appear in photo will be counted as absent)',
        lblPhotoField: 'Live Duty Photo (Front or Rear Camera):',
        btnCamera: 'Capture On-Duty Photo (Device Camera)',
        lblStaffInput: 'Staff ID or Phone Number',
        placeholderStaffInput: 'Enter Staff ID (e.g. SBS09, SB019, FD002) or Phone Number',
        lblName: 'Full Name',
        placeholderName: 'Auto-populated when Staff ID or phone is entered',
        lblDept: 'Department / Section',
        placeholderDept: 'Department',
        lblPhone: 'Phone Number',
        placeholderPhone: 'Auto-populated (e.g. 0877055090)',
        lblSlotStation: 'Duty Station (Locked to selected station)',
        lblNotes: 'Duty Incident Notes (Teacher Log):',
        placeholderNotes: 'e.g., Normal, parents visited, delivery received, or incidents',
        chipNormal: '+ Normal',
        chipParcel: '+ Parcel deliveries received',
        chipParents: '+ Parents picked up students on time',
        chipRain: '+ Rainy weather',
        placeholderCameraPrompt: 'Click "Capture On-Duty Photo" button below',
        placeholderCameraRule: '* Live selfie required at the station (absence in photo counts as absent)',
        btnSubmitCheckIn: 'Confirm Duty Check-In',
        btnClearForm: 'Clear Form',
        btnBackToSlots: '‹ Return to Stations',
        rulesModalTitle: 'Daily Duty Attendance Guidelines',
        rulesModalSub: 'Sitabutr Bumrung School • Please read carefully before check-in',
        rule1Title: '⏰ 1. Check-In Window (Open per shift schedule):',
        rule1Text: 'Check-in is permitted only during the designated station hours (before or after shift hours, check-in is locked). Calibrated with Royal Thai Navy standard time.',
        rule2Title: ' 2. Station Quota (Limited to 3 staff per station):',
        rule2Text: 'Each duty station is limited to a maximum of 3 teachers. Once 3 entries are submitted, check-in for that station closes immediately.',
        rule3Title: '🆔 3. Staff ID or Phone (Instant Lookup):',
        rule3Text: 'Enter Staff ID (e.g. SBS09, SB019, FD002) or phone number; system auto-fills your name and department in 0.3 seconds.',
        rule4Title: ' 4. Live Photo (Strict School Policy):',
        rule4Text: 'Teachers must capture a live photo clearly showing themselves on duty at the actual station (failure to include self counts as absent).',
        rule5Title: '5. Substitute Duty (Identify covered teacher):',
        rule5Text: 'If substituting for a colleague, select "Substitute Duty" and search for the teacher you are covering for.',
        btnModalClose: 'I Understand & Continue',
        reportCardTitle: 'Monthly Duty Report',
        reportCardSubtitle: 'Monthly duty attendance summary for Sitabutr Bumrung School with live photos and standard timestamps',
        reportRetentionTitle: 'Duty Attendance Data Retention Policy:',
        reportRetentionDesc: 'The system retains and displays duty attendance reports and photos for the past 3 months. Records and photos older than 3 months are automatically cleaned up to maintain system performance and storage efficiency.',
        signPreparedLabel: 'Prepared by (Signature):',
        signDirectorLabel: 'School Director (Signature):',
        signClearBtn: 'Clear Signature',
        signHint: ' Sign here (Touch / Stylus / Mouse)',
        signNamePreparedPlaceholder: 'Enter preparer name',
        signNameDirectorPlaceholder: 'Enter director name',
        reportPaperRetentionNote: '* Note: This duty report is generated by the Daily Duty Attendance System of Sitabutr Bumrung School, which maintains a 3-month rolling archive policy.',
        reportLangLabel: ' Report Language:',
        btnReportModeDaily: 'Daily Duty Report',
        btnReportModeMonthly: ' Monthly Summary Report',
        reportThaiCalendarLabel: 'Calendar:',
        reportDayFilterLabel: 'Select Date:',
        reportAllDaysOption: 'All Days (Full Month)',
        btnRefreshReport: 'Refresh Data',
        btnPrintPdf: 'Print Report / PDF',
        btnDeleteMonth: 'Delete This Month Records & Photos',
        reportTitleMain: 'Sitabutr Bumrung School',
        reportTitleSub: 'Monthly Teacher Duty Attendance Report - B.E. 2569',
        reportTitleSubDaily: 'Daily Teacher Duty Attendance Report - B.E. 2569',
        noRecordsDailyText: 'No duty attendance records found for this date',
        statTotalLogs: 'Total Logs',
        statTotalStaff: 'On-Duty Staff',
        statNormal: 'Normal Duty',
        statSub: 'Substitute',
        statPhotos: 'Photos Attached',
        unitTimes: 'logs',
        unitPhotos: 'photos',
        thIndex: 'No.',
        thDateTime: 'Date & Time',
        thSlot: 'Station & Shift',
        thStaff: 'On-Duty Staff',
        thPhoto: 'Duty Photo Proof',
        thStatus: 'Status',
        thNotes: 'Duty Incident Log',
        statusNormal: 'Normal',
        statusSub: 'Substitute',
        noPhotoText: 'No Photo',
        noRecordsText: 'No duty attendance records found for this month',
        signPrepared: 'Report Prepared By',
        signDirector: 'Director of Sitabutr Bumrung School',
        signDatePrefix: 'Date',
        btnBackHomeBottom: '‹ Back to Main Duty Page',
        btnDeleteRow: 'Delete',
        btnDeleteRowTitle: 'Delete this record and photo from Google Drive',
        livePhotoLabel: ' Live Photo',
        defaultDutyNotes: 'All duties performed normally and properly',
        loadingReportText: 'Loading monthly duty attendance report data, please wait...',
        modalCancel: 'Cancel',
        modalConfirm: 'Confirm Action'
      }
    };

    const SLOT_TRANSLATIONS = {
      'SLOT_1': {
        th: { name: 'หน้าประตู 1', location: 'หน้าประตู 1', time: '07.00 - 08.00 น.' },
        zh: { name: '1号校门', location: '1号校门', time: '07:00 - 08:00' },
        en: { name: 'Gate 1', location: 'Gate 1', time: '07:00 - 08:00' }
      },
      'SLOT_2': {
        th: { name: 'หน้าเสาธง', location: 'หน้าเสาธง', time: '07.50 - 09.00 น.' },
        zh: { name: '升旗台前', location: '升旗台前', time: '07:50 - 09:00' },
        en: { name: 'Flagpole Area', location: 'Flagpole Area', time: '07:50 - 09:00' }
      },
      'SLOT_3': {
        th: { name: 'หน้าตึกปรีชาฯ (เช้า)', location: 'หน้าตึกปรีชาฯ', time: '07.00 - 08.00 น.' },
        zh: { name: '普里查大楼前 (早班)', location: '普里查大楼前', time: '07:00 - 08:00' },
        en: { name: 'Preecha Building (Morning)', location: 'Preecha Building', time: '07:00 - 08:00' }
      },
      'SLOT_4': {
        th: { name: 'หน้าตึกปรีชาฯ (สาย)', location: 'หน้าตึกปรีชาฯ', time: '08.00 - 10.00 น.' },
        zh: { name: '普里查大楼前 (上午班)', location: '普里查大楼前', time: '08:00 - 10:00' },
        en: { name: 'Preecha Building (Late Morning)', location: 'Preecha Building', time: '08:00 - 10:00' }
      },
      'SLOT_5': {
        th: { name: 'โรงอาหาร', location: 'โรงอาหาร', time: '11.50 - 12.40 น.' },
        zh: { name: '学校餐厅', location: '学校餐厅', time: '11:50 - 12:40' },
        en: { name: 'School Canteen', location: 'School Canteen', time: '11:50 - 12:40' }
      },
      'SLOT_6': {
        th: { name: 'สนามหน้าอาคารเรียน', location: 'สนามหน้าอาคารเรียน', time: '11.50 - 12.40 น.' },
        zh: { name: '教学楼前操场', location: '教学楼前操场', time: '11:50 - 12:40' },
        en: { name: 'School Courtyard / Field', location: 'School Courtyard', time: '11:50 - 12:40' }
      },
      'SLOT_7': {
        th: { name: 'หน้าตึกปรีชาฯ (เย็นช่วง 1)', location: 'หน้าตึกปรีชาฯ', time: '16.00 - 16.30 น.' },
        zh: { name: '普里查大楼前 (下午时段 1)', location: '普里查大楼前', time: '16:00 - 16:30' },
        en: { name: 'Preecha Building (Afternoon 1)', location: 'Preecha Building', time: '16:00 - 16:30' }
      },
      'SLOT_8': {
        th: { name: 'ประตู 1 (เย็นช่วง 1)', location: 'ประตู 1', time: '16.00 - 16.30 น.' },
        zh: { name: '1号校门 (下午时段 1)', location: '1号校门', time: '16:00 - 16:30' },
        en: { name: 'Gate 1 (Afternoon 1)', location: 'Gate 1', time: '16:00 - 16:30' }
      },
      'SLOT_9': {
        th: { name: 'หน้าตึกปรีชาฯ (เย็นช่วง 2)', location: 'หน้าตึกปรีชาฯ', time: '16.30 - 17.00 น.' },
        zh: { name: '普里查大楼前 (下午时段 2)', location: '普里查大楼前', time: '16:30 - 17:00' },
        en: { name: 'Preecha Building (Afternoon 2)', location: 'Preecha Building', time: '16:30 - 17:00' }
      },
      'SLOT_10': {
        th: { name: 'ประตู 1 (เย็นช่วง 2)', location: 'ประตู 1', time: '16.30 - 17.00 น.' },
        zh: { name: '1号校门 (下午时段 2)', location: '1号校门', time: '16:30 - 17:00' },
        en: { name: 'Gate 1 (Afternoon 2)', location: 'Gate 1', time: '16:30 - 17:00' }
      },
      'SLOT_11': {
        th: { name: 'หน้าตึกปรีชาฯ (ครูสอนคาบ 10)', location: 'หน้าตึกปรีชาฯ', time: '17.00 - 17.30 น.' },
        zh: { name: '普里查大楼前 (第10节授课教师)', location: '普里查大楼前', time: '17:00 - 17:30' },
        en: { name: 'Preecha Building (Period 10 Teachers)', location: 'Preecha Building', time: '17:00 - 17:30' }
      }
    };

    function translateSlotName(slotIdOrName, lang) {
      lang = lang || (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      if (!slotIdOrName || lang === 'th') return slotIdOrName || '';
      for (const key in SLOT_TRANSLATIONS) {
        const item = SLOT_TRANSLATIONS[key];
        if (key === slotIdOrName || item.th.name === slotIdOrName) {
          return (item[lang] && item[lang].name) || slotIdOrName;
        }
      }
      for (const key in SLOT_TRANSLATIONS) {
        const item = SLOT_TRANSLATIONS[key];
        if (item.th.location === slotIdOrName || slotIdOrName.indexOf(item.th.name) !== -1 || slotIdOrName.indexOf(key) !== -1) {
          return (item[lang] && item[lang].name) || slotIdOrName;
        }
      }
      return slotIdOrName;
    }

    function translateSlotLocation(locOrName, lang) {
      lang = lang || (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      if (!locOrName || lang === 'th') return locOrName || '';
      for (const key in SLOT_TRANSLATIONS) {
        const item = SLOT_TRANSLATIONS[key];
        if (key === locOrName || item.th.name === locOrName || item.th.location === locOrName ||
            locOrName.indexOf(item.th.name) !== -1 || locOrName.indexOf(item.th.location) !== -1 || locOrName.indexOf(key) !== -1) {
          return (item[lang] && item[lang].location) || locOrName;
        }
      }
      return locOrName;
    }

    function translateDutyNotes(notes, lang) {
      lang = lang || (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      const clean = String(notes || '').trim();
      const cleanLower = clean.toLowerCase();
      const dict = I18N_DICTIONARY[lang] || I18N_DICTIONARY.th;

      // 1. กรณีเหตุการณ์ปกติ / ค่าว่าง / ปกติ / Normal / เรียบร้อยดี
      if (!clean || clean === 'ความเรียบร้อยเป็นไปด้วยดี' || clean === 'เหตุการณ์ปกติ' || clean === 'ปกติ' || cleanLower === 'normal' || clean === 'เรียบร้อยดี' || clean === 'ปกติเรียบร้อยดี') {
        return dict.defaultDutyNotes || (lang === 'zh' ? '执勤情况良好，一切正常' : (lang === 'en' ? 'Normal duty condition, all in order' : 'เหตุการณ์ปกติ'));
      }

      if (lang === 'th') return clean;

      // 2. แปลกรณีภาษาจีน (ZH)
      if (lang === 'zh') {
        if (clean === 'มีส่งสิ่งของจำนวนหนึ่ง' || clean === 'รับพัสดุเรียบร้อย' || clean === '+ มีส่งสิ่งของจำนวนหนึ่ง' || clean === 'ส่งสิ่งของ') {
          return '接收一批快递物品';
        }
        if (clean === 'ผู้ปกครองมารับนักเรียนตามเวลา' || clean === 'ผู้ปกครองมารับนักเรียนตรงเวลา' || clean === '+ ผู้ปกครองมารับนักเรียนตามเวลา') {
          return '家长按时接走学生';
        }
        if (clean === 'ฝนตก' || clean === '+ ฝนตก') {
          return '下雨';
        }
        let translated = clean;
        if (translated.includes('เข้าเวรแทน')) {
          translated = translated.replace(/เข้าเวรแทน/g, '代班执勤');
        }
        if (translated.includes('เหตุการณ์ปกติ')) {
          translated = translated.replace(/เหตุการณ์ปกติ/g, '执勤情况良好，一切正常');
        }
        if (translated.includes('ความเรียบร้อยเป็นไปด้วยดี')) {
          translated = translated.replace(/ความเรียบร้อยเป็นไปด้วยดี/g, '执勤情况良好，一切正常');
        }
        if (translated.includes('ปกติ')) {
          translated = translated.replace(/ปกติ/g, '正常');
        }
        return translated;
      }

      // 3. แปลกรณีภาษาอังกฤษ (EN)
      if (lang === 'en') {
        if (clean === 'มีส่งสิ่งของจำนวนหนึ่ง' || clean === 'รับพัสดุเรียบร้อย' || clean === '+ มีส่งสิ่งของจำนวนหนึ่ง' || clean === 'ส่งสิ่งของ') {
          return 'Parcel deliveries received';
        }
        if (clean === 'ผู้ปกครองมารับนักเรียนตามเวลา' || clean === 'ผู้ปกครองมารับนักเรียนตรงเวลา' || clean === '+ ผู้ปกครองมารับนักเรียนตามเวลา') {
          return 'Parents picked up students on time';
        }
        if (clean === 'ฝนตก' || clean === '+ ฝนตก') {
          return 'Rainy weather';
        }
        let translated = clean;
        if (translated.includes('เข้าเวรแทน')) {
          translated = translated.replace(/เข้าเวรแทน/g, 'Substitute duty');
        }
        if (translated.includes('เหตุการณ์ปกติ')) {
          translated = translated.replace(/เหตุการณ์ปกติ/g, 'Normal duty condition');
        }
        if (translated.includes('ความเรียบร้อยเป็นไปด้วยดี')) {
          translated = translated.replace(/ความเรียบร้อยเป็นไปด้วยดี/g, 'Normal duty condition');
        }
        if (translated.includes('ปกติ')) {
          translated = translated.replace(/ปกติ/g, 'Normal');
        }
        return translated;
      }

      return clean;
    }

    function translateStatus(status, lang) {
      lang = lang || (window.APP_STATE && window.APP_STATE.reportLang) || (window.APP_STATE && window.APP_STATE.currentLang) || 'th';
      if (lang === 'th') return status || 'ปกติ';
      const dict = I18N_DICTIONARY[lang];
      if (!dict) return status || 'ปกติ';
      if (status === 'เข้าเวรแทน' || (status && status.includes('แทน'))) {
        return dict.statusSub || 'Substitute';
      }
      return dict.statusNormal || 'Normal';
    }

    function formatLocalizedDate(dateStr, lang) {
      if (!dateStr) return '';
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const yearCe = parseInt(parts[0], 10);
      const monthNum = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      const thaiYear = yearCe + 543;

      if (lang === 'zh') {
        return yearCe + '年' + monthNum + '月' + day + '日';
      } else if (lang === 'en') {
        const engMonths = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return (engMonths[monthNum] || monthNum) + ' ' + day + ', ' + yearCe;
      } else {
        const thMonthsShort = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        return day + ' ' + (thMonthsShort[monthNum] || monthNum) + ' ' + thaiYear;
      }
    }

    function translateToast(title, message, lang) {
      if (!lang || lang === 'th') return { title: title, message: message };

      const TOAST_DICT = {
        zh: {
          'ยังไม่ถึงเวลาเวร': { title: '尚未开放打卡', msg: '尚未到指定值班时间，暂不可打卡（依据泰国海军水文局官方标准时间校准）' },
          'หมดเวลาบันทึกเวร': { title: '打卡已截止', msg: '该值班时段已结束，系统已锁定禁止补录（依据海军标准时间）' },
          'โควตาเต็ม': { title: '名额已满', msg: '该执勤点已有3位教师登记完毕' },
          'เลือกจุดเวรแล้ว': { title: '已选择执勤岗位', msg: '已进入值班打卡页面' },
          'กำลังประมวลผลภาพ': { title: '正在处理照片', msg: '正在压缩照片以便快速上传...' },
          'บันทึกภาพถ่ายแล้ว': { title: '照片已就绪', msg: '现场自拍照片已准备完毕' },
          'เลือกภาพถ่ายสำเร็จ': { title: '载入照片成功', msg: '已成功从设备选择照片' },
          'พบบุคลากร': { title: '已识别人员', msg: '' },
          'ค้นหาไม่พบ': { title: '未找到人员', msg: '在教职员工数据库中未查到该工号或电话号码' },
          'ข้อมูลไม่ครบถ้วน': { title: '信息不完整', msg: '打卡前请输入正确的工号或电话号码' },
          'กรุณาถ่ายภาพตนเอง': { title: '必须自拍认证', msg: '学校规定必须拍摄本人在执勤现场的照片（未拍本人视为旷勤）' },
          'กำลังบันทึกลงเวร': { title: '正在提交打卡', msg: '正在加密保存打卡记录...' },
          'บันทึกเวลาสำเร็จ': { title: '值班打卡成功', msg: '您的日常值班时间已成功记录入系统' },
          'บันทึกไม่สำเร็จ': { title: '打卡保存失败', msg: '保存失败，请稍后重试' },
          'กำลังซิงค์เรียลไทม์': { title: '正在同步数据', msg: '正在从ฐานข้อมูลกลาง同步最新教职工信息...' },
          'ซิงค์ข้อมูลเรียลไทม์สำเร็จ': { title: '数据同步成功', msg: '教职工数据已与ฐานข้อมูลกลาง保持一致' },
          'ซิงค์ข้อมูลไม่สำเร็จ': { title: '数据同步失败', msg: '无法连接到ฐานข้อมูลกลาง云端数据库' },
          'เลือกบุคลากร': { title: '选择替代人员', msg: '' },
          'เปลี่ยนภาษาสำเร็จ': { title: '语言切换成功', msg: '系统界面已切换为 中文 🇨🇳' },
          'ตรวจเช็คภาษาเอกสาร': { title: '报表语言核验', msg: '已将报表语言设定为 中文 🇨🇳' },
          'ล้างแบบฟอร์ม': { title: '已清空表单', msg: '表单输入已重置' }
        },
        en: {
          'ยังไม่ถึงเวลาเวร': { title: 'Not Yet Open', msg: 'Check-in is not yet open for this shift (calibrated with Royal Thai Navy standard time)' },
          'หมดเวลาบันทึกเวร': { title: 'Duty Time Ended', msg: 'Duty shift has ended. Recording is locked per Navy standard time.' },
          'โควตาเต็ม': { title: 'Quota Full', msg: 'This station has reached its maximum quota of 3 teachers.' },
          'เลือกจุดเวรแล้ว': { title: 'Station Selected', msg: 'Navigated to station check-in form' },
          'กำลังประมวลผลภาพ': { title: 'Processing Photo', msg: 'Compressing image for rapid submission...' },
          'บันทึกภาพถ่ายแล้ว': { title: 'Photo Ready', msg: 'Duty photo captured successfully' },
          'เลือกภาพถ่ายสำเร็จ': { title: 'Photo Loaded', msg: 'Image loaded from device successfully' },
          'พบบุคลากร': { title: 'Staff Identified', msg: '' },
          'ค้นหาไม่พบ': { title: 'Staff Not Found', msg: 'No matching staff found for this ID or phone number' },
          'ข้อมูลไม่ครบถ้วน': { title: 'Incomplete Details', msg: 'Please enter a valid staff ID or phone number' },
          'กรุณาถ่ายภาพตนเอง': { title: 'Selfie Required', msg: 'School policy requires a clear photo of yourself on duty' },
          'กำลังบันทึกลงเวร': { title: 'Submitting Check-In', msg: 'Saving duty attendance record...' },
          'บันทึกเวลาสำเร็จ': { title: 'Check-In Successful', msg: 'Duty attendance recorded successfully' },
          'บันทึกไม่สำเร็จ': { title: 'Check-In Failed', msg: 'Unable to save record. Please try again.' },
          'กำลังซิงค์เรียลไทม์': { title: 'Syncing Data', msg: 'Updating staff data from ฐานข้อมูลกลาง...' },
          'ซิงค์ข้อมูลเรียลไทม์สำเร็จ': { title: 'Sync Successful', msg: 'Staff directory is up to date with ฐานข้อมูลกลาง' },
          'ซิงค์ข้อมูลไม่สำเร็จ': { title: 'Sync Failed', msg: 'Failed to connect to ฐานข้อมูลกลาง' },
          'เลือกบุคลากร': { title: 'Substitute Selected', msg: '' },
          'เปลี่ยนภาษาสำเร็จ': { title: 'Language Changed', msg: 'System language switched to English 🇬🇧' },
          'ตรวจเช็คภาษาเอกสาร': { title: 'Report Language Verified', msg: 'Report document language set to English 🇬🇧' },
          'ล้างแบบฟอร์ม': { title: 'Form Cleared', msg: 'All form fields have been reset' }
        }
      };

      const langDict = TOAST_DICT[lang];
      if (langDict && langDict[title]) {
        return {
          title: langDict[title].title,
          message: langDict[title].msg || message
        };
      }
      return { title: title, message: message };
    }

    var _syncingDutyLang = false;

    function setSystemLanguage(lang, silent) {
      if (!lang || !I18N_DICTIONARY[lang]) lang = 'th';
      if (!window.APP_STATE) window.APP_STATE = {};
      window.APP_STATE.currentLang = lang;
      window.APP_STATE.reportLang = lang;
      try {
        localStorage.setItem('sitabutr_duty_lang', lang);
      } catch (e) {}
      if (!_syncingDutyLang && window.SitabutrI18n && typeof window.SitabutrI18n.setLang === 'function') {
        try {
          if (window.SitabutrI18n.getLang() !== lang) {
            _syncingDutyLang = true;
            window.SitabutrI18n.setLang(lang);
          }
        } catch (e) {} finally {
          _syncingDutyLang = false;
        }
      }

      // Update Flag Buttons Across Navbar, Rules Modal, and Report Toolbar
      ['Th', 'Zh', 'En'].forEach(function(code) {
        var isMatch = (code.toLowerCase() === lang);
        var topEl = document.getElementById('topFlag' + code);
        if (topEl) {
          topEl.classList.toggle('duty-lang-btn--active', isMatch);
          topEl.classList.toggle('active', isMatch);
        }
        var modalEl = document.getElementById('modalFlag' + code);
        if (modalEl) {
          modalEl.classList.toggle('duty-lang-btn--active', isMatch);
          modalEl.classList.toggle('active', isMatch);
        }
      });

      // Apply Localized Strings to UI Elements
      applyLocalizedStrings(lang);
      applyReportLocalizedStrings(lang);

      // Re-render Slot Grid
      if (typeof renderSlotGrid === 'function') {
        var slotsToRender = (window.APP_STATE.dutyShifts && window.APP_STATE.dutyShifts.length > 0)
          ? window.APP_STATE.dutyShifts
          : (typeof OFFICIAL_DUTY_SHIFTS_DEFAULT !== 'undefined' ? OFFICIAL_DUTY_SHIFTS_DEFAULT : []);
        if (slotsToRender && slotsToRender.length > 0) {
          renderSlotGrid(slotsToRender);
        }
      }

      // Re-render Selected Slot Banner if on form page
      if (window.APP_STATE.selectedSlotId) {
        var slots = (window.APP_STATE.dutyShifts && window.APP_STATE.dutyShifts.length > 0)
          ? window.APP_STATE.dutyShifts
          : (typeof OFFICIAL_DUTY_SHIFTS_DEFAULT !== 'undefined' ? OFFICIAL_DUTY_SHIFTS_DEFAULT : []);
        var slot = slots.find(function(s) { return s.id === window.APP_STATE.selectedSlotId; });
        if (slot) {
          var banner = document.getElementById('kioskSelectedSlotBanner');
          if (banner) {
            var dict = I18N_DICTIONARY[lang] || I18N_DICTIONARY.th;
            var slotTrans = (SLOT_TRANSLATIONS[slot.id] && SLOT_TRANSLATIONS[slot.id][lang]) || {};
            var slotName = slotTrans.name || slot.name;
            var slotTime = slotTrans.time || slot.time;
            banner.innerHTML = '<div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">' +
              '<div>' +
                '<span style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.85;">' + (dict.kioskFormTitle || 'จุดเวรประจำการที่ท่านเลือก') + '</span>' +
                '<div style="font-size: 1.25rem; font-weight: 700; margin-top: 2px;"> ' + escapeHtml(slotName) + ' &nbsp;<span style="font-size: 0.95rem; font-weight: 500; opacity: 0.92;">( ' + escapeHtml(slotTime) + ')</span></div>' +
                '<div style="font-size: 0.8rem; opacity: 0.85; margin-top: 2px;">' + (dict.quotaRecorded || 'บันทึกแล้ว') + ' ' + (slot.currentCount || 0) + '/' + slot.maxStaff + ' ' + (dict.unitPersons || 'ท่าน') + ' • ' + (dict.navyTimeLabel || 'เวลามาตรฐาน ทร.') + '</div>' +
              '</div>' +
              '<button type="button" class="duty-btn duty-btn--outline" onclick="backToSlotSelection()" style="padding: 6px 14px; font-size: 0.85rem; background: rgba(255,255,255,0.92); min-height: 36px; color: #0F172A;">' +
                (dict.btnChangeSlot || '‹ เปลี่ยนจุดเวร') +
              '</button>' +
            '</div>';
          }
        }
      }

      // Re-render Monthly Report if already loaded
      if (typeof CURRENT_MONTHLY_REPORT_DATA !== 'undefined' && CURRENT_MONTHLY_REPORT_DATA) {
        renderMonthlyReport(CURRENT_MONTHLY_REPORT_DATA);
      }

      // User Feedback Toast
      if (!silent && typeof showToast === 'function') {
        if (lang === 'zh') {
          showToast('语言切换成功', '系统界面已切换为 中文 🇨🇳', 'info', 2200);
        } else if (lang === 'en') {
          showToast('Language Changed', 'System switched to English 🇬🇧', 'info', 2200);
        } else {
          showToast('เปลี่ยนภาษาสำเร็จ', 'ระบบเปลี่ยนเป็นภาษาไทยเรียบร้อยแล้ว 🇹🇭', 'info', 2200);
        }
      }
    }

    function setReportLanguage(lang) {
      setSystemLanguage(lang);
    }

    window.addEventListener('sitabutr:lang-changed', function(e) {
      if (_syncingDutyLang) return;
      var newLang = e && e.detail && e.detail.lang;
      if (newLang && I18N_DICTIONARY[newLang]) {
        _syncingDutyLang = true;
        try {
          setSystemLanguage(newLang, true);
        } finally {
          _syncingDutyLang = false;
        }
      }
    });

    document.addEventListener('DOMContentLoaded', function() {
      var activeLang = (window.SitabutrI18n && typeof window.SitabutrI18n.getLang === 'function' ? window.SitabutrI18n.getLang() : '') || localStorage.getItem('sitabutr_lang') || localStorage.getItem('sitabutr_duty_lang') || 'th';
      if (activeLang && I18N_DICTIONARY[activeLang]) {
        _syncingDutyLang = true;
        try {
          setSystemLanguage(activeLang, true);
        } finally {
          _syncingDutyLang = false;
        }
      }
    });

    function applyLocalizedStrings(lang) {
      var dict = I18N_DICTIONARY[lang] || I18N_DICTIONARY.th;

      // 1. Top Navbar
      var elNavTitle = document.getElementById('navBrandTitle');
      if (elNavTitle) elNavTitle.innerText = dict.schoolName;
      var elNavSubtitle = document.getElementById('navBrandSubtitle');
      if (elNavSubtitle) elNavSubtitle.innerText = dict.schoolSubtitle;
      var elNavyClock = document.getElementById('navNavyClockLabelText');
      if (elNavyClock) elNavyClock.innerText = dict.navyTimeLabel;
      var elNavReport = document.getElementById('navReportText');
      if (elNavReport) elNavReport.innerText = dict.btnReport;
      var elNavBackHome = document.getElementById('navBackHomeText');
      if (elNavBackHome) elNavBackHome.innerText = dict.btnBackHome;

      // 2. Kiosk Hero Header
      var elKioskHeroBadge = document.getElementById('kioskHeroBadge');
      if (elKioskHeroBadge) elKioskHeroBadge.innerText = dict.kioskHeroBadge;
      var elKioskHeroTitle = document.getElementById('kioskHeroTitle');
      if (elKioskHeroTitle) elKioskHeroTitle.innerText = dict.kioskHeroTitle;
      var elKioskHeroDesc = document.getElementById('kioskHeroDesc');
      if (elKioskHeroDesc) {
        elKioskHeroDesc.innerHTML = escapeHtml(dict.kioskHeroDesc);
      }

      // 3. Kiosk Grid Section
      var elKioskGridTitle = document.getElementById('kioskGridCardTitle');
      if (elKioskGridTitle) {
        elKioskGridTitle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="12" r="3"/></svg>' + escapeHtml(dict.kioskGridCardTitle);
      }
      var elKioskGridSub = document.getElementById('kioskGridCardSubtitle');
      if (elKioskGridSub) elKioskGridSub.innerText = dict.kioskGridCardSubtitle;

      // 4. Rules Modal (Popup)
      var elRulesTitle = document.getElementById('dutyRulesTitle');
      if (elRulesTitle) elRulesTitle.innerText = dict.rulesModalTitle;
      var elRulesSub = document.getElementById('dutyRulesSub');
      if (elRulesSub) elRulesSub.innerText = dict.rulesModalSub;
      var elRule1Title = document.getElementById('dutyRule1Title');
      if (elRule1Title) elRule1Title.innerText = dict.rule1Title;
      var elRule1Text = document.getElementById('dutyRule1Text');
      if (elRule1Text) elRule1Text.innerHTML = dict.rule1Text;
      var elRule2Title = document.getElementById('dutyRule2Title');
      if (elRule2Title) elRule2Title.innerText = dict.rule2Title;
      var elRule2Text = document.getElementById('dutyRule2Text');
      if (elRule2Text) elRule2Text.innerHTML = dict.rule2Text;
      var elRule3Title = document.getElementById('dutyRule3Title');
      if (elRule3Title) elRule3Title.innerText = dict.rule3Title;
      var elRule3Text = document.getElementById('dutyRule3Text');
      if (elRule3Text) elRule3Text.innerHTML = dict.rule3Text;
      var elRule4Title = document.getElementById('dutyRule4Title');
      if (elRule4Title) elRule4Title.innerText = dict.rule4Title;
      var elRule4Text = document.getElementById('dutyRule4Text');
      if (elRule4Text) elRule4Text.innerHTML = dict.rule4Text;
      var elRule5Title = document.getElementById('dutyRule5Title');
      if (elRule5Title) elRule5Title.innerText = dict.rule5Title;
      var elRule5Text = document.getElementById('dutyRule5Text');
      if (elRule5Text) elRule5Text.innerHTML = dict.rule5Text;
      var elRulesBtnClose = document.getElementById('dutyRulesBtnClose');
      if (elRulesBtnClose) elRulesBtnClose.innerText = dict.btnModalClose;

      // 5. Kiosk Form Title & Subtitle
      var elFormTitle = document.getElementById('kioskFormTitle');
      if (elFormTitle) elFormTitle.innerText = dict.kioskFormTitle || 'บันทึกเวลาเวรประจำวัน';
      var elFormSub = document.getElementById('kioskFormSubtitle');
      if (elFormSub) elFormSub.innerText = dict.kioskFormSubtitle || 'กรุณากรอกรหัสพนักงาน หรือ เบอร์โทรศัพท์ ตรวจสอบชื่อ และถ่ายภาพประกอบ';

      // 6. Kiosk Form Labels & Placeholders
      var lblStaff = document.querySelector('label[for="kioskStaffId"]');
      if (lblStaff) lblStaff.innerText = dict.lblStaffInput || 'รหัสพนักงาน หรือ เบอร์โทรศัพท์';
      var elStaffInput = document.getElementById('kioskStaffId');
      if (elStaffInput) elStaffInput.placeholder = dict.placeholderStaffInput;

      var lblName = document.querySelector('label[for="kioskStaffName"]');
      if (lblName) lblName.innerText = dict.lblName || 'ชื่อ - สกุล บุคลากร';
      var elStaffName = document.getElementById('kioskStaffName');
      if (elStaffName) elStaffName.placeholder = dict.placeholderName;

      var lblDept = document.querySelector('label[for="kioskDepartment"]');
      if (lblDept) lblDept.innerText = dict.lblDept || 'ฝ่าย / สังกัด';
      var elDept = document.getElementById('kioskDepartment');
      if (elDept) elDept.placeholder = dict.placeholderDept;

      var lblPhone = document.querySelector('label[for="kioskPhone"]');
      if (lblPhone) lblPhone.innerText = dict.lblPhone || 'เบอร์โทรศัพท์ (ห้ามตัดศูนย์)';
      var elPhone = document.getElementById('kioskPhone');
      if (elPhone) elPhone.placeholder = dict.placeholderPhone;

      var lblShift = document.querySelector('label[for="kioskDutyShift"]');
      if (lblShift) lblShift.innerText = dict.lblSlotStation || 'จุดประจำการ (ล็อคตามจุดเวร)';
      var kioskShift = document.getElementById('kioskDutyShift');
      if (kioskShift) {
        var canonical = kioskShift.getAttribute('data-canonical-name') || kioskShift.value;
        kioskShift.setAttribute('data-canonical-name', canonical);
        kioskShift.value = translateSlotName(canonical, lang);
      }

      var lblNotes = document.querySelector('label[for="kioskNotes"]');
      if (lblNotes) lblNotes.innerText = dict.lblNotes || 'บันทึกเหตุการณ์เวร (ครูบันทึก):';
      var elNotes = document.getElementById('kioskNotes');
      if (elNotes) elNotes.placeholder = dict.placeholderNotes;

      // 7. Duty Status Radios & Heading
      var elDutyHeading = document.getElementById('lblDutyStatusHeading');
      if (elDutyHeading) elDutyHeading.innerText = dict.lblDutyStatus || 'สถานะการปฏิบัติหน้าที่เวร:';
      var elNormalRadio = document.querySelector('#labelDutyNormal span');
      if (elNormalRadio) elNormalRadio.innerText = dict.statusNormalRadio || ' สถานะปกติ';
      var elSubRadio = document.querySelector('#labelDutySub span');
      if (elSubRadio) elSubRadio.innerText = dict.statusSubRadio || 'สถานะเข้าเวรแทน';

      // 8. Substitute Search & Requirements
      var elSubForTitle = document.getElementById('lblSubForTitle');
      if (elSubForTitle) elSubForTitle.innerText = dict.lblSubFor || 'ระบุว่าปฏิบัติหน้าที่แทนใคร (พิมพ์ค้นหาจากรหัสพนักงาน, เบอร์โทรศัพท์ หรือ ชื่อ):';
      var elSubForHint = document.getElementById('lblSubForHintText');
      if (elSubForHint) elSubForHint.innerText = dict.lblSubForHint || '* พิมพ์รหัสพนักงาน, เบอร์โทร หรือชื่อเพื่อนครู';
      var elSubSearch = document.getElementById('kioskSubstituteSearch');
      if (elSubSearch) elSubSearch.placeholder = dict.placeholderSubSearch;
      var elSubClear = document.getElementById('btnSubstituteClear');
      if (elSubClear) elSubClear.innerText = dict.btnSubClear || ' ล้าง';
      var elSubSelectedText = document.getElementById('lblSubForSelectedText');
      if (elSubSelectedText) elSubSelectedText.innerText = dict.lblSubForSelected || 'ปฏิบัติหน้าที่แทนบุคลากร:';
      var elSubChange = document.getElementById('btnSubstituteChange');
      if (elSubChange) elSubChange.innerText = dict.btnSubChange || 'เปลี่ยน';

      // 9. Camera Controls & Requirements
      var elPhotoNoticeTitle = document.getElementById('lblPhotoNoticeTitle');
      if (elPhotoNoticeTitle) elPhotoNoticeTitle.innerText = dict.lblPhotoReqTitle || 'ข้อกำหนดสำคัญเรื่องการถ่ายภาพ:';
      var elPhotoNoticeDesc = document.getElementById('lblPhotoNoticeDesc');
      if (elPhotoNoticeDesc) {
        if (lang === 'zh') {
          elPhotoNoticeDesc.innerHTML = '执勤教师必须现场自拍且<span style="text-decoration: underline; color: #DC2626;">本人清晰出镜并在真实执勤岗位</span>（未按规定出镜拍照者<strong>视作缺勤</strong>）';
        } else if (lang === 'en') {
          elPhotoNoticeDesc.innerHTML = 'Teachers must take a live photo showing <span style="text-decoration: underline; color: #DC2626;">themselves actively on-duty at the station</span> (failure to appear in photo will be <strong>counted as absent</strong>)';
        } else {
          elPhotoNoticeDesc.innerHTML = 'คุณครูต้องถ่ายภาพให้<span style="text-decoration: underline; color: #DC2626;">ติดตนเองขณะปฏิบัติหน้าที่ ณ จุดประจำการจริง</span> (หากไม่ถ่ายติดตนเองจะ<strong>ถือว่าขาดเวร</strong>)';
        }
      }
      var elDutyCameraField = document.getElementById('lblDutyCameraField');
      if (elDutyCameraField) elDutyCameraField.innerText = dict.lblPhotoField || 'ภาพถ่ายสดการปฏิบัติหน้าที่ (กล้องหน้า หรือ กล้องหลัง):';
      var elCameraPlaceholder = document.getElementById('lblCameraPlaceholderText');
      if (elCameraPlaceholder) {
        var pPrompt = dict.placeholderCameraPrompt || 'กดปุ่ม "ถ่ายภาพขณะปฏิบัติหน้าที่ (กล้องมือถือ/อุปกรณ์)"';
        var pRule = dict.placeholderCameraRule || '* ต้องถ่ายภาพให้ติดตนเองขณะปฏิบัติหน้าที่ (มิฉะนั้นถือว่าขาดเวร)';
        elCameraPlaceholder.innerHTML = escapeHtml(pPrompt) + '<br><span style="color: #DC2626; font-size: 0.82rem; font-weight: 600;">' + escapeHtml(pRule) + '</span>';
      }
      var elCameraBtn = document.querySelector('#btnNativeCamera span');
      if (elCameraBtn) elCameraBtn.innerText = dict.btnCamera || 'ถ่ายภาพขณะปฏิบัติหน้าที่ (กล้องมือถือ/อุปกรณ์)';

      // 9.1 Quick Note Chips
      var cNorm = document.getElementById('chipNormal');
      if (cNorm) {
        cNorm.innerText = dict.chipNormal || '+ เหตุการณ์ปกติ';
        cNorm.onclick = function() { addQuickNote(dict.chipNormal ? dict.chipNormal.replace(/^\+\s*/, '') : 'เหตุการณ์ปกติ'); };
      }
      var cParcel = document.getElementById('chipParcel');
      if (cParcel) {
        cParcel.innerText = dict.chipParcel || '+ มีส่งสิ่งของจำนวนหนึ่ง';
        cParcel.onclick = function() { addQuickNote(dict.chipParcel ? dict.chipParcel.replace(/^\+\s*/, '') : 'มีส่งสิ่งของจำนวนหนึ่ง'); };
      }
      var cParents = document.getElementById('chipParents');
      if (cParents) {
        cParents.innerText = dict.chipParents || '+ ผู้ปกครองมารับนักเรียนตามเวลา';
        cParents.onclick = function() { addQuickNote(dict.chipParents ? dict.chipParents.replace(/^\+\s*/, '') : 'ผู้ปกครองมารับนักเรียนตามเวลา'); };
      }
      var cRain = document.getElementById('chipRain');
      if (cRain) {
        cRain.innerText = dict.chipRain || '+ ฝนตก';
        cRain.onclick = function() { addQuickNote(dict.chipRain ? dict.chipRain.replace(/^\+\s*/, '') : 'ฝนตก'); };
      }

      // 10. Form Actions (Submit, Clear, Back)
      var elSubmitBtn = document.getElementById('kioskBtnSubmit');
      if (elSubmitBtn) {
        elSubmitBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> ' + escapeHtml(dict.btnSubmitCheckIn || 'บันทึกการลงเวลาเวร');
      }
      var elClearBtn = document.getElementById('kioskBtnClear');
      if (elClearBtn) elClearBtn.innerText = dict.btnClearForm || 'ล้างแบบฟอร์ม';
      var elBackBtn = document.getElementById('btnBackFromFormBottom');
      if (elBackBtn) elBackBtn.innerText = dict.btnBackToSlots || '‹ ย้อนกลับไปเลือกจุดเวร';

      var elModalCancel = document.getElementById('modalBtnCancel');
      if (elModalCancel) elModalCancel.innerText = dict.modalCancel || 'ยกเลิก';
      var elModalConfirm = document.getElementById('modalBtnConfirm');
      if (elModalConfirm) elModalConfirm.innerText = dict.modalConfirm || 'ยืนยันดำเนินการ';
    }

    function applyReportLocalizedStrings(lang) {
      const dict = I18N_DICTIONARY[lang] || I18N_DICTIONARY.th;

      const elRepCardTitle = document.querySelector('#panePdfReport .duty-card__title');
      if (elRepCardTitle) elRepCardTitle.innerText = dict.reportCardTitle;
      const elRepCardSub = document.querySelector('#panePdfReport .duty-card__subtitle');
      if (elRepCardSub) elRepCardSub.innerText = dict.reportCardSubtitle;

      // Calendar & Filter Toolbar
      const elModeDaily = document.getElementById('btnReportModeDailyText');
      if (elModeDaily) elModeDaily.innerText = dict.btnReportModeDaily || 'รายงานประจำวัน';
      const elModeMonthly = document.getElementById('btnReportModeMonthlyText');
      if (elModeMonthly) elModeMonthly.innerText = dict.btnReportModeMonthly || ' รายงานสรุปประจำเดือน';

      const elRepCalLabel = document.getElementById('repCalendarLabel');
      if (elRepCalLabel) elRepCalLabel.innerText = dict.reportThaiCalendarLabel || 'ปฏิทินไทย:';

      const elRepDayLabel = document.getElementById('repDayFilterLabel');
      if (elRepDayLabel) elRepDayLabel.innerText = dict.reportDayFilterLabel || 'เลือกวันที่:';

      const elRefreshText = document.getElementById('btnRefreshMonthlyDutyText');
      if (elRefreshText) elRefreshText.innerText = dict.btnRefreshReport || 'รีเฟรชข้อมูล';

      const elPrintText = document.getElementById('btnPrintPdfText');
      if (elPrintText) elPrintText.innerText = dict.btnPrintPdf || 'พิมพ์รายงาน / PDF';

      const elDelText = document.getElementById('btnDeleteMonthlyDutyText');
      if (elDelText) elDelText.innerText = dict.btnDeleteMonth || 'ลบการบันทึกเวรและรูปในเดือนนี้';

      const elBackBottomText = document.getElementById('btnBackToHomeFromReportBottomText');
      if (elBackBottomText) elBackBottomText.innerText = dict.btnBackHomeBottom || '‹ กลับสู่หน้าหลักบันทึกเวร';

      const elRetentionTitle = document.getElementById('lblReportRetentionTitle');
      if (elRetentionTitle) elRetentionTitle.innerText = dict.reportRetentionTitle || 'หมายเหตุการจัดเก็บข้อมูลรายงานเวร:';

      const elRetentionDesc = document.getElementById('lblReportRetentionDesc');
      if (elRetentionDesc) elRetentionDesc.innerText = dict.reportRetentionDesc || 'ระบบจัดเก็บและแสดงผลข้อมูลรายงานการปฏิบัติหน้าที่เวรย้อนหลัง 3 เดือน (ข้อมูลบันทึกและภาพถ่ายที่มีอายุเกิน 3 เดือนจะถูกล้างออกจากระบบอัตโนมัติ เพื่อรักษาประสิทธิภาพของพื้นที่จัดเก็บข้อมูล)';

      const elPaperRetentionNote = document.getElementById('reportPaperRetentionNote');
      if (elPaperRetentionNote) elPaperRetentionNote.innerText = dict.reportPaperRetentionNote || '* หมายเหตุ: เอกสารรายงานนี้ดึงข้อมูลจากระบบบันทึกเวลาปฏิบัติหน้าที่เวรประจำวัน โรงเรียนสีตบุตรบำรุง ซึ่งมีนโยบายจัดเก็บและแสดงผลข้อมูลย้อนหลัง 3 เดือน';

      if (typeof populateAllowedRetentionMonths === 'function') {
        populateAllowedRetentionMonths();
      }

      // Update Day Dropdown options
      if (typeof populateThaiDays === 'function') {
        populateThaiDays();
      }

      const elRepMain = document.getElementById('repPaperTitleMain');
      if (elRepMain) elRepMain.innerText = dict.reportTitleMain;
      const elRepSub = document.getElementById('repPaperTitleSub');
      if (elRepSub) elRepSub.innerText = dict.reportTitleSub;

      const elStatLogs = document.getElementById('repStatLabelTotalLogs');
      if (elStatLogs) elStatLogs.innerText = dict.statTotalLogs;
      const elStatStaff = document.getElementById('repStatLabelTotalStaff');
      if (elStatStaff) elStatStaff.innerText = dict.statTotalStaff;
      const elStatNorm = document.getElementById('repStatLabelNormal');
      if (elStatNorm) elStatNorm.innerText = dict.statNormal;
      const elStatSub = document.getElementById('repStatLabelSub');
      if (elStatSub) elStatSub.innerText = dict.statSub;
      const elStatPhotos = document.getElementById('repStatLabelPhotos');
      if (elStatPhotos) elStatPhotos.innerText = dict.statPhotos;

      const elThIndex = document.getElementById('repThIndex');
      if (elThIndex) elThIndex.innerText = dict.thIndex;
      const elThDateTime = document.getElementById('repThDateTime');
      if (elThDateTime) elThDateTime.innerText = dict.thDateTime;
      const elThSlot = document.getElementById('repThSlot');
      if (elThSlot) elThSlot.innerText = dict.thSlot;
      const elThStaff = document.getElementById('repThStaff');
      if (elThStaff) elThStaff.innerText = dict.thStaff;
      const elThPhoto = document.getElementById('repThPhoto');
      if (elThPhoto) elThPhoto.innerText = dict.thPhoto;
      const elThStatus = document.getElementById('repThStatus');
      if (elThStatus) elThStatus.innerText = dict.thStatus;
      const elThNotes = document.getElementById('repThNotes');
      if (elThNotes) elThNotes.innerText = dict.thNotes;

      const elSignPrepLbl = document.getElementById('repSignPreparedLabel');
      if (elSignPrepLbl) elSignPrepLbl.innerText = dict.signPreparedLabel || 'ลงชื่อผู้จัดทำรายงาน:';
      const elSignDirLbl = document.getElementById('repSignDirectorLabel');
      if (elSignDirLbl) elSignDirLbl.innerText = dict.signDirectorLabel || 'ลงชื่อผู้อำนวยการโรงเรียน:';
      const elClearPrep = document.getElementById('btnSignClearPreparedText');
      if (elClearPrep) elClearPrep.innerText = dict.signClearBtn || 'ล้างลายเซ็น';
      const elClearDir = document.getElementById('btnSignClearDirectorText');
      if (elClearDir) elClearDir.innerText = dict.signClearBtn || 'ล้างลายเซ็น';
      const elHintPrep = document.getElementById('hintSignPrepared');
      if (elHintPrep) elHintPrep.innerText = dict.signHint || ' วาดลายเซ็นที่นี่ (นิ้ว / ปากกา / เมาส์)';
      const elHintDir = document.getElementById('hintSignDirector');
      if (elHintDir) elHintDir.innerText = dict.signHint || ' วาดลายเซ็นที่นี่ (นิ้ว / ปากกา / เมาส์)';
      const elNamePrep = document.getElementById('signNamePrepared');
      if (elNamePrep) elNamePrep.placeholder = dict.signNamePreparedPlaceholder || 'พิมพ์ชื่อ-นามสกุลผู้จัดทำ';
      const elNameDir = document.getElementById('signNameDirector');
      if (elNameDir) elNameDir.placeholder = dict.signNameDirectorPlaceholder || 'พิมพ์ชื่อ-นามสกุลผู้อำนวยการ';

      const elSignPrepared = document.getElementById('repSignTitlePrepared');
      if (elSignPrepared) elSignPrepared.innerText = dict.signPrepared;
      const elSignDirector = document.getElementById('repSignTitleDirector');
      if (elSignDirector) elSignDirector.innerText = dict.signDirector;
    }

    function backToSlotSelection() {
      if (typeof clearKioskForm === 'function') clearKioskForm();
      const slotGridCard = document.getElementById('dutySlotGridCard');
      const formCard = document.getElementById('kioskFormCard');
      if (formCard) formCard.style.display = 'none';
      if (slotGridCard) {
        slotGridCard.style.display = 'block';
        slotGridCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
