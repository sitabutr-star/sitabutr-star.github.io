  let currentData = [];
  let teachersList = [];
  let selectedIds = new Set();

  // ── Init ──
  window.onload = () => {
    // เติมปีการศึกษา
    const ySel = document.getElementById('yearSelect');
    const curY = new Date().getFullYear() + 543;
    for (let y = curY - 3; y <= curY + 5; y++) {
      const opt = document.createElement('option');
      opt.value = y; opt.text = y;
      ySel.appendChild(opt);
    }
    
    // อัปเดตการแสดงผลเมื่อปีการศึกษาเปลี่ยน
    ySel.onchange = () => {
      document.getElementById('currentYearDisplay').textContent = ySel.value;
    };
    
    // โหลดปีการศึกษาปัจจุบัน
    google.script.run.withSuccessHandler(set => {
      if (set.year) {
        ySel.value = set.year;
        document.getElementById('currentYearDisplay').textContent = set.year;
      }
    }).getRoomSettings('');

    google.script.run.withSuccessHandler(rooms => {
      populateRooms(rooms);
      filterData();
    }).getRoomList();
    google.script.run.withSuccessHandler(res => {
      teachersList = res;
      const datalist = document.getElementById('teacherDatalist');
      datalist.innerHTML = '<option value="ว่าง">';
      teachersList.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.fullName;
        datalist.appendChild(opt);
      });
    }).getTeacherList();
  };

  function populateRooms(rooms) {
    const sel = document.getElementById('roomSelect');
    sel.innerHTML = '<option value="">นักเรียนทั้งหมด</option>';
    rooms.forEach(r => {
      const o = document.createElement('option');
      o.value = r; o.text = 'ชั้น ' + r;
      sel.appendChild(o);
    });
  }

  // ── Filter / Load ──
  function filterData() {
    const room = document.getElementById('roomSelect').value;
    selectedIds = new Set();

    // update print link
    let pUrl = './print.html?page=print';
    if (room) {
      pUrl += '&room=' + encodeURIComponent(room);
      document.getElementById('teacher-container').style.display = 'block';
      document.getElementById('btnPromoteAll').style.display = 'inline-flex';
      // Load saved settings (teacher and year)
      document.getElementById('teacherSelect').value = '';
      google.script.run.withSuccessHandler(set => {
        document.getElementById('teacherSelect').value = set.teacher || '';
        if (set.year) {
          document.getElementById('yearSelect').value = set.year;
          document.getElementById('currentYearDisplay').textContent = set.year;
        }
      }).getRoomSettings(room);
    } else {
      document.getElementById('teacher-container').style.display = 'none';
      document.getElementById('btnPromoteAll').style.display = 'none';
    }
    document.getElementById('printLink').href = pUrl;
    if (document.getElementById('printLinkSidebar')) {
      document.getElementById('printLinkSidebar').href = pUrl;
    }

    document.getElementById('table-container').innerHTML =
      '<div class="loading"><i class="fa-solid fa-circle-notch fa-spin"></i><span>กำลังโหลดข้อมูล...</span></div>';
    document.getElementById('selBar').style.display = 'none';

    google.script.run
      .withSuccessHandler(renderTable)
      .withFailureHandler(e => showToast(e.message || String(e), 'error'))
      .getStudentData(1, 5000, room);
  }

  // ── Render ──
  function renderTable(response) {
    currentData = response.data || [];
    selectedIds = new Set();

    const room = document.getElementById('roomSelect').value;
    // อัปเดตยอดรวมนักเรียนใน Stats Card
    const totalCount = (response.totalCount !== undefined) ? response.totalCount : currentData.length;
    document.getElementById('totalStudentsCount').textContent = totalCount;
    if (document.getElementById('totalStudentsLabel')) {
      document.getElementById('totalStudentsLabel').textContent = room ? 'นักเรียนในห้อง ' + room : 'นักเรียนทั้งหมดในระบบ';
    }

    // อัปเดตหัวตารางรายชื่อ
    document.getElementById('tableTitle').textContent = room ? 'รายชื่อนักเรียน ชั้น ' + room : 'รายชื่อนักเรียนทั้งหมด';

    if (!currentData.length) {
      document.getElementById('table-container').innerHTML =
        '<div style="text-align:center;padding:30px;font-weight:600;color:var(--slate-400);">ไม่พบรายชื่อนักเรียน</div>';
      document.getElementById('selBar').style.display = 'none';
      return;
    }

    let html = `<table>
      <thead><tr>
        <th width="8%">เลือก</th>
        <th width="10%">เลขที่</th>
        <th width="16%">รหัสนักศึกษา</th>
        <th width="16%">คำนำหน้า</th>
        <th width="25%">ชื่อ</th>
        <th width="25%">นามสกุล</th>
      </tr></thead><tbody>`;

    currentData.forEach((row, i) => {
      html += `<tr id="row-${row.id}">
        <td style="text-align:center;">
          <input type="checkbox" id="chk-${row.id}" onchange="onCheck('${row.id}', this.checked)">
        </td>
        <td style="text-align:center;font-weight:700;">${row.no}</td>
        <td style="text-align:center;font-family:monospace;font-weight:600;">${row.id}</td>
        <td><input type="text" id="title_${i}" value="${row.title}"></td>
        <td><input type="text" id="fname_${i}" value="${row.fname}"></td>
        <td><input type="text" id="lname_${i}" value="${row.lname}"></td>
      </tr>`;
    });

    html += '</tbody></table>';
    document.getElementById('table-container').innerHTML = html;

    document.getElementById('selBar').style.display = room ? 'flex' : 'none';
    updateSelUI();
  }

  function saveSettings() {
    const room = document.getElementById('roomSelect').value;
    const teacher = document.getElementById('teacherSelect').value;
    const year = document.getElementById('yearSelect').value;
    showToast('กำลังบันทึก...', 'warn');
    google.script.run.withSuccessHandler(res => {
      showToast(res.message, res.success ? 'success' : 'error');
    }).saveRoomSettings(room, teacher, year);
  }

  // ── Checkbox & Sel UI ──
  function onCheck(id, checked) {
    if (checked) selectedIds.add(String(id));
    else         selectedIds.delete(String(id));
    const row = document.getElementById(`row-${id}`);
    if (row) {
      row.style.outline = checked ? '2px solid #10b981' : '';
      if (checked) row.classList.add('row-checked');
      else         row.classList.remove('row-checked');
    }
    updateSelUI();
  }

  function toggleAll(checked) {
    currentData.forEach(r => {
      const chk = document.getElementById(`chk-${r.id}`);
      if (chk) chk.checked = checked;
      const row = document.getElementById(`row-${r.id}`);
      if (row) {
        row.style.outline = checked ? '2px solid #10b981' : '';
        if (checked) row.classList.add('row-checked');
        else         row.classList.remove('row-checked');
      }
      selectedIds[checked ? 'add' : 'delete'](String(r.id));
    });
    updateSelUI();
  }

  function updateSelUI() {
    const n = selectedIds.size;
    const total = currentData.length;
    document.getElementById('selCount').textContent = n;
    document.getElementById('btnPromote').disabled = (n === 0);
    document.getElementById('selBar').classList.toggle('has-sel', n > 0);
    document.getElementById('selInfo').textContent = `เลือกแล้ว ${n} คน จากทั้งหมด ${total} คน`;
    const chkAll = document.getElementById('chkAll');
    if (chkAll) {
      chkAll.checked = (n > 0 && n === total);
      chkAll.indeterminate = (n > 0 && n < total);
    }
  }

  // ── Promote modal ──
  function openPromoteAllModal() {
    const room = document.getElementById('roomSelect').value;
    if (!room) return;
    document.getElementById('promSub').textContent = `เลื่อนชั้นนักเรียนทุกคน จากห้อง ${room} → ระบุห้องปลายทาง`;
    document.getElementById('promList').innerHTML = `<div>เลื่อนชั้นยกห้องทั้งหมด ${currentData.length} คน</div>`;
    document.getElementById('promCount').textContent = `(รวม ${currentData.length} คน)`;
    document.getElementById('promDst').value = '';
    document.getElementById('promoteModal').setAttribute('data-mode', 'all');
    document.getElementById('promoteModal').classList.add('open');
  }

  function openPromoteModal() {
    if (!selectedIds.size) return;
    const chosen = currentData.filter(r => selectedIds.has(String(r.id)));
    const room   = document.getElementById('roomSelect').value;
    document.getElementById('promSub').textContent = `เลื่อนชั้นนักเรียนที่เลือก จากห้อง ${room} → ระบุห้องปลายทาง`;
    document.getElementById('promList').innerHTML = chosen.map((r,i) => `<div>${i+1}. ${r.title}${r.fname} ${r.lname}</div>`).join('');
    document.getElementById('promCount').textContent = `เลือก ${chosen.length} คน`;
    document.getElementById('promDst').value = '';
    document.getElementById('promoteModal').setAttribute('data-mode', 'selected');
    document.getElementById('promoteModal').classList.add('open');
  }

  function openGuideModal() {
    document.getElementById('guideModal').classList.add('open');
  }

  function doPromote() {
    const dst = document.getElementById('promDst').value.trim();
    if (!dst) { showToast('กรุณาระบุห้องปลายทาง','error'); return; }
    
    // ตรวจสอบว่าห้องปลายทางมีอยู่แล้วหรือไม่ (เพื่อป้องกันการรวมห้องโดยไม่ได้ตั้งใจ)
    const existingRooms = Array.from(document.getElementById('roomSelect').options).map(o => o.value);
    if (existingRooms.includes(dst)) {
      const msg = `⚠️ แจ้งเตือน: ห้อง "${dst}" มีนักเรียนอยู่แล้วในระบบ!\n\nการย้ายนักเรียนไปที่นี่ จะทำให้รายชื่อไปต่อท้ายและปะปนเป็นห้องเดียวกัน\n\n(คำแนะนำ: ควรเลื่อนชั้นนักเรียนชั้น ${dst} เดิม ขึ้นไปชั้นถัดไปให้เรียบร้อยก่อน)\n\nคุณครูยืนยันที่จะย้ายไปรวมกันหรือไม่?`;
      if (!confirm(msg)) {
        return; // ยกเลิกการเลื่อนชั้น
      }
    }

    closeModal('promoteModal');
    
    const mode = document.getElementById('promoteModal').getAttribute('data-mode');
    const room = document.getElementById('roomSelect').value;

    showToast('กำลังเลื่อนชั้น...', 'warn');
    
    if (mode === 'all') {
      google.script.run
        .withSuccessHandler(res => {
          showToast(res.message, res.success ? 'success' : 'error');
          refreshAfterPromote(dst);
        })
        .withFailureHandler(e => showToast(e.message || String(e),'error'))
        .promoteRoom(room, dst);
    } else {
      google.script.run
        .withSuccessHandler(res => {
          showToast(`เลื่อนชั้นแล้ว ${res.count} คน → ${dst}`, res.success ? 'success' : 'error');
          refreshAfterPromote(room);
        })
        .withFailureHandler(e => showToast(e.message || String(e),'error'))
        .promoteClassByIds([...selectedIds], dst);
    }
  }

  function refreshAfterPromote(targetRoom) {
    // รีเฟรช Dropdown ห้องเรียนก่อน เพื่อให้ห้องที่อาจจะสร้างใหม่แสดงขึ้นมา
    const currentRoom = targetRoom !== undefined ? targetRoom : document.getElementById('roomSelect').value;
    google.script.run.withSuccessHandler(rooms => {
      populateRooms(rooms);
      document.getElementById('roomSelect').value = currentRoom || '';
      filterData();
    }).getRoomList();
  }

  // ── Export Excel (XLS) ──
  function exportToExcel() {
    const room = document.getElementById('roomSelect').value;
    const year = document.getElementById('yearSelect').value;
    const teacher = document.getElementById('teacherSelect').value;
    
    showToast('กำลังเตรียมไฟล์ Excel...', 'warn');
    google.script.run
      .withSuccessHandler(data => {
        if (!data || data.length === 0) {
          showToast('ไม่พบข้อมูลสำหรับส่งออก', 'error');
          return;
        }
        
        // ใช้ HTML table format แล้วเซฟเป็น .xls เพื่อให้ Excel คงรูปแบบตารางและจัดหน้าได้เหมือนรายงาน
        let html = '<html xmlns:x="urn:schemas-microsoft-com:office:excel">';
        html += '<head><meta charset="utf-8"></head><body style="font-family: TH SarabunPSK, Tahoma, sans-serif; font-size: 16px;">';

        const groups = {};
        data.forEach(row => {
          const cls = row.classStr || 'ไม่มีห้อง';
          if (!groups[cls]) groups[cls] = [];
          groups[cls].push(row);
        });

        for (const cls in groups) {
          html += '<table border="1" style="border-collapse:collapse;">';
          
          // หัวเอกสาร
          let fRoom = cls
            .replace(/^เตรียมอนุบาล/, 'ระดับชั้นเตรียมอนุบาล')
            .replace(/^อ\./, 'ระดับชั้นอนุบาล ')
            .replace(/^ป\./, 'ระดับชั้นประถมศึกษาปีที่ ')
            .replace(/^ม\./, 'ระดับชั้นมัธยมศึกษาปีที่ ');
            
          let yearText = year ? `  ปีการศึกษา ${year}` : '';
          
          html += `<tr><td colspan="13" style="text-align:center; font-size:20px; font-weight:bold; border:none; height:40px; vertical-align:middle;">${fRoom}${yearText}</td></tr>`;
          
          // ถ้าโหลดเฉพาะห้อง จะแสดงชื่อครูที่หน้าจอ ถ้าโหลดทั้งหมดจะเว้นว่างให้เขียน
          let tName = (room === cls && teacher) ? teacher : '...........................................................';
          html += `<tr><td colspan="13" style="font-size:18px; border:none; height:35px; vertical-align:middle;">ครูที่ปรึกษา  ${tName}</td></tr>`;
          
          // หัวตาราง
          html += `<tr style="font-weight:bold; text-align:center; background-color:#f8f9fa;">`;
          html += `<th style="width:60px; height:35px;">เลขที่</th>`;
          html += `<th style="width:100px;">เลขประจำตัว</th>`;
          html += `<th style="width:200px;">ชื่อ</th>`;
          html += `<th style="width:160px;">สกุล</th>`;
          for(let i=0; i<9; i++) html += `<th style="width:40px;"></th>`;
          html += `</tr>`;
          
          // ข้อมูลนักเรียน
          groups[cls].forEach(row => {
            const fullName = (row.title || '') + (row.fname || '');
            html += `<tr style="height:30px;">`;
            html += `<td style="text-align:center; vertical-align:middle;">${row.no || ''}</td>`;
            // ใช้ mso-number-format:'\@' เพื่อบังคับให้ Excel มองเป็นข้อความ (0 นำหน้าจะไม่หาย)
            html += `<td style="text-align:center; vertical-align:middle; mso-number-format:'\\@';">${row.id || ''}</td>`;
            html += `<td style="vertical-align:middle;">${fullName}</td>`;
            html += `<td style="vertical-align:middle;">${row.lname || ''}</td>`;
            for(let i=0; i<9; i++) html += `<td></td>`;
            html += `</tr>`;
          });
          
          // เพิ่มบรรทัดว่างให้ครบตามใบรายชื่อ (เผื่อไว้เขียนเพิ่ม)
          const minTotal = Math.max(28, groups[cls].length + 6);
          for(let i = groups[cls].length; i < minTotal; i++) {
            html += `<tr style="height:30px;"><td></td><td></td><td></td><td></td>`;
            for(let j=0; j<9; j++) html += `<td></td>`;
            html += `</tr>`;
          }
          
          // ลายเซ็นมุมขวาล่าง
          html += `<tr><td colspan="13" style="border:none; height:20px;"></td></tr>`;
          html += `<tr><td colspan="8" style="border:none;"></td><td colspan="5" style="border:none; text-align:center; font-size:18px;">ลงชื่อ...........................................</td></tr>`;
          html += `<tr><td colspan="8" style="border:none;"></td><td colspan="5" style="border:none; text-align:center; font-size:18px;">............/.........../...........</td></tr>`;

          // เว้นระยะห่างระหว่างห้อง (ในกรณีพิมพ์ออกหลายห้องรวดเดียว)
          html += `<tr><td colspan="13" style="border:none; height:50px;"></td></tr>`;
          html += `</table>`;
        }
        
        html += '</body></html>';
        
        const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const filename = room ? `รายชื่อนักเรียน_${room}.xls` : 'รายชื่อนักเรียนทั้งหมด.xls';
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('ดาวน์โหลดไฟล์สำเร็จ', 'success');
      })
      .withFailureHandler(e => showToast(e.message || String(e), 'error'))
      .getStudentDataForPrint(room);
  }

  // ── Save ──
  function saveData() {
    const updated = [];
    currentData.forEach((row, i) => {
      const t = document.getElementById(`title_${i}`)?.value || '';
      const f = document.getElementById(`fname_${i}`)?.value || '';
      const l = document.getElementById(`lname_${i}`)?.value || '';
      const seqChanged = String(row.oldNo) !== String(row.no);
      if (t !== row.title || f !== row.fname || l !== row.lname || seqChanged) {
        updated.push({ sheetRow: row.sheetRow, title: t, fname: f, lname: l, seq: row.no });
      }
    });
    if (!updated.length) { alert('ไม่มีข้อมูลเปลี่ยนแปลง (เลขที่และรายชื่อตรงกับฐานข้อมูลแล้ว)'); return; }
    const btn = document.querySelector('.btn-save');
    btn.textContent = 'กำลังบันทึก...'; btn.disabled = true;
    google.script.run
      .withSuccessHandler(msg => {
        showToast(msg, 'success');
        btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> <span>บันทึกข้อมูลนักเรียน</span>'; btn.disabled = false;
        filterData();
      })
      .withFailureHandler(e => {
        showToast(e.message || String(e), 'error');
        btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> <span>บันทึกข้อมูลนักเรียน</span>'; btn.disabled = false;
      })
      .updateStudentData(updated);
  }

  // ── Helpers ──
  function closeModal(id) { document.getElementById(id).classList.remove('open'); }
  document.querySelectorAll('.overlay').forEach(o => {
    o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); });
  });

  let _tt;
  function showToast(msg, type) {
    const t = document.getElementById('toast');
    let icon = '';
    if (type === 'success') icon = '<i class="fa-solid fa-circle-check" style="margin-right: 8px;"></i>';
    else if (type === 'error') icon = '<i class="fa-solid fa-circle-exclamation" style="margin-right: 8px;"></i>';
    else if (type === 'warn') icon = '<i class="fa-solid fa-triangle-exclamation" style="margin-right: 8px;"></i>';
    t.innerHTML = icon + msg;
    t.className = 'show' + (type ? ' '+type : '');
    clearTimeout(_tt);
    _tt = setTimeout(() => { t.className = ''; }, 4000);
  }
