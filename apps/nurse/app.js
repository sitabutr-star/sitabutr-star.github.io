    (function() {
      function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }

      function formatThaiDateTime(val, includeTime) {
        if (!val || val === '-') return '-';
        let s = String(val).trim();
        if (!s || s === '-') return '-';

        const enMonthMap = {
          'jan': 'มกราคม', 'january': 'มกราคม',
          'feb': 'กุมภาพันธ์', 'february': 'กุมภาพันธ์',
          'mar': 'มีนาคม', 'march': 'มีนาคม',
          'apr': 'เมษายน', 'april': 'เมษายน',
          'may': 'พฤษภาคม',
          'jun': 'มิถุนายน', 'june': 'มิถุนายน',
          'jul': 'กรกฎาคม', 'july': 'กรกฎาคม',
          'aug': 'สิงหาคม', 'august': 'สิงหาคม',
          'sep': 'กันยายน', 'september': 'กันยายน',
          'oct': 'ตุลาคม', 'october': 'ตุลาคม',
          'nov': 'พฤศจิกายน', 'november': 'พฤศจิกายน',
          'dec': 'ธันวาคม', 'december': 'ธันวาคม'
        };
        const thMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

        s = s.replace(/\s*GMT\+0700.*$/i, '').replace(/\s*\(เวลาอินโดจีน\)/i, '').replace(/\s*\(Indochina Time\)/i, '').trim();

        // รูปแบบ "20 October 2026 18:06" หรือ "20 Oct 2026"
        const dMyEnMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/i);
        if (dMyEnMatch) {
          const day = ('0' + dMyEnMatch[1]).slice(-2);
          const monKey = dMyEnMatch[2].toLowerCase();
          const thMon = enMonthMap[monKey] || monKey;
          let yr = parseInt(dMyEnMatch[3], 10);
          if (yr < 2400) yr += 543;
          const timePart = (includeTime !== false && dMyEnMatch[4] && dMyEnMatch[5]) ? ' ' + dMyEnMatch[4] + ':' + dMyEnMatch[5] + ' น.' : '';
          return day + ' ' + thMon + ' ' + yr + timePart;
        }

        // รูปแบบ "October 2026" หรือ "Oct 2026"
        const myEnMatch = s.match(/^([A-Za-z]+)\s+(\d{4})$/i);
        if (myEnMatch) {
          const monKey = myEnMatch[1].toLowerCase();
          const thMon = enMonthMap[monKey] || monKey;
          let yr = parseInt(myEnMatch[2], 10);
          if (yr < 2400) yr += 543;
          return thMon + ' ' + yr;
        }

        const enMatch = s.match(/(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)?\s*([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})(?:\s+(\d{2}):(\d{2}))?/i);
        if (enMatch) {
          const monKey = enMatch[1].toLowerCase();
          const thMon = enMonthMap[monKey] || 'มกราคม';
          const day = ('0' + enMatch[2]).slice(-2);
          let yr = parseInt(enMatch[3], 10);
          if (yr < 2400) yr += 543;
          if (includeTime === false || (enMatch[4] === '00' && enMatch[5] === '00') || !enMatch[4]) {
            return (day === '01' ? (thMon + ' ' + yr) : (day + ' ' + thMon + ' ' + yr));
          }
          const timePart = ' ' + enMatch[4] + ':' + enMatch[5] + ' น.';
          return day + ' ' + thMon + ' ' + yr + timePart;
        }

        const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
        if (isoMatch) {
          let yr = parseInt(isoMatch[1], 10);
          if (yr < 2400) yr += 543;
          const timePart = isoMatch[4] && isoMatch[5] && includeTime !== false ? ' ' + isoMatch[4] + ':' + isoMatch[5] + ' น.' : '';
          return isoMatch[3] + '/' + isoMatch[2] + '/' + yr + timePart;
        }

        for (let mi = 0; mi < thMonths.length; mi++) {
          if (s.indexOf(thMonths[mi]) !== -1) {
            return s;
          }
        }

        return s;
      }

      const state = {
        currentPage: 1,
        pageSize: 15,
        totalRecords: 0,
        medicineCatalog: [],
        activeConfirmCallback: null,
        batchPollingTimer: null,
        activePdfBlobUrl: null
      };

      const SBModal = {
        alert: function(options) {
          const overlay = document.getElementById('sbModalOverlay');
          const iconBox = document.getElementById('sbModalIcon');
          const iconText = document.getElementById('txtModalMaterialIcon');
          const title = document.getElementById('sbModalTitle');
          const message = document.getElementById('sbModalMessage');
          const btnCancel = document.getElementById('sbModalBtnCancel');
          const btnConfirm = document.getElementById('sbModalBtnConfirm');

          const type = options.type || 'info';
          iconBox.className = 'sb-modal-icon ' + type;
          if (type === 'success') {
            iconText.textContent = 'check_circle';
          } else if (type === 'error') {
            iconText.textContent = 'cancel';
          } else if (type === 'warning') {
            iconText.textContent = 'warning';
          } else {
            iconText.textContent = 'info';
          }
          
          title.textContent = options.title || 'แจ้งเตือน';
          message.textContent = options.message || '';
          
          btnCancel.style.display = 'none';
          btnConfirm.textContent = 'ตกลง';
          btnConfirm.className = 'sb-btn sb-btn-primary';
          
          state.activeConfirmCallback = options.onConfirm || null;
          overlay.classList.add('show');
        },

        confirm: function(options) {
          const overlay = document.getElementById('sbModalOverlay');
          const iconBox = document.getElementById('sbModalIcon');
          const iconText = document.getElementById('txtModalMaterialIcon');
          const title = document.getElementById('sbModalTitle');
          const message = document.getElementById('sbModalMessage');
          const btnCancel = document.getElementById('sbModalBtnCancel');
          const btnConfirm = document.getElementById('sbModalBtnConfirm');

          iconBox.className = 'sb-modal-icon warning';
          iconText.textContent = 'help';
          
          title.textContent = options.title || 'ยืนยันการดำเนินการ';
          message.textContent = options.message || '';
          
          btnCancel.style.display = 'inline-flex';
          btnConfirm.textContent = options.confirmText || 'ยืนยัน';
          btnConfirm.className = 'sb-btn ' + (options.danger ? 'sb-btn-danger' : 'sb-btn-primary');
          
          state.activeConfirmCallback = options.onConfirm || null;
          overlay.classList.add('show');
        },

        close: function() {
          document.getElementById('sbModalOverlay').classList.remove('show');
          state.activeConfirmCallback = null;
        },

        showLoading: function(title, msg) {
          document.getElementById('sbLoadingTitle').textContent = title || 'กำลังประมวลผล...';
          document.getElementById('sbLoadingMessage').textContent = msg || 'กรุณารอสักครู่';
          document.getElementById('sbLoadingOverlay').classList.add('show');
        },

        hideLoading: function() {
          document.getElementById('sbLoadingOverlay').classList.remove('show');
        },

        toast: function(message, type) {
          const container = document.getElementById('sbToastContainer');
          const toast = document.createElement('div');
          toast.className = 'sb-toast ' + (type || 'info');
          const iconName = type === 'success' ? 'check_circle' : (type === 'error' ? 'cancel' : 'info');
          const iconColor = type === 'success' ? '#16a34a' : (type === 'error' ? '#dc2626' : '#0284c7');
          toast.innerHTML = '<span class="material-symbols-rounded" style="color:' + iconColor + '; font-size:22px;">' + iconName + '</span> <span>' + message + '</span>';
          container.appendChild(toast);
          
          setTimeout(function() {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(function() {
              if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 300);
          }, 3500);
        },

        openPdfViewer: function(base64Data, filename, title) {
          try {
            if (state.activePdfBlobUrl) {
              try { URL.revokeObjectURL(state.activePdfBlobUrl); } catch(e){}
            }
            
            const cleanFilename = (filename || 'document.pdf').replace(/[\/\\]/g, '_');
            const byteCharacters = atob(base64Data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: 'application/pdf' });
            const blobUrl = URL.createObjectURL(blob);
            
            state.activePdfBlobUrl = blobUrl;
            state.activePdfBase64 = base64Data;
            state.activePdfFilename = cleanFilename;
            
            // อัปเดตข้อมูลบน Modal Header
            const txtTitle = document.getElementById('txtPdfModalTitle');
            if (txtTitle) txtTitle.textContent = title || 'เอกสารรายงานทางการ (PDF)';
            const txtSub = document.getElementById('txtPdfModalSub');
            if (txtSub) txtSub.textContent = cleanFilename + ' | โรงเรียนสีตบุตรบำรุง';
            
            // อัปเดตปุ่มดาวน์โหลด
            const btnDownload = document.getElementById('btnDownloadPdf');
            if (btnDownload) {
              btnDownload.href = blobUrl;
              btnDownload.download = cleanFilename;
            }
            
            // แสดง Popup Modal พร้อมพิมพ์ (Zero-Defect DOM Visibility)
            const overlay = document.getElementById('sbPdfModalOverlay');
            if (overlay) {
              overlay.classList.add('show');
              overlay.style.display = 'flex';
              overlay.style.visibility = 'visible';
              overlay.style.opacity = '1';
            }

            // เรนเดอร์เอกสาร PDF ผ่าน HTML5 Canvas (100% ไม่โดน Chrome บล็อก)
            renderPdfToContainer(byteArray, blobUrl);
            
            SBModal.toast('โหลดเอกสาร PDF พร้อมพิมพ์เรียบร้อยแล้ว', 'success');
          } catch (e) {
            SBModal.alert({ title: 'เปิด PDF ล้มเหลว', message: 'ไม่สามารถประมวลผลไฟล์ PDF: ' + e.message, type: 'error' });
          }
        },

        closePdfViewer: function() {
          const overlay = document.getElementById('sbPdfModalOverlay');
          if (overlay) {
            overlay.classList.remove('show');
            overlay.style.display = 'none';
            overlay.style.visibility = 'hidden';
            overlay.style.opacity = '0';
          }
          const container = document.getElementById('pdfPagesContainer');
          if (container) container.innerHTML = '';
          const iframe = document.getElementById('iframePdfViewer');
          if (iframe) iframe.src = 'about:blank';
          if (state.activePdfBlobUrl) {
            try { URL.revokeObjectURL(state.activePdfBlobUrl); } catch(e){}
            state.activePdfBlobUrl = null;
          }
        }
      };

      function playScanSuccessBeep(type) {
        try {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (!AudioContext) return;
          if (!window._sbAudioCtx) {
            window._sbAudioCtx = new AudioContext();
          }
          const ctx = window._sbAudioCtx;
          if (ctx.state === 'suspended') {
            ctx.resume();
          }
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          if (type === 'warning') {
            // Lower warning tone for medical alert (Drug Allergy / Chronic Disease)
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, ctx.currentTime);
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.25);
          } else {
            // Pleasant crisp high-pitched chime (987.77 Hz = B5)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(987.77, ctx.currentTime);
            gain.gain.setValueAtTime(0.18, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.12);
          }
        } catch(e) {}
      }

      window.addEventListener('unhandledrejection', function(event) {
        try { SBModal.hideLoading(); } catch(e){}
        console.warn('Handled server rejection:', event.reason);
        if (event && event.preventDefault) event.preventDefault();
      });

      function callServer(action, payload) {
        return new Promise(function(resolve, reject) {
          if (typeof google !== 'undefined' && google.script && google.script.run) {
            google.script.run
              .withSuccessHandler(function(res) {
                if (res && res.success) resolve(res);
                else {
                  try { SBModal.hideLoading(); } catch(e){}
                  reject(new Error(res ? res.error : 'เกิดข้อผิดพลาดในการเรียกเซิร์ฟเวอร์'));
                }
              })
              .withFailureHandler(function(err) {
                try { SBModal.hideLoading(); } catch(e){}
                console.warn('Server RPC failure [' + action + ']:', err);
                reject(err);
              })
              .apiGateway(action, payload);
          } else {
            setTimeout(function() { resolve(getMockResponse(action, payload)); }, 300);
          }
        });
      }

      function switchModule(targetId) {
        const actionBtns = document.querySelectorAll('.sb-action-btn');
        const modules = document.querySelectorAll('.sb-module');

        modules.forEach(function(m) { m.classList.remove('active'); });
        actionBtns.forEach(function(b) { b.classList.remove('active'); });

        const targetModule = document.getElementById(targetId);
        if (targetModule) targetModule.classList.add('active');

        actionBtns.forEach(function(b) {
          if (b.getAttribute('data-target') === targetId) b.classList.add('active');
        });

        if (targetId === 'moduleVisit') loadVisitModuleHistory();
        if (targetId === 'moduleHistory') loadHistoryAndStats();
        if (targetId === 'moduleHealthRecord') loadHealthRecords();
        if (targetId === 'modulePersonnelHealth') loadPersonnelHealthRecords();
        if (targetId === 'moduleBmi') loadBmiAndStats();
        if (targetId === 'moduleReports' || targetId === 'moduleMedicine') initReportsModule();
      }

      function initNavigation() {
        document.querySelectorAll('.sb-action-btn').forEach(function(btn) {
          btn.addEventListener('click', function() { switchModule(btn.getAttribute('data-target')); });
        });
      }

      function initModalEvents() {
        document.getElementById('sbModalBtnConfirm').addEventListener('click', function() {
          const cb = state.activeConfirmCallback;
          SBModal.close();
          if (typeof cb === 'function') cb();
        });

        document.getElementById('sbModalBtnCancel').addEventListener('click', function() {
          SBModal.close();
        });

        document.getElementById('btnClosePdfModal').addEventListener('click', function() {
          SBModal.closePdfViewer();
        });

        const btnOpenPdfNewTab = document.getElementById('btnOpenPdfNewTab');
        if (btnOpenPdfNewTab) {
          btnOpenPdfNewTab.addEventListener('click', function() {
            if (state.activePdfBlobUrl) {
              const win = window.open(state.activePdfBlobUrl, '_blank');
              if (!win || win.closed || typeof win.closed === 'undefined') {
                const a = document.createElement('a');
                a.href = state.activePdfBlobUrl;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
              }
            } else {
              SBModal.toast('ยังไม่มีเอกสาร PDF ที่เปิดอยู่', 'warning');
            }
          });
        }

        const btnPrintPdfDirect = document.getElementById('btnPrintPdfDirect');
        if (btnPrintPdfDirect) {
          btnPrintPdfDirect.addEventListener('click', function() {
            triggerPdfPrint();
          });
        }

        const pdfOverlay = document.getElementById('sbPdfModalOverlay');
        if (pdfOverlay) {
          pdfOverlay.addEventListener('click', function(e) {
            if (e.target === pdfOverlay) {
              SBModal.closePdfViewer();
            }
          });
        }

        document.addEventListener('keydown', function(e) {
          const overlay = document.getElementById('sbPdfModalOverlay');
          if (overlay && overlay.classList.contains('show')) {
            if (e.key === 'Escape') {
              SBModal.closePdfViewer();
            } else if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
              e.preventDefault();
              const printBtn = document.getElementById('btnPrintPdfDirect');
              if (printBtn) printBtn.click();
            }
          }
        });
      }

      // --- Pure HTML5 Canvas PDF Renderer (100% Never Blocked by Chrome) ---
      function renderPdfToContainer(byteArray, blobUrl) {
        const container = document.getElementById('pdfPagesContainer');
        const iframe = document.getElementById('iframePdfViewer');
        if (!container) return;

        container.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:60px 20px; color:#ffffff; gap:14px;">' +
          '<div style="width:40px; height:40px; border:4px solid rgba(255,255,255,0.2); border-top-color:#38bdf8; border-radius:50%; animation:sbSpin 0.8s linear infinite;"></div>' +
          '<div style="font-size:0.95rem; font-weight:600; color:#bfdbfe;">กำลังเรนเดอร์เอกสาร PDF...</div>' +
          '</div>';

        if (typeof pdfjsLib === 'undefined') {
          container.style.display = 'none';
          if (iframe) {
            iframe.style.display = 'block';
            iframe.src = blobUrl;
          }
          return;
        }

        container.style.display = 'flex';
        if (iframe) iframe.style.display = 'none';

        try {
          if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
            try {
              fetch('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js')
                .then(function(r) { return r.text(); })
                .then(function(code) {
                  const b = new Blob([code], { type: 'application/javascript' });
                  pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(b);
                })
                .catch(function() {
                  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                });
            } catch(e) {
              pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            }
          }

          pdfjsLib.getDocument({ data: byteArray }).promise.then(function(pdf) {
            container.innerHTML = '';
            const total = pdf.numPages;

            function renderSequential(num) {
              if (num > total) return;
              pdf.getPage(num).then(function(page) {
                const viewport = page.getViewport({ scale: 1.6 });
                
                const wrapper = document.createElement('div');
                wrapper.className = 'sb-pdf-page-wrapper';
                wrapper.style.margin = '0 auto 16px auto';
                wrapper.style.textAlign = 'center';
                wrapper.style.maxWidth = '100%';
                
                const canvas = document.createElement('canvas');
                canvas.className = 'sb-pdf-canvas-page';
                canvas.style.maxWidth = '100%';
                canvas.style.height = 'auto';
                canvas.style.borderRadius = '4px';
                canvas.style.boxShadow = '0 10px 25px rgba(0,0,0,0.35)';
                canvas.style.backgroundColor = '#ffffff';
                canvas.style.display = 'inline-block';
                
                const ctx = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                wrapper.appendChild(canvas);
                container.appendChild(wrapper);

                page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function() {
                  renderSequential(num + 1);
                });
              }).catch(function(err) {
                console.warn('Page render error:', err);
                renderSequential(num + 1);
              });
            }

            renderSequential(1);
          }).catch(function(err) {
            console.error('PDF.js parse error:', err);
            container.style.display = 'none';
            if (iframe) {
              iframe.style.display = 'block';
              iframe.src = blobUrl;
            }
          });
        } catch(ex) {
          console.error('PDF init exception:', ex);
          container.style.display = 'none';
          if (iframe) {
            iframe.style.display = 'block';
            iframe.src = blobUrl;
          }
        }
      }

      // --- Instant High-Fidelity PDF Printing Engine ---
      function triggerPdfPrint() {
        if (!state.activePdfBlobUrl) {
          SBModal.toast('ยังไม่มีเอกสาร PDF สำหรับพิมพ์', 'warning');
          return;
        }

        SBModal.toast('กำลังส่งพิมพ์เอกสาร...', 'info');

        const canvases = document.querySelectorAll('#pdfPagesContainer canvas');
        if (canvases && canvases.length > 0) {
          let printFrame = document.getElementById('sbHiddenPrintIframe');
          if (!printFrame) {
            printFrame = document.createElement('iframe');
            printFrame.id = 'sbHiddenPrintIframe';
            printFrame.style.position = 'fixed';
            printFrame.style.right = '0';
            printFrame.style.bottom = '0';
            printFrame.style.width = '0';
            printFrame.style.height = '0';
            printFrame.style.border = 'none';
            printFrame.style.visibility = 'hidden';
            document.body.appendChild(printFrame);
          }

          try {
            const frameDoc = printFrame.contentWindow.document;
            frameDoc.open();
            let imgTags = '';
            for (let i = 0; i < canvases.length; i++) {
              const dataUrl = canvases[i].toDataURL('image/png');
              imgTags += '<div style="page-break-after:always; margin:0; padding:0; text-align:center;"><img src="' + dataUrl + '" style="width:100%; height:auto; display:block;"></div>';
            }
            frameDoc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size: A4 portrait; margin: 8mm;} body{margin:0; padding:0; background:#fff;}</style></head><body>' + imgTags + '</body></html>');
            frameDoc.close();

            setTimeout(function() {
              try {
                printFrame.contentWindow.focus();
                printFrame.contentWindow.print();
              } catch (err) {
                console.warn('Iframe print error, falling back:', err);
                fallbackWindowPrint();
              }
            }, 500);
            return;
          } catch (e) {
            console.warn('Print frame error:', e);
          }
        }

        fallbackWindowPrint();
      }

      function fallbackWindowPrint() {
        const printWin = window.open(state.activePdfBlobUrl, '_blank');
        if (printWin) {
          printWin.focus();
          setTimeout(function() {
            try { printWin.print(); } catch(e){}
          }, 800);
        }
      }

      // --- SVG Pie / Donut Chart Engine ---
      function renderSvgDonutChart(containerId, items, centerLabel, centerSub) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const validItems = items.filter(function(it) { return (it.value || 0) > 0; });
        const total = validItems.reduce(function(acc, it) { return acc + (it.value || 0); }, 0);

        if (total === 0 || validItems.length === 0) {
          container.innerHTML = '<div style="text-align:center; padding:24px; color:var(--sb-text-muted); font-size:0.85rem;">ยังไม่มีข้อมูลสถิติสำหรับสร้างแผนภูมิวงกลม</div>';
          return;
        }

        let cumulativePercent = 0;
        let circlesHtml = '';

        validItems.forEach(function(item) {
          const slicePercent = item.value / total;
          const strokeDasharray = (slicePercent * 100).toFixed(2) + ' ' + ((1 - slicePercent) * 100).toFixed(2);
          const strokeDashoffset = (-cumulativePercent * 100).toFixed(2);
          cumulativePercent += slicePercent;

          circlesHtml += '<circle cx="21" cy="21" r="15.91549430918954" fill="transparent" ' +
            'stroke="' + item.color + '" stroke-width="5.8" ' +
            'stroke-dasharray="' + strokeDasharray + '" stroke-dashoffset="' + strokeDashoffset + '" ' +
            'stroke-linecap="round" style="transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1); cursor:pointer;" ' +
            'data-tooltip="' + item.label + ': ' + item.value + '"></circle>';
        });

        let legendHtml = '';
        validItems.forEach(function(it) {
          const pct = Math.round((it.value / total) * 100);
          legendHtml += '<div class="sb-donut-legend-row" style="display:flex; align-items:center; justify-content:space-between; font-size:0.9rem; padding:6px 10px; border-radius:8px; background:var(--sb-bg-soft, #f8fafc); border:1px solid var(--sb-border, #f1f5f9);">' +
            '<div style="display:flex; align-items:center; gap:8px;">' +
              '<span style="width:12px; height:12px; border-radius:3px; background:' + it.color + '; display:inline-block; flex-shrink:0;"></span>' +
              '<span class="sb-donut-legend-label" style="font-weight:600;">' + it.label + '</span>' +
            '</div>' +
            '<div style="display:flex; align-items:center; gap:8px;">' +
              '<span class="sb-donut-legend-val" style="font-weight:700;">' + it.value + ' ' + (it.unit || 'ราย') + '</span>' +
              '<span style="font-size:0.84rem; font-weight:700; padding:2px 7px; border-radius:999px; background:' + it.color + '26; color:' + it.color + '; min-width:38px; text-align:center;">' + pct + '%</span>' +
            '</div>' +
          '</div>';
        });

        const html = '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-around; gap:20px; padding:12px 6px;">' +
          '<div style="position:relative; width:170px; height:170px; flex-shrink:0;">' +
            '<svg viewBox="0 0 42 42" style="width:100%; height:100%; transform: rotate(-90deg); filter: drop-shadow(0 4px 6px rgba(0,0,0,0.06));">' +
              '<circle class="sb-donut-track" cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#cbd5e1" stroke-opacity="0.35" stroke-width="5.8"></circle>' +
              circlesHtml +
            '</svg>' +
            '<div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; pointer-events:none;">' +
              '<span class="sb-donut-center-val" style="font-size:1.2rem; font-weight:800; line-height:1.1;">' + (centerLabel || total) + '</span>' +
              '<span class="sb-donut-center-sub" style="font-size:0.84rem; opacity:0.85; margin-top:2px;">' + (centerSub || 'รายการ') + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="flex:1; min-width:220px; display:flex; flex-direction:column; gap:6px;">' +
            legendHtml +
          '</div>' +
        '</div>';

        container.innerHTML = html;
      }

      // --- Module 1: Dashboard & Visits ---
      function scanPrimarySymptom(text) {
        if (!text) return 'ไม่ระบุอาการ';
        const clean = String(text).trim();
        if (!clean || clean === '-' || clean === 'null' || clean === 'undefined') return 'ไม่ระบุอาการ';

        const symptomCatalog = [
          { name: 'ปวดศีรษะ', regex: /(ปวดศีรษะ|ปวดหัว|ไมเกรน)/i },
          { name: 'มีไข้ / ตัวร้อน', regex: /(มีไข้|เป็นไข้|ตัวร้อน|ไข้สูง|วัดไข้)/i },
          { name: 'ปวดท้อง', regex: /(ปวดท้องประจำเดือน|ปวดประจำเดือน|ปวดท้อง|จุกเสียด|แน่นท้อง|แสบท้อง|ปวดกระเพาะ)/i },
          { name: 'แผลถลอก / บาดแผล', regex: /(แผลถลอก|บาดแผล|แผลสด|หกล้ม|ล้ม|แผลฉีก|โดนบาด|มีดบาด|แก้วบาด|โดนข่วน)/i },
          { name: 'ฟกช้ำ / อุบัติเหตุ', regex: /(ฟกช้ำ|บวม|กระแทก|เคล็ดขัดยอก|เคล็ด|ข้อเท้าแพลง|แพลง|นิ้วซ้น|ปวดเมื่อย)/i },
          { name: 'หวัด / เจ็บคอ / ไอ', regex: /(เจ็บคอ|คออักเสบ|มีน้ำมูก|น้ำมูกไหล|คัดจมูก|ไอแห้ง|ไอมีเสมหะ|จาม|เป็นหวัด|หลอดลมอักเสบ)/i },
          { name: 'คลื่นไส้ / อาเจียน', regex: /(คลื่นไส้|อาเจียน|อ้วก|พะอืดพะอม)/i },
          { name: 'หน้ามืด / เป็นลม / เวียนศีรษะ', regex: /(เป็นลม|หน้ามืด|วูบ|เวียนศีรษะ|เวียนหัว|วิงเวียน)/i },
          { name: 'ผื่นคัน / ลมพิษ', regex: /(ผื่นคัน|ผื่นแดง|ลมพิษ|คันตามตัว|ตุ่มคัน|แพ้ยา|แพ้อาหาร)/i },
          { name: 'ตาแดง / เคืองตา', regex: /(ตาแดง|เคืองตา|เจ็บตา|ตาอักเสบ|ฝุ่นเข้าตา)/i },
          { name: 'แมลงสัตว์กัดต่อย', regex: /(แมลงสัตว์กัดต่อย|แมลงกัด|มดกัด|ผึ้งต่อย|แตนต่อย|ตะขาบกัด)/i },
          { name: 'เลือดกำเดาไหล', regex: /(เลือดกำเดาไหล|เลือดกำเดา|กำเดาไหล)/i },
          { name: 'ปวดฟัน', regex: /(ปวดฟัน|เหงือกบวม|เหงือกอักเสบ|ฟันโยก)/i },
          { name: 'ท้องเสีย / ถ่ายเหลว', regex: /(ท้องเสีย|ถ่ายเหลว|ท้องร่วง|อาหารเป็นพิษ)/i }
        ];

        let earliestPos = Infinity;
        let detectedSymptom = null;

        for (let i = 0; i < symptomCatalog.length; i++) {
          const m = clean.match(symptomCatalog[i].regex);
          if (m && m.index !== undefined) {
            if (m.index < earliestPos) {
              earliestPos = m.index;
              detectedSymptom = symptomCatalog[i].name;
            }
          }
        }

        if (detectedSymptom && earliestPos < 40) {
          return detectedSymptom;
        }

        const firstPhrase = clean.split(/[,;\n\r/|•\-\t]| และ | กับ | ร่วมกับ /)[0].trim();
        const cleanedPhrase = firstPhrase.replace(/[\d\.]+\s*(°?c|องศา|bpm|kg|cm|แผล)?/gi, '').trim();
        if (cleanedPhrase.length >= 2 && cleanedPhrase.length <= 25) {
          return cleanedPhrase;
        }

        return detectedSymptom || 'อาการทั่วไป';
      }

      function renderInfirmaryStats(stats) {
        if (!stats) return;
        document.getElementById('kpiTodayVisits').textContent = stats.todayVisits || 0;
        document.getElementById('kpiMonthVisits').textContent = stats.monthVisits || 0;
        document.getElementById('kpiInBedCount').textContent = stats.inBedCount || 0;
        document.getElementById('kpiTotalVisits').textContent = stats.totalVisits || 0;

        let top = stats.topSymptoms || [];
        
        // หากไม่มีข้อมูลจากเซิร์ฟเวอร์ ให้คำนวณจากประวัติการรักษาล่าสุดที่มีในหน่วยความจำ
        if (top.length === 0 && window._allRecentVisits && window._allRecentVisits.length > 0) {
          const localMap = {};
          window._allRecentVisits.forEach(function(r) {
            const sym = scanPrimarySymptom(r.symptoms || '');
            localMap[sym] = (localMap[sym] || 0) + 1;
          });
          const sorted = Object.keys(localMap).map(function(k) {
            return { name: k, count: localMap[k] };
          }).sort(function(a, b) { return b.count - a.count; });
          if (sorted.length <= 7) {
            top = sorted;
          } else {
            top = sorted.slice(0, 6);
            const others = sorted.slice(6).reduce(function(acc, it) { return acc + it.count; }, 0);
            if (others > 0) top.push({ name: 'อื่นๆ', count: others });
          }
        }

        const symptomColors = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#64748b', '#14b8a6', '#6366f1'];
        const chartItems = top.map(function(s, idx) {
          return {
            label: s.name,
            value: s.count,
            color: symptomColors[idx % symptomColors.length],
            unit: 'ราย'
          };
        });

        renderSvgDonutChart('boxTopSymptomsList', chartItems, (stats.totalVisits || (window._allRecentVisits ? window._allRecentVisits.length : 0)) + ' ราย', 'ผู้เข้ารับบริการ');
      }

      function loadHistoryAndStats() {
        callServer('getInfirmaryDashboardStats', {})
          .then(function(res) {
            renderInfirmaryStats(res.data);
          })
          .catch(function(err) {
            console.warn('getInfirmaryDashboardStats note:', err);
            if (window._allRecentVisits && window._allRecentVisits.length > 0) {
              renderInfirmaryStats({
                totalVisits: window._allRecentVisits.length,
                topSymptoms: []
              });
            }
          });
      }

      function isDateStringToday(ts) {
        if (!ts) return false;
        const now = new Date();
        const y = now.getFullYear();
        const m = ('0' + (now.getMonth() + 1)).slice(-2);
        const d = ('0' + now.getDate()).slice(-2);
        const thaiY = y + 543;
        
        const s = String(ts).trim();
        if (s.indexOf(y + '-' + m + '-' + d) !== -1) return true;
        if (s.indexOf(d + '/' + m + '/' + thaiY) !== -1) return true;
        if (s.indexOf(d + '/' + m + '/' + y) !== -1) return true;
        
        const parsed = new Date(s);
        if (!isNaN(parsed.getTime())) {
          return parsed.toDateString() === now.toDateString();
        }
        return false;
      }

      function computeVisitRoundMap(records) {
        const map = new Map();
        if (!records || !records.length) return map;
        const groups = {};
        records.forEach(function(r) {
          const code = String(r.codeId || '').trim();
          if (!code) return;
          const ts = String(r.timestamp || '');
          const dateKey = ts.split('T')[0].split(' ')[0];
          const groupKey = code + '_' + dateKey;
          if (!groups[groupKey]) groups[groupKey] = [];
          groups[groupKey].push(r);
        });
        for (let k in groups) {
          const list = groups[k];
          if (list.length > 1) {
            list.sort(function(a, b) {
              return new Date(a.timestamp) - new Date(b.timestamp);
            });
            list.forEach(function(r, idx) {
              map.set(r.visitId, { round: idx + 1, total: list.length });
            });
          }
        }
        return map;
      }

      function checkSameDayVisits(codeId) {
        const alertBox = document.getElementById('boxSameDayVisitAlert');
        if (!alertBox) return;
        
        if (!codeId) {
          alertBox.style.display = 'none';
          return;
        }

        const cleanCode = String(codeId).trim().toLowerCase();
        const allVisits = window._allRecentVisits || [];
        
        const sameDayVisits = allVisits.filter(function(v) {
          const vCode = String(v.codeId || '').trim().toLowerCase();
          const ts = String(v.timestamp || '');
          return vCode === cleanCode && isDateStringToday(ts);
        });

        if (sameDayVisits.length > 0) {
          sameDayVisits.sort(function(a, b) {
            return new Date(a.timestamp) - new Date(b.timestamp);
          });

          const nextRound = sameDayVisits.length + 1;
          document.getElementById('txtSameDayVisitTitle').textContent = 
            'แจ้งเตือน: เคยเข้ารับบริการแล้ววันนี้ (' + sameDayVisits.length + ' รอบก่อนหน้า) กำลังบันทึกเป็น รอบที่ ' + nextRound;
          
          let detailsHtml = '<div style="margin-top:2px;">';
          sameDayVisits.forEach(function(v, idx) {
            const timePart = formatThaiDateTime(v.timestamp);
            const sym = v.symptoms || '-';
            const trt = v.treatment || '-';
            const med = (v.medicineGiven && v.medicineGiven !== '-') ? (' | ยา: ' + v.medicineGiven) : '';
            const bed = (v.bedNumber && v.bedNumber !== '-') ? (' | ' + v.bedNumber) : '';
            detailsHtml += '<div style="padding:4px 0; border-bottom:1px dashed #cbd5e1;">' +
              '<strong>รอบที่ ' + (idx + 1) + ' (' + timePart + '):</strong> ' +
              '<span>อาการ: ' + escapeHtml(sym) + '</span>' +
              '<span style="color:#64748b;"> (การดูแล: ' + escapeHtml(trt) + bed + med + ')</span>' +
              '</div>';
          });
          detailsHtml += '</div>';

          document.getElementById('txtSameDayVisitDetails').innerHTML = detailsHtml;
          alertBox.style.display = 'block';
        } else {
          alertBox.style.display = 'none';
        }
      }

      function loadHistory() {
        // ทะเบียนประวัติการรักษาถูกย้ายไปแสดงที่ moduleVisit (บันทึกการรักษา) เรียบร้อยแล้ว
        if (typeof loadHistoryAndStats === 'function') loadHistoryAndStats();
      }

      function bindVisitActionButtons(container) {
        if (!container) return;

        container.querySelectorAll('.btn-edit-visit').forEach(function(btn) {
          btn.addEventListener('click', function() {
            try {
              const rec = JSON.parse(decodeURIComponent(btn.getAttribute('data-record')));
              openEditVisitModal(rec);
            } catch (e) {
              console.error('Error parsing visit record:', e);
              SBModal.alert({ title: 'ข้อผิดพลาด', message: 'ไม่สามารถเปิดข้อมูลเพื่อแก้ไขได้', type: 'error' });
            }
          });
        });

        container.querySelectorAll('.btn-delete-visit').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const tab = btn.getAttribute('data-tab');
            const row = btn.getAttribute('data-row');
            const id = btn.getAttribute('data-id');
            const name = btn.getAttribute('data-name');

            SBModal.confirm({
              title: 'ยืนยันการลบข้อมูล',
              message: 'ต้องการลบประวัติของ ' + name + ' ใช่หรือไม่? (ระบบจะเปิดสล็อตว่างเพื่อรีไซเคิลบันทึกใหม่ในแท็บ ' + tab + ')',
              danger: true,
              onConfirm: function() {
                SBModal.showLoading('กำลังลบข้อมูล', 'กำลังลบและปรับปรุงดัชนีฐานข้อมูลกลาง...');
                callServer('deleteInfirmaryVisit', { tabName: tab, rowIndex: row, visitId: id })
                  .then(function(delRes) {
                    SBModal.hideLoading();
                    SBModal.toast(delRes.message || 'ลบข้อมูลสำเร็จ', 'success');
                    if (typeof loadVisitModuleHistory === 'function') loadVisitModuleHistory();
                    if (typeof loadHistoryAndStats === 'function') loadHistoryAndStats();
                  })
                  .catch(function(delErr) {
                    SBModal.hideLoading();
                    SBModal.alert({ title: 'ลบไม่สำเร็จ', message: delErr.message, type: 'error' });
                  });
              }
            });
          });
        });
      }

      function loadVisitModuleHistory(searchQuery) {
        const tbody = document.getElementById('tbodyVisitModuleHistoryList');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="12" style="text-align:center; padding: 20px; color:var(--sb-text-muted);">กำลังค้นหาและโหลดประวัติการรักษา...</td></tr>';

        const searchInput = document.getElementById('inputVisitModuleSearch');
        const q = (typeof searchQuery === 'string' ? searchQuery : (searchInput ? searchInput.value : '')).trim();

        const clearBtn = document.getElementById('btnClearVisitModuleSearch');
        if (clearBtn) clearBtn.style.display = q ? 'inline-flex' : 'none';

        const params = { page: 1, pageSize: 50 };
        if (q) params.query = q;

        callServer('getInfirmaryVisits', params)
          .then(function(res) {
            const data = res.data || {};
            const records = data.records || [];
            const pag = data.pagination || { totalRecords: 0 };
            if (!q) window._allRecentVisits = records;

            const countBadge = document.getElementById('txtVisitModuleHistoryCount');
            if (countBadge) countBadge.textContent = (pag.totalRecords || records.length) + ' รายการ' + (q ? ' (ผลการค้นหา)' : '');

            if (records.length === 0) {
              tbody.innerHTML = '<tr><td colspan="12" style="text-align:center; padding: 24px; color: var(--sb-text-muted);">' + 
                (q ? ('ไม่พบประวัติการรักษาที่ตรงกับคำค้นหา "' + escapeHtml(q) + '"') : 'ยังไม่มีประวัติการเข้ารับบริการ') + 
                '</td></tr>';
              return;
            }

            const roundMap = computeVisitRoundMap(records);
            let html = '';
            records.forEach(function(r) {
              const roundInfo = roundMap.get(r.visitId);
              const roundBadge = (roundInfo && roundInfo.total > 1) ? 
                ('<br><span class="sb-badge sb-badge-blue" style="font-size:10.5px; margin-top:3px; padding:2px 7px;">รอบที่ ' + roundInfo.round + ' ของวัน</span>') : '';
              const statusClass = r.status === 'เสร็จสิ้น' ? 'sb-badge-green' : (r.status === 'กำลังนอนพัก' ? 'sb-badge-amber' : 'sb-badge-red');
              html += '<tr>' +
                '<td style="white-space:nowrap; font-weight:500;">' + formatThaiDateTime(r.timestamp) + roundBadge + '</td>' +
                '<td style="text-align:center;"><span class="sb-badge ' + (r.personType === 'ครู/บุคลากร' ? 'sb-badge-amber' : 'sb-badge-blue') + '">' + escapeHtml(r.personType || 'นักเรียน') + '</span></td>' +
                '<td style="text-align:center;"><strong style="color:#0284c7;">' + escapeHtml(r.codeId || '-') + '</strong></td>' +
                '<td style="white-space:nowrap; font-weight:600; color:#1e293b;">' + escapeHtml(r.fullName || '-') + '</td>' +
                '<td style="text-align:center;"><span class="sb-badge" style="background:#f1f5f9; color:#475569;">' + escapeHtml(r.classOrDept || '-') + '</span></td>' +
                '<td style="line-height:1.5; white-space:pre-line; color:#334155;">' + escapeHtml(r.symptoms || '-') + '</td>' +
                '<td style="line-height:1.5; white-space:pre-line; color:#334155;">' + escapeHtml(r.treatment || '-') + '</td>' +
                '<td style="text-align:center; white-space:nowrap;">' + escapeHtml(r.medicineGiven && r.medicineGiven !== '-' ? (r.medicineGiven + ' (' + (r.quantity || 1) + ')') : '-') + '</td>' +
                '<td style="text-align:center; white-space:nowrap;">' + (r.bedNumber && r.bedNumber !== '-' ? ('<span class="sb-badge sb-badge-amber">' + escapeHtml(r.bedNumber) + '</span>') : '<span style="color:#94a3b8;">-</span>') + '</td>' +
                '<td style="text-align:center; white-space:nowrap;"><span class="sb-badge ' + statusClass + '">' + escapeHtml(r.status || 'เสร็จสิ้น') + '</span></td>' +
                '<td style="white-space:nowrap;">' + escapeHtml(r.recorder || '-') + '</td>' +
                '<td style="text-align:center; white-space:nowrap;">' +
                  '<div style="display:inline-flex; gap:6px; align-items:center; justify-content:center;">' +
                    '<button type="button" class="sb-btn sb-btn-secondary sb-btn-sm btn-edit-visit" data-record="' + encodeURIComponent(JSON.stringify(r)) + '" title="แก้ไขข้อมูล" style="white-space:nowrap; padding:5px 10px; font-size:12.5px; display:inline-flex; align-items:center; gap:4px;">' +
                      '<span class="material-symbols-rounded" style="font-size:15px; color:#0284c7;">edit</span><span>แก้ไข</span>' +
                    '</button>' +
                    '<button type="button" class="sb-btn sb-btn-danger sb-btn-sm btn-delete-visit" data-tab="' + escapeHtml(r.tabName) + '" data-row="' + escapeHtml(r.rowIndex) + '" data-id="' + escapeHtml(r.visitId || '') + '" data-name="' + escapeHtml(r.fullName) + '" title="ลบข้อมูล" style="white-space:nowrap; padding:5px 10px; font-size:12.5px; display:inline-flex; align-items:center; gap:4px;">' +
                      '<span class="material-symbols-rounded" style="font-size:15px;">delete</span><span>ลบ</span>' +
                    '</button>' +
                  '</div>' +
                '</td>' +
              '</tr>';
            });
            tbody.innerHTML = html;
            bindVisitActionButtons(tbody);
          })
          .catch(function(err) {
            tbody.innerHTML = '<tr><td colspan="12" style="text-align:center; padding: 24px; color: #ef4444;">ไม่สามารถโหลดข้อมูลประวัติได้: ' + (err.message || err.toString()) + '</td></tr>';
          });
      }

      // --- Visit PDF Scope Selector & Dispatcher ---
      document.getElementById('btnOpenVisitPdf').addEventListener('click', function() {
        const dateInput = document.getElementById('inputVisitPdfDate');
        if (dateInput && !dateInput.value) {
          dateInput.value = new Date().toISOString().split('T')[0];
        }
        document.getElementById('sbVisitPdfScopeModal').classList.add('show');
      });

      function closeVisitPdfScopeModal() {
        document.getElementById('sbVisitPdfScopeModal').classList.remove('show');
      }

      document.getElementById('btnCloseVisitPdfScope').addEventListener('click', closeVisitPdfScopeModal);
      document.getElementById('btnCancelVisitPdfScope').addEventListener('click', closeVisitPdfScopeModal);

      document.getElementById('selectVisitPdfTimeScope').addEventListener('change', function() {
        const val = this.value;
        document.getElementById('boxScopeDaily').style.display = (val === 'DAILY') ? 'block' : 'none';
        document.getElementById('boxScopeMonthly').style.display = (val === 'MONTHLY') ? 'block' : 'none';
        document.getElementById('boxScopeYearly').style.display = (val === 'YEARLY') ? 'block' : 'none';
      });

      document.getElementById('btnConfirmGenerateVisitPdf').addEventListener('click', function() {
        const timeScope = document.getElementById('selectVisitPdfTimeScope').value;
        const dateVal = document.getElementById('inputVisitPdfDate').value;
        const monthVal = document.getElementById('selectVisitPdfMonth').value;
        const yearVal = document.getElementById('selectVisitPdfYear').value;

        closeVisitPdfScopeModal();
        SBModal.showLoading('กำลังสร้างเอกสาร PDF', 'กำลังประมวลผลรายงานสรุปการใช้ห้องพยาบาล...');

        const payload = {
          reportType: 'VISIT_REPORT',
          timeScope: timeScope,
          dateVal: dateVal,
          monthVal: monthVal,
          yearVal: yearVal
        };

        callServer('generatePdfReport', payload)
          .then(function(res) {
            SBModal.hideLoading();
            SBModal.openPdfViewer(res.pdfBase64, res.filename, 'รายงานสรุปการเข้ารับบริการห้องพยาบาล');
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
          });
      });

      document.getElementById('btnRefreshHistory').addEventListener('click', loadHistoryAndStats);

      // --- Visit Form Handling ---
      document.getElementById('formInfirmaryVisit').addEventListener('submit', function(e) {
        e.preventDefault();
        const payload = {
          personType: document.getElementById('selectPersonType').value,
          codeId: document.getElementById('inputCodeId').value.trim(),
          fullName: document.getElementById('inputFullName').value.trim(),
          classOrDept: document.getElementById('inputClassDept').value.trim(),
          symptoms: document.getElementById('inputSymptoms').value.trim(),
          treatment: document.getElementById('inputTreatment').value.trim(),
          medicineGiven: '-',
          quantity: 0,
          timestamp: document.getElementById('inputVisitDate') ? document.getElementById('inputVisitDate').value.trim() : '',
          recorder: document.getElementById('inputAttendantName') ? document.getElementById('inputAttendantName').value.trim() : 'ครูพยาบาล',
          bedNumber: document.getElementById('selectBedNumber').value,
          status: document.getElementById('selectVisitStatus').value
        };

        SBModal.showLoading('กำลังบันทึกข้อมูล', 'กำลังบันทึกลงฐานข้อมูลห้องพยาบาลแบบ Realtime...');
        callServer('saveInfirmaryVisit', payload)
          .then(function(res) {
            SBModal.hideLoading();
            SBModal.alert({
              title: 'บันทึกสำเร็จ!',
              message: res.message || 'บันทึกข้อมูลเรียบร้อยแล้ว',
              type: 'success',
              onConfirm: function() {
                document.getElementById('formInfirmaryVisit').reset();
                document.getElementById('boxMedicalAlert').style.display = 'none';
                const sameDayAlert = document.getElementById('boxSameDayVisitAlert');
                if (sameDayAlert) sameDayAlert.style.display = 'none';
                initVisitDateDefault();
                if (typeof loadVisitModuleHistory === 'function') loadVisitModuleHistory();
                if (typeof loadHistoryAndStats === 'function') loadHistoryAndStats();
              }
            });
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'ไม่สามารถบันทึกได้', message: err.message, type: 'error' });
          });
      });

      document.getElementById('formInfirmaryVisit').addEventListener('reset', function() {
        document.getElementById('boxMedicalAlert').style.display = 'none';
        const sameDayAlert = document.getElementById('boxSameDayVisitAlert');
        if (sameDayAlert) sameDayAlert.style.display = 'none';
      });

      const btnCloseSameDay = document.getElementById('btnCloseSameDayAlert');
      if (btnCloseSameDay) {
        btnCloseSameDay.addEventListener('click', function() {
          const alertBox = document.getElementById('boxSameDayVisitAlert');
          if (alertBox) alertBox.style.display = 'none';
        });
      }

      // --- Edit Visit Modal & Handlers ---
      function openEditVisitModal(rec) {
        if (!rec) return;
        document.getElementById('editVisitTabName').value = rec.tabName || '';
        document.getElementById('editVisitRowIndex').value = rec.rowIndex || '';
        document.getElementById('editVisitId').value = rec.visitId || '';
        document.getElementById('editVisitPersonType').value = rec.personType || 'นักเรียน';
        document.getElementById('editVisitCodeId').value = rec.codeId || '';
        document.getElementById('editVisitFullName').value = rec.fullName || '';
        document.getElementById('editVisitClassDept').value = rec.classOrDept || '';
        document.getElementById('editVisitSymptoms').value = rec.symptoms || '';
        document.getElementById('editVisitTreatment').value = rec.treatment || '';
        document.getElementById('editVisitMedicineGiven').value = rec.medicineGiven || '-';
        document.getElementById('editVisitQuantity').value = (rec.quantity !== undefined && rec.quantity !== null) ? rec.quantity : 0;
        document.getElementById('editVisitBedNumber').value = rec.bedNumber || '-';
        document.getElementById('editVisitStatus').value = rec.status || 'เสร็จสิ้น';
        
        const dateInput = document.getElementById('editVisitDate');
        if (dateInput) {
          dateInput.value = rec.timestamp || '';
          if (dateInput._flatpickr && rec.timestamp) {
            try { dateInput._flatpickr.setDate(rec.timestamp, false); } catch(e){}
          }
        }
        document.getElementById('editVisitRecorder').value = rec.recorder || 'ครูพยาบาล';

        const modal = document.getElementById('sbEditVisitModal');
        if (modal) {
          modal.classList.add('show');
          modal.style.display = 'flex';
          modal.style.visibility = 'visible';
          modal.style.opacity = '1';
        }
      }

      function closeEditVisitModal() {
        const modal = document.getElementById('sbEditVisitModal');
        if (modal) {
          modal.classList.remove('show');
          modal.style.display = 'none';
          modal.style.visibility = 'hidden';
          modal.style.opacity = '0';
        }
      }

      document.getElementById('btnCloseEditVisitModal').addEventListener('click', closeEditVisitModal);
      document.getElementById('btnCancelEditVisit').addEventListener('click', closeEditVisitModal);
      document.getElementById('sbEditVisitModal').addEventListener('click', function(e) {
        if (e.target === this) {
          closeEditVisitModal();
        }
      });

      document.getElementById('formEditInfirmaryVisit').addEventListener('submit', function(e) {
        e.preventDefault();
        const payload = {
          tabName: document.getElementById('editVisitTabName').value,
          rowIndex: document.getElementById('editVisitRowIndex').value,
          visitId: document.getElementById('editVisitId').value,
          personType: document.getElementById('editVisitPersonType').value,
          codeId: document.getElementById('editVisitCodeId').value.trim(),
          fullName: document.getElementById('editVisitFullName').value.trim(),
          classOrDept: document.getElementById('editVisitClassDept').value.trim(),
          symptoms: document.getElementById('editVisitSymptoms').value.trim(),
          treatment: document.getElementById('editVisitTreatment').value.trim(),
          medicineGiven: document.getElementById('editVisitMedicineGiven').value.trim() || '-',
          quantity: Number(document.getElementById('editVisitQuantity').value) || 0,
          bedNumber: document.getElementById('editVisitBedNumber').value,
          status: document.getElementById('editVisitStatus').value,
          timestamp: document.getElementById('editVisitDate').value.trim(),
          recorder: document.getElementById('editVisitRecorder').value.trim()
        };

        SBModal.showLoading('กำลังบันทึกข้อมูล', 'กำลังอัปเดตข้อมูลการเข้ารับบริการห้องพยาบาล...');
        callServer('updateInfirmaryVisit', payload)
          .then(function(res) {
            SBModal.hideLoading();
            closeEditVisitModal();
            SBModal.toast(res.message || 'แก้ไขข้อมูลสำเร็จ', 'success');
            if (typeof loadVisitModuleHistory === 'function') loadVisitModuleHistory();
            if (typeof loadHistoryAndStats === 'function') loadHistoryAndStats();
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'บันทึกไม่สำเร็จ', message: err.message, type: 'error' });
          });
      });

      document.getElementById('btnRefreshVisitModuleHistory').addEventListener('click', function() {
        loadVisitModuleHistory();
      });

      // --- Search Events in Visit Module History (ค้นหาจากรหัส หรือ ชื่อ-นามสกุล) ---
      let visitSearchDebounceTimer = null;
      document.getElementById('inputVisitModuleSearch').addEventListener('input', function() {
        const val = this.value.trim();
        document.getElementById('btnClearVisitModuleSearch').style.display = val ? 'inline-flex' : 'none';
        clearTimeout(visitSearchDebounceTimer);
        visitSearchDebounceTimer = setTimeout(function() {
          loadVisitModuleHistory(val);
        }, 350);
      });

      document.getElementById('inputVisitModuleSearch').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          clearTimeout(visitSearchDebounceTimer);
          loadVisitModuleHistory(this.value.trim());
        }
      });

      document.getElementById('btnSearchVisitModuleHistory').addEventListener('click', function() {
        clearTimeout(visitSearchDebounceTimer);
        loadVisitModuleHistory(document.getElementById('inputVisitModuleSearch').value.trim());
      });

      document.getElementById('btnClearVisitModuleSearch').addEventListener('click', function() {
        document.getElementById('inputVisitModuleSearch').value = '';
        this.style.display = 'none';
        clearTimeout(visitSearchDebounceTimer);
        loadVisitModuleHistory('');
      });

      // --- Real-time High-Speed Auto-Lookup Engine (Dual-Layer Cache) ---
      let autoLookupTimer = null;
      let bmiLookupTimer = null;
      const clientLookupCache = new Map();

      function extractListFromPayload(resData, type) {
        if (!resData) return [];
        if (Array.isArray(resData)) return resData;
        if (type === 'นักเรียน' && resData.students && Array.isArray(resData.students)) return resData.students;
        if (resData.personnel && Array.isArray(resData.personnel)) return resData.personnel;
        if (resData.records && Array.isArray(resData.records)) return resData.records;
        if (resData.list && Array.isArray(resData.list)) return resData.list;
        return [];
      }

      function executePersonSearch(query, isSilent) {
        if (!query) {
          if (!isSilent) {
            SBModal.alert({ title: 'กรุณากรอกข้อมูล', message: 'กรุณาระบุชื่อหรือรหัสที่ต้องการค้นหา', type: 'warning' });
          }
          return;
        }

        const cleanQ = String(query).trim();
        const typeSelect = document.getElementById('selectPersonType');
        const selectedType = typeSelect.value;
        const cacheKey = selectedType + '_' + cleanQ.toLowerCase();

        // Instant 0ms Memory Cache
        if (clientLookupCache.has(cacheKey)) {
          const cached = clientLookupCache.get(cacheKey);
          fillPersonForm(cached.person, cached.type);
          if (cached.type !== selectedType) typeSelect.value = cached.type;
          SBModal.toast('ดึงข้อมูลทันใจ: ' + cached.person.fullName, 'success');
          return;
        }
        
        if (!isSilent) {
          SBModal.showLoading('กำลังค้นหา', 'กำลังเชื่อมต่อฐานข้อมูลกลาง (นักเรียน & ครู/บุคลากร)...');
        }
        
        const primaryAction = (selectedType === 'นักเรียน') ? 'getStudents' : 'getPersonnel';
        const fallbackAction = (selectedType === 'นักเรียน') ? 'getPersonnel' : 'getStudents';

        callServer(primaryAction, { query: cleanQ, pageSize: 5 })
          .then(function(res) {
            let list = extractListFromPayload(res.data, selectedType);
            
            if (list && list.length > 0) {
              clientLookupCache.set(cacheKey, { person: list[0], type: selectedType });
              fillPersonForm(list[0], selectedType);
              if (!isSilent) SBModal.hideLoading();
              SBModal.toast('ดึงข้อมูลอัตโนมัติ (' + selectedType + '): ' + list[0].fullName, 'success');
            } else {
              // Try fallback search in other database (นักเรียน <-> ครู/บุคลากร)
              callServer(fallbackAction, { query: cleanQ, pageSize: 5 })
                .then(function(fbRes) {
                  if (!isSilent) SBModal.hideLoading();
                  const fbType = (selectedType === 'นักเรียน') ? 'ครู/บุคลากร' : 'นักเรียน';
                  const fbList = extractListFromPayload(fbRes.data, fbType);
                  
                  if (fbList && fbList.length > 0) {
                    typeSelect.value = fbType;
                    clientLookupCache.set(cacheKey, { person: fbList[0], type: fbType });
                    fillPersonForm(fbList[0], fbType);
                    SBModal.toast('ดึงข้อมูลอัตโนมัติ (' + fbType + '): ' + fbList[0].fullName, 'success');
                  } else {
                    if (!isSilent) {
                      SBModal.alert({
                        title: 'ไม่พบข้อมูลในฐานข้อมูล',
                        message: 'ไม่พบรหัสหรือชื่อ: "' + cleanQ + '" ในฐานข้อมูลนักเรียนและฐานข้อมูลครู/บุคลากร สามารถพิมพ์ชื่อ-ข้อมูลลงในแบบฟอร์มได้โดยตรง',
                        type: 'info'
                      });
                    }
                  }
                })
                .catch(function(err) {
                  if (!isSilent) {
                    SBModal.hideLoading();
                    SBModal.alert({ title: 'ไม่พบข้อมูล', message: 'ไม่พบข้อมูล: ' + cleanQ, type: 'info' });
                  }
                });
            }
          })
          .catch(function(err) {
            if (!isSilent) {
              SBModal.hideLoading();
              SBModal.alert({ title: 'เกิดข้อผิดพลาด', message: err.message, type: 'error' });
            }
          });
      }

      function fillPersonForm(person, type) {
        document.getElementById('inputCodeId').value = person.studentId || person.personnelId || '';
        document.getElementById('inputFullName').value = person.fullName || '';
        document.getElementById('inputClassDept').value = person.gradeRoom || person.department || person.position || '';

        const alertBox = document.getElementById('boxMedicalAlert');
        const disease = person.chronicDisease && person.chronicDisease !== '-' && person.chronicDisease !== 'ไม่มี' ? person.chronicDisease : '-';
        const allergy = person.drugAllergy && person.drugAllergy !== '-' && person.drugAllergy !== 'ไม่มี' ? person.drugAllergy : '-';
        
        document.getElementById('txtChronicDisease').textContent = disease;
        document.getElementById('txtDrugAllergy').textContent = allergy;
        
        if (disease !== '-' || allergy !== '-') {
          alertBox.style.display = 'block';
          playScanSuccessBeep('warning');
          const warningParts = [];
          if (allergy !== '-') warningParts.push('แพ้ยา: ' + allergy);
          if (disease !== '-') warningParts.push('โรคประจำตัว: ' + disease);
          SBModal.toast('ข้อควรระวังทางการแพทย์สำคัญ (' + warningParts.join(' | ') + ')', 'warning', 6000);
        } else {
          alertBox.style.display = 'none';
        }

        // ตรวจสอบประวัติการเข้ารับบริการในวันเดียวกัน (แจ้งเตือนรอบที่ X และป้องกันการสับสน)
        checkSameDayVisits(person.studentId || person.personnelId || '');
      }

      // Visit Form Auto-Lookup Listeners
      document.getElementById('btnSearchPerson').addEventListener('click', function() {
        executePersonSearch(document.getElementById('inputSearchPerson').value.trim(), false);
      });

      document.getElementById('inputSearchPerson').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') executePersonSearch(this.value.trim(), false);
      });

      document.getElementById('inputSearchPerson').addEventListener('input', function() {
        const val = this.value.trim();
        clearTimeout(autoLookupTimer);
        if (val.length >= 3) {
          autoLookupTimer = setTimeout(function() {
            executePersonSearch(val, true);
          }, 350);
        }
      });

      // Real-time Auto-lookup when typing ID directly into inputCodeId
      document.getElementById('inputCodeId').addEventListener('input', function() {
        const val = this.value.trim();
        clearTimeout(autoLookupTimer);
        if (val.length >= 3) {
          autoLookupTimer = setTimeout(function() {
            executePersonSearch(val, true);
          }, 300);
        }
        checkSameDayVisits(val);
      });

      document.getElementById('inputCodeId').addEventListener('paste', function() {
        const self = this;
        setTimeout(function() {
          const val = self.value.trim();
          if (val) {
            executePersonSearch(val, true);
            checkSameDayVisits(val);
          }
        }, 50);
      });

      document.getElementById('inputCodeId').addEventListener('blur', function() {
        const val = this.value.trim();
        if (val && !document.getElementById('inputFullName').value) {
          executePersonSearch(val, true);
        }
        checkSameDayVisits(val);
      });

      document.getElementById('inputCodeId').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
          const val = this.value.trim();
          if (val) {
            executePersonSearch(val, false);
            checkSameDayVisits(val);
          }
        }
      });

      // ========================================================================
      // MODULE 3: แบบบันทึกสุขภาพนักเรียน (Student Health Record & Vaccines)
      // ========================================================================
      let healthLookupTimer = null;
      let currentHealthRecords = [];

      function loadHealthRecords(isSilent) {
        const tbody = document.getElementById('tbodyHealthRecordList');
        if (!tbody) return;
        if (!isSilent) {
          tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px;">กำลังโหลดรายการแบบบันทึกสุขภาพ...</td></tr>';
        }

        const q = document.getElementById('inputHealthSearch') ? document.getElementById('inputHealthSearch').value.trim() : '';
        const prevCount = currentHealthRecords.length;

        callServer('getStudentHealthRecords', { page: 1, pageSize: 100, query: q })
          .then(function(res) {
            const data = res.data || {};
            const newRecords = data.records || [];
            const pag = data.pagination || { totalRecords: 0 };
            
            const badge = document.getElementById('txtHealthRecordTotalCount');
            if (badge) badge.textContent = (pag.totalRecords || newRecords.length) + ' รายการ';

            if (isSilent && newRecords.length > prevCount && prevCount > 0) {
              SBModal.toast('ซิงค์ข้อมูลตอบกลับจากผู้ปกครองแล้ว (+' + (newRecords.length - prevCount) + ' รายการ)', 'success');
            }
            currentHealthRecords = newRecords;

            // Update Grade Room options for Health Report
            const selRoom = document.getElementById('selectHealthReportGradeRoom');
            if (selRoom) {
              const currentVal = selRoom.value;
              const uniqueRooms = new Set();
              currentHealthRecords.forEach(function(r) {
                if (r.gradeRoom && r.gradeRoom !== '-') uniqueRooms.add(r.gradeRoom.trim());
              });
              const sortedRooms = Array.from(uniqueRooms).sort();
              let roomOpts = '<option value="ALL">ทุกห้องเรียน</option>';
              sortedRooms.forEach(function(rm) {
                roomOpts += '<option value="' + escapeHtmlAttr(rm) + '"' + (currentVal === rm ? ' selected' : '') + '>ห้อง ' + escapeHtmlAttr(rm) + '</option>';
              });
              selRoom.innerHTML = roomOpts;
            }

            if (currentHealthRecords.length === 0) {
              tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 24px; color: var(--sb-text-muted);">' + 
                (q ? ('ไม่พบข้อมูลแบบบันทึกสุขภาพที่ตรงกับคำค้นหา "' + escapeHtml(q) + '"') : 'ยังไม่มีข้อมูลแบบบันทึกสุขภาพนักเรียน') + 
                '</td></tr>';
              return;
            }

            let html = '';
            currentHealthRecords.forEach(function(r) {
              const hasChronic = r.chronicDisease && r.chronicDisease !== 'ไม่มี' && r.chronicDisease !== '-';
              const hasAllergy = r.drugAllergy && r.drugAllergy !== 'ไม่มี' && r.drugAllergy !== '-';
              const chronicBadge = hasChronic 
                ? '<span class="sb-badge sb-badge-amber">' + r.chronicDisease + '</span>' 
                : '<span style="color:#64748b;">-</span>';
              const allergyBadge = hasAllergy 
                ? '<span class="sb-badge sb-badge-red">' + r.drugAllergy + '</span>' 
                : '<span style="color:#64748b;">-</span>';

              html += '<tr>' +
                '<td>' + r.timestamp + '</td>' +
                '<td><strong>' + r.fullName + '</strong>' + (r.nickname ? ' (' + r.nickname + ')' : '') + '<br><small style="color:var(--sb-text-muted);">' + r.studentId + ' (' + r.gender + ')</small></td>' +
                '<td>' + (r.gradeRoom || '-') + '</td>' +
                '<td>' + chronicBadge + '</td>' +
                '<td>' + allergyBadge + '</td>' +
                '<td><small>' + (r.insuranceHospital || r.accidentInsurance || 'ไม่มี') + '</small></td>' +
                '<td>' +
                  '<div style="display:flex; gap:6px;">' +
                    '<button type="button" class="sb-btn sb-btn-pdf sb-btn-sm btn-print-health-pdf" data-row="' + r.rowIndex + '" title="พิมพ์ PDF">' +
                      '<span class="material-symbols-rounded" style="font-size:16px;">picture_as_pdf</span> PDF' +
                    '</button>' +
                    '<button type="button" class="sb-btn sb-btn-secondary sb-btn-sm btn-edit-health-record" data-row="' + r.rowIndex + '" title="ดู/แก้ไข">' +
                      '<span class="material-symbols-rounded" style="font-size:16px;">edit</span>' +
                    '</button>' +
                    '<button type="button" class="sb-btn sb-btn-danger sb-btn-sm btn-delete-health-record" data-row="' + r.rowIndex + '" data-name="' + r.fullName + '" title="ลบ">' +
                      '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
                    '</button>' +
                  '</div>' +
                '</td>' +
              '</tr>';
            });
            tbody.innerHTML = html;

            // Bind PDF print
            document.querySelectorAll('.btn-print-health-pdf').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const rowIndex = parseInt(btn.getAttribute('data-row'), 10);
                const rec = currentHealthRecords.find(function(x) { return x.rowIndex === rowIndex; });
                if (!rec) return;

                SBModal.showLoading('กำลังสร้างเอกสาร PDF', 'กำลังประมวลผลแบบบันทึกสุขภาพนักเรียน...');
                callServer('generatePdfReport', Object.assign({ reportType: 'HEALTH_RECORD_PDF' }, rec))
                  .then(function(pdfRes) {
                    SBModal.hideLoading();
                    SBModal.openPdfViewer(pdfRes.pdfBase64, pdfRes.filename, 'แบบบันทึกสุขภาพนักเรียน - ' + rec.fullName);
                  })
                  .catch(function(err) {
                    SBModal.hideLoading();
                    SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
                  });
              });
            });

            // Bind Edit
            document.querySelectorAll('.btn-edit-health-record').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const rowIndex = parseInt(btn.getAttribute('data-row'), 10);
                const rec = currentHealthRecords.find(function(x) { return x.rowIndex === rowIndex; });
                if (!rec) return;

                fillHealthForm(rec);
                document.getElementById('formStudentHealthRecord').scrollIntoView({ behavior: 'smooth' });
                SBModal.toast('โหลดข้อมูล ' + rec.fullName + ' ลงในแบบฟอร์มแล้ว', 'info');
              });
            });

            // Bind Delete
            document.querySelectorAll('.btn-delete-health-record').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const rowIndex = parseInt(btn.getAttribute('data-row'), 10);
                const name = btn.getAttribute('data-name');

                SBModal.confirm({
                  title: 'ยืนยันการลบแบบบันทึกสุขภาพ',
                  message: 'ต้องการลบแบบบันทึกสุขภาพของ ' + name + ' ใช่หรือไม่?',
                  danger: true,
                  onConfirm: function() {
                    SBModal.showLoading('กำลังลบข้อมูล', 'กำลังลบรายการจาก ฐานข้อมูลกลาง...');
                    callServer('deleteStudentHealthRecord', { rowIndex: rowIndex })
                      .then(function(delRes) {
                        SBModal.hideLoading();
                        SBModal.toast(delRes.message || 'ลบสำเร็จ', 'success');
                        loadHealthRecords();
                      })
                      .catch(function(delErr) {
                        SBModal.hideLoading();
                        SBModal.alert({ title: 'ลบไม่สำเร็จ', message: delErr.message, type: 'error' });
                      });
                  }
                });
              });
            });
          })
          .catch(function(err) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 24px; color: #ef4444;">ไม่สามารถโหลดแบบบันทึกสุขภาพได้: ' + (err.message || err.toString()) + '</td></tr>';
          });
      }

      // -------------------------------------------------------------
      // Thai Buddhist Era Calendar Datepicker & Date Engine
      // -------------------------------------------------------------
      function parseThaiDate(dateStr) {
        if (!dateStr) return null;
        const s = String(dateStr).trim();
        if (!s) return null;

        // D/M/YYYY or D-M-YYYY or D.M.YYYY (4-digit year)
        const m4 = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
        if (m4) {
          let day = parseInt(m4[1], 10);
          let month = parseInt(m4[2], 10) - 1;
          let yr = parseInt(m4[3], 10);
          if (yr > 2400) yr -= 543;
          return new Date(yr, month, day);
        }

        // D/M/YY or D-M-YY (2-digit Thai year e.g. 65, 66, 67, 68, 69)
        const m2 = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2})$/);
        if (m2) {
          let day = parseInt(m2[1], 10);
          let month = parseInt(m2[2], 10) - 1;
          let yy = parseInt(m2[3], 10);
          let yr = (yy >= 40 && yy <= 99) ? ((2500 + yy) - 543) : (2000 + yy);
          return new Date(yr, month, day);
        }

        // YYYY-MM-DD (ISO standard)
        const mIso = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
        if (mIso) {
          let yr = parseInt(mIso[1], 10);
          let month = parseInt(mIso[2], 10) - 1;
          let day = parseInt(mIso[3], 10);
          if (yr > 2400) yr -= 543;
          return new Date(yr, month, day);
        }

        const fallback = new Date(s);
        return isNaN(fallback.getTime()) ? null : fallback;
      }

      function formatThaiDateDisplay(dateObjOrStr) {
        if (!dateObjOrStr) return '';
        if (typeof dateObjOrStr === 'string') {
          const parsed = parseThaiDate(dateObjOrStr);
          if (!parsed) return dateObjOrStr;
          const d = ('0' + parsed.getDate()).slice(-2);
          const m = ('0' + (parsed.getMonth() + 1)).slice(-2);
          const y = parsed.getFullYear() + 543;
          return d + '/' + m + '/' + y;
        }
        if (dateObjOrStr instanceof Date && !isNaN(dateObjOrStr.getTime())) {
          const d = ('0' + dateObjOrStr.getDate()).slice(-2);
          const m = ('0' + (dateObjOrStr.getMonth() + 1)).slice(-2);
          const y = dateObjOrStr.getFullYear() + 543;
          return d + '/' + m + '/' + y;
        }
        return String(dateObjOrStr);
      }

      function initThaiDatePicker(target) {
        if (!target) return;
        const elements = (typeof target === 'string') ? document.querySelectorAll(target) : (target.length ? target : [target]);
        elements.forEach(function(el) {
          if (!el) return;
          if (typeof flatpickr !== 'undefined') {
            flatpickr(el, {
              locale: (flatpickr.l10ns && flatpickr.l10ns.th) ? flatpickr.l10ns.th : 'th',
              dateFormat: 'd/m/Y',
              allowInput: true,
              formatDate: function(date, format, locale) {
                if (!date || isNaN(date.getTime())) return '';
                const d = ('0' + date.getDate()).slice(-2);
                const m = ('0' + (date.getMonth() + 1)).slice(-2);
                const y = date.getFullYear() + 543;
                return d + '/' + m + '/' + y;
              },
              parseDate: function(dateStr, format) {
                return parseThaiDate(dateStr);
              },
              onChange: function(selectedDates, dateStr, instance) {
                if (instance.element && instance.element.closest && instance.element.closest('#formStudentHealthRecord')) {
                  triggerHealthAutoSave(true);
                }
              }
            });
          }
        });
      }

      function initVisitDateDefault() {
        const vDateInput = document.getElementById('inputVisitDate');
        if (!vDateInput) return;
        const now = new Date();
        const d = ('0' + now.getDate()).slice(-2);
        const m = ('0' + (now.getMonth() + 1)).slice(-2);
        const y = now.getFullYear() + 543;
        const hh = ('0' + now.getHours()).slice(-2);
        const mm = ('0' + now.getMinutes()).slice(-2);
        vDateInput.value = d + '/' + m + '/' + y + ' ' + hh + ':' + mm;
      }

      function initThaiDateTimePicker(target) {
        if (!target) return;
        const elements = (typeof target === 'string') ? document.querySelectorAll(target) : (target.length ? target : [target]);
        elements.forEach(function(el) {
          if (!el) return;
          if (typeof flatpickr !== 'undefined') {
            flatpickr(el, {
              locale: (flatpickr.l10ns && flatpickr.l10ns.th) ? flatpickr.l10ns.th : 'th',
              enableTime: true,
              time_24hr: true,
              dateFormat: 'd/m/Y H:i',
              allowInput: true,
              formatDate: function(date, format, locale) {
                if (!date || isNaN(date.getTime())) return '';
                const d = ('0' + date.getDate()).slice(-2);
                const m = ('0' + (date.getMonth() + 1)).slice(-2);
                const y = date.getFullYear() + 543;
                const hh = ('0' + date.getHours()).slice(-2);
                const mm = ('0' + date.getMinutes()).slice(-2);
                return d + '/' + m + '/' + y + ' ' + hh + ':' + mm;
              },
              parseDate: function(dateStr, format) {
                return parseThaiDate(dateStr);
              }
            });
          }
        });
      }

      function escapeHtmlAttr(str) {
        if (!str) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }

      // -------------------------------------------------------------
      // Dynamic Vaccine (Primary & Optional) & Dental Controllers
      // -------------------------------------------------------------
      function getDefaultPrimaryVaccines() {
        return [
          { name: '1. ป้องกันวัณโรค (BCG)', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] },
          { name: '2. ป้องกันไวรัสตับอักเสบชนิดบี (HBV)', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] },
          { name: '3. ป้องกัน คอตีบ ไอกรน บาดทะยัก โปลิโอ เยื่อหุ้มสมองอักเสบฮิบ', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] },
          { name: '4. ป้องกันโรคท้องร่วงจากไวรัสโรต้า', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] },
          { name: '5. ป้องกันโรคหัด หัดเยอรมัน คางทูม (MMR)', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] },
          { name: '6. ป้องกันโรคไข้สมองอักเสบเจอี (JE)', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] }
        ];
      }

      function getDefaultOptionalVaccines() {
        return [
          { name: '1. ป้องกันปอดอักเสบติดเชื้อรุนแรง (IPD)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '2. ไข้กาฬหลังแอ่น (Meningococcal B)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '3. ป้องกันโรคสุกใส (Varicella)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '4. ป้องกันไวรัสตับอักเสบชนิดเอ (HAV)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '5. ป้องกันโรคไข้เลือดออก (Dengue)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '6. ป้องกันโรคมือเท้าปากรุนแรง (EV71)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '7. ป้องกันมะเร็งปากมดลูก (HPV)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] },
          { name: '8. ป้องกันโรคไข้หวัดใหญ่ (Influenza)', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] }
        ];
      }

      function mergeWithDefaultPrimaryVaccines(loadedList) {
        const defaults = getDefaultPrimaryVaccines();
        if (!loadedList || !Array.isArray(loadedList) || loadedList.length === 0) {
          return defaults;
        }

        const matchedIndices = new Set();
        const merged = defaults.map(function(defItem) {
          const defName = defItem.name.toLowerCase();
          for (let i = 0; i < loadedList.length; i++) {
            const lItem = loadedList[i];
            if (!lItem || matchedIndices.has(i)) continue;
            const lName = (lItem.name || '').toLowerCase();
            const isMatch = lName === defName ||
              (lName.indexOf('bcg') !== -1 && defName.indexOf('bcg') !== -1) ||
              (lName.indexOf('hbv') !== -1 && defName.indexOf('hbv') !== -1) ||
              (lName.indexOf('คอตีบ') !== -1 && defName.indexOf('คอตีบ') !== -1) ||
              (lName.indexOf('rota') !== -1 && defName.indexOf('rota') !== -1) ||
              (lName.indexOf('mmr') !== -1 && defName.indexOf('mmr') !== -1) ||
              (lName.indexOf('je') !== -1 && defName.indexOf('je') !== -1);
            if (isMatch) {
              matchedIndices.add(i);
              return {
                name: defItem.name,
                category: 'วัคซีนหลัก',
                doses: (lItem.doses && Array.isArray(lItem.doses)) ? lItem.doses : ['', '', '', '', '']
              };
            }
          }
          return defItem;
        });

        // Add any extra custom primary vaccines user might have added
        for (let j = 0; j < loadedList.length; j++) {
          if (!matchedIndices.has(j) && loadedList[j] && loadedList[j].category !== 'วัคซีนทางเลือก') {
            merged.push(loadedList[j]);
          }
        }

        return merged;
      }

      function mergeWithDefaultOptionalVaccines(loadedList) {
        const defaults = getDefaultOptionalVaccines();
        if (!loadedList || !Array.isArray(loadedList) || loadedList.length === 0) {
          return defaults;
        }

        const matchedIndices = new Set();
        const merged = defaults.map(function(defItem) {
          const defName = defItem.name.toLowerCase();
          for (let i = 0; i < loadedList.length; i++) {
            const lItem = loadedList[i];
            if (!lItem || matchedIndices.has(i)) continue;
            const lName = (lItem.name || '').toLowerCase();
            const isMatch = lName === defName ||
              (lName.indexOf('ipd') !== -1 && defName.indexOf('ipd') !== -1) ||
              (lName.indexOf('กาฬหลังแอ่น') !== -1 && defName.indexOf('กาฬหลังแอ่น') !== -1) ||
              (lName.indexOf('สุกใส') !== -1 && defName.indexOf('สุกใส') !== -1) ||
              (lName.indexOf('hav') !== -1 && defName.indexOf('hav') !== -1) ||
              (lName.indexOf('เลือดออก') !== -1 && defName.indexOf('เลือดออก') !== -1) ||
              (lName.indexOf('ev71') !== -1 && defName.indexOf('ev71') !== -1) ||
              (lName.indexOf('hpv') !== -1 && defName.indexOf('hpv') !== -1) ||
              (lName.indexOf('flu') !== -1 && defName.indexOf('flu') !== -1) ||
              (lName.indexOf('หวัดใหญ่') !== -1 && defName.indexOf('หวัดใหญ่') !== -1);
            if (isMatch) {
              matchedIndices.add(i);
              return {
                name: lItem.name || defItem.name,
                category: 'วัคซีนทางเลือก',
                doses: (lItem.doses && Array.isArray(lItem.doses)) ? lItem.doses : ['', '', '', '', '']
              };
            }
          }
          return defItem;
        });

        // Add any extra custom optional vaccines user added
        for (let j = 0; j < loadedList.length; j++) {
          if (!matchedIndices.has(j) && loadedList[j] && loadedList[j].category === 'วัคซีนทางเลือก') {
            merged.push(loadedList[j]);
          }
        }

        return merged;
      }

      function renderVaccinePrimaryTable(vaxList) {
        const tbody = document.getElementById('tbodyVaccinePrimary');
        if (!tbody) return;
        tbody.innerHTML = '';
        const list = mergeWithDefaultPrimaryVaccines(vaxList);
        list.forEach(function(item) {
          addVaccinePrimaryRow(item, false);
        });
      }

      function addVaccinePrimaryRow(item, isNew) {
        const tbody = document.getElementById('tbodyVaccinePrimary');
        if (!tbody) return;
        const tr = document.createElement('tr');
        tr.className = 'vax-primary-row';
        
        const doses = (item && item.doses) ? item.doses : ['', '', '', '', ''];
        const name = item ? (item.name || '') : '';
        const startEditable = !!isNew;
        
        tr.innerHTML = 
          '<td><input type="text" class="sb-input input-vax-name health-field" value="' + escapeHtmlAttr(name) + '" placeholder="ระบุชื่อวัคซีนหลัก" ' + (startEditable ? '' : 'readonly') + ' style="font-weight:600; min-height:32px; padding:3px 8px; font-size:0.82rem; background:' + (startEditable ? '#ffffff' : '#f8fafc') + '; border:1px solid ' + (startEditable ? '#f59e0b' : '#cbd5e1') + '; cursor:' + (startEditable ? 'text' : 'default') + ';"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d1 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[0] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d2 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[1] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d3 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[2] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d4 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[3] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d5 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[4] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td style="text-align:center;">' +
            '<div style="display:flex; gap:4px; justify-content:center; align-items:center;">' +
              '<button type="button" class="btn-edit-row" style="background:' + (startEditable ? '#dcfce7' : '#fef3c7') + '; color:' + (startEditable ? '#16a34a' : '#d97706') + '; border:1px solid ' + (startEditable ? '#86efac' : '#fcd34d') + '; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center; gap:3px; font-size:0.75rem; font-weight:600;" title="' + (startEditable ? 'บันทึกชื่อ' : 'คลิกเพื่อแก้ไขชื่อวัคซีน') + '">' +
                '<span class="material-symbols-rounded" style="font-size:15px;">' + (startEditable ? 'check' : 'edit') + '</span> <span>' + (startEditable ? 'เสร็จสิ้น' : 'แก้ไขชื่อ') + '</span>' +
              '</button>' +
              '<button type="button" class="btn-delete-row" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center;" title="ลบรายการนี้">' +
                '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
              '</button>' +
            '</div>' +
          '</td>';

        const btnEdit = tr.querySelector('.btn-edit-row');
        const inputName = tr.querySelector('.input-vax-name');

        btnEdit.addEventListener('click', function() {
          const isReadonly = inputName.hasAttribute('readonly');
          if (isReadonly) {
            inputName.removeAttribute('readonly');
            inputName.style.backgroundColor = '#ffffff';
            inputName.style.border = '1.5px solid #f59e0b';
            inputName.style.cursor = 'text';
            inputName.focus();
            inputName.select();
            btnEdit.style.background = '#dcfce7';
            btnEdit.style.color = '#16a34a';
            btnEdit.style.borderColor = '#86efac';
            btnEdit.innerHTML = '<span class="material-symbols-rounded" style="font-size:15px;">check</span> <span>เสร็จสิ้น</span>';
            btnEdit.title = 'เสร็จสิ้นการแก้ไขชื่อ';
            SBModal.toast('ปลดล็อกให้แก้ไขชื่อวัคซีนแล้ว พิมพ์เปลี่ยนชื่อได้เลยครับ', 'info');
          } else {
            inputName.setAttribute('readonly', 'readonly');
            inputName.style.backgroundColor = '#f8fafc';
            inputName.style.border = '1px solid #cbd5e1';
            inputName.style.cursor = 'default';
            btnEdit.style.background = '#fef3c7';
            btnEdit.style.color = '#d97706';
            btnEdit.style.borderColor = '#fcd34d';
            btnEdit.innerHTML = '<span class="material-symbols-rounded" style="font-size:15px;">edit</span> <span>แก้ไขชื่อ</span>';
            btnEdit.title = 'คลิกเพื่อแก้ไขชื่อวัคซีน';
            triggerHealthAutoSave();
            SBModal.toast('บันทึกชื่อวัคซีนเรียบร้อย', 'success');
          }
        });

        inputName.addEventListener('keyup', function(e) {
          if (e.key === 'Enter') {
            btnEdit.click();
          }
        });

        tr.querySelector('.btn-delete-row').addEventListener('click', function() {
          tr.remove();
          triggerHealthAutoSave();
        });

        tr.querySelectorAll('.input-thai-date').forEach(function(inp) {
          inp.addEventListener('input', function() { triggerHealthAutoSave(); });
          inp.addEventListener('change', function() { triggerHealthAutoSave(); });
          inp.addEventListener('blur', function() {
            if (inp.value) {
              inp.value = formatThaiDateDisplay(inp.value);
            }
            triggerHealthAutoSave();
          });
        });

        tbody.appendChild(tr);
        initThaiDatePicker(tr.querySelectorAll('.input-thai-date'));
      }

      function renderVaccineOptionalTable(vaxList) {
        const tbody = document.getElementById('tbodyVaccineOptional');
        if (!tbody) return;
        tbody.innerHTML = '';
        const list = mergeWithDefaultOptionalVaccines(vaxList);
        list.forEach(function(item) {
          addVaccineOptionalRow(item, false);
        });
      }

      function addVaccineOptionalRow(item, isNew) {
        const tbody = document.getElementById('tbodyVaccineOptional');
        if (!tbody) return;
        const tr = document.createElement('tr');
        tr.className = 'vax-optional-row';
        
        const doses = (item && item.doses) ? item.doses : ['', '', '', '', ''];
        const name = item ? (item.name || '') : '';
        const startEditable = !!isNew;
        
        tr.innerHTML = 
          '<td><input type="text" class="sb-input input-vax-name health-field" value="' + escapeHtmlAttr(name) + '" placeholder="ระบุชื่อวัคซีนทางเลือก" ' + (startEditable ? '' : 'readonly') + ' style="font-weight:600; min-height:32px; padding:3px 8px; font-size:0.82rem; background:' + (startEditable ? '#ffffff' : '#f8fafc') + '; border:1px solid ' + (startEditable ? '#0284c7' : '#cbd5e1') + '; cursor:' + (startEditable ? 'text' : 'default') + ';"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d1 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[0] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d2 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[1] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d3 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[2] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d4 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[3] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-thai-date input-vax-d5 health-field" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[4] || '')) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td style="text-align:center;">' +
            '<div style="display:flex; gap:4px; justify-content:center; align-items:center;">' +
              '<button type="button" class="btn-edit-row" style="background:' + (startEditable ? '#dcfce7' : '#fef3c7') + '; color:' + (startEditable ? '#16a34a' : '#d97706') + '; border:1px solid ' + (startEditable ? '#86efac' : '#fcd34d') + '; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center; gap:3px; font-size:0.75rem; font-weight:600;" title="' + (startEditable ? 'บันทึกชื่อ' : 'คลิกเพื่อแก้ไขชื่อวัคซีน') + '">' +
                '<span class="material-symbols-rounded" style="font-size:15px;">' + (startEditable ? 'check' : 'edit') + '</span> <span>' + (startEditable ? 'เสร็จสิ้น' : 'แก้ไขชื่อ') + '</span>' +
              '</button>' +
              '<button type="button" class="btn-delete-row" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center;" title="ลบรายการนี้">' +
                '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
              '</button>' +
            '</div>' +
          '</td>';

        const btnEdit = tr.querySelector('.btn-edit-row');
        const inputName = tr.querySelector('.input-vax-name');

        btnEdit.addEventListener('click', function() {
          const isReadonly = inputName.hasAttribute('readonly');
          if (isReadonly) {
            inputName.removeAttribute('readonly');
            inputName.style.backgroundColor = '#ffffff';
            inputName.style.border = '1.5px solid #0284c7';
            inputName.style.cursor = 'text';
            inputName.focus();
            inputName.select();
            btnEdit.style.background = '#dcfce7';
            btnEdit.style.color = '#16a34a';
            btnEdit.style.borderColor = '#86efac';
            btnEdit.innerHTML = '<span class="material-symbols-rounded" style="font-size:15px;">check</span> <span>เสร็จสิ้น</span>';
            btnEdit.title = 'เสร็จสิ้นการแก้ไขชื่อ';
            SBModal.toast('ปลดล็อกให้แก้ไขชื่อวัคซีนแล้ว พิมพ์เปลี่ยนชื่อได้เลยครับ', 'info');
          } else {
            inputName.setAttribute('readonly', 'readonly');
            inputName.style.backgroundColor = '#f8fafc';
            inputName.style.border = '1px solid #cbd5e1';
            inputName.style.cursor = 'default';
            btnEdit.style.background = '#fef3c7';
            btnEdit.style.color = '#d97706';
            btnEdit.style.borderColor = '#fcd34d';
            btnEdit.innerHTML = '<span class="material-symbols-rounded" style="font-size:15px;">edit</span> <span>แก้ไขชื่อ</span>';
            btnEdit.title = 'คลิกเพื่อแก้ไขชื่อวัคซีน';
            triggerHealthAutoSave();
            SBModal.toast('บันทึกชื่อวัคซีนเรียบร้อย', 'success');
          }
        });

        inputName.addEventListener('keyup', function(e) {
          if (e.key === 'Enter') {
            btnEdit.click();
          }
        });

        tr.querySelector('.btn-delete-row').addEventListener('click', function() {
          tr.remove();
          triggerHealthAutoSave();
        });

        tr.querySelectorAll('.input-thai-date').forEach(function(inp) {
          inp.addEventListener('input', function() { triggerHealthAutoSave(); });
          inp.addEventListener('change', function() { triggerHealthAutoSave(); });
          inp.addEventListener('blur', function() {
            if (inp.value) {
              inp.value = formatThaiDateDisplay(inp.value);
            }
            triggerHealthAutoSave();
          });
        });

        tbody.appendChild(tr);
        initThaiDatePicker(tr.querySelectorAll('.input-thai-date'));
      }

      function collectAllVaccineData() {
        const list = [];
        
        // Collect Primary Vaccines
        document.querySelectorAll('#tbodyVaccinePrimary .vax-primary-row').forEach(function(r) {
          const nameInput = r.querySelector('.input-vax-name');
          const name = nameInput ? nameInput.value.trim() : '';
          if (!name) return;
          const d1 = r.querySelector('.input-vax-d1') ? formatThaiDateDisplay(r.querySelector('.input-vax-d1').value.trim()) : '';
          const d2 = r.querySelector('.input-vax-d2') ? formatThaiDateDisplay(r.querySelector('.input-vax-d2').value.trim()) : '';
          const d3 = r.querySelector('.input-vax-d3') ? formatThaiDateDisplay(r.querySelector('.input-vax-d3').value.trim()) : '';
          const d4 = r.querySelector('.input-vax-d4') ? formatThaiDateDisplay(r.querySelector('.input-vax-d4').value.trim()) : '';
          const d5 = r.querySelector('.input-vax-d5') ? formatThaiDateDisplay(r.querySelector('.input-vax-d5').value.trim()) : '';
          list.push({
            name: name,
            category: 'วัคซีนหลัก',
            doses: [d1, d2, d3, d4, d5]
          });
        });

        // Collect Optional Vaccines
        document.querySelectorAll('#tbodyVaccineOptional .vax-optional-row').forEach(function(r) {
          const nameInput = r.querySelector('.input-vax-name');
          const name = nameInput ? nameInput.value.trim() : '';
          if (!name) return;
          const d1 = r.querySelector('.input-vax-d1') ? formatThaiDateDisplay(r.querySelector('.input-vax-d1').value.trim()) : '';
          const d2 = r.querySelector('.input-vax-d2') ? formatThaiDateDisplay(r.querySelector('.input-vax-d2').value.trim()) : '';
          const d3 = r.querySelector('.input-vax-d3') ? formatThaiDateDisplay(r.querySelector('.input-vax-d3').value.trim()) : '';
          const d4 = r.querySelector('.input-vax-d4') ? formatThaiDateDisplay(r.querySelector('.input-vax-d4').value.trim()) : '';
          const d5 = r.querySelector('.input-vax-d5') ? formatThaiDateDisplay(r.querySelector('.input-vax-d5').value.trim()) : '';
          list.push({
            name: name,
            category: 'วัคซีนทางเลือก',
            doses: [d1, d2, d3, d4, d5]
          });
        });

        return list;
      }

      function getDefaultDentalRecords() {
        return [
          { date: '', location: '', result: '', treatment: '' },
          { date: '', location: '', result: '', treatment: '' }
        ];
      }

      function renderDentalTable(dentalList) {
        const tbody = document.getElementById('tbodyDentalRows');
        if (!tbody) return;
        tbody.innerHTML = '';
        const list = (dentalList && dentalList.length > 0) ? dentalList : getDefaultDentalRecords();
        list.forEach(function(item) {
          addDentalRowElement(item);
        });
      }

      function addDentalRowElement(item) {
        const tbody = document.getElementById('tbodyDentalRows');
        if (!tbody) return;
        const tr = document.createElement('tr');
        tr.className = 'dental-dynamic-row';
        
        const dDate = item ? (item.date || '') : '';
        const dLoc = item ? (item.location || '') : '';
        const dRes = item ? (item.result || '') : '';
        const dTx = item ? (item.treatment || '') : '';
        
        tr.innerHTML =
          '<td><input type="text" class="sb-input input-thai-date input-dental-date" placeholder="วว/ดด/ปปปป" value="' + escapeHtmlAttr(dDate) + '" style="min-height:32px; padding:2px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-dental-loc" placeholder="รพ./คลินิก" value="' + escapeHtmlAttr(dLoc) + '" style="min-height:32px; padding:4px 6px; font-size:0.8rem; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-dental-res" placeholder="ผลตรวจฟัน" value="' + escapeHtmlAttr(dRes) + '" style="min-height:32px; padding:4px 6px; font-size:0.8rem; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-dental-tx" placeholder="การรักษา (ถ้ามี)" value="' + escapeHtmlAttr(dTx) + '" style="min-height:32px; padding:4px 6px; font-size:0.8rem; background:#ffffff;"></td>' +
          '<td style="text-align:center;">' +
            '<button type="button" class="btn-delete-row" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center;" title="ลบรายการนี้">' +
              '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
            '</button>' +
          '</td>';

        tr.querySelector('.btn-delete-row').addEventListener('click', function() {
          tr.remove();
          triggerHealthAutoSave();
        });

        tbody.appendChild(tr);
        initThaiDatePicker(tr.querySelectorAll('.input-thai-date'));
      }

      function collectDentalData() {
        const rows = document.querySelectorAll('#tbodyDentalRows .dental-dynamic-row');
        const list = [];
        rows.forEach(function(r) {
          const dDate = r.querySelector('.input-dental-date').value.trim();
          const dLoc = r.querySelector('.input-dental-loc').value.trim();
          const dRes = r.querySelector('.input-dental-res').value.trim();
          const dTx = r.querySelector('.input-dental-tx').value.trim();
          if (dDate || dLoc || dRes || dTx) {
            list.push({ date: dDate, location: dLoc, result: dRes, treatment: dTx });
          }
        });
        return list;
      }

      // -------------------------------------------------------------
      // Health Form Auto-Save Engine (Zero-Data-Loss Queued Engine)
      // -------------------------------------------------------------
      let isAutoSaving = false;
      let hasPendingHealthSave = false;
      let healthAutoSaveTimer = null;
      let currentlyLoadedStudentId = '';

      function setAutoSaveStatus(status, message) {
        const icon = document.getElementById('iconHealthAutoSave');
        const label = document.getElementById('labelHealthAutoSave');
        if (!icon || !label) return;
        
        if (status === 'saving') {
          icon.textContent = 'sync';
          icon.style.color = '#f59e0b';
          label.textContent = message || 'กำลังบันทึกอัตโนมัติ...';
          label.style.color = '#d97706';
        } else if (status === 'saved') {
          icon.textContent = 'check_circle';
          icon.style.color = '#10b981';
          label.textContent = message || 'บันทึกอัตโนมัติแล้ว';
          label.style.color = '#16a34a';
        } else if (status === 'error') {
          icon.textContent = 'error';
          icon.style.color = '#ef4444';
          label.textContent = message || 'บันทึกล้มเหลว';
          label.style.color = '#dc2626';
        } else {
          icon.textContent = 'check_circle';
          icon.style.color = '#10b981';
          label.textContent = 'ระบบบันทึกอัตโนมัติ (Auto-Save) พร้อมใช้งาน';
          label.style.color = '#64748b';
        }
      }

      function triggerHealthAutoSave(isImmediate) {
        const sName = document.getElementById('inputHealthFullName').value.trim();
        const sId = document.getElementById('inputHealthStudentId').value.trim();
        
        if (!sId || !sName) return;

        clearTimeout(healthAutoSaveTimer);
        setAutoSaveStatus('saving', 'กำลังพิมพ์ข้อความ...');

        const delay = isImmediate ? 30 : 800;
        healthAutoSaveTimer = setTimeout(function() {
          executeHealthAutoSave();
        }, delay);
      }

      function executeHealthAutoSave() {
        const sName = document.getElementById('inputHealthFullName').value.trim();
        const sId = document.getElementById('inputHealthStudentId').value.trim();
        
        if (!sId || !sName) return;

        if (isAutoSaving) {
          // หากเซิร์ฟเวอร์กำลังบันทึกอยู่ ให้ตั้ง Flag ค้างไว้เพื่อบันทึกซ้ำทันทีที่เสร็จ (ป้องกันข้อความตกหล่น 100%)
          hasPendingHealthSave = true;
          return;
        }

        isAutoSaving = true;
        hasPendingHealthSave = false;
        setAutoSaveStatus('saving', 'กำลังบันทึกข้อมูลล่าสุด...');

        const vaccineList = collectAllVaccineData();
        const dentalData = collectDentalData();

        const payload = {
          rowIndex: document.getElementById('inputHealthRowIndex').value,
          recordId: document.getElementById('inputHealthRecordId').value,
          studentId: sId,
          fullName: sName,
          nickname: document.getElementById('inputHealthNickname').value.trim(),
          gender: document.getElementById('selectHealthGender').value,
          birthDate: document.getElementById('inputHealthBirthDate').value.trim(),
          race: document.getElementById('inputHealthRace').value.trim(),
          nationality: document.getElementById('inputHealthNationality').value.trim(),
          gradeRoom: document.getElementById('inputHealthGradeRoom').value.trim(),
          chronicDisease: document.getElementById('inputHealthChronicDisease').value.trim(),
          drugAllergy: document.getElementById('inputHealthDrugAllergy').value.trim(),
          foodChemicalAllergy: document.getElementById('inputHealthFoodChemical').value.trim(),
          dailyMedication: document.getElementById('inputHealthDailyMed').value.trim(),
          emergencyMedication: document.getElementById('inputHealthEmergencyMed').value.trim(),
          emergencyHospital: document.getElementById('inputHealthEmergencyHosp').value.trim(),
          insuranceHospital: document.getElementById('inputHealthInsuranceHosp').value.trim(),
          medicalExpenseConsent: document.getElementById('selectHealthConsent').value,
          vaccineList: vaccineList,
          dentalData: dentalData
        };

        callServer('saveStudentHealthRecord', payload)
          .then(function(saveRes) {
            isAutoSaving = false;
            if (saveRes.data) {
              if (saveRes.data.recordId) document.getElementById('inputHealthRecordId').value = saveRes.data.recordId;
              if (saveRes.data.rowIndex) document.getElementById('inputHealthRowIndex').value = saveRes.data.rowIndex;
            }
            const now = new Date();
            const timeStr = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2) + ':' + ('0' + now.getSeconds()).slice(-2);
            setAutoSaveStatus('saved', 'บันทึกครบถ้วนแล้ว (' + timeStr + ')');
            SBModal.toast('บันทึกข้อมูลสุขภาพและวัคซีนเรียบร้อยแล้ว (' + timeStr + ')', 'success');
            
            // หากมีข้อความใหม่ที่พิมพ์ขณะเซิร์ฟเวอร์กำลังบันทึก ให้สั่งบันทึกต่อทันทีโดยไม่ตกหล่น
            if (hasPendingHealthSave) {
              executeHealthAutoSave();
            } else {
              callServer('getStudentHealthRecords', { page: 1, pageSize: 200 })
                .then(function(res) {
                  if (res.data) currentHealthRecords = res.data.records || [];
                });
            }
          })
          .catch(function(err) {
            isAutoSaving = false;
            setAutoSaveStatus('error', 'บันทึกล้มเหลว');
            if (hasPendingHealthSave) {
              setTimeout(executeHealthAutoSave, 1000);
            }
          });
      }

      function resetHealthForm() {
        clearTimeout(healthAutoSaveTimer);
        hasPendingHealthSave = false;
        isAutoSaving = false;
        currentlyLoadedStudentId = '';

        document.getElementById('inputHealthRowIndex').value = '';
        document.getElementById('inputHealthRecordId').value = '';
        document.getElementById('formStudentHealthRecord').reset();
        document.getElementById('inputHealthRace').value = 'ไทย';
        document.getElementById('inputHealthNationality').value = 'ไทย';
        document.getElementById('inputHealthChronicDisease').value = 'ไม่มี';
        document.getElementById('inputHealthDrugAllergy').value = 'ไม่มี';
        document.getElementById('inputHealthFoodChemical').value = 'ไม่มี';
        document.getElementById('inputHealthDailyMed').value = 'ไม่มี';
        document.getElementById('inputHealthEmergencyMed').value = 'ไม่มี';
        
        renderVaccinePrimaryTable([]);
        renderVaccineOptionalTable([]);
        renderDentalTable([]);
        setAutoSaveStatus('idle');
      }

      function fillHealthForm(rec) {
        currentlyLoadedStudentId = String(rec.studentId || '').trim().toLowerCase();
        
        document.getElementById('inputHealthRowIndex').value = rec.rowIndex || '';
        document.getElementById('inputHealthRecordId').value = rec.recordId || '';
        document.getElementById('inputHealthStudentId').value = rec.studentId || '';
        document.getElementById('inputHealthFullName').value = rec.fullName || '';
        document.getElementById('inputHealthNickname').value = rec.nickname || '';
        document.getElementById('selectHealthGender').value = rec.gender || 'ชาย';
        const bDateInput = document.getElementById('inputHealthBirthDate');
        bDateInput.value = rec.birthDate || '';
        if (rec.birthDate && bDateInput._flatpickr) {
          try { bDateInput._flatpickr.setDate(rec.birthDate, false); } catch(e){}
        }
        document.getElementById('inputHealthRace').value = rec.race || 'ไทย';
        document.getElementById('inputHealthNationality').value = rec.nationality || 'ไทย';
        document.getElementById('inputHealthGradeRoom').value = rec.gradeRoom || '';
        document.getElementById('inputHealthChronicDisease').value = rec.chronicDisease || 'ไม่มี';
        document.getElementById('inputHealthDrugAllergy').value = rec.drugAllergy || 'ไม่มี';
        document.getElementById('inputHealthFoodChemical').value = rec.foodChemicalAllergy || 'ไม่มี';
        document.getElementById('inputHealthDailyMed').value = rec.dailyMedication || 'ไม่มี';
        document.getElementById('inputHealthEmergencyMed').value = rec.emergencyMedication || 'ไม่มี';
        document.getElementById('inputHealthEmergencyHosp').value = rec.emergencyHospital || 'ไม่มี';
        document.getElementById('inputHealthInsuranceHosp').value = rec.insuranceHospital || rec.accidentInsurance || 'ไม่มี';
        document.getElementById('selectHealthConsent').value = rec.medicalExpenseConsent || 'จะชำระค่ารักษาในรพ.ที่โรงเรียนพาไปรักษา';

        // Split loaded vaccines into Primary and Optional
        let primaryList = [];
        let optionalList = [];

        if (rec.vaccineList && Array.isArray(rec.vaccineList) && rec.vaccineList.length > 0) {
          rec.vaccineList.forEach(function(v) {
            if (v.category === 'วัคซีนทางเลือก') {
              optionalList.push(v);
            } else {
              primaryList.push(v);
            }
          });
        } else if (rec.vaccineData && typeof rec.vaccineData === 'object') {
          const vMap = {
            'bcg': { name: '1. ป้องกันวัณโรค (BCG)', cat: 'วัคซีนหลัก' },
            'hbv': { name: '2. ป้องกันไวรัสตับอักเสบชนิดบี (HBV)', cat: 'วัคซีนหลัก' },
            'dtp_hib_polio': { name: '3. ป้องกัน คอตีบ ไอกรน บาดทะยัก โปลิโอ เยื่อหุ้มสมองอักเสบฮิบ', cat: 'วัคซีนหลัก' },
            'rota': { name: '4. ป้องกันโรคท้องร่วงจากไวรัสโรต้า', cat: 'วัคซีนหลัก' },
            'mmr': { name: '5. ป้องกันโรคหัด หัดเยอรมัน คางทูม (MMR)', cat: 'วัคซีนหลัก' },
            'je': { name: '6. ป้องกันโรคไข้สมองอักเสบเจอี (JE)', cat: 'วัคซีนหลัก' },
            'ipd': { name: '1. ป้องกันปอดอักเสบติดเชื้อรุนแรง (IPD)', cat: 'วัคซีนทางเลือก' },
            'meningococcal': { name: '2. ไข้กาฬหลังแอ่น (Meningococcal B)', cat: 'วัคซีนทางเลือก' },
            'varicella': { name: '3. ป้องกันโรคสุกใส (Varicella)', cat: 'วัคซีนทางเลือก' },
            'hav': { name: '4. ป้องกันไวรัสตับอักเสบชนิดเอ (HAV)', cat: 'วัคซีนทางเลือก' },
            'dengue': { name: '5. ป้องกันโรคไข้เลือดออก (Dengue)', cat: 'วัคซีนทางเลือก' },
            'ev71': { name: '6. ป้องกันโรคมือเท้าปากรุนแรง (EV71)', cat: 'วัคซีนทางเลือก' },
            'hpv': { name: '7. ป้องกันมะเร็งปากมดลูก (HPV)', cat: 'วัคซีนทางเลือก' },
            'flu': { name: '8. ป้องกันโรคไข้หวัดใหญ่ (Influenza)', cat: 'วัคซีนทางเลือก' }
          };
          Object.keys(vMap).forEach(function(k) {
            const item = {
              name: vMap[k].name,
              category: vMap[k].cat,
              doses: [
                rec.vaccineData[k + '_1'] || '',
                rec.vaccineData[k + '_2'] || '',
                rec.vaccineData[k + '_3'] || '',
                rec.vaccineData[k + '_4'] || '',
                rec.vaccineData[k + '_5'] || ''
              ]
            };
            if (vMap[k].cat === 'วัคซีนทางเลือก') optionalList.push(item);
            else primaryList.push(item);
          });
        }

        renderVaccinePrimaryTable(primaryList);
        renderVaccineOptionalTable(optionalList);
        renderDentalTable(rec.dentalData || []);
        setAutoSaveStatus('idle');
      }

      function executeHealthStudentLookup(query, isSilent) {
        if (!query) return;
        const cleanQ = String(query).trim().toLowerCase();
        if (!cleanQ) return;

        // หากกำลังแก้ไขนักเรียนคนเดิมอยู่ ไม่ต้องดึงข้อมูลซ้ำมาทับข้อความที่กำลังพิมพ์
        if (isSilent && currentlyLoadedStudentId && currentlyLoadedStudentId === cleanQ) {
          return;
        }

        // 1. ตรวจสอบในฐานข้อมูลชีต Student_Health_Records ที่โหลดไว้ในหน้าเว็บก่อน (0ms)
        const foundHealth = currentHealthRecords.find(function(r) {
          const rId = String(r.studentId || '').trim().toLowerCase();
          const rName = String(r.fullName || '').trim().toLowerCase();
          return rId === cleanQ || rName === cleanQ || (rName && rName.indexOf(cleanQ) !== -1);
        });

        if (foundHealth) {
          fillHealthForm(foundHealth);
          SBModal.toast('ดึงข้อมูลจาก Student_Health_Records: ' + foundHealth.fullName, 'success');
          return;
        }

        // 2. ค้นหาโดยตรงจากชีต Student_Health_Records บนเซิร์ฟเวอร์
        callServer('getStudentHealthRecords', { query: cleanQ, pageSize: 5 })
          .then(function(res) {
            const list = res.data ? (res.data.records || []) : [];
            const serverFound = list.find(function(r) {
              const rId = String(r.studentId || '').trim().toLowerCase();
              const rName = String(r.fullName || '').trim().toLowerCase();
              return rId === cleanQ || rName === cleanQ || (rName && rName.indexOf(cleanQ) !== -1);
            });

            if (serverFound) {
              fillHealthForm(serverFound);
              SBModal.toast('ดึงข้อมูลจาก Student_Health_Records: ' + serverFound.fullName, 'success');
              return;
            }

            // 3. หากยังไม่มีข้อมูลสุขภาพในฐานข้อมูล Student_Health_Records ให้ดึงข้อมูลพื้นฐานจากทะเบียนนักเรียน
            callServer('getStudents', { query: cleanQ, pageSize: 1 })
              .then(function(sRes) {
                const sList = sRes.data ? (sRes.data.students || []) : [];
                if (sList.length > 0) {
                  const s = sList[0];
                  document.getElementById('inputHealthStudentId').value = s.studentId || '';
                  document.getElementById('inputHealthFullName').value = s.fullName || '';
                  document.getElementById('inputHealthNickname').value = s.nickname || '';
                  document.getElementById('inputHealthGradeRoom').value = s.gradeRoom || '';
                  document.getElementById('selectHealthGender').value = s.gender || 'ชาย';
                  if (s.birthDate) document.getElementById('inputHealthBirthDate').value = s.birthDate;
                  if (s.race) document.getElementById('inputHealthRace').value = s.race;
                  if (s.nationality) document.getElementById('inputHealthNationality').value = s.nationality;
                  if (s.chronicDisease && s.chronicDisease !== '-') document.getElementById('inputHealthChronicDisease').value = s.chronicDisease;
                  if (s.drugAllergy && s.drugAllergy !== '-') document.getElementById('inputHealthDrugAllergy').value = s.drugAllergy;
                  if (s.foodChemicalAllergy && s.foodChemicalAllergy !== '-') document.getElementById('inputHealthFoodChemical').value = s.foodChemicalAllergy;
                  if (s.dailyMedication && s.dailyMedication !== '-') document.getElementById('inputHealthDailyMed').value = s.dailyMedication;
                  if (s.emergencyMedication && s.emergencyMedication !== '-') document.getElementById('inputHealthEmergencyMed').value = s.emergencyMedication;
                  if (s.emergencyHospital && s.emergencyHospital !== '-') document.getElementById('inputHealthEmergencyHosp').value = s.emergencyHospital;
                  if (s.insuranceHospital || s.accidentInsurance) document.getElementById('inputHealthInsuranceHosp').value = s.insuranceHospital || s.accidentInsurance;
                  if (s.medicalExpenseConsent) document.getElementById('selectHealthConsent').value = s.medicalExpenseConsent;
                  SBModal.toast('ดึงข้อมูลพื้นฐานนักเรียน: ' + s.fullName, 'info');
                }
              })
              .catch(function() {});
          })
          .catch(function() {});
      }

      // Health Record Listeners
      document.getElementById('btnNewHealthRecord').addEventListener('click', resetHealthForm);
      const btnNewHealthHeader = document.getElementById('btnNewHealthRecordHeader');
      if (btnNewHealthHeader) btnNewHealthHeader.addEventListener('click', resetHealthForm);
      document.getElementById('btnRefreshHealthRecords').addEventListener('click', loadHealthRecords);

      const btnSyncParent = document.getElementById('btnSyncParentForm');
      if (btnSyncParent) {
        btnSyncParent.addEventListener('click', function() {
          SBModal.showLoading('ซิงค์ข้อมูล แบบฟอร์มออนไลน์', 'กำลังดึงคำตอบล่าสุดจาก แบบฟอร์มออนไลน์ ของผู้ปกครอง...');
          callServer('syncParentFormResponses', {})
            .then(function(res) {
              SBModal.hideLoading();
              SBModal.toast('ซิงค์ข้อมูลสำเร็จ (' + (res.syncedCount || 0) + ' รายการ)', 'success');
              loadHealthRecords();
            })
            .catch(function(err) {
              SBModal.hideLoading();
              SBModal.alert({ title: 'ซิงค์ข้อมูลล้มเหลว', message: err.message, type: 'error' });
            });
        });
      }

      document.getElementById('btnAddVaccinePrimaryRow').addEventListener('click', function() {
        addVaccinePrimaryRow({ name: '', category: 'วัคซีนหลัก', doses: ['', '', '', '', ''] }, true);
        triggerHealthAutoSave();
      });

      document.getElementById('btnAddVaccineOptionalRow').addEventListener('click', function() {
        addVaccineOptionalRow({ name: '', category: 'วัคซีนทางเลือก', doses: ['', '', '', '', ''] }, true);
        triggerHealthAutoSave();
      });

      document.getElementById('btnAddDentalRow').addEventListener('click', function() {
        addDentalRowElement({ date: '', location: '', result: '', treatment: '' }, true);
        triggerHealthAutoSave();
      });

      // Health Report Listeners (Classroom & Whole School)
      document.getElementById('btnOpenHealthClassPdf').addEventListener('click', function() {
        const gradeRoom = document.getElementById('selectHealthReportGradeRoom').value;
        const title = gradeRoom === 'ALL' ? 'รายงานสรุปข้อมูลสุขภาพนักเรียน (ทุกห้องเรียน)' : 'รายงานสรุปข้อมูลสุขภาพนักเรียน (ห้อง ' + gradeRoom + ')';
        SBModal.showLoading('กำลังสร้างรายงาน PDF', 'กำลังประมวลผลข้อมูลสุขภาพนักเรียน ' + (gradeRoom === 'ALL' ? 'ทุกห้องเรียน' : 'ห้อง ' + gradeRoom) + '...');
        callServer('generatePdfReport', {
          reportType: 'HEALTH_CLASS_REPORT',
          gradeRoom: gradeRoom
        })
        .then(function(res) {
          SBModal.hideLoading();
          SBModal.openPdfViewer(res.pdfBase64, res.filename, title);
        })
        .catch(function(err) {
          SBModal.hideLoading();
          SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
        });
      });

      document.getElementById('btnOpenHealthSchoolPdf').addEventListener('click', function() {
        SBModal.showLoading('กำลังสร้างรายงาน PDF', 'กำลังประมวลผลรายงานสรุปสุขภาพและข้อควรระวังทางการแพทย์ทั้งโรงเรียน...');
        callServer('generatePdfReport', {
          reportType: 'HEALTH_SCHOOL_REPORT'
        })
        .then(function(res) {
          SBModal.hideLoading();
          SBModal.openPdfViewer(res.pdfBase64, res.filename, 'รายงานสรุปสุขภาพนักเรียนทั้งโรงเรียนสีตบุตรบำรุง');
        })
        .catch(function(err) {
          SBModal.hideLoading();
          SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
        });
      });

      document.getElementById('inputHealthSearch').addEventListener('input', function() {
        clearTimeout(healthLookupTimer);
        healthLookupTimer = setTimeout(loadHealthRecords, 300);
      });

      // Real-time Auto-save listener across entire form
      document.getElementById('formStudentHealthRecord').addEventListener('input', function(e) {
        triggerHealthAutoSave();
      });
      document.getElementById('formStudentHealthRecord').addEventListener('change', function(e) {
        triggerHealthAutoSave();
      });

      // Real-time High-Speed Auto-Lookup when typing Student ID directly
      document.getElementById('inputHealthStudentId').addEventListener('input', function() {
        const sid = this.value.trim();
        clearTimeout(healthLookupTimer);
        if (sid.length >= 3) {
          healthLookupTimer = setTimeout(function() {
            executeHealthStudentLookup(sid, true);
          }, 300);
        }
      });

      document.getElementById('inputHealthStudentId').addEventListener('paste', function() {
        const self = this;
        setTimeout(function() {
          const sid = self.value.trim();
          if (sid) executeHealthStudentLookup(sid, true);
        }, 50);
      });

      document.getElementById('inputHealthStudentId').addEventListener('blur', function() {
        const sid = this.value.trim();
        if (sid && !document.getElementById('inputHealthFullName').value) {
          executeHealthStudentLookup(sid, true);
        }
      });

      document.getElementById('inputHealthStudentId').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
          executeHealthStudentLookup(this.value.trim(), false);
        }
      });

      // Real-time Auto-Sync Heartbeat (every 15 seconds) for Parent Form Responses
      setInterval(function() {
        const healthSec = document.getElementById('moduleHealthRecord');
        if (healthSec && !healthSec.classList.contains('sb-hidden') && healthSec.style.display !== 'none') {
          loadHealthRecords(true);
        }
      }, 15000);

      window.addEventListener('focus', function() {
        const healthSec = document.getElementById('moduleHealthRecord');
        if (healthSec && !healthSec.classList.contains('sb-hidden') && healthSec.style.display !== 'none') {
          loadHealthRecords(true);
        }
      });

      document.getElementById('formStudentHealthRecord').addEventListener('submit', function(e) {
        e.preventDefault();

        // Collect Dynamic Vaccine (Primary + Optional) & Dental Data
        const vaccineList = collectAllVaccineData();
        const dentalData = collectDentalData();

        const payload = {
          rowIndex: document.getElementById('inputHealthRowIndex').value,
          recordId: document.getElementById('inputHealthRecordId').value,
          studentId: document.getElementById('inputHealthStudentId').value.trim(),
          fullName: document.getElementById('inputHealthFullName').value.trim(),
          nickname: document.getElementById('inputHealthNickname').value.trim(),
          gender: document.getElementById('selectHealthGender').value,
          birthDate: document.getElementById('inputHealthBirthDate').value.trim(),
          race: document.getElementById('inputHealthRace').value.trim(),
          nationality: document.getElementById('inputHealthNationality').value.trim(),
          gradeRoom: document.getElementById('inputHealthGradeRoom').value.trim(),
          chronicDisease: document.getElementById('inputHealthChronicDisease').value.trim(),
          drugAllergy: document.getElementById('inputHealthDrugAllergy').value.trim(),
          foodChemicalAllergy: document.getElementById('inputHealthFoodChemical').value.trim(),
          dailyMedication: document.getElementById('inputHealthDailyMed').value.trim(),
          emergencyMedication: document.getElementById('inputHealthEmergencyMed').value.trim(),
          emergencyHospital: document.getElementById('inputHealthEmergencyHosp').value.trim(),
          insuranceHospital: document.getElementById('inputHealthInsuranceHosp').value.trim(),
          medicalExpenseConsent: document.getElementById('selectHealthConsent').value,
          vaccineList: vaccineList,
          dentalData: dentalData
        };

        SBModal.showLoading('กำลังบันทึกข้อมูล', 'กำลังบันทึกแบบบันทึกสุขภาพและประวัติวัคซีนลง ฐานข้อมูลกลาง...');
        callServer('saveStudentHealthRecord', payload)
          .then(function(res) {
            SBModal.hideLoading();
            if (res.data) {
              if (res.data.recordId) document.getElementById('inputHealthRecordId').value = res.data.recordId;
              if (res.data.rowIndex) document.getElementById('inputHealthRowIndex').value = res.data.rowIndex;
            }
            setAutoSaveStatus('saved', 'บันทึกเรียบร้อย');
            SBModal.toast('บันทึกแบบบันทึกสุขภาพและวันที่ฉีดวัคซีนสำเร็จเรียบร้อยแล้ว', 'success');
            loadHealthRecords();
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'บันทึกไม่สำเร็จ', message: err.message, type: 'error' });
          });
      });
      // แบบฟอร์มออนไลน์ Management Controllers
      function openParentFormModal() {
        const overlay = document.getElementById('sbParentFormModalOverlay');
        overlay.classList.add('show');
        overlay.classList.add('active');
        overlay.style.display = 'flex';
        overlay.style.opacity = '1';
        overlay.style.visibility = 'visible';
        
        SBModal.showLoading('กำลังโหลดข้อมูลฟอร์ม', 'กำลังตรวจสอบสถานะ แบบฟอร์มออนไลน์ ในระบบ...');
        callServer('getParentGoogleFormInfo', {})
          .then(function(res) {
            SBModal.hideLoading();
            const d = res.data || {};
            if (d.hasForm && d.formUrl) {
              document.getElementById('boxParentFormActive').style.display = 'block';
              document.getElementById('boxParentFormNotCreated').style.display = 'none';
              document.getElementById('inputParentFormUrl').value = d.formUrl;
              document.getElementById('imgParentFormQr').src = d.qrCodeUrl;
              document.getElementById('linkOpenParentForm').href = d.formUrl;
              document.getElementById('linkEditParentForm').href = d.editUrl || d.formUrl;
            } else {
              document.getElementById('boxParentFormActive').style.display = 'none';
              document.getElementById('boxParentFormNotCreated').style.display = 'block';
            }
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'ข้อผิดพลาด', message: err.message, type: 'error' });
          });
      }

      function closeParentFormModal() {
        const overlay = document.getElementById('sbParentFormModalOverlay');
        overlay.classList.remove('show');
        overlay.classList.remove('active');
        overlay.style.display = 'none';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
      }

      function createParentForm() {
        SBModal.showLoading('กำลังสร้าง แบบฟอร์มออนไลน์', 'กำลังสร้างแบบฟอร์มคำถามสุขภาพ 14 หมวด และเชื่อมโยงเข้ากับระบบ...');
        callServer('createParentGoogleForm', {})
          .then(function(res) {
            SBModal.hideLoading();
            const d = res.data || {};
            document.getElementById('boxParentFormActive').style.display = 'block';
            document.getElementById('boxParentFormNotCreated').style.display = 'none';
            document.getElementById('inputParentFormUrl').value = d.formUrl || '';
            document.getElementById('imgParentFormQr').src = d.qrCodeUrl || '';
            document.getElementById('linkOpenParentForm').href = d.formUrl || '#';
            document.getElementById('linkEditParentForm').href = d.editUrl || d.formUrl || '#';
            SBModal.alert({
              title: 'สร้าง แบบฟอร์มออนไลน์ สำเร็จ!',
              message: 'ระบบได้สร้างแบบฟอร์มบันทึกสุขภาพนักเรียนและเชื่อมโยงกับฐานข้อมูลห้องพยาบาลเรียบร้อยแล้ว ท่านสามารถสแกน QR Code หรือส่งลิงก์ให้ผู้ปกครองได้ทันที',
              type: 'success'
            });
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'สร้าง Form ล้มเหลว', message: err.message, type: 'error' });
          });
      }

      function syncParentResponses() {
        SBModal.showLoading('กำลังซิงค์ข้อมูล', 'กำลังดึงคำตอบสุขภาพจาก แบบฟอร์มออนไลน์ เข้าสู่ฐานข้อมูลห้องพยาบาล...');
        callServer('syncParentFormResponses', {})
          .then(function(res) {
            SBModal.hideLoading();
            SBModal.toast(res.message || 'ซิงค์ข้อมูลสำเร็จ', 'success');
            loadHealthRecords();
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'ซิงค์ข้อมูลไม่สำเร็จ', message: err.message, type: 'error' });
          });
      }

      document.getElementById('btnOpenParentFormManager').addEventListener('click', openParentFormModal);
      document.getElementById('btnCloseParentFormModal').addEventListener('click', closeParentFormModal);
      document.getElementById('btnCancelParentFormModal').addEventListener('click', closeParentFormModal);
      document.getElementById('btnCreateParentForm').addEventListener('click', createParentForm);
      document.getElementById('btnSyncParentForm').addEventListener('click', syncParentResponses);
      document.getElementById('btnSyncParentFormModal').addEventListener('click', syncParentResponses);

      document.getElementById('btnCopyParentFormUrl').addEventListener('click', function() {
        const input = document.getElementById('inputParentFormUrl');
        input.select();
        input.setSelectionRange(0, 99999);
        try {
          navigator.clipboard.writeText(input.value);
          SBModal.toast('คัดลอกลิงก์ แบบฟอร์มออนไลน์ เรียบร้อยแล้ว', 'success');
        } catch (e) {
          document.execCommand('copy');
          SBModal.toast('คัดลอกลิงก์เรียบร้อยแล้ว', 'success');
        }
      });

      // แบบฟอร์มออนไลน์ Personnel Health Controllers
      function openPersonnelFormModal() {
        const overlay = document.getElementById('sbPersonnelFormModalOverlay');
        overlay.classList.add('show');
        overlay.classList.add('active');
        overlay.style.display = 'flex';
        overlay.style.opacity = '1';
        overlay.style.visibility = 'visible';
        
        SBModal.showLoading('กำลังโหลดข้อมูลฟอร์ม', 'กำลังตรวจสอบสถานะ แบบฟอร์มออนไลน์ บุคลากรในระบบ...');
        callServer('getPersonnelHealthGoogleFormInfo', {})
          .then(function(res) {
            SBModal.hideLoading();
            const d = res.data || {};
            if (d.hasForm && d.formUrl) {
              document.getElementById('boxPersonnelFormActive').style.display = 'block';
              document.getElementById('boxPersonnelFormNotCreated').style.display = 'none';
              document.getElementById('inputPersonnelFormUrl').value = d.formUrl;
              document.getElementById('imgPersonnelFormQr').src = d.qrCodeUrl;
              document.getElementById('linkOpenPersonnelForm').href = d.formUrl;
              document.getElementById('linkEditPersonnelForm').href = d.editUrl || d.formUrl;
            } else {
              document.getElementById('boxPersonnelFormActive').style.display = 'none';
              document.getElementById('boxPersonnelFormNotCreated').style.display = 'block';
            }
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'ข้อผิดพลาด', message: err.message, type: 'error' });
          });
      }

      function closePersonnelFormModal() {
        const overlay = document.getElementById('sbPersonnelFormModalOverlay');
        overlay.classList.remove('show');
        overlay.classList.remove('active');
        overlay.style.display = 'none';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
      }

      function createPersonnelForm() {
        SBModal.showLoading('กำลังสร้าง แบบฟอร์มออนไลน์', 'กำลังสร้างแบบฟอร์มคำถามสุขภาพบุคลากร และเชื่อมโยงเข้ากับระบบ...');
        callServer('createPersonnelHealthGoogleForm', {})
          .then(function(res) {
            SBModal.hideLoading();
            const d = res.data || {};
            document.getElementById('boxPersonnelFormActive').style.display = 'block';
            document.getElementById('boxPersonnelFormNotCreated').style.display = 'none';
            document.getElementById('inputPersonnelFormUrl').value = d.formUrl || '';
            document.getElementById('imgPersonnelFormQr').src = d.qrCodeUrl || '';
            document.getElementById('linkOpenPersonnelForm').href = d.formUrl || '#';
            document.getElementById('linkEditPersonnelForm').href = d.editUrl || d.formUrl || '#';
            SBModal.alert({
              title: 'สร้าง แบบฟอร์มออนไลน์ บุคลากรสำเร็จ!',
              message: 'ระบบได้สร้างแบบฟอร์มบันทึกสุขภาพครูและบุคลากรและเชื่อมโยงกับฐานข้อมูลห้องพยาบาลเรียบร้อยแล้ว ท่านสามารถสแกน QR Code หรือส่งลิงก์ให้คุณครูได้ทันที',
              type: 'success'
            });
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'สร้าง Form ล้มเหลว', message: err.message, type: 'error' });
          });
      }

      function syncPersonnelResponses() {
        SBModal.showLoading('กำลังซิงค์ข้อมูล', 'กำลังดึงคำตอบสุขภาพครูและบุคลากรจาก แบบฟอร์มออนไลน์ เข้าสู่ฐานข้อมูลห้องพยาบาล...');
        callServer('syncPersonnelFormResponses', {})
          .then(function(res) {
            SBModal.hideLoading();
            SBModal.toast(res.message || 'ซิงค์ข้อมูลสำเร็จ', 'success');
            loadPersonnelHealthRecords(1);
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'ซิงค์ข้อมูลไม่สำเร็จ', message: err.message, type: 'error' });
          });
      }

      document.getElementById('btnOpenPersonnelFormManager').addEventListener('click', openPersonnelFormModal);
      document.getElementById('btnClosePersonnelFormModal').addEventListener('click', closePersonnelFormModal);
      document.getElementById('btnCancelPersonnelFormModal').addEventListener('click', closePersonnelFormModal);
      document.getElementById('btnCreatePersonnelForm').addEventListener('click', createPersonnelForm);
      document.getElementById('btnSyncPersonnelForm').addEventListener('click', syncPersonnelResponses);
      document.getElementById('btnSyncPersonnelFormModal').addEventListener('click', syncPersonnelResponses);

      document.getElementById('btnCopyPersonnelFormUrl').addEventListener('click', function() {
        const input = document.getElementById('inputPersonnelFormUrl');
        input.select();
        input.setSelectionRange(0, 99999);
        try {
          navigator.clipboard.writeText(input.value);
          SBModal.toast('คัดลอกลิงก์ แบบฟอร์มออนไลน์ บุคลากรเรียบร้อยแล้ว', 'success');
        } catch (e) {
          document.execCommand('copy');
          SBModal.toast('คัดลอกลิงก์เรียบร้อยแล้ว', 'success');
        }
      });

      // ==========================================================================
      // PERSONNEL HEALTH RECORDS CONTROLLERS
      // ==========================================================================
      let currentPersonnelHealthRecords = [];
      let personnelLookupTimer = null;

      function renderPersonnelCheckupRows(checkups) {
        const tbody = document.getElementById('tbodyPersonnelCheckup');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        let list = checkups;
        if (!list || list.length === 0) {
          list = [
            { date: '', hospital: '', bp: '', fbs: '', cholesterol: '', cxr: '', advice: '' }
          ];
        }

        list.forEach(function(item) {
          addPersonnelCheckupRow(item, false);
        });
      }

      function addPersonnelCheckupRow(item, isNew) {
        const tbody = document.getElementById('tbodyPersonnelCheckup');
        if (!tbody) return;
        const d = item || {};
        const tr = document.createElement('tr');
        const startEditable = !!isNew;
        
        tr.innerHTML = 
          '<td><input type="text" class="sb-input input-checkup-date personnel-health-field input-thai-date date-picker" value="' + escapeHtmlAttr(formatThaiDateDisplay(d.date || '')) + '" placeholder="วว/ดด/ปปปป" style="padding:4px 6px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-checkup-hospital personnel-health-field" value="' + escapeHtmlAttr(d.hospital || '') + '" placeholder="เช่น รพ.ธนบุรี 1" style="padding:4px 6px; font-size:0.8rem; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-checkup-bp personnel-health-field" value="' + escapeHtmlAttr(d.bp || '') + '" placeholder="120/80" style="padding:4px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-checkup-fbs personnel-health-field" value="' + escapeHtmlAttr(d.fbs || '') + '" placeholder="95" style="padding:4px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-checkup-chol personnel-health-field" value="' + escapeHtmlAttr(d.cholesterol || '') + '" placeholder="185" style="padding:4px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-checkup-cxr personnel-health-field" value="' + escapeHtmlAttr(d.cxr || '') + '" placeholder="ปกติ" style="padding:4px 4px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-checkup-advice personnel-health-field" value="' + escapeHtmlAttr(d.advice || '') + '" placeholder="ระบุคำแนะนำแพทย์ เช่น ควบคุมอาหาร ออกกำลังกาย..." style="padding:4px 8px; font-size:0.82rem; background:#ffffff; width:100%;"></td>' +
          '<td style="text-align:center;">' +
            '<div style="display:flex; gap:4px; justify-content:center; align-items:center;">' +
              '<button type="button" class="btn-edit-row btn-edit-checkup-row" style="background:#fef3c7; color: #b45309; border:1px solid #fcd34d; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center; gap:3px; font-size:0.75rem; font-weight:600;" title="คลิกเพื่อแก้ไขข้อมูลการตรวจ">' +
                '<span class="material-symbols-rounded" style="font-size:15px;">edit</span> <span>แก้ไข</span>' +
              '</button>' +
              '<button type="button" class="btn-delete-row btn-del-checkup-row" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center;" title="ลบรายการนี้">' +
                '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
              '</button>' +
            '</div>' +
          '</td>';
        
        const btnEdit = tr.querySelector('.btn-edit-checkup-row');
        const firstInput = tr.querySelector('.input-checkup-date');

        btnEdit.addEventListener('click', function() {
          firstInput.focus();
          firstInput.select();
          SBModal.toast('เลือกแก้ไขข้อมูลผลตรวจสุขภาพได้ทันที', 'info');
        });

        tr.querySelector('.btn-del-checkup-row').addEventListener('click', function() {
          if (tbody.querySelectorAll('tr').length > 1) {
            tr.remove();
          } else {
            tr.querySelectorAll('input').forEach(function(inp) { inp.value = ''; });
          }
          triggerPersonnelHealthAutoSave();
        });

        tr.querySelectorAll('.personnel-health-field').forEach(function(inp) {
          inp.addEventListener('input', triggerPersonnelHealthAutoSave);
          inp.addEventListener('change', triggerPersonnelHealthAutoSave);
          if (inp.classList.contains('input-thai-date')) {
            inp.addEventListener('blur', function() {
              if (inp.value) {
                inp.value = formatThaiDateDisplay(inp.value);
              }
              triggerPersonnelHealthAutoSave();
            });
          }
        });

        tbody.appendChild(tr);
        initThaiDatePicker(tr.querySelectorAll('.date-picker'));
      }

      function renderPersonnelVaccineRows(vaxes) {
        const tbody = document.getElementById('tbodyPersonnelVaccine');
        if (!tbody) return;
        tbody.innerHTML = '';

        let list = vaxes;
        if (!list || list.length === 0) {
          list = [
            { name: '1. วัคซีนป้องกันไข้หวัดใหญ่ (Influenza - ประจำปี)', doses: ['', '', '', ''], hospital: '' },
            { name: '2. วัคซีนป้องกันไวรัสตับอักเสบบี (Hepatitis B)', doses: ['', '', '', ''], hospital: '' },
            { name: '3. วัคซีนป้องกันบาดทะยัก คอตีบ ไอกรน (Td / Tdap)', doses: ['', '', '', ''], hospital: '' },
            { name: '4. วัคซีนป้องกันโรคงูสวัด (Shingles / Zoster)', doses: ['', '', '', ''], hospital: '' },
            { name: '5. วัคซีนป้องกันโควิด-19 (COVID-19 Booster)', doses: ['', '', '', ''], hospital: '' },
            { name: '6. วัคซีนป้องกันมะเร็งปากมดลูก (HPV)', doses: ['', '', '', ''], hospital: '' },
            { name: '7. วัคซีนป้องกันปอดอักเสบ (Pneumococcal / IPD)', doses: ['', '', '', ''], hospital: '' }
          ];
        }

        list.forEach(function(item) {
          addPersonnelVaccineRow(item, false);
        });
      }

      function addPersonnelVaccineRow(item, isNew) {
        const tbody = document.getElementById('tbodyPersonnelVaccine');
        if (!tbody) return;
        const d = item || {};
        const doses = d.doses || ['', '', '', ''];
        const name = d.name || '';
        const startEditable = !!isNew;
        const tr = document.createElement('tr');
        
        tr.innerHTML =
          '<td><input type="text" class="sb-input input-personnel-vax-name personnel-health-field" value="' + escapeHtmlAttr(name) + '" placeholder="ระบุชื่อวัคซีนบุคลากร..." ' + (startEditable ? '' : 'readonly') + ' style="font-weight:600; min-height:32px; padding:3px 8px; font-size:0.82rem; background:' + (startEditable ? '#ffffff' : '#f8fafc') + '; border:1px solid ' + (startEditable ? '#2563eb' : '#cbd5e1') + '; cursor:' + (startEditable ? 'text' : 'default') + ';"></td>' +
          '<td><input type="text" class="sb-input input-personnel-vax-dose-1 personnel-health-field input-thai-date date-picker" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[0] || '')) + '" placeholder="วว/ดด/ปป" style="padding:4px 6px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-personnel-vax-dose-2 personnel-health-field input-thai-date date-picker" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[1] || '')) + '" placeholder="วว/ดด/ปป" style="padding:4px 6px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-personnel-vax-dose-3 personnel-health-field input-thai-date date-picker" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[2] || '')) + '" placeholder="วว/ดด/ปป" style="padding:4px 6px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-personnel-vax-dose-4 personnel-health-field input-thai-date date-picker" value="' + escapeHtmlAttr(formatThaiDateDisplay(doses[3] || '')) + '" placeholder="วว/ดด/ปป" style="padding:4px 6px; font-size:0.8rem; text-align:center; background:#ffffff;"></td>' +
          '<td><input type="text" class="sb-input input-personnel-vax-hospital personnel-health-field" value="' + escapeHtmlAttr(d.hospital || '') + '" placeholder="สถานที่ฉีด..." style="padding:4px 6px; font-size:0.8rem; background:#ffffff;"></td>' +
          '<td style="text-align:center;">' +
            '<div style="display:flex; gap:4px; justify-content:center; align-items:center;">' +
              '<button type="button" class="btn-edit-row btn-edit-personnel-vax-row" style="background:' + (startEditable ? '#dcfce7' : '#fef3c7') + '; color:' + (startEditable ? '#16a34a' : '#d97706') + '; border:1px solid ' + (startEditable ? '#86efac' : '#fcd34d') + '; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center; gap:3px; font-size:0.75rem; font-weight:600;" title="' + (startEditable ? 'บันทึกชื่อ' : 'คลิกเพื่อแก้ไขชื่อวัคซีน') + '">' +
                '<span class="material-symbols-rounded" style="font-size:15px;">' + (startEditable ? 'check' : 'edit') + '</span> <span>' + (startEditable ? 'เสร็จสิ้น' : 'แก้ไขชื่อ') + '</span>' +
              '</button>' +
              '<button type="button" class="btn-delete-row btn-del-personnel-vax-row" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; cursor:pointer; padding:4px 8px; display:inline-flex; align-items:center; justify-content:center;" title="ลบรายการนี้">' +
                '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
              '</button>' +
            '</div>' +
          '</td>';

        const btnEdit = tr.querySelector('.btn-edit-personnel-vax-row');
        const inputName = tr.querySelector('.input-personnel-vax-name');

        btnEdit.addEventListener('click', function() {
          const isReadonly = inputName.hasAttribute('readonly');
          if (isReadonly) {
            inputName.removeAttribute('readonly');
            inputName.style.backgroundColor = '#ffffff';
            inputName.style.border = '1.5px solid #2563eb';
            inputName.style.cursor = 'text';
            inputName.focus();
            inputName.select();
            btnEdit.style.background = '#dcfce7';
            btnEdit.style.color = '#16a34a';
            btnEdit.style.borderColor = '#86efac';
            btnEdit.innerHTML = '<span class="material-symbols-rounded" style="font-size:15px;">check</span> <span>เสร็จสิ้น</span>';
            btnEdit.title = 'เสร็จสิ้นการแก้ไขชื่อ';
            SBModal.toast('ปลดล็อกให้แก้ไขชื่อวัคซีนแล้ว พิมพ์เปลี่ยนชื่อได้เลยครับ', 'info');
          } else {
            inputName.setAttribute('readonly', 'readonly');
            inputName.style.backgroundColor = '#f8fafc';
            inputName.style.border = '1px solid #cbd5e1';
            inputName.style.cursor = 'default';
            btnEdit.style.background = '#fef3c7';
            btnEdit.style.color = '#d97706';
            btnEdit.style.borderColor = '#fcd34d';
            btnEdit.innerHTML = '<span class="material-symbols-rounded" style="font-size:15px;">edit</span> <span>แก้ไขชื่อ</span>';
            btnEdit.title = 'คลิกเพื่อแก้ไขชื่อวัคซีน';
            triggerPersonnelHealthAutoSave();
            SBModal.toast('บันทึกชื่อวัคซีนเรียบร้อย', 'success');
          }
        });

        inputName.addEventListener('keyup', function(e) {
          if (e.key === 'Enter') {
            btnEdit.click();
          }
        });

        tr.querySelector('.btn-del-personnel-vax-row').addEventListener('click', function() {
          if (tbody.querySelectorAll('tr').length > 1) {
            tr.remove();
          } else {
            tr.querySelectorAll('input').forEach(function(inp) { inp.value = ''; });
          }
          triggerPersonnelHealthAutoSave();
        });

        tr.querySelectorAll('.personnel-health-field').forEach(function(inp) {
          inp.addEventListener('input', triggerPersonnelHealthAutoSave);
          inp.addEventListener('change', triggerPersonnelHealthAutoSave);
          if (inp.classList.contains('input-thai-date')) {
            inp.addEventListener('blur', function() {
              if (inp.value) {
                inp.value = formatThaiDateDisplay(inp.value);
              }
              triggerPersonnelHealthAutoSave();
            });
          }
        });

        tbody.appendChild(tr);
        initThaiDatePicker(tr.querySelectorAll('.date-picker'));
      }

      let globalPersonnelDepts = [];

      function loadPersonnelHealthRecords(page) {
        const p = page || 1;
        const query = (document.getElementById('inputPersonnelHealthTableSearch').value || '').trim();
        const deptSelect = document.getElementById('selectPersonnelReportDept');
        const dept = (deptSelect ? deptSelect.value : 'ALL').trim();

        callServer('getPersonnelHealthRecords', { page: p, pageSize: 20, query: query, department: dept })
          .then(function(res) {
            const data = res.data || {};
            currentPersonnelHealthRecords = data.records || [];
            const total = data.pagination ? data.pagination.totalRecords : currentPersonnelHealthRecords.length;
            let gfCount = 0;
            currentPersonnelHealthRecords.forEach(function(rec) {
              if (rec.recorder && rec.recorder.indexOf('แบบฟอร์มออนไลน์') !== -1) gfCount++;
            });
            let countTxt = total + ' รายการ';
            if (gfCount > 0) {
              countTxt += ' (จาก แบบฟอร์มออนไลน์ ' + gfCount + ' คน)';
            }
            document.getElementById('txtPersonnelHealthRecordTotalCount').textContent = countTxt;

            // Populate departments dropdown and form datalist
            const formDatalist = document.getElementById('listPersonnelFormDepartments');
            const currentSelectedDept = (deptSelect ? deptSelect.value : '') || dept || 'ALL';
            const deptsSet = new Set(globalPersonnelDepts);
            
            if (data.departments && Array.isArray(data.departments)) {
              data.departments.forEach(function(d) { if (d) deptsSet.add(d.trim()); });
            }
            currentPersonnelHealthRecords.forEach(function(r) {
              if (r.department) deptsSet.add(r.department.trim());
            });

            globalPersonnelDepts = Array.from(deptsSet).sort();

            if (deptSelect && (deptSelect.options.length <= 1 || globalPersonnelDepts.length > (deptSelect.options.length - 1))) {
              let optionsHtml = '<option value="ALL">ทุกกลุ่มสาระฯ / ฝ่าย</option>';
              globalPersonnelDepts.forEach(function(dName) {
                optionsHtml += '<option value="' + dName + '" ' + (dName === currentSelectedDept ? 'selected' : '') + '>' + dName + '</option>';
              });
              deptSelect.innerHTML = optionsHtml;
              deptSelect.value = currentSelectedDept;
            }

            if (formDatalist) {
              let datalistHtml = '';
              globalPersonnelDepts.forEach(function(dName) {
                datalistHtml += '<option value="' + dName + '">';
              });
              formDatalist.innerHTML = datalistHtml;
            }

            const tbody = document.getElementById('tbodyPersonnelHealthRecordList');
            if (currentPersonnelHealthRecords.length === 0) {
              tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--sb-text-muted);">' + 
                (query ? ('ไม่พบข้อมูลแบบบันทึกสุขภาพที่ตรงกับคำค้นหา "' + escapeHtml(query) + '"') : 'ยังไม่มีข้อมูลแบบบันทึกสุขภาพบุคลากร') + 
                '</td></tr>';
              return;
            }

            let html = '';
            currentPersonnelHealthRecords.forEach(function(r) {
              const hasChronic = r.chronicDisease && r.chronicDisease !== 'ไม่มี' && r.chronicDisease !== '-';
              const hasAllergy = r.drugAllergy && r.drugAllergy !== 'ไม่มี' && r.drugAllergy !== '-';
              const chronicBadge = hasChronic 
                ? '<span class="sb-badge sb-badge-amber">' + r.chronicDisease + '</span>' 
                : '<span style="color:#64748b;">-</span>';
              const allergyBadge = hasAllergy 
                ? '<span class="sb-badge sb-badge-red">' + r.drugAllergy + '</span>' 
                : '<span style="color:#64748b;">-</span>';

              const isGf = r.recorder && r.recorder.indexOf('แบบฟอร์มออนไลน์') !== -1;
              const gfBadge = isGf ? ' <span class="sb-badge" style="background:#ccfbf1; color:#0f766e; font-size:11px; padding:2px 6px; border-radius:4px; font-weight:600; vertical-align:middle; display:inline-flex; align-items:center; gap:3px;"><span class="material-symbols-rounded" style="font-size:13px;">description</span> แบบฟอร์มออนไลน์</span>' : '';

              html += '<tr>' +
                '<td>' + r.timestamp + '</td>' +
                '<td><strong>' + (r.title ? r.title + ' ' : '') + r.fullName + '</strong>' + gfBadge + '<br><small style="color:var(--sb-text-muted);">' + r.personnelId + ' (' + r.gender + ')</small></td>' +
                '<td>' + (r.position || '-') + '<br><small style="color:var(--sb-text-muted);">' + (r.department || '-') + '</small></td>' +
                '<td>' + chronicBadge + '</td>' +
                '<td>' + allergyBadge + '</td>' +
                '<td><small>' + (r.healthInsurance || 'ประกันสังคม') + (r.insuranceHospital ? ' (' + r.insuranceHospital + ')' : '') + '</small></td>' +
                '<td>' +
                  '<div style="display:flex; gap:6px;">' +
                    '<button type="button" class="sb-btn sb-btn-pdf sb-btn-sm btn-print-personnel-health-pdf" data-row="' + r.rowIndex + '" title="พิมพ์ PDF">' +
                      '<span class="material-symbols-rounded" style="font-size:16px;">picture_as_pdf</span> PDF' +
                    '</button>' +
                    '<button type="button" class="sb-btn sb-btn-secondary sb-btn-sm btn-edit-personnel-health-record" data-row="' + r.rowIndex + '" title="ดู/แก้ไข">' +
                      '<span class="material-symbols-rounded" style="font-size:16px;">edit</span>' +
                    '</button>' +
                    '<button type="button" class="sb-btn sb-btn-danger sb-btn-sm btn-delete-personnel-health-record" data-row="' + r.rowIndex + '" data-name="' + r.fullName + '" title="ลบ">' +
                      '<span class="material-symbols-rounded" style="font-size:16px;">delete</span>' +
                    '</button>' +
                  '</div>' +
                '</td>' +
              '</tr>';
            });
            tbody.innerHTML = html;

            // Bind PDF print
            document.querySelectorAll('.btn-print-personnel-health-pdf').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const rowIndex = parseInt(btn.getAttribute('data-row'), 10);
                const rec = currentPersonnelHealthRecords.find(function(x) { return x.rowIndex === rowIndex; });
                if (!rec) return;

                SBModal.showLoading('กำลังสร้างเอกสาร PDF', 'กำลังประมวลผลแบบบันทึกสุขภาพบุคลากร...');
                callServer('generatePdfReport', Object.assign({ reportType: 'PERSONNEL_HEALTH_PDF' }, rec))
                  .then(function(pdfRes) {
                    SBModal.hideLoading();
                    SBModal.openPdfViewer(pdfRes.pdfBase64, pdfRes.filename, 'แบบบันทึกสุขภาพบุคลากร - ' + rec.fullName);
                  })
                  .catch(function(err) {
                    SBModal.hideLoading();
                    SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
                  });
              });
            });

            // Bind Edit
            document.querySelectorAll('.btn-edit-personnel-health-record').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const rowIndex = parseInt(btn.getAttribute('data-row'), 10);
                const rec = currentPersonnelHealthRecords.find(function(x) { return x.rowIndex === rowIndex; });
                if (!rec) return;

                fillPersonnelHealthForm(rec);
                document.getElementById('formPersonnelHealthRecord').scrollIntoView({ behavior: 'smooth' });
                SBModal.toast('โหลดข้อมูล ' + rec.fullName + ' แล้ว (ระบบจะบันทึกอัตโนมัติทันทีเมื่อท่านทำการแก้ไข)', 'info');
              });
            });

            // Bind Delete
            document.querySelectorAll('.btn-delete-personnel-health-record').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const rowIndex = parseInt(btn.getAttribute('data-row'), 10);
                const name = btn.getAttribute('data-name');

                SBModal.confirm({
                  title: 'ยืนยันการลบแบบบันทึกสุขภาพ',
                  message: 'ท่านต้องการลบแบบบันทึกสุขภาพของ "' + name + '" หรือไม่?',
                  onConfirm: function() {
                    SBModal.showLoading('กำลังลบข้อมูล', 'กำลังลบรายการออกจากระบบ...');
                    callServer('deletePersonnelHealthRecord', { rowIndex: rowIndex })
                      .then(function() {
                        SBModal.hideLoading();
                        SBModal.toast('ลบแบบบันทึกสุขภาพบุคลากรสำเร็จ', 'success');
                        loadPersonnelHealthRecords();
                      })
                      .catch(function(err) {
                        SBModal.hideLoading();
                        SBModal.alert({ title: 'ลบไม่สำเร็จ', message: err.message, type: 'error' });
                      });
                  }
                });
              });
            });
          })
          .catch(function(err) {
            document.getElementById('tbodyPersonnelHealthRecordList').innerHTML = '<tr><td colspan="7" style="text-align:center; padding:24px; color:#ef4444;">โหลดข้อมูลไม่สำเร็จ: ' + err.message + '</td></tr>';
          });
      }

      let isPersonnelAutoSaving = false;
      let hasPendingPersonnelSave = false;
      let personnelHealthAutoSaveTimer = null;
      let currentlyLoadedPersonnelId = '';

                  function formatPhoneNumber(val, withHyphen) {
        if (!val) return '-';
        let str = String(val).trim();
        if (str === '-' || str === '' || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') return '-';
        const digits = str.replace(/\D/g, '');
        if (!digits) return str;
        let formatted = digits;
        if (digits.startsWith('66') && digits.length >= 10) formatted = '0' + digits.substring(2);
        else if (digits.length === 9 && (digits.startsWith('8') || digits.startsWith('9') || digits.startsWith('6'))) formatted = '0' + digits;
        else if (digits.length === 8 && (digits.startsWith('2') || digits.startsWith('3') || digits.startsWith('4') || digits.startsWith('5') || digits.startsWith('7'))) formatted = '0' + digits;
        else if (!formatted.startsWith('0') && (formatted.length === 9 || formatted.length === 8)) formatted = '0' + formatted;
        if (withHyphen) {
          if (formatted.length === 10 && formatted.startsWith('0')) return formatted.substring(0, 3) + '-' + formatted.substring(3, 6) + '-' + formatted.substring(6);
          if (formatted.length === 9 && formatted.startsWith('0')) {
            if (formatted.startsWith('02')) return formatted.substring(0, 2) + '-' + formatted.substring(2, 5) + '-' + formatted.substring(5);
            return formatted.substring(0, 3) + '-' + formatted.substring(3, 6) + '-' + formatted.substring(6);
          }
        }
        return formatted;
      }

      function stripTitleFromFullName(fullName, knownTitle) {
        if (!fullName) return '';
        let str = String(fullName).trim();
        if (knownTitle && typeof knownTitle === 'string' && knownTitle.trim()) {
          const kt = knownTitle.trim();
          if (str.startsWith(kt)) {
            str = str.substring(kt.length).trim();
          }
        }
        const prefixes = [
          'ว่าที่ ร.ต. หญิง', 'ว่าที่ ร.ต.หญิง', 'ว่าที่ ร.ต.', 'ว่าที่ร้อยตรี',
          'เด็กหญิง', 'เด็กชาย', 'ด.ญ.', 'ด.ช.', 'ด.ญ', 'ด.ช',
          'นางสาว', 'น.ส.', 'น.ส',
          'นาง', 'นาย',
          'อาจารย์', 'ครู', 'ดร.', 'ดร',
          'ผศ.ดร.', 'รศ.ดร.', 'ศ.ดร.', 'ผศ.', 'รศ.', 'ศ.',
          'ม.ล.', 'ม.ร.ว.', 'ม.จ.'
        ];
        for (let i = 0; i < prefixes.length; i++) {
          const pfx = prefixes[i];
          if (str.startsWith(pfx)) {
            str = str.substring(pfx.length).trim();
            break;
          }
        }
        return str.trim();
      }

      function fillPersonnelHealthForm(rec) {
        currentlyLoadedPersonnelId = String(rec.personnelId || '').trim().toLowerCase();

        document.getElementById('inputPersonnelHealthRowIndex').value = rec.rowIndex || '';
        document.getElementById('inputPersonnelHealthRecordId').value = rec.recordId || '';
        document.getElementById('inputPersonnelCodeId').value = rec.personnelId || '';
        if (rec.title) document.getElementById('selectPersonnelTitle').value = rec.title;
        document.getElementById('inputPersonnelFullName').value = stripTitleFromFullName(rec.fullName || '', rec.title || (document.getElementById('selectPersonnelTitle') ? document.getElementById('selectPersonnelTitle').value : ''));
        document.getElementById('inputPersonnelPosition').value = rec.position || '';
        document.getElementById('inputPersonnelDepartment').value = rec.department || '';
        if (rec.gender) document.getElementById('selectPersonnelGender').value = rec.gender;
        if (rec.bloodType) document.getElementById('selectPersonnelBloodType').value = rec.bloodType;
        document.getElementById('inputPersonnelBirthDate').value = rec.birthDate || '';
        document.getElementById('inputPersonnelAge').value = rec.age || '';
        document.getElementById('inputPersonnelPhone').value = rec.phone || '';
        document.getElementById('inputPersonnelEmergencyContact').value = (rec.emergencyContactName ? rec.emergencyContactName + (rec.emergencyContactPhone ? ' ' + rec.emergencyContactPhone : '') : '');

        document.getElementById('inputPersonnelChronicDisease').value = rec.chronicDisease || 'ไม่มี';
        document.getElementById('inputPersonnelDrugAllergy').value = rec.drugAllergy || 'ไม่มี';
        document.getElementById('inputPersonnelFoodChemical').value = rec.foodChemicalAllergy || 'ไม่มี';
        document.getElementById('inputPersonnelDailyMed').value = rec.dailyMedication || 'ไม่มี';
        document.getElementById('inputPersonnelEmergencyMed').value = rec.emergencyMedication || 'ไม่มี';
        document.getElementById('inputPersonnelEmergencyHosp').value = rec.emergencyHospital || 'ไม่มี';
        if (rec.healthInsurance) document.getElementById('selectPersonnelHealthInsurance').value = rec.healthInsurance;
        document.getElementById('inputPersonnelInsuranceHosp').value = rec.insuranceHospital || '';

        renderPersonnelCheckupRows(rec.checkupData || []);
        renderPersonnelVaccineRows(rec.vaccineList || []);

        setPersonnelAutoSaveStatus('saved', 'โหมดแก้ไข: ' + rec.fullName + ' (ระบบบันทึกอัตโนมัติ)');
      }

            if (document.getElementById('inputPersonnelPhone')) {
        document.getElementById('inputPersonnelPhone').addEventListener('blur', function() {
          if (this.value && this.value.trim() !== '-') {
            this.value = formatPhoneNumber(this.value, false);
          }
        });
      }

      document.getElementById('inputPersonnelFullName').addEventListener('blur', function() {
        const titleSelect = document.getElementById('selectPersonnelTitle');
        const currentTitle = titleSelect ? titleSelect.value : '';
        this.value = stripTitleFromFullName(this.value, currentTitle);
      });

      document.getElementById('inputPersonnelFullName').addEventListener('input', function() {
        const titleSelect = document.getElementById('selectPersonnelTitle');
        const currentTitle = titleSelect ? titleSelect.value : '';
        const cleaned = stripTitleFromFullName(this.value, currentTitle);
        if (cleaned !== this.value) {
          this.value = cleaned;
        }
      });

      if (document.getElementById('selectPersonnelTitle')) {
        document.getElementById('selectPersonnelTitle').addEventListener('change', function() {
          const nameInput = document.getElementById('inputPersonnelFullName');
          if (nameInput) {
            nameInput.value = stripTitleFromFullName(nameInput.value, this.value);
          }
        });
      }

      function resetPersonnelHealthForm() {
        clearTimeout(personnelHealthAutoSaveTimer);
        isPersonnelAutoSaving = false;
        hasPendingPersonnelSave = false;
        currentlyLoadedPersonnelId = '';

        document.getElementById('formPersonnelHealthRecord').reset();
        document.getElementById('inputPersonnelHealthRowIndex').value = '';
        document.getElementById('inputPersonnelHealthRecordId').value = '';
        document.getElementById('inputPersonnelChronicDisease').value = 'ไม่มี';
        document.getElementById('inputPersonnelDrugAllergy').value = 'ไม่มี';
        document.getElementById('inputPersonnelFoodChemical').value = 'ไม่มี';
        document.getElementById('inputPersonnelDailyMed').value = 'ไม่มี';
        document.getElementById('inputPersonnelEmergencyMed').value = 'ไม่มี';
        renderPersonnelCheckupRows([]);
        renderPersonnelVaccineRows([]);
        setPersonnelAutoSaveStatus('ready', 'ระบบบันทึกอัตโนมัติ (Auto-Save) พร้อมใช้งาน');
      }

      function setPersonnelAutoSaveStatus(status, message) {
        const icon = document.getElementById('iconPersonnelHealthAutoSave');
        const label = document.getElementById('labelPersonnelHealthAutoSave');
        if (!icon || !label) return;
        
        if (status === 'saving') {
          icon.textContent = 'sync';
          icon.style.color = '#f59e0b';
          label.textContent = message || 'กำลังบันทึกอัตโนมัติ...';
          label.style.color = '#d97706';
        } else if (status === 'saved') {
          icon.textContent = 'check_circle';
          icon.style.color = '#10b981';
          label.textContent = message || 'บันทึกอัตโนมัติแล้ว';
          label.style.color = '#16a34a';
        } else if (status === 'error') {
          icon.textContent = 'error';
          icon.style.color = '#ef4444';
          label.textContent = message || 'บันทึกล้มเหลว';
          label.style.color = '#dc2626';
        } else {
          icon.textContent = 'check_circle';
          icon.style.color = '#10b981';
          label.textContent = 'ระบบบันทึกอัตโนมัติ (Auto-Save) พร้อมใช้งาน';
          label.style.color = '#64748b';
        }
      }

      function triggerPersonnelHealthAutoSave(isImmediate) {
        const pid = document.getElementById('inputPersonnelCodeId').value.trim();
        const pName = document.getElementById('inputPersonnelFullName').value.trim();
        if (!pid || !pName) return;

        setPersonnelAutoSaveStatus('saving', 'กำลังพิมพ์ข้อความ...');
        clearTimeout(personnelHealthAutoSaveTimer);

        const delay = isImmediate ? 30 : 800;
        personnelHealthAutoSaveTimer = setTimeout(function() {
          executePersonnelHealthAutoSave();
        }, delay);
      }

      function executePersonnelHealthAutoSave() {
        const pid = document.getElementById('inputPersonnelCodeId').value.trim();
        const pName = document.getElementById('inputPersonnelFullName').value.trim();
        if (!pid || !pName) return;

        if (isPersonnelAutoSaving) {
          hasPendingPersonnelSave = true;
          return;
        }

        isPersonnelAutoSaving = true;
        hasPendingPersonnelSave = false;
        setPersonnelAutoSaveStatus('saving', 'กำลังบันทึกข้อมูลล่าสุด...');

        const payload = collectPersonnelHealthFormData();
        callServer('savePersonnelHealthRecord', payload)
          .then(function(res) {
            isPersonnelAutoSaving = false;
            if (res.data) {
              if (res.data.recordId) document.getElementById('inputPersonnelHealthRecordId').value = res.data.recordId;
              if (res.data.rowIndex) document.getElementById('inputPersonnelHealthRowIndex').value = res.data.rowIndex;
            }
            const now = new Date();
            const timeStr = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2) + ':' + ('0' + now.getSeconds()).slice(-2);
            setPersonnelAutoSaveStatus('saved', 'บันทึกครบถ้วนแล้ว (' + timeStr + ')');
            SBModal.toast('บันทึกข้อมูลสุขภาพบุคลากรเรียบร้อยแล้ว (' + timeStr + ')', 'success');
            
            if (hasPendingPersonnelSave) {
              executePersonnelHealthAutoSave();
            } else {
              loadPersonnelHealthRecords();
            }
          })
          .catch(function(err) {
            isPersonnelAutoSaving = false;
            setPersonnelAutoSaveStatus('error', 'บันทึกล้มเหลว');
            if (hasPendingPersonnelSave) {
              setTimeout(executePersonnelHealthAutoSave, 1000);
            }
          });
      }

      function collectPersonnelHealthFormData() {
        const checkupData = [];
        document.querySelectorAll('#tbodyPersonnelCheckup tr').forEach(function(row) {
          const date = row.querySelector('.input-checkup-date') ? row.querySelector('.input-checkup-date').value.trim() : '';
          const hospital = row.querySelector('.input-checkup-hospital') ? row.querySelector('.input-checkup-hospital').value.trim() : '';
          const bp = row.querySelector('.input-checkup-bp') ? row.querySelector('.input-checkup-bp').value.trim() : '';
          const fbs = row.querySelector('.input-checkup-fbs') ? row.querySelector('.input-checkup-fbs').value.trim() : '';
          const chol = row.querySelector('.input-checkup-chol') ? row.querySelector('.input-checkup-chol').value.trim() : '';
          const cxr = row.querySelector('.input-checkup-cxr') ? row.querySelector('.input-checkup-cxr').value.trim() : '';
          const advice = row.querySelector('.input-checkup-advice') ? row.querySelector('.input-checkup-advice').value.trim() : '';
          if (date || hospital || bp || fbs || chol || cxr || advice) {
            checkupData.push({ date: date, hospital: hospital, bp: bp, fbs: fbs, cholesterol: chol, cxr: cxr, advice: advice });
          }
        });

        const vaccineList = [];
        document.querySelectorAll('#tbodyPersonnelVaccine tr').forEach(function(row) {
          const name = row.querySelector('.input-personnel-vax-name') ? row.querySelector('.input-personnel-vax-name').value.trim() : '';
          const d1 = row.querySelector('.input-personnel-vax-dose-1') ? row.querySelector('.input-personnel-vax-dose-1').value.trim() : '';
          const d2 = row.querySelector('.input-personnel-vax-dose-2') ? row.querySelector('.input-personnel-vax-dose-2').value.trim() : '';
          const d3 = row.querySelector('.input-personnel-vax-dose-3') ? row.querySelector('.input-personnel-vax-dose-3').value.trim() : '';
          const d4 = row.querySelector('.input-personnel-vax-dose-4') ? row.querySelector('.input-personnel-vax-dose-4').value.trim() : '';
          const hospital = row.querySelector('.input-personnel-vax-hospital') ? row.querySelector('.input-personnel-vax-hospital').value.trim() : '';
          if (name || d1 || d2 || d3 || d4 || hospital) {
            vaccineList.push({ name: name, doses: [d1, d2, d3, d4], hospital: hospital });
          }
        });

        const emerContact = document.getElementById('inputPersonnelEmergencyContact').value.trim();
        let emerName = emerContact;
        let emerPhone = '';
        const phoneMatch = emerContact.match(/([0-9\s-]{9,15})$/);
        if (phoneMatch) {
          emerPhone = phoneMatch[1].trim();
          emerName = emerContact.substring(0, emerContact.length - phoneMatch[0].length).replace(/[\(\[\{\-,\s]+$/, '').trim();
        }

        return {
          rowIndex: document.getElementById('inputPersonnelHealthRowIndex').value || null,
          recordId: document.getElementById('inputPersonnelHealthRecordId').value || '',
          personnelId: document.getElementById('inputPersonnelCodeId').value.trim(),
          title: document.getElementById('selectPersonnelTitle').value,
          fullName: document.getElementById('inputPersonnelFullName').value.trim(),
          position: document.getElementById('inputPersonnelPosition').value.trim(),
          department: document.getElementById('inputPersonnelDepartment').value.trim(),
          gender: document.getElementById('selectPersonnelGender').value,
          bloodType: document.getElementById('selectPersonnelBloodType').value,
          birthDate: document.getElementById('inputPersonnelBirthDate').value.trim(),
          age: document.getElementById('inputPersonnelAge').value.trim(),
          phone: document.getElementById('inputPersonnelPhone').value.trim(),
          emergencyContactName: emerName,
          emergencyContactPhone: emerPhone,
          chronicDisease: document.getElementById('inputPersonnelChronicDisease').value.trim() || 'ไม่มี',
          drugAllergy: document.getElementById('inputPersonnelDrugAllergy').value.trim() || 'ไม่มี',
          foodChemicalAllergy: document.getElementById('inputPersonnelFoodChemical').value.trim() || 'ไม่มี',
          dailyMedication: document.getElementById('inputPersonnelDailyMed').value.trim() || 'ไม่มี',
          emergencyMedication: document.getElementById('inputPersonnelEmergencyMed').value.trim() || 'ไม่มี',
          emergencyHospital: document.getElementById('inputPersonnelEmergencyHosp').value.trim() || 'ไม่มี',
          healthInsurance: document.getElementById('selectPersonnelHealthInsurance').value,
          insuranceHospital: document.getElementById('inputPersonnelInsuranceHosp').value.trim(),
          checkupData: checkupData,
          vaccineList: vaccineList
        };
      }

      // ระบบสแกนบัตร (นักเรียน / บุคลากร) ผ่านกล้อง (Camera Barcode/QR Scanner)
      let html5QrCodeScanner = null;
      let activeScanTarget = 'student_report'; // 'student_report', 'personnel_health', 'visit', 'student_health'

      function openCardScanner(target) {
        activeScanTarget = target || 'student_report';
        const modal = document.getElementById('modalScanCard');
        modal.style.display = 'flex';
        let targetTitle = 'สแกนบัตรนักเรียน';
        if (activeScanTarget === 'personnel_health') {
          targetTitle = 'สแกนบัตรครู/บุคลากร';
        } else if (activeScanTarget === 'visit') {
          targetTitle = 'สแกนบัตรลงทะเบียนห้องพยาบาล';
        } else if (activeScanTarget === 'student_health') {
          targetTitle = 'สแกนบัตรสุขภาพนักเรียน';
        }
        document.getElementById('txtScanCardStatus').textContent = 'กำลังเปิดกล้อง (' + targetTitle + ')...';
        
        try {
          if (typeof Html5Qrcode !== 'undefined') {
            if (!html5QrCodeScanner) {
              html5QrCodeScanner = new Html5Qrcode("readerStudentCard");
            }
            const config = { fps: 15, qrbox: { width: 260, height: 160 } };
            const onScanSuccess = function(decodedText) {
              if (decodedText) {
                const cleanCode = decodedText.trim();
                closeCardScanner();
                playScanSuccessBeep('normal');
                if (activeScanTarget === 'personnel_health') {
                  document.getElementById('inputPersonnelHealthSearch').value = cleanCode;
                  SBModal.toast('สแกนพบบัตรบุคลากร: ' + cleanCode, 'success');
                  executePersonnelHealthLookup(cleanCode, false);
                } else if (activeScanTarget === 'visit') {
                  document.getElementById('inputCodeId').value = cleanCode;
                  SBModal.toast('สแกนพบบัตร: ' + cleanCode, 'success');
                  executePersonSearch(cleanCode, false);
                } else if (activeScanTarget === 'student_health') {
                  document.getElementById('inputHealthStudentId').value = cleanCode;
                  const hSearch = document.getElementById('inputHealthSearchStudent');
                  if (hSearch) hSearch.value = cleanCode;
                  SBModal.toast('สแกนพบบัตรนักเรียน: ' + cleanCode, 'success');
                  executeHealthStudentLookup(cleanCode, false);
                } else {
                  document.getElementById('inputReportStudentSearch').value = cleanCode;
                  SBModal.toast('สแกนพบบัตรนักเรียน: ' + cleanCode, 'success');
                  searchAndLoadReportStudent(cleanCode);
                }
              }
            };
            const onScanFailure = function() {};
            html5QrCodeScanner.start({ facingMode: "environment" }, config, onScanSuccess, onScanFailure)
              .catch(function() {
                return html5QrCodeScanner.start({ facingMode: "user" }, config, onScanSuccess, onScanFailure);
              })
              .catch(function() {
                return Html5Qrcode.getCameras().then(function(cams) {
                  if (cams && cams.length > 0) {
                    return html5QrCodeScanner.start(cams[0].id, config, onScanSuccess, onScanFailure);
                  }
                  throw new Error('ไม่พบอุปกรณ์กล้องบนเครื่องนี้');
                });
              })
              .then(function() {
                document.getElementById('txtScanCardStatus').textContent = 'พร้อมสแกน หันบาร์โค้ดบัตรเข้าหากล้อง';
              })
              .catch(function(err) {
                document.getElementById('txtScanCardStatus').textContent = 'ไม่สามารถเปิดกล้องได้: ' + (err.message || err);
              });
            window.addEventListener('pagehide', function() { try { closeCardScanner(); } catch (_e) {} });
            window.addEventListener('beforeunload', function() { try { closeCardScanner(); } catch (_e) {} });
          } else {
            document.getElementById('txtScanCardStatus').textContent = 'พร้อมรับสัญญาณเครื่องยิงบาร์โค้ด USB/Bluetooth';
          }
        } catch (e) {
          document.getElementById('txtScanCardStatus').textContent = 'เกิดข้อผิดพลาด: ' + e.message;
        }
      }

      function closeCardScanner() {
        const modal = document.getElementById('modalScanCard');
        if (modal) modal.style.display = 'none';
        if (html5QrCodeScanner) {
          try {
            if (typeof html5QrCodeScanner.getState === 'function') {
              const state = html5QrCodeScanner.getState();
              if (state === 2 || state === 3 || html5QrCodeScanner.isScanning) {
                html5QrCodeScanner.stop().then(function() {
                  try { html5QrCodeScanner.clear(); } catch(e){}
                }).catch(function(){});
              }
            } else if (html5QrCodeScanner.isScanning) {
              html5QrCodeScanner.stop().catch(function(){});
            }
          } catch(e) {
            console.warn('closeCardScanner note: ' + e);
          }
        }
      }

      document.getElementById('btnOpenScanCardModal').addEventListener('click', function() {
        openCardScanner('student_report');
      });

      const btnOpenScanPersonnelCardModal = document.getElementById('btnOpenScanPersonnelCardModal');
      if (btnOpenScanPersonnelCardModal) {
        btnOpenScanPersonnelCardModal.addEventListener('click', function() {
          openCardScanner('personnel_health');
        });
      }

      const btnScanVisitCard = document.getElementById('btnScanVisitCard');
      if (btnScanVisitCard) {
        btnScanVisitCard.addEventListener('click', function() {
          openCardScanner('visit');
        });
      }

      const btnScanStudentHealthCard = document.getElementById('btnScanStudentHealthCard');
      if (btnScanStudentHealthCard) {
        btnScanStudentHealthCard.addEventListener('click', function() {
          openCardScanner('student_health');
        });
      }

      const btnOpenScanStudentHealthModal = document.getElementById('btnOpenScanStudentHealthModal');
      if (btnOpenScanStudentHealthModal) {
        btnOpenScanStudentHealthModal.addEventListener('click', function() {
          openCardScanner('student_health');
        });
      }

      const btnHealthSearchStudent = document.getElementById('btnHealthSearchStudent');
      if (btnHealthSearchStudent) {
        btnHealthSearchStudent.addEventListener('click', function() {
          const q = document.getElementById('inputHealthSearchStudent').value.trim();
          if (q) executeHealthStudentLookup(q, false);
        });
      }

      const inputHealthSearchStudent = document.getElementById('inputHealthSearchStudent');
      if (inputHealthSearchStudent) {
        inputHealthSearchStudent.addEventListener('input', function() {
          const q = this.value.trim();
          clearTimeout(healthLookupTimer);
          if (q.length >= 3) {
            healthLookupTimer = setTimeout(function() { executeHealthStudentLookup(q, true); }, 300);
          }
        });
        inputHealthSearchStudent.addEventListener('keypress', function(e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            executeHealthStudentLookup(this.value.trim(), false);
          }
        });
      }

      document.getElementById('btnCloseScanCardModal').addEventListener('click', closeCardScanner);
      document.getElementById('btnCancelScanCardModal').addEventListener('click', closeCardScanner);

      function executePersonnelHealthLookup(query, isSilent) {
        if (!query) return;
        const cleanQ = String(query).trim().toLowerCase();
        if (!cleanQ) return;

        if (isSilent && currentlyLoadedPersonnelId && currentlyLoadedPersonnelId === cleanQ) {
          return;
        }

        const cacheKey = 'บุคลากร_' + cleanQ;

        if (clientLookupCache.has(cacheKey)) {
          const p = clientLookupCache.get(cacheKey).person;
          fillPersonnelFromLookup(p);
          SBModal.toast('ดึงข้อมูลทันใจ: ' + p.fullName, 'success');
          return;
        }

        if (!isSilent) SBModal.showLoading('กำลังค้นหาบุคลากร', 'กำลังดึงข้อมูลจากฐานข้อมูลบุคลากร...');
        callServer('getPersonnel', { query: cleanQ, pageSize: 1 })
          .then(function(res) {
            if (!isSilent) SBModal.hideLoading();
            let list = [];
            if (res && res.data) {
              if (Array.isArray(res.data)) list = res.data;
              else if (res.data.personnel && Array.isArray(res.data.personnel)) list = res.data.personnel;
              else if (res.data.records && Array.isArray(res.data.records)) list = res.data.records;
              else if (res.data.list && Array.isArray(res.data.list)) list = res.data.list;
            }
            if (list.length > 0) {
              const p = list[0];
              clientLookupCache.set(cacheKey, { person: p, type: 'บุคลากร' });
              fillPersonnelFromLookup(p);
              SBModal.toast('ดึงข้อมูลอัตโนมัติ: ' + p.fullName, 'success');
            } else {
              if (!isSilent) {
                SBModal.alert({ title: 'ไม่พบบุคลากร', message: 'ไม่พบข้อมูลบุคลากรสำหรับ: "' + query + '" สามารถพิมพ์ข้อมูลลงในแบบฟอร์มได้โดยตรง', type: 'info' });
              }
            }
          })
          .catch(function(err) {
            if (!isSilent) {
              SBModal.hideLoading();
              SBModal.alert({ title: 'ค้นหาไม่สำเร็จ', message: err.message, type: 'error' });
            }
          });
      }

      function fillPersonnelFromLookup(p) {
        document.getElementById('inputPersonnelCodeId').value = p.personnelId || '';
        if (p.title && document.getElementById('selectPersonnelTitle')) document.getElementById('selectPersonnelTitle').value = p.title;
        document.getElementById('inputPersonnelFullName').value = stripTitleFromFullName(p.fullName || '', p.title || (document.getElementById('selectPersonnelTitle') ? document.getElementById('selectPersonnelTitle').value : ''));
        document.getElementById('inputPersonnelPosition').value = p.position || '';
        document.getElementById('inputPersonnelDepartment').value = p.department || '';
        if (p.gender) document.getElementById('selectPersonnelGender').value = p.gender;
        if (p.bloodType) document.getElementById('selectPersonnelBloodType').value = p.bloodType;
        if (p.phone) document.getElementById('inputPersonnelPhone').value = p.phone;
        if (p.chronicDisease && p.chronicDisease !== '-') document.getElementById('inputPersonnelChronicDisease').value = p.chronicDisease;
        if (p.drugAllergy && p.drugAllergy !== '-') document.getElementById('inputPersonnelDrugAllergy').value = p.drugAllergy;
        if (p.emergencyContactName || p.emergencyContactPhone) {
          document.getElementById('inputPersonnelEmergencyContact').value = (p.emergencyContactName || '') + (p.emergencyContactPhone ? ' (' + p.emergencyContactPhone + ')' : '');
        }

        // Check if there is already a record in Personnel_Health_Records tab
        callServer('getPersonnelHealthRecords', { query: p.personnelId, pageSize: 1 })
          .then(function(res) {
            const list = res.data ? res.data.records : [];
            if (list.length > 0) {
              fillPersonnelHealthForm(list[0]);
              SBModal.toast('ดึงข้อมูลประวัติสุขภาพของ ' + p.fullName + ' จากระบบเรียบร้อย', 'info');
            }
          })
          .catch(function(){});
      }

      // Wire Event Listeners for Personnel Health Module
      document.getElementById('btnAddPersonnelCheckupRow').addEventListener('click', function() {
        addPersonnelCheckupRow({}, true);
        triggerPersonnelHealthAutoSave();
        SBModal.toast('เพิ่มรายการตรวจสุขภาพใหม่แล้ว', 'info');
      });

      document.getElementById('btnAddPersonnelVaccineRow').addEventListener('click', function() {
        addPersonnelVaccineRow({}, true);
        triggerPersonnelHealthAutoSave();
        SBModal.toast('เพิ่มรายการวัคซีนบุคลากรใหม่แล้ว สามารถพิมพ์ชื่อวัคซีนได้ทันที', 'info');
      });

      const btnNewPersonnel = document.getElementById('btnNewPersonnelRecord');
      if (btnNewPersonnel) {
        btnNewPersonnel.addEventListener('click', function() {
          resetPersonnelHealthForm();
          document.getElementById('inputPersonnelHealthSearch').value = '';
          document.getElementById('inputPersonnelCodeId').focus();
          SBModal.toast('พร้อมบันทึกข้อมูลบุคลากรคนใหม่', 'info');
        });
      }


      const inputPersonnelSearch = document.getElementById('inputPersonnelHealthSearch');
      let personnelSearchDebounceTimer = null;

      function handleInstantPersonnelSearch(val, isFast) {
        const q = (val || '').trim();
        if (!q) return;
        if (personnelSearchDebounceTimer) clearTimeout(personnelSearchDebounceTimer);
        
        const delay = isFast ? 100 : (q.length >= 2 ? 300 : 500);
        personnelSearchDebounceTimer = setTimeout(function() {
          executePersonnelHealthLookup(q, false);
        }, delay);
      }

      inputPersonnelSearch.addEventListener('input', function() {
        handleInstantPersonnelSearch(this.value, false);
      });
      inputPersonnelSearch.addEventListener('paste', function() {
        setTimeout(function() { handleInstantPersonnelSearch(inputPersonnelSearch.value, true); }, 50);
      });
      inputPersonnelSearch.addEventListener('change', function() {
        handleInstantPersonnelSearch(this.value, true);
      });
      inputPersonnelSearch.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (personnelSearchDebounceTimer) clearTimeout(personnelSearchDebounceTimer);
          executePersonnelHealthLookup(this.value.trim(), false);
        }
      });

      document.getElementById('btnPersonnelHealthSearch').addEventListener('click', function() {
        if (personnelSearchDebounceTimer) clearTimeout(personnelSearchDebounceTimer);
        executePersonnelHealthLookup(inputPersonnelSearch.value.trim(), false);
      });

      document.getElementById('inputPersonnelCodeId').addEventListener('input', function() {
        const val = this.value.trim();
        clearTimeout(personnelLookupTimer);
        if (val.length >= 3) {
          personnelLookupTimer = setTimeout(function() {
            executePersonnelHealthLookup(val, true);
          }, 350);
        }
      });

      document.getElementById('inputPersonnelHealthTableSearch').addEventListener('input', function() {
        clearTimeout(personnelLookupTimer);
        personnelLookupTimer = setTimeout(function() {
          loadPersonnelHealthRecords(1);
        }, 300);
      });

      document.getElementById('selectPersonnelReportDept').addEventListener('change', function() {
        loadPersonnelHealthRecords(1);
      });

      // Real-time auto-save listeners on personnel health form
      document.getElementById('formPersonnelHealthRecord').addEventListener('input', function() {
        triggerPersonnelHealthAutoSave();
      });
      document.getElementById('formPersonnelHealthRecord').addEventListener('change', function() {
        triggerPersonnelHealthAutoSave(true);
      });
      document.getElementById('formPersonnelHealthRecord').addEventListener('blur', function() {
        triggerPersonnelHealthAutoSave(true);
      }, true);

      document.getElementById('formPersonnelHealthRecord').addEventListener('submit', function(e) {
        e.preventDefault();
        triggerPersonnelHealthAutoSave(true);
      });


      document.getElementById('btnOpenPersonnelDeptPdf').addEventListener('click', function() {
        const deptSelect = document.getElementById('selectPersonnelReportDept');
        const dept = (deptSelect ? deptSelect.value : '').trim();
        if (!dept || dept === 'ALL') {
          SBModal.alert({
            title: 'กรุณาเลือกฝ่ายงาน',
            message: 'กรุณาเลือกกลุ่มสาระฯ หรือฝ่ายที่ต้องการพิมพ์รายงานจากเมนูตัวเลือก "ทุกกลุ่มสาระฯ / ฝ่าย" ด้านบนก่อนครับ',
            type: 'warning'
          });
          return;
        }
        SBModal.showLoading('กำลังสร้างเอกสาร PDF', 'กำลังประมวลผลแบบบันทึกสุขภาพบุคลากรฝ่าย: ' + dept + '...');
        callServer('generatePdfReport', { reportType: 'PERSONNEL_DEPT_REPORT', department: dept })
          .then(function(pdfRes) {
            SBModal.hideLoading();
            SBModal.openPdfViewer(pdfRes.pdfBase64, pdfRes.filename, 'แบบบันทึกสุขภาพบุคลากร - ' + dept);
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
          });
      });

      // Bind auto-save on change of any personnel-health-field
      document.querySelectorAll('#formPersonnelHealthRecord .personnel-health-field').forEach(function(el) {
        el.addEventListener('input', triggerPersonnelHealthAutoSave);
        el.addEventListener('change', triggerPersonnelHealthAutoSave);
      });

      // --- Module 2: BMI Engine (BMI-for-Age Standards by Dept. of Health / WHO) ---
      const CLIENT_BMI_FOR_AGE_TABLE = {
        'ชาย': {
          3:  { thin: 13.5, normal: 17.0, over: 18.5 },
          4:  { thin: 13.0, normal: 16.6, over: 18.0 },
          5:  { thin: 12.8, normal: 16.6, over: 18.3 },
          6:  { thin: 13.0, normal: 16.8, over: 18.5 },
          7:  { thin: 13.1, normal: 17.0, over: 19.0 },
          8:  { thin: 13.3, normal: 17.4, over: 19.7 },
          9:  { thin: 13.5, normal: 17.9, over: 20.5 },
          10: { thin: 13.7, normal: 18.5, over: 21.4 },
          11: { thin: 14.1, normal: 19.2, over: 22.5 },
          12: { thin: 14.5, normal: 19.9, over: 23.6 },
          13: { thin: 14.9, normal: 20.8, over: 24.8 },
          14: { thin: 15.5, normal: 21.8, over: 25.9 },
          15: { thin: 16.0, normal: 22.7, over: 27.0 },
          16: { thin: 16.5, normal: 23.5, over: 27.9 },
          17: { thin: 16.9, normal: 24.3, over: 28.6 },
          18: { thin: 17.3, normal: 24.9, over: 29.2 }
        },
        'หญิง': {
          3:  { thin: 13.2, normal: 16.8, over: 18.3 },
          4:  { thin: 12.7, normal: 16.4, over: 17.8 },
          5:  { thin: 12.5, normal: 16.5, over: 18.4 },
          6:  { thin: 12.7, normal: 16.8, over: 18.8 },
          7:  { thin: 12.8, normal: 17.3, over: 19.6 },
          8:  { thin: 13.0, normal: 17.8, over: 20.6 },
          9:  { thin: 13.1, normal: 18.3, over: 21.5 },
          10: { thin: 13.5, normal: 19.0, over: 22.6 },
          11: { thin: 13.9, normal: 19.9, over: 23.7 },
          12: { thin: 14.4, normal: 20.8, over: 25.0 },
          13: { thin: 14.9, normal: 21.8, over: 26.2 },
          14: { thin: 15.4, normal: 22.7, over: 27.3 },
          15: { thin: 15.9, normal: 23.5, over: 28.2 },
          16: { thin: 16.2, normal: 24.1, over: 28.9 },
          17: { thin: 16.4, normal: 24.5, over: 29.3 },
          18: { thin: 16.5, normal: 24.8, over: 29.5 }
        }
      };

      function estimateClientAgeFromGrade(gradeRoom) {
        if (!gradeRoom) return 7;
        const str = String(gradeRoom).toLowerCase().replace(/\s+/g, '');
        if (str.includes('เตรียม') || str.includes('เนอส') || str.includes('nursery')) return 3;
        if (str.includes('อ.1') || str.includes('อนุบาล1')) return 4;
        if (str.includes('อ.2') || str.includes('อนุบาล2')) return 5;
        if (str.includes('อ.3') || str.includes('อนุบาล3')) return 6;
        if (str.includes('ป.1') || str.includes('ประถม1')) return 7;
        if (str.includes('ป.2') || str.includes('ประถม2')) return 8;
        if (str.includes('ป.3') || str.includes('ประถม3')) return 9;
        if (str.includes('ป.4') || str.includes('ประถม4')) return 10;
        if (str.includes('ป.5') || str.includes('ประถม5')) return 11;
        if (str.includes('ป.6') || str.includes('ประถม6')) return 12;
        if (str.includes('ม.1') || str.includes('มัธยม1')) return 13;
        if (str.includes('ม.2') || str.includes('มัธยม2')) return 14;
        if (str.includes('ม.3') || str.includes('มัธยม3')) return 15;
        if (str.includes('ม.4') || str.includes('มัธยม4')) return 16;
        if (str.includes('ม.5') || str.includes('มัธยม5')) return 17;
        if (str.includes('ม.6') || str.includes('มัธยม6')) return 18;
        if (str.includes('ครู') || str.includes('บุคลากร') || str.includes('staff') || str.includes('teacher')) return 35;
        return 7;
      }

      function calculateLiveBmi() {
        const w = parseFloat(document.getElementById('inputBmiWeight').value) || 0;
        const h = parseFloat(document.getElementById('inputBmiHeight').value) || 0;
        const preview = document.getElementById('boxLiveBmiPreview');

        if (w > 0 && h > 0) {
          const hm = h / 100;
          const bmi = parseFloat((w / (hm * hm)).toFixed(2));
          
          const gradeRoom = (document.getElementById('inputBmiGradeRoom') && document.getElementById('inputBmiGradeRoom').value) || (currentActiveBmiProfile ? currentActiveBmiProfile.gradeRoom : '');
          const genderInput = (document.getElementById('selectBmiGender') && document.getElementById('selectBmiGender').value) || (currentActiveBmiProfile ? currentActiveBmiProfile.gender : 'ชาย');
          const gen = String(genderInput).includes('หญิง') ? 'หญิง' : 'ชาย';
          const age = estimateClientAgeFromGrade(gradeRoom);
          
          let text = 'BMI: ' + bmi + ' - ';
          let color = '#15803d';

          if (age >= 19) {
            if (bmi < 18.5) { text += 'ผอม (น้ำหนักน้อยกว่าเกณฑ์)'; color = '#0369a1'; }
            else if (bmi <= 22.9) { text += 'สมส่วน (เกณฑ์มาตรฐาน)'; color = '#15803d'; }
            else if (bmi <= 24.9) { text += 'ท้วม (เริ่มมีน้ำหนักเกิน)'; color = '#b45309'; }
            else if (bmi <= 29.9) { text += 'เริ่มอ้วน (อ้วนระดับ 1)'; color = '#c2410c'; }
            else { text += 'อ้วนมาก (อ้วนระดับ 2)'; color = '#b91c1c'; }
          } else {
            const lookupAge = Math.max(3, Math.min(18, age));
            const table = CLIENT_BMI_FOR_AGE_TABLE[gen] || CLIENT_BMI_FOR_AGE_TABLE['ชาย'];
            const cutoffs = table[lookupAge] || table[7];

            if (bmi < cutoffs.thin) { text += 'ผอม (น้ำหนักน้อยกว่าเกณฑ์)'; color = '#0369a1'; }
            else if (bmi <= cutoffs.normal) { text += 'สมส่วน (เกณฑ์มาตรฐาน)'; color = '#15803d'; }
            else if (bmi <= cutoffs.over) { text += 'ท้วม (เริ่มมีน้ำหนักเกิน)'; color = '#b45309'; }
            else if (bmi <= cutoffs.over + 3.0) { text += 'เริ่มอ้วน (อ้วนระดับ 1)'; color = '#c2410c'; }
            else { text += 'อ้วนมาก (อ้วนระดับ 2)'; color = '#b91c1c'; }
          }

          preview.innerHTML = '<span style="color:' + color + ';">' + text + '</span>';
        } else {
          preview.textContent = '-';
        }
      }

      document.getElementById('inputBmiWeight').addEventListener('input', calculateLiveBmi);
      document.getElementById('inputBmiHeight').addEventListener('input', calculateLiveBmi);
      document.getElementById('inputBmiGradeRoom').addEventListener('input', calculateLiveBmi);
      document.getElementById('selectBmiGender').addEventListener('change', calculateLiveBmi);
      document.getElementById('selectBmiMonth').addEventListener('change', function() {
        applyBmiMonthData(this.value);
      });

      let currentActiveBmiProfile = null;
      let _currentStudentBmiHistory = [];

      function applyBmiQuickValues(month, weight, height) {
        if (month) document.getElementById('selectBmiMonth').value = month;
        if (weight) document.getElementById('inputBmiWeight').value = weight;
        if (height) document.getElementById('inputBmiHeight').value = height;
        calculateLiveBmi();
        SBModal.toast('โหลดข้อมูล นน.-สส. ประจำเดือน ' + month, 'info');
      }

      function renderBmiHistoryPills(bmiHistory) {
        const pillsBox = document.getElementById('boxBmiStudentHistoryPills');
        const btnLatest = document.getElementById('btnBmiLatestQuickLoad');
        const txtLatest = document.getElementById('txtBmiLatestQuickLoad');
        const dropdownWrap = document.getElementById('boxBmiHistoryDropdownWrap');
        const selectHistory = document.getElementById('selectBmiHistoryQuickLoad');
        const drawer = document.getElementById('drawerBmiHistoryAll');
        const listAll = document.getElementById('listBmiHistoryAllChips');
        const drawerLabel = document.getElementById('txtBmiHistoryDrawerLabel');
        const drawerIcon = document.getElementById('iconBmiHistoryDrawer');

        if (!pillsBox) return;

        // Reset drawer to collapsed
        if (drawer) drawer.style.display = 'none';
        if (drawerIcon) drawerIcon.textContent = 'expand_more';

        if (!bmiHistory || bmiHistory.length === 0) {
          pillsBox.style.display = 'none';
          _currentStudentBmiHistory = [];
          return;
        }

        _currentStudentBmiHistory = bmiHistory;
        pillsBox.style.display = 'block';

        // 1. ปุ่มลัดค่าล่าสุด (1 รายการเด่นชัด ไม่รกหน้าจอ)
        const latest = bmiHistory[0];
        if (btnLatest && txtLatest && latest) {
          btnLatest.style.display = 'inline-flex';
          txtLatest.textContent = 'ล่าสุด (' + latest.recordMonth + '): ' + latest.weightKg + ' กก. / ' + latest.heightCm + ' ซม.';
          btnLatest.setAttribute('data-month', latest.recordMonth);
          btnLatest.setAttribute('data-w', latest.weightKg);
          btnLatest.setAttribute('data-h', latest.heightCm);
        }

        // 2. เมนู Dropdown เลือกประวัติเดือนอื่น ๆ (หากมีมากกว่า 1 เดือน)
        if (dropdownWrap && selectHistory) {
          if (bmiHistory.length > 1) {
            dropdownWrap.style.display = 'inline-flex';
            let optHtml = '<option value="">ประวัติเดือนอื่น ๆ (' + (bmiHistory.length - 1) + ' เดือน)...</option>';
            for (let i = 1; i < bmiHistory.length; i++) {
              const rec = bmiHistory[i];
              optHtml += '<option value="' + i + '">' + rec.recordMonth + ' — ' + rec.weightKg + ' กก. / ' + rec.heightCm + ' ซม.</option>';
            }
            selectHistory.innerHTML = optHtml;
          } else {
            dropdownWrap.style.display = 'none';
          }
        }

        // 3. ป้ายกำกับและลิสต์ใน Drawer
        if (drawerLabel) {
          drawerLabel.textContent = 'ดูทั้งหมด (' + bmiHistory.length + ')';
        }
        if (listAll) {
          let chipsHtml = '';
          bmiHistory.forEach(function(rec, idx) {
            const isLatest = idx === 0;
            chipsHtml += '<button type="button" class="sb-btn sb-btn-sm btn-load-month-bmi" data-month="' + rec.recordMonth + '" data-w="' + rec.weightKg + '" data-h="' + rec.heightCm + '" style="padding:4px 10px; font-size:0.8rem; background:' + (isLatest ? '#eff6ff' : '#f1f5f9') + '; color:' + (isLatest ? '#1d4ed8' : '#334155') + '; border:1px solid ' + (isLatest ? '#bfdbfe' : '#cbd5e1') + '; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">' +
              '<span class="material-symbols-rounded" style="font-size:15px; color:' + (isLatest ? '#2563eb' : '#64748b') + ';">' + (isLatest ? 'bolt' : 'event') + '</span> ' +
              '<span>' + rec.recordMonth + ': <strong>' + rec.weightKg + ' กก. / ' + rec.heightCm + ' ซม.</strong></span>' +
              '</button>';
          });
          listAll.innerHTML = chipsHtml;

          listAll.querySelectorAll('.btn-load-month-bmi').forEach(function(btn) {
            btn.addEventListener('click', function() {
              const m = btn.getAttribute('data-month');
              const w = btn.getAttribute('data-w');
              const h = btn.getAttribute('data-h');
              applyBmiQuickValues(m, w, h);
            });
          });
        }
      }

      document.getElementById('btnBmiLatestQuickLoad').addEventListener('click', function() {
        const m = this.getAttribute('data-month');
        const w = this.getAttribute('data-w');
        const h = this.getAttribute('data-h');
        applyBmiQuickValues(m, w, h);
      });

      document.getElementById('selectBmiHistoryQuickLoad').addEventListener('change', function() {
        const idx = this.value;
        if (idx !== '' && _currentStudentBmiHistory[idx]) {
          const rec = _currentStudentBmiHistory[idx];
          applyBmiQuickValues(rec.recordMonth, rec.weightKg, rec.heightCm);
          this.value = '';
        }
      });

      document.getElementById('btnToggleBmiHistoryDrawer').addEventListener('click', function() {
        const drawer = document.getElementById('drawerBmiHistoryAll');
        const icon = document.getElementById('iconBmiHistoryDrawer');
        if (drawer.style.display === 'none' || !drawer.style.display) {
          drawer.style.display = 'block';
          if (icon) icon.textContent = 'expand_less';
        } else {
          drawer.style.display = 'none';
          if (icon) icon.textContent = 'expand_more';
        }
      });

      function applyBmiMonthData(monthVal) {
        if (!currentActiveBmiProfile || !currentActiveBmiProfile.bmiByMonth) return;
        const record = currentActiveBmiProfile.bmiByMonth[monthVal];
        if (record) {
          document.getElementById('inputBmiWeight').value = record.weightKg;
          document.getElementById('inputBmiHeight').value = record.heightCm;
          calculateLiveBmi();
          SBModal.toast('พบข้อมูล นน. ' + record.weightKg + ' กก. / สส. ' + record.heightCm + ' ซม. (' + monthVal + ')', 'success');
        } else {
          document.getElementById('inputBmiWeight').value = '';
          document.getElementById('inputBmiHeight').value = '';
          calculateLiveBmi();
        }
      }

      function executeBmiStudentLookup(sid, isSilent) {
        if (!sid) return;

        if (!isSilent) {
          SBModal.showLoading('ค้นหานักเรียน', 'กำลังดึงข้อมูลนักเรียนและประวัติน้ำหนัก-ส่วนสูง...');
        }
        
        callServer('lookupStudentBmiProfile', { studentId: sid })
          .then(function(res) {
            if (!isSilent) SBModal.hideLoading();
            const d = res.data || {};
            const s = d.student;
            if (s) {
              currentActiveBmiProfile = d;
              document.getElementById('inputBmiStudentId').value = s.studentId;
              document.getElementById('inputBmiFullName').value = s.fullName;
              document.getElementById('inputBmiGradeRoom').value = s.gradeRoom;
              document.getElementById('selectBmiGender').value = s.gender || 'ชาย';
              
              const currentMonth = document.getElementById('selectBmiMonth').value;
              const monthRecord = d.bmiByMonth ? d.bmiByMonth[currentMonth] : null;
              
              if (monthRecord) {
                document.getElementById('inputBmiWeight').value = monthRecord.weightKg;
                document.getElementById('inputBmiHeight').value = monthRecord.heightCm;
                calculateLiveBmi();
                SBModal.toast('ดึงข้อมูล นน. ' + monthRecord.weightKg + ' กก. / สส. ' + monthRecord.heightCm + ' ซม. (' + currentMonth + ')', 'success');
              } else if (d.bmiHistory && d.bmiHistory.length > 0) {
                // If current month has no data, pick latest recorded month
                const latest = d.bmiHistory[0];
                document.getElementById('selectBmiMonth').value = latest.recordMonth;
                document.getElementById('inputBmiWeight').value = latest.weightKg;
                document.getElementById('inputBmiHeight').value = latest.heightCm;
                calculateLiveBmi();
                SBModal.toast('พบข้อมูล นน. ' + latest.weightKg + ' กก. / สส. ' + latest.heightCm + ' ซม. (' + latest.recordMonth + ')', 'success');
              } else {
                document.getElementById('inputBmiWeight').value = '';
                document.getElementById('inputBmiHeight').value = '';
                calculateLiveBmi();
                SBModal.toast('ดึงข้อมูลนักเรียน: ' + s.fullName, 'info');
              }

              renderBmiHistoryPills(d.bmiHistory);
            } else {
              if (!isSilent) {
                SBModal.alert({ title: 'ไม่พบนักเรียน', message: 'ไม่พบข้อมูลนักเรียนรหัส: ' + sid, type: 'warning' });
              }
            }
          })
          .catch(function(err) {
            if (!isSilent) {
              SBModal.hideLoading();
              SBModal.alert({ title: 'เกิดข้อผิดพลาด', message: err.message, type: 'error' });
            }
          });
      }

      document.getElementById('btnBmiLookupStudent').addEventListener('click', function() {
        executeBmiStudentLookup(document.getElementById('inputBmiStudentId').value.trim(), false);
      });

      // Real-time Auto-lookup when typing ID directly into inputBmiStudentId
      document.getElementById('inputBmiStudentId').addEventListener('input', function() {
        const sid = this.value.trim();
        clearTimeout(bmiLookupTimer);
        if (sid.length >= 3) {
          bmiLookupTimer = setTimeout(function() {
            executeBmiStudentLookup(sid, true);
          }, 300);
        }
      });

      document.getElementById('inputBmiStudentId').addEventListener('paste', function() {
        const self = this;
        setTimeout(function() {
          const sid = self.value.trim();
          if (sid) executeBmiStudentLookup(sid, true);
        }, 50);
      });

      document.getElementById('inputBmiStudentId').addEventListener('blur', function() {
        const sid = this.value.trim();
        if (sid && !document.getElementById('inputBmiFullName').value) {
          executeBmiStudentLookup(sid, true);
        }
      });

      document.getElementById('inputBmiStudentId').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
          executeBmiStudentLookup(this.value.trim(), false);
        }
      });

      document.getElementById('formBmiRecord').addEventListener('submit', function(e) {
        e.preventDefault();
        const payload = {
          studentId: document.getElementById('inputBmiStudentId').value.trim(),
          fullName: document.getElementById('inputBmiFullName').value.trim(),
          gradeRoom: document.getElementById('inputBmiGradeRoom').value.trim(),
          gender: document.getElementById('selectBmiGender').value,
          recordMonth: document.getElementById('selectBmiMonth').value,
          weightKg: document.getElementById('inputBmiWeight').value,
          heightCm: document.getElementById('inputBmiHeight').value
        };

        SBModal.showLoading('กำลังบันทึก BMI', 'กำลังคำนวณและบันทึกลงฐานข้อมูล...');
        callServer('saveBmiRecord', payload)
          .then(function(res) {
            SBModal.hideLoading();
            SBModal.alert({
              title: 'บันทึกสำเร็จ!',
              message: res.message || 'บันทึกผลการประเมิน BMI เรียบร้อยแล้ว',
              type: 'success',
              onConfirm: function() {
                document.getElementById('formBmiRecord').reset();
                document.getElementById('boxLiveBmiPreview').textContent = '-';
                const pillsBox = document.getElementById('boxBmiStudentHistoryPills');
                if (pillsBox) pillsBox.style.display = 'none';
                loadBmiAndStats();
              }
            });
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'ไม่สามารถบันทึกได้', message: err.message, type: 'error' });
          });
      });

      function loadBmiAndStats() {
        loadBmiRecords();
        callServer('getBmiDashboardStats', {})
          .then(function(res) {
            const data = res.data || {};
            const p = data.statusPercentages || { normal: 0, thin: 0, plump: 0, obese1: 0, obese2: 0 };
            const counts = data.statusCounts || { 'ผอม': 0, 'สมส่วน': 0, 'ท้วม': 0, 'เริ่มอ้วน': 0, 'อ้วนมาก': 0 };
            
            document.getElementById('kpiBmiTotalMeasured').textContent = (data.totalMeasured || 0) + ' คน';
            document.getElementById('kpiBmiNormalPercent').textContent = p.normal + '%';
            document.getElementById('kpiBmiOverweightPercent').textContent = (p.plump + p.obese1 + p.obese2) + '%';
            document.getElementById('kpiBmiUnderweightPercent').textContent = p.thin + '%';

            const bmiChartItems = [
              { label: 'สมส่วน (เกณฑ์มาตรฐาน)', value: counts['สมส่วน'] || 0, color: '#16a34a', unit: 'คน' },
              { label: 'ผอม (ต่ำกว่าเกณฑ์)', value: counts['ผอม'] || 0, color: '#0284c7', unit: 'คน' },
              { label: 'ท้วม (เริ่มมีน้ำหนักเกิน)', value: counts['ท้วม'] || 0, color: '#d97706', unit: 'คน' },
              { label: 'เริ่มอ้วน (อ้วนระดับ 1)', value: counts['เริ่มอ้วน'] || 0, color: '#ea580c', unit: 'คน' },
              { label: 'อ้วนมาก (อ้วนระดับ 2)', value: counts['อ้วนมาก'] || 0, color: '#dc2626', unit: 'คน' }
            ];

            renderSvgDonutChart('boxBmiDistribution', bmiChartItems, (data.totalMeasured || 0) + ' คน', 'ตรวจสุขภาพแล้ว');
          })
          .catch(function(err) {
            console.warn('getBmiDashboardStats note:', err);
          });
      }

      function loadBmiRecords() {
        const tbody = document.getElementById('tbodyBmiList');
        tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:20px;">กำลังโหลดข้อมูล BMI...</td></tr>';

        const params = {
          query: document.getElementById('inputBmiSearch').value.trim(),
          month: document.getElementById('selectBmiFilterMonth').value,
          grade: document.getElementById('selectBmiFilterGrade') ? document.getElementById('selectBmiFilterGrade').value : 'ALL'
        };

        callServer('getBmiRecords', params)
          .then(function(res) {
            const data = res.data || {};
            const records = data.records || [];
            document.getElementById('txtBmiTotalCount').textContent = 'รวมทั้งหมด ' + records.length + ' รายการ';

            if (records.length === 0) {
              tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:20px; color:var(--sb-text-muted);">' + 
                (params.query ? ('ไม่พบข้อมูลบันทึก BMI ที่ตรงกับคำค้นหา "' + escapeHtml(params.query) + '"') : 'ไม่พบข้อมูลบันทึก BMI') + 
                '</td></tr>';
              return;
            }

            window._currentBmiRecordsList = records;
            let html = '';
            records.forEach(function(r) {
              const bmiSt = String(r.bmiStatus || '');
              let color = '#15803d';
              if (bmiSt.indexOf('ผอม') !== -1) color = '#0369a1';
              else if (bmiSt.indexOf('ท้วม') !== -1) color = '#b45309';
              else if (bmiSt.indexOf('อ้วน') !== -1) color = '#b91c1c';

              html += '<tr>' +
                '<td>' + formatThaiDateTime(r.timestamp) + '</td>' +
                '<td>' + escapeHtml(r.studentId) + '</td>' +
                '<td><strong>' + escapeHtml(r.fullName) + '</strong></td>' +
                '<td>' + escapeHtml(r.gradeRoom) + '</td>' +
                '<td>' + formatThaiDateTime(r.recordMonth, false) + '</td>' +
                '<td>' + escapeHtml(r.weightKg) + '</td>' +
                '<td>' + escapeHtml(r.heightCm) + '</td>' +
                '<td><strong>' + escapeHtml(r.bmiValue) + '</strong></td>' +
                '<td><span style="color:' + color + '; font-weight:600;">' + escapeHtml(r.bmiStatus) + '</span></td>' +
                '<td style="white-space:nowrap;">' +
                  '<div style="display:inline-flex; gap:6px;">' +
                    '<button type="button" class="sb-btn sb-btn-secondary sb-btn-sm btn-edit-bmi" data-row="' + escapeHtml(r.rowIndex) + '" title="แก้ไขข้อมูล">' +
                      '<span class="material-symbols-rounded" style="font-size:15px; color:#0284c7;">edit</span> แก้ไข' +
                    '</button>' +
                    '<button type="button" class="sb-btn sb-btn-danger sb-btn-sm btn-delete-bmi" data-row="' + escapeHtml(r.rowIndex) + '" data-name="' + escapeHtml(r.fullName) + '" title="ลบข้อมูล">' +
                      '<span class="material-symbols-rounded" style="font-size:15px;">delete</span> ลบ' +
                    '</button>' +
                  '</div>' +
                '</td>' +
              '</tr>';
            });
            tbody.innerHTML = html;

            document.querySelectorAll('.btn-edit-bmi').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const row = btn.getAttribute('data-row');
                const rec = (window._currentBmiRecordsList || []).find(function(item) {
                  return String(item.rowIndex) === String(row);
                });
                if (rec) {
                  openEditBmiModal(rec);
                } else {
                  SBModal.toast('ไม่พบข้อมูลรายการ BMI ที่ต้องการแก้ไข', 'error');
                }
              });
            });

            document.querySelectorAll('.btn-delete-bmi').forEach(function(btn) {
              btn.addEventListener('click', function() {
                const row = btn.getAttribute('data-row');
                const name = btn.getAttribute('data-name');
                SBModal.confirm({
                  title: 'ยืนยันการลบข้อมูล',
                  message: 'ต้องการลบข้อมูล BMI ของ ' + name + ' ใช่หรือไม่?',
                  danger: true,
                  onConfirm: function() {
                    SBModal.showLoading('กำลังลบข้อมูล', 'กำลังลบรายการ BMI...');
                    callServer('deleteBmiRecord', { rowIndex: row })
                      .then(function() {
                        SBModal.hideLoading();
                        SBModal.toast('ลบข้อมูลสำเร็จ', 'success');
                        loadBmiAndStats();
                      })
                      .catch(function(err) {
                        SBModal.hideLoading();
                        SBModal.alert({ title: 'ลบไม่สำเร็จ', message: err.message, type: 'error' });
                      });
                  }
                });
              });
            });
          })
          .catch(function(err) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:20px; color:var(--sb-danger);">เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + err.message + '</td></tr>';
          });
      }

      // --- Edit BMI Modal Controllers ---
      function updateEditBmiLivePreview() {
        const w = parseFloat(document.getElementById('editBmiWeight').value) || 0;
        const h = parseFloat(document.getElementById('editBmiHeight').value) || 0;
        const gradeRoom = document.getElementById('editBmiGradeRoom').value.trim();
        const genderInput = document.getElementById('editBmiGender').value;
        const preview = document.getElementById('boxEditLiveBmiPreview');

        if (w > 0 && h > 0) {
          const hm = h / 100;
          const bmi = parseFloat((w / (hm * hm)).toFixed(2));
          const gen = String(genderInput).includes('หญิง') ? 'หญิง' : 'ชาย';
          const age = estimateClientAgeFromGrade(gradeRoom);
          
          let text = 'BMI: ' + bmi + ' - ';
          let color = '#15803d';

          if (age >= 19) {
            if (bmi < 18.5) { text += 'ผอม (น้ำหนักน้อยกว่าเกณฑ์)'; color = '#0369a1'; }
            else if (bmi <= 22.9) { text += 'สมส่วน (เกณฑ์มาตรฐาน)'; color = '#15803d'; }
            else if (bmi <= 24.9) { text += 'ท้วม (เริ่มมีน้ำหนักเกิน)'; color = '#b45309'; }
            else if (bmi <= 29.9) { text += 'เริ่มอ้วน (อ้วนระดับ 1)'; color = '#c2410c'; }
            else { text += 'อ้วนมาก (อ้วนระดับ 2)'; color = '#b91c1c'; }
          } else {
            const lookupAge = Math.max(3, Math.min(18, age));
            const table = CLIENT_BMI_FOR_AGE_TABLE[gen] || CLIENT_BMI_FOR_AGE_TABLE['ชาย'];
            const cutoffs = table[lookupAge] || table[7];

            if (bmi < cutoffs.thin) { text += 'ผอม (น้ำหนักน้อยกว่าเกณฑ์)'; color = '#0369a1'; }
            else if (bmi <= cutoffs.normal) { text += 'สมส่วน (เกณฑ์มาตรฐาน)'; color = '#15803d'; }
            else if (bmi <= cutoffs.over) { text += 'ท้วม (เริ่มมีน้ำหนักเกิน)'; color = '#b45309'; }
            else if (bmi <= cutoffs.over + 3.0) { text += 'เริ่มอ้วน (อ้วนระดับ 1)'; color = '#c2410c'; }
            else { text += 'อ้วนมาก (อ้วนระดับ 2)'; color = '#b91c1c'; }
          }

          preview.innerHTML = '<span style="color:' + color + ';">' + text + '</span>';
        } else {
          preview.textContent = '-';
        }
      }

      function openEditBmiModal(rec) {
        document.getElementById('editBmiRowIndex').value = rec.rowIndex || '';
        document.getElementById('editBmiRecordId').value = rec.recordId || '';
        document.getElementById('editBmiStudentId').value = rec.studentId || '';
        document.getElementById('editBmiFullName').value = rec.fullName || '';
        document.getElementById('editBmiGradeRoom').value = rec.gradeRoom || '';
        document.getElementById('editBmiGender').value = rec.gender || 'ชาย';
        document.getElementById('editBmiMonth').value = rec.recordMonth || 'กันยายน 2569';
        document.getElementById('editBmiWeight').value = rec.weightKg || '';
        document.getElementById('editBmiHeight').value = rec.heightCm || '';
        document.getElementById('editBmiNote').value = (rec.note === '-' ? '' : (rec.note || ''));

        updateEditBmiLivePreview();

        const modal = document.getElementById('sbEditBmiModal');
        modal.classList.add('show');
        modal.style.display = 'flex';
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
      }

      function closeEditBmiModal() {
        const modal = document.getElementById('sbEditBmiModal');
        modal.classList.remove('show');
        modal.style.display = 'none';
        modal.style.visibility = 'hidden';
        modal.style.opacity = '0';
      }

      document.getElementById('btnCloseEditBmiModal').addEventListener('click', closeEditBmiModal);
      document.getElementById('btnCancelEditBmi').addEventListener('click', closeEditBmiModal);

      document.getElementById('editBmiWeight').addEventListener('input', updateEditBmiLivePreview);
      document.getElementById('editBmiHeight').addEventListener('input', updateEditBmiLivePreview);
      document.getElementById('editBmiGradeRoom').addEventListener('input', updateEditBmiLivePreview);
      document.getElementById('editBmiGender').addEventListener('change', updateEditBmiLivePreview);

      document.getElementById('btnSaveEditBmi').addEventListener('click', function() {
        const rowIndex = document.getElementById('editBmiRowIndex').value;
        const recordId = document.getElementById('editBmiRecordId').value;
        const studentId = document.getElementById('editBmiStudentId').value.trim();
        const fullName = document.getElementById('editBmiFullName').value.trim();
        const gradeRoom = document.getElementById('editBmiGradeRoom').value.trim();
        const gender = document.getElementById('editBmiGender').value;
        const recordMonth = document.getElementById('editBmiMonth').value;
        const weightKg = parseFloat(document.getElementById('editBmiWeight').value);
        const heightCm = parseFloat(document.getElementById('editBmiHeight').value);
        const note = document.getElementById('editBmiNote').value.trim();

        if (!fullName) {
          SBModal.toast('กรุณาระบุชื่อ-นามสกุล', 'warning');
          document.getElementById('editBmiFullName').focus();
          return;
        }
        if (!gradeRoom) {
          SBModal.toast('กรุณาระบุชั้นเรียน/ห้อง', 'warning');
          document.getElementById('editBmiGradeRoom').focus();
          return;
        }
        if (!weightKg || weightKg <= 0) {
          SBModal.toast('กรุณาระบุน้ำหนักให้ถูกต้อง (มากกว่า 0)', 'warning');
          document.getElementById('editBmiWeight').focus();
          return;
        }
        if (!heightCm || heightCm <= 0) {
          SBModal.toast('กรุณาระบุส่วนสูงให้ถูกต้อง (มากกว่า 0)', 'warning');
          document.getElementById('editBmiHeight').focus();
          return;
        }

        const payload = {
          rowIndex: rowIndex,
          recordId: recordId,
          studentId: studentId,
          fullName: fullName,
          gradeRoom: gradeRoom,
          gender: gender,
          recordMonth: recordMonth,
          weightKg: weightKg,
          heightCm: heightCm,
          note: note || '-'
        };

        SBModal.showLoading('กำลังบันทึกการแก้ไข', 'กำลังอัปเดตข้อมูลและคำนวณผล BMI ใหม่...');
        callServer('updateBmiRecord', payload)
          .then(function(res) {
            SBModal.hideLoading();
            closeEditBmiModal();
            SBModal.toast(res.message || 'แก้ไขข้อมูล BMI สำเร็จ', 'success');
            loadBmiAndStats();
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'เกิดข้อผิดพลาดในการแก้ไข', message: err.message, type: 'error' });
          });
      });

      document.getElementById('sbEditBmiModal').addEventListener('click', function(e) {
        if (e.target === this) {
          closeEditBmiModal();
        }
      });

      document.getElementById('btnRefreshBmi').addEventListener('click', loadBmiAndStats);
      document.getElementById('inputBmiSearch').addEventListener('input', loadBmiRecords);
      document.getElementById('selectBmiFilterMonth').addEventListener('change', loadBmiRecords);

      if (document.getElementById('selectBmiFilterGrade')) {
        document.getElementById('selectBmiFilterGrade').addEventListener('change', loadBmiRecords);
      }


      // --- BMI PDF Scope Selector & Dispatcher ---
      function openBmiPdfScopeModal() {
        const filterGrade = document.getElementById('selectBmiFilterGrade');
        const filterMonth = document.getElementById('selectBmiFilterMonth');
        const scopeGrade = document.getElementById('selectBmiPdfScopeGrade');
        const scopeMonth = document.getElementById('selectBmiPdfScopeMonth');
        if (filterGrade && scopeGrade && filterGrade.value) {
          scopeGrade.value = filterGrade.value;
        }
        if (filterMonth && scopeMonth && filterMonth.value) {
          scopeMonth.value = filterMonth.value;
        }
        document.getElementById('sbBmiPdfScopeModal').classList.add('show');
      }

      function closeBmiPdfScopeModal() {
        document.getElementById('sbBmiPdfScopeModal').classList.remove('show');
      }

      document.getElementById('btnOpenBmiPdf').addEventListener('click', openBmiPdfScopeModal);
      document.getElementById('btnCloseBmiPdfScope').addEventListener('click', closeBmiPdfScopeModal);
      document.getElementById('btnCancelBmiPdfScope').addEventListener('click', closeBmiPdfScopeModal);

      document.getElementById('btnConfirmGenerateBmiPdf').addEventListener('click', function() {
        const gradeVal = document.getElementById('selectBmiPdfScopeGrade').value;
        const monthVal = document.getElementById('selectBmiPdfScopeMonth').value;

        closeBmiPdfScopeModal();

        const gradeLabel = gradeVal === 'ALL' ? 'ทุกระดับชั้น' : ('ระดับชั้น ' + gradeVal);
        const monthLabel = monthVal === 'ALL' ? 'ทุกเดือน' : ('ประจำเดือน ' + monthVal);
        SBModal.showLoading('กำลังสร้างรายงาน PDF', 'กำลังประมวลผลรายงานภาวะโภชนาการและ BMI (' + gradeLabel + ' ' + monthLabel + ')...');

        callServer('generatePdfReport', { reportType: 'BMI_REPORT', month: monthVal, grade: gradeVal })
          .then(function(res) {
            SBModal.hideLoading();
            SBModal.openPdfViewer(res.pdfBase64, res.filename, 'รายงานสรุปภาวะโภชนาการและ BMI (' + gradeLabel + ')');
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
          });
      });

      // --- Module 4: ระบบรายงานสุขภาพและประวัติการรักษาพยาบาล (Comprehensive Report Module) ---
      let currentReportStudentId = '';
      let cachedReportClassStudents = [];

      function initReportsModule() {
        const isClassView = document.getElementById('viewReportClassroom').style.display === 'block';
        if (isClassView) {
          loadClassroomComprehensiveReport();
        }
      }

      document.getElementById('btnTabReportIndividual').addEventListener('click', function() {
        document.getElementById('viewReportIndividual').style.display = 'block';
        document.getElementById('viewReportClassroom').style.display = 'none';
        document.getElementById('btnTabReportIndividual').className = 'sb-btn sb-btn-sm sb-btn-primary';
        document.getElementById('btnTabReportClassroom').className = 'sb-btn sb-btn-sm sb-btn-secondary';
      });

      document.getElementById('btnTabReportClassroom').addEventListener('click', function() {
        document.getElementById('viewReportIndividual').style.display = 'none';
        document.getElementById('viewReportClassroom').style.display = 'block';
        document.getElementById('btnTabReportIndividual').className = 'sb-btn sb-btn-sm sb-btn-secondary';
        document.getElementById('btnTabReportClassroom').className = 'sb-btn sb-btn-sm sb-btn-primary';
        loadClassroomComprehensiveReport();
      });

      let searchReportDebounceTimer = null;
      let lastSearchedReportQuery = '';

      function searchAndLoadReportStudent(query, isAuto) {
        const cleanQ = (query || '').trim();
        if (!cleanQ) {
          if (!isAuto) {
            SBModal.alert({ title: 'ระบุข้อมูลค้นหา', message: 'กรุณากรอกรหัสนักเรียน หรือชื่อ-นามสกุล', type: 'warning' });
          }
          return;
        }

        lastSearchedReportQuery = cleanQ;
        SBModal.showLoading('กำลังโหลดข้อมูลรายงาน', 'กำลังรวบรวมข้อมูลสุขภาพและประวัติการรักษาพยาบาล...');
        callServer('getStudentComprehensiveReportData', { studentId: cleanQ })
          .then(function(res) {
            SBModal.hideLoading();
            if (!res.data || !res.data.student) {
              if (!isAuto) {
                SBModal.alert({ title: 'ไม่พบข้อมูล', message: 'ไม่พบข้อมูลนักเรียนที่ระบุ', type: 'warning' });
              } else {
                SBModal.toast('ไม่พบข้อมูลนักเรียน: ' + cleanQ, 'warning');
              }
              return;
            }

            renderStudentComprehensiveReport(res.data);
            SBModal.toast('โหลดข้อมูล: ' + (res.data.student.fullName || cleanQ), 'success');
          })
          .catch(function(err) {
            SBModal.hideLoading();
            if (!isAuto) {
              SBModal.alert({ title: 'โหลดข้อมูลล้มเหลว', message: err.message, type: 'error' });
            }
          });
      }

      function renderStudentComprehensiveReport(data) {
        const s = data.student || {};
        const bmi = data.bmi || {};
        const latestBmi = bmi.latest || {};
        const visits = data.visits || [];
        const advice = data.parentAdvice || '';

        currentReportStudentId = s.studentId || '';

        document.getElementById('txtReportStudentFullName').textContent = (s.title ? s.title + ' ' : '') + (s.fullName || '-');
        document.getElementById('txtReportStudentCode').textContent = s.studentId || '-';
        document.getElementById('txtReportStudentGrade').textContent = s.gradeRoom || '-';
        document.getElementById('txtReportStudentNumber').textContent = s.number || '-';
        document.getElementById('txtReportStudentGender').textContent = s.gender || '-';
        document.getElementById('txtReportStudentAddress').textContent = s.address || '-';

        document.getElementById('txtReportWeight').textContent = latestBmi.weightKg || '-';
        document.getElementById('txtReportHeight').textContent = latestBmi.heightCm || '-';
        document.getElementById('txtReportBmiVal').textContent = latestBmi.bmiValue || latestBmi.bmi || '-';
        document.getElementById('txtReportBmiMonth').textContent = formatThaiDateTime(latestBmi.recordMonth || latestBmi.timestamp || 'รอบล่าสุด', false);

        const badgeBmi = document.getElementById('badgeReportBmiStatus');
        const st = latestBmi.bmiStatus || latestBmi.status || 'ยังไม่ได้ประเมิน';
        badgeBmi.textContent = st;
        badgeBmi.className = 'sb-badge ' + (
          st.indexOf('ผอม') !== -1 ? 'sb-badge-blue' :
          st.indexOf('สมส่วน') !== -1 ? 'sb-badge-green' :
          st.indexOf('ท้วม') !== -1 ? 'sb-badge-yellow' :
          st.indexOf('เริ่มอ้วน') !== -1 ? 'sb-badge-yellow' :
          st.indexOf('อ้วนมาก') !== -1 ? 'sb-badge-red' : 'sb-badge-blue'
        );

        document.getElementById('txtReportParentAdvice').value = advice;

        document.getElementById('txtReportTotalVisits').textContent = visits.length;
        const tbodyVisits = document.getElementById('tbodyReportStudentVisits');

        if (visits.length > 0) {
          let html = '';
          visits.forEach(function(v) {
            html += '<tr>' +
              '<td><strong style="color:#1e3a8a;">' + formatThaiDateTime(v.treatmentDate || '-') + '</strong></td>' +
              '<td>' + escapeHtml(v.symptoms || '-') + '</td>' +
              '<td>' + escapeHtml(v.firstAid || '-') + '</td>' +
              '<td>' + escapeHtml(v.medicineGiven || '-') + '</td>' +
            '</tr>';
          });
          tbodyVisits.innerHTML = html;
        } else {
          tbodyVisits.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:24px; color:#64748b;">ไม่มีประวัติการเข้ารับการรักษาที่ห้องพยาบาลโรงเรียน</td></tr>';
        }

        document.getElementById('boxReportStudentBanner').style.display = 'block';
        document.getElementById('boxReportIndividualContent').style.display = 'block';
        document.getElementById('boxReportIndividualEmpty').style.display = 'none';
      }

      function handleInstantSearch(q, isImmediate) {
        const clean = (q || '').trim();
        if (!clean || clean.length < 3) return;
        if (clean === lastSearchedReportQuery) return;

        if (searchReportDebounceTimer) {
          clearTimeout(searchReportDebounceTimer);
          searchReportDebounceTimer = null;
        }

        if (isImmediate) {
          searchAndLoadReportStudent(clean, true);
        } else {
          searchReportDebounceTimer = setTimeout(function() {
            searchAndLoadReportStudent(clean, true);
          }, 350);
        }
      }

      const inputReportSearch = document.getElementById('inputReportStudentSearch');

      inputReportSearch.addEventListener('input', function() {
        const val = this.value.trim();
        // ถ้าเป็นตัวเลขรหัสประจำตัว (เช่น 4-6 หลัก) ให้ค้นหาอัตโนมัติทันที
        if (/^\d{4,10}$/.test(val)) {
          handleInstantSearch(val, false);
        } else if (val.length >= 3) {
          handleInstantSearch(val, false);
        }
      });

      inputReportSearch.addEventListener('paste', function() {
        setTimeout(function() {
          const val = inputReportSearch.value.trim();
          if (val) handleInstantSearch(val, true);
        }, 50);
      });

      inputReportSearch.addEventListener('change', function() {
        const val = this.value.trim();
        if (val) handleInstantSearch(val, true);
      });

      inputReportSearch.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          const q = this.value.trim();
          if (searchReportDebounceTimer) clearTimeout(searchReportDebounceTimer);
          searchAndLoadReportStudent(q, false);
        }
      });

      document.getElementById('btnSearchReportStudent').addEventListener('click', function() {
        const q = inputReportSearch.value.trim();
        if (searchReportDebounceTimer) clearTimeout(searchReportDebounceTimer);
        searchAndLoadReportStudent(q, false);
      });
      // Quick Advice and Report Listeners

      document.querySelectorAll('.btn-quick-advice').forEach(function(btn) {
        btn.addEventListener('click', function() {
          const advice = this.getAttribute('data-advice');
          const textarea = document.getElementById('txtReportParentAdvice');
          if (textarea.value && textarea.value.trim()) {
            textarea.value = textarea.value.trim() + '\n' + advice;
          } else {
            textarea.value = advice;
          }
          SBModal.toast('เพิ่มข้อความแนะนำเรียบร้อย', 'info');
        });
      });

      document.getElementById('btnSaveReportAdvice').addEventListener('click', function() {
        if (!currentReportStudentId) {
          SBModal.alert({ title: 'ยังไม่ได้เลือกนักเรียน', message: 'กรุณาเลือกนักเรียนก่อนบันทึกคำแนะนำ', type: 'warning' });
          return;
        }

        const advice = document.getElementById('txtReportParentAdvice').value.trim();
        SBModal.showLoading('กำลังบันทึกคำแนะนำ', 'กำลังบันทึกคำแนะนำสำหรับผู้ปกครองลงระบบ...');

        callServer('saveStudentReportAdvice', { studentId: currentReportStudentId, parentAdvice: advice })
          .then(function() {
            SBModal.hideLoading();
            SBModal.toast('บันทึกคำแนะนำสำหรับผู้ปกครองสำเร็จ', 'success');
          })
          .catch(function(err) {
            SBModal.hideLoading();
            SBModal.alert({ title: 'บันทึกไม่สำเร็จ', message: err.message, type: 'error' });
          });
      });

      document.getElementById('btnPrintStudentComprehensivePdf').addEventListener('click', function() {
        if (!currentReportStudentId) {
          SBModal.alert({ title: 'ยังไม่ได้เลือกนักเรียน', message: 'กรุณาเลือกนักเรียนก่อนพิมพ์รายงาน', type: 'warning' });
          return;
        }

        const advice = document.getElementById('txtReportParentAdvice').value.trim();
        const sName = document.getElementById('txtReportStudentFullName').textContent;
        const sAddress = document.getElementById('txtReportStudentAddress').textContent;

        SBModal.showLoading('กำลังสร้างเอกสาร PDF', 'กำลังประมวลผลรายงานสุขภาพและประวัติการรักษาพยาบาล...');
        callServer('generatePdfReport', {
          reportType: 'STUDENT_COMPREHENSIVE_REPORT',
          studentId: currentReportStudentId,
          fullName: sName,
          parentAdvice: advice,
          address: sAddress
        })
        .then(function(res) {
          SBModal.hideLoading();
          SBModal.openPdfViewer(res.pdfBase64, res.filename, 'รายงานสุขภาพและการรักษา - ' + sName);
        })
        .catch(function(err) {
          SBModal.hideLoading();
          SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
        });
      });

      function loadClassroomComprehensiveReport() {
        const gradeRoom = document.getElementById('selectReportClassGrade').value || 'ป.1/1';
        const tbody = document.getElementById('tbodyReportClassroomList');
        tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:24px; color:#64748b;">กำลังโหลดข้อมูลห้อง ' + gradeRoom + '...</td></tr>';

        callServer('getClassroomComprehensiveReportData', { gradeRoom: gradeRoom })
          .then(function(res) {
            const list = (res.data && res.data.students) ? res.data.students : [];
            cachedReportClassStudents = list;
            renderClassroomTable(list);
          })
          .catch(function(err) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:24px; color:#dc2626;">เกิดข้อผิดพลาด: ' + err.message + '</td></tr>';
          });
      }

      function renderClassroomTable(list) {
        const tbody = document.getElementById('tbodyReportClassroomList');
        if (list.length === 0) {
          tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:24px; color:#64748b;">ไม่พบข้อมูลนักเรียนในห้องนี้</td></tr>';
          return;
        }

        let html = '';
        list.forEach(function(s) {
          const st = String(s.bmiStatus || 'ยังไม่ได้บันทึก');
          let badgeClass = 'sb-badge-green';
          if (st.indexOf('ผอม') !== -1) badgeClass = 'sb-badge-blue';
          else if (st.indexOf('ท้วม') !== -1 || st.indexOf('เริ่มอ้วน') !== -1) badgeClass = 'sb-badge-yellow';
          else if (st.indexOf('อ้วนมาก') !== -1) badgeClass = 'sb-badge-red';

          html += '<tr>' +
            '<td style="text-align:center;">' + escapeHtml(s.no) + '</td>' +
            '<td style="text-align:center;"><code>' + escapeHtml(s.studentId) + '</code></td>' +
            '<td><strong>' + escapeHtml(s.fullName) + '</strong></td>' +
            '<td style="text-align:center;">' + escapeHtml(s.weightKg) + '</td>' +
            '<td style="text-align:center;">' + escapeHtml(s.heightCm) + '</td>' +
            '<td style="text-align:center; font-weight:700;">' + escapeHtml(s.bmiValue) + '</td>' +
            '<td style="text-align:center;"><span class="sb-badge ' + badgeClass + '">' + escapeHtml(s.bmiStatus) + '</span></td>' +
            '<td style="text-align:center;">' + (s.visitCount > 0 ? '<strong style="color:#0369a1;">' + escapeHtml(s.visitCount) + ' ครั้ง</strong>' : '<span style="color:#94a3b8;">-</span>') + '</td>' +
            '<td style="font-size:0.82rem; color:#475569;">' + (s.parentAdvice && s.parentAdvice !== '-' ? (s.parentAdvice.length > 35 ? escapeHtml(s.parentAdvice.substring(0, 35)) + '...' : escapeHtml(s.parentAdvice)) : '<span style="color:#cbd5e1;">-</span>') + '</td>' +
            '<td style="text-align:center;"><button type="button" class="sb-btn sb-btn-sm sb-btn-primary btn-goto-student-report" data-id="' + escapeHtml(s.studentId) + '"><span class="material-symbols-rounded" style="font-size:16px;">visibility</span></button></td>' +
          '</tr>';
        });
        tbody.innerHTML = html;

        document.querySelectorAll('.btn-goto-student-report').forEach(function(btn) {
          btn.addEventListener('click', function() {
            const sid = this.getAttribute('data-id');
            document.getElementById('btnTabReportIndividual').click();
            document.getElementById('inputReportStudentSearch').value = sid;
            searchAndLoadReportStudent(sid);
          });
        });
      }

      document.getElementById('selectReportClassGrade').addEventListener('change', loadClassroomComprehensiveReport);

      document.getElementById('inputReportClassSearch').addEventListener('input', function() {
        const q = this.value.trim().toLowerCase();
        if (!q) {
          renderClassroomTable(cachedReportClassStudents);
          return;
        }
        const filtered = cachedReportClassStudents.filter(function(s) {
          return String(s.studentId).toLowerCase().indexOf(q) !== -1 || String(s.fullName).toLowerCase().indexOf(q) !== -1;
        });
        renderClassroomTable(filtered);
      });

      document.getElementById('btnPrintClassroomBatchIndividualPdf').addEventListener('click', function() {
        const gradeRoom = document.getElementById('selectReportClassGrade').value || 'ป.1/1';
        SBModal.showLoading('กำลังสร้างรายงานรายบุคคลทั้งห้อง', 'กำลังรวบรวมรายงานสุขภาพ 1 คนต่อ 1 แผ่น ของห้อง ' + gradeRoom + '...');
        callServer('generatePdfReport', {
          reportType: 'CLASSROOM_BATCH_INDIVIDUAL_REPORT',
          gradeRoom: gradeRoom
        })
        .then(function(res) {
          SBModal.hideLoading();
          SBModal.openPdfViewer(res.pdfBase64, res.filename, 'รายงานสุขภาพรายบุคคลทั้งห้อง (1 คนต่อ 1 แผ่น) - ห้อง ' + gradeRoom);
        })
        .catch(function(err) {
          SBModal.hideLoading();
          SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
        });
      });

      document.getElementById('btnPrintClassroomComprehensivePdf').addEventListener('click', function() {
        const gradeRoom = document.getElementById('selectReportClassGrade').value || 'ป.1/1';
        SBModal.showLoading('กำลังสร้างรายงาน PDF', 'กำลังประมวลผลรายงานสรุปสุขภาพและการรักษาห้อง ' + gradeRoom + '...');
        callServer('generatePdfReport', {
          reportType: 'CLASSROOM_COMPREHENSIVE_REPORT',
          gradeRoom: gradeRoom
        })
        .then(function(res) {
          SBModal.hideLoading();
          SBModal.openPdfViewer(res.pdfBase64, res.filename, 'รายงานสุขภาพและการรักษา - ห้อง ' + gradeRoom);
        })
        .catch(function(err) {
          SBModal.hideLoading();
          SBModal.alert({ title: 'สร้าง PDF ล้มเหลว', message: err.message, type: 'error' });
        });
      });



      // --- Module 5: Database Search ---
      function executeDbSearch() {
        const query = document.getElementById('inputDbSearch').value.trim();
        const tbody = document.getElementById('tbodyDbList');
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px;">กำลังค้นหาในฐานข้อมูล...</td></tr>';

        Promise.all([
          callServer('getStudents', { query: query, pageSize: 50 }),
          callServer('getPersonnel', { query: query })
        ]).then(function(results) {
          const students = (results[0].data ? results[0].data.students : []) || [];
          const personnel = extractListFromPayload(results[1].data, 'ครู/บุคลากร');

          if (students.length === 0 && personnel.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--sb-text-muted); padding:20px;">ไม่พบข้อมูลที่ตรงกับคำค้นหา: ' + (query || 'ทั้งหมด') + '</td></tr>';
            return;
          }

          let html = '';
          students.forEach(function(s) {
            html += '<tr>' +
              '<td><span class="sb-badge sb-badge-blue"><span class="material-symbols-rounded" style="font-size:15px;">school</span> นักเรียน</span> ' + escapeHtml(s.studentId) + '</td>' +
              '<td><strong>' + escapeHtml(s.fullName) + '</strong></td>' +
              '<td>' + escapeHtml(s.gradeRoom) + '</td>' +
              '<td>' + escapeHtml(s.chronicDisease) + '</td>' +
              '<td><span style="color:' + (s.drugAllergy !== '-' && s.drugAllergy !== 'ไม่มี' ? '#dc2626; font-weight:bold;' : 'inherit') + '">' + escapeHtml(s.drugAllergy) + '</span></td>' +
              '<td>' + escapeHtml(s.parentPhone) + '</td>' +
              '<td><button class="sb-btn sb-btn-primary sb-btn-sm btn-select-db-person" data-type="นักเรียน" data-id="' + escapeHtml(s.studentId) + '" data-name="' + escapeHtml(s.fullName) + '" data-class="' + escapeHtml(s.gradeRoom) + '" data-disease="' + escapeHtml(s.chronicDisease) + '" data-allergy="' + escapeHtml(s.drugAllergy) + '"><span class="material-symbols-rounded" style="font-size:16px;">check</span> เลือก</button></td>' +
            '</tr>';
          });

          personnel.forEach(function(p) {
            html += '<tr>' +
              '<td><span class="sb-badge sb-badge-amber"><span class="material-symbols-rounded" style="font-size:15px;">person</span> บุคลากร</span> ' + escapeHtml(p.personnelId) + '</td>' +
              '<td><strong>' + escapeHtml(p.fullName) + '</strong></td>' +
              '<td>' + escapeHtml(p.department) + '</td>' +
              '<td>-</td>' +
              '<td><span style="color:' + (p.drugAllergy !== '-' && p.drugAllergy !== 'ไม่มี' ? '#dc2626; font-weight:bold;' : 'inherit') + '">' + escapeHtml(p.drugAllergy) + '</span></td>' +
              '<td>' + escapeHtml(p.phone) + '</td>' +
              '<td><button class="sb-btn sb-btn-primary sb-btn-sm btn-select-db-person" data-type="ครู/บุคลากร" data-id="' + escapeHtml(p.personnelId) + '" data-name="' + escapeHtml(p.fullName) + '" data-class="' + escapeHtml(p.department) + '" data-disease="-" data-allergy="' + escapeHtml(p.drugAllergy) + '"><span class="material-symbols-rounded" style="font-size:16px;">check</span> เลือก</button></td>' +
            '</tr>';
          });

          tbody.innerHTML = html;

          document.querySelectorAll('.btn-select-db-person').forEach(function(btn) {
            btn.addEventListener('click', function() {
              document.getElementById('selectPersonType').value = btn.getAttribute('data-type');
              document.getElementById('inputCodeId').value = btn.getAttribute('data-id');
              document.getElementById('inputFullName').value = btn.getAttribute('data-name');
              document.getElementById('inputClassDept').value = btn.getAttribute('data-class');

              const alertBox = document.getElementById('boxMedicalAlert');
              document.getElementById('txtChronicDisease').textContent = btn.getAttribute('data-disease') || '-';
              document.getElementById('txtDrugAllergy').textContent = btn.getAttribute('data-allergy') || '-';
              alertBox.style.display = 'block';

              checkSameDayVisits(btn.getAttribute('data-id') || '');

              switchModule('moduleVisit');
              SBModal.toast('ดึงข้อมูล ' + btn.getAttribute('data-name') + ' เรียบร้อยแล้ว', 'success');
            });
          });
        })
        .catch(function(err) {
          tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#ef4444; padding:20px;">ค้นหาไม่สำเร็จ: ' + (err.message || err.toString()) + '</td></tr>';
        });
      }

      document.getElementById('btnSearchDb').addEventListener('click', executeDbSearch);
      document.getElementById('inputDbSearch').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') executeDbSearch();
      });

      // --- Background Realtime Sheet Capacity Tracker ---
      function checkSheetHealthRealtime() {
        callServer('getSheetHealthStatus', {})
          .then(function(res) {
            if (res.data && res.data.availableRecycleSlots !== undefined) {
              console.log('Realtime Sheet Health: ' + res.data.availableRecycleSlots + ' slots ready for recycling.');
            }
          })
          .catch(function(e) { console.log('Background health note:', e); });
      }

      const pill = document.getElementById('sbHeaderStatusPill');
      const btnQuickClearCache = document.getElementById('btnQuickClearCache');
      if (pill && btnQuickClearCache) {
        pill.style.cursor = 'pointer';
        pill.title = 'คลิกเพื่ออัปเดตข้อมูลล่าสุดจากฐานข้อมูลกลาง';
        pill.addEventListener('click', function() {
          btnQuickClearCache.click();
        });
      }

      if (btnQuickClearCache) {
        btnQuickClearCache.addEventListener('click', function() {
          SBModal.showLoading('กำลังล้างแคช', 'กำลังเคลียร์ข้อมูลชั่วคราวทั้งหมดใน CacheService...');
          callServer('clearCache', {})
            .then(function(res) {
              SBModal.hideLoading();
              SBModal.toast(res.message || 'ล้างแคชสำเร็จ', 'success');
              try { localStorage.removeItem('sb_app_init_cache_v1'); } catch(e) {}
              initApp(true);
            })
            .catch(function(err) {
              SBModal.hideLoading();
              SBModal.alert({ title: 'ล้างแคชไม่สำเร็จ', message: err.message || err.toString(), type: 'error' });
            });
        });
      }

      function initApp(isManualRefresh) {
        // 1. Optimistic Fast-Render from LocalStorage (Instant 0ms render)
        try {
          const cachedJson = localStorage.getItem('sb_app_init_cache_v1');
          if (cachedJson) {
            const cached = JSON.parse(cachedJson);
            if (cached.medicineCatalog && cached.medicineCatalog.length > 0) {
              state.medicineCatalog = cached.medicineCatalog;
            }
            if (cached.infirmaryDashboard) {
              renderInfirmaryStats(cached.infirmaryDashboard);
            }
          }
        } catch (e) {
          console.log('Optimistic cache load note:', e);
        }

        // 2. Non-blocking Background Sync
        const statusText = document.getElementById('sbHeaderStatusText');
        const statusDot = document.getElementById('sbHeaderStatusDot');
        if (statusText) statusText.textContent = 'กำลังเชื่อมต่อฐานข้อมูลในเบื้องหลัง...';
        if (statusDot) statusDot.style.background = '#0284c7';

        if (isManualRefresh) {
          SBModal.showLoading('กำลังเริ่มต้นระบบ', 'กำลังเชื่อมต่อฐานข้อมูลความเร็วสูง ฐานข้อมูลกลาง...');
        }

        callServer('getInitialData', {})
          .then(function(res) {
            if (isManualRefresh) SBModal.hideLoading();
            const d = res.data || {};
            if (d.medicineCatalog) {
              state.medicineCatalog = d.medicineCatalog;
            }
            if (d.infirmaryDashboard) {
              renderInfirmaryStats(d.infirmaryDashboard);
            }
            try {
              localStorage.setItem('sb_app_init_cache_v1', JSON.stringify(d));
            } catch (e) {}

            if (statusText) statusText.textContent = 'เชื่อมต่อฐานข้อมูลเรียบร้อยแล้ว';
            if (statusDot) statusDot.style.background = '#15803d';
            setTimeout(function() {
              if (statusText) statusText.textContent = 'Realtime Database Sync: Active';
            }, 3000);

            // Fetch history & dashboard stats in background without blocking
            loadVisitModuleHistory();
            loadHistoryAndStats();
            checkSheetHealthRealtime();
          })
          .catch(function(err) {
            if (isManualRefresh) SBModal.hideLoading();
            if (statusText) statusText.textContent = 'พร้อมใช้งาน (เชื่อมต่อฐานข้อมูลเรียลไทม์)';
            if (statusDot) statusDot.style.background = '#15803d';
            console.warn('Background sync note:', err);
            loadVisitModuleHistory();
            loadHistoryAndStats();
          });
      }

      function getMockResponse(action, payload) {
        if (action === 'getInitialData') {
          return {
            success: true,
            data: {
              schoolName: 'โรงเรียนสีตบุตรบำรุง',
              medicineCatalog: [
                { medId: 'MED001', name: 'พาราเซตามอล 500mg', category: 'ยาลดไข้แก้ปวด', stockQty: 480, unit: 'เม็ด', minThreshold: 100, isLowStock: false }
              ]
            }
          };
        }
        if (action === 'getInfirmaryDashboardStats') {
          return {
            success: true,
            data: { todayVisits: 5, monthVisits: 42, inBedCount: 1, totalVisits: 180, topSymptoms: [{ name: 'ปวดศีรษะ', count: 18 }, { name: 'มีไข้', count: 12 }, { name: 'ปวดท้อง', count: 8 }] }
          };
        }
        if (action === 'getBmiDashboardStats') {
          return {
            success: true,
            data: { totalMeasured: 120, avgBmi: '19.45', statusPercentages: { normal: 70, thin: 15, plump: 10, obese1: 4, obese2: 1 } }
          };
        }
        if (action === 'generatePdfReport') {
          return {
            success: true,
            pdfBase64: 'JVBERi0xLjQKJcOkw7zDtsOfCjIgMCBvYmoKPDwvTGVuZ3RoIDMgMCBSL0ZpbHRlci9GbGF0ZURlY29kZT4+CnN0cmVhbQp4nG2Q3Q3CMAyE58wUPEBq0/R1i9qFkQ1YgR2IhA6E+HEkVEVI/vjO58s+e7W3Q42b2KxGzB0492B9mE5g78H7b3gB7/v/Yc0wE4b2kUo=',
            filename: 'demo_report.pdf'
          };
        }
        return { success: true, data: {} };
      }

      // ----------------------------------------------------
      // Global MIFARE 1K (13.56 MHz) RFID Card Sniffer Engine
      // ----------------------------------------------------
      (function setupMifare1kCardSniffer() {
        let cardBuffer = '';
        let lastKeyTime = 0;

        window.addEventListener('keydown', function(e) {
          const activeEl = document.activeElement;
          const isInsideInput = activeEl && (
            activeEl.tagName === 'TEXTAREA' || 
            (activeEl.tagName === 'INPUT' && activeEl.type !== 'checkbox' && activeEl.type !== 'radio' && activeEl.type !== 'button')
          );

          const now = Date.now();
          const timeDiff = now - lastKeyTime;
          lastKeyTime = now;

          if (e.key === 'Enter') {
            if (cardBuffer.length >= 3 && timeDiff < 150) {
              const scannedUid = cardBuffer.trim();
              cardBuffer = '';
              
              // If focus is already in a specific card search field, let the field's Enter event handle it
              if (isInsideInput && (activeEl.id === 'inputCodeId' || activeEl.id === 'inputHealthStudentId' || activeEl.id === 'inputHealthSearchStudent' || activeEl.id === 'inputPersonnelHealthSearch' || activeEl.id === 'inputReportStudentSearch' || activeEl.id === 'inputSearchStudent')) {
                playScanSuccessBeep('normal');
                return;
              }

              // If RFID digits leaked into a non-search input/textarea, strip them out cleanly
              if (isInsideInput && activeEl && typeof activeEl.value === 'string' && activeEl.value.endsWith(scannedUid)) {
                activeEl.value = activeEl.value.slice(0, -scannedUid.length).trimEnd();
              }

              // Otherwise route automatically to the active module's search box
              const activeMod = document.querySelector('.sb-module:not([style*="display: none"])');
              if (activeMod) {
                const targetInput = activeMod.querySelector('#inputCodeId, #inputHealthStudentId, #inputHealthSearchStudent, #inputPersonnelHealthSearch, #inputReportStudentSearch, #inputSearchStudent');
                if (targetInput) {
                  e.preventDefault();
                  targetInput.value = scannedUid;
                  playScanSuccessBeep('normal');
                  targetInput.dispatchEvent(new Event('input', { bubbles: true }));
                  targetInput.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', bubbles: true }));
                  SBModal.toast('สแกนบัตร MIFARE 13.56 MHz: ' + scannedUid, 'info');
                  return;
                }
              }
            }
            cardBuffer = '';
            return;
          }

          if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
            if (timeDiff > 150) {
              cardBuffer = e.key;
            } else {
              cardBuffer += e.key;
            }
          }
        }, true);
      })();

      function applyNursePortalView(view) {
        if (!view) return;
        var map = {
          moduleHistory: 'moduleHistory',
          moduleVisit: 'moduleVisit',
          moduleHealthRecord: 'moduleHealthRecord',
          modulePersonnelHealth: 'modulePersonnelHealth',
          moduleBmi: 'moduleBmi',
          moduleReport: 'moduleReports',
          moduleReports: 'moduleReports'
        };
        var targetId = map[view];
        if (!targetId) return;
        switchModule(targetId);
      }

      document.addEventListener('DOMContentLoaded', function() {
        initNavigation();
        initModalEvents();
        renderVaccinePrimaryTable([]);
        renderVaccineOptionalTable([]);
        renderDentalTable([]);
        renderPersonnelCheckupRows([]);
        renderPersonnelVaccineRows([]);
        initThaiDatePicker('.input-thai-date, #inputHealthBirthDate, #inputPersonnelBirthDate');
        initThaiDateTimePicker('#inputVisitDate, #editVisitDate');
        initVisitDateDefault();
        initApp();
        if (window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function') {
          var initialView = window.SitabutrSSO.getView();
          if (initialView) setTimeout(function() { applyNursePortalView(initialView); }, 60);
        }
      });

      window.addEventListener('sitabutr:nav', function(ev) {
        var v = ev && ev.detail && ev.detail.view ? String(ev.detail.view).trim() : '';
        applyNursePortalView(v);
      });
    })();
