    const defaultAvatar = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    const chartPalette = ['#f59e0b', '#0284c7', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#64748b'];

    let currentTheme = localStorage.getItem('election_dash_theme') || 'light';
    let lastRenderSnapshot = '';

    function escapeHtml(text) {
      if (!text) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function applyDashboardTheme() {
      const body = document.getElementById('app-body');
      const lightSection = document.getElementById('dash-style-light');
      const darkSection = document.getElementById('dash-style-dark');

      if (currentTheme === 'dark') {
        body.classList.add('dash-theme-dark');
        lightSection.classList.add('d-none');
        darkSection.classList.remove('d-none');
      } else {
        body.classList.remove('dash-theme-dark');
        darkSection.classList.add('d-none');
        lightSection.classList.remove('d-none');
      }
    }

    function toggleDashboardTheme() {
      currentTheme = (currentTheme === 'light') ? 'dark' : 'light';
      localStorage.setItem('election_dash_theme', currentTheme);
      applyDashboardTheme();
      lastRenderSnapshot = ''; // force re-render with new theme
      updateDashboard();
    }

    // นาฬิกาเดินสดทุกวินาที
    setInterval(() => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('th-TH') + ' น.';
      const lightClock = document.getElementById('light-clock-display');
      const darkClock = document.getElementById('dark-clock-display');
      if (lightClock) lightClock.innerText = 'LIVE • ' + timeStr;
      if (darkClock) darkClock.innerText = timeStr;
    }, 1000);

    function sortCandidates(list) {
      return [...list].sort((a, b) => {
        const scoreA = parseInt(a.score, 10) || 0;
        const scoreB = parseInt(b.score, 10) || 0;
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        const isZeroA = String(a.number).trim() === '0';
        const isZeroB = String(b.number).trim() === '0';
        if (isZeroA && !isZeroB) return 1;
        if (!isZeroA && isZeroB) return -1;
        const numA = parseInt(a.number, 10);
        const numB = parseInt(b.number, 10);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return String(a.number).localeCompare(String(b.number));
      });
    }

    function renderDashboard(candidates) {
      if (!candidates || !Array.isArray(candidates)) return;

      const snapshot = JSON.stringify(candidates) + '_' + currentTheme;
      if (snapshot === lastRenderSnapshot) {
        return; // Diff check: ป้องกันหน้าจอกระพริบถ้าคะแนนไม่เปลี่ยน
      }
      lastRenderSnapshot = snapshot;

      const sorted = sortCandidates(candidates);
      const totalVotes = sorted.reduce((sum, c) => sum + (parseInt(c.score, 10) || 0), 0);

      // แยก candidate '0' (ไม่ประสงค์ลงคะแนน) ออกจากการคำนวณ Podium อันดับ 1-3
      const regularCandidates = sorted.filter(c => String(c.number).trim() !== '0');
      const abstainCandidate = sorted.find(c => String(c.number).trim() === '0');

      const leaderCandidate = (regularCandidates.length > 0 && regularCandidates[0].score > 0) ? regularCandidates[0] : null;
      const runnerUpScore = (regularCandidates.length > 1) ? regularCandidates[1].score : 0;
      const leadMargin = leaderCandidate ? (leaderCandidate.score - runnerUpScore) : 0;

      if (currentTheme === 'light') {
        renderStyleA_Light(sorted, regularCandidates, abstainCandidate, leaderCandidate, leadMargin, totalVotes);
      } else {
        renderStyleB_Dark(sorted, regularCandidates, abstainCandidate, leaderCandidate, leadMargin, totalVotes);
      }
    }

    function renderStyleA_Light(sorted, regularCandidates, abstainCandidate, leaderCandidate, leadMargin, totalVotes) {
      const abstainVotes = abstainCandidate ? (parseInt(abstainCandidate.score, 10) || 0) : 0;
      document.getElementById('light-kpi-total-votes').innerText = totalVotes.toLocaleString();
      document.getElementById('light-kpi-total-candidates').innerHTML = `${regularCandidates.length} <span class="fs-6 fw-normal text-muted">เบอร์</span> <span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle ms-2 fw-semibold" style="font-size: 0.8rem;"><i class="fas fa-ban me-1"></i>งดออกเสียง: ${abstainVotes.toLocaleString()} คน</span>`;
      document.getElementById('light-bar-total-votes').innerText = totalVotes.toLocaleString();

      const leaderKpiEl = document.getElementById('light-kpi-leader-name');
      const leadMarginEl = document.getElementById('light-kpi-lead-margin');
      if (leaderCandidate) {
        leaderKpiEl.innerText = `เบอร์ ${leaderCandidate.number} • ${leaderCandidate.name}`;
        leadMarginEl.innerHTML = `<i class="fas fa-arrow-up me-1"></i>นำห่าง +${leadMargin} คะแนน`;
        leadMarginEl.className = 'badge bg-success text-white rounded-pill px-2 py-1 tabular fw-semibold';
      } else {
        leaderKpiEl.innerText = 'รอเปิดหีบ / ยังไม่มีคะแนน';
        leadMarginEl.innerText = 'คะแนนเท่ากัน';
        leadMarginEl.className = 'badge bg-secondary text-white rounded-pill px-2 py-1 tabular fw-semibold';
      }

      // Podium: คัดเลือกเฉพาะ regularCandidates (ไม่รวมเบอร์ 0)
      const podiumRoot = document.getElementById('light-podium-root');
      const runnersRoot = document.getElementById('light-runners-root');
      let podiumHtml = '';

      function renderPodiumCard(c, rankIndex, isCenter) {
        const score = parseInt(c.score, 10) || 0;
        const percent = totalVotes === 0 ? 0 : ((score / totalVotes) * 100).toFixed(1);
        const img = c.image ? escapeHtml(c.image) : defaultAvatar;
        const isWinner = isCenter && score > 0;

        let badgeTitle = '';
        if (totalVotes === 0 || score === 0) {
          badgeTitle = `<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle rounded-pill px-3 py-1 fw-bold mb-2"><i class="fas fa-hourglass-start me-1"></i> เบอร์ ${escapeHtml(c.number)} • รอผลคะแนน (0 เสียง)</span>`;
        } else if (isWinner) {
          badgeTitle = '<span class="badge bg-warning text-dark rounded-pill px-3 py-1 fw-bold mb-2 shadow-sm"><i class="fas fa-crown text-warning-emphasis me-1"></i> 🏆 อันดับ 1 (LEADER)</span>';
        } else if (rankIndex === 1) {
          badgeTitle = '<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle rounded-pill px-3 py-1 fw-bold mb-2">🥈 อันดับ 2</span>';
        } else if (rankIndex === 2) {
          badgeTitle = '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-3 py-1 fw-bold mb-2">🥉 อันดับ 3</span>';
        } else {
          badgeTitle = `<span class="badge bg-light text-secondary border rounded-pill px-3 py-1 fw-bold mb-2">อันดับ ${rankIndex + 1}</span>`;
        }

        const cardClass = isWinner ? 'podium-card-light rank-1-center' : 'podium-card-light';
        const leadNotice = (isWinner && leadMargin > 0) 
          ? `<span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 tabular mt-2" style="font-size: 0.8rem;"><i class="fas fa-caret-up me-1"></i> นำอันดับ 2 อยู่ +${leadMargin} คะแนน</span>`
          : '';

        return `
          <div class="${cardClass}">
            ${badgeTitle}
            <div class="position-relative my-2">
              <img src="${img}" class="podium-avatar-light" alt="${escapeHtml(c.name)}" onerror="this.onerror=null;this.src=defaultAvatar;">
              <div class="podium-num-badge">${escapeHtml(c.number)}</div>
            </div>
            <h5 class="fw-bold text-dark mb-0 mt-1">${escapeHtml(c.name)}</h5>
            <div class="d-flex align-items-baseline gap-2 my-2">
              <span class="display-6 fw-bold text-dark tabular">${score.toLocaleString()}</span>
              <span class="text-muted fw-semibold">คะแนน</span>
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill ms-1 tabular">${percent}%</span>
            </div>
            <div class="w-100 bg-light rounded-pill overflow-hidden" style="height: 12px;">
              <div class="h-100 rounded-pill bg-primary" style="width: ${percent}%;"></div>
            </div>
            ${leadNotice}
          </div>
        `;
      }

      const regLen = regularCandidates.length;

      if (regLen === 0) {
        podiumRoot.style.display = 'block';
        podiumRoot.innerHTML = `
          <div class="text-center py-5 bg-white rounded-4 shadow-sm border my-3">
            <i class="fas fa-user-slash text-muted fs-1 mb-2"></i>
            <h4 class="fw-bold text-secondary">ยังไม่มีผู้สมัครรับเลือกตั้ง</h4>
            <p class="text-muted small mb-0">กดไอคอนฟันเฟืองมุมขวาบนเพื่อเพิ่มผู้สมัคร</p>
          </div>
        `;
        if (runnersRoot) runnersRoot.innerHTML = '';
      } else if (regLen === 1) {
        podiumRoot.style.display = 'grid';
        podiumRoot.style.gridTemplateColumns = 'minmax(0, 460px)';
        podiumRoot.style.justifyContent = 'center';
        podiumRoot.innerHTML = renderPodiumCard(regularCandidates[0], 0, true);
        if (runnersRoot) runnersRoot.innerHTML = '';
      } else if (regLen === 2) {
        podiumRoot.style.display = 'grid';
        podiumRoot.style.gridTemplateColumns = 'repeat(2, minmax(0, 420px))';
        podiumRoot.style.justifyContent = 'center';
        podiumHtml += renderPodiumCard(regularCandidates[0], 0, true);
        podiumHtml += renderPodiumCard(regularCandidates[1], 1, false);
        podiumRoot.innerHTML = podiumHtml;
        if (runnersRoot) runnersRoot.innerHTML = '';
      } else {
        // regLen >= 3: 3-column Podium: Rank 2 (ซ้าย), Rank 1 (กลาง), Rank 3 (ขวา)
        podiumRoot.style.display = 'grid';
        podiumRoot.style.gridTemplateColumns = '';
        podiumRoot.style.justifyContent = '';
        podiumHtml += renderPodiumCard(regularCandidates[1], 1, false);
        podiumHtml += renderPodiumCard(regularCandidates[0], 0, true);
        podiumHtml += renderPodiumCard(regularCandidates[2], 2, false);
        podiumRoot.innerHTML = podiumHtml;

        // แสดงผู้สมัครอันดับ 4 เป็นต้นไป
        if (regLen > 3 && runnersRoot) {
          let runnersHtml = `
            <div class="mt-4 mb-2">
              <h6 class="fw-bold text-secondary mb-3"><i class="fas fa-list-ol me-2 text-primary"></i>ผู้สมัครลำดับถัดไป (อันดับ 4 เป็นต้นไป)</h6>
              <div class="row g-3">
          `;
          for (let r = 3; r < regLen; r++) {
            const cand = regularCandidates[r];
            const sc = parseInt(cand.score, 10) || 0;
            const pct = totalVotes === 0 ? 0 : ((sc / totalVotes) * 100).toFixed(1);
            const im = cand.image ? escapeHtml(cand.image) : defaultAvatar;
            runnersHtml += `
              <div class="col-md-6 col-lg-4">
                <div class="card border-0 shadow-sm rounded-4 p-3 bg-white h-100 d-flex flex-row align-items-center gap-3">
                  <div class="position-relative flex-shrink-0">
                    <img src="${im}" class="rounded-circle border" style="width: 60px; height: 60px; object-fit: cover;" alt="${escapeHtml(cand.name)}" onerror="this.onerror=null;this.src=defaultAvatar;">
                    <span class="badge bg-primary position-absolute bottom-0 end-0 rounded-circle p-1" style="width: 24px; height: 24px; font-size: 0.75rem;">${escapeHtml(cand.number)}</span>
                  </div>
                  <div class="flex-grow-1 overflow-hidden">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                      <span class="badge bg-light text-secondary border rounded-pill px-2 py-0 small fw-bold">อันดับ ${r + 1}</span>
                      <span class="fw-bold text-primary tabular">${sc.toLocaleString()} คะแนน</span>
                    </div>
                    <div class="fw-bold text-dark text-truncate">${escapeHtml(cand.name)}</div>
                    <div class="d-flex align-items-center gap-2 mt-1">
                      <div class="w-100 bg-light rounded-pill overflow-hidden" style="height: 6px;">
                        <div class="h-100 bg-primary" style="width: ${pct}%;"></div>
                      </div>
                      <span class="small text-muted tabular">${pct}%</span>
                    </div>
                  </div>
                </div>
              </div>
            `;
          }
          runnersHtml += `
              </div>
            </div>
          `;
          runnersRoot.innerHTML = runnersHtml;
        } else if (runnersRoot) {
          runnersRoot.innerHTML = '';
        }
      }

      // Stacked Bar & Chips
      let barHtml = '';
      let chipsHtml = '';

      sorted.forEach((c, idx) => {
        const score = parseInt(c.score, 10) || 0;
        const percent = totalVotes === 0 ? 0 : ((score / totalVotes) * 100).toFixed(1);
        const color = chartPalette[idx % chartPalette.length];
        const isAbstain = String(c.number).trim() === '0';

        if (score > 0) {
          const showLabel = parseFloat(percent) >= 8;
          barHtml += `
            <div style="width: ${percent}%; background: ${isAbstain ? '#64748b' : color}; color: white; font-weight: 700; font-size: 0.76rem; display: flex; align-items: center; justify-content: center;" class="tabular text-truncate px-1" title="เบอร์ ${escapeHtml(c.number)}: ${percent}%">
              ${showLabel ? `#${escapeHtml(c.number)} (${percent}%)` : ''}
            </div>
          `;
        }

        chipsHtml += `
          <div class="col-6 col-md-3">
            <div class="p-2 border rounded-3 ${isAbstain ? 'bg-secondary-subtle border-secondary' : 'bg-light'} d-flex align-items-center justify-content-between">
              <div class="d-flex align-items-center gap-2 text-truncate">
                <span class="rounded-circle d-inline-block flex-shrink-0" style="width: 10px; height: 10px; background: ${isAbstain ? '#64748b' : color};"></span>
                <span class="small fw-bold text-dark text-truncate">${isAbstain ? '<i class="fas fa-ban me-1 text-secondary"></i>' : ''}#${escapeHtml(c.number)} ${escapeHtml(c.name)}</span>
              </div>
              <span class="small fw-bold tabular ms-1 text-primary flex-shrink-0">${score.toLocaleString()} (${percent}%)</span>
            </div>
          </div>
        `;
      });

      if (!barHtml) {
        barHtml = '<div class="w-100 text-center text-muted small py-1">ยังไม่มีการลงคะแนน</div>';
      }
      document.getElementById('light-stacked-bar').innerHTML = barHtml;
      document.getElementById('light-candidate-chips').innerHTML = chipsHtml;
    }

    function renderStyleB_Dark(sorted, regularCandidates, abstainCandidate, leaderCandidate, leadMargin, totalVotes) {
      document.getElementById('dark-header-voters').innerText = totalVotes.toLocaleString();
      document.getElementById('dark-bar-total-votes').innerText = `${totalVotes.toLocaleString()} เสียง (100%)`;

      // Spotlight Left Card
      const leaderSpotlight = document.getElementById('dark-leader-spotlight');
      if (leaderCandidate) {
        const score = parseInt(leaderCandidate.score, 10) || 0;
        const percent = totalVotes === 0 ? 0 : ((score / totalVotes) * 100).toFixed(1);
        const img = leaderCandidate.image ? escapeHtml(leaderCandidate.image) : defaultAvatar;

        leaderSpotlight.innerHTML = `
          <div class="w-100 d-flex justify-content-between align-items-center">
            <span class="badge bg-warning text-dark px-3 py-2 rounded-pill fw-bold shadow-sm" style="font-size: 0.9rem;">
              <i class="fas fa-crown text-warning-emphasis me-1"></i> กำลังนำอันดับ 1
            </span>
            <span class="badge bg-white text-dark rounded-pill px-3 py-1 fw-bold" style="font-size: 0.8rem;">
              เบอร์ ${escapeHtml(leaderCandidate.number)}
            </span>
          </div>

          <div class="leader-avatar-wrapper position-relative my-3">
            <img src="${img}" class="leader-avatar-dark" alt="${escapeHtml(leaderCandidate.name)}" onerror="this.onerror=null;this.src=defaultAvatar;">
            <div class="podium-num-badge" style="width: 44px; height: 44px; font-size: 1.3rem;">${escapeHtml(leaderCandidate.number)}</div>
          </div>

          <div>
            <h4 class="fw-bold text-white mb-1" style="font-size: 1.5rem;">${escapeHtml(leaderCandidate.name)}</h4>
            <div class="text-warning small mb-3">ผู้สมัครรับเลือกตั้งประธานนักเรียน</div>
          </div>

          <div class="w-100 py-3 my-2 rounded-4" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);">
            <div class="text-white-50 small mb-1">คะแนนโหวตสะสม</div>
            <div class="display-5 fw-bold text-warning tabular">${score.toLocaleString()}</div>
            <div class="text-white-50 small mt-1 tabular">คิดเป็นสัดส่วน <strong>${percent}%</strong> ของคะแนนทั้งหมด</div>
          </div>

          <div class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-4 py-2 tabular w-100" style="font-size: 0.85rem;">
            <i class="fas fa-arrow-up me-1"></i> คะแนนนำอันดับ 2 อยู่ +${leadMargin} คะแนน
          </div>
        `;
      } else {
        leaderSpotlight.innerHTML = `
          <div class="w-100 d-flex justify-content-between align-items-center">
            <span class="badge bg-secondary text-white px-3 py-2 rounded-pill fw-bold" style="font-size: 0.9rem;">
              <i class="fas fa-hourglass-start me-1"></i> รอผลคะแนน
            </span>
          </div>
          <div class="leader-avatar-wrapper position-relative my-3">
            <img src="${defaultAvatar}" class="leader-avatar-dark opacity-50" alt="ยังไม่มีผู้นำ" onerror="this.onerror=null;this.src=defaultAvatar;">
          </div>
          <div>
            <h4 class="fw-bold text-white mb-1" style="font-size: 1.35rem;">รอเปิดหีบลงคะแนน</h4>
            <div class="text-white-50 small mb-3">คะแนนโหวตยังเสมอกันที่ 0 คะแนน</div>
          </div>
          <div class="w-100 py-3 my-2 rounded-4" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);">
            <div class="text-white-50 small mb-1">คะแนนโหวตสะสม</div>
            <div class="display-5 fw-bold text-white-50 tabular">0</div>
            <div class="text-white-50 small mt-1">ยังไม่มีการบันทึกสิทธิ์ลงคะแนน</div>
          </div>
        `;
      }

      // Leaderboard List
      const boardRoot = document.getElementById('dark-leaderboard-list');
      let boardHtml = '';
      sorted.forEach((c, idx) => {
        const score = parseInt(c.score, 10) || 0;
        const percent = totalVotes === 0 ? 0 : ((score / totalVotes) * 100).toFixed(1);
        const img = c.image ? escapeHtml(c.image) : defaultAvatar;
        const isAbstain = String(c.number).trim() === '0';
        const isRank1 = !isAbstain && leaderCandidate && String(leaderCandidate.number).trim() === String(c.number).trim();

        const rowClass = isRank1 
          ? 'leaderboard-row-dark active-leader' 
          : 'leaderboard-row-dark';

        let rankBadge = '';
        if (isAbstain) {
          rankBadge = '<span class="badge bg-secondary text-white ms-2">ไม่ประสงค์ลงคะแนน</span>';
        } else if (score === 0) {
          rankBadge = '<span class="badge bg-secondary text-white ms-2">รอผลคะแนน</span>';
        } else if (isRank1) {
          rankBadge = '<span class="badge bg-warning text-dark ms-2"><i class="fas fa-crown"></i> นำอันดับ 1</span>';
        } else {
          const regIdx = regularCandidates.findIndex(rc => String(rc.number).trim() === String(c.number).trim());
          rankBadge = `<span class="badge bg-secondary ms-2">อันดับ ${regIdx >= 0 ? regIdx + 1 : idx + 1}</span>`;
        }

        boardHtml += `
          <div class="${rowClass}">
            <div class="badge bg-danger text-white rounded-pill px-3 py-2 fw-bold me-3">
              เบอร์ ${escapeHtml(c.number)}
            </div>
            <img src="${img}" class="board-avatar-dark me-3" alt="${escapeHtml(c.name)}" onerror="this.onerror=null;this.src=defaultAvatar;">
            <div class="flex-grow-1">
              <div class="fw-bold fs-6 text-white">
                ${escapeHtml(c.name)}
                ${rankBadge}
              </div>
              <div class="progress mt-2" style="height: 10px; background-color: rgba(255,255,255,0.12);">
                <div class="progress-bar ${isRank1 ? 'bg-warning' : 'bg-info'}" style="width: ${percent}%;"></div>
              </div>
            </div>
            <div class="text-end ps-3" style="min-width: 110px;">
              <div class="fs-4 fw-bold tabular text-white">${score.toLocaleString()}</div>
              <div class="small text-white-50 tabular">${percent}%</div>
            </div>
          </div>
        `;
      });
      boardRoot.innerHTML = boardHtml;

      // Stacked Bar in Dark
      let darkBarHtml = '';
      sorted.forEach((c, idx) => {
        const score = parseInt(c.score, 10) || 0;
        const percent = totalVotes === 0 ? 0 : ((score / totalVotes) * 100).toFixed(1);
        const color = chartPalette[idx % chartPalette.length];
        const isAbstain = String(c.number).trim() === '0';
        if (score > 0) {
          darkBarHtml += `
            <div style="width: ${percent}%; background: ${isAbstain ? '#64748b' : color};" class="h-100" title="เบอร์ ${escapeHtml(c.number)}: ${percent}%"></div>
          `;
        }
      });
      document.getElementById('dark-stacked-bar').innerHTML = darkBarHtml;
    }

    // Polling แบบ Sequential Non-overlapping ป้องกัน Overlap 2.5s
    let dashPollTimer = null;
    function scheduleNextDashboardPoll() {
      if (dashPollTimer) clearTimeout(dashPollTimer);
      dashPollTimer = setTimeout(updateDashboard, 2500);
    }

    function updateDashboard() {
      google.script.run
        .withSuccessHandler((candidates) => {
          renderDashboard(candidates);
          scheduleNextDashboardPoll();
        })
        .withFailureHandler((err) => {
          console.error('Dashboard sync error:', err);
          scheduleNextDashboardPoll();
        })
        .getCandidates();
    }

    // เริ่มต้นระบบ Dashboard
    applyDashboardTheme();
    updateDashboard();
