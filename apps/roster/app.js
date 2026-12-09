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

    renderRosterRows(currentData, room);
  }

  function applyRosterSearch() {
    const q = (document.getElementById('rosterSearch')?.value || '').trim().toLowerCase();
    const room = document.getElementById('roomSelect').value;
    const list = !q ? currentData : currentData.filter(r =>
      `${r.id} ${r.title} ${r.fname} ${r.lname} ${r.nickname || ''} ${r.phone || ''} ${r.classStr || ''}`.toLowerCase().includes(q)
    );
    renderRosterRows(list, room);
  }

  function renderRosterRows(list, room) {
    if (!list.length) {
      document.getElementById('table-container').innerHTML =
        '<div style="text-align:center;padding:30px;font-weight:600;color:var(--slate-400);">ไม่พบรายชื่อนักเรียนที่ตรงกับคำค้นหา</div>';
      document.getElementById('selBar').style.display = 'none';
      return;
    }

    let html = `<table>
      <thead><tr>
        <th width="6%">เลือก</th>
        <th width="8%">เลขที่</th>
        <th width="14%">รหัสนักศึกษา</th>
        <th width="12%">คำนำหน้า</th>
        <th width="20%">ชื่อ</th>
        <th width="20%">นามสกุล</th>
        <th width="20%">จัดการ</th>
      </tr></thead><tbody>`;

    list.forEach((row) => {
      const idx = currentData.indexOf(row);
      const fullStudentName = `${row.title || ''}${row.fname || ''} ${row.lname || ''}`.trim();
      const safeName = fullStudentName.replace(/'/g, "\\'");
      const escAttr = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const hoverItems = escAttr(JSON.stringify([
        'เลขที่: ' + (row.no || '-'),
        'รหัสนักเรียน: ' + (row.id || '-'),
        'ห้องเรียน: ' + (row.room || room || '-'),
        'เบอร์โทร/ผู้ปกครอง: ' + (row.phone || row.parentPhone || '-'),
        'สถานะ: ' + (row.status || 'กำลังศึกษา')
      ]));
      html += `<tr id="row-${row.id}">
        <td style="text-align:center;">
          <input type="checkbox" id="chk-${row.id}" onchange="onCheck('${row.id}', this.checked)">
        </td>
        <td style="text-align:center;font-weight:700;">${row.no}</td>
        <td style="text-align:center;font-family:monospace;font-weight:600;cursor:help;" data-hover-title="${escAttr(fullStudentName || row.id)}" data-hover-items="${hoverItems}">${row.id}</td>
        <td><input type="text" id="title_${idx}" value="${row.title}"></td>
        <td><input type="text" id="fname_${idx}" value="${row.fname}"></td>
        <td><input type="text" id="lname_${idx}" value="${row.lname}"></td>
        <td style="text-align:center;white-space:nowrap;">
          <button type="button" onclick="openStudentModal(${idx})" style="padding:5px 10px;border-radius:8px;border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;font-weight:600;font-size:12px;cursor:pointer;margin-right:4px;">แก้ไข</button>
          <button type="button" onclick="deleteStudentRow(${Number(row.sheetRow) || 0}, '${String(row.id || '').replace(/'/g, "\\'")}', '${safeName}')" style="padding:5px 10px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#dc2626;font-weight:600;font-size:12px;cursor:pointer;">ลบ</button>
        </td>
      </tr>`;
    });

    html += '</tbody></table>';
    document.getElementById('table-container').innerHTML = html;

    document.getElementById('selBar').style.display = room ? 'flex' : 'none';
    updateSelUI();
  }

  function openStudentModal(idx) {
    const isEdit = idx !== undefined && idx >= 0 && currentData[idx];
    const row = isEdit ? currentData[idx] : {};
    const curRoom = document.getElementById('roomSelect')?.value || '';
    document.getElementById('stuModalTitle').innerHTML = isEdit
      ? '<i class="fa-solid fa-pen-to-square" style="color:var(--sky-primary);"></i> แก้ไขประวัตินักเรียน'
      : '<i class="fa-solid fa-user-plus" style="color:var(--sky-primary);"></i> เพิ่มนักเรียนใหม่';
    document.getElementById('stuSheetRow').value = isEdit ? (row.sheetRow || '') : '';
    document.getElementById('stuId').value = isEdit ? (row.id || '') : '';
    document.getElementById('stuRoom').value = isEdit ? (row.classStr || '') : curRoom;
    document.getElementById('stuTitle').value = row.title || 'ด.ช.';
    document.getElementById('stuNo').value = isEdit ? (row.no || '') : '';
    document.getElementById('stuFname').value = row.fname || '';
    document.getElementById('stuLname').value = row.lname || '';
    document.getElementById('stuNickname').value = row.nickname || '';
    document.getElementById('stuNationalId').value = row.nationalId || '';
    document.getElementById('stuPhone').value = row.phone || '';
    document.getElementById('stuStatus').value = row.status || 'กำลังศึกษา';
    document.getElementById('stuParentName').value = row.parentName || '';
    document.getElementById('stuParentPhone').value = row.parentPhone || '';
    document.getElementById('studentCrudModal').classList.add('open');
  }

  function saveStudentProfileModal(e) {
    if (e) e.preventDefault();
    const sheetRow = document.getElementById('stuSheetRow').value.trim();
    const payload = {
      sheetRow: sheetRow ? Number(sheetRow) : null,
      id: document.getElementById('stuId').value.trim(),
      classStr: document.getElementById('stuRoom').value.trim(),
      title: document.getElementById('stuTitle').value.trim(),
      no: document.getElementById('stuNo').value.trim(),
      fname: document.getElementById('stuFname').value.trim(),
      lname: document.getElementById('stuLname').value.trim(),
      nickname: document.getElementById('stuNickname').value.trim(),
      nationalId: document.getElementById('stuNationalId').value.trim(),
      phone: document.getElementById('stuPhone').value.trim(),
      status: document.getElementById('stuStatus').value.trim(),
      parentName: document.getElementById('stuParentName').value.trim(),
      parentPhone: document.getElementById('stuParentPhone').value.trim(),
    };
    const btn = document.getElementById('btnSaveStuModal');
    if (btn) { btn.disabled = true; btn.textContent = 'กำลังบันทึก...'; }
    const reset = () => { if (btn) { btn.disabled = false; btn.textContent = 'บันทึกข้อมูล'; } };
    const handler = google.script.run
      .withSuccessHandler(res => {
        reset();
        if (res && res.success) {
          showToast(res.message || 'บันทึกสำเร็จ', 'success');
          closeModal('studentCrudModal');
          google.script.run.withSuccessHandler(rooms => {
            populateRooms(rooms);
            if (payload.classStr) document.getElementById('roomSelect').value = payload.classStr;
            filterData();
          }).getRoomList();
        } else {
          showToast((res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
        }
      })
      .withFailureHandler(err => {
        reset();
        showToast(err.message || String(err), 'error');
      });
    if (sheetRow) handler.updateStudentProfile(payload);
    else handler.createStudent(payload);
  }

  function deleteStudentRow(sheetRow, studentId, fullName) {
    if (!confirm(`ยืนยันการลบประวัตินักเรียน ${fullName} (${studentId}) ออกจากฐานข้อมูล?\n\nการลบนี้ไม่สามารถย้อนกลับได้`)) return;
    showToast('กำลังลบข้อมูล...', 'warn');
    google.script.run
      .withSuccessHandler(res => {
        if (res && res.success) {
          showToast(res.message || 'ลบข้อมูลสำเร็จ', 'success');
          filterData();
        } else {
          showToast((res && res.message) || 'ลบไม่สำเร็จ', 'error');
        }
      })
      .withFailureHandler(err => showToast(err.message || String(err), 'error'))
      .deleteStudent(sheetRow, studentId);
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
      const msg = `แจ้งเตือน: ห้อง "${dst}" มีนักเรียนอยู่แล้วในระบบ!\n\nการย้ายนักเรียนไปที่นี่ จะทำให้รายชื่อไปต่อท้ายและปะปนเป็นห้องเดียวกัน\n\n(คำแนะนำ: ควรเลื่อนชั้นนักเรียนชั้น ${dst} เดิม ขึ้นไปชั้นถัดไปให้เรียบร้อยก่อน)\n\nคุณครูยืนยันที่จะย้ายไปรวมกันหรือไม่?`;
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
        html += '<head><meta charset="utf-8"></head><body style="font-family: TH Sarabun New, TH SarabunPSK, TH Sarabun PSK, Sarabun, sans-serif; font-size: 16px;">';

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
        const safeRoom = room ? String(room).replace(/[\\/:*?"<>|\s]+/g, '_') : 'all';
        const filename = `sitabutr_roster_${safeRoom}.xls`;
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

  // ── Portal Left-Sidebar Sub-Menu Integration ──
  function applyRosterPortalView(view) {
    if (!view) return;
    if (view === 'list') {
      document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open'));
    } else if (view === 'add' && typeof openStudentModal === 'function') {
      openStudentModal();
    } else if (view === 'export' && typeof exportToExcel === 'function') {
      exportToExcel();
    } else if (view === 'guide' && typeof openGuideModal === 'function') {
      openGuideModal();
    }
  }
  window.addEventListener('sitabutr:nav', function(ev) {
    var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
    applyRosterPortalView(v);
  });
  document.addEventListener('DOMContentLoaded', function() {
    if (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') {
      var iv = window.SitabutrSSO.getView();
      if (iv) setTimeout(function() { applyRosterPortalView(iv); }, 200);
    }
  });
