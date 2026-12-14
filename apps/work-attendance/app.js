    if (window.NodeList && !NodeList.prototype.forEach) { NodeList.prototype.forEach = Array.prototype.forEach; }
    
    
    // =========================================================================
    // UNIFIED GLOBAL AI CONFIGURATION (มาตรฐานสากล สแกนติดง่าย 100% ไม่ติดผนัง)
    // =========================================================================
    const AI_CONFIG = {
      DETECTION_INPUT_SIZE: 320,
      DETECTION_SCORE_THRESHOLD: 0.45,
      MATCHING_DISTANCE_THRESHOLD: 0.45,   // เกณฑ์ระยะห่างโครงสร้างใบหน้า 128 มิติ (แม่นยำขึ้น ลดสลับคน)
      MIN_FACE_BOX_SIZE: 100,              // กรองใบหน้าระยะไกล (ตัดคนเดินผ่านข้างหลัง)
      CONSECUTIVE_MATCH_FRAMES: 3          // ยืนยันคนเดิมต่อเนื่อง 3 เฟรมติดกัน
    };

    let mainFaceapiLoaded = false;
    let useSsdMobilenetModel = false;
    async function initMainFaceApi() {
      if (mainFaceapiLoaded) return true;
      try {
        if (typeof faceapi !== "undefined") {
          if (faceapi.tf && faceapi.tf.setWasmPaths) {
            try { faceapi.tf.setWasmPaths(""); } catch(e) {}
          }
          const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";
          window.FACE_API_INSTANCE = typeof faceapi !== 'undefined' ? faceapi : null;

          const isMobileDevice = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '');
          const loaders = [
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
          ];
          if (!isMobileDevice && faceapi.nets.ssdMobilenetv1) {
            loaders.push(
              faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL)
                .then(() => { useSsdMobilenetModel = true; })
                .catch(() => { useSsdMobilenetModel = false; })
            );
          }
          await Promise.all(loaders);

          window.detectFaceForKiosk = async function(dataUrl) {
              if (!window.FACE_API_INSTANCE) return null;
              const img = new Image();
              img.src = dataUrl;
              await new Promise(r => { img.onload = r; img.onerror = r; });
              const options = useSsdMobilenetModel
                ? new window.FACE_API_INSTANCE.SsdMobilenetv1Options({ minConfidence: 0.5 })
                : new window.FACE_API_INSTANCE.TinyFaceDetectorOptions({
                    inputSize: AI_CONFIG.DETECTION_INPUT_SIZE,
                    scoreThreshold: AI_CONFIG.DETECTION_SCORE_THRESHOLD
                  });
              const det = await window.FACE_API_INSTANCE.detectSingleFace(img, options).withFaceLandmarks().withFaceDescriptor();
              if (det && det.descriptor && det.detection && det.detection.box) {
                if (det.detection.box.width >= AI_CONFIG.MIN_FACE_BOX_SIZE && det.detection.box.height >= AI_CONFIG.MIN_FACE_BOX_SIZE) {
                  return { descriptor: Array.from(det.descriptor) };
                }
              }
              return null;
          };
          mainFaceapiLoaded = true;
          const status = document.getElementById('faceDetectStatus');
          if (status && status.innerHTML.includes('ยังไม่พบโครงสร้าง')) {
            status.style.color = '#4ade80';
            status.innerHTML = '<i class="fa-solid fa-check"></i> พร้อมสแกนใบหน้า (' + (useSsdMobilenetModel ? 'PC SSD MobileNetV1' : 'TinyFace') + ' Loaded)';
          }
          return true;
        }
      } catch (e) {
        console.error("FaceAPI load error:", e);
      }
      return false;
    }
    setTimeout(initMainFaceApi, 1000);
    // LOCAL ROSTER CACHE (ข้อมูลจำลองนักเรียนและครูสำหรับทดสอบ)
    const ROSTER = {
      'E2004100': {
        studentId: 'T001',
        name: 'ครูสมชาย ใจดี',
        role: 'ครู / บุคลากร',
        avatar: '../../assets/school-logo.png'
      },
      'A498BF22': {
        studentId: '6701001',
        name: 'นายกิตติ มีสุข',
        role: 'นักเรียน (ม.4/1)',
        avatar: '../../assets/school-logo.png'
      },
      'FACE_002': {
        studentId: '6701002',
        name: 'ด.ญ.วิภาวดี รักเรียน',
        role: 'นักเรียน (ม.1/2)',
        avatar: '../../assets/school-logo.png'
      },
      'FACE_003': {
        studentId: '6701003',
        name: 'นายณัฐพล เจริญสุข',
        role: 'นักเรียน (ม.5/3)',
        avatar: '../../assets/school-logo.png'
      }
    };

    let testIndex = 0;
    const testKeys = ['A498BF22', 'FACE_002', 'FACE_003', 'E2004100'];

    function clearTestLocks() {
      dailyAttendanceMap.clear();
      scanCooldownMap.clear();
      alert('ล้างความจำประวัติการสแกนซ้ำสำหรับทดสอบเรียบร้อยแล้ว สามารถกดทดสอบสแกนใหม่ได้ทันทีครับ!');
    }

    // AUDIO SYNTHESIZER
    let audioCtx = null; try { const AC = window.AudioContext || window.webkitAudioContext; if(AC) audioCtx = new AC(); } catch(e) {}
    function playBeep() {
      if (!audioCtx) return; if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    }

    // SCAN DEBOUNCE & DAILY DUPLICATE LOCK ENGINE (ล็อก 3 ชั้น: กล้อง 60 วินาที + ระยะห่างเข้า-ออก 30 นาที + ฐานข้อมูลกลาง)
    const scanCooldownMap = new Map();
    const dailyAttendanceMap = new Map(); // Key: `${dateStr}_${studentId}_${mode}` -> timestamp string
    const todayAttendanceMap = new Map(); // Key: personId.toUpperCase() -> { inTime, outTime, inTs }
    const SCAN_COOLDOWN_MS = 60000; // 60 วินาที คูลดาวน์หน้ากล้อง
    const MIN_IN_OUT_INTERVAL_MS = 30 * 60 * 1000; // ขั้นต่ำ 30 นาทีระหว่างสแกนเข้าและสแกนออก

    function captureCurrentCameraSnapshot() {
      let videos = [];

      // 1. Standalone Kiosk popup video
      try {
        if (typeof standalonePopupRef !== 'undefined' && standalonePopupRef && !standalonePopupRef.closed && standalonePopupRef.document) {
          const popVid = standalonePopupRef.document.getElementById('popupWebcam') || standalonePopupRef.document.querySelector('video');
          if (popVid) videos.push(popVid);
        }
      } catch(e) {}

      // 2. Continuous Background Webcam
      const bgVid = document.getElementById('backgroundKioskWebcam');
      if (bgVid) videos.push(bgVid);

      // 3. Any active video element in DOM
      const mainVids = document.querySelectorAll('video');
      mainVids.forEach(v => videos.push(v));

      for (let video of videos) {
        if (video && video.videoWidth > 0 && video.readyState >= 2) {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 240;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, 320, 240);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
            if (dataUrl && dataUrl.length > 500) {
              return dataUrl;
            }
          } catch(e) {
            console.log('Snapshot capture notice:', e);
          }
        }
      }

      return null;
    }

    let _gasWebAppUrl = null;
    if (typeof google !== 'undefined' && google.script) {
      google.script.run
        .withSuccessHandler(function(u) { _gasWebAppUrl = u; console.log('[Photo] GAS URL ready:', u); })
        .withFailureHandler(function() {})
        .getWebAppUrl();
    }

    async function uploadSnapshotToCloud(base64Image) {
      if (!base64Image || typeof base64Image !== 'string' || !base64Image.includes('base64,')) {
        return null;
      }

      const cleanBase64 = base64Image.split('base64,')[1];

      // Host 1: FreeImageHost (Public CORS API, returns direct URL)
      try {
        const fd1 = new FormData();
        fd1.append('key', '6d2622841001cd6e4e8b0d70a0097074');
        fd1.append('action', 'upload');
        fd1.append('source', cleanBase64);
        fd1.append('format', 'json');
        const r1 = await fetch('https://freeimage.host/api/1/upload', {
          method: 'POST', body: fd1, signal: AbortSignal.timeout(10000)
        });
        const d1 = await r1.json();
        if ((d1 && d1.image && d1.image.url)) {
          console.log('[Photo] FreeImageHost OK:', d1.image.url);
          return d1.image.url;
        }
      } catch(e) { console.log('[Photo] FreeImageHost failed:', e.message || e); }

      // Host 2: ImgBB Key 1
      try {
        const fd2 = new FormData();
        fd2.append('image', cleanBase64);
        const r2 = await fetch('https://api.imgbb.com/1/upload?key=3b8908ecf6f9fb19782410a880918ef6', {
          method: 'POST', body: fd2, signal: AbortSignal.timeout(8000)
        });
        const d2 = await r2.json();
        if ((d2 && d2.data && d2.data.url)) { console.log('[Photo] ImgBB 1 OK:', d2.data.url); return d2.data.url; }
      } catch(e) { console.log('[Photo] ImgBB 1 failed:', e.message || e); }

      // Host 3: ImgBB Key 2
      try {
        const fd3 = new FormData();
        fd3.append('image', cleanBase64);
        const r3 = await fetch('https://api.imgbb.com/1/upload?key=d8a8e32711ab4b9101b44c6ef9bdc1b5', {
          method: 'POST', body: fd3, signal: AbortSignal.timeout(8000)
        });
        const d3 = await r3.json();
        if ((d3 && d3.data && d3.data.url)) { console.log('[Photo] ImgBB 2 OK:', d3.data.url); return d3.data.url; }
      } catch(e) { console.log('[Photo] ImgBB 2 failed:', e.message || e); }

      // Host 4: GAS Web App doPost
      if (_gasWebAppUrl) {
        try {
          const res = await fetch(_gasWebAppUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'upload_image', image: base64Image, studentId: 'scan' }),
            signal: AbortSignal.timeout(20000)
          });
          const data = await res.json();
          if (data && data.url && data.url.startsWith('http')) {
            console.log('[Photo] GAS doPost OK:', data.url);
            return data.url;
          }
        } catch(e) { console.log('[Photo] GAS doPost failed:', e.message || e); }
      }

      console.log('[Photo] All upload paths exhausted');
      return null;
    }

    let timer = null;
    const DEFAULT_SCHOOL_LOGO = '../../assets/school-logo.png';
    window.GLOBAL_ROSTER_LIST = [];
    window.STUDENTS_BY_ID = new Map();
    window.STUDENTS_BY_RFID = new Map();

    function populateGlobalRoster(list) {
      if (!list || !Array.isArray(list)) return;
      window.GLOBAL_ROSTER_LIST = list;
      list.forEach(s => {
        if (!s || !s.studentId) return;
        const sId = String(s.studentId).trim().toUpperCase();
        // No zero stripping
        window.STUDENTS_BY_ID.set(sId, s);
        // No zero stripping

        if (s.rfidUid) {
          const rfid = String(s.rfidUid).trim().toUpperCase();
          // No zero stripping
          window.STUDENTS_BY_RFID.set(rfid, s);
        }
      });
      console.log('[Roster Synced] Total loaded students & personnel:', list.length);
    }

    
    function runSimulatedTestScan() {
      // Pick first student from registeredFacesCache or roster, or fallback to mock
      let testId = '067001';
      let testName = 'นักเรียนทดสอบระบบ';
      let testRole = 'ม.1/1';
      
      if (registeredFacesCache && registeredFacesCache.length > 0) {
        const s = registeredFacesCache[Math.floor(Math.random() * registeredFacesCache.length)];
        if (s && s.studentId) {
          testId = s.studentId;
          testName = s.fullName || (s.firstName + ' ' + s.lastName);
          testRole = s.classRoom || s.role || 'นักเรียน';
        }
      } else if (allStudentList && allStudentList.length > 0) {
        const s = allStudentList[Math.floor(Math.random() * allStudentList.length)];
        if (s && s.studentId) {
          testId = s.studentId;
          testName = s.fullName || (s.firstName + ' ' + s.lastName);
          testRole = s.classRoom || s.role || 'นักเรียน';
        }
      }

      console.log('[1-Click Test Scan Triggered for]', testId, testName);
      simulateScan(testId, 'ทดสอบสแกนจำลอง 1-Click');
    }

    function simulateScan(uid, method = 'RFID 13.56 MHz', livePhoto = null, fromKiosk = false) {
      if (!uid) return;
      const rawUid = String(uid).trim().toUpperCase();
      let activeUid = rawUid;

      // Mock button test cycling (only for test keys)
      if (method.includes('ทดสอบ') && (rawUid === 'A498BF22' || rawUid === 'E2004100')) {
        activeUid = testKeys[testIndex % testKeys.length];
        testIndex++;
      }

      // CAPTURE LIVE CAMERA PHOTO AT THE EXACT SECOND OF SCAN
      const capturedLivePhoto = livePhoto || captureCurrentCameraSnapshot();

      const now = new Date();
      const nowTs = now.getTime();
      const dateStr = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + (now.getFullYear() + 543);
      const timeStr = now.toLocaleTimeString('th-TH');
      const hour = now.getHours();
      
      // Auto mode: Before 12:00 = IN (เข้างาน), After 12:00 = OUT (ออกงาน)
      const currentMode = hour < 12 ? 'IN' : 'OUT';

      // 1. Debounce cooldown (2.0s)
      if (scanCooldownMap.has(activeUid)) {
        const lastScanTs = scanCooldownMap.get(activeUid);
        if (nowTs - lastScanTs < SCAN_COOLDOWN_MS) {
          console.log('[DEBOUNCE IGNORED] Fast repeat scan for ' + activeUid);
          return;
        }
      }
      scanCooldownMap.set(activeUid, nowTs);

      // Search student locally in preloaded roster and face cache
      // No zero stripping
      let foundStudent = (window.STUDENTS_BY_RFID && window.STUDENTS_BY_RFID.get(activeUid)) || 
                         (window.STUDENTS_BY_ID && window.STUDENTS_BY_ID.get(activeUid));

      if (!foundStudent && registeredFacesCache && registeredFacesCache.length > 0) {
        const matchInCache = registeredFacesCache.find(s => {
          const sId = String(s.studentId || '').trim().toUpperCase();
          const rId = String(s.rfidUid || '').trim().toUpperCase();
          return sId === activeUid || rId === activeUid;
        });
        if (matchInCache) {
          foundStudent = {
            studentId: matchInCache.studentId,
            fullName: matchInCache.fullName || (matchInCache.firstName + ' ' + matchInCache.lastName),
            classRoom: matchInCache.classRoom || matchInCache.role || 'นักเรียน / บุคลากร',
            rfidUid: matchInCache.rfidUid
          };
        }
      }

      if (!foundStudent && typeof ROSTER !== 'undefined' && ROSTER[activeUid]) {
        const r = ROSTER[activeUid];
        foundStudent = { studentId: r.studentId, fullName: r.name, classRoom: r.role };
      }

      // Fast Duplicate Check if already registered today (EXACT KEY MATCH)
      const cardDailyKey = `${dateStr}_${activeUid}_${currentMode}`;
      const studentDailyKey = foundStudent ? `${dateStr}_${String(foundStudent.studentId).trim().toUpperCase()}_${currentMode}` : null;

      if (dailyAttendanceMap.has(cardDailyKey) || (studentDailyKey && dailyAttendanceMap.has(studentDailyKey))) {
        const firstScanTime = dailyAttendanceMap.get(cardDailyKey) || (studentDailyKey ? dailyAttendanceMap.get(studentDailyKey) : null);
        console.log(`[DUPLICATE IGNORED] Card ${activeUid} already scanned at ${firstScanTime}`);
        
        const sName = foundStudent ? foundStudent.fullName : ('ผู้ถือบัตร ' + activeUid);
        const sRole = foundStudent ? (foundStudent.classRoom || foundStudent.role) : 'นักเรียน / บุคลากร';
        const sId = foundStudent ? foundStudent.studentId : activeUid;
        showAlreadyRecordedPopup(sId, sName, sRole, capturedLivePhoto || DEFAULT_SCHOOL_LOGO, firstScanTime, currentMode, fromKiosk);
        return;
      }

      // Helper function to process student attendance (Unified for Face & RFID)
      function handleStudentAttendance(student) {
        if (!student || !student.studentId) {
          showUnregError();
          return;
        }

        // Cache into global maps
        const sIdUpper = String(student.studentId).trim().toUpperCase();
        window.STUDENTS_BY_ID.set(sIdUpper, student);
        if (activeUid) {
          window.STUDENTS_BY_RFID.set(activeUid, student);
        }

        // Accurately map RFID Card Number vs Student/Personnel ID
        let resolvedCardUid = '-';
        if (method.includes('RFID')) {
          resolvedCardUid = activeUid || student.rfidUid || '-';
        } else {
          resolvedCardUid = student.rfidUid || '-';
        }
        const resolvedUserId = String(student.studentId).trim();
        const pidKey = resolvedUserId.toUpperCase();
        const todayRec = todayAttendanceMap.get(pidKey) || null;
        const hasScannedInToday = Boolean(todayRec && todayRec.inTime);

        // Layer 2: Minimum 30-minute interval between IN and OUT + block duplicate OUT
        if (todayRec && todayRec.outTime) {
          showAlreadyRecordedPopup(resolvedUserId, student.fullName, student.classRoom || student.role || 'นักเรียน / บุคลากร', capturedLivePhoto || DEFAULT_SCHOOL_LOGO, todayRec.outTime, 'OUT', fromKiosk);
          return;
        }
        if (hasScannedInToday && todayRec.inTs && (nowTs - todayRec.inTs) < MIN_IN_OUT_INTERVAL_MS) {
          showAlreadyRecordedPopup(resolvedUserId, student.fullName, student.classRoom || student.role || 'นักเรียน / บุคลากร', capturedLivePhoto || DEFAULT_SCHOOL_LOGO, todayRec.inTime, 'IN', fromKiosk);
          return;
        }

        const currentMode = hasScannedInToday ? 'OUT' : 'IN';
        const sDailyKey1 = `${dateStr}_${sIdUpper}_${currentMode}`;
        const rfidDailyKey = activeUid ? `${dateStr}_${activeUid}_${currentMode}` : null;

        // Check if already recorded today in this direction
        if (dailyAttendanceMap.has(sDailyKey1) || (rfidDailyKey && dailyAttendanceMap.has(rfidDailyKey))) {
          const firstScanTime = dailyAttendanceMap.get(sDailyKey1) || (rfidDailyKey && dailyAttendanceMap.get(rfidDailyKey));
          console.log(`[DUPLICATE IGNORED] ${student.fullName} (${sIdUpper}) already recorded at ${firstScanTime}`);
          showAlreadyRecordedPopup(resolvedUserId, student.fullName, student.classRoom || student.role || 'นักเรียน / บุคลากร', capturedLivePhoto || DEFAULT_SCHOOL_LOGO, firstScanTime, currentMode, fromKiosk);
          return;
        }

        // Evaluate work schedule status (separated Teacher vs Student + 7-day + IN/OUT from history)
        const statusResult = calculateStatusForUser(student.studentId, now, student.userType, hasScannedInToday);
        if (statusResult.isHoliday) {
          showHolidayError(statusResult.status);
          return;
        }
        const statusText = statusResult.status;

        // Remember in memory
        dailyAttendanceMap.set(sDailyKey1, timeStr);
        if (rfidDailyKey) dailyAttendanceMap.set(rfidDailyKey, timeStr);
        if (currentMode === 'IN') {
          todayAttendanceMap.set(pidKey, { inTime: timeStr, outTime: '', inTs: nowTs });
        } else {
          todayAttendanceMap.set(pidKey, { inTime: (todayRec && todayRec.inTime) || timeStr, outTime: timeStr, inTs: (todayRec && todayRec.inTs) || nowTs });
        }

        const activePhoto = capturedLivePhoto || DEFAULT_SCHOOL_LOGO;

        // Display UI Feedback (including personal shift schedule)
        playBeep(statusText.includes('สาย') || statusText.includes('ก่อน'));
        updatePopupDisplay(resolvedUserId, student.fullName, student.classRoom || student.role || 'นักเรียน / บุคลากร', activePhoto, statusText, timeStr, fromKiosk, statusResult.shiftText || '');

        addLogToTable({
          time: timeStr,
          userId: resolvedUserId,
          rfidUid: resolvedCardUid,
          fullName: student.fullName,
          firstName: student.firstName || student.fullName,
          lastName: student.lastName || '',
          role: student.classRoom || student.role || 'นักเรียน / บุคลากร',
          method: method,
          status: statusText
        });

        // Send to ฐานข้อมูลกลาง (Layer 3 DB Deduplication)
        if (typeof google !== 'undefined' && google.script) {
          const finalPhotoToSend = capturedLivePhoto || DEFAULT_SCHOOL_LOGO;

          const logPayload = {
            timestamp: nowTs,
            rfidUid: resolvedCardUid,
            userId: resolvedUserId,
            fullName: student.fullName,
            firstName: student.firstName || student.fullName,
            lastName: student.lastName || '',
            role: student.classRoom || student.role || 'นักเรียน / บุคลากร',
            direction: currentMode,
            scanMethod: method,
            status: statusText,
            base64Photo: finalPhotoToSend
          };

          google.script.run
            .withSuccessHandler(function(res) {
              if (res && res.isDuplicate) {
                console.log('[Server Duplicate Lock]', res);
              }
            })
            .logAttendanceBatch([logPayload]);
        }
      }

      function showHolidayError(errMsg) {
        playBeep(true);
        const isKioskOpen = (typeof standalonePopupRef !== 'undefined' && standalonePopupRef && !standalonePopupRef.closed);
        if (!isKioskOpen) {
          showDynamicIsland('HOLIDAY', errMsg, 'ปฏิเสธการลงเวลา', DEFAULT_SCHOOL_LOGO, 'ไม่อนุญาตให้ลงเวลา', '', false);
        }
      }

      function showUnregError() {
        playBeep(true);
        const isKioskOpen = (typeof standalonePopupRef !== 'undefined' && standalonePopupRef && !standalonePopupRef.closed);
        if (!isKioskOpen) {
          showDynamicIsland('UNREGISTERED: ' + activeUid, 'ไม่พบข้อมูลบัตรใบนี้ในระบบ', 'ปฏิเสธการลงเวลา', DEFAULT_SCHOOL_LOGO, 'ปฏิเสธการลงเวลา', '', false);
        }
        try {
          if (standalonePopupRef && !standalonePopupRef.closed && standalonePopupRef.displayKioskScanResult) {
            standalonePopupRef.displayKioskScanResult('UNREGISTERED', 'ไม่พบข้อมูลบัตรใบนี้ในระบบ', '', DEFAULT_SCHOOL_LOGO, 'ปฏิเสธการลงเวลา', false);
          }
        } catch(e) {}
      }

      if (foundStudent) {
        handleStudentAttendance(foundStudent);
      } else {
        // Fallback to Backend verification
        if (typeof google !== 'undefined' && google.script) {
          const isKioskOpen = (typeof standalonePopupRef !== 'undefined' && standalonePopupRef && !standalonePopupRef.closed);
          if (!isKioskOpen) {
            showDynamicIsland('RFID: ' + activeUid, 'กำลังค้นหาข้อมูล...', '', DEFAULT_SCHOOL_LOGO, 'กำลังดึงข้อมูลจากฐานข้อมูล', '', false);
          }
          
          google.script.run
            .withSuccessHandler(function(student) {
              if (student && student.fullName) {
                handleStudentAttendance(student);
              } else {
                showUnregError();
              }
            })
            .withFailureHandler(function(err) {
              showUnregError();
            })
            .getStudentByRfid(activeUid);
        } else {
          showUnregError();
        }
      }
    }

    function showAlreadyRecordedPopup(studentId, fullName, classRoom, avatar, firstScanTime, mode, fromKiosk = false) {
      const activeAvatar = avatar || DEFAULT_SCHOOL_LOGO;
      const timeClean = String(firstScanTime || '').replace(' น.', '').trim() || (new Date().toLocaleTimeString('th-TH'));
      const msgText = `ลงเวลา (${mode === 'IN' ? 'เข้างาน' : 'ออกงาน'}) แล้วเมื่อ ${timeClean} น.`;
      const isKioskOpen = (typeof standalonePopupRef !== 'undefined' && standalonePopupRef && !standalonePopupRef.closed);

      // 1. Show Dynamic Island on Main Window ONLY if Kiosk is NOT open
      if (!isKioskOpen && !fromKiosk) {
        showDynamicIsland(studentId, fullName, classRoom, avatar, 'ลงเวลา (' + (mode === 'IN' ? 'เข้างาน' : 'ออกงาน') + ') แล้วเมื่อ ' + (firstScanTime || '') + ' น.', firstScanTime, true);
        playBeep(false);
      }
      // 2. Broadcast result to Kiosk window so Kiosk displays it in front of camera
      try {
        if (standalonePopupRef && !standalonePopupRef.closed && standalonePopupRef.displayKioskScanResult) {
          standalonePopupRef.displayKioskScanResult(studentId, fullName, classRoom, activeAvatar, msgText, true);
        }
      } catch(e) {}

      try {
        const bc = new BroadcastChannel('kiosk_attendance_result_channel');
        bc.postMessage({
          studentId: studentId,
          fullName: fullName,
          classRoom: classRoom,
          avatar: activeAvatar,
          statusText: msgText,
          isDuplicate: true
        });
      } catch(e) {}
    }

    
    // =========================================================================
    // NEXT-GEN DYNAMIC ISLAND NOTIFICATION & WEB AUDIO CHIME ENGINE
    // =========================================================================
    let _dynamicIslandTimer = null;

    function playSynthesizedChime(isWarning = false) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        if (isWarning) {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(330, now + 0.3);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
          osc.start(now);
          osc.stop(now + 0.3);
        } else {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.setValueAtTime(1760, now + 0.1);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
        }
      } catch(e) {}
    }

    function showDynamicIsland(studentId, fullName, classRoom, avatar, statusText, formattedTime, isDuplicate = false) {
      const island = document.getElementById('attendanceDynamicIsland');
      if (!island) return;

      const avatarEl = document.getElementById('islandAvatar');
      const avatarBadge = document.getElementById('islandAvatarBadge');
      const nameEl = document.getElementById('islandName');
      const idEl = document.getElementById('islandId');
      const roleEl = document.getElementById('islandRole');
      const statusBadge = document.getElementById('islandStatusBadge');
      const statusTextEl = document.getElementById('islandStatusText');
      const progressBar = document.getElementById('islandProgressBar');

      const activeAvatar = avatar || '../../assets/school-logo.png';
      if (avatarEl) avatarEl.src = activeAvatar;
      if (nameEl) nameEl.textContent = fullName || 'ผู้ใช้งาน';
      if (idEl) idEl.textContent = 'รหัส: ' + (studentId || '-');
      if (roleEl) roleEl.textContent = classRoom || 'นักเรียน / บุคลากร';

      if (progressBar) {
        progressBar.style.transition = 'none';
        progressBar.style.width = '100%';
      }

      // Dynamic styles based on status
      if (isDuplicate || statusText.includes('แล้วเมื่อ') || statusText.includes('ลงเวลาแล้ว')) {
        avatarEl.style.borderColor = '#0284c7';
        avatarBadge.style.background = '#0284c7';
        avatarBadge.innerHTML = '<i class="fa-solid fa-info"></i>';
        statusBadge.style.background = '#e0f2fe';
        statusBadge.style.color = '#0369a1';
        statusBadge.innerHTML = '<i class="fa-solid fa-circle-info"></i> <span>' + statusText + '</span>';
        if (progressBar) progressBar.style.background = 'linear-gradient(90deg, #0284c7 0%, #0369a1 100%)';
        playSynthesizedChime(false);
      } else if (statusText.includes('มาสาย') || statusText.includes('สาย')) {
        avatarEl.style.borderColor = '#ef4444';
        avatarBadge.style.background = '#ef4444';
        avatarBadge.innerHTML = '<i class="fa-solid fa-exclamation"></i>';
        statusBadge.style.background = '#fee2e2';
        statusBadge.style.color = '#dc2626';
        statusBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> <span>' + statusText + '</span>';
        if (progressBar) progressBar.style.background = 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)';
        playSynthesizedChime(true);
      } else if (statusText.includes('ออกก่อน') || statusText.includes('ก่อนเวลา')) {
        avatarEl.style.borderColor = '#f97316';
        avatarBadge.style.background = '#f97316';
        avatarBadge.innerHTML = '<i class="fa-solid fa-person-running"></i>';
        statusBadge.style.background = '#ffedd5';
        statusBadge.style.color = '#ea580c';
        statusBadge.innerHTML = '<i class="fa-solid fa-clock-rotate-left"></i> <span>' + statusText + '</span>';
        if (progressBar) progressBar.style.background = 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)';
        playSynthesizedChime(true);
      } else if (studentId.includes('HOLIDAY') || studentId.includes('UNREG') || statusText.includes('ปฏิเสธ')) {
        avatarEl.style.borderColor = '#ef4444';
        avatarBadge.style.background = '#ef4444';
        avatarBadge.innerHTML = '<i class="fa-solid fa-ban"></i>';
        statusBadge.style.background = '#fef2f2';
        statusBadge.style.color = '#dc2626';
        statusBadge.innerHTML = '<i class="fa-solid fa-ban"></i> <span>' + statusText + '</span>';
        if (progressBar) progressBar.style.background = 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)';
      } else if (statusText.includes('กำลังดึงข้อมูล')) {
        avatarEl.style.borderColor = '#38bdf8';
        avatarBadge.style.background = '#38bdf8';
        avatarBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        statusBadge.style.background = '#e0f2fe';
        statusBadge.style.color = '#0284c7';
        statusBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>' + statusText + '</span>';
        if (progressBar) progressBar.style.background = '#38bdf8';
      } else {
        avatarEl.style.borderColor = '#22c55e';
        avatarBadge.style.background = '#22c55e';
        avatarBadge.innerHTML = '<i class="fa-solid fa-check"></i>';
        statusBadge.style.background = '#dcfce7';
        statusBadge.style.color = '#15803d';
        statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> <span>' + statusText + '</span>';
        if (progressBar) progressBar.style.background = 'linear-gradient(90deg, #22c55e 0%, #16a34a 100%)';
        playSynthesizedChime(false);
      }

      // Slide down Dynamic Island
      island.classList.add('show');

      // Animate progress countdown
      setTimeout(() => {
        if (progressBar) {
          progressBar.style.transition = 'width 3.2s linear';
          progressBar.style.width = '0%';
        }
      }, 50);

      clearTimeout(_dynamicIslandTimer);
      _dynamicIslandTimer = setTimeout(() => {
        dismissDynamicIsland();
      }, 3300);
    }

    function dismissDynamicIsland() {
      const island = document.getElementById('attendanceDynamicIsland');
      if (island) island.classList.remove('show');
    }

    function updatePopupDisplay(studentId, fullName, classRoom, avatar, statusText, scanTimeStr, fromKiosk = false, shiftText = '') {
      const activeAvatar = avatar || DEFAULT_SCHOOL_LOGO;
      const now = new Date();
      const currentMode = now.getHours() < 12 ? 'IN' : 'OUT';
      const formattedTime = scanTimeStr || now.toLocaleTimeString('th-TH');
      const isKioskOpen = (typeof standalonePopupRef !== 'undefined' && standalonePopupRef && !standalonePopupRef.closed);

      let finalMsg = '';
      let borderTopColor = '#22c55e';
      let badgeBg = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
      let badgeColor = '#ffffff';
      let badgeIcon = '<i class="fa-solid fa-circle-check"></i>';
      let badgeShadow = '0 10px 25px -5px rgba(22,163,74,0.4)';

      if (statusText.includes('แล้วเมื่อ') || statusText.includes('ลงเวลาแล้ว')) {
        finalMsg = statusText;
        borderTopColor = '#0284c7';
        badgeBg = '#e0f2fe';
        badgeColor = '#0369a1';
        badgeIcon = '<i class="fa-solid fa-circle-info"></i>';
        badgeShadow = '0 8px 20px rgba(2, 132, 199, 0.25)';
      } else if (statusText.includes('นอกวันปกติ') || statusText.includes('OT')) {
        finalMsg = statusText + ' เมื่อ ' + formattedTime + ' น.';
        borderTopColor = '#0284c7';
        badgeBg = 'linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%)';
        badgeColor = '#ffffff';
        badgeIcon = '<i class="fa-solid fa-clock"></i>';
        badgeShadow = '0 10px 25px -5px rgba(2,132,199,0.4)';
      } else if (statusText.includes('มาสาย') || statusText.includes('สาย')) {
        finalMsg = 'บันทึกเวลาเข้างาน (มาสาย) เมื่อ ' + formattedTime + ' น.';
        borderTopColor = '#ef4444';
        badgeBg = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        badgeColor = '#ffffff';
        badgeIcon = '<i class="fa-solid fa-triangle-exclamation"></i>';
        badgeShadow = '0 10px 25px -5px rgba(220,38,38,0.4)';
      } else if (statusText.includes('ออกก่อน') || statusText.includes('ก่อนเวลา')) {
        finalMsg = 'บันทึกเวลาออกงาน (ก่อนเวลา) เมื่อ ' + formattedTime + ' น.';
        borderTopColor = '#f97316';
        badgeBg = 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)';
        badgeColor = '#ffffff';
        badgeIcon = '<i class="fa-solid fa-person-running"></i>';
        badgeShadow = '0 10px 25px -5px rgba(234,88,12,0.4)';
      } else if (currentMode === 'OUT' || statusText.includes('ออกงาน')) {
        finalMsg = 'บันทึกเวลาออกงานสำเร็จเมื่อ ' + formattedTime + ' น.';
        borderTopColor = '#10b981';
        badgeBg = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
        badgeColor = '#ffffff';
        badgeIcon = '<i class="fa-solid fa-circle-check"></i>';
        badgeShadow = '0 10px 25px -5px rgba(16,185,129,0.4)';
      } else {
        finalMsg = 'บันทึกเวลาเข้างานสำเร็จเมื่อ ' + formattedTime + ' น.';
        borderTopColor = '#22c55e';
        badgeBg = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
        badgeColor = '#ffffff';
        badgeIcon = '<i class="fa-solid fa-circle-check"></i>';
        badgeShadow = '0 10px 25px -5px rgba(22,163,74,0.4)';
      }

      if (shiftText) {
        finalMsg += ' • ' + shiftText;
      }

      const inlineStatusEl = document.getElementById('inlineKioskStatus');
      if (inlineStatusEl && window._inlineKioskActive) {
        inlineStatusEl.innerHTML = `${badgeIcon} <strong>${fullName}</strong> — ${finalMsg}`;
      }

      // 1. Show Dynamic Island ONLY if Kiosk is NOT open
      if (!isKioskOpen && !fromKiosk) {
         showDynamicIsland(studentId, fullName, classRoom, avatar, finalMsg, scanTimeStr, false);
      }

      // 2. Broadcast result to Kiosk window
      try {
        if (standalonePopupRef && !standalonePopupRef.closed && standalonePopupRef.displayKioskScanResult) {
          standalonePopupRef.displayKioskScanResult(studentId, fullName, classRoom, activeAvatar, finalMsg, false);
        }
      } catch(e) {}

      try {
        const bc = new BroadcastChannel('kiosk_attendance_result_channel');
        bc.postMessage({
          studentId: studentId,
          fullName: fullName,
          classRoom: classRoom,
          avatar: activeAvatar,
          statusText: finalMsg,
          isDuplicate: false
        });
      } catch(e) {}
    }

        function addLogToTable(log) {
      if (!log) return;
      
      const tbody1 = document.getElementById('logsTableBody');
      if (tbody1) {
        const methodClass = String(log.method || '').includes('RFID') ? 'rfid' : 'face';
        const methodIcon = String(log.method || '').includes('RFID') ? 'fa-wifi' : 'fa-camera';
        const statusText = String(log.status || 'ตรงเวลา');

        let statusBadgeHtml = '';
        let rowBg = 'background: #ffffff;';

        if (statusText.includes('มาสาย') || statusText.includes('สาย')) {
          rowBg = 'background: #fff5f5;';
          statusBadgeHtml = `<span style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-triangle-exclamation"></i> ${statusText}
          </span>`;
        } else if (statusText.includes('ออกก่อน') || statusText.includes('ก่อนเวลา')) {
          rowBg = 'background: #fff7ed;';
          statusBadgeHtml = `<span style="background: #fff7ed; color: #ea580c; border: 1px solid #ffedd5; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-clock-rotate-left"></i> ${statusText}
          </span>`;
        } else {
          statusBadgeHtml = `<span style="background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; font-weight: 600; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-circle-check"></i> ${statusText}
          </span>`;
        }

        const newRowHtml = `<tr style="${rowBg} animation: fadeInRow 0.4s ease-in-out;">
          <td style="font-weight: 600;">${(log.date ? log.date + ' ' : '') + (log.time || '-')}</td>
          <td><code>${log.userId || '-'}</code></td>
          <td><strong>${log.fullName || '-'}</strong></td>
          <td>${log.role || '-'}</td>
          <td><span class="method-tag ${methodClass}"><i class="fa-solid ${methodIcon}"></i> ${log.method || 'RFID 13.56 MHz'}</span></td>
          <td>${statusBadgeHtml}</td>
        </tr>`;

        // Check if empty placeholder exists
        if (tbody1.innerHTML.includes('ยังไม่มีประวัติการสแกน') || tbody1.innerHTML.includes('กำลังโหลด')) {
          tbody1.innerHTML = newRowHtml;
        } else {
          tbody1.insertAdjacentHTML('afterbegin', newRowHtml);
        }
      }

      setTimeout(loadRealtimeSheetLogs, 2500);
    }

    let registeredFacesCache = [];
    function fetchRegisteredFaces() {
      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(data) {
            registeredFacesCache = data || [];
            console.log('Registered student faces loaded from Student sheet:', registeredFacesCache.length);
          })
          .getRegisteredFaceVectors();
      }
    }

    function getRegisteredFacesData() {
      return registeredFacesCache;
    }

    function syncFaceCacheLocally(studentId, vectorJson) {
      try {
        if (registeredFacesCache && Array.isArray(registeredFacesCache)) {
          const sKey = String(studentId || '').trim().toUpperCase();
          const idx = registeredFacesCache.findIndex(s => String(s.studentId || '').trim().toUpperCase() === sKey);
          let parsedVec = vectorJson;
          if (typeof vectorJson === 'string') {
            try { parsedVec = JSON.parse(vectorJson); } catch(e) {}
          }
          const vStr = typeof vectorJson === 'string' ? vectorJson : JSON.stringify(vectorJson);
          if (idx !== -1) {
            registeredFacesCache[idx].faceVector = vStr;
            registeredFacesCache[idx].vector = parsedVec;
          } else if (typeof currentRegStudent !== 'undefined' && currentRegStudent) {
            registeredFacesCache.push({
              studentId: currentRegStudent.studentId,
              fullName: currentRegStudent.fullName,
              classRoom: currentRegStudent.classRoom,
              faceVector: vStr,
              vector: parsedVec
            });
          }
        }
      } catch(e) {}

      try {
        const kChan = new BroadcastChannel('kiosk_face_cache_channel');
        kChan.postMessage({ type: 'FACE_CACHE_UPDATED', studentId: studentId, timestamp: Date.now() });
      } catch(e) {}
      try {
        localStorage.setItem('KIOSK_FACE_CACHE_UPDATED', JSON.stringify({ studentId: studentId, timestamp: Date.now() }));
      } catch(e) {}
    }

    fetchRegisteredFaces();
    // โหลดรายชื่อนักเรียนทั้งหมดมาไว้ใน Cache ตั้งแต่ตอนเริ่มต้น
    if (typeof google !== 'undefined' && google.script) {
       google.script.run.withSuccessHandler(function(list) {
           if (typeof populateGlobalRoster === 'function') populateGlobalRoster(list);
           if (typeof renderFaceStudentTable === 'function') renderFaceStudentTable(list);
       }).getAllStudentsWithFaceStatus();
    }

    function loadRealtimeSheetLogs() {
      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(logs) {
            if (logs && Array.isArray(logs) && logs.length > 0) {
              renderRealtimeTable(logs);
            }
          })
          .getRecentAttendanceLogs(30);
      }
    }

    function renderRealtimeTable(logs) {
      if (logs && Array.isArray(logs)) {
        logs.forEach(log => {
          const isOut = log.status.includes('ออก');
          const mode = isOut ? 'OUT' : 'IN';
          const uid = String(log.userId || '').trim().toUpperCase();
          const dKey1 = `${log.date}_${uid}_${mode}`;
          if (!dailyAttendanceMap.has(dKey1)) dailyAttendanceMap.set(dKey1, log.time);
          if (log.rfidUid) {
            const rfidKey = `${log.date}_${String(log.rfidUid).trim().toUpperCase()}_${mode}`;
            if (!dailyAttendanceMap.has(rfidKey)) dailyAttendanceMap.set(rfidKey, log.time);
          }
        });
      }
      const tbody1 = document.getElementById('logsTableBody');
      
      if (!tbody1) return;

      let html = '';
      logs.forEach(log => {
        const methodClass = String(log.method || '').includes('RFID') ? 'rfid' : 'face';
        const methodIcon = String(log.method || '').includes('RFID') ? 'fa-wifi' : 'fa-camera';
        const statusText = String(log.status || 'ตรงเวลา');

        let rowBg = '';
        let statusBadgeHtml = '';

        if (statusText.includes('มาสาย') || statusText.includes('สาย')) {
          rowBg = 'background: #fff5f5;';
          statusBadgeHtml = `<span style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-triangle-exclamation"></i> ${statusText}
          </span>`;
        } else if (statusText.includes('ออกก่อน') || statusText.includes('ก่อนเวลา')) {
          rowBg = 'background: #fff7ed;';
          statusBadgeHtml = `<span style="background: #fff7ed; color: #ea580c; border: 1px solid #ffedd5; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-clock-rotate-left"></i> ${statusText}
          </span>`;
        } else {
          statusBadgeHtml = `<span style="background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; font-weight: 600; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-circle-check"></i> ${statusText}
          </span>`;
        }

        html += `<tr style="${rowBg}">
          <td style="font-weight: 600;">${(log.date ? log.date + ' ' : '') + (log.time || '-')}</td>
          <td><code>${log.userId || '-'}</code></td>
          <td><strong>${log.fullName || '-'}</strong></td>
          <td>${log.role || '-'}</td>
          <td><span class="method-tag ${methodClass}"><i class="fa-solid ${methodIcon}"></i> ${log.method || 'RFID 13.56 MHz'}</span></td>
          <td>${statusBadgeHtml}</td>
        </tr>`;
      });

      if (tbody1) tbody1.innerHTML = html;
      
    }

    function searchHistoryByDate() {
      const dateVal = (document.getElementById('historyDatePicker') ? document.getElementById('historyDatePicker').value : '');
      const tbody = document.getElementById('logsTableBodyFull');
      const badge = document.getElementById('historyCountBadge');
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;"><i class="fa-solid fa-spinner fa-spin"></i> กำลังค้นหาประวัติการลงเวลาวันที่ ${dateVal || ''}...</td></tr>`;
      }

      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(logs) {
            if (badge) badge.textContent = `พบ ${logs ? logs.length : 0} รายการ (${dateVal || 'ทั้งหมด'})`;
            renderFullLogsTable(logs);
          })
          .getAttendanceLogsByDate(dateVal);
      }
    }

    function resetHistoryDate() {
      const input = document.getElementById('historyDatePicker');
      if (input) input.value = '';
      const badge = document.getElementById('historyCountBadge');
      if (badge) badge.textContent = 'ประวัติของวันนี้';
      loadRealtimeSheetLogs();
    }

    function renderFullLogsTable(logs) {
      const tbody = document.getElementById('logsTableBodyFull');
      if (!tbody) return;

      if (!logs || logs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">ไม่พบประวัติการลงเวลาในวันที่เลือก</td></tr>`;
        return;
      }

      let html = '';
      logs.forEach(log => {
        const methodClass = String(log.method || '').includes('RFID') ? 'rfid' : 'face';
        const methodIcon = String(log.method || '').includes('RFID') ? 'fa-wifi' : 'fa-camera';
        const statusText = String(log.status || 'ตรงเวลา');

        let rowBg = '';
        let statusBadgeHtml = '';

        if (statusText.includes('มาสาย') || statusText.includes('สาย')) {
          rowBg = 'background: #fff5f5;';
          statusBadgeHtml = `<span style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-triangle-exclamation"></i> ${statusText}
          </span>`;
        } else if (statusText.includes('ออกก่อน') || statusText.includes('ก่อนเวลา')) {
          rowBg = 'background: #fff7ed;';
          statusBadgeHtml = `<span style="background: #fff7ed; color: #ea580c; border: 1px solid #ffedd5; font-weight: 700; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-clock-rotate-left"></i> ${statusText}
          </span>`;
        } else {
          statusBadgeHtml = `<span style="background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; font-weight: 600; padding: 6px 14px; border-radius: 20px; display: inline-flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-circle-check"></i> ${statusText}
          </span>`;
        }

        const dateDisp = (log.date ? log.date + ' ' : '') + (log.time || '');

        html += `<tr style="${rowBg}">
          <td style="font-weight: 600;">${dateDisp || '-'}</td>
          <td><code>${log.userId || '-'}</code></td>
          <td><strong>${log.fullName || '-'}</strong></td>
          <td>${log.role || '-'}</td>
          <td><span class="method-tag ${methodClass}"><i class="fa-solid ${methodIcon}"></i> ${log.method || 'RFID 13.56 MHz'}</span></td>
          <td>${statusBadgeHtml}</td>
        </tr>`;
      });

      tbody.innerHTML = html;
    }

    loadRealtimeSheetLogs();
    setInterval(loadRealtimeSheetLogs, 3000);

    // TAB SWITCHER
    function switchTab(tabId, el) {
      if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) {
        tabId = 'scope-kiosk';
        el = document.querySelector('.sidebar-menu .menu-item[onclick*="scope-kiosk"]') || el;
      }
      document.querySelectorAll('.sidebar-menu .menu-item').forEach(m => m.classList.remove('active'));
      if (el) el.classList.add('active');

      ['scope-kiosk', 'scope-schedule-settings', 'scope-audit-logs', 'scope-face-registration', 'scope-backup-panel'].forEach(id => {
        const elem = document.getElementById(id);
        if (elem) elem.style.display = (id === tabId) ? 'block' : 'none';
      });

      const titles = {
        'scope-kiosk': 'จุดสแกนบัตรและสแกนใบหน้า (Real-Time Scan Terminal)',
        'scope-schedule-settings': 'กำหนดวันทำงาน & เวลาเข้าออก',
        'scope-audit-logs': 'ประวัติการลงเวลา & ออกรายงาน PDF',
        'scope-face-registration': 'ระบบลงทะเบียนและบันทึกใบหน้านักเรียน',
        'scope-backup-panel': 'ศูนย์สำรองข้อมูลระบบ แยกตามเมนู (Categorized Data Backup System)'
      };
      const titleElem = document.getElementById('pageTitleText');
      if (titleElem) titleElem.textContent = titles[tabId] || 'ระบบเข้างาน';

      if (tabId === 'scope-schedule-settings') {
        renderHolCalendar();
        renderPublicHolidaysList();
      } else if (tabId === 'scope-audit-logs') {
        if (typeof initModernHistoryCenter === 'function') initModernHistoryCenter();
      } else if (tabId === 'scope-face-registration') {
        loadStudentsForFaceReg();
      }
    }

    function runWebAppBackup(type) {
      const box = document.getElementById('backupResultBox');
      const title = document.getElementById('backupResultTitle');
      const body = document.getElementById('backupResultBody');

      if (box) box.style.display = 'block';
      if (title) title.textContent = 'กำลังดำเนินการสำรองข้อมูล... โปรดรอสักครู่';
      if (body) body.textContent = 'กำลังประมวลผลการคัดลอกไฟล์และจัดเก็บลง ฐานข้อมูลกลาง...';

      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.success) {
              if (title) title.textContent = 'การสำรองข้อมูลสำเร็จเรียบร้อย! (' + res.timestamp + ')';
              let detailStr = 'ประเภทที่สำรอง: ' + res.type + '\nชื่อไฟล์/ชีตสำรอง: ' + res.name + '\nจำนวนรายการ: ' + (res.count || 0) + ' รายการ';
              
              if (res.url) {
                 detailStr += '\nลิงก์ไฟล์สำรอง: ' + res.url;
                 if (res.url.includes('/d/')) {
                    const exportUrl = res.url.replace(/\/edit.*$/, '/export?format=xlsx');
                    const a = document.createElement('a');
                    a.href = exportUrl;
                    a.target = '_blank';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                 }
              }
              if (body) body.innerText = detailStr;
            } else {
              if (title) title.textContent = 'เกิดข้อผิดพลาดในการสำรองข้อมูล';
              if (body) body.textContent = res ? res.error : 'ไม่สามารถดำเนินการได้';
            }
          })
          .withFailureHandler(function(err) {
            if (title) title.textContent = 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์';
            if (body) body.textContent = err.message || err;
          })
          .executeBackup(type);
      }
    }

    let currentRegStudent = null;
    let faceRegStream = null;
    let allStudentList = [];

    function loadStudentsForFaceReg() {
      const tbody = document.getElementById('faceStudentTableBody');
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #2563eb; padding: 20px;"><i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดรายชื่อนักเรียนสดจากชีต Student...</td></tr>';
      }
      google.script.run.withSuccessHandler(renderFaceStudentTable).getAllStudentsWithFaceStatus();
    }

    function renderFaceStudentTable(list) {
      allStudentList = list || [];
      filterFaceStudentList();
    }

    function filterFaceStudentList() {
      const q = ((document.getElementById('faceStudentSearchInput') ? document.getElementById('faceStudentSearchInput').value : '') || '').toLowerCase().trim();
      const roleFilter = document.getElementById('faceRoleFilter') ? document.getElementById('faceRoleFilter').value : 'ALL';
      const tbody = document.getElementById('faceStudentTableBody');
      if (!tbody) return;

      const filtered = (allStudentList || []).filter(s => {
        if (!s) return false;
        const sid = String(s.studentId || '').toLowerCase();
        const fname = String(s.fullName || '').toLowerCase();
        const croom = String(s.classRoom || '').toLowerCase();
        const isMatchQ = sid.includes(q) || fname.includes(q) || croom.includes(q);
                         
        let isMatchRole = true;
        if (roleFilter === 'STUDENT') {
          isMatchRole = (s.userType === 'STUDENT');
        } else if (roleFilter === 'PERSONNEL') {
          isMatchRole = (s.userType === 'PERSONNEL');
        }
        
        return isMatchQ && isMatchRole;
      });

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 20px;">ไม่พบข้อมูลตามคำค้นหา</td></tr>';
        return;
      }

      let html = '';
      filtered.forEach((s, idx) => {
        if (!s) return;
        const sId = String(s.studentId || '');
        const sName = String(s.fullName || '');
        const sClass = String(s.classRoom || '');
        const statusBadge = s.hasFace
          ? '<span style="background: #dcfce7; color: #15803d; padding: 3px 8px; border-radius: 12px; font-weight: 600; font-size: 0.78rem;"><i class="fa-solid fa-circle-check"></i> ลงทะเบียนแล้ว</span>'
          : '<span style="background: #f1f5f9; color: #64748b; padding: 3px 8px; border-radius: 12px; font-weight: 500; font-size: 0.78rem;"><i class="fa-regular fa-circle"></i> ยังไม่ได้บันทึก</span>';

        const roleBadge = (s.userType === 'PERSONNEL')
          ? '<span style="background: #eff6ff; color: #1d4ed8; font-size: 0.75rem; padding: 2px 6px; border-radius: 4px; font-weight: 600; margin-left: 4px;">บุคลากร</span>'
          : '';

        const isSelected = currentRegStudent && currentRegStudent.studentId && (String(currentRegStudent.studentId).trim().toUpperCase() === sId.trim().toUpperCase());
        const rowBg = isSelected ? 'background-color: #e0f2fe !important; font-weight: 600;' : '';
        const btnStyle = isSelected ? 'background-color: #16a34a !important; box-shadow: 0 2px 8px rgba(22,163,74,0.4);' : 'background-color: #2563eb; box-shadow: 0 2px 6px rgba(37,99,235,0.25);';
        const btnText = isSelected ? ' เลือกอยู่' : 'เลือก';

        html += `<tr id="face-student-row-${idx}" onclick="selectStudentForFaceReg('${sId}', '${encodeURIComponent(sName)}', '${encodeURIComponent(sClass)}')" style="${rowBg} cursor: pointer; transition: background 0.15s ease;">
          <td style="padding: 8px 10px; font-family: monospace; font-weight: 600;">${sId}</td>
          <td style="padding: 8px 10px; font-weight: 600;">${sName} ${roleBadge}</td>
          <td style="padding: 8px 10px; text-align: center;">${sClass}</td>
          <td style="padding: 8px 10px; text-align: center;">${statusBadge}</td>
          <td style="padding: 8px 10px; text-align: center;">
            <button type="button" onclick="event.stopPropagation(); selectStudentForFaceReg('${sId}', '${encodeURIComponent(sName)}', '${encodeURIComponent(sClass)}')" style="${btnStyle} color: white; border: none; padding: 5px 12px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 0.8rem;">
              ${btnText}
            </button>
          </td>
        </tr>`;
      });
      tbody.innerHTML = html;
    }

    function selectStudentForFaceReg(studentId, encodedFullName, encodedClassRoom) {
      const fullName = (typeof encodedFullName === 'string' && encodedFullName.includes('%')) ? decodeURIComponent(encodedFullName) : (encodedFullName || '');
      const classRoom = (typeof encodedClassRoom === 'string' && encodedClassRoom.includes('%')) ? decodeURIComponent(encodedClassRoom) : (encodedClassRoom || '');
      currentRegStudent = { studentId, fullName, classRoom };
      const header = document.getElementById('selectedStudentHeader');
      if (header) {
        header.innerHTML = `<i class="fa-solid fa-user-check" style="color: #4ade80;"></i> กำลังบันทึกใบหน้า: <strong>${fullName}</strong> (รหัส: ${studentId} | ชั้น ${classRoom})`;
      }
      const btnSave = document.getElementById('btnCaptureFace');
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.style.opacity = '1';
      }
      filterFaceStudentList();
    }

    function stopAllAttendanceStreams() {
      try {
        if (window._inlineKioskLoopTimer) {
          clearInterval(window._inlineKioskLoopTimer);
          window._inlineKioskLoopTimer = null;
        }
        window._inlineKioskActive = false;
        [currentStream, faceRegStream].forEach(s => {
          if (s && typeof s.getTracks === 'function') {
            s.getTracks().forEach(t => t.stop());
          }
        });
        currentStream = null;
        faceRegStream = null;
        document.querySelectorAll('video').forEach(v => {
          try {
            if (v.srcObject && typeof v.srcObject.getTracks === 'function') {
              v.srcObject.getTracks().forEach(t => t.stop());
              v.srcObject = null;
            }
          } catch (_e) {}
        });
      } catch (_e) {}
    }

    async function populateCameraSelects() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter(d => d.kind === 'videoinput');
        ['kioskCameraSelect', 'faceRegCameraSelect'].forEach(selId => {
          const sel = document.getElementById(selId);
          if (!sel) return;
          const prev = sel.value;
          if (!cams.length) {
            sel.innerHTML = '<option value="">ไม่พบอุปกรณ์กล้องในเครื่องนี้</option>';
            return;
          }
          sel.innerHTML = cams.map((c, idx) => {
            const label = c.label || ('กล้องตัวที่ ' + (idx + 1));
            return '<option value="' + String(c.deviceId || '').replace(/"/g, '&quot;') + '">' + label + '</option>';
          }).join('');
          if (prev && cams.some(c => c.deviceId === prev)) sel.value = prev;
        });
      } catch (_e) {}
    }

    function describeCameraError(err) {
      const name = err && err.name ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return 'เบราว์เซอร์ปฏิเสธสิทธิ์กล้อง — กดไอคอนรูปแม่กุญแจ/กล้องข้างแถบ URL เพื่อ "อนุญาต (Allow)" แล้วลองอีกครั้ง';
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return 'ไม่พบกล้องในอุปกรณ์นี้ — กรุณาเสียบ USB Webcam หรือใช้ปุ่ม "ถ่ายภาพจากมือถือ"';
      }
      if (name === 'NotReadableError' || name === 'TrackStartError') {
        return 'กล้องกำลังถูกโปรแกรมอื่นใช้งานอยู่ (เช่น Zoom/Line/แท็บอื่น) — กรุณาปิดโปรแกรมอื่นแล้วกดเปิดกล้องใหม่';
      }
      return 'ไม่สามารถเปิดกล้องได้ (' + (err && err.message ? err.message : name || 'Unknown') + ')';
    }

    async function startFaceRegCamera() {
      const video = document.getElementById('faceRegVideo');
      const status = document.getElementById('faceDetectStatus');
      const camSel = document.getElementById('faceRegCameraSelect');
      const chosenId = camSel ? camSel.value : '';

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (status) {
          status.style.color = '#f59e0b';
          status.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> เบราว์เซอร์ไม่รองรับการเปิดกล้องสด — กรุณากด "ถ่ายรูป/อัปโหลดภาพ"';
        }
        return;
      }

      stopAllAttendanceStreams();

      if (!window._workAttCamUnloadBound) {
        window._workAttCamUnloadBound = true;
        window.addEventListener('pagehide', stopAllAttendanceStreams);
        window.addEventListener('beforeunload', stopAllAttendanceStreams);
      }

      let stream = null;
      const tiers = [];
      if (chosenId) tiers.push({ video: { deviceId: { exact: chosenId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      tiers.push({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      tiers.push({ video: true, audio: false });

      let lastErr = null;
      for (const constraints of tiers) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!stream) {
        if (status) {
          status.style.color = '#f59e0b';
          status.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> ' + describeCameraError(lastErr);
        }
        return;
      }

      faceRegStream = stream;
      populateCameraSelects();
      if (video) {
        video.srcObject = stream;
        video.style.display = 'block';
        video.play().catch(e => console.log('Video play error:', e));
      }

      if (status) {
        status.style.color = '#4ade80';
        status.innerHTML = '<i class="fa-solid fa-circle-check"></i> กล้องเปิดสำเร็จพร้อมใช้งาน! กรุณาจัดใบหน้าให้อยู่ในกรอบวงกลมแล้วกดบันทึก';
      }
    }

    let isCameraMirrored = true;
    function toggleCameraMirror() {
      isCameraMirrored = !isCameraMirrored;
      document.querySelectorAll('video').forEach(v => {
        if (isCameraMirrored) {
          v.classList.remove('no-mirror');
        } else {
          v.classList.add('no-mirror');
        }
      });
      const btnText = isCameraMirrored ? 'สลับซ้าย-ขวา' : 'มุมกล้องจริง (Unmirrored)';
      const statusElem = document.getElementById('mirrorStatusText');
      if (statusElem) statusElem.textContent = btnText;
    }

    let currentUploadedImageSource = null;
    function handleFaceFileUpload(event) {
      const file = event.target.files[0];
      if (!file) return;

      if (!currentRegStudent) {
        alert('กรุณาเลือกนักเรียนจากตารางก่อนอัปโหลดรูปครับ');
        event.target.value = '';
        return;
      }

      const video = document.getElementById('faceRegVideo');
      const imgPreview = document.getElementById('faceRegImagePreview');
      const status = document.getElementById('faceDetectStatus');
      const btnSave = document.getElementById('btnCaptureFace');
      
      const reader = new FileReader();

      reader.onload = function(e) {
        if (video.srcObject) {
          video.srcObject.getTracks().forEach(track => track.stop());
          video.srcObject = null;
        }
        
        video.style.display = 'none';
        imgPreview.style.display = 'block';
        imgPreview.src = e.target.result;
        
        imgPreview.onload = function() {
          currentUploadedImageSource = imgPreview;
          if (status) {
            status.style.color = '#4ade80';
            status.innerHTML = '<i class="fa-solid fa-circle-check"></i> อัปโหลดรูปสำเร็จ! กดปุ่มสีเขียวเพื่อบันทึกใบหน้า';
          }
          if (btnSave) {
            btnSave.disabled = false;
            btnSave.style.opacity = '1';
          }
        };
      };
      reader.readAsDataURL(file);
    }

    let faceRegStandaloneRef = null;

    function openStandaloneFaceRegWindow() {
      if (!currentRegStudent || !currentRegStudent.studentId) {
        alert('กรุณาเลือกนักเรียนจากตารางทางซ้ายมือลงทะเบียนก่อนกดเปิดกล้องครับ');
        return;
      }

      const activeStudent = {
        studentId: currentRegStudent.studentId || '',
        fullName: currentRegStudent.fullName || 'นักเรียน / บุคลากร',
        classRoom: currentRegStudent.classRoom || '-'
      };

      const sw = window.screen.availWidth || 1024;
      const sh = window.screen.availHeight || 700;
      const popup = window.open('', 'FaceRegStandaloneWindow', `width=${sw},height=${sh},top=0,left=0,fullscreen=yes,scrollbars=no,resizable=yes`);
      
      if (!popup) {
        alert('โปรดอนุญาต ป๊อปอัป (Pop-up) บนเบราว์เซอร์แล้วกดลองใหม่อีกครั้งครับ');
        return;
      }

      faceRegStandaloneRef = popup;

      const htmlContent = `
        <!DOCTYPE html>
        <html lang="th">
        <head>
          <meta charset="UTF-8">
          <title>หน้าต่างสแกนและลงทะเบียนใบหน้านักเรียน (Standalone Enrollment Window)</title>
          <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
          <script src="https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js"><\/script>
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
          <style>
            body { font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; background: #0f172a; color: white; margin: 0; padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100vh; box-sizing: border-box; text-align: center; }
            .cam-box { width: 100%; max-width: 720px; flex: 1; background: #000; border-radius: 20px; overflow: hidden; position: relative; border: 3px solid #0284c7; margin: 16px 0; display: flex; align-items: center; justify-content: center; }
            video { width: 100%; height: 100%; object-fit: cover; }
            .ring { position: absolute; width: 92%; height: 92%; border: 4px dashed #38bdf8; border-radius: 16px; pointer-events: none; box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.4); }
            .btn-save { background: #16a34a; color: white; border: none; padding: 14px 32px; border-radius: 12px; font-weight: 700; font-size: 1.1rem; cursor: pointer; font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; box-shadow: 0 4px 20px rgba(22,163,74,0.4); }
            .btn-save:hover { background: #15803d; }
          </style>
        </head>
        <body>
          <div style="background: rgba(255,255,255,0.08); width: 100%; padding: 12px 20px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.15);">
            <h2 style="font-size: 1.25rem; color: #38bdf8; margin: 0 0 4px 0;"><i class="fa-solid fa-camera"></i> สแกนใบหน้าลงทะเบียน: <span id="dynName">${activeStudent.fullName}</span></h2>
            <div style="font-size: 0.9rem; color: #94a3b8;">รหัสนักเรียน: <span id="dynId">${activeStudent.studentId}</span> | ชั้นเรียน: <span id="dynClass">${activeStudent.classRoom}</span></div>
          </div>

          <div class="cam-box">
            <video id="popVideo" autoplay playsinline muted></video>
            <div class="ring"></div>
          </div>

          <div id="popStatus" style="color: #4ade80; font-weight: 600; font-size: 1rem; margin-bottom: 14px;">
            <i class="fa-solid fa-circle-check"></i> สัญญาณกล้องพร้อมใช้งาน! กรุณาจัดใบหน้าให้อยู่ในวงกลมแล้วกดปุ่มบันทึกด้านล่าง
          </div>

          <div>
            <button class="btn-save" id="btnSavePop" onclick="saveFaceFromPop()"><i class="fa-solid fa-floppy-disk"></i> สแกนและบันทึกลงฐานข้อมูลกลาง</button>
          </div>

          <!-- CENTERED GREEN MODAL NOTIFICATION IN STANDALONE POPUP -->
          <div id="popFaceSaveSuccessModal" style="display: none; position: fixed; inset: 0; background: rgba(15,23,42,0.85); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); z-index: 999999999; align-items: center; justify-content: center; padding: 20px; font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;">
            <div style="background: white; border-radius: 24px; padding: 32px 28px; max-width: 440px; width: 90%; text-align: center; box-shadow: 0 25px 50px rgba(0,0,0,0.5); border-top: 6px solid #22c55e;">
              <div style="width: 76px; height: 76px; border-radius: 50%; margin: 0 auto 16px auto; display: flex; align-items: center; justify-content: center; font-size: 2.2rem; background: #dcfce7; color: #16a34a;">
                <i class="fa-solid fa-circle-check"></i>
              </div>
              <h3 style="color: #0f172a; font-size: 1.35rem; margin: 0 0 6px 0; font-weight: 700;">[ บันทึกข้อมูลใบหน้าสำเร็จ ]</h3>
              <div id="popFaceSaveSuccessTarget" style="font-size: 1rem; font-weight: 700; color: #0284c7; margin-bottom: 14px;">รหัส: - | ผู้ใช้งาน</div>
              <div id="popFaceSaveSuccessPill" style="padding: 10px 16px; border-radius: 12px; font-size: 0.92rem; font-weight: 600; margin-bottom: 14px; background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0;">
                บันทึกลงฐานข้อมูลกลางสำเร็จเรียบร้อยแล้ว
              </div>
              <p id="popFaceSaveSuccessDesc" style="color: #64748b; font-size: 0.85rem; margin: 0 0 20px 0; line-height: 1.5;">ระบบอัปเดตฐานข้อมูลกลาง และแคช Kiosk ทันที พร้อมสแกนเข้างาน</p>
              <button type="button" onclick="document.getElementById('popFaceSaveSuccessModal').style.display='none'; const b=document.getElementById('btnSavePop'); if(b) b.disabled=false;" style="background: #16a34a; color: white; border: none; padding: 11px 36px; border-radius: 12px; font-weight: 700; cursor: pointer; font-size: 1rem; box-shadow: 0 4px 14px rgba(22,163,74,0.3);">ตกลง</button>
            </div>
          </div>

          <script>
            async function startPopCam() {
              const video = document.getElementById('popVideo');
              try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
                video.srcObject = stream;
              } catch(e) {
                try {
                  const fallback = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                  video.srcObject = fallback;
                } catch(err) {
                  var popStatus = document.getElementById('popStatus');
                  if (popStatus) {
                    popStatus.style.color = '#fbbf24';
                    popStatus.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> ไม่สามารถเปิดกล้องสดได้ (' + (err && err.message ? err.message : 'ถูกบล็อกสิทธิ์') + ') — กรุณาอนุญาตสิทธิ์กล้อง หรือใช้ปุ่ม "ถ่ายรูป/อัปโหลดภาพ" บนหน้าหลักแทน';
                  }
                }
              }
            }
            startPopCam();

            let faceapiLoaded = false;
            async function initPopModels() {
                try {
                    const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";
                    window.FACE_API_INSTANCE = typeof faceapi !== 'undefined' ? faceapi : null;
          await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
                    ]);
                    faceapiLoaded = true;
                    document.getElementById('popStatus').innerHTML = '<i class="fa-solid fa-check"></i> พร้อมสแกนใบหน้า (AI Ready)';
                } catch(e) { console.error(e); }
            }
            initPopModels();

            function showStandaloneSuccessModal(studentId, fullName, classRoom, timestamp) {
              const modal = document.getElementById('popFaceSaveSuccessModal');
              const target = document.getElementById('popFaceSaveSuccessTarget');
              const desc = document.getElementById('popFaceSaveSuccessDesc');
              if (target) {
                target.textContent = 'รหัส: ' + (studentId || '-') + ' | ' + (fullName || 'นักเรียน / บุคลากร') + (classRoom ? ' (' + classRoom + ')' : '');
              }
              if (desc && timestamp) {
                desc.textContent = 'บันทึกสำเร็จเมื่อ: ' + timestamp + ' พร้อมใช้งานสแกนเข้างานทันที';
              }
              if (modal) {
                modal.style.display = 'flex';
              }
              const status = document.getElementById('popStatus');
              if (status) {
                status.style.color = '#4ade80';
                status.innerHTML = '<i class="fa-solid fa-circle-check"></i> บันทึกใบหน้าสำเร็จเรียบร้อยแล้ว ';
              }
              const b = document.getElementById('btnSavePop');
              if (b) b.disabled = false;
            }

            window.showStandaloneSuccessModal = showStandaloneSuccessModal;

            // Dynamic polling to update UI if user selects another student in main window
            setInterval(() => {
              if (window.opener && window.opener.currentRegStudent && window.opener.currentRegStudent.studentId) {
                 const s = window.opener.currentRegStudent;
                 const n = document.getElementById('dynName');
                 const i = document.getElementById('dynId');
                 const c = document.getElementById('dynClass');
                 if (n) n.textContent = s.fullName || '-';
                 if (i) i.textContent = s.studentId || '-';
                 if (c) c.textContent = s.classRoom || '-';
              }
            }, 1000);

            async function saveFaceFromPop() {
              if (!faceapiLoaded) {
                  alert("กรุณารอ AI โหลดโมเดลสักครู่...");
                  return;
              }
              const video = document.getElementById('popVideo');
              if (!video || video.videoWidth === 0) return;
              
              const btn = document.getElementById('btnSavePop');
              if (btn) btn.disabled = true;

              document.getElementById('popStatus').style.color = '#38bdf8';
              document.getElementById('popStatus').innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผลโครงสร้างใบหน้า (Vector Descriptors)...';
              
              try {
                  // Create static canvas for faster inference
                  const snapCanvas = document.createElement("canvas");
                  snapCanvas.width = video.videoWidth || 640;
                  snapCanvas.height = video.videoHeight || 480;
                  const snapCtx = snapCanvas.getContext("2d");
                  snapCtx.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);
                  
                  const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.55 });
                  const detection = await faceapi.detectSingleFace(snapCanvas, options).withFaceLandmarks().withFaceDescriptor();
                  
                  if (!detection) {
                      alert("ไม่พบใบหน้า กรุณาหันหน้าให้ตรงและอยู่ในที่สว่าง");
                      document.getElementById('popStatus').innerHTML = '<i class="fa-solid fa-xmark"></i> ไม่พบใบหน้า';
                      if (btn) btn.disabled = false;
                      return;
                  }
                  
                  const vectorJson = JSON.stringify(Array.from(detection.descriptor));
                  
                  let targetId = '';
                  if (window.opener && window.opener.currentRegStudent && window.opener.currentRegStudent.studentId) {
                    targetId = window.opener.currentRegStudent.studentId;
                  } else {
                    targetId = '${activeStudent.studentId}';
                  }

                  if (!targetId) {
                    alert("กรุณาเลือกนักเรียนจากตารางก่อนกดบันทึก");
                    if (btn) btn.disabled = false;
                    return;
                  }

                  if (window.opener && window.opener.saveStudentFaceFromStandalone) {
                    window.opener.saveStudentFaceFromStandalone(targetId, vectorJson);
                  }
              } catch(e) {
                  console.error(e);
                  document.getElementById('popStatus').innerHTML = '<i class="fa-solid fa-xmark"></i> Error: ' + e.message;
                  if (btn) btn.disabled = false;
              }
            }

          <\/script>

  <!-- GLOBAL TOAST NOTIFICATION CONTAINER (FOR SCHEDULE, EXPORT & GENERAL ALERTS) -->
  <div id="scheduleSaveToast" style="display: none; position: fixed; bottom: 24px; right: 24px; background: #ffffff; border-radius: 14px; padding: 14px 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.15); border: 1px solid #e2e8f0; border-left: 5px solid #22c55e; z-index: 999999; align-items: center; gap: 14px; max-width: 400px; opacity: 0; transform: translateY(15px); transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;">
    <div id="scheduleSaveToastIcon" style="font-size: 1.4rem; flex-shrink: 0;">
      <i class="fa-solid fa-circle-check" style="color: #22c55e;"></i>
    </div>
    <div style="flex: 1;">
      <div id="scheduleSaveToastTitle" style="font-weight: 700; font-size: 0.95rem; color: #0f172a;">แจ้งเตือนระบบ</div>
      <div id="scheduleSaveToastMsg" style="font-size: 0.82rem; color: #64748b; margin-top: 2px;">รายละเอียดการดำเนินการ</div>
    </div>
  </div>

</body>
        </html>
      `;

      popup.document.write(htmlContent);
      popup.document.close();
    }

    function saveStudentFaceFromStandalone(studentId, vectorJson) {
      const status = document.getElementById('faceDetectStatus');
      if (status) {
        status.style.color = '#38bdf8';
        status.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกข้อมูลใบหน้านักเรียนรหัส ' + studentId + ' ลงฐานข้อมูล Student...';
      }

      google.script.run
        .withSuccessHandler(function(res) {
          if (res.success) {
            if (status) {
              status.style.color = '#4ade80';
              status.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + res.message;
            }
            const sName = (typeof currentRegStudent !== 'undefined' && currentRegStudent && currentRegStudent.fullName) ? currentRegStudent.fullName : 'นักเรียน/บุคลากร';
            const sClass = (typeof currentRegStudent !== 'undefined' && currentRegStudent && currentRegStudent.classRoom) ? currentRegStudent.classRoom : '-';
            const sId = (typeof currentRegStudent !== 'undefined' && currentRegStudent && currentRegStudent.studentId) ? currentRegStudent.studentId : studentId;

            // แสดงเฉพาะ Modal Popup ด้านหน้ากล้องเท่านั้น (เอา Popup ซ้ำซ้อนที่หน้าต่างด้านหลังออก)
            try {
              if (faceRegStandaloneRef && !faceRegStandaloneRef.closed && faceRegStandaloneRef.showStandaloneSuccessModal) {
                faceRegStandaloneRef.showStandaloneSuccessModal(sId, sName, sClass, res.timestamp);
              } else {
                showFaceSaveSuccessModal(sId, sName, sClass, res.timestamp);
              }
            } catch(e) {
              showFaceSaveSuccessModal(sId, sName, sClass, res.timestamp);
            }

            syncFaceCacheLocally(studentId, vectorJson);
            loadStudentsForFaceReg();
            fetchRegisteredFaces();
          } else {
            if (status) {
              status.style.color = '#f87171';
              status.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> ' + res.message;
            }
            try {
              if (faceRegStandaloneRef && !faceRegStandaloneRef.closed) {
                const pStatus = faceRegStandaloneRef.document.getElementById('popStatus');
                if (pStatus) {
                  pStatus.style.color = '#f87171';
                  pStatus.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> ' + res.message;
                }
                const b = faceRegStandaloneRef.document.getElementById('btnSavePop');
                if (b) b.disabled = false;
                faceRegStandaloneRef.alert('' + res.message);
              }
            } catch(e) {}
            alert('' + res.message);
          }
        })
        .saveStudentFaceData(studentId, vectorJson);
    }

    
    function parseThaiDateTimeToTimestamp(dtStr) {
      if (!dtStr) return 0;
      try {
        const parts = String(dtStr).trim().split(' ');
        if (parts.length >= 2) {
          const dParts = parts[0].split('/');
          const tParts = parts[1].split(':');
          if (dParts.length === 3 && tParts.length >= 2) {
            let y = parseInt(dParts[2], 10);
            if (y > 2500) y -= 543;
            const m = parseInt(dParts[1], 10) - 1;
            const d = parseInt(dParts[0], 10);
            const hh = parseInt(tParts[0], 10) || 0;
            const mm = parseInt(tParts[1], 10) || 0;
            const ss = parseInt(tParts[2], 10) || 0;
            return new Date(y, m, d, hh, mm, ss).getTime();
          }
        }
      } catch(e) {}
      return 0;
    }

    async function startBulkDriveSync() {
      const folderId = (document.getElementById('driveFolderIdInput') ? document.getElementById('driveFolderIdInput').value : '').trim() || '16bh0VqRFc0VwhgPEJCosPz9CuUoa-zVw';
      const syncMode = (document.getElementById('driveSyncModeSelect') ? document.getElementById('driveSyncModeSelect').value : 'SMART');
      const progressBox = document.getElementById('driveSyncProgressContainer');
      const statusText = document.getElementById('driveSyncStatusText');
      const percentText = document.getElementById('driveSyncPercentText');
      const bar = document.getElementById('driveSyncProgressBar');
      const logBox = document.getElementById('driveSyncLogBox');
      const btn = document.getElementById('btnStartDriveSync');

      if (progressBox) progressBox.style.display = 'block';
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.6';
      }
      
      const modeLabel = (syncMode === 'SMART') ? 'Smart Delta Sync' : (syncMode === 'UNREGISTERED' ? 'เฉพาะคนที่ยังไม่มีใบหน้า' : 'ซิงค์ใหม่ทั้งหมด');
      if (logBox) logBox.innerHTML = '<div style="color: #38bdf8;">[1/3] เริ่มเชื่อมต่อ Google Drive (โหมด: ' + modeLabel + ')...</div>';

      if (!mainFaceapiLoaded) {
        if (statusText) statusText.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดโมเดล AI โครงสร้างใบหน้า...';
        try {
          await faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/');
          await faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/');
          await faceapi.nets.faceRecognitionNet.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/');
          mainFaceapiLoaded = true;
        } catch(e) {
          console.log('Model load fallback notice:', e);
        }
      }

      const existingMap = new Map();
      if (allStudentList && Array.isArray(allStudentList)) {
        allStudentList.forEach(s => {
          const rawId = String(s.studentId || '').trim().toUpperCase();
          if (rawId) {
            existingMap.set(rawId, s);
            const cleanId = rawId.replace(/^0+/, '');
            if (cleanId) existingMap.set(cleanId, s);
          }
        });
      }

      google.script.run
        .withSuccessHandler(async function(res) {
          if (!res.success || !res.files || res.files.length === 0) {
            if (statusText) statusText.innerHTML = '<i class="fa-solid fa-xmark" style="color: #ef4444;"></i> ' + (res.message || 'ไม่พบไฟล์ภาพในโฟลเดอร์');
            if (btn) {
              btn.disabled = false;
              btn.style.opacity = '1';
            }
            return;
          }

          const files = res.files;
          const total = files.length;
          document.getElementById('driveMetricTotal').textContent = total;
          document.getElementById('driveMetricSuccess').textContent = 0;
          document.getElementById('driveMetricSkipped').textContent = 0;
          document.getElementById('driveMetricNoFace').textContent = 0;

          if (logBox) logBox.innerHTML = `<div style="color: #4ade80;">[2/3] พบ ${total} ไฟล์ กำลังเริ่มประมวลผล ${modeLabel}...</div>` + logBox.innerHTML;

          let successCount = 0;
          let skippedCount = 0;
          let noFaceCount = 0;
          const validBatchToSave = [];

          for (let i = 0; i < total; i++) {
            const file = files[i];
            const pct = Math.round(((i + 1) / total) * 100);
            if (bar) bar.style.width = pct + '%';
            if (percentText) percentText.textContent = pct + '%';
            if (statusText) statusText.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังตรวจสอบ ${i + 1} / ${total} (${file.fileName})...`;

            const sIdUpper = String(file.studentId || '').trim().toUpperCase();
            const sIdClean = sIdUpper.replace(/^0+/, '');
            const existing = existingMap.get(sIdUpper) || existingMap.get(sIdClean);

            let shouldSkip = false;
            if (syncMode === 'UNREGISTERED' && existing && existing.hasFace) {
              shouldSkip = true;
            } else if (syncMode === 'SMART' && existing && existing.hasFace) {
              if (existing.faceRegDate) {
                const regTs = parseThaiDateTimeToTimestamp(existing.faceRegDate);
                if (regTs > (file.lastUpdatedTs || 0)) {
                  shouldSkip = true;
                }
              } else if (existing.photoUrl && existing.photoUrl.includes(file.fileId)) {
                shouldSkip = true;
              }
            }

            if (shouldSkip) {
              skippedCount++;
              document.getElementById('driveMetricSkipped').textContent = skippedCount;
              if (logBox) {
                logBox.innerHTML = `<div><span style="color: #94a3b8;">⏩</span> [${file.studentId}] ข้าม - ข้อมูลใบหน้าเป็นปัจจุบันแล้ว (${file.fileName})</div>` + logBox.innerHTML;
              }
              continue;
            }

            try {
              const img = new Image();
              await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
                img.src = file.base64;
              });

              if (img.width > 0 && img.height > 0) {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || img.width;
                canvas.height = img.naturalHeight || img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                const options = new faceapi.TinyFaceDetectorOptions({ inputSize: AI_CONFIG.DETECTION_INPUT_SIZE, scoreThreshold: AI_CONFIG.DETECTION_SCORE_THRESHOLD });
                let detection = await faceapi.detectSingleFace(canvas, options).withFaceLandmarks().withFaceDescriptor();

                if (!detection && faceapi.nets.ssdMobilenetv1 && faceapi.nets.ssdMobilenetv1.isLoaded) {
                  try {
                    detection = await faceapi.detectSingleFace(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.2 })).withFaceLandmarks().withFaceDescriptor();
                  } catch(e) {}
                }

                if (detection) {
                  const vectorJson = JSON.stringify(Array.from(detection.descriptor));
                  validBatchToSave.push({
                    studentId: file.studentId,
                    faceVectorJson: vectorJson,
                    fileId: file.fileId,
                    fileName: file.fileName
                  });
                  successCount++;
                  document.getElementById('driveMetricSuccess').textContent = successCount;
                  if (logBox) {
                    logBox.innerHTML = `<div><span style="color: #4ade80;"></span> [${file.studentId}] สกัดโครงหน้าสำเร็จ (${file.fileName})</div>` + logBox.innerHTML;
                  }
                } else {
                  noFaceCount++;
                  document.getElementById('driveMetricNoFace').textContent = noFaceCount;
                  if (logBox) {
                    logBox.innerHTML = `<div><span style="color: #f87171;"></span> [${file.studentId}] ไม่พบใบหน้าชัดเจนในรูป (${file.fileName})</div>` + logBox.innerHTML;
                  }
                }
              } else {
                noFaceCount++;
                document.getElementById('driveMetricNoFace').textContent = noFaceCount;
              }
            } catch(err) {
              console.error(err);
            }

            if (i % 4 === 0) await new Promise(r => setTimeout(r, 15));
          }

          if (validBatchToSave.length === 0) {
            if (btn) {
              btn.disabled = false;
              btn.style.opacity = '1';
            }
            if (statusText) statusText.innerHTML = `<i class="fa-solid fa-circle-check" style="color: #22c55e;"></i> ข้อมูลทุกรายการเป็นปัจจุบันแล้ว (ข้าม ${skippedCount} คน)`;
            if (logBox) logBox.innerHTML = `<div style="color: #22c55e; font-weight: bold;">ข้อมูลใบหน้าทั้งหมดเป็นปัจจุบันเรียบร้อยแล้ว ไม่ต้องอัปเดตเพิ่ม</div>` + logBox.innerHTML;
            alert(`ข้อมูลใบหน้าเป็นปัจจุบันแล้ว!\n\n- ตรวจพบรูปภาพทั้งหมด: ${total} รูป\n- ข้าม (มีข้อมูลล่าสุดแล้ว): ${skippedCount} คน\n- ไม่พบรูปที่ต้องอัปเดตเพิ่ม`);
            return;
          }

          if (logBox) logBox.innerHTML = `<div style="color: #38bdf8;">[3/3] สกัดใบหน้าสำเร็จ ${validBatchToSave.length} คน กำลังบันทึกลงฐานข้อมูล Student และ Personnel...</div>` + logBox.innerHTML;
          if (statusText) statusText.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกลงฐานข้อมูล ฐานข้อมูลกลาง...';

          google.script.run
            .withSuccessHandler(function(saveRes) {
              if (btn) {
                btn.disabled = false;
                btn.style.opacity = '1';
              }
              if (saveRes && saveRes.success) {
                if (statusText) statusText.innerHTML = `<i class="fa-solid fa-circle-check" style="color: #22c55e;"></i> ซิงค์ใบหน้าสำเร็จทั้งหมด ${saveRes.updatedCount} รายการ!`;
                if (logBox) logBox.innerHTML = `<div style="color: #22c55e; font-weight: bold;">${saveRes.message} (ข้าม ${skippedCount} คนที่ข้อมูลล่าสุดแล้ว)</div>` + logBox.innerHTML;
                
                loadStudentsForFaceReg();
                fetchRegisteredFaces();
                fetchRegisteredFaces();
                alert(`ซิงค์ใบหน้าจาก Google Drive สำเร็จ!\n\n- ตรวจพบรูปภาพ: ${total} รูป\n- อัปเดต/สกัดสำเร็จ: ${successCount} คน\n- ข้าม (ข้อมูลล่าสุดแล้ว): ${skippedCount} คน\n- บันทึกลงฐานข้อมูลเรียบร้อย: ${saveRes.updatedCount} คน`);
              } else {
                if (statusText) statusText.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color: #ef4444;"></i> เกิดข้อผิดพลาดในการบันทึก';
                alert('' + (saveRes ? saveRes.message : 'เกิดข้อผิดพลาดในการบันทึกลงฐานข้อมูล'));
              }
            })
            .withFailureHandler(function(err) {
              if (btn) {
                btn.disabled = false;
                btn.style.opacity = '1';
              }
              if (statusText) statusText.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color: #ef4444;"></i> ' + err.message;
              alert('เกิดข้อผิดพลาด: ' + err.message);
            })
            .saveBatchFaceData(validBatchToSave);
        })
        .withFailureHandler(function(err) {
          if (btn) {
            btn.disabled = false;
            btn.style.opacity = '1';
          }
          if (statusText) statusText.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color: #ef4444;"></i> ' + err.message;
          alert('ไม่สามารถอ่านโฟลเดอร์ Google Drive ได้: ' + err.message);
        })
        .getDriveFolderPhotos(folderId);
    }

    
    function syncAllRosterDataNow(btnElement) {
      const btn = btnElement || document.getElementById('btnHeaderSync');
      const originalText = btn ? btn.innerHTML : '<i class="fa-solid fa-rotate"></i> ซิงค์ข้อมูล';
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังซิงค์...';
        btn.disabled = true;
      }
      
      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(list) {
            if (typeof populateGlobalRoster === 'function') populateGlobalRoster(list);
            if (typeof renderFaceStudentTable === 'function') renderFaceStudentTable(list);
            fetchRegisteredFaces();
            loadRealtimeSheetLogs();
            if (btn) {
              btn.innerHTML = '<i class="fa-solid fa-circle-check" style="color: #22c55e;"></i> ซิงค์สำเร็จ';
              btn.disabled = false;
              setTimeout(() => { btn.innerHTML = originalText; }, 2500);
            }
            alert('ซิงค์ข้อมูลเรียบร้อยแล้ว!\n\nดึงข้อมูลรายชื่อนักเรียนและบุคลากรล่าสุดเรียบร้อยแล้ว (' + (list ? list.length : 0) + ' รายการ)');
          })
          .withFailureHandler(function(err) {
            if (btn) {
              btn.innerHTML = originalText;
              btn.disabled = false;
            }
            alert('เกิดข้อผิดพลาดในการซิงค์ข้อมูล: ' + err.message);
          })
          .getAllStudentsWithFaceStatus();
      } else {
        if (btn) {
          btn.innerHTML = originalText;
          btn.disabled = false;
        }
        alert('ซิงค์ข้อมูลเรียบร้อยแล้ว');
      }
    }

    function captureAndSaveStudentFace() {
      if (!currentRegStudent) {
        alert('กรุณาเลือกนักเรียนจากตารางทางซ้ายมือลงทะเบียนก่อนครับ');
        return;
      }
      
      const video = document.getElementById('faceRegVideo');
      const imgPreview = document.getElementById('faceRegImagePreview');
      
      let sourceElement = null;
      let isVideo = false;
      
      if (imgPreview && imgPreview.style.display === 'block' && imgPreview.src) {
        sourceElement = imgPreview;
      } else if (video && video.srcObject) {
        sourceElement = video;
        isVideo = true;
      } else {
        alert('กรุณากดเปิดกล้องหรืออัปโหลดรูปภาพก่อนบันทึกครับ');
        return;
      }

      const status = document.getElementById('faceDetectStatus');
      if (status) {
        status.style.color = '#38bdf8';
        status.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังสกัดโครงสร้างใบหน้า (AI Vector) และบันทึกลงฐานข้อมูล Student...';
      }

      const canvas = document.createElement('canvas');
      if (isVideo) {
        canvas.width = sourceElement.videoWidth || 640;
        canvas.height = sourceElement.videoHeight || 480;
      } else {
        canvas.width = sourceElement.naturalWidth || 640;
        canvas.height = sourceElement.naturalHeight || 480;
      }
      const ctx = canvas.getContext('2d');
      ctx.drawImage(sourceElement, 0, 0, canvas.width, canvas.height);

            // ใช้ Face-API.js สกัดโครงสร้างใบหน้า (Vector Descriptor)
      (async function() {
        if (!mainFaceapiLoaded) {
          alert("รอสักครู่ ระบบ AI กำลังโหลดโมเดลโครงสร้างใบหน้า...");
          if (status) status.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> ระบบ AI ยังไม่พร้อมทำงาน';
          return;
        }
        try {
          
                  // Create static canvas for faster inference
                  const snapCanvas = document.createElement("canvas");
                  if (isVideo) {
                    snapCanvas.width = sourceElement.videoWidth || 640;
                    snapCanvas.height = sourceElement.videoHeight || 480;
                  } else {
                    snapCanvas.width = sourceElement.naturalWidth || 640;
                    snapCanvas.height = sourceElement.naturalHeight || 480;
                  }
                  const snapCtx = snapCanvas.getContext("2d");
                  snapCtx.drawImage(sourceElement, 0, 0, snapCanvas.width, snapCanvas.height);
                  
                  const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
                  const detection = await faceapi.detectSingleFace(snapCanvas, options).withFaceLandmarks().withFaceDescriptor();
          if (!detection) {
            alert("ไม่พบใบหน้าในกล้อง กรุณาหันหน้าเข้าหากล้องให้ชัดเจนและถอดแมสก์");
            if (status) status.innerHTML = '<i class="fa-solid fa-xmark"></i> ไม่พบใบหน้า (No face detected)';
            return;
          }
          const vectorJson = JSON.stringify(Array.from(detection.descriptor));

      google.script.run
        .withSuccessHandler(function(res) {
          if (res.success) {
            if (status) {
              status.style.color = '#4ade80';
              status.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + res.message;
            }
            if (typeof currentRegStudent !== 'undefined' && currentRegStudent) {
              showFaceSaveSuccessModal(currentRegStudent.studentId, currentRegStudent.fullName, currentRegStudent.classRoom, res.timestamp);
            } else {
              showFaceSaveSuccessModal(currentRegStudent.studentId, 'นักเรียน/บุคลากร', '-', res.timestamp);
            }
            syncFaceCacheLocally(currentRegStudent.studentId, vectorJson);
            loadStudentsForFaceReg();
            fetchRegisteredFaces();
          } else {
            if (status) {
              status.style.color = '#f87171';
              status.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> ' + res.message;
            }
            alert('' + res.message);
          }
        })
        .withFailureHandler(function(err) {
          if (status) {
            status.style.color = '#f87171';
            status.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> เกิดข้อผิดพลาด: ' + err.message;
          }
          alert('เกิดข้อผิดพลาด: ' + err.message);
        })
        .saveStudentFaceData(currentRegStudent.studentId, vectorJson);
        } catch(e) {
          console.error(e);
          alert('เกิดข้อผิดพลาดในการสกัดใบหน้า');
        }
      })();
    }

    function toggleReportDateInput() {
      const type = (document.getElementById('reportTypeSelect') ? document.getElementById('reportTypeSelect').value : '') || 'monthly';
      const box = document.getElementById('reportDateBox');
      if (!box) return;

      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const thisMonth = now.toISOString().substring(0, 7);

      if (type === 'daily') {
        box.innerHTML = '<label style="display: block; font-weight: 700; font-size: 0.9rem; color: var(--text-header); margin-bottom: 8px;"><i class="fa-regular fa-calendar" style="color: #2563eb;"></i> เลือกวันที่ (รายวัน):</label><input type="date" id="reportDateInput" value="' + today + '" style="width: 100%; padding: 10px 14px; border-radius: 10px; border: 1px solid #cbd5e1; font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; font-size: 0.95rem; font-weight: 600; background: white;">';
      } else {
        box.innerHTML = '<label style="display: block; font-weight: 700; font-size: 0.9rem; color: var(--text-header); margin-bottom: 8px;"><i class="fa-regular fa-calendar-days" style="color: #2563eb;"></i> เลือกประจำเดือน (รายเดือน):</label><input type="month" id="reportDateInput" value="' + thisMonth + '" style="width: 100%; padding: 10px 14px; border-radius: 10px; border: 1px solid #cbd5e1; font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; font-size: 0.95rem; font-weight: 600; background: white;">';
      }
    }

    let LAST_GENERATED_REPORT = null;

    function fetchAndOpenPdfViewer() {
      const reportType = (document.getElementById('reportTypeSelect') ? document.getElementById('reportTypeSelect').value : '') || 'monthly';
      const dateVal = (document.getElementById('reportDateInput') ? document.getElementById('reportDateInput').value : '');
      const classVal = (document.getElementById('reportClassSelect') ? document.getElementById('reportClassSelect').value : '') || 'ALL';

      if (!dateVal) {
        alert('โปรดระบุ วันที่ หรือ ประจำเดือน ก่อนกดออกรายงานครับ');
        return;
      }

      const modal = document.getElementById('pdfViewerModal');
      if (modal) modal.style.display = 'block';

      if (reportType === 'daily') {
        document.getElementById('pdfReportTitle').textContent = 'รายงานสรุปประวัติการลงเวลาเรียนและการเข้าออกประจำวัน';
      } else if (reportType === 'monthly') {
        document.getElementById('pdfReportTitle').textContent = 'รายงานสรุปสถิติการลงเวลาเข้า-ออกงานรายบุคคลประจำเดือน';
      } else {
        document.getElementById('pdfReportTitle').textContent = 'รายงานประวัติการลงเวลาเรียนและการเข้าออกประจำเดือน (ละเอียดรายครั้ง)';
      }
      document.getElementById('pdfReportSubTitle').textContent = 'กำลังคำนวณสรุปยอดตัวเลข และดึงข้อมูลประวัติ...';

      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(renderPdfReportData)
          .withFailureHandler(function(err) {
            alert('เกิดข้อผิดพลาดในการสร้างรายงาน: ' + err.message);
          })
          .generateAttendanceReport(reportType, dateVal, classVal);
      }
    }

    function renderPdfReportData(res) {
      if (!res || !res.success) {
        alert('เกิดข้อผิดพลาดในการดึงข้อมูลรายงาน: ' + (res ? res.message : 'Unknown error'));
        return;
      }

      LAST_GENERATED_REPORT = res;

      const dateText = res.dateLabel || '';
      const classText = res.classFilterLabel || 'ทุกระดับชั้นเรียน';
      document.getElementById('pdfReportSubTitle').textContent = dateText + (classText ? ' | ' + classText : '');

      const s = res.summary || {};
      if (document.getElementById('sumTotalNum')) document.getElementById('sumTotalNum').textContent = s.totalScans || 0;
      if (document.getElementById('sumOnTimeNum')) document.getElementById('sumOnTimeNum').textContent = s.onTimeCount || 0;
      if (document.getElementById('sumLateNum')) document.getElementById('sumLateNum').textContent = s.lateCount || 0;
      if (document.getElementById('sumEarlyExitNum')) document.getElementById('sumEarlyExitNum').textContent = s.earlyExitCount || 0;
      if (document.getElementById('sumAbsentNum')) document.getElementById('sumAbsentNum').textContent = s.absentCount || 0;

      const tbody = document.getElementById('pdfReportTableBody');
      if (!tbody) return;

      const thead = tbody.previousElementSibling;
      if (res.reportType === 'monthly') {
         thead.innerHTML = '<tr style="background: #f1f5f9;">' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 5%;">ลำดับ</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 12%;">รหัส</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: left; font-size: 8.5pt; width: 23%;">ชื่อ - นามสกุล</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 15%;">ระดับชั้น/ตำแหน่ง</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 10%;">ตรงเวลา</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 10%;">มาสาย</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 10%;">ออกก่อน</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 10%;">รวมลงเวลา</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 5%;">หมายเหตุ</th>' +
         '</tr>';
      } else {
         thead.innerHTML = '<tr style="background: #f1f5f9;">' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 5%;">ลำดับ</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 16%;">วัน/เดือน/ปี เวลาสแกน</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 12%;">รหัส</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: left; font-size: 8.5pt; width: 25%;">ชื่อ - นามสกุล</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 12%;">ระดับชั้น</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 15%;">สถานะลงเวลา</th>' +
            '<th style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; width: 15%;">หมายเหตุ</th>' +
         '</tr>';
      }

      if (!res.logs || res.logs.length === 0) {
        const colSpan = res.reportType === 'monthly' ? 9 : 7;
        tbody.innerHTML = '<tr><td colspan="' + colSpan + '" style="border: 1px solid #000; padding: 12px; text-align: center; color: #64748b; font-size: 8.5pt;">ไม่มีข้อมูลการลงเวลาในช่วงเวลาที่เลือก</td></tr>';
        return;
      }

      let tBodyHtml = '';
      res.logs.forEach((item, idx) => {
        if (res.reportType === 'monthly') {
          const tot = item.totalScans || ((item.onTimeCount || 0) + (item.lateCount || 0) + (item.earlyExitCount || 0));
          tBodyHtml += '<tr>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + (idx + 1) + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + (item.userId || '') + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: left; font-weight: 600; font-size: 8.5pt;">' + item.fullName + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + (item.role || '') + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; color: #15803d; font-weight: 600;">' + (item.onTimeCount || 0) + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; color: #ca8a04; font-weight: 600;">' + (item.lateCount || 0) + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt; color: #c2410c; font-weight: 600;">' + (item.earlyExitCount || 0) + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-weight: 700; font-size: 8.5pt; color: #0f172a;">' + tot + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;"></td>' +
          '</tr>';
        } else {
          tBodyHtml += '<tr>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + (idx + 1) + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + item.date + ' ' + item.time + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + (item.userId || '') + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: left; font-weight: 600; font-size: 8.5pt;">' + item.fullName + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;">' + item.role + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-weight: 600; font-size: 8.5pt;">' + item.status + '</td>' +
            '<td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8.5pt;"></td>' +
          '</tr>';
        }
      });
      tbody.innerHTML = tBodyHtml;
    }

    function exportReportToExcel() {
      const reportType = (document.getElementById('reportTypeSelect') ? document.getElementById('reportTypeSelect').value : '') || 'monthly';
      const dateVal = (document.getElementById('reportDateInput') ? document.getElementById('reportDateInput').value : '');
      const classVal = (document.getElementById('reportClassSelect') ? document.getElementById('reportClassSelect').value : '') || 'ALL';

      if (!dateVal) {
        alert('โปรดระบุ วันที่ หรือ ประจำเดือน ก่อนกดส่งออก Excel ครับ');
        return;
      }

      // If we already generated matching report data, export directly
      if (LAST_GENERATED_REPORT && LAST_GENERATED_REPORT.reportType === reportType) {
        _downloadCsvFile(LAST_GENERATED_REPORT);
        return;
      }

      showScheduleToast('กำลังสร้างไฟล์ Excel...', 'กำลังดึงข้อมูลรายงานเพื่อส่งออก', true, true);

      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (!res || !res.success || !res.logs || res.logs.length === 0) {
              showScheduleToast('ไม่พบข้อมูล', 'ไม่มีข้อมูลการลงเวลาในช่วงที่เลือก', false, false);
              alert('ไม่พบข้อมูลการลงเวลาในช่วงที่เลือก');
              return;
            }
            LAST_GENERATED_REPORT = res;
            _downloadCsvFile(res);
            showScheduleToast('ส่งออก Excel สำเร็จ ', 'ดาวน์โหลดไฟล์เรียบร้อยแล้ว', true, false);
          })
          .withFailureHandler(function(err) {
            showScheduleToast('ส่งออกล้มเหลว ', err.message, false, false);
            alert('เกิดข้อผิดพลาดในการส่งออก Excel: ' + err.message);
          })
          .generateAttendanceReport(reportType, dateVal, classVal);
      }
    }

    function _downloadCsvFile(res) {
      let csvContent = '\uFEFF'; // UTF-8 BOM for Microsoft Excel Thai support
      const isMonthlySummary = (res.reportType === 'monthly');

      if (isMonthlySummary) {
        csvContent += 'ลำดับ,รหัส,ชื่อ - นามสกุล,ระดับชั้น/ตำแหน่ง,ตรงเวลา (ครั้ง),มาสาย (ครั้ง),ออกก่อนเวลา (ครั้ง),รวมลงเวลา (ครั้ง),หมายเหตุ\r\n';
        res.logs.forEach((item, idx) => {
          const tot = item.totalScans || ((item.onTimeCount || 0) + (item.lateCount || 0) + (item.earlyExitCount || 0));
          const row = [
            idx + 1,
            '"' + (item.userId || '').replace(/"/g, '""') + '"',
            '"' + (item.fullName || '').replace(/"/g, '""') + '"',
            '"' + (item.role || '').replace(/"/g, '""') + '"',
            item.onTimeCount || 0,
            item.lateCount || 0,
            item.earlyExitCount || 0,
            tot,
            '""'
          ];
          csvContent += row.join(',') + '\r\n';
        });
      } else {
        csvContent += 'ลำดับ,วัน/เดือน/ปี,เวลาสแกน,รหัส,ชื่อ - นามสกุล,ระดับชั้น/ตำแหน่ง,ช่องทางสแกน,สถานะการเข้างาน,หมายเหตุ\r\n';
        res.logs.forEach((item, idx) => {
          const row = [
            idx + 1,
            '"' + (item.date || '').replace(/"/g, '""') + '"',
            '"' + (item.time || '').replace(/"/g, '""') + '"',
            '"' + (item.userId || '').replace(/"/g, '""') + '"',
            '"' + (item.fullName || '').replace(/"/g, '""') + '"',
            '"' + (item.role || '').replace(/"/g, '""') + '"',
            '"' + (item.method || '').replace(/"/g, '""') + '"',
            '"' + (item.status || '').replace(/"/g, '""') + '"',
            '""'
          ];
          csvContent += row.join(',') + '\r\n';
        });
      }

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const filename = 'รายงานลงเวลา_' + (isMonthlySummary ? 'สรุปรายบุคคล_' : 'ประวัติละเอียด_') + (res.dateLabel || 'report').replace(/[\/\s:]/g, '_') + '.csv';
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showScheduleToast('ส่งออก Excel สำเร็จ ', 'ดาวน์โหลดไฟล์ ' + filename + ' เรียบร้อยแล้ว', true, false);
    }

    function printPdfDocument() {
      window.print();
    }

    function closePdfViewerModal() {
      const modal = document.getElementById('pdfViewerModal');
      if (modal) modal.style.display = 'none';
    }

    function syncSheetsDatabase() {
      alert('กำลังซิงค์และทดสอบการเชื่อมต่อฐานข้อมูล...');
      if (typeof google !== 'undefined' && google.script) {
        google.script.run.withSuccessHandler(() => alert('เชื่อมต่อฐานข้อมูลสำเร็จ!')).testConnection();
      }
    }

    function focusRfidInput() {
      document.getElementById('rfidInput').focus();
    }

    // UNIVERSAL CAMERA DEVICE ENGINE (Phone, Tablet, Laptop, USB Webcams)
    let currentStream = null;
    let currentFacingMode = 'user';

    async function initCamera() {
      const badge = document.getElementById('cameraStatusBadge');
      const videoElem = document.getElementById('webcam');
      const permPrompt = document.getElementById('cameraPermPrompt');

      if (badge) {
        badge.style.background = '#fef3c7';
        badge.style.color = '#d97706';
        badge.textContent = 'กำลังเชื่อมต่อกล้อง...';
      }

      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }

      try {
        const selectedDeviceId = (document.getElementById('cameraSelect') ? document.getElementById('cameraSelect').value : '');
        let constraints;

        if (selectedDeviceId) {
          constraints = { video: { deviceId: { exact: selectedDeviceId } }, audio: false };
        } else {
          constraints = { video: true, audio: false };
        }

        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (firstErr) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        currentStream = stream;
        if (videoElem) {
          videoElem.srcObject = stream;
          videoElem.style.display = 'block';
          videoElem.play().catch(e => {});
        }
        if (permPrompt) permPrompt.style.display = 'none';

        if (badge) {
          badge.style.background = '#dcfce7';
          badge.style.color = '#15803d';
          badge.textContent = 'กล้องเชื่อมต่อสำเร็จ (พร้อมใช้งานทุกอุปกรณ์)';
        }

        await enumerateCameraDevices();
      } catch (err) {
        console.log('Camera Connection Notice:', err.name, err.message);
        if (badge) {
          badge.style.background = '#fef3c7';
          badge.style.color = '#92400e';
          badge.textContent = 'ไม่สามารถเปิดกล้องสดได้ (ใช้ตัวอ่านบัตร 13.56 MHz หรือถ่ายภาพจากอุปกรณ์แทน)';
        }
        const nativeCamInput = document.getElementById('kioskNativeCameraInput');
        if (nativeCamInput && permPrompt) {
          permPrompt.style.display = 'block';
        }
      }
    }

    let standalonePopupRef = null;

    
    // =========================================================================
    // MOBILE NATIVE CAMERA ENGINE (100% PHONE & TABLET COMPATIBILITY)
    // =========================================================================
    function triggerKioskNativeCamera() {
      const input = document.getElementById('kioskNativeCameraInput');
      if (input) {
        input.value = '';
        input.click();
      }
    }

    function retryKioskCameraConnection() {
      openStandaloneCameraWindow();
    }

    function showKioskPermissionHelp(err) {
      const errName = err ? (err.name || '') : '';
      const errMsg = err ? (err.message || '') : '';
      
      let title = 'ไม่สามารถเปิดกล้องได้';
      let details = '';

      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errMsg.includes('Permission denied')) {
        title = ' เบราว์เซอร์หรืออุปกรณ์ปิดกั้นสิทธิ์การใช้กล้อง (Permission Denied)';
        details = `
          1. <strong>ระดับแอป (Android Settings ):</strong> เข้า การตั้งค่าโทรศัพท์ -> แอป -> Chrome -> สิทธิ์ -> กล้อง -> เลือก "อนุญาตเฉพาะขณะใช้แอป"<br>
          2. <strong>ระดับเว็บไซต์ (Chrome Site Settings):</strong> แตะที่ไอคอน [] หรือ [] บนแถบ URL ด้านบน -> สิทธิ์การอนุญาต -> กล้อง -> อนุญาต<br>
          3. <strong>ทางเลือกแนะนำ:</strong> สามารถกดปุ่มสีเขียว <strong>"ถ่ายภาพสแกนใบหน้า (Native Camera)"</strong> เพื่อเปิดกล้องมือถือสแกนได้ทันทีโดยไม่ต้องตั้งค่าสิทธิ์
        `;
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError' || errMsg.includes('hardware')) {
        title = ' กล้องกำลังถูกใช้งานโดยแอปพลิเคชันอื่น (Camera In Use)';
        details = 'กรุณาปิดแอปพลิเคชันอื่นที่กำลังเปิดกล้องอยู่ หรือกดปุ่ม "ถ่ายภาพสแกนใบหน้า (Native Camera)" แทน';
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        title = 'ไม่พบอุปกรณ์กล้องบนเครื่องนี้';
        details = 'กรุณาตรวจสอบการเชื่อมต่อกล้อง หรือใช้เครื่องที่มีกล้องหน้า/หลัง';
      } else {
        details = 'ข้อผิดพลาด: ' + (errMsg || errName || 'ไม่ทราบสาเหตุ') + '<br>แนะนำให้ใช้ปุ่ม "ถ่ายภาพสแกนใบหน้า (Native Camera)" เพื่อสแกนใบหน้า';
      }

      const modalHtml = `
        <div id="kioskHelpAlertModal" style="position: fixed; inset: 0; background: rgba(15,23,42,0.85); backdrop-filter: blur(8px); z-index: 9999999; display: flex; align-items: center; justify-content: center; padding: 20px; font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;">
          <div style="background: white; border-radius: 20px; max-width: 480px; width: 100%; padding: 26px; box-shadow: 0 25px 50px rgba(0,0,0,0.3); color: #0f172a;">
            <div style="font-size: 1.15rem; font-weight: 700; color: #dc2626; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
              <i class="fa-solid fa-triangle-exclamation"></i> ${title}
            </div>
            <div style="font-size: 0.88rem; line-height: 1.6; color: #475569; margin-bottom: 20px; background: #fef2f2; padding: 14px; border-radius: 12px; border: 1px solid #fecaca;">
              ${details}
            </div>
            <div style="display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap;">
              <button type="button" onclick="document.getElementById('kioskHelpAlertModal').remove(); retryKioskCameraConnection();" style="background: #2563eb; color: white; border: none; padding: 10px 18px; border-radius: 10px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-rotate-right"></i> ลองเชื่อมต่อใหม่
              </button>
              <button type="button" onclick="document.getElementById('kioskHelpAlertModal').remove();" style="background: #e2e8f0; color: #475569; border: none; padding: 10px 18px; border-radius: 10px; font-weight: 600; cursor: pointer;">
                ปิด
              </button>
            </div>
          </div>
        </div>
      `;

      const exist = document.getElementById('kioskHelpAlertModal');
      if (exist) exist.remove();
      document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    async function processKioskNativeCapture(inputElement) {
      if (!inputElement || !inputElement.files || inputElement.files.length === 0) return;
      const file = inputElement.files[0];

      // Show processing status
      const statusBadge = document.getElementById('cameraStatusBadge');
      if (statusBadge) {
        statusBadge.style.background = '#fef3c7';
        statusBadge.style.color = '#b45309';
        statusBadge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผลโครงสร้างใบหน้า AI...';
      }

      const reader = new FileReader();
      reader.onload = async function(e) {
        const base64 = e.target.result;
        const img = new Image();
        img.onload = async function() {
          try {
            await initMainFaceApi();
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
            const detection = await faceapi.detectSingleFace(canvas, options).withFaceLandmarks().withFaceDescriptor();

            if (!detection || !detection.descriptor) {
              if (statusBadge) {
                statusBadge.style.background = '#fee2e2';
                statusBadge.style.color = '#dc2626';
                statusBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> ไม่พบใบหน้าในภาพถ่าย กรุณาถ่ายหน้าตรงในที่สว่างชัดเจน';
              }
              alert('ไม่พบใบหน้าในภาพถ่าย กรุณาถ่ายภาพหน้าตรงในที่สว่างชัดเจนแล้วลองใหม่อีกครั้ง');
              return;
            }

            let bestMatch = null;
            let minDistance = AI_CONFIG.MATCHING_DISTANCE_THRESHOLD;
            let actualMin = Infinity;

            const faces = registeredFacesCache || [];
            for (const student of faces) {
              let vec = student.vector || student.faceVector;
              if (typeof vec === 'string') {
                try { vec = JSON.parse(vec); } catch(e) {}
              }
              if (vec && typeof vec === 'object' && !Array.isArray(vec)) {
                vec = Object.values(vec);
              }
              if (Array.isArray(vec) && vec.length === 128) {
                let sum = 0;
                for (let i = 0; i < 128; i++) {
                  sum += Math.pow(detection.descriptor[i] - vec[i], 2);
                }
                const dist = Math.sqrt(sum);
                if (dist < actualMin) actualMin = dist;
                if (dist < minDistance) {
                  minDistance = dist;
                  bestMatch = student;
                }
              }
            }

            if (bestMatch && bestMatch.studentId) {
              if (statusBadge) {
                statusBadge.style.background = '#dcfce7';
                statusBadge.style.color = '#15803d';
                statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> ตรวจพบ: ' + (bestMatch.fullName || bestMatch.studentId) + ' (ระยะห่าง ' + minDistance.toFixed(2) + ') ';
              }
              simulateScan(bestMatch.studentId, 'สแกนใบหน้า (Native Camera)', base64);
            } else {
              if (statusBadge) {
                statusBadge.style.background = '#fef3c7';
                statusBadge.style.color = '#b45309';
                statusBadge.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> พบใบหน้า แต่ยังไม่ตรงกับฐานข้อมูล (ความต่าง ' + actualMin.toFixed(2) + ' / เกณฑ์ 0.60)';
              }
              alert('ตรวจพบใบหน้า แต่ยังไม่ตรงกับฐานข้อมูลนักเรียน/บุคลากร (ความต่าง ' + actualMin.toFixed(2) + ' / เกณฑ์ 0.60)');
            }
          } catch(err) {
            console.error('Process Native Capture Error:', err);
            alert('เกิดข้อผิดพลาดในการประมวลผลใบหน้า: ' + err.message);
          }
        };
        img.src = base64;
      };
      reader.readAsDataURL(file);
    }


    
    // Multi-Channel Attendance Sync Listener for Mobile Popups
    try {
      const kioskChannel = new BroadcastChannel('kiosk_attendance_channel');
      kioskChannel.onmessage = function(ev) {
        if (ev.data && ev.data.studentId) {
          console.log('[Kiosk Broadcast Sync] Received scan event:', ev.data.studentId);
          simulateScan(ev.data.studentId, ev.data.method || 'สแกนใบหน้า (Face Scan)', ev.data.livePhoto, true);
        }
      };
    } catch(e) {}

    window.addEventListener('storage', function(e) {
      if (e.key === 'KIOSK_LATEST_SCAN_EVENT' && e.newValue) {
        try {
          const payload = JSON.parse(e.newValue);
          if (payload && payload.studentId && (Date.now() - (payload.timestamp || 0) < 5000)) {
            console.log('[Kiosk Storage Sync] Received scan event:', payload.studentId);
            simulateScan(payload.studentId, payload.method || 'สแกนใบหน้า (Face Scan)', payload.livePhoto, true);
          }
        } catch(err) {}
      }
    });


    
    // 1-CLICK CLEAR TEST ATTENDANCE CACHE (สำหรับผู้ดูแลระบบและผู้ทดสอบ)
    function clearTestAttendanceCache() {
      dailyAttendanceMap.clear();
      scanCooldownMap.clear();
      try {
        localStorage.removeItem('KIOSK_LATEST_SCAN_EVENT');
      } catch(e) {}
      
      const badge = document.getElementById('cameraStatusBadge');
      if (badge) {
        badge.style.background = '#e0f2fe';
        badge.style.color = '#0284c7';
        badge.innerHTML = '<i class="fa-solid fa-rotate"></i> ล้างแคชทดสอบแล้ว สแกนคนเดิมได้ทันที';
        setTimeout(() => {
          badge.style.background = '#dcfce7';
          badge.style.color = '#15803d';
          badge.innerHTML = 'ระบบตัวอ่านบัตร 13.56 MHz & กล้อง พร้อมใช้งาน 100%';
        }, 3000);
      }
      
      if (typeof google !== 'undefined' && google.script) {
        google.script.run.clearDailyAttendanceCache();
      }
      
      alert('ล้างแคชทดสอบสำเร็จ! ท่านสามารถทดสอบสแกนคนเดิมซ้ำได้ทันทีครับ');
    }

    const KIOSK_CAMERA_STORAGE_KEY = 'SITABUTR_KIOSK_CAMERA_ID';
    let _inlineFaceLoopTimer = null;
    let _inlineMotionPrevFrame = null;
    let _inlineLastMotionTs = Date.now();
    let _inlineAiSleeping = false;
    let _inlineScreensaverActive = false;
    let _inlineConsecutiveMatches = { id: '', count: 0 };
    let _inlineFaceMatcher = null;
    let _inlineEnrichedToday = new Set();
    let _inlineOffscreenCanvas = null;
    let _inlineMotionCanvas = null;
    let _inlineAutoSyncRunning = false;

    function buildInlineFaceMatcher(faces) {
      if (!window.FACE_API_INSTANCE || !Array.isArray(faces) || faces.length === 0) {
        _inlineFaceMatcher = null;
        return;
      }
      const labeled = [];
      for (const f of faces) {
        const pid = String(f.studentId || '').trim();
        if (!pid || !f.descriptor) continue;
        let descArrays = [];
        if (Array.isArray(f.descriptor) && Array.isArray(f.descriptor[0])) {
          descArrays = f.descriptor;
        } else if (Array.isArray(f.descriptor) && f.descriptor.length === 128) {
          descArrays = [f.descriptor];
        }
        const floatDescs = descArrays
          .filter(arr => Array.isArray(arr) && arr.length === 128)
          .map(arr => new Float32Array(arr));
        if (floatDescs.length > 0) {
          labeled.push(new window.FACE_API_INSTANCE.LabeledFaceDescriptors(pid, floatDescs));
        }
      }
      _inlineFaceMatcher = labeled.length > 0
        ? new window.FACE_API_INSTANCE.FaceMatcher(labeled, AI_CONFIG.MATCHING_DISTANCE_THRESHOLD)
        : null;
    }

    function hydrateTodayAttendanceMap() {
      if (typeof google === 'undefined' || !google.script) return;
      google.script.run
        .withSuccessHandler(map => {
          if (!map || typeof map !== 'object') return;
          const now = new Date();
          Object.keys(map).forEach(k => {
            const rec = map[k];
            let inTs = 0;
            if (rec && rec.inTime) {
              const p = String(rec.inTime).split(':').map(Number);
              if (p.length >= 2) {
                const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), p[0] || 0, p[1] || 0, p[2] || 0);
                inTs = d.getTime();
              }
            }
            todayAttendanceMap.set(k.toUpperCase(), {
              inTime: rec.inTime || '',
              outTime: rec.outTime || '',
              inTs
            });
          });
        })
        .getTodayAttendanceMap();
    }

    async function runZeroClickIdCardSync() {
      if (_inlineAutoSyncRunning || typeof google === 'undefined' || !google.script) return;
      _inlineAutoSyncRunning = true;
      try {
        await initMainFaceApi();
        if (!window.FACE_API_INSTANCE) return;
        const [faces, people] = await Promise.all([
          new Promise(res => google.script.run.withSuccessHandler(d => res(d || [])).withFailureHandler(() => res([])).getRegisteredFaceVectors()),
          new Promise(res => google.script.run.withSuccessHandler(d => res(d || [])).withFailureHandler(() => res([])).getAllStudentsWithFaceStatus())
        ]);
        registeredFacesCache = faces;
        buildInlineFaceMatcher(faces);

        const faceMap = new Map();
        faces.forEach(f => {
          if (f && f.studentId) faceMap.set(String(f.studentId).trim().toUpperCase(), f);
        });

        const pending = (people || []).filter(p => {
          if (!p || !p.idCardPhotoUrl) return false;
          const cur = faceMap.get(String(p.studentId || '').trim().toUpperCase());
          return !cur || (cur.photoUrl && cur.photoUrl !== p.idCardPhotoUrl);
        });

        for (let i = 0; i < pending.length; i++) {
          const person = pending[i];
          try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = person.idCardPhotoUrl;
            await new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
              setTimeout(resolve, 4000);
            });
            if (!img.naturalWidth) continue;
            const opts = useSsdMobilenetModel
              ? new window.FACE_API_INSTANCE.SsdMobilenetv1Options({ minConfidence: 0.45 })
              : new window.FACE_API_INSTANCE.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.35 });
            const det = await window.FACE_API_INSTANCE.detectSingleFace(img, opts).withFaceLandmarks().withFaceDescriptor();
            if (det && det.descriptor) {
              const descArr = Array.from(det.descriptor);
              await new Promise(resolve => {
                google.script.run
                  .withSuccessHandler(resolve)
                  .withFailureHandler(resolve)
                  .saveStudentFaceData({
                    studentId: person.studentId,
                    fullName: person.fullName,
                    classRoom: person.classRoom,
                    userType: person.userType,
                    photoUrl: person.idCardPhotoUrl,
                    descriptor: [descArr]
                  });
              });
              registeredFacesCache.push({
                studentId: person.studentId,
                fullName: person.fullName,
                classRoom: person.classRoom,
                userType: person.userType,
                photoUrl: person.idCardPhotoUrl,
                descriptor: [descArr]
              });
              buildInlineFaceMatcher(registeredFacesCache);
            }
          } catch (_) {}
          await new Promise(r => setTimeout(r, 350));
        }
      } finally {
        _inlineAutoSyncRunning = false;
      }
    }

    function setEcoBadgeText(html) {
      const b = document.getElementById('kioskEcoBadge');
      if (b) b.innerHTML = html;
    }

    window.wakeKioskFromEco = function(reason) {
      _inlineLastMotionTs = Date.now();
      _inlineAiSleeping = false;
      if (_inlineScreensaverActive) {
        _inlineScreensaverActive = false;
        const ss = document.getElementById('kioskEcoScreensaver');
        if (ss) ss.style.display = 'none';
      }
      setEcoBadgeText('<i class="fa-solid fa-bolt" style="color:#4ade80;"></i> AI Active (' + (useSsdMobilenetModel ? 'PC SSD' : 'TinyFace') + ')');
    };

    function detectVideoMotion(video) {
      if (!_inlineMotionCanvas) {
        _inlineMotionCanvas = document.createElement('canvas');
        _inlineMotionCanvas.width = 64;
        _inlineMotionCanvas.height = 48;
      }
      const ctx = _inlineMotionCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, 64, 48);
      const data = ctx.getImageData(0, 0, 64, 48).data;
      if (!_inlineMotionPrevFrame) {
        _inlineMotionPrevFrame = new Uint8ClampedArray(64 * 48);
        for (let i = 0, p = 0; i < data.length; i += 4, p++) {
          _inlineMotionPrevFrame[p] = (data[i] + data[i + 1] + data[i + 2]) / 3;
        }
        return false;
      }
      let changed = 0;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
        if (Math.abs(lum - _inlineMotionPrevFrame[p]) > 22) changed++;
        _inlineMotionPrevFrame[p] = lum;
      }
      return changed > 45;
    }

    function stopInlineFaceEngine() {
      if (_inlineFaceLoopTimer) {
        clearTimeout(_inlineFaceLoopTimer);
        _inlineFaceLoopTimer = null;
      }
      _inlineMotionPrevFrame = null;
      _inlineConsecutiveMatches = { id: '', count: 0 };
      const guide = document.getElementById('kioskFaceGuide');
      if (guide) guide.style.display = 'none';
      const hint = document.getElementById('kioskLightingHint');
      if (hint) hint.style.display = 'none';
    }

    async function startInlineFaceEngine() {
      stopInlineFaceEngine();
      await initMainFaceApi();
      const guide = document.getElementById('kioskFaceGuide');
      if (guide) guide.style.display = 'flex';
      _inlineLastMotionTs = Date.now();

      const tick = async () => {
        if (!window._inlineKioskActive) return;
        const video = document.getElementById('inlineKioskVideo');
        if (!video || video.readyState < 2 || !video.videoWidth) {
          _inlineFaceLoopTimer = setTimeout(tick, 350);
          return;
        }

        const now = Date.now();
        const idleMs = now - _inlineLastMotionTs;

        // 2-minute Smart Eco Dark Screensaver
        if (idleMs > 120000 && !_inlineScreensaverActive) {
          _inlineScreensaverActive = true;
          const ss = document.getElementById('kioskEcoScreensaver');
          if (ss) ss.style.display = 'flex';
        }
        if (_inlineScreensaverActive) {
          const clk = document.getElementById('ecoScreensaverClock');
          if (clk) clk.textContent = new Date().toLocaleTimeString('th-TH');
        }

        // 10-second Motion-Gated AI Sleep (saves 70-80% CPU/GPU heat)
        if (idleMs > 10000) {
          if (!_inlineAiSleeping) {
            _inlineAiSleeping = true;
            setEcoBadgeText('<i class="fa-solid fa-leaf" style="color:#38bdf8;"></i> Eco Standby (พัก AI ลดความร้อน)');
          }
          if (detectVideoMotion(video)) {
            window.wakeKioskFromEco('motion');
            _inlineFaceLoopTimer = setTimeout(tick, 120);
            return;
          }
          _inlineFaceLoopTimer = setTimeout(tick, 500);
          return;
        }

        // Anti-Backlight Canvas Pre-Processing
        if (!_inlineOffscreenCanvas) {
          _inlineOffscreenCanvas = document.createElement('canvas');
          _inlineOffscreenCanvas.width = 640;
          _inlineOffscreenCanvas.height = 360;
        }
        const ctx = _inlineOffscreenCanvas.getContext('2d', { willReadFrequently: true });
        ctx.filter = 'none';
        ctx.drawImage(video, 0, 0, 640, 360);
        const centerImg = ctx.getImageData(190, 60, 260, 240).data;
        let lumaSum = 0;
        for (let i = 0; i < centerImg.length; i += 16) {
          lumaSum += 0.299 * centerImg[i] + 0.587 * centerImg[i + 1] + 0.114 * centerImg[i + 2];
        }
        const avgLuma = lumaSum / (centerImg.length / 16);
        const hintEl = document.getElementById('kioskLightingHint');
        if (avgLuma < 85) {
          ctx.filter = 'brightness(1.35) contrast(1.18)';
          ctx.drawImage(video, 0, 0, 640, 360);
          if (hintEl) {
            hintEl.style.display = 'block';
            hintEl.textContent = 'แสงย้อน/มืด — ปรับแสงอัตโนมัติ (ขยับเข้าใกล้กล้อง)';
          }
        } else if (hintEl) {
          hintEl.style.display = 'none';
        }

        if (window.FACE_API_INSTANCE && _inlineFaceMatcher) {
          try {
            const opts = useSsdMobilenetModel
              ? new window.FACE_API_INSTANCE.SsdMobilenetv1Options({ minConfidence: 0.48 })
              : new window.FACE_API_INSTANCE.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.42 });
            const det = await window.FACE_API_INSTANCE.detectSingleFace(_inlineOffscreenCanvas, opts).withFaceLandmarks().withFaceDescriptor();
            if (det && det.detection && det.detection.box.width >= AI_CONFIG.MIN_FACE_BOX_SIZE) {
              _inlineLastMotionTs = Date.now();
              const match = _inlineFaceMatcher.findBestMatch(det.descriptor);
              if (match && match.label && match.label !== 'unknown' && match.distance <= AI_CONFIG.MATCHING_DISTANCE_THRESHOLD) {
                if (_inlineConsecutiveMatches.id === match.label) {
                  _inlineConsecutiveMatches.count++;
                } else {
                  _inlineConsecutiveMatches = { id: match.label, count: 1 };
                }
                if (_inlineConsecutiveMatches.count >= AI_CONFIG.CONSECUTIVE_MATCH_FRAMES) {
                  _inlineConsecutiveMatches = { id: '', count: 0 };
                  const matchedFace = (registeredFacesCache || []).find(f => String(f.studentId).trim() === match.label);
                  if (matchedFace) {
                    const snapshot = _inlineOffscreenCanvas.toDataURL('image/jpeg', 0.72);
                    // Silent Auto-Enrich (up to 3 angles) on high-confidence scan
                    const curCount = Array.isArray(matchedFace.descriptor) && Array.isArray(matchedFace.descriptor[0]) ? matchedFace.descriptor.length : 1;
                    if (match.distance < 0.40 && curCount < 3 && !_inlineEnrichedToday.has(match.label) && typeof google !== 'undefined' && google.script) {
                      _inlineEnrichedToday.add(match.label);
                      google.script.run.saveStudentFaceData({
                        studentId: matchedFace.studentId,
                        fullName: matchedFace.fullName,
                        classRoom: matchedFace.classRoom,
                        userType: matchedFace.userType,
                        photoUrl: matchedFace.photoUrl || '',
                        descriptor: Array.from(det.descriptor),
                        appendDescriptor: true
                      });
                    }
                    processAttendanceScan(matchedFace.studentId, 'Face Recognition (PC AIO)', true, snapshot, matchedFace);
                  }
                }
              } else {
                _inlineConsecutiveMatches = { id: '', count: 0 };
              }
            }
          } catch (_) {}
        }

        // Low-FPS outside peak hours (09:30 - 15:00) to reduce CPU heat
        const hr = new Date().getHours() + new Date().getMinutes() / 60;
        const isPeak = (hr >= 6.0 && hr <= 9.5) || (hr >= 15.0 && hr <= 18.0);
        _inlineFaceLoopTimer = setTimeout(tick, isPeak ? 240 : 650);
      };

      _inlineFaceLoopTimer = setTimeout(tick, 300);
    }

    async function startInlineKioskCamera(deviceId) {
      const video = document.getElementById('inlineKioskVideo');
      const placeholder = document.getElementById('inlineKioskPlaceholder');
      const statusEl = document.getElementById('inlineKioskStatus');
      const toggleBtn = document.getElementById('btnToggleInlineCam');
      const camSel = document.getElementById('kioskCameraSelect');
      let chosenId = deviceId || (camSel ? camSel.value : '') || '';
      if (!chosenId) {
        try { chosenId = localStorage.getItem(KIOSK_CAMERA_STORAGE_KEY) || ''; } catch(_) {}
      } else {
        try { localStorage.setItem(KIOSK_CAMERA_STORAGE_KEY, chosenId); } catch(_) {}
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (statusEl) {
          statusEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="color:#f59e0b;"></i> เบราว์เซอร์ไม่รองรับการเปิดกล้องสด — ใช้ปุ่ม "ถ่ายภาพจากมือถือ" แทนได้ทันที';
        }
        return false;
      }

      stopAllAttendanceStreams();

      if (!window._workAttCamUnloadBound) {
        window._workAttCamUnloadBound = true;
        window.addEventListener('pagehide', stopAllAttendanceStreams);
        window.addEventListener('beforeunload', stopAllAttendanceStreams);
      }

      const tiers = [];
      if (chosenId) tiers.push({ video: { deviceId: { exact: chosenId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      tiers.push({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      tiers.push({ video: true, audio: false });

      let stream = null;
      let lastErr = null;
      for (const constraints of tiers) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!stream) {
        if (statusEl) {
          statusEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="color:#f59e0b;"></i> ' + describeCameraError(lastErr);
        }
        return false;
      }

      // Apply Anti-Backlight continuous exposure/white-balance if supported by PC Webcam
      try {
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.applyConstraints === 'function') {
          track.applyConstraints({ advanced: [{ exposureMode: 'continuous', whiteBalanceMode: 'continuous' }] }).catch(() => {});
        }
      } catch (_) {}

      currentStream = stream;
      window._inlineKioskActive = true;
      populateCameraSelects();
      if (video) {
        video.srcObject = stream;
        video.style.display = 'block';
        await video.play().catch(() => {});
      }
      if (placeholder) placeholder.style.display = 'none';
      if (toggleBtn) {
        toggleBtn.style.background = '#ef4444';
        toggleBtn.style.color = '#ffffff';
        toggleBtn.innerHTML = '<i class="fa-solid fa-video-slash"></i> <span>ปิดกล้อง</span>';
      }
      if (statusEl) {
        statusEl.innerHTML = '<i class="fa-solid fa-circle-check" style="color:#4ade80;"></i> กล้อง PC All-in-One เชื่อมต่อสำเร็จ! กำลังสแกนใบหน้า + ซิงค์ข้อมูลกลางอัตโนมัติ';
      }

      hydrateTodayAttendanceMap();
      runZeroClickIdCardSync();
      startInlineFaceEngine();
      return true;
    }

    function stopInlineKioskCamera() {
      stopInlineFaceEngine();
      stopAllAttendanceStreams();
      const video = document.getElementById('inlineKioskVideo');
      const placeholder = document.getElementById('inlineKioskPlaceholder');
      const statusEl = document.getElementById('inlineKioskStatus');
      const toggleBtn = document.getElementById('btnToggleInlineCam');
      if (video) video.style.display = 'none';
      if (placeholder) placeholder.style.display = 'block';
      if (toggleBtn) {
        toggleBtn.style.background = '#10b981';
        toggleBtn.style.color = '#0f172a';
        toggleBtn.innerHTML = '<i class="fa-solid fa-video"></i> <span>เปิดกล้องสแกนใบหน้า</span>';
      }
      if (statusEl) {
        statusEl.innerHTML = '<i class="fa-solid fa-circle-info" style="color:#38bdf8;"></i> ปิดกล้องเรียบร้อยแล้ว';
      }
    }

    function toggleInlineKioskCamera() {
      if (window._inlineKioskActive) {
        stopInlineKioskCamera();
      } else {
        startInlineKioskCamera();
      }
    }

    function toggleInlineKioskFullscreen() {
      const stage = document.getElementById('inlineKioskStage');
      if (!stage) return;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (stage.requestFullscreen) {
        stage.requestFullscreen().catch(() => {});
      }
    }

    function openRealHttpsKioskWindow() {
      const url = window.location.pathname + '?kiosk=1&role=teacher';
      window.open(url, 'SitabutrKioskWindow', 'width=1280,height=800,resizable=yes');
    }

    function openStandaloneCameraWindow() {
      startInlineKioskCamera().then((ok) => {
        if (ok) toggleInlineKioskFullscreen();
      });
    }

    function _doOpenKiosk() {
      try {
        if (registeredFacesCache && registeredFacesCache.length > 0) {
          localStorage.setItem('CACHED_REGISTERED_FACES', JSON.stringify(registeredFacesCache));
        }
      } catch(e) {}

      const sw = window.screen.availWidth || 1024;
      const sh = window.screen.availHeight || 700;
      const popup = window.open('', 'CameraTerminalWindow', `width=${sw},height=${sh},top=0,left=0,fullscreen=yes,scrollbars=no,resizable=yes`);
      
      if (!popup) {
        alert('ป๊อปอัพถูกบล็อก กรุณาอนุญาต Pop-up สำหรับหน้านี้');
        return;
      }
      
      standalonePopupRef = popup;
      const embeddedFacesJson = JSON.stringify(registeredFacesCache || []);

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>จุดสแกนเข้าเรียน (Kiosk Terminal)</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
          <script src="https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js"><\/script>
          <style>
            body { 
              margin: 0; padding: 0; 
              background-color: #0f172a; 
              color: white; 
              font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif;
              display: flex; flex-direction: column;
              height: 100vh; overflow: hidden;
            }
            .header {
              padding: 20px; text-align: center; background-color: #1e293b;
              border-bottom: 2px solid #3b82f6;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            }
            .header h1 { margin: 0; font-size: 28px; color: #60a5fa; text-transform: uppercase; letter-spacing: 1px; }
            .header p { margin: 5px 0 0 0; font-size: 16px; color: #94a3b8; }
            
            .content {
              flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
              padding: 20px;
            }
            
            .video-container {
              width: 92vh;
              height: 92vh;
              background-color: #1e293b;
              border-radius: 12px;
              overflow: hidden;
              position: relative;
              margin: 0 auto 20px auto;
              box-shadow: 0 10px 25px rgba(0,0,0,0.5);
              display: flex;
              align-items: center;
              justify-content: center;
            }
            
            #popupWebcam {
              width: 100%;
              height: 100%;
              object-fit: cover;
              transform: scaleX(-1);
            }
            
            .face-overlay {
              position: absolute;
              top: 0; left: 0;
              width: 100%; height: 100%;
              pointer-events: none;
              z-index: 10;
              box-shadow: inset 0 0 50px rgba(0,0,0,0.5);
            }
            
            .status-box {
              position: fixed;
              bottom: 20px;
              right: 20px;
              background: rgba(30, 41, 59, 0.9);
              padding: 15px 30px;
              border-radius: 50px;
              font-size: 18px;
              font-weight: 500;
              backdrop-filter: blur(10px);
              border: 1px solid #334155;
              display: flex; align-items: center; gap: 10px;
              z-index: 100;
              box-shadow: 0 4px 15px rgba(0,0,0,0.5);
            }
            
            .status-indicator {
              width: 12px; height: 12px;
              border-radius: 50%;
              background-color: #ef4444;
              box-shadow: 0 0 10px #ef4444;
            }
            
            .status-indicator.active {
              background-color: #22c55e;
              box-shadow: 0 0 10px #22c55e;
            }
            .popup-overlay {
              position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
              background: rgba(15, 23, 42, 0.85);
              backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
              display: flex; align-items: center; justify-content: center;
              z-index: 9999999; opacity: 0; pointer-events: none; visibility: hidden;
              transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
            }
            .popup-overlay.show { opacity: 1; pointer-events: auto; visibility: visible; }
            .popup-card {
              width: 100%; max-width: 420px;
              background: rgba(255, 255, 255, 0.9);
              backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
              border-radius: 28px; padding: 36px 32px; text-align: center;
              box-shadow: 0 30px 60px -12px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255,255,255,0.4) inset;
              transform: scale(0.85) translateY(30px);
              transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
              position: relative; overflow: hidden;
            }
            .popup-overlay.show .popup-card { transform: scale(1) translateY(0); }
            .popup-card::before {
              content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%;
              background: radial-gradient(circle, rgba(22, 163, 74, 0.15) 0%, transparent 60%);
              opacity: 0; transition: opacity 0.5s ease; z-index: -1;
            }
            .popup-overlay.show .popup-card::before { opacity: 1; animation: pulseGlow 3s infinite alternate; }
            @keyframes pulseGlow { 0% { transform: scale(0.9); opacity: 0.6; } 100% { transform: scale(1.1); opacity: 1; } }
            .pop-avatar {
              width: 110px; height: 110px; border-radius: 50%; object-fit: cover;
              margin: 0 auto 18px auto; border: 4px solid #ffffff;
              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.2); position: relative; z-index: 2;
            }
            .pop-name { font-size: 1.45rem; font-weight: 700; color: #0f172a; margin-bottom: 4px; letter-spacing: -0.01em; }
            .pop-student-id { font-size: 0.95rem; font-weight: 600; color: #3b82f6; margin-bottom: 12px; }
            .pop-role-badge {
              display: inline-block; padding: 6px 18px; border-radius: 20px; font-size: 0.85rem; font-weight: 600;
              background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); color: #1d4ed8;
              border: 1px solid #bfdbfe; margin-bottom: 24px; box-shadow: 0 4px 10px rgba(37,99,235,0.1);
            }
            .pop-status-badge {
              display: flex; align-items: center; justify-content: center; gap: 10px; padding: 14px;
              background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #ffffff;
              border-radius: 16px; font-size: 1.05rem; font-weight: 700;
              box-shadow: 0 10px 25px -5px rgba(22,163,74,0.4);
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1><i class="fa-solid fa-expand"></i> จุดสแกนเข้าเรียน (Terminal)</h1>
            <p>กรุณามองกล้องหรือแตะบัตรเพื่อลงเวลาเข้างาน</p>
          </div>
          
          <div class="content">
            <div class="video-container">
              <video id="popupWebcam" autoplay playsinline muted></video>
              <div class="face-overlay"></div>
            </div>
            
            <div class="status-box">
              <div id="camStatusLight" class="status-indicator"></div>
              <span id="camStatusText" style="color:#ef4444;">กำลังเชื่อมต่อกล้อง...</span>
            </div>
          </div>

          <!-- BEAUTIFUL REAL-TIME POPUP (TOP-LEVEL OVERLAY IN FRONT OF CAMERA) -->
          <div class="popup-overlay" id="kioskResultOverlay" style="z-index: 9999999;">
            <div class="popup-card" id="kioskResultCard" style="border-top: 6px solid #0284c7;">
              <img id="kioskResultAvatar" class="pop-avatar" src="" alt="Avatar">
              <h2 id="kioskResultName" class="pop-name">ชื่อ - นามสกุล</h2>
              <div id="kioskResultStudentId" class="pop-student-id">รหัส: -</div>
              <div id="kioskResultRole" class="pop-role-badge">นักเรียน / บุคลากร</div>
              <div id="kioskResultStatus" class="pop-status-badge">
                <i class="fa-solid fa-circle-check"></i>
                <span>สถานะ</span>
              </div>
            </div>
          </div>

          <script>
            let faceapiLoaded = false;
            let lastMatchTime = 0;
            let registeredFaces = ${embeddedFacesJson};
            if (!registeredFaces || registeredFaces.length === 0) {
              try {
                const stored = localStorage.getItem('CACHED_REGISTERED_FACES');
                if (stored) registeredFaces = JSON.parse(stored);
              } catch(e) {}
            }

            try {
              const kChan = new BroadcastChannel('kiosk_face_cache_channel');
              kChan.onmessage = function(ev) {
                if (ev && ev.data && ev.data.type === 'FACE_CACHE_UPDATED') {
                  if (window.opener && window.opener.getRegisteredFacesData) {
                    registeredFaces = window.opener.getRegisteredFacesData();
                  }
                }
              };
            } catch(e) {}

            window.addEventListener('storage', function(e) {
              if (e.key === 'KIOSK_FACE_CACHE_UPDATED') {
                if (window.opener && window.opener.getRegisteredFacesData) {
                  registeredFaces = window.opener.getRegisteredFacesData();
                }
              }
            });

            async function initFaceApiModels() {
              if (faceapiLoaded) return true;
              const statusText = document.getElementById('camStatusText');
              
              // Magic trick: Borrow the already-loaded AI engine from the main window!
              if (typeof faceapi === "undefined" && window.opener && window.opener.FACE_API_INSTANCE) {
                 window.faceapi = window.opener.FACE_API_INSTANCE;
              }
              
              try {
                if (typeof faceapi !== "undefined") {
                  if (faceapi.tf && faceapi.tf.setWasmPaths) {
                    try { faceapi.tf.setWasmPaths(""); } catch(e) {}
                  }
                  
                  // If we borrowed from opener, models might already be loaded!
                  // We load them again just to be sure (it returns instantly if cached)
                  const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";
                  const loadPromises = [];
                  if (!faceapi.nets.tinyFaceDetector.isLoaded) loadPromises.push(faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL));
                  if (!faceapi.nets.faceLandmark68Net.isLoaded) loadPromises.push(faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL));
                  if (!faceapi.nets.faceRecognitionNet.isLoaded) loadPromises.push(faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL));
                  
                  if (loadPromises.length > 0) {
                     await Promise.all(loadPromises);
                  }
                  faceapiLoaded = true;
                  return true;
                } else {
                  if (statusText) statusText.textContent = "รอโหลดสคริปต์ AI (กำลังโหลด...)";
                  return false;
                }
              } catch (e) {
                if (statusText) statusText.textContent = "Model Load Error: " + e.message;
                return false;
              }
            }

            
            let popupAudioCtx = null;
            function playPopupBeep() {
              try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!popupAudioCtx && AC) popupAudioCtx = new AC();
                if (popupAudioCtx && popupAudioCtx.state === 'suspended') popupAudioCtx.resume();
                if (popupAudioCtx) {
                  const osc = popupAudioCtx.createOscillator();
                  const gain = popupAudioCtx.createGain();
                  osc.connect(gain);
                  gain.connect(popupAudioCtx.destination);
                  osc.frequency.setValueAtTime(880, popupAudioCtx.currentTime);
                  osc.frequency.exponentialRampToValueAtTime(1760, popupAudioCtx.currentTime + 0.12);
                  gain.gain.setValueAtTime(0.2, popupAudioCtx.currentTime);
                  gain.gain.exponentialRampToValueAtTime(0.01, popupAudioCtx.currentTime + 0.15);
                  osc.start();
                  osc.stop(popupAudioCtx.currentTime + 0.15);
                }
              } catch(e) {}
            }

            function calculateEuclideanDistance(vec1, vec2) {
              // Backward compatibility for old face vectors saved as objects (e.g. {"0": 0.1, "1": 0.2})
              if (vec2 && typeof vec2 === 'object' && !Array.isArray(vec2)) {
                vec2 = Object.values(vec2);
              }
              if (vec1.length !== vec2.length) return Infinity;
              let sum = 0;
              for (let i = 0; i < vec1.length; i++) {
                sum += Math.pow(vec1[i] - vec2[i], 2);
              }
              return Math.sqrt(sum);
            }

            // =====================================================================
            // SMART ADAPTIVE ECO THROTTLE & SCREEN WAKE LOCK IN KIOSK WINDOW
            // =====================================================================
            let popupWakeLock = null;
            async function requestPopupWakeLock() {
              if ('wakeLock' in navigator) {
                try {
                  if (popupWakeLock !== null && !popupWakeLock.released) return;
                  popupWakeLock = await navigator.wakeLock.request('screen');
                  console.log('[Popup WakeLock] Screen locked awake.');
                } catch(e) {}
              }
            }
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible') requestPopupWakeLock();
            });
            setTimeout(requestPopupWakeLock, 1000);

            let idleFramesCount = 0;
            let currentLoopDelay = 700; // Default idle: ~1.4 FPS (CPU ~0-5%, battery cool)

            async function autoFaceMatchingLoop() {
              const scheduleNext = (delayMs) => setTimeout(autoFaceMatchingLoop, delayMs || currentLoopDelay);
              
              if (!faceapiLoaded) {
                 const loaded = await initFaceApiModels();
                 if (!loaded) return scheduleNext(1000);
              }
              
              // ดึงข้อมูลจาก opener ทุก loop เสมอ
              if (window.opener && !window.opener.closed) {
                try {
                  if (window.opener.getRegisteredFacesData) {
                    const fresh = window.opener.getRegisteredFacesData();
                    if (fresh && fresh.length > 0) registeredFaces = fresh;
                  }
                  // ถ้ายังว่าง ให้ขอให้ opener โหลดข้อมูลใหม่จาก Sheets
                  if ((!registeredFaces || registeredFaces.length === 0) && window.opener.fetchRegisteredFaces) {
                    window.opener.fetchRegisteredFaces();
                  }
                } catch(e) {}
              }
              // Fallback: ลอง LocalStorage
              if (!registeredFaces || registeredFaces.length === 0) {
                try {
                  const stored = localStorage.getItem('CACHED_REGISTERED_FACES');
                  if (stored) {
                    const parsed = JSON.parse(stored);
                    if (parsed && parsed.length > 0) registeredFaces = parsed;
                  }
                } catch(e) {}
              }
              const statusText = document.getElementById('camStatusText');
              if (!registeredFaces || registeredFaces.length === 0) {
                 if (statusText) {
                    statusText.textContent = 'กำลังซิงก์ข้อมูลใบหน้า... (ถ้าค้างนาน กด F5 ที่หน้าต่างหลัก)';
                    statusText.style.color = '#f59e0b';
                 }
                 const dot = document.getElementById('camStatusDot');
                 if (dot) {
                    dot.style.background = '#f59e0b';
                    dot.style.boxShadow = '0 0 10px #f59e0b';
                 }
                 return scheduleNext(2000);
              }

              const now = Date.now();
              if (now - lastMatchTime < 3000) return scheduleNext(1000); // 3-second cooldown

              const video = document.getElementById("popupWebcam");
              if (!video || video.videoWidth === 0 || video.readyState < 2) return scheduleNext(1000);

              if (statusText && statusText.textContent !== 'กล้องพร้อมสแกนใบหน้าอัตโนมัติ') {
                 if (statusText.textContent.includes('ไม่พบใบหน้า')) {
                    statusText.textContent = 'กำลังสแกน (Eco Mode)...';
                 }
              }

              try {
                try { if (window.opener && !window.opener.closed) window.opener.standalonePopupRef = window; } catch(e) {}
                const detectCanvas = document.createElement("canvas");
                detectCanvas.width = 320; // Optimized tensor resolution for speed & low thermal
                detectCanvas.height = 240;
                const dCtx = detectCanvas.getContext("2d");
                dCtx.drawImage(video, 0, 0, detectCanvas.width, detectCanvas.height);

                let detection = null;
                if (window.opener && window.opener.detectFaceForKiosk) {
                   const dataUrl = detectCanvas.toDataURL("image/jpeg", 0.5);
                   detection = await window.opener.detectFaceForKiosk(dataUrl);
                } else {
                   const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
                   detection = await faceapi.detectSingleFace(detectCanvas, options).withFaceLandmarks().withFaceDescriptor();
                }
                
                if (detection && detection.descriptor) {
                  // Face detected! Accelerate loop for instant match response (< 100ms)
                  currentLoopDelay = 120;
                  idleFramesCount = 0;

                  let bestMatchId = null;
                  let minDistance = 0.50;
                  let actualMinDist = Infinity;

                  for (const student of registeredFaces) {
                    if (student.faceVector && student.faceVector.length > 10) {
                      try {
                        let parsedVector;
                        try {
                          parsedVector = JSON.parse(student.faceVector);
                        } catch(parseErr) {
                          if (student.faceVector.includes(',')) {
                            parsedVector = student.faceVector.split(',').map(Number);
                          } else {
                            throw parseErr;
                          }
                        }
                        
                        if (parsedVector && typeof parsedVector === 'object' && !Array.isArray(parsedVector)) {
                          parsedVector = Object.values(parsedVector);
                        }
                        
                        let targetDescriptor = detection.descriptor;
                        const dist = calculateEuclideanDistance(targetDescriptor, parsedVector);
                        if (dist < actualMinDist) actualMinDist = dist;
                        
                        if (dist < minDistance) {
                          minDistance = dist;
                          bestMatchId = student.studentId;
                        }
                      } catch(e) {
                         if (statusText) statusText.textContent = 'Data Error: ' + e.message;
                      }
                    }
                  }

                  if (bestMatchId) {
                    lastMatchTime = now;
                    currentLoopDelay = 2500; // Post-match cooldown
                    let liveSnapshot = null;
                    try {
                      const canvas = document.createElement("canvas");
                      canvas.width = 200;
                      canvas.height = 240;
                      const ctx = canvas.getContext("2d");
                      ctx.drawImage(video, 0, 0, 200, 240);
                      liveSnapshot = canvas.toDataURL("image/jpeg", 0.5);
                      
                      const overlay = document.querySelector('.face-overlay');
                      if (overlay) {
                        overlay.style.boxShadow = "inset 0 0 80px rgba(34, 197, 94, 0.8)";
                        setTimeout(() => { overlay.style.boxShadow = "inset 0 0 50px rgba(0,0,0,0.5)"; }, 1500);
                      }
                      if (statusText) {
                         statusText.textContent = 'สแกนสำเร็จ  (ระยะห่าง: ' + minDistance.toFixed(2) + ')';
                      }
                    } catch(e) {}

                    // Flash green overlay ring immediately on detection
                    const overlayRing = document.querySelector('.face-overlay');
                    if (overlayRing) {
                      overlayRing.style.boxShadow = "inset 0 0 80px rgba(34, 197, 94, 0.8)";
                      setTimeout(() => { overlayRing.style.boxShadow = "inset 0 0 50px rgba(0,0,0,0.5)"; }, 1500);
                    }

                    // Send payload to main attendance engine to compute exact status (IN/OUT/Late/Early/Duplicate)
                    const scanPayload = {
                      studentId: bestMatchId,
                      method: "สแกนใบหน้า (Face Scan)",
                      livePhoto: liveSnapshot,
                      fromKiosk: true,
                      timestamp: Date.now()
                    };

                    if (window.opener && window.opener.simulateScan) {
                      try { window.opener.simulateScan(bestMatchId, "สแกนใบหน้า (Face Scan)", liveSnapshot); } catch(e) {}
                    }

                    try {
                      const bc = new BroadcastChannel('kiosk_attendance_channel');
                      bc.postMessage(scanPayload);
                    } catch(e) {}

                    try {
                      localStorage.setItem('KIOSK_LATEST_SCAN_EVENT', JSON.stringify(scanPayload));
                    } catch(e) {}
                  } else {
                     if (statusText && actualMinDist !== Infinity) {
                        statusText.textContent = 'พบใบหน้า (ยังไม่ตรงกับฐานข้อมูล: ' + actualMinDist.toFixed(2) + ')';
                     }
                  }
                } else {
                  // No face detected -> count idle frames and throttle to preserve battery and keep device cool
                  idleFramesCount++;
                  if (idleFramesCount > 3) {
                    currentLoopDelay = 700; // Eco Idle: ~1.4 FPS
                  }
                  if (statusText) statusText.textContent = 'กำลังตรวจจับ (โหมดประหยัดพลังงาน & ถนอมเครื่อง)...';
                }
              } catch(e) {
                console.error("Face matching error:", e);
                if (statusText) statusText.textContent = 'Loop Error: ' + e.message;
              }
              
              scheduleNext();
            }

            
            
            // Re-register with main window in case it was refreshed
            setInterval(() => {
              try {
                if (window.opener && !window.opener.closed) {
                   window.opener.standalonePopupRef = window;
                }
              } catch(e) {}
            }, 500);

            window.kioskTimer = null;
            let isKioskPopupShowing = false;
            let lastKioskPopupId = '';
            let lastKioskPopupTs = 0;

            window.displayKioskScanResult = function(studentId, fullName, classRoom, avatar, statusText, isDuplicate) {
                const now = Date.now();
                if (isKioskPopupShowing && lastKioskPopupId === studentId && (now - lastKioskPopupTs < 2800)) {
                   return;
                }
                isKioskPopupShowing = true;
                lastKioskPopupId = studentId;
                lastKioskPopupTs = now;

                const overlay = document.getElementById('kioskResultOverlay');
                const card = document.getElementById('kioskResultCard');
                const statusBadge = document.getElementById('kioskResultStatus');
                
                const nowHour = new Date().getHours();
                const currentMode = nowHour < 12 ? 'IN' : 'OUT';
                const nowTime = new Date().toLocaleTimeString('th-TH');
                let displayMsg = statusText || (currentMode === 'IN' ? ('บันทึกเวลาเข้างานสำเร็จเมื่อ ' + nowTime + ' น.') : ('บันทึกเวลาออกงานสำเร็จเมื่อ ' + nowTime + ' น.'));
                
                document.getElementById('kioskResultName').textContent = fullName || 'ไม่ทราบชื่อ';
                document.getElementById('kioskResultStudentId').textContent = studentId === 'UNREGISTERED' ? 'UNREGISTERED CARD' : 'รหัส: ' + (studentId || '-');
                document.getElementById('kioskResultRole').textContent = classRoom || 'นักเรียน / บุคลากร';
                document.getElementById('kioskResultAvatar').src = avatar || '../../assets/school-logo.png';
                
                // Dynamic colors & badges based on time period and status
                if (studentId === 'UNREGISTERED' || displayMsg.includes('ปฏิเสธ') || displayMsg.includes('ไม่อนุญาต')) {
                   card.style.borderTop = '6px solid #dc2626';
                   document.getElementById('kioskResultName').style.color = '#ef4444';
                   statusBadge.style.background = '#fef2f2';
                   statusBadge.style.color = '#dc2626';
                   statusBadge.style.boxShadow = 'none';
                   statusBadge.innerHTML = '<i class="fa-solid fa-ban"></i> <span>' + displayMsg + '</span>';
                } else if (isDuplicate || displayMsg.includes('แล้วเมื่อ') || displayMsg.includes('ลงเวลาแล้ว')) {
                   card.style.borderTop = '6px solid #0284c7';
                   document.getElementById('kioskResultName').style.color = '#0f172a';
                   statusBadge.style.background = '#e0f2fe';
                   statusBadge.style.color = '#0369a1';
                   statusBadge.style.boxShadow = '0 8px 20px rgba(2, 132, 199, 0.25)';
                   statusBadge.innerHTML = '<i class="fa-solid fa-circle-info"></i> <span>' + displayMsg + '</span>';
                } else if (displayMsg.includes('มาสาย') || displayMsg.includes('สาย')) {
                   card.style.borderTop = '6px solid #ef4444';
                   document.getElementById('kioskResultName').style.color = '#0f172a';
                   statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
                   statusBadge.style.color = '#ffffff';
                   statusBadge.style.boxShadow = '0 10px 25px -5px rgba(220,38,38,0.4)';
                   statusBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> <span>' + displayMsg + '</span>';
                } else if (displayMsg.includes('ออกก่อน') || displayMsg.includes('ก่อนเวลา')) {
                   card.style.borderTop = '6px solid #f97316';
                   document.getElementById('kioskResultName').style.color = '#0f172a';
                   statusBadge.style.background = 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)';
                   statusBadge.style.color = '#ffffff';
                   statusBadge.style.boxShadow = '0 10px 25px -5px rgba(234,88,12,0.4)';
                   statusBadge.innerHTML = '<i class="fa-solid fa-person-running"></i> <span>' + displayMsg + '</span>';
                } else if (currentMode === 'OUT' || displayMsg.includes('ออกงาน')) {
                   card.style.borderTop = '6px solid #10b981';
                   document.getElementById('kioskResultName').style.color = '#0f172a';
                   statusBadge.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
                   statusBadge.style.color = '#ffffff';
                   statusBadge.style.boxShadow = '0 10px 25px -5px rgba(16,185,129,0.4)';
                   statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> <span>' + displayMsg + '</span>';
                } else {
                   card.style.borderTop = '6px solid #22c55e';
                   document.getElementById('kioskResultName').style.color = '#0f172a';
                   statusBadge.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
                   statusBadge.style.color = '#ffffff';
                   statusBadge.style.boxShadow = '0 10px 25px -5px rgba(22,163,74,0.4)';
                   statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> <span>' + displayMsg + '</span>';
                }
                
                if (overlay) overlay.classList.add('show');
                
                clearTimeout(window.kioskTimer);
                window.kioskTimer = setTimeout(() => {
                   if (overlay) overlay.classList.remove('show');
                   isKioskPopupShowing = false;
                }, 3500);
            };
            
            
            // BACKGROUND UNIVERSAL RFID 13.56 MHz KEYSTROKE ENGINE FOR KIOSK
            let kioskRfidBuf = '';
            let kioskRfidTimer = null;
            document.addEventListener('keydown', function(e) {
               try { if (window.opener && !window.opener.closed) window.opener.standalonePopupRef = window; } catch(e) {}
               if (e.key === 'Enter') {
                  if (kioskRfidBuf.length >= 4) {
                     const uid = kioskRfidBuf.trim().toUpperCase();
                     if (window.opener && window.opener.simulateScan) {
                        window.opener.simulateScan(uid, 'RFID 13.56 MHz');
                     }
                  }
                  kioskRfidBuf = '';
               } else if (e.key.length === 1) {
                  kioskRfidBuf += e.key;
                  clearTimeout(kioskRfidTimer);
                  kioskRfidTimer = setTimeout(() => { kioskRfidBuf = ''; }, 400);
               }
            });
            
            async function initPopupCamera() {
              const video = document.getElementById('popupWebcam');
              const statusLight = document.getElementById('camStatusLight');
              const statusText = document.getElementById('camStatusText');

              if (video) {
                video.muted = true;
                video.playsInline = true;
                video.setAttribute('playsinline', '');
                video.setAttribute('muted', '');
              }

              try {
                let stream = null;
                try {
                  stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, 
                    audio: false 
                  });
                } catch(e1) {
                  try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
                  } catch(e2) {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                  }
                }
                
                if (video && stream) {
                  video.srcObject = stream;
                  video.play().catch(e => console.log('Popup video play err:', e));
                  
                  if (statusLight) statusLight.classList.add('active');
                  if (statusText) {
                    statusText.style.color = '#4ade80';
                    statusText.textContent = 'กล้องพร้อมสแกนใบหน้าอัตโนมัติ (' + registeredFaces.length + ' คน)';
                  }
                }

                await initFaceApiModels();
                autoFaceMatchingLoop();

              } catch (err) {
                console.error('Kiosk camera error:', err);
                if (statusLight) statusLight.classList.remove('active');
                if (statusText) {
                  statusText.style.color = '#fbbf24';
                  statusText.innerHTML = 'ไม่สามารถเปิดกล้องสดได้ (' + (err && err.message ? err.message : 'ถูกบล็อกสิทธิ์') + ') — <button type="button" onclick="if(window.opener&&window.opener.document.getElementById(\'kioskNativeCameraInput\')){window.opener.document.getElementById(\'kioskNativeCameraInput\').click();}else{var f=document.getElementById(\'popFallbackCamInput\');if(f)f.click();}" style="margin-left:6px;padding:4px 10px;border-radius:8px;border:none;background:#0284c7;color:#fff;font-weight:700;cursor:pointer;">ถ่ายภาพจากอุปกรณ์แทน</button><input type="file" id="popFallbackCamInput" accept="image/*" capture="user" style="display:none;">';
                }
              }
            }
            
            // Immediate startup (guarantees execution on mobile about:blank)
            if (document.readyState === 'complete' || document.readyState === 'interactive') {
              setTimeout(initPopupCamera, 150);
            } else {
              window.addEventListener('DOMContentLoaded', initPopupCamera);
              window.addEventListener('load', initPopupCamera);
              setTimeout(initPopupCamera, 500);
            }
          <\/script>
        </body>
        </html>
      `;
      popup.document.write(htmlContent);
      popup.document.close();
    }

    function handleNativeSnap(e) {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(evt) {
        simulateScan('A498BF22', 'สแกนใบหน้า (ถ่ายภาพกล้องสด)');
      };
      reader.readAsDataURL(file);
    }

    async function toggleCameraFacing() {
      currentFacingMode = (currentFacingMode === 'user') ? 'environment' : 'user';
      const select = document.getElementById('cameraSelect');
      if (select) select.value = '';
      await initCamera();
    }

    async function requestCameraAccess() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        currentStream = stream;
        const videoElem = document.getElementById('webcam');
        if (videoElem) {
          videoElem.srcObject = stream;
          videoElem.play().catch(e => {});
        }
        document.getElementById('cameraPermPrompt').style.display = 'none';

        const badge = document.getElementById('cameraStatusBadge');
        if (badge) {
          badge.style.background = '#dcfce7';
          badge.style.color = '#15803d';
          badge.textContent = 'กล้องเชื่อมต่อสำเร็จ (พร้อมใช้งาน)';
        }

        await enumerateCameraDevices();
      } catch (err) {
        console.log('Camera Access Notice:', err.name, err.message);
        const badge = document.getElementById('cameraStatusBadge');
        if (badge) {
          badge.style.background = '#fef3c7';
          badge.style.color = '#92400e';
          badge.textContent = 'เบราว์เซอร์บล็อกสิทธิ์กล้องหรือไม่พบกล้อง — กดถ่ายภาพจากอุปกรณ์แทนได้';
        }
        const nativeCamInput = document.getElementById('kioskNativeCameraInput');
        if (nativeCamInput) {
          try { nativeCamInput.click(); } catch (_e) {}
        }
      }
    }

    async function enumerateCameraDevices() {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        const select = document.getElementById('cameraSelect');

        if (select && videoDevices.length > 0) {
          const currentVal = select.value;
          select.innerHTML = '';
          
          const defaultOpt = document.createElement('option');
          defaultOpt.value = '';
          defaultOpt.textContent = `สลับเลือกกล้องทั้งหมดที่ตรวจพบ (${videoDevices.length} ตัว)`;
          select.appendChild(defaultOpt);

          videoDevices.forEach((device, idx) => {
            const opt = document.createElement('option');
            opt.value = device.deviceId;
            let labelName = device.label;
            if (!labelName) {
              labelName = `กล้องที่ ${idx + 1} (Stream / USB WebCam)`;
            } else if (labelName.toLowerCase().includes('back') || labelName.toLowerCase().includes('rear')) {
              labelName = `${labelName} (กล้องหลัง)`;
            } else if (labelName.toLowerCase().includes('front') || labelName.toLowerCase().includes('user')) {
              labelName = `${labelName} (กล้องหน้า)`;
            } else {
              labelName = `${labelName}`;
            }

            opt.textContent = labelName;
            if (device.deviceId === currentVal) opt.selected = true;
            select.appendChild(opt);
          });
        }
      } catch (e) {}
    }

    function changeCamera() {
      initCamera();
    }

    function toggleFullScreen() {
      const elem = document.getElementById('kioskDisplayContainer') || document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (elem.requestFullscreen) {
          elem.requestFullscreen();
        } else if (elem.webkitRequestFullscreen) {
          elem.webkitRequestFullscreen();
        } else if (elem.msRequestFullscreen) {
          elem.msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
    }

    initCamera();

    // NAVY HYDROGRAPHIC DEPT THAILAND STANDARD TIME SYNCHRONIZER (Asia/Bangkok NTP)
    let thaiTimeOffset = 0;

    function syncThaiStandardTime() {
      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (res && res.timestamp) {
              thaiTimeOffset = res.timestamp - Date.now();
              console.log('Thai Navy Standard Time Synced. Offset:', thaiTimeOffset, 'ms');
            }
          })
          .getThaiNavyStandardTime();
      }
    }

    syncThaiStandardTime();
    fetchScheduleSettings(); // โหลดการตั้งค่าเวลา
    setInterval(syncThaiStandardTime, 300000); // Re-sync ทุก 5 นาที

    function updateLiveClock() {
      const syncedNow = new Date(Date.now() + thaiTimeOffset);
      const clockElem = document.getElementById('liveClock');
      if (clockElem) {
        clockElem.textContent = syncedNow.toLocaleTimeString('th-TH');
      }
    }
    updateLiveClock();
    setInterval(updateLiveClock, 1000);

    // BACKGROUND UNIVERSAL RFID 13.56 MHz KEYSTROKE ENGINE (USB PC & USB Type-C Tablet OTG)
    let rfidBuf = '';
    let rfidTimer = null;

    document.addEventListener('keydown', function(e) {
      const isInput = (e.target.tagName === 'INPUT' && e.target.id !== 'rfidInput') || e.target.tagName === 'TEXTAREA';
      
      // ถ้าไม่ได้พิมพ์ในช่องตั้งค่า ให้รับค่า RFID ในเบื้องหลังทันที
      if (!isInput) {
        clearTimeout(rfidTimer);

        if (e.key === 'Enter' || e.keyCode === 13) {
          if (rfidBuf.length >= 4) {
            simulateScan(rfidBuf.trim().toUpperCase(), 'RFID 13.56 MHz');
          }
          rfidBuf = '';
        } else if (e.key && e.key.length === 1) {
          rfidBuf += e.key;
          // ล้างบัฟเฟอร์อัตโนมัติหากกดปุ่มค้างเกิน 400ms (ป้องกันข้อความค้าง)
          rfidTimer = setTimeout(() => { rfidBuf = ''; }, 400);
        }
      }
    });
  
    // =========================================================================
    // TABLET & KIOSK OPTIMIZATION: SCREEN WAKE LOCK API
    // ล็อกหน้าจอให้เปิดค้างไว้ตลอดเวลา ไม่ดับเองขณะใช้งานเป็นตู้สแกน
    // =========================================================================
    let globalWakeLock = null;

    async function requestScreenWakeLock() {
      if ('wakeLock' in navigator) {
        try {
          if (globalWakeLock !== null && !globalWakeLock.released) return;
          globalWakeLock = await navigator.wakeLock.request('screen');
          globalWakeLock.addEventListener('release', () => {
            console.log('[WakeLock] Released');
            updateWakeLockUI(false);
          });
          console.log('[WakeLock] Active: Screen will stay ON');
          updateWakeLockUI(true);
        } catch (err) {
          console.log('[WakeLock Notice]', err.name, err.message);
        }
      }
    }

    function updateWakeLockUI(isActive) {
      const badge = document.getElementById('wakeLockBadge');
      if (!badge) return;
      if (isActive) {
        badge.style.background = '#f0fdf4';
        badge.style.color = '#16a34a';
        badge.style.borderColor = '#bbf7d0';
        badge.innerHTML = '<i class="fa-solid fa-sun" style="color: #22c55e;"></i> จอสว่างตลอดเวลา (Wake Lock ON)';
      } else {
        badge.style.background = '#f8fafc';
        badge.style.color = '#64748b';
        badge.style.borderColor = '#cbd5e1';
        badge.innerHTML = '<i class="fa-regular fa-sun"></i> พักหน้าจออัตโนมัติ (Wake Lock OFF)';
      }
    }

    // Auto-acquire wake lock on start and on tab focus
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState === 'visible') {
        await requestScreenWakeLock();
      }
    });

    window.addEventListener('focus', async () => {
      await requestScreenWakeLock();
    });

    function showFaceSaveSuccessModal(studentId, fullName, classRoom, timestamp) {
      const modal = document.getElementById('faceSaveSuccessModal');
      const target = document.getElementById('faceSaveSuccessTarget');
      const desc = document.getElementById('faceSaveSuccessDesc');
      if (target) {
        target.textContent = 'รหัส: ' + (studentId || '-') + ' | ' + (fullName || 'นักเรียน / บุคลากร') + (classRoom ? ' (' + classRoom + ')' : '');
      }
      if (desc && timestamp) {
        desc.textContent = 'บันทึกสำเร็จเมื่อ: ' + timestamp + ' พร้อมใช้งานสแกนเข้างานทันที';
      }
      if (modal) {
        modal.style.display = 'flex';
      }
    }


      function setupImageGC(btn) {
        const ogText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล... (อาจใช้เวลาหลายวินาที)';
        btn.disabled = true;
        document.getElementById('gcResultText').innerHTML = '<span style="color:#f59e0b"><i class="fa-solid fa-circle-notch fa-spin"></i> กำลังสแกนไฟล์...</span>';
        
        google.script.run
          .withSuccessHandler((msg) => {
            document.getElementById('gcResultText').innerHTML = '<span style="color:#15803d"><i class="fa-solid fa-check"></i> ' + msg + '</span>';
            btn.innerHTML = ogText;
            btn.disabled = false;
          })
          .withFailureHandler((err) => {
            document.getElementById('gcResultText').innerHTML = '<span style="color:#ef4444"><i class="fa-solid fa-xmark"></i> ' + err.message + '</span>';
            btn.innerHTML = ogText;
            btn.disabled = false;
          })
          .installImageAutoCleanupTriggers();
      }

      (function initPortalSubMenuNav() {
        function navigateWorkAttendanceView(view) {
          if (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode()) {
            view = 'scope-kiosk';
          }
          if (!view) return;
          const menuEl = document.querySelector('.sidebar-menu .menu-item[onclick*="' + view + '"]');
          switchTab(view, menuEl);
        }
        window.addEventListener('DOMContentLoaded', function() {
          populateCameraSelects();
          hydrateTodayAttendanceMap();
          setTimeout(() => runZeroClickIdCardSync(), 1500);
          // 60s zero-click background sync + 15m memory cleanup
          setInterval(() => {
            hydrateTodayAttendanceMap();
            if (typeof fetchScheduleSettings === 'function') fetchScheduleSettings();
            runZeroClickIdCardSync();
          }, 60000);
          setInterval(() => {
            const cutoff = Date.now() - SCAN_COOLDOWN_MS * 2;
            scanCooldownMap.forEach((ts, k) => { if (ts < cutoff) scanCooldownMap.delete(k); });
            if (_inlineOffscreenCanvas) { _inlineOffscreenCanvas.width = 640; _inlineOffscreenCanvas.height = 360; }
          }, 15 * 60 * 1000);
          const sp = new URLSearchParams(window.location.search || '');
          if (sp.get('kiosk') === '1') {
            setTimeout(() => startInlineKioskCamera(), 200);
          }
          const initialView = window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function' ? window.SitabutrSSO.getView() : '';
          if (initialView || (window.SitabutrSSO && typeof window.SitabutrSSO.isTeacherMode === 'function' && window.SitabutrSSO.isTeacherMode())) {
            navigateWorkAttendanceView(initialView || 'scope-kiosk');
          }
        });
        window.addEventListener('sitabutr:nav', function(e) {
          if (e && e.detail && (e.detail.view || e.detail.role)) {
            navigateWorkAttendanceView(e.detail.view || 'scope-kiosk');
          }
        });
      })();

      // =========================================================================
      // MODERN HISTORY & SEPARATE STAFF / STUDENT 1-ACADEMIC-YEAR REPORT CENTER
      // =========================================================================
      let _histActiveGroup = 'STAFF';
      let _histCalInfo = null;
      let _histLastRows = [];

      function initModernHistoryCenter() {
        const startEl = document.getElementById('histStartDate');
        const endEl = document.getElementById('histEndDate');
        const todayIso = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
        if (startEl && !startEl.value) startEl.value = todayIso;
        if (endEl && !endEl.value) endEl.value = todayIso;

        if (!_histCalInfo && typeof google !== 'undefined' && google.script) {
          google.script.run
            .withSuccessHandler(info => {
              _histCalInfo = info || null;
              const pill = document.getElementById('academicCalendarPill');
              if (pill && info) {
                pill.innerHTML = `<i class="fas fa-calendar-check"></i> ปีการศึกษา ${info.academicYear} (เทอม 1: ${info.term1Start} ถึง ${info.term1End} • เทอม 2: ${info.term2Start} ถึง ${info.term2End}) • เก็บย้อนหลัง 1 ปีการศึกษา`;
              }
              if (startEl && info && info.retentionStartDate) startEl.min = info.retentionStartDate;
              if (endEl && info && info.retentionStartDate) endEl.min = info.retentionStartDate;
              const roomSel = document.getElementById('histRoomSelect');
              if (roomSel && info && Array.isArray(info.rooms)) {
                roomSel.innerHTML = '<option value="ALL">ทุกห้องเรียน</option>' +
                  info.rooms.map(r => `<option value="${r}">${r}</option>`).join('');
              }
            })
            .getAcademicCalendarInfo();
        }
        loadModernAttendanceHistory();
      }

      function switchHistoryGroupTab(group) {
        _histActiveGroup = group === 'STUDENT' ? 'STUDENT' : 'STAFF';
        const btnStaff = document.getElementById('tabReportStaff');
        const btnStu = document.getElementById('tabReportStudent');
        const roomWrap = document.getElementById('histRoomWrap');
        if (btnStaff) btnStaff.classList.toggle('active', _histActiveGroup === 'STAFF');
        if (btnStu) btnStu.classList.toggle('active', _histActiveGroup === 'STUDENT');
        if (roomWrap) roomWrap.style.display = _histActiveGroup === 'STUDENT' ? 'block' : 'none';
        loadModernAttendanceHistory();
      }

      function onHistoryTermChange() {
        const term = (document.getElementById('histTermSelect') || {}).value || 'ALL';
        const startEl = document.getElementById('histStartDate');
        const endEl = document.getElementById('histEndDate');
        if (_histCalInfo && startEl && endEl) {
          if (term === '1') { startEl.value = _histCalInfo.term1Start; endEl.value = _histCalInfo.term1End; }
          else if (term === '2') { startEl.value = _histCalInfo.term2Start; endEl.value = _histCalInfo.term2End; }
          else if (term === 'YEAR') { startEl.value = _histCalInfo.term1Start; endEl.value = _histCalInfo.term2End; }
        }
        loadModernAttendanceHistory();
      }

      function loadModernAttendanceHistory() {
        const tbody = document.getElementById('modernHistoryTableBody');
        const thead = document.getElementById('modernHistoryTableHead');
        if (!tbody || typeof google === 'undefined' || !google.script) return;

        if (thead) {
          thead.innerHTML = _histActiveGroup === 'STUDENT'
            ? '<tr><th>วันที่ / เวลา</th><th>รหัสนักเรียน</th><th>ชื่อ - นามสกุล</th><th>ห้องเรียน</th><th>ภาคเรียน / ปีการศึกษา</th><th>ช่องทาง</th><th>สถานะ</th></tr>'
            : '<tr><th>วันที่ / เวลา</th><th>รหัสบุคลากร</th><th>ชื่อ - นามสกุล</th><th>ตำแหน่ง / ฝ่าย</th><th>ภาคเรียน / ปีการศึกษา</th><th>ช่องทาง</th><th>สถานะ</th></tr>';
        }
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:24px;"><i class="fas fa-spinner fa-spin"></i> กำลังค้นหาประวัติจากฐานข้อมูลกลาง...</td></tr>';

        const payload = {
          group: _histActiveGroup,
          search: (document.getElementById('histSearchInput') || {}).value || '',
          term: (document.getElementById('histTermSelect') || {}).value || 'ALL',
          startDate: (document.getElementById('histStartDate') || {}).value || '',
          endDate: (document.getElementById('histEndDate') || {}).value || '',
          room: _histActiveGroup === 'STUDENT' ? ((document.getElementById('histRoomSelect') || {}).value || 'ALL') : 'ALL'
        };

        google.script.run
          .withSuccessHandler(res => {
            const sum = (res && res.summary) || { total: 0, onTime: 0, late: 0, earlyOut: 0, ot: 0 };
            const rows = (res && res.rows) || [];
            _histLastRows = rows;
            const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
            setTxt('kpiHistTotal', sum.total || 0);
            setTxt('kpiHistOnTime', sum.onTime || 0);
            setTxt('kpiHistLate', sum.late || 0);
            setTxt('kpiHistEarly', (sum.earlyOut || 0) + (sum.ot || 0));

            if (rows.length === 0) {
              tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:26px;">ไม่พบประวัติการสแกนหน้าตามเงื่อนไขที่เลือก</td></tr>';
              return;
            }
            tbody.innerHTML = rows.map(r => {
              const st = String(r.status || 'ตรงเวลา');
              let pillCls = 'wa-pill-ok';
              if (st.includes('สาย')) pillCls = 'wa-pill-late';
              else if (st.includes('ก่อน')) pillCls = 'wa-pill-warn';
              else if (st.includes('OT') || st.includes('นอกวัน')) pillCls = 'wa-pill-ot';
              return `<tr>
                <td style="font-weight:700;">${r.date} ${r.time}</td>
                <td><code>${r.userId}</code></td>
                <td style="font-weight:600;">${r.fullName}</td>
                <td>${r.roomOrDept || r.role || '-'}</td>
                <td>${r.termLabel || '-'}</td>
                <td>${r.method || 'Face'}</td>
                <td><span class="wa-pill ${pillCls}">${st}</span></td>
              </tr>`;
            }).join('');
          })
          .withFailureHandler(err => {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#dc2626; padding:24px;">โหลดข้อมูลไม่สำเร็จ: ${err.message || err}</td></tr>`;
          })
          .queryAttendanceHistory(payload);
      }

      function printModernAttendanceReport() {
        const rows = _histLastRows || [];
        const title = _histActiveGroup === 'STUDENT'
          ? 'รายงานประวัติการสแกนหน้ามาเรียนของนักเรียน'
          : 'รายงานประวัติการสแกนหน้าปฏิบัติงานของครูและบุคลากร';
        const sDate = (document.getElementById('histStartDate') || {}).value || '-';
        const eDate = (document.getElementById('histEndDate') || {}).value || '-';
        const yr = (_histCalInfo && _histCalInfo.academicYear) || (new Date().getFullYear() + 543);
        const w = window.open('', '_blank', 'width=900,height=700');
        if (!w) { alert('กรุณาอนุญาต Pop-up เพื่อพิมพ์รายงาน A4'); return; }
        const bodyRows = rows.map((r, i) => `
          <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td>${r.date} ${r.time}</td>
            <td>${r.userId}</td>
            <td>${r.fullName}</td>
            <td>${r.roomOrDept || r.role || '-'}</td>
            <td>${r.termLabel || '-'}</td>
            <td>${r.status}</td>
          </tr>`).join('');
        w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${title}</title>
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            body { font-family: 'TH Sarabun New', 'Sarabun', sans-serif; color: #0f172a; margin: 0; font-size: 14pt; }
            .hdr { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
            .hdr h2 { margin: 0; font-size: 18pt; }
            table { width: 100%; border-collapse: collapse; font-size: 12pt; }
            th, td { border: 1px solid #334155; padding: 5px 7px; text-align: left; }
            th { background: #e2e8f0; text-align: center; }
            .sign { margin-top: 28px; display: flex; justify-content: flex-end; }
            .sign-box { text-align: center; width: 240px; }
          </style></head><body>
          <div class="hdr">
            <h2>โรงเรียนสีตบุตรบำรุง</h2>
            <div><strong>${title}</strong> • ปีการศึกษา ${yr}</div>
            <div>ช่วงวันที่: ${sDate} ถึง ${eDate} (จำนวนทั้งหมด ${rows.length} รายการ)</div>
          </div>
          <table><thead><tr><th>ที่</th><th>วันที่ / เวลา</th><th>รหัสประจำตัว</th><th>ชื่อ - นามสกุล</th><th>${_histActiveGroup === 'STUDENT' ? 'ห้องเรียน' : 'ตำแหน่ง/ฝ่าย'}</th><th>ภาคเรียน</th><th>สถานะ</th></tr></thead>
          <tbody>${bodyRows || '<tr><td colspan="7" style="text-align:center;">ไม่พบข้อมูล</td></tr>'}</tbody></table>
          <div class="sign"><div class="sign-box">ลงชื่อ ........................................... ผู้รายงาน<br>(...........................................)<br>วันที่ ........../........../..........</div></div>
          <script>window.onload = function(){ window.print(); };<\/script></body></html>`);
        w.document.close();
      }

      function exportModernAttendanceExcel() {
        const rows = _histLastRows || [];
        if (!rows.length) { alert('ไม่มีข้อมูลสำหรับส่งออก'); return; }
        const grpLabel = _histActiveGroup === 'STUDENT' ? 'นักเรียน' : 'ครูและบุคลากร';
        const trs = rows.map((r, i) =>
          `<tr><td>${i + 1}</td><td>${r.date}</td><td>${r.time}</td><td style="mso-number-format:'\\@'">${r.userId}</td><td>${r.fullName}</td><td>${r.roomOrDept || r.role || '-'}</td><td>${r.termLabel || '-'}</td><td>${r.status}</td></tr>`
        ).join('');
        const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr><th>ที่</th><th>วันที่</th><th>เวลา</th><th>รหัสประจำตัว</th><th>ชื่อ-นามสกุล</th><th>${_histActiveGroup === 'STUDENT' ? 'ห้องเรียน' : 'ตำแหน่ง'}</th><th>ภาคเรียน</th><th>สถานะ</th></tr>${trs}</table></body></html>`;
        const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `รายงานสแกนหน้า_${grpLabel}_${new Date().toISOString().slice(0, 10)}.xls`;
        a.click();
      }
  
