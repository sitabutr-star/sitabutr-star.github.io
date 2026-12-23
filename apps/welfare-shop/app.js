/**
 * @fileoverview Frontend Client Controller - Shop Selection Icon Grid Preceding POS Card Scan
 * @author Senior ระบบฐานข้อมูลกลาง Architect
 */

const AppState = {
  activeTab: 'dashboard',
  shops: [],
  activeShop: null, // null until selected in Step 1
  posStep: 2, // 2: Waiting for Card Scan | 3: Checkout / Items
  numpadValue: '0',
  cart: [],
  currentCard: null,
  products: [],
  reports: [],
  recentTransactions: [],
  lowStockItems: [],
  stockFilter: 'ALL',
  stockSearch: '',
  modalShopHasStock: false,
  pendingImportQrModal: false,
  stats: {
    totalShops: 0,
    totalProducts: 0,
    totalStudents: 0,
    totalSales: 0,
    totalTransactions: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    warningStockCount: 0
  }
};

// Application Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadInitialData();
  setupCardReaderListener();
  initWebNfcIfAvailable();
  startRealtimeBackgroundSync();
  const initialView = window.SitabutrSSO && typeof window.SitabutrSSO.getView === 'function' ? window.SitabutrSSO.getView() : '';
  if (initialView) {
    if (initialView === 'import-qr') {
      if (AppState.shops && AppState.shops.length > 0) {
        if (typeof openImportQrModal === 'function') openImportQrModal();
      } else {
        AppState.pendingImportQrModal = true;
      }
    } else {
      switchNav(initialView);
    }
  }
});

window.addEventListener('sitabutr:nav', function(e) {
  const v = e && e.detail && e.detail.view;
  if (!v) return;
  if (v === 'import-qr') {
    if (typeof openImportQrModal === 'function') openImportQrModal();
  } else {
    if (typeof closeModal === 'function') closeModal('modal-import-qr');
    switchNav(v);
  }
});

/**
 * ดึงข้อมูลเริ่มต้นทั้งหมด
 */
function loadInitialData() {
  if (typeof google === 'undefined' || !google.script) {
    setupMockData();
    return;
  }

  // 1. ดึง Dashboard และ Realtime Activity
  fetchRealtimeDashboard();

  // 2. ดึงรายชื่อร้านค้า
  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success && res.data.length > 0) {
        AppState.shops = res.data.map(s => ({ ...s, shopId: s.shopId || s.id || '', category: s.category || 'ทั่วไป', name: s.name || '' }));
        if (AppState.activeTab === 'pos' && !AppState.activeShop) {
          renderPosShopSelectionGrid();
        }
        if (AppState.activeTab === 'shops') renderShopsTable();
        populateReportsShopFilter();
        populateImportQrShopDropdown();
        if (AppState.pendingImportQrModal) {
          AppState.pendingImportQrModal = false;
          if (typeof openImportQrModal === 'function') openImportQrModal();
        }
      }
    })
    .withFailureHandler(err => {
      console.error('loadInitialData — apiGetShops failed:', err);
      showToast('ไม่สามารถโหลดข้อมูลร้านค้าได้ กรุณารีเฟรชหน้า', 'danger');
    })
    .apiGetShops();
}

/**
 * ดึงข้อมูล Dashboard & Real-Time Stream จากเบื้องหลัง
 */
let isSyncingDashboard = false;
function fetchRealtimeDashboard() {
  if (isSyncingDashboard || typeof google === 'undefined' || !google.script) return;

  isSyncingDashboard = true;
  google.script.run
    .withSuccessHandler(res => {
      isSyncingDashboard = false;
      if (res && res.success) {
        AppState.stats = res.data.stats;
        AppState.recentTransactions = res.data.recentTransactions || [];
        AppState.lowStockItems = res.data.lowStockItems || [];
        updateDashboardStatsUI();
        renderDashboardLowStockAlert();
        renderRecentTransactionsTable();
        if (AppState.activeTab === 'pos' && !AppState.activeShop) {
          renderPosShopSelectionGrid();
        }
      }
    })
    .withFailureHandler(() => {
      isSyncingDashboard = false;
    })
    .apiGetDashboardRealtime();
}

/**
 * ซิงค์ข้อมูลร้านค้าแบบ Real-Time เงียบๆ ในเบื้องหลัง
 */
let isSyncingShops = false;
function syncShopsSilently() {
  if (isSyncingShops || typeof google === 'undefined' || !google.script) return;
  const isModalOpen = document.getElementById('modal-add-shop') && document.getElementById('modal-add-shop').style.display === 'flex';
  if (isModalOpen) return;

  isSyncingShops = true;
  google.script.run
    .withSuccessHandler(res => {
      isSyncingShops = false;
      if (res && res.success && Array.isArray(res.data)) {
        const oldSig = JSON.stringify(AppState.shops.map(s => `${s.shopId}-${s.name}-${s.hasStock}-${s.qrCodeUrl || ''}`));
        const newSig = JSON.stringify(res.data.map(s => `${s.shopId}-${s.name}-${s.hasStock}-${s.qrCodeUrl || ''}`));
        if (oldSig !== newSig) {
          AppState.shops = res.data.map(s => ({ ...s, shopId: s.shopId || s.id || '', category: s.category || 'ทั่วไป', name: s.name || '' }));
          if (AppState.activeTab === 'pos' && !AppState.activeShop) {
            renderPosShopSelectionGrid();
          } else if (AppState.activeTab === 'shops') {
            renderShopsTable();
          }
          populateReportsShopFilter();
          populateImportQrShopDropdown();
        }
      }
    })
    .withFailureHandler(() => { isSyncingShops = false; })
    .apiGetShops();
}

/**
 * ซิงค์ข้อมูลสต็อกสินค้าแบบ Real-Time ในเบื้องหลัง
 */
let isSyncingProducts = false;
function syncProductsStockSilently() {
  if (isSyncingProducts || !AppState.activeShop || typeof google === 'undefined' || !google.script) return;
  isSyncingProducts = true;
  google.script.run
    .withSuccessHandler(res => {
      isSyncingProducts = false;
      if (res && res.success && Array.isArray(res.data)) {
        const oldSig = JSON.stringify(AppState.products.map(p => `${p.sku}-${p.stock}-${p.price}`));
        const newSig = JSON.stringify(res.data.map(p => `${p.sku}-${p.stock}-${p.price}`));
        if (oldSig !== newSig) {
          AppState.products = res.data;
          renderProductGrid();
        }
      }
    })
    .withFailureHandler(() => { isSyncingProducts = false; })
    .apiGetProducts(AppState.activeShop.shopId);
}

/**
 * ระบบ Real-Time Background Synchronization Engine (ทำงานต่อเนื่องทุก 3.5 วินาที)
 */
let _realtimeSyncIntervalId = null;
function startRealtimeBackgroundSync() {
  // ป้องกัน duplicate interval (memory leak fix #5)
  if (_realtimeSyncIntervalId !== null) {
    clearInterval(_realtimeSyncIntervalId);
    _realtimeSyncIntervalId = null;
  }
  _realtimeSyncIntervalId = setInterval(() => {
    if (document.hidden) return;
    // ซิงค์ Dashboard & Low Stock Alert Real-Time ต่อเนื่องทุกหน้า
    fetchRealtimeDashboard();

    if (AppState.activeTab === 'pos') {
      if (!AppState.activeShop) {
        syncShopsSilently();
      } else if (AppState.activeShop.hasStock && AppState.posStep === 3) {
        syncProductsStockSilently();
      }
    } else if (AppState.activeTab === 'shops') {
      syncShopsSilently();
    }
  }, 3500);
}

/**
 * สลับแท็บเมนูหลัก — auto-close drawer บน mobile
 * @param {string} tab
 */
function switchNav(tab) {
  AppState.activeTab = tab;

  document.querySelectorAll('.app-scope .menu-item').forEach(el => el.classList.remove('active'));
  const activeMenu = document.querySelector(`.app-scope .menu-item[data-tab="${tab}"]`);
  if (activeMenu) activeMenu.classList.add('active');

  document.querySelectorAll('.app-scope .view-section').forEach(sec => sec.style.display = 'none');
  const targetView = document.getElementById(`view-${tab}`);
  if (targetView) targetView.style.display = 'block';

  // อัปเดต title บน Mobile Top Bar
  const tabTitles = {
    dashboard: 'แผงควบคุมหลัก',
    pos: 'จุดขาย POS / แตะบัตร',
    shops: 'จัดการร้านค้าในระบบ',
    qrimport: 'นำเข้า QR Code ร้านค้า',
    reports: 'รายงานยอดขาย & สต็อก'
  };
  const mobileTitle = document.getElementById('mobile-nav-title');
  if (mobileTitle) mobileTitle.textContent = tabTitles[tab] || 'ระบบร้านค้าสวัสดิการ';

  // Auto-close sidebar drawer บน mobile
  if (window.innerWidth < 768) {
    closeSidebar();
  }

  if (tab === 'dashboard') {
    fetchRealtimeDashboard();
  } else if (tab === 'pos') {
    if (!AppState.activeShop) {
      renderPosShopSelectionGrid();
    } else {
      resetPosToStep2();
    }
  } else if (tab === 'shops') {
    renderShopsTable();
  } else if (tab === 'reports') {
    loadAndRenderReports(false);
  }
}

/**
 * เปิด/ปิด Sidebar Drawer (Mobile Only)
 */
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar-drawer');
  const overlay = document.getElementById('sidebar-overlay');
  if (!sidebar) return;
  const isOpen = sidebar.classList.contains('sidebar-open');
  if (isOpen) {
    closeSidebar();
  } else {
    sidebar.classList.add('sidebar-open');
    if (overlay) overlay.classList.add('active');
    document.body.style.overflow = 'hidden'; // ป้องกัน scroll ผ่าน overlay
  }
}

/**
 * ปิด Sidebar Drawer
 */
function closeSidebar() {
  const sidebar = document.getElementById('sidebar-drawer');
  const overlay = document.getElementById('sidebar-overlay');
  if (sidebar) sidebar.classList.remove('sidebar-open');
  if (overlay) overlay.classList.remove('active');
  document.body.style.overflow = '';
}


/**
 * แสดงผลการ์ดแจ้งเตือนสินค้าใกล้หมดสต็อก / หมดสต็อก บน Dashboard
 */
function renderDashboardLowStockAlert() {
  const card = document.getElementById('dashboard-low-stock-card');
  const artEl = document.getElementById('low-stock-card-art');
  const titleEl = document.getElementById('low-stock-card-title');
  const subEl = document.getElementById('low-stock-card-subtitle');
  const btnContainer = document.getElementById('low-stock-card-action-btn-container');
  const listEl = document.getElementById('dashboard-low-stock-items-list');
  if (!card || !listEl) return;

  const items = AppState.lowStockItems || [];
  if (items.length === 0) {
    card.className = 'low-stock-alert-card all-ok';
    card.style.display = 'block';
    
    if (artEl) {
      artEl.innerHTML = `
        <svg class="visual-art-svg" style="width: 38px; height: 38px;" viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="ok-shield-grad" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#34d399"/>
              <stop offset="60%" stop-color="#10b981"/>
              <stop offset="100%" stop-color="#047857"/>
            </linearGradient>
          </defs>
          <path d="M24 4L8 10v14c0 10.5 6.8 20.3 16 23 9.2-2.7 16-12.5 16-23V10L24 4z" fill="url(#ok-shield-grad)" filter="drop-shadow(0 4px 8px rgba(16,185,129,0.35))"/>
          <path d="M24 8L12 13v11c0 8.5 5.1 16.4 12 18.7 6.9-2.3 12-10.2 12-18.7V13L24 8z" fill="#ffffff" fill-opacity="0.15"/>
          <path d="M16 23.5l5.5 5.5 11-11" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
    }
    
    if (titleEl) {
      titleEl.innerHTML = `
        <span>สถานะสต็อกสินค้าทุกร้านค้าอยู่ในเกณฑ์ปกติ สมบูรณ์ 100%</span>
        <span style="font-size: 0.72rem; padding: 2px 8px; border-radius: var(--radius-pill); background: #10b981; color: #ffffff; font-weight: 700; letter-spacing: 0.5px;">ALL CLEAR</span>
      `;
    }
    if (subEl) {
      subEl.innerHTML = 'ไม่มีสินค้าใกล้หมดสต็อกในระบบ • ข้อมูลสต็อกอัปเดตแบบเรียลไทม์พร้อมบริการ';
    }

    if (btnContainer) {
      btnContainer.innerHTML = `
        <button class="btn-stock-dashboard-modern all-ok-btn" onclick="openLowStockSummaryModal()" title="ตรวจสอบรายงานสรุปสต็อกสินค้าทุกร้านค้า">
          <div class="stock-btn-icon-box">
            <svg class="visual-art-svg" style="width: 22px; height: 22px;" viewBox="0 0 32 32" fill="none">
              <defs>
                <linearGradient id="btn-ok-doc" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#ffffff"/>
                  <stop offset="100%" stop-color="#d1fae5"/>
                </linearGradient>
              </defs>
              <rect x="5" y="4" width="22" height="24" rx="4" fill="url(#btn-ok-doc)" stroke="#34d399" stroke-width="1.4"/>
              <rect x="9" y="2" width="14" height="4" rx="2" fill="#10b981"/>
              <line x1="9" y1="11" x2="19" y2="11" stroke="#059669" stroke-width="1.8" stroke-linecap="round"/>
              <line x1="9" y1="16" x2="23" y2="16" stroke="#34d399" stroke-width="1.6" stroke-linecap="round"/>
              <line x1="9" y1="21" x2="17" y2="21" stroke="#34d399" stroke-width="1.6" stroke-linecap="round"/>
              <circle cx="21" cy="21" r="3" fill="#10b981"/>
            </svg>
          </div>
          <div style="display: flex; flex-direction: column; text-align: left; line-height: 1.25;">
            <span style="font-size: 0.86rem; font-weight: 800; color: #065f46;">ดูรายงานสรุปสต็อกทั้งหมด</span>
            <span style="font-size: 0.72rem; font-weight: 600; color: #047857; opacity: 0.9;">เปิดพรีวิว & ส่งต่อฝ่ายจัดซื้อ</span>
          </div>
        </button>
      `;
    }

    listEl.innerHTML = '';
    listEl.style.display = 'none';
    return;
  }

  card.className = 'low-stock-alert-card';
  card.style.display = 'block';

  const outOfStockCount = items.filter(i => i.isOutOfStock).length;
  const warningCount = items.filter(i => !i.isOutOfStock).length;

  if (artEl) {
    artEl.innerHTML = `
      <svg class="visual-art-svg" style="width: 38px; height: 38px;" viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient id="alert-box-grad" x1="6" y1="8" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="60%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
          <linearGradient id="alert-glow-grad" x1="12" y1="6" x2="36" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ef4444"/>
            <stop offset="100%" stop-color="#b91c1c"/>
          </linearGradient>
        </defs>
        <path d="M24 6l16 9-16 9-16-9 16-9z" fill="#fde68a"/>
        <path d="M8 15l16 9v18l-16-9V15z" fill="url(#alert-box-grad)"/>
        <path d="M40 15l-16 9v18l16-9V15z" fill="#b45309"/>
        <circle cx="24" cy="28" r="8" fill="url(#alert-glow-grad)" filter="drop-shadow(0 2px 4px rgba(239,68,68,0.4))"/>
        <line x1="24" y1="24" x2="24" y2="28" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        <circle cx="24" cy="31.5" r="1" fill="#ffffff"/>
      </svg>
    `;
  }

  if (titleEl) {
    titleEl.innerHTML = `
      <span>แจ้งเตือนสต็อกสินค้า: พบสินค้าใกล้หมด / หมดสต็อก (${items.length} รายการ)</span>
      <span style="font-size: 0.72rem; padding: 2px 8px; border-radius: var(--radius-pill); background: #f59e0b; color: #ffffff; font-weight: 700;">ACTION NEEDED</span>
    `;
  }
  if (subEl) {
    subEl.innerHTML = `พบสินค้าหมดสต็อก <b style="color: #dc2626;">${outOfStockCount}</b> รายการ และใกล้หมด <b style="color: #d97706;">${warningCount}</b> รายการ (คำนวณตามสัดส่วนการนำเข้า)`;
  }

  if (btnContainer) {
    btnContainer.innerHTML = `
      <button class="btn-stock-dashboard-modern" onclick="openLowStockSummaryModal()" title="ตรวจสอบรายงานสรุปและจัดการสต็อก">
        <div class="stock-btn-icon-box">
          <svg class="visual-art-svg" style="width: 22px; height: 22px;" viewBox="0 0 32 32" fill="none">
            <defs>
              <linearGradient id="btn-warn-doc" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="100%" stop-color="#fef3c7"/>
              </linearGradient>
            </defs>
            <rect x="5" y="4" width="22" height="24" rx="4" fill="url(#btn-warn-doc)" stroke="#f59e0b" stroke-width="1.4"/>
            <rect x="9" y="2" width="14" height="4" rx="2" fill="#f59e0b"/>
            <line x1="9" y1="11" x2="19" y2="11" stroke="#b45309" stroke-width="1.8" stroke-linecap="round"/>
            <line x1="9" y1="16" x2="23" y2="16" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round"/>
            <circle cx="21" cy="21" r="3" fill="#ef4444"/>
          </svg>
        </div>
        <div style="display: flex; flex-direction: column; text-align: left; line-height: 1.25;">
          <span style="font-size: 0.86rem; font-weight: 800; color: #92400e;">ดูสรุป & จัดการสต็อกสินค้า</span>
          <span style="font-size: 0.72rem; font-weight: 600; color: #b45309; opacity: 0.9;">เปิดพรีวิว & ส่งต่อฝ่ายจัดซื้อ</span>
        </div>
      </button>
    `;
  }

  listEl.style.display = 'flex';
  listEl.innerHTML = items.map(it => `
    <div class="low-stock-chip ${it.isOutOfStock ? 'out-of-stock' : ''}" onclick="openManageStockModal('${it.shopId}')" title="คลิกเพื่อจัดการสต็อกร้าน ${it.shopName}">
      ${it.isOutOfStock 
        ? `<span class="badge-out-tag">หมดสต็อก</span>` 
        : `<span class="badge-low-tag">เหลือ ${it.stock}/${it.totalIntake} ${it.unit} (${it.remainingPercent}%)</span>`
      }
      <b style="color: var(--text-main); font-size: 0.85rem;">${it.name}</b>
      <span style="font-size: 0.75rem; color: var(--text-muted);">(${it.shopName})</span>
      <span style="font-size: 0.72rem; color: var(--primary-600); font-weight: 600;">เติมสต็อก </span>
    </div>
  `).join('');
}

/* ==========================================================================
   POS STEP 1: SHOP SELECTION ICON GRID (เมนูชื่อร้านค้าแบบ Icon Grid)
   ========================================================================== */

/**
 * สร้างไอคอน SVG ทางการตามหมวดหมู่หรือชื่อร้านค้า
 * @param {string} category
 * @param {string} name
 * @return {string} SVG HTML
 */
function getShopCategoryIconSvg(category, name) {
  const text = `${category} ${name}`.toLowerCase();
  
  if (text.includes('น้ำ') || text.includes('เครื่องดื่ม') || text.includes('ชานม') || text.includes('กาแฟ') || text.includes('นม') || text.includes('ชา') || text.includes('ปั่น') || text.includes('โซดา')) {
    // 3D Bubble Tea / Cold Drink Illustrated Artwork
    return `
      <svg class="visual-art-svg" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="drink-body" x1="16" y1="20" x2="48" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fb923c"/>
            <stop offset="60%" stop-color="#ea580c"/>
            <stop offset="100%" stop-color="#c2410c"/>
          </linearGradient>
          <linearGradient id="drink-milk" x1="16" y1="16" x2="48" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#fed7aa"/>
          </linearGradient>
          <linearGradient id="drink-straw" x1="32" y1="4" x2="46" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#e11d48"/>
          </linearGradient>
        </defs>
        <!-- Straw -->
        <path d="M42 4l-8 20" stroke="url(#drink-straw)" stroke-width="5" stroke-linecap="round"/>
        <!-- Cup Body -->
        <path d="M16 18l4 38a5 5 0 005 4.5h14a5 5 0 005-4.5l4-38H16z" fill="url(#drink-body)" filter="drop-shadow(0 4px 8px rgba(234,88,12,0.25))"/>
        <!-- Milk Foam Top -->
        <ellipse cx="32" cy="18" rx="16" ry="4.5" fill="url(#drink-milk)"/>
        <!-- Cup Lid Rim -->
        <ellipse cx="32" cy="16.5" rx="17.5" ry="3.5" fill="#ffffff" fill-opacity="0.9"/>
        <!-- Ice Cubes -->
        <rect x="23" y="24" width="7" height="7" rx="2" fill="#ffffff" fill-opacity="0.65"/>
        <rect x="33" y="28" width="7" height="7" rx="2" fill="#ffffff" fill-opacity="0.65"/>
        <!-- Boba Tapioca Pearls -->
        <circle cx="25" cy="52" r="3.2" fill="#1e1b4b"/>
        <circle cx="33" cy="54" r="3.2" fill="#1e1b4b"/>
        <circle cx="40" cy="51" r="3.2" fill="#1e1b4b"/>
        <circle cx="29" cy="46" r="3.2" fill="#1e1b4b"/>
        <circle cx="37" cy="45" r="3.2" fill="#1e1b4b"/>
        <!-- Specular Highlight -->
        <path d="M20 22l3 32" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.45"/>
      </svg>
    `;
  } else if (text.includes('ก๋วยเตี๋ยว') || text.includes('บะหมี่') || text.includes('ต้ม') || text.includes('เส้น') || text.includes('ราดหน้า') || text.includes('สุกี้') || text.includes('เกี๊ยว')) {
    // 3D Savory Noodle Soup Bowl Illustrated Artwork
    return `
      <svg class="visual-art-svg" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="noodle-bowl" x1="8" y1="28" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
          <linearGradient id="soup-broth" x1="12" y1="26" x2="52" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
          <linearGradient id="egg-yolk" x1="20" y1="25" x2="28" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#ea580c"/>
          </linearGradient>
        </defs>
        <!-- Steam Wisps -->
        <path d="M24 16c-2-3 2-6 0-9m8 9c-2-3 2-6 0-9m8 9c-2-3 2-6 0-9" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" stroke-opacity="0.75"/>
        <!-- Chopsticks -->
        <path d="M14 6l42 22M20 4l36 24" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Ceramic Bowl Exterior -->
        <path d="M10 28c0 16 10 26 22 26s22-10 22-26H10z" fill="url(#noodle-bowl)" filter="drop-shadow(0 6px 10px rgba(2,132,199,0.3))"/>
        <!-- Bowl Foot Base -->
        <path d="M24 53h16v3a2 2 0 01-2 2H26a2 2 0 01-2-2v-3z" fill="#0369a1"/>
        <!-- Savory Soup Broth -->
        <ellipse cx="32" cy="28" rx="22" ry="7" fill="url(#soup-broth)"/>
        <!-- Yellow Noodles Swirl -->
        <path d="M22 27c3-2 6 2 9 0s6-2 9 1" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
        <path d="M24 30c3-1 6 2 8 0s6-1 8 1" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Boiled Egg Halve -->
        <ellipse cx="25" cy="28" rx="5" ry="4" fill="#ffffff"/>
        <circle cx="25" cy="28" r="2.6" fill="url(#egg-yolk)"/>
        <!-- Green Scallions / Herbs -->
        <circle cx="39" cy="27" r="1.8" fill="#22c55e"/>
        <circle cx="35" cy="30" r="1.5" fill="#16a34a"/>
        <circle cx="42" cy="30" r="1.5" fill="#22c55e"/>
      </svg>
    `;
  } else if (text.includes('สหกรณ์') || text.includes('เครื่องเขียน') || text.includes('สมุด') || text.includes('อุปกรณ์') || text.includes('หนังสือ') || text.includes('ดินสอ') || text.includes('ปากกา')) {
    // 3D School Supplies & Stationery Backpack Illustrated Artwork
    return `
      <svg class="visual-art-svg" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="bag-main" x1="12" y1="14" x2="52" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#818cf8"/>
            <stop offset="100%" stop-color="#4338ca"/>
          </linearGradient>
          <linearGradient id="pocket-grad" x1="18" y1="36" x2="46" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#a5b4fc"/>
            <stop offset="100%" stop-color="#6366f1"/>
          </linearGradient>
          <linearGradient id="pen-grad" x1="40" y1="4" x2="52" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
        </defs>
        <!-- Pencil poking out -->
        <path d="M42 6l8 14-4 2-8-14 4-2z" fill="url(#pen-grad)"/>
        <path d="M42 6l-2-4 4 1-2 3z" fill="#f87171"/>
        <!-- Ruler poking out -->
        <rect x="18" y="8" width="8" height="20" rx="1.5" fill="#38bdf8" transform="rotate(-15 18 8)"/>
        <!-- Backpack Top Loop -->
        <path d="M26 14v-4a6 6 0 0112 0v4" stroke="#3730a3" stroke-width="3" stroke-linecap="round"/>
        <!-- Backpack Body -->
        <rect x="14" y="16" width="36" height="40" rx="10" fill="url(#bag-main)" filter="drop-shadow(0 6px 12px rgba(67,56,202,0.3))"/>
        <!-- Front Pocket -->
        <rect x="20" y="34" width="24" height="18" rx="6" fill="url(#pocket-grad)"/>
        <line x1="24" y1="38" x2="40" y2="38" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.8"/>
        <!-- School Crest Emblem Badge -->
        <circle cx="32" cy="25" r="4.5" fill="#fbbf24"/>
        <path d="M30 25l2 2 3-3" stroke="#78350f" stroke-width="1.2" stroke-linecap="round"/>
      </svg>
    `;
  } else if (text.includes('ข้าว') || text.includes('แกง') || text.includes('อาหาร') || text.includes('ตามสั่ง') || text.includes('ทอด') || text.includes('ผัด') || text.includes('สเต็ก') || text.includes('ไก่') || text.includes('หมู')) {
    // 3D Savory Chef Platter & Gourmet Meal Illustrated Artwork
    return `
      <svg class="visual-art-svg" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="plate-grad" x1="6" y1="20" x2="58" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#e2e8f0"/>
          </linearGradient>
          <linearGradient id="rice-dome" x1="18" y1="22" x2="38" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#f1f5f9"/>
          </linearGradient>
          <linearGradient id="curry-gravy" x1="32" y1="24" x2="50" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f97316"/>
            <stop offset="100%" stop-color="#c2410c"/>
          </linearGradient>
        </defs>
        <!-- Steam -->
        <path d="M28 12c-2-3 2-5 0-8m8 8c-2-3 2-5 0-8" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" stroke-opacity="0.75"/>
        <!-- Platter Rim -->
        <ellipse cx="32" cy="38" rx="26" ry="16" fill="url(#plate-grad)" filter="drop-shadow(0 6px 12px rgba(15,37,87,0.15))"/>
        <ellipse cx="32" cy="38" rx="22" ry="13" stroke="#cbd5e1" stroke-width="1.5" fill="#f8fafc"/>
        <!-- Steamed Rice Dome -->
        <ellipse cx="25" cy="38" rx="11" ry="8" fill="url(#rice-dome)"/>
        <!-- Rich Savory Curry / Dish Portion -->
        <path d="M32 32c4-3 10-2 13 2s1 8-4 10-10 1-12-3 1-7 3-9z" fill="url(#curry-gravy)"/>
        <!-- Sunny-Side Up Fried Egg -->
        <ellipse cx="25" cy="35" rx="5.5" ry="4" fill="#ffffff" filter="drop-shadow(0 2px 3px rgba(0,0,0,0.1))"/>
        <circle cx="25" cy="35" r="2.6" fill="#f59e0b"/>
        <!-- Garnish greens -->
        <circle cx="38" cy="36" r="1.5" fill="#22c55e"/>
        <circle cx="41" cy="40" r="1.5" fill="#16a34a"/>
        <!-- Cutlery Fork & Spoon on sides -->
        <path d="M7 26v22M57 26v22" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  } else if (text.includes('ขนม') || text.includes('เบเกอรี่') || text.includes('เค้ก') || text.includes('ไอศกรีม') || text.includes('ของหวาน') || text.includes('วาฟเฟิล') || text.includes('ขนมปัง')) {
    // 3D Delicious Strawberry Frosted Donut Illustrated Artwork
    return `
      <svg class="visual-art-svg" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="donut-dough" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
          <linearGradient id="donut-frost" x1="14" y1="14" x2="50" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f472b6"/>
            <stop offset="100%" stop-color="#db2777"/>
          </linearGradient>
        </defs>
        <!-- Dough Base -->
        <circle cx="32" cy="32" r="22" fill="url(#donut-dough)" filter="drop-shadow(0 6px 12px rgba(217,119,6,0.3))"/>
        <!-- Glazed Pink Frosting -->
        <path d="M32 12c11 0 19 8 19 19 0 3-1 4-2 3s-3-2-5 0-2 4-4 4-4-3-6-2-3 3-5 3-4-3-6-2-3 3-5 1c-3-3-5-1-5-7 0-11 9-19 19-19z" fill="url(#donut-frost)"/>
        <!-- Center Donut Hole -->
        <circle cx="32" cy="32" r="7.5" fill="#f8fafc"/>
        <ellipse cx="32" cy="32" rx="7.5" ry="5.5" fill="#d97706" fill-opacity="0.3"/>
        <!-- Colorful Sugar Sprinkles -->
        <rect x="22" y="20" width="4.5" height="1.8" rx="0.9" fill="#ffffff" transform="rotate(25 22 20)"/>
        <rect x="36" y="18" width="4.5" height="1.8" rx="0.9" fill="#60a5fa" transform="rotate(-30 36 18)"/>
        <rect x="42" y="28" width="4.5" height="1.8" rx="0.9" fill="#fde047" transform="rotate(45 42 28)"/>
        <rect x="20" y="36" width="4.5" height="1.8" rx="0.9" fill="#4ade80" transform="rotate(-40 20 36)"/>
        <rect x="38" y="38" width="4.5" height="1.8" rx="0.9" fill="#ffffff" transform="rotate(15 38 38)"/>
      </svg>
    `;
  } else {
    // 3D Modern Supermarket & Storefront Illustrated Artwork
    return `
      <svg class="visual-art-svg" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="gen-store-wall" x1="10" y1="18" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
          <linearGradient id="gen-awning" x1="6" y1="10" x2="58" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#34d399"/>
            <stop offset="100%" stop-color="#059669"/>
          </linearGradient>
        </defs>
        <!-- Store Building -->
        <rect x="10" y="24" width="44" height="34" rx="8" fill="url(#gen-store-wall)" filter="drop-shadow(0 6px 12px rgba(29,78,216,0.25))"/>
        <!-- Window Display -->
        <rect x="16" y="32" width="14" height="16" rx="3" fill="#ffffff" fill-opacity="0.95"/>
        <rect x="36" y="32" width="12" height="26" rx="3" fill="#0f2557"/>
        <!-- 3D Striped Awning -->
        <path d="M6 14l6-6h40l6 6v8a5 5 0 01-10 0 5 5 0 01-10 0 5 5 0 01-10 0 5 5 0 01-10 0 5 5 0 01-6-2V14z" fill="url(#gen-awning)"/>
        <path d="M16 8l-2 14M26 8l-2 14M36 8l-2 14M46 8l-2 14" stroke="#ffffff" stroke-width="2.5" stroke-opacity="0.65"/>
        <!-- Glowing Store Sign -->
        <circle cx="23" cy="40" r="3" fill="#fbbf24"/>
      </svg>
    `;
  }
}

/**
 * เรนเดอร์เมนูร้านค้าแบบ Icon Grid ในหน้าเลือกจุดคิดเงิน POS (ข้อที่ 1)
 */
function renderPosShopSelectionGrid() {
  const container = document.getElementById('pos-shop-cards-grid');
  const step1View = document.getElementById('pos-step1-shop-selection');
  const activeShopView = document.getElementById('pos-active-shop-view');

  if (step1View) step1View.style.display = 'block';
  if (activeShopView) activeShopView.style.display = 'none';

  if (!container) return;

  if (AppState.shops.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 50px 0;">
        ยังไม่มีร้านค้าในระบบ กรุณาเพิ่มร้านค้าเพื่อเริ่มต้นการขาย<br>
        <button class="btn btn-primary" style="margin-top: 14px;" onclick="openAddShopModal()">+ เพิ่มร้านค้าใหม่</button>
      </div>
    `;
    return;
  }

  container.innerHTML = AppState.shops.map(shop => {
    const iconSvg = getShopCategoryIconSvg(shop.category || '', shop.name || '');

    // คำนวณการแจ้งเตือนสต็อกสำหรับร้านค้าแบบที่ 2 เท่านั้น (มุมบนขวาของการ์ด)
    let lowStockBadgeHtml = '';
    if (shop.hasStock) {
      const shopLowStock = (AppState.lowStockItems || []).filter(i => i.shopId === shop.shopId);
      const outCount = shopLowStock.filter(i => i.isOutOfStock).length;
      const warnCount = shopLowStock.filter(i => !i.isOutOfStock).length;

      if (shopLowStock.length > 0) {
        const isOut = outCount > 0;
        const alertLabel = isOut 
          ? `หมดสต็อก ${outCount} รายการ` 
          : `ใกล้หมด ${warnCount} รายการ`;

        lowStockBadgeHtml = `
          <div class="shop-tile-low-stock-alert ${isOut ? 'alert-out' : 'alert-warn'}" 
               onclick="event.stopPropagation(); openManageStockModal('${shop.shopId}');" 
               title="พบสินค้าใกล้หมด/หมดสต็อก ${shopLowStock.length} รายการ (คลิกเพื่อจัดการสต็อกทันที)">
            <svg class="alert-pulse-svg" style="width: 12px; height: 12px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" fill="${isOut ? '#dc2626' : '#d97706'}"/>
              <line x1="12" y1="9" x2="12" y2="13" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
              <circle cx="12" cy="17" r="1.2" fill="#ffffff"/>
            </svg>
            <span style="font-size: 0.72rem; font-weight: 700; white-space: nowrap;">${alertLabel}</span>
          </div>
        `;
      }
    }

    return `
      <div class="shop-tile-wrapper">
        ${lowStockBadgeHtml}
        <div class="shop-icon-tile" onclick="selectShopAndStartPos('${shop.shopId}')">
          <div class="shop-tile-icon-box">
            ${iconSvg}
          </div>
          <div class="shop-tile-title">${shop.name}</div>
          <div class="shop-tile-sub">หมวดหมู่: ${shop.category || 'ทั่วไป'}</div>
          <span class="shop-tile-badge ${shop.hasStock ? 'stock' : 'general'}">
            ${shop.hasStock ? 'แบบที่ 2: ร้านค้า + สต็อก' : 'แบบที่ 1: คิดเงินตามยอด'}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * เมื่อคลิกเลือกการ์ดไอคอนร้านค้า -> เข้าสู่ข้อที่ 2 (ปรากฏตัวสแกนบัตร)
 * @param {string} shopId
 */
function selectShopAndStartPos(shopId) {
  const target = AppState.shops.find(s => s.shopId === shopId);
  if (!target) return;

  AppState.activeShop = target;

  // สลับหน้าจอจาก Shop Icon Grid (ข้อ 1) -> หน้าจอจุดขาย (ข้อ 2: สแกนบัตร)
  const step1View = document.getElementById('pos-step1-shop-selection');
  const activeShopView = document.getElementById('pos-active-shop-view');
  const nameEl = document.getElementById('pos-active-shop-name');
  const badgeEl = document.getElementById('pos-shop-badge');

  if (step1View) step1View.style.display = 'none';
  if (activeShopView) activeShopView.style.display = 'block';

  if (nameEl) nameEl.textContent = target.name;
  if (badgeEl) {
    if (target.hasStock) {
      badgeEl.className = 'tag-shop-type stock';
      badgeEl.textContent = 'แบบที่ 2: ร้านค้า + สต็อก';
    } else {
      badgeEl.className = 'tag-shop-type general';
      badgeEl.textContent = 'แบบที่ 1: ร้านค้าทั่วไป';
    }
  }

  // โหลดรายการสินค้าเตรียมไว้หากเป็นแบบที่ 2
  if (target.hasStock) {
    loadProductsForActiveShop();
  }

  // เข้าสู่ขั้นตอนที่ 2: สแกนบัตร พร้อมล็อค Cursor ทันที
  resetPosToStep2();
}

/**
 * ปุ่มสลับ/เปลี่ยนร้านค้า -> กลับสู่หน้าเมนู Icon Grid เลือกร้านค้า (ข้อ 1)
 */
function backToShopSelection() {
  AppState.activeShop = null;
  AppState.currentCard = null;
  AppState.numpadValue = '0';
  AppState.cart = [];
  renderPosShopSelectionGrid();
}

/**
 * เปิดจุดขาย POS สำหรับร้านค้าที่เลือกจากหน้าจัดการร้านค้า
 * @param {string} shopId
 */
function openPosForShop(shopId) {
  selectShopAndStartPos(shopId);
  switchNav('pos');
}

/**
 * ขั้นตอนที่ 4 -> กลับสู่ขั้นตอนที่ 2: รีเซ็ตหน้า POS เพื่อพร้อมสแกนบัตรคนต่อไป พร้อมล็อค Cursor ถาวร
 */
function resetPosToStep2() {
  AppState.posStep = 2;
  AppState.currentCard = null;
  AppState.numpadValue = '0';
  AppState.cart = [];

  const step2View = document.getElementById('pos-step2-view');
  const step3View = document.getElementById('pos-step3-view');
  const stepText = document.getElementById('pos-step-text');
  const cardInput = document.getElementById('mifare-card-input');

  if (step2View) step2View.style.display = 'block';
  if (step3View) step3View.style.display = 'none';
  if (stepText) stepText.textContent = 'พร้อมสแกนบัตร (ข้อ 2)';

  updateNumpadDisplay();
  renderCart();

  if (cardInput) {
    cardInput.value = '';
    setTimeout(() => {
      cardInput.focus();
    }, 100);
  }
}

/**
 * ล็อค Cursor ในช่องสแกนบัตรตลอดเวลา (Permanent Cursor Lock Mechanism)
 */
function lockCursorInScanInput() {
  if (AppState.activeTab !== 'pos' || !AppState.activeShop || AppState.posStep !== 2) return;

  // หากผู้ใช้กำลังพิมพ์ในช่อง Input อื่นใดๆ (เช่น ช่องค้นหา, ตัวเลข, สต็อก) ห้ามแย่ง Focus เด็ดขาด
  if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'SELECT')) {
    if (document.activeElement.id !== 'mifare-card-input') {
      return;
    }
  }

  // ตรวจสอบว่ามี Modal เปิดอยู่หรือไม่
  const isAnyModalOpen = Array.from(document.querySelectorAll('.app-scope .modal-backdrop'))
    .some(m => m.style.display === 'flex');
  if (isAnyModalOpen) return;

  const cardInput = document.getElementById('mifare-card-input');
  if (cardInput && document.activeElement !== cardInput) {
    cardInput.focus();
  }
}

/**
 * ยกเลิกบัตรปัจจุบัน และกลับสู่ขั้นตอนที่ 2
 */
function cancelCurrentCardAndResetToStep2() {
  resetPosToStep2();
}

/**
 * ขั้นตอนที่ 2: สแกนบัตร (Mifare 1K Listener & Permanent Focus Lock)
 */
function setupCardReaderListener() {
  const input = document.getElementById('mifare-card-input');
  if (!input) return;

  // 1. รับค่าจากเครื่องอ่าน USB RFID Reader (เมื่อส่ง Enter)
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const cardUid = input.value.trim();
      if (cardUid) {
        processCardScan(cardUid);
        input.value = '';
      }
    }
  });

  // 2. ล็อค Cursor ไว้ตลอดเวลา: หากหลุด Focus ให้ดึงกลับมา Focus ช่องนี้ทันที
  input.addEventListener('blur', () => {
    setTimeout(() => {
      lockCursorInScanInput();
    }, 80);
  });

  // 3. คลิกส่วนใดๆ ในหน้าจอ Step 2 ให้ดึง Cursor เข้าช่องสแกนเสมอ
  const step2Card = document.getElementById('pos-step2-view');
  if (step2Card) {
    step2Card.addEventListener('click', () => {
      lockCursorInScanInput();
    });
  }

  // 4. ตั้ง Interval ตรวจสอบ Focus เพื่อความแม่นยำ 100% (เก็บ ID ป้องกัน duplicate)
  if (window._cardFocusIntervalId) {
    clearInterval(window._cardFocusIntervalId);
  }
  window._cardFocusIntervalId = setInterval(() => {
    lockCursorInScanInput();
  }, 1000);
}

/**
 * รองรับ Web NFC
 */
async function initWebNfcIfAvailable() {
  if ('NDEFReader' in window) {
    try {
      const ndef = new NDEFReader();
      await ndef.scan();
      ndef.onreading = event => {
        const serialNumber = event.serialNumber;
        if (serialNumber) processCardScan(serialNumber);
      };
    } catch (e) {}
  }
}

/**
 * จำลองแตะบัตรทดสอบ
 */
function simulateCardTap() {
  const promptId = prompt('จำลองแตะบัตร: กรุณากรอก Card UID หรือ รหัสนักเรียน (เช่น 31492):', '31492');
  if (promptId) {
    processCardScan(promptId);
  }
}

/**
 * ตรวจสอบและดึงข้อมูลบัตร
 * @param {string} cardUid
 */
function processCardScan(cardUid) {
  if (!cardUid) return;

  if (typeof google === 'undefined' || !google.script) {
    setTimeout(() => {
      handleCardIdentified({
        type: 'STUDENT',
        id: '31492',
        cardUid: cardUid,
        name: 'เด็กชายตฤณภัทร สาระคุณ',
        balance: 150.00,
        classroom: 'เตรียมอนุบาล/1'
      });
    }, 150);
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success) {
        handleCardIdentified(res.data);
      } else {
        showToast('ไม่พบข้อมูลบัตรหรือผู้ใช้งานในระบบ: ' + cardUid, 'danger');
        const cardInput = document.getElementById('mifare-card-input');
        if (cardInput) { 
          cardInput.value = ''; 
          cardInput.focus(); 
        }
      }
    })
    .withFailureHandler(err => {
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'danger');
      lockCursorInScanInput();
    })
    .apiGetCardInfo(cardUid);
}

/**
 * ขั้นตอนที่ 3: แสดงผลการคิดเงินตามแบบที่ตั้งค่าไว้ (เมื่อพบบัตรแล้ว)
 * @param {Object} cardHolder
 */
function handleCardIdentified(cardHolder) {
  AppState.currentCard = cardHolder;
  AppState.posStep = 3;

  const isQrMode = (cardHolder.cardUid === 'PROMPTPAY_QR' || cardHolder.type === 'GUEST' || cardHolder.id === 'QR-GUEST');

  // 1. อัปเดตข้อมูลผู้ถือบัตร / โหมดชำระเงินบน Top Banner
  const nameEl = document.getElementById('pos-card-name');
  const subEl = document.getElementById('pos-card-sub');
  const balEl = document.getElementById('pos-card-balance');
  const balBox = document.getElementById('pos-balance-text-container');
  const changeBtn = document.getElementById('pos-btn-change-payer');
  const avatarCardIcon = document.getElementById('pos-avatar-card-icon');
  const avatarQrIcon = document.getElementById('pos-avatar-qr-icon');
  const stepText = document.getElementById('pos-step-text');
  const numpadHeader = document.querySelector('#pos-numpad-mode .numpad-header-label');
  const numpadSecondaryQr = document.getElementById('pos-numpad-secondary-qr-btn');
  const gridSecondaryQr = document.getElementById('pos-grid-secondary-qr-btn');

  if (isQrMode) {
    if (nameEl) nameEl.textContent = 'ชำระเงินผ่าน QR Code (พร้อมเพย์)';
    if (subEl) subEl.textContent = 'ลูกค้าทั่วไป / ชำระด้วยการโอนเงินเข้าบัญชีร้านค้า';
    if (balBox) balBox.style.display = 'none';
    if (changeBtn) changeBtn.textContent = 'เปลี่ยนการชำระเงิน';
    if (avatarCardIcon) avatarCardIcon.style.display = 'none';
    if (avatarQrIcon) avatarQrIcon.style.display = 'block';
    if (stepText) stepText.textContent = 'ระบุยอดชำระ QR Code (ข้อ 3)';
    if (numpadHeader) numpadHeader.textContent = '3. ระบุจำนวนเงินที่ต้องการชำระ:';
    if (numpadSecondaryQr) numpadSecondaryQr.style.display = 'none';
    if (gridSecondaryQr) gridSecondaryQr.style.display = 'none';
  } else {
    if (nameEl) nameEl.textContent = cardHolder.name;
    if (subEl) subEl.textContent = `รหัส: ${cardHolder.id} | ${cardHolder.classroom || cardHolder.position || 'ผู้ใช้งาน'}`;
    if (balBox) balBox.style.display = 'block';
    if (balEl) balEl.textContent = `฿${cardHolder.balance.toLocaleString('th-TH', {minimumFractionDigits: 2})}`;
    if (changeBtn) changeBtn.textContent = 'เปลี่ยนการชำระเงิน';
    if (avatarCardIcon) avatarCardIcon.style.display = 'block';
    if (avatarQrIcon) avatarQrIcon.style.display = 'none';
    if (stepText) stepText.textContent = 'ระบุยอดเงิน / เลือกสินค้า (ข้อ 3)';
    if (numpadHeader) numpadHeader.textContent = '3. ระบุจำนวนเงินที่ต้องการหักจากบัตร:';
    if (numpadSecondaryQr) numpadSecondaryQr.style.display = 'flex';
    if (gridSecondaryQr) gridSecondaryQr.style.display = 'flex';
  }

  // 2. สลับหน้าจอจาก Step 2 ไป Step 3
  const step2View = document.getElementById('pos-step2-view');
  const step3View = document.getElementById('pos-step3-view');
  if (step2View) step2View.style.display = 'none';
  if (step3View) step3View.style.display = 'block';

  // 3. พิจารณาจากขั้นตอนที่ 1 เพื่อแสดงผลการคิดเงิน:
  // - แบบที่ 1 (ร้านค้าทั่วไป): แสดง Numpad
  // - แบบที่ 2 (ร้านค้า + สต็อก): แสดง Product Grid
  const numpadMode = document.getElementById('pos-numpad-mode');
  const gridMode = document.getElementById('pos-grid-mode');

  if (AppState.activeShop && AppState.activeShop.hasStock) {
    if (numpadMode) numpadMode.style.display = 'none';
    if (gridMode) gridMode.style.display = 'block';
    renderProductGrid();
  } else {
    if (numpadMode) numpadMode.style.display = 'block';
    if (gridMode) gridMode.style.display = 'none';
    AppState.numpadValue = '0';
    updateNumpadDisplay();
  }

  updateTotalPaymentDisplay();
}

/**
 * ดึงรายการสินค้าของร้านที่เลือก
 */
function loadProductsForActiveShop() {
  if (!AppState.activeShop || typeof google === 'undefined' || !google.script) return;

  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success) {
        AppState.products = res.data || [];
        renderProductGrid();
      }
    })
    .withFailureHandler(err => {
      console.error('loadProductsForActiveShop — apiGetProducts failed:', err);
      showToast('ไม่สามารถโหลดสินค้าได้ กรุณาลองใหม่', 'danger');
    })
    .apiGetProducts(AppState.activeShop.shopId);
}

/**
 * เรนเดอร์เมนูสินค้าสำหรับร้านค้า พร้อมรูปภาพสินค้า
 */
function renderProductGrid() {
  const container = document.getElementById('pos-product-grid-container');
  if (!container) return;

  if (AppState.products.length === 0) {
    container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 40px 0;">
      ร้านนี้ยังไม่มีรายการสินค้าในระบบ <br>
      <button class="btn btn-primary" style="margin-top: 12px;" onclick="openAddProductForCurrentShop()">+ เพิ่มสินค้าสำหรับร้านนี้</button>
    </div>`;
    return;
  }

  container.innerHTML = AppState.products.map(p => {
    const stockNum = Number(p.stock || 0);
    const lowItem = (AppState.lowStockItems || []).find(it => it.sku === p.sku);
    const isOut = stockNum <= 0;
    const isLow = lowItem ? (!isOut && lowItem.isLowStock) : (!isOut && stockNum <= Math.max(1, Math.ceil(stockNum * 0.20)));
    const percent = lowItem ? lowItem.remainingPercent : (stockNum > 0 ? 100 : 0);

    return `
    <div class="product-card-pos ${isOut ? 'out-of-stock' : ''}" onclick="addProductToCart('${p.sku}')">
      ${isOut 
        ? `<span class="pos-stock-badge-out">หมด</span>` 
        : (isLow ? `<span class="pos-stock-badge-low">เหลือ ${stockNum} (${percent}%)</span>` : '')
      }
      <div class="p-img-box">
        ${p.imageUrl ? `
          <img src="${p.imageUrl}" alt="${p.name}" loading="lazy">
        ` : `
          <div class="p-img-placeholder">
            <svg class="visual-art-svg" style="width: 44px; height: 44px;" viewBox="0 0 48 48" fill="none">
              <defs>
                <linearGradient id="ph-box-grad-${p.sku}" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#93c5fd"/>
                  <stop offset="100%" stop-color="#3b82f6"/>
                </linearGradient>
              </defs>
              <rect x="6" y="6" width="36" height="36" rx="8" fill="url(#ph-box-grad-${p.sku})"/>
              <path d="M12 34l7-8 6 6 8-10 7 12H12z" fill="#ffffff" fill-opacity="0.9"/>
              <circle cx="18" cy="17" r="3" fill="#fde047"/>
            </svg>
            <span style="font-size: 0.72rem; font-weight: 600; color: var(--primary-700); margin-top: 2px;">${p.category || 'สินค้า'}</span>
          </div>
        `}
      </div>
      <div>
        <div class="p-name">${p.name}</div>
        <div class="p-price">฿${Number(p.price).toFixed(2)}</div>
      </div>
      <div class="p-stock-tag">
        ${isOut 
          ? `<b style="color: var(--status-danger-text);">สินค้าหมดสต็อก</b>` 
          : `คงเหลือ: <b style="color: ${isLow ? '#b45309' : 'var(--status-success-text)'};">${stockNum}</b> ${p.unit || 'ชิ้น'} ${isLow ? `(${percent}%)` : ''}`
        }
      </div>
    </div>
  `;
  }).join('');
}

/* ==========================================================================
   NUMPAD ENGINE (สำหรับแบบที่ 1: ร้านค้าทั่วไป)
   ========================================================================== */
function numpadPress(char) {
  if (AppState.numpadValue === '0' && char !== '.') {
    AppState.numpadValue = String(char);
  } else {
    if (char === '.' && AppState.numpadValue.includes('.')) return;
    AppState.numpadValue += String(char);
  }
  updateNumpadDisplay();
}

function numpadClear() {
  AppState.numpadValue = '0';
  updateNumpadDisplay();
}

function numpadBackspace() {
  if (AppState.numpadValue.length <= 1) {
    AppState.numpadValue = '0';
  } else {
    AppState.numpadValue = AppState.numpadValue.slice(0, -1);
  }
  updateNumpadDisplay();
}

function numpadAddQuick(delta) {
  const current = parseFloat(AppState.numpadValue) || 0;
  AppState.numpadValue = String(current + delta);
  updateNumpadDisplay();
}

function updateNumpadDisplay() {
  const disp = document.getElementById('numpad-screen-value');
  if (disp) disp.textContent = `฿${parseFloat(AppState.numpadValue || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}`;
  updateTotalPaymentDisplay();
}

/* ==========================================================================
   CART ENGINE (สำหรับแบบที่ 2: ร้านค้า + สต็อกสินค้า)
   ========================================================================== */
function addProductToCart(sku) {
  const prod = AppState.products.find(p => p.sku === sku);
  if (!prod) return;

  const currentStock = Number(prod.stock || 0);
  if (currentStock <= 0) {
    showToast(`ไม่สามารถเลือกได้: สินค้า "${prod.name}" หมดสต็อกแล้ว`, 'warning');
    return;
  }

  const existing = AppState.cart.find(c => c.sku === sku);
  if (existing) {
    if (existing.qty >= currentStock) {
      showToast(`สต็อกไม่เพียงพอ: สินค้า "${prod.name}" มีคงเหลือในคลังเพียง ${currentStock} ${prod.unit || 'ชิ้น'}`, 'warning');
      return;
    }
    existing.qty += 1;
  } else {
    AppState.cart.push({
      sku: prod.sku,
      name: prod.name,
      price: prod.price,
      qty: 1,
      unit: prod.unit || 'ชิ้น'
    });
  }
  renderCart();
}

function removeCartItem(sku) {
  AppState.cart = AppState.cart.filter(c => c.sku !== sku);
  renderCart();
}

function updateCartQty(sku, delta) {
  const item = AppState.cart.find(c => c.sku === sku);
  if (!item) return;

  if (delta > 0) {
    const prod = AppState.products.find(p => p.sku === sku);
    if (prod && item.qty + delta > Number(prod.stock || 0)) {
      showToast(`สต็อกไม่เพียงพอ: สินค้า "${prod.name}" มีคงเหลือในคลังเพียง ${prod.stock} ${prod.unit || 'ชิ้น'}`, 'warning');
      return;
    }
  }

  item.qty += delta;
  if (item.qty <= 0) {
    removeCartItem(sku);
  } else {
    renderCart();
  }
}

function clearCart() {
  AppState.cart = [];
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cart-items-container');
  if (!container) return;

  if (AppState.cart.length === 0) {
    container.innerHTML = `<p style="text-align: center; color: var(--text-muted); margin: 30px 0; font-size: 0.88rem;">ไม่มีรายการสินค้าในตะกร้า</p>`;
  } else {
    container.innerHTML = AppState.cart.map(item => `
      <div class="cart-row">
        <div style="flex: 1;">
          <b>${item.name}</b>
          <div style="font-size: 0.78rem; color: var(--text-muted);">฿${item.price.toFixed(2)} x ${item.qty}</div>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          <button class="btn btn-subtle" style="padding: 2px 8px; font-size: 0.75rem;" onclick="updateCartQty('${item.sku}', -1)">-</button>
          <span style="font-weight: 600;">${item.qty}</span>
          <button class="btn btn-subtle" style="padding: 2px 8px; font-size: 0.75rem;" onclick="updateCartQty('${item.sku}', 1)">+</button>
          <span style="font-weight: 700; margin-left: 8px; color: var(--primary-700);">฿${(item.price * item.qty).toFixed(2)}</span>
        </div>
      </div>
    `).join('');
  }
  updateTotalPaymentDisplay();
}

/**
 * คำนวณยอดเงินรวม
 */
function getTotalPaymentAmount() {
  if (!AppState.activeShop) return 0;
  if (AppState.activeShop.hasStock) {
    return AppState.cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
  } else {
    return parseFloat(AppState.numpadValue) || 0;
  }
}

function updateTotalPaymentDisplay() {
  const total = getTotalPaymentAmount();
  const isQrMode = AppState.currentCard && (AppState.currentCard.cardUid === 'PROMPTPAY_QR' || AppState.currentCard.type === 'GUEST' || AppState.currentCard.id === 'QR-GUEST');

  const formattedAmt = total.toLocaleString('th-TH', {minimumFractionDigits: 2});
  const mainLabel = isQrMode 
    ? `เปิดหน้าจอ QR Code รับเงิน (฿${formattedAmt})`
    : `ยืนยันหักเงินจากบัตร (฿${formattedAmt})`;

  const subLabel = isQrMode
    ? 'PromptPay & QR Payment • สแกนจ่าย'
    : 'แตะบัตรสำเร็จ • กดเพื่อตัดเงิน';

  const qrIconHtml = `
    <svg class="visual-pay-icon" style="width: 32px; height: 32px; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.3));" viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="pay-qr-ph" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#34d399"/>
          <stop offset="100%" stop-color="#065f46"/>
        </linearGradient>
        <linearGradient id="pay-qr-screen" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#d1fae5"/>
        </linearGradient>
        <linearGradient id="pay-qr-laser" x1="12" y1="20" x2="36" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.1"/>
          <stop offset="50%" stop-color="#059669" stop-opacity="1"/>
          <stop offset="100%" stop-color="#10b981" stop-opacity="0.1"/>
        </linearGradient>
      </defs>
      <rect x="10" y="4" width="28" height="40" rx="6" fill="url(#pay-qr-ph)" stroke="#a7f3d0" stroke-width="1.2"/>
      <rect x="13" y="9" width="22" height="30" rx="3" fill="url(#pay-qr-screen)"/>
      <rect x="16" y="12" width="5" height="5" rx="1" fill="#047857"/>
      <rect x="27" y="12" width="5" height="5" rx="1" fill="#047857"/>
      <rect x="16" y="23" width="5" height="5" rx="1" fill="#047857"/>
      <rect x="27" y="23" width="5" height="5" rx="1" fill="#10b981"/>
      <circle cx="24" cy="18" r="1.5" fill="#047857"/>
      <line x1="13" y1="20" x2="35" y2="20" stroke="url(#pay-qr-laser)" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="24" cy="41.5" r="1.2" fill="#ffffff" fill-opacity="0.9"/>
    </svg>
  `;

  const cardIconHtml = `
    <svg class="visual-pay-icon" style="width: 32px; height: 32px; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.3));" viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="pay-card-grad" x1="4" y1="8" x2="44" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="50%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#1e3a8a"/>
        </linearGradient>
        <linearGradient id="pay-chip-grad" x1="9" y1="16" x2="18" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <rect x="4" y="8" width="40" height="28" rx="5" fill="url(#pay-card-grad)" stroke="#93c5fd" stroke-width="1.2"/>
      <rect x="9" y="16" width="9" height="7" rx="1.5" fill="url(#pay-chip-grad)"/>
      <line x1="9" y1="29" x2="26" y2="29" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.8"/>
      <circle cx="34" cy="27" r="4" fill="#f43f5e" fill-opacity="0.85"/>
      <circle cx="38" cy="27" r="4" fill="#fbbf24" fill-opacity="0.85"/>
      <path d="M22 14a6 6 0 0 1 6 6" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      <path d="M26 11a10 10 0 0 1 10 10" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.75"/>
    </svg>
  `;

  // Update Numpad Pay Button
  const numpadBtn = document.getElementById('pos-numpad-pay-btn');
  const numpadBtnLabel = document.getElementById('pos-numpad-pay-label');
  const numpadBtnSub = document.getElementById('pos-numpad-pay-sub');
  const numpadBtnIcon = document.getElementById('pos-numpad-pay-icon');

  if (numpadBtnLabel) numpadBtnLabel.textContent = mainLabel;
  if (numpadBtnSub) numpadBtnSub.textContent = subLabel;
  if (numpadBtnIcon) numpadBtnIcon.innerHTML = isQrMode ? qrIconHtml : cardIconHtml;

  if (numpadBtn) {
    if (isQrMode) {
      numpadBtn.style.background = 'linear-gradient(135deg, #059669 0%, #10b981 50%, #047857 100%)';
      numpadBtn.style.boxShadow = '0 10px 25px -4px rgba(5, 150, 105, 0.45), inset 0 1.5px 0 rgba(255,255,255,0.35)';
      numpadBtn.onclick = openPosQrPaymentModal;
    } else {
      numpadBtn.style.background = 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%)';
      numpadBtn.style.boxShadow = '0 10px 25px -4px rgba(37, 99, 235, 0.45), inset 0 1.5px 0 rgba(255,255,255,0.35)';
      numpadBtn.onclick = executePaymentWithCard;
    }
  }

  // Update Grid Pay Button
  const gridBtn = document.getElementById('pos-grid-pay-btn');
  const gridBtnLabel = document.getElementById('pos-grid-pay-label');
  const gridBtnSub = document.getElementById('pos-grid-pay-sub');
  const gridBtnIcon = document.getElementById('pos-grid-pay-icon');

  if (gridBtnLabel) gridBtnLabel.textContent = mainLabel;
  if (gridBtnSub) gridBtnSub.textContent = subLabel;
  if (gridBtnIcon) gridBtnIcon.innerHTML = isQrMode ? qrIconHtml : cardIconHtml;

  if (gridBtn) {
    if (isQrMode) {
      gridBtn.style.background = 'linear-gradient(135deg, #059669 0%, #10b981 50%, #047857 100%)';
      gridBtn.style.boxShadow = '0 10px 25px -4px rgba(5, 150, 105, 0.45), inset 0 1.5px 0 rgba(255,255,255,0.35)';
      gridBtn.onclick = openPosQrPaymentModal;
    } else {
      gridBtn.style.background = 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #1e40af 100%)';
      gridBtn.style.boxShadow = '0 10px 25px -4px rgba(37, 99, 235, 0.45), inset 0 1.5px 0 rgba(255,255,255,0.35)';
      gridBtn.onclick = executePaymentWithCard;
    }
  }
}

/**
 * ตัดเงินชำระค่าสินค้า -> ขั้นตอนที่ 4: คิดเงินเสร็จให้กลับมาข้อที่ 2 อัตโนมัติ พร้อมล็อค Cursor (ไม่เด้ง Popup บล็อกการทำงาน)
 */
function executePaymentWithCard() {
  if (!AppState.activeShop) {
    showToast('กรุณาเลือกร้านค้าก่อนทำรายการ', 'warning');
    return;
  }

  if (!AppState.currentCard) {
    showToast('ไม่พบข้อมูลบัตร กรุณาสแกนบัตรใหม่อีกครั้ง', 'warning');
    resetPosToStep2();
    return;
  }

  const totalAmount = getTotalPaymentAmount();
  if (totalAmount <= 0) {
    showToast('กรุณาระบุจำนวนเงินหรือเลือกสินค้าในเมนู', 'warning');
    return;
  }

  const isStockMode = AppState.activeShop.hasStock;
  const itemsPayload = isStockMode ? AppState.cart : [{ sku: 'DIRECT', name: 'ค่าอาหาร/สินค้า', price: totalAmount, qty: 1 }];

  const payload = {
    shopId: AppState.activeShop.shopId,
    totalAmount: totalAmount,
    cardUid: AppState.currentCard.cardUid,
    payerId: AppState.currentCard.id,
    payerName: AppState.currentCard.name,
    payerType: AppState.currentCard.type,
    paymentMethod: 'MIFARE_CARD',
    items: itemsPayload,
    cashier: 'เครื่องคิดเงิน 1'
  };

  const numpadBtnLabel = document.getElementById('pos-numpad-pay-label');
  const gridBtnLabel = document.getElementById('pos-grid-pay-label');
  if (numpadBtnLabel) numpadBtnLabel.textContent = 'กำลังหักเงินจากบัตร...';
  if (gridBtnLabel) gridBtnLabel.textContent = 'กำลังหักเงินจากบัตร...';

  if (typeof google === 'undefined' || !google.script) {
    setTimeout(() => {
      if (AppState.currentCard.balance < totalAmount) {
        showInsufficientBalanceModal(totalAmount, AppState.currentCard.balance, totalAmount - AppState.currentCard.balance);
      } else {
        showToast(`ชำระเงินสำเร็จ ฿${totalAmount.toFixed(2)} (ยอดคงเหลือ ฿${(AppState.currentCard.balance - totalAmount).toFixed(2)})`, 'success');
        resetPosToStep2();
      }
      updateTotalPaymentDisplay();
    }, 250);
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      updateTotalPaymentDisplay();
      if (res && res.success) {
        showToast(`ชำระเงินสำเร็จ ฿${res.totalAmount.toFixed(2)} (${res.payerName}) คงเหลือ ฿${res.remainingBalance.toFixed(2)}`, 'success');
        resetPosToStep2();
        fetchRealtimeDashboard();
      } else if (res && res.errorCode === 'INSUFFICIENT_BALANCE') {
        showInsufficientBalanceModal(res.totalAmount, res.currentBalance, res.deficit);
      } else {
        showToast('ทำรายการไม่สำเร็จ: ' + (res.message || 'ข้อผิดพลาดไม่ทราบสาเหตุ'), 'danger');
      }
    })
    .withFailureHandler(err => {
      updateTotalPaymentDisplay();
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'danger');
    })
    .apiProcessPosPayment(payload);
}

/**
 * ทางเลือกสำรอง: ชำระเงินด้วย QR Code (สลับจาก Step 2 ทันทีสำหรับผู้ไม่มีบัตร / ลูกค้าทั่วไป)
 */
function openQrPaymentFromStep2() {
  if (!AppState.activeShop) {
    showToast('กรุณาเลือกร้านค้าก่อนทำรายการ', 'warning');
    return;
  }
  handleCardIdentified({
    type: 'GUEST',
    id: 'QR-GUEST',
    cardUid: 'PROMPTPAY_QR',
    name: 'ลูกค้าทั่วไป (สแกนจ่าย QR)',
    balance: 0,
    classroom: '-'
  });
}

/**
 * เปิดหน้าต่าง Pop-up แสดง QR Code รับเงินของร้านค้า พร้อมระบุยอดเงินชัดเจน
 */
function openPosQrPaymentModal() {
  if (!AppState.activeShop) {
    showToast('กรุณาเลือกร้านค้าก่อนทำรายการ', 'warning');
    return;
  }
  const total = getTotalPaymentAmount();
  if (total <= 0) {
    showToast('กรุณาระบุจำนวนเงินหรือเลือกสินค้าในเมนูก่อนชำระเงิน', 'warning');
    return;
  }

  const shopNameEl = document.getElementById('pos-qr-shop-name');
  const amountEl = document.getElementById('pos-qr-amount-display');
  const qrImgTag = document.getElementById('pos-qr-image-tag');
  const noQrEl = document.getElementById('pos-qr-no-image');

  if (shopNameEl) shopNameEl.textContent = `ร้านค้า: ${AppState.activeShop.name}`;
  if (amountEl) amountEl.textContent = `฿${total.toLocaleString('th-TH', {minimumFractionDigits: 2})}`;

  if (AppState.activeShop.qrCodeUrl) {
    if (qrImgTag) {
      qrImgTag.src = AppState.activeShop.qrCodeUrl;
      qrImgTag.style.display = 'block';
    }
    if (noQrEl) noQrEl.style.display = 'none';
  } else {
    if (qrImgTag) {
      qrImgTag.src = '';
      qrImgTag.style.display = 'none';
    }
    if (noQrEl) noQrEl.style.display = 'block';
  }

  openModal('modal-pos-qr-payment');
}

/**
 * รองรับการอัปโหลดหรือเปลี่ยนรูปภาพ QR Code แบบด่วนได้จากหน้าจอ POS ทันที
 */
function handleQuickQrUploadFromPos(input) {
  if (!input.files || !input.files[0] || !AppState.activeShop) return;
  const file = input.files[0];

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxDim = 600;
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      AppState.activeShop.qrCodeUrl = compressedDataUrl;

      const qrImgTag = document.getElementById('pos-qr-image-tag');
      const noQrEl = document.getElementById('pos-qr-no-image');
      if (qrImgTag) {
        qrImgTag.src = compressedDataUrl;
        qrImgTag.style.display = 'block';
      }
      if (noQrEl) noQrEl.style.display = 'none';

      showToast('กำลังบันทึกรูปภาพ QR Code ไปยัง Google Drive...', 'success');

      if (typeof google !== 'undefined' && google.script) {
        google.script.run
          .withSuccessHandler(res => {
            showToast('บันทึกรูปภาพ QR Code ของร้านเรียบร้อยแล้ว', 'success');
            loadInitialData();
          })
          .withFailureHandler(err => {
            showToast('บันทึก QR ไม่สำเร็จ: ' + err.message, 'danger');
          })
          .apiSaveShop(AppState.activeShop);
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

/**
 * ยืนยันการชำระเงินผ่าน QR Code (ตัดสต็อกและบันทึกประวัติทันที)
 */
function confirmQrPayment() {
  if (!AppState.activeShop) {
    showToast('กรุณาเลือกร้านค้าก่อนทำรายการ', 'warning');
    return;
  }

  const totalAmount = getTotalPaymentAmount();
  if (totalAmount <= 0) {
    showToast('กรุณาระบุจำนวนเงินหรือเลือกสินค้าในเมนู', 'warning');
    return;
  }

  const isStockMode = AppState.activeShop.hasStock;
  const itemsPayload = isStockMode ? AppState.cart : [{ sku: 'DIRECT', name: 'ค่าอาหาร/สินค้า', price: totalAmount, qty: 1 }];

  const payerName = (AppState.currentCard && AppState.currentCard.id !== 'QR-GUEST')
    ? `${AppState.currentCard.name} (สแกน QR)`
    : 'ลูกค้าทั่วไป (สแกน QR)';

  const payload = {
    shopId: AppState.activeShop.shopId,
    totalAmount: totalAmount,
    cardUid: 'PROMPTPAY_QR',
    payerId: (AppState.currentCard && AppState.currentCard.id !== 'QR-GUEST') ? AppState.currentCard.id : 'QR-PAY',
    payerName: payerName,
    payerType: (AppState.currentCard && AppState.currentCard.type !== 'GUEST') ? AppState.currentCard.type : 'GUEST',
    paymentMethod: 'PROMPTPAY_QR',
    items: itemsPayload,
    cashier: 'เครื่องคิดเงิน 1'
  };

  const btnConfirm = document.getElementById('btn-confirm-qr-payment');
  if (btnConfirm) btnConfirm.textContent = 'กำลังบันทึกรายการ...';

  if (typeof google === 'undefined' || !google.script) {
    setTimeout(() => {
      showToast(`ชำระเงินผ่าน QR Code สำเร็จ ฿${totalAmount.toFixed(2)} (${payerName})`, 'success');
      closeModal('modal-pos-qr-payment');
      if (btnConfirm) btnConfirm.textContent = 'ลูกค้ายืนยันโอนเงินเรียบร้อย (บันทึกบิล)';
      resetPosToStep2();
    }, 200);
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (btnConfirm) btnConfirm.textContent = 'ลูกค้ายืนยันโอนเงินเรียบร้อย (บันทึกบิล)';
      closeModal('modal-pos-qr-payment');
      if (res && res.success) {
        showToast(`ชำระเงินผ่าน QR Code สำเร็จ ฿${res.totalAmount.toFixed(2)} (${res.payerName})`, 'success');
        resetPosToStep2();
        fetchRealtimeDashboard();
      } else {
        showToast('ทำรายการไม่สำเร็จ: ' + (res.message || 'ข้อผิดพลาดไม่ทราบสาเหตุ'), 'danger');
      }
    })
    .withFailureHandler(err => {
      if (btnConfirm) btnConfirm.textContent = 'ลูกค้ายืนยันโอนเงินเรียบร้อย (บันทึกบิล)';
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'danger');
    })
    .apiProcessPosPayment(payload);
}

/**
 * แจ้งเตือนเงินไม่พอ
 */
function showInsufficientBalanceModal(total, balance, deficit) {
  const modal = document.getElementById('modal-insufficient-balance');
  const detailsEl = document.getElementById('insufficient-details');
  if (detailsEl) {
    detailsEl.innerHTML = `
      <div style="font-size: 0.95rem; margin-bottom: 6px;">
        ยอดที่ต้องชำระ: <b style="color: var(--primary-700);">฿${total.toFixed(2)}</b>
      </div>
      <div style="font-size: 0.95rem; margin-bottom: 6px;">
        ยอดคงเหลือในบัตร: <b style="color: var(--status-danger-text);">฿${balance.toFixed(2)}</b>
      </div>
      <div style="font-size: 1.15rem; font-weight: 700; color: #b91c1c; margin-top: 10px; padding: 8px; background: #fff; border-radius: 6px; border: 1px dashed var(--status-danger-border);">
        เงินไม่พอ ขาดอีก ฿${deficit.toFixed(2)}
      </div>
    `;
  }
  if (modal) modal.style.display = 'flex';
}

/**
 * ลัดไปเติมเงิน
 */
function openQuickTopUpFromDeficit() {
  closeModal('modal-insufficient-balance');
  if (AppState.currentCard) {
    const inputId = document.getElementById('topup-card-id');
    if (inputId) inputId.value = AppState.currentCard.id;
  }
  openModal('modal-topup-card');
}

/**
 * ยืนยันเติมเงิน (ไร้ Popup กวนใจ)
 */
function submitTopUpCard() {
  const idInput = document.getElementById('topup-card-id');
  const amountInput = document.getElementById('topup-amount');
  const id = idInput ? idInput.value.trim() : '';
  const amount = amountInput ? parseFloat(amountInput.value) : 0;

  if (!id || isNaN(amount) || amount <= 0) {
    showToast('กรุณากรอกรหัสบัตร/ผู้ใช้งาน และจำนวนเงินที่ถูกต้อง', 'warning');
    return;
  }

  if (typeof google === 'undefined' || !google.script) {
    showToast(`เติมเงินสำเร็จ ฿${amount.toFixed(2)} ให้กับ ${id}`, 'success');
    closeModal('modal-topup-card');
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success) {
        showToast(`เติมเงินสำเร็จ ฿${res.data.amountAdded.toFixed(2)} ให้กับ ${res.data.payerName} (คงเหลือ ฿${res.data.newBalance.toFixed(2)})`, 'success');
        closeModal('modal-topup-card');
        fetchRealtimeDashboard();
        resetPosToStep2();
      } else {
        showToast('เติมเงินไม่สำเร็จ: ' + res.error, 'danger');
      }
    })
    .withFailureHandler(err => {
      showToast('เกิดข้อผิดพลาดในการเติมเงิน: ' + err.message, 'danger');
    })
    .apiTopUpCard(id, amount, 'จุดบริการกลาง');
}

/* ==========================================================================
   REPORTS & SUMMARIES ENGINE (รายงานยอดขายแบบที่ 1 & แบบที่ 2)
   ========================================================================== */
let isSyncingReports = false;

function populateReportsShopFilter() {
  const filterEl = document.getElementById('reports-shop-filter');
  if (!filterEl) return;
  const currentVal = filterEl.value || 'ALL';

  let optionsHtml = `<option value="ALL"> แสดงร้านค้าทั้งหมด</option>`;
  if (AppState.shops && AppState.shops.length > 0) {
    optionsHtml += AppState.shops.map(s => `
      <option value="${s.shopId}">${s.name} (${s.category})</option>
    `).join('');
  }
  filterEl.innerHTML = optionsHtml;
  filterEl.value = currentVal;
}

function onReportsShopFilterChanged() {
  loadAndRenderReports();
}

function loadAndRenderReports(isSilent = false) {
  const container = document.getElementById('reports-container');
  if (!container) return;

  populateReportsShopFilter();

  const filterEl = document.getElementById('reports-shop-filter');
  const targetShopId = filterEl ? filterEl.value : 'ALL';

  if (!isSilent) {
    container.innerHTML = `<p style="text-align: center; padding: 40px 0; color: var(--text-muted);">กำลังโหลดรายงานสรุปยอดขาย...</p>`;
  }

  if (typeof google === 'undefined' || !google.script) {
    renderMockReports();
    return;
  }

  if (isSyncingReports) return;
  isSyncingReports = true;

  google.script.run
    .withSuccessHandler(res => {
      isSyncingReports = false;
      if (res && res.success) {
        AppState.reports = res.data;
        renderReportsView();
      }
    })
    .withFailureHandler(() => {
      isSyncingReports = false;
    })
    .apiGetShopReports(targetShopId);
}

function renderReportsView() {
  const container = document.getElementById('reports-container');
  if (!container) return;

  if (!AppState.reports || AppState.reports.length === 0) {
    container.innerHTML = `<div style="text-align: center; padding: 40px 0; color: var(--text-muted);">ยังไม่มีข้อมูลยอดขายในระบบ</div>`;
    return;
  }

  AppState.reportSearchFilters = AppState.reportSearchFilters || {};

  // เก็บ active search input เพื่อคง Focus และ Cursor หลังจาก re-render
  let activeInputId = null;
  let cursorStart = 0;
  let cursorEnd = 0;
  if (document.activeElement && document.activeElement.classList.contains('report-tx-search-input')) {
    activeInputId = document.activeElement.id;
    cursorStart = document.activeElement.selectionStart;
    cursorEnd = document.activeElement.selectionEnd;
  }

  container.innerHTML = AppState.reports.map(rep => {
    const isStockShop = rep.hasStock;
    const txList = rep.transactions || [];
    const stockList = rep.stockReport || [];
    const prof = rep.profitSummary || {
      totalRevenue: rep.totalSales || 0,
      totalSoldCost: 0,
      totalRealizedProfit: 0,
      profitMarginPercent: 0,
      totalStockCostValue: 0,
      totalStockRetailValue: 0,
      totalStockProjectedProfit: 0
    };

    // ดึงคำค้นหาเดิมที่ผู้ใช้เคยพิมพ์ไว้ เพื่อคงสถานะตารางและช่องค้นหาไว้ตลอดเวลา (ไม่หายเมื่อรีเฟรช)
    const savedKw = String(AppState.reportSearchFilters[rep.shopId] || '').trim();
    const initialFilteredTx = savedKw ? txList.filter(t => isTransactionMatchingKeyword(t, savedKw)) : txList;

    return `
      <div class="section-card" style="margin-bottom: 26px; border: 1px solid var(--border-light); box-shadow: var(--shadow-sm);">
        <!-- Shop Header Summary -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid var(--border-subtle); padding-bottom: 14px; margin-bottom: 16px; flex-wrap: wrap; gap: 12px;">
          <div>
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">
              <h3 style="margin: 0; color: var(--primary-900); font-size: 1.25rem; font-weight: 700;">${rep.shopName}</h3>
              <span class="tag-shop-type ${isStockShop ? 'stock' : 'general'}">
                ${isStockShop ? 'แบบที่ 2: ร้านค้า + สต็อก (ตัดสต็อก & วิเคราะห์กำไร)' : 'แบบที่ 1: ร้านค้าทั่วไป (คิดเงินตามยอด)'}
              </span>
            </div>
            <span style="font-size: 0.84rem; color: var(--text-muted);">หมวดหมู่: <b>${rep.category}</b> | รหัสร้านค้า: <code>${rep.shopId}</code></span>
          </div>
          
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            ${isStockShop ? `
              <button class="btn btn-subtle" style="padding: 7px 12px; font-size: 0.8rem; background: #fffbeb; color: #b45309; border: 1.5px solid #fde68a; font-weight: 700; border-radius: var(--radius-xs); display: inline-flex; align-items: center; gap: 6px; box-shadow: var(--shadow-xs); transition: all 0.2s;" onclick="openManageStockModal('${rep.shopId}')" title="จัดการสต็อกสินค้าและตรวจสอบรายการใกล้หมด">
                <svg class="svg-icon" style="width: 15px; height: 15px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" fill="#f59e0b"/>
                  <line x1="12" y1="9" x2="12" y2="13" stroke="#ffffff" stroke-width="2"/>
                  <circle cx="12" cy="17" r="1" fill="#ffffff"/>
                </svg>
                จัดการสต็อก & ของใกล้หมด
              </button>
            ` : ''}

            <button class="btn-pdf-modern" onclick="openReportPdfViewer('${rep.shopId}')" title="พิมพ์รายงานยอดขายขนาด A4 (PDF Viewer)">
              <svg class="pdf-3d-graphic" style="width: 26px; height: 26px; filter: drop-shadow(0 2px 4px rgba(225, 29, 72, 0.35)); flex-shrink: 0;" viewBox="0 0 48 48" fill="none">
                <defs>
                  <linearGradient id="card-pdf-doc-${rep.shopId}" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="60%" stop-color="#fff1f2"/>
                    <stop offset="100%" stop-color="#ffe4e6"/>
                  </linearGradient>
                  <linearGradient id="card-pdf-badge-${rep.shopId}" x1="8" y1="22" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#f43f5e"/>
                    <stop offset="50%" stop-color="#e11d48"/>
                    <stop offset="100%" stop-color="#9f1239"/>
                  </linearGradient>
                  <linearGradient id="card-pdf-fold-${rep.shopId}" x1="28" y1="4" x2="40" y2="16" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#cbd5e1"/>
                    <stop offset="100%" stop-color="#94a3b8"/>
                  </linearGradient>
                </defs>
                <path d="M10 4C7.79 4 6 5.79 6 8V40C6 42.21 7.79 44 10 44H38C40.21 44 42 42.21 42 40V16L30 4H10Z" fill="url(#card-pdf-doc-${rep.shopId})" stroke="#fda4af" stroke-width="1.2"/>
                <path d="M30 4V14C30 15.1 30.9 16 32 16H42L30 4Z" fill="url(#card-pdf-fold-${rep.shopId})" opacity="0.85"/>
                <path d="M30 4L42 16H32C30.9 16 30 15.1 30 14V4Z" fill="#f1f5f9"/>
                <line x1="12" y1="12" x2="24" y2="12" stroke="#fda4af" stroke-width="2" stroke-linecap="round"/>
                <line x1="12" y1="17" x2="22" y2="17" stroke="#fecdd3" stroke-width="1.8" stroke-linecap="round"/>
                <rect x="8" y="22" width="32" height="18" rx="4" fill="url(#card-pdf-badge-${rep.shopId})"/>
                <text x="24" y="34.5" text-anchor="middle" fill="#ffffff" font-family="'Prompt', sans-serif" font-weight="900" font-size="11.5" letter-spacing="0.8">PDF</text>
              </svg>
              <div style="display: flex; flex-direction: column; text-align: left; line-height: 1.2;">
                <span style="font-size: 0.86rem; font-weight: 700; color: #9f1239;">พิมพ์รายงาน (PDF)</span>
                <span style="font-size: 0.72rem; font-weight: 600; color: #e11d48; opacity: 0.85;">A4 • พรีวิวและสั่งพิมพ์</span>
              </div>
            </button>

            <div style="text-align: right;">
              <span style="font-size: 0.8rem; color: var(--text-muted); display: block;">ยอดขายสะสมรวม</span>
              <div style="font-size: 1.45rem; font-weight: 800; color: var(--primary-700); font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
                ฿${rep.totalSales.toLocaleString('th-TH', {minimumFractionDigits: 2})}
              </div>
              <span style="font-size: 0.8rem; color: var(--text-muted);">จำนวน <b>${rep.billCount}</b> รายการบิล</span>
            </div>
          </div>
        </div>

        <!-- Profit Analytics KPI Cards (เฉพาะร้านค้าแบบที่ 2) -->
        ${isStockShop ? `
          <div style="margin-bottom: 20px;">
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
              <svg class="svg-icon" style="width: 16px; height: 16px; color: #10b981;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
              สรุปผลการวิเคราะห์ต้นทุนและกำไร (Profit & Stock Analytics)
            </div>

            <div class="profit-cards-grid">
              <div class="profit-metric-card">
                <div class="profit-metric-title">
                  <svg class="svg-icon" style="width: 14px; height: 14px; color: var(--primary-600);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                  ยอดขายรวมทั้งหมด
                </div>
                <div class="profit-metric-value" style="color: var(--primary-800);">
                  ฿${prof.totalRevenue.toLocaleString('th-TH', {minimumFractionDigits: 2})}
                </div>
                <div class="profit-metric-sub">จาก ${rep.billCount} รายการบิลชำระเงิน</div>
              </div>

              <div class="profit-metric-card highlight-cost">
                <div class="profit-metric-title">
                  <svg class="svg-icon" style="width: 14px; height: 14px; color: #d97706;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"></path>
                  </svg>
                  ต้นทุนสินค้าที่ขายไป (COGS)
                </div>
                <div class="profit-metric-value" style="color: #b45309;">
                  ฿${prof.totalSoldCost.toLocaleString('th-TH', {minimumFractionDigits: 2})}
                </div>
                <div class="profit-metric-sub">ต้นทุนสินค้าที่จำหน่ายออกจริง</div>
              </div>

              <div class="profit-metric-card highlight-profit">
                <div class="profit-metric-title">
                  <svg class="svg-icon" style="width: 14px; height: 14px; color: #059669;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                    <polyline points="17 6 23 6 23 12"></polyline>
                  </svg>
                  กำไรขั้นต้นที่ได้รับจริง
                </div>
                <div class="profit-metric-value" style="color: #047857;">
                  ฿${prof.totalRealizedProfit.toLocaleString('th-TH', {minimumFractionDigits: 2})}
                </div>
                <div class="profit-metric-sub" style="color: #065f46; font-weight: 600;">
                  อัตรากำไร (${prof.profitMarginPercent.toFixed(1)}% Margin)
                </div>
              </div>

              <div class="profit-metric-card highlight-stock">
                <div class="profit-metric-title">
                  <svg class="svg-icon" style="width: 14px; height: 14px; color: #2563eb;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                    <line x1="12" y1="22.08" x2="12" y2="12"></line>
                  </svg>
                  กำไรคาดหวังในสต็อกคงเหลือ
                </div>
                <div class="profit-metric-value" style="color: #1d4ed8;">
                  ฿${prof.totalStockProjectedProfit.toLocaleString('th-TH', {minimumFractionDigits: 2})}
                </div>
                <div class="profit-metric-sub">
                  มูลค่าต้นทุนสต็อก ฿${prof.totalStockCostValue.toLocaleString('th-TH', {minimumFractionDigits: 2})}
                </div>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Section 1: รายการชำระเงินรายบุคคล (ตามประเภทร้าน) พร้อมฟังก์ชันค้นหา -->
        <div style="margin-bottom: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; flex-wrap: wrap;">
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--text-main); display: flex; align-items: center; gap: 6px;">
              <svg class="svg-icon" style="width: 16px; height: 16px; color: var(--primary-600);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
              ${isStockShop ? 'รายการการชำระเงินรายบุคคลและสินค้าที่ซื้อ' : 'รายการการชำระเงินรายบุคคล (คิดเงินตามยอด)'}
            </div>

            <!-- Sub-search input for this shop with 3D Graphic Artwork -->
            <div style="position: relative; min-width: 240px; max-width: 340px; flex: 1;">
              <input type="text" id="report-tx-search-${rep.shopId}" class="report-tx-search-input" value="${savedKw.replace(/"/g, '&quot;')}" style="width: 100%; box-sizing: border-box; padding: 7px 32px 7px 38px; font-size: 0.85rem; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif; font-weight: 500; height: 38px; border-radius: var(--radius-pill); border: 1.5px solid #cbd5e1; background: #ffffff; color: var(--text-main); outline: none; box-shadow: 0 2px 6px rgba(0,0,0,0.04); transition: all 0.2s ease;" placeholder="พิมพ์ค้นหารหัส / ชื่อ / วันที่..." onfocus="this.style.borderColor='var(--primary-500)'; this.style.boxShadow='0 0 0 3px rgba(37,99,235,0.15)';" onblur="this.style.borderColor='#cbd5e1'; this.style.boxShadow='0 2px 6px rgba(0,0,0,0.04)';" oninput="filterShopTransactions('${rep.shopId}', this.value, this); const clr=document.getElementById('report-tx-clear-${rep.shopId}'); if(clr) clr.style.display=this.value?'flex':'none';" onkeyup="filterShopTransactions('${rep.shopId}', this.value, this)" onkeydown="if(event.key === 'Enter') { event.preventDefault(); return false; }">
              
              <!-- 3D Glassmorphic Search Lens Artwork -->
              <svg class="search-3d-graphic" style="position: absolute; left: 10px; top: 9px; width: 20px; height: 20px; filter: drop-shadow(0 2px 4px rgba(37, 99, 235, 0.35)); pointer-events: none;" viewBox="0 0 48 48" fill="none">
                <defs>
                  <linearGradient id="search-lens-${rep.shopId}" x1="8" y1="8" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.85"/>
                    <stop offset="50%" stop-color="#60a5fa" stop-opacity="0.5"/>
                    <stop offset="100%" stop-color="#2563eb" stop-opacity="0.75"/>
                  </linearGradient>
                  <linearGradient id="search-rim-${rep.shopId}" x1="6" y1="6" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#3b82f6"/>
                    <stop offset="50%" stop-color="#1d4ed8"/>
                    <stop offset="100%" stop-color="#1e40af"/>
                  </linearGradient>
                  <linearGradient id="search-hdl-${rep.shopId}" x1="28" y1="28" x2="44" y2="44" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#475569"/>
                    <stop offset="50%" stop-color="#334155"/>
                    <stop offset="100%" stop-color="#0f172a"/>
                  </linearGradient>
                </defs>
                <path d="M28 28L42 42" stroke="url(#search-hdl-${rep.shopId})" stroke-width="5" stroke-linecap="round"/>
                <circle cx="19" cy="19" r="13" stroke="url(#search-rim-${rep.shopId})" stroke-width="3" fill="url(#search-lens-${rep.shopId})"/>
                <path d="M12 13C13.5 10 17 8.5 21 9" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-opacity="0.9"/>
                <circle cx="14" cy="15" r="1.2" fill="#ffffff" fill-opacity="0.8"/>
              </svg>

              <!-- Clear Search Button -->
              <button id="report-tx-clear-${rep.shopId}" type="button" style="position: absolute; right: 8px; top: 9px; width: 20px; height: 20px; border-radius: 50%; background: #e2e8f0; border: none; cursor: pointer; display: ${savedKw ? 'flex' : 'none'}; align-items: center; justify-content: center; font-size: 11px; color: #475569; padding: 0; line-height: 1;" onclick="const inp=document.getElementById('report-tx-search-${rep.shopId}'); if(inp){ inp.value=''; filterShopTransactions('${rep.shopId}', '', inp); this.style.display='none'; inp.focus(); }"></button>
            </div>
          </div>

          <div id="report-tx-table-wrapper-${rep.shopId}" class="report-tx-table-wrapper">
            ${renderShopTransactionsTableHtml(rep, initialFilteredTx, isStockShop)}
          </div>
        </div>

        <!-- Section 2: รายงานสต็อกสินค้าและการวิเคราะห์กำไรรายสินค้า (เฉพาะร้านค้าแบบที่ 2) - โหมด Collapsible พับ/ซ่อนเริ่มต้น -->
        ${isStockShop ? `
          <div style="margin-top: 22px; padding-top: 16px; border-top: 1.5px dashed var(--border-subtle);">
            <!-- Collapsible Toggle Header -->
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
              <button type="button" class="btn-stock-collapse-toggle" onclick="toggleStockAnalysisCollapse('${rep.shopId}')" style="background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border: 1.5px solid #cbd5e1; border-radius: 14px; padding: 8px 16px; display: inline-flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.92rem; font-weight: 700; color: var(--primary-950); transition: all 0.2s ease; outline: none; box-shadow: 0 2px 5px rgba(0,0,0,0.03);">
                <span id="stock-collapse-icon-${rep.shopId}" style="transition: transform 0.25s ease; display: inline-block; font-size: 0.82rem; color: #2563eb;">▶</span>
                <svg style="width: 16px; height: 16px; flex-shrink: 0;" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2.5L20.5 7.4V16.6L12 21.5L3.5 16.6V7.4L12 2.5Z" fill="#0284c7"/>
                  <path d="M12 2.5L20.5 7.4L12 12L3.5 7.4L12 2.5Z" fill="#38bdf8"/>
                  <path d="M12 12V21.5L3.5 16.6V7.4L12 12Z" fill="#0369a1"/>
                  <path d="M12 12V21.5L20.5 16.6V7.4L12 12Z" fill="#075985"/>
                </svg>
                <span>ตารางวิเคราะห์ต้นทุน กำไร และสต็อกสินค้าคงเหลือ (${stockList.length} รายการ)</span>
                <span id="stock-collapse-badge-${rep.shopId}" style="font-size: 0.74rem; background: #e0f2fe; color: #0284c7; padding: 2px 10px; border-radius: 12px; font-weight: 700;">คลิกเพื่อเปิดดู</span>
              </button>

              <button class="btn btn-subtle" style="padding: 6px 14px; font-size: 0.8rem; border-radius: 12px;" onclick="openManageStockModal('${rep.shopId}')">
                 จัดการสต็อกสินค้า
              </button>
            </div>

            <!-- Collapsible Content (พับซ่อนไว้ก่อนโดยเริ่มต้นตามคำขอผู้ใช้) -->
            <div id="stock-analysis-content-${rep.shopId}" style="display: none; margin-top: 14px;">
              ${stockList.length === 0 ? `
                <div style="background: var(--bg-surface-subtle); border-radius: var(--radius-xs); padding: 12px; font-size: 0.85rem; color: var(--text-muted); text-align: center;">
                  ยังไม่มีรายการสินค้าในระบบสต็อกของร้านค้านี้
                </div>
              ` : `
                <div class="table-responsive" style="margin-top: 0; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                  <table class="data-table" style="margin-bottom: 0;">
                    <thead>
                      <tr>
                        <th>รหัส SKU</th>
                        <th>ชื่อสินค้า</th>
                        <th>หมวดหมู่</th>
                        <th style="text-align: right;">ราคาทุน</th>
                        <th style="text-align: right;">ราคาขาย</th>
                        <th style="text-align: right; color: var(--primary-700);">กำไร/ชิ้น</th>
                        <th style="text-align: center; color: var(--text-main);">ขายได้</th>
                        <th style="text-align: right; color: #047857; font-weight: 700;">กำไรที่ได้แล้ว</th>
                        <th style="text-align: center; color: var(--status-success-text);">คงเหลือ</th>
                        <th style="text-align: right; color: #1d4ed8; font-weight: 700;">กำไรคาดหวังในสต็อก</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${stockList.map(item => `
                        <tr>
                          <td><code>${item.sku}</code></td>
                          <td><b>${item.name}</b></td>
                          <td><span style="font-size: 0.8rem; color: var(--text-muted);">${item.category}</span></td>
                          <td style="text-align: right; color: var(--text-muted);">฿${Number(item.costPrice).toFixed(2)}</td>
                          <td style="text-align: right; font-weight: 600;">฿${Number(item.price).toFixed(2)}</td>
                          <td style="text-align: right; font-weight: 600; color: var(--primary-700);">+฿${Number(item.profitPerUnit || 0).toFixed(2)}</td>
                          <td style="text-align: center; font-weight: 600;">${item.soldQty} ${item.unit}</td>
                          <td style="text-align: right; font-weight: 700; color: #047857; background: rgba(16, 185, 129, 0.05);">
                            +฿${Number(item.soldGrossProfit || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}
                          </td>
                          <td style="text-align: center; font-weight: 700; color: ${item.remainingStock <= 10 ? 'var(--status-danger-text)' : 'var(--status-success-text)'};">
                            ${item.remainingStock} ${item.unit}
                          </td>
                          <td style="text-align: right; font-weight: 700; color: #1d4ed8; background: rgba(37, 99, 235, 0.05);">
                            +฿${Number(item.stockProjectedProfit || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                    <tfoot>
                      <tr class="table-total-row">
                        <td colspan="6" style="text-align: right; font-weight: 700;">รวมทั้งสิ้น:</td>
                        <td style="text-align: center; font-weight: 700;">
                          ${stockList.reduce((sum, i) => sum + i.soldQty, 0)} ชิ้น
                        </td>
                        <td style="text-align: right; font-weight: 800; color: #047857; font-size: 1.05rem;">
                          +฿${stockList.reduce((sum, i) => sum + (i.soldGrossProfit || 0), 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}
                        </td>
                        <td style="text-align: center; font-weight: 700; color: var(--status-success-text);">
                          ${stockList.reduce((sum, i) => sum + i.remainingStock, 0)} ชิ้น
                        </td>
                        <td style="text-align: right; font-weight: 800; color: #1d4ed8; font-size: 1.05rem;">
                          +฿${stockList.reduce((sum, i) => sum + (i.stockProjectedProfit || 0), 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              `}
            </div>
          </div>
        ` : ''}

      </div>
    `;
  }).join('');

  // คืนค่า Focus และตำแหน่ง Cursor ให้กับ Input ที่ผู้ใช้กำลังพิมพ์อยู่
  if (activeInputId) {
    const inputToFocus = document.getElementById(activeInputId);
    if (inputToFocus) {
      inputToFocus.focus();
      try {
        inputToFocus.setSelectionRange(cursorStart, cursorEnd);
      } catch (e) {}
    }
  }
}

/**
 * สลับการแสดงผล/พับซ่อน ตารางวิเคราะห์ต้นทุน กำไร และสต็อกสินค้าคงเหลือ (Collapsible Engine)
 */
function toggleStockAnalysisCollapse(shopId) {
  const content = document.getElementById(`stock-analysis-content-${shopId}`);
  const icon = document.getElementById(`stock-collapse-icon-${shopId}`);
  const badge = document.getElementById(`stock-collapse-badge-${shopId}`);
  if (!content) return;

  const isHidden = (content.style.display === 'none' || !content.style.display);
  if (isHidden) {
    content.style.display = 'block';
    if (icon) icon.style.transform = 'rotate(90deg)';
    if (badge) {
      badge.textContent = 'คลิกเพื่อซ่อน';
      badge.style.background = '#fee2e2';
      badge.style.color = '#dc2626';
    }
  } else {
    content.style.display = 'none';
    if (icon) icon.style.transform = 'rotate(0deg)';
    if (badge) {
      badge.textContent = 'คลิกเพื่อเปิดดู';
      badge.style.background = '#e0f2fe';
      badge.style.color = '#0284c7';
    }
  }
}

/**
 * เรนเดอร์ตารางรายการชำระเงินรายบุคคลของแต่ละร้านค้า (รองรับการกรองค้นหาแบบ Real-Time)
 */
function renderShopTransactionsTableHtml(rep, txList, isStockShop) {
  if (!txList || txList.length === 0) {
    return `
      <div style="background: var(--bg-surface-subtle); border-radius: var(--radius-xs); padding: 16px; text-align: center; color: var(--text-muted); font-size: 0.88rem;">
        ไม่พบรายการชำระเงินที่ตรงกับคำค้นหา
      </div>
    `;
  }

  const filteredTotal = txList.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return `
    <div class="table-responsive report-table-scroll-container" style="margin-top: 0;">
      <table class="data-table" style="margin-bottom: 0;">
        <thead>
          <tr>
            <th style="width: 45px; text-align: center;">ลำดับ</th>
            <th style="white-space: nowrap;">วันที่ - เวลา</th>
            <th style="white-space: nowrap;">รหัสนักเรียน/ครู</th>
            <th>ชื่อ - นามสกุล</th>
            <th style="white-space: nowrap;">ประเภท</th>
            <th style="white-space: nowrap;">รหัสบัตร (UID)</th>
            ${isStockShop ? `<th>สินค้าที่ซื้อ & จำนวน</th>` : ''}
            <th style="text-align: right; white-space: nowrap;">ยอดเงิน (บาท)</th>
          </tr>
        </thead>
        <tbody>
          ${txList.map((tx, idx) => `
            <tr>
              <td style="text-align: center; color: var(--text-muted);">${idx + 1}</td>
              <td style="font-size: 0.82rem; color: var(--text-secondary); white-space: nowrap;">${formatThaiDateTimeFrontend(tx.time)}</td>
              <td><code>${tx.payerId}</code></td>
              <td><b>${tx.payerName}</b></td>
              <td><span style="font-size: 0.8rem; background: var(--bg-surface-subtle); padding: 2px 6px; border-radius: 4px;">${tx.payerType}</span></td>
              <td><code style="font-size: 0.8rem; color: var(--text-muted);">${tx.cardUid}</code></td>
              ${isStockShop ? `<td><span style="font-size: 0.88rem; color: var(--primary-900); font-weight: 500;">${tx.itemsSummary}</span></td>` : ''}
              <td style="text-align: right; font-weight: 700; color: var(--primary-700); font-size: 0.95rem;">
                ฿${tx.amount.toLocaleString('th-TH', {minimumFractionDigits: 2})}
              </td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr class="table-total-row">
            <td colspan="${isStockShop ? '7' : '6'}" style="text-align: right; font-weight: 700; font-size: 0.98rem;">
              ผลรวมยอดเงิน (${txList.length} รายการ):
            </td>
            <td style="text-align: right; font-weight: 800; color: var(--primary-800); font-size: 1.12rem; font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;">
              ฿${filteredTotal.toLocaleString('th-TH', {minimumFractionDigits: 2})}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
}

/**
 * ตรวจสอบว่ารายการธุรกรรมตรงกับคำค้นหาหรือไม่ (แม่นยำ 100% ไม่จับคู่ตัวเลขมั่ว)
 */
function isTransactionMatchingKeyword(t, rawKeyword) {
  if (!rawKeyword || !String(rawKeyword).trim()) return true;
  const kw = String(rawKeyword).trim().toLowerCase();
  const kwNoZeros = kw.replace(/^0+/, '');

  const pId = String(t.payerId || '').trim().toLowerCase();
  const pIdNoZeros = pId.replace(/^0+/, '');
  const pName = String(t.payerName || '').toLowerCase();
  const cUid = String(t.cardUid || '').toLowerCase();
  const time = String(t.time || '').toLowerCase();
  const items = String(t.itemsSummary || '').toLowerCase();
  const type = String(t.payerType || '').toLowerCase();

  // 1. ตรวจสอบรหัสผู้ใช้งาน (Student ID / Staff ID)
  // - รหัสมีข้อความ kw อยู่ตรงๆ (เช่น ค้นหา "00005" หรือ "31492")
  // - หรือถ้าพิมพ์ "5" ให้เทียบตรงกับรหัสแบบไม่มีเลข 0 (pIdNoZeros === kwNoZeros หรือ pIdNoZeros.startsWith(kwNoZeros))
  const matchId = pId.includes(kw) || (kwNoZeros && (pIdNoZeros === kwNoZeros || pIdNoZeros.startsWith(kwNoZeros)));

  // 2. ตรวจสอบรหัสบัตร UID (ต้องค้นหาด้วยสตริงเต็มเท่านั้น ไม่ตัดเลขศูนย์)
  const matchCardUid = cUid.includes(kw);

  // 3. ตรวจสอบชื่อ-นามสกุล
  const matchName = pName.includes(kw);

  // 4. ตรวจสอบวันที่-เวลา
  const matchTime = time.includes(kw);

  // 5. ตรวจสอบรายการสินค้า
  const matchItems = items.includes(kw);

  // 6. ตรวจสอบประเภทผู้ใช้งาน
  const matchType = type.includes(kw);

  // 7. ตรวจสอบยอดเงิน (เทียบตรงกับจำนวนเงิน)
  const matchAmount = (!isNaN(Number(kw)) && (Number(t.amount) === Number(kw) || String(t.amount) === kw));

  return matchId || matchCardUid || matchName || matchTime || matchItems || matchType || matchAmount;
}

/**
 * ค้นหารายการชำระเงินของร้านค้านั้นๆ แบบเรียลไทม์
 */
function filterShopTransactions(shopId, keyword, inputEl) {
  const rawKw = String(keyword || '');
  AppState.reportSearchFilters = AppState.reportSearchFilters || {};
  AppState.reportSearchFilters[shopId] = rawKw;

  const rep = AppState.reports ? AppState.reports.find(r => String(r.shopId) === String(shopId)) : null;
  if (!rep) return;

  let wrapper = document.getElementById(`report-tx-table-wrapper-${shopId}`);
  if (!wrapper && inputEl) {
    const card = inputEl.closest('.section-card');
    if (card) wrapper = card.querySelector('.report-tx-table-wrapper');
  }
  if (!wrapper) return;

  const txList = rep.transactions || [];
  
  if (!rawKw.trim()) {
    wrapper.innerHTML = renderShopTransactionsTableHtml(rep, txList, rep.hasStock);
    return;
  }

  const filtered = txList.filter(t => isTransactionMatchingKeyword(t, rawKw));
  wrapper.innerHTML = renderShopTransactionsTableHtml(rep, filtered, rep.hasStock);
}

/* ==========================================================================
   PDF VIEWER & SALES REPORT PRINTING ENGINE
   ========================================================================== */
function openReportPdfViewer(shopId) {
  if (!AppState.reports || AppState.reports.length === 0) {
    showToast('ยังไม่มีข้อมูลรายงานยอดขายสำหรับพิมพ์', 'warning');
    return;
  }

  const rep = AppState.reports.find(r => r.shopId === shopId);
  if (!rep) {
    showToast('ไม่พบข้อมูลรายงานของร้านค้านี้', 'warning');
    return;
  }

  const printableEl = document.getElementById('pdf-viewer-printable-content');
  const titleEl = document.getElementById('pdf-viewer-title');
  if (titleEl) {
    titleEl.textContent = `พรีวิวเอกสารรายงาน: ${rep.shopName} (${rep.shopId})`;
  }

  const nowThaiStr = formatThaiDateTimeFrontend(new Date());
  const isStockShop = rep.hasStock;
  const txList = rep.transactions || [];
  const stockList = rep.stockReport || [];
  const prof = rep.profitSummary || {
    totalRevenue: rep.totalSales || 0,
    totalSoldCost: 0,
    totalRealizedProfit: 0,
    profitMarginPercent: 0,
    totalStockCostValue: 0,
    totalStockRetailValue: 0,
    totalStockProjectedProfit: 0
  };

  const schoolLogoUrl = '../../assets/school-logo.png';
  const shopOwner = rep.ownerName || (AppState.shops.find(s => s.shopId === rep.shopId) ? AppState.shops.find(s => s.shopId === rep.shopId).ownerName : '') || '-';

  if (printableEl) {
    printableEl.innerHTML = `
      <!-- Header -->
      <div class="doc-header-row">
        <img src="${schoolLogoUrl}" alt="School Logo" class="doc-school-logo">
        <div style="flex: 1;">
          <h2 class="doc-title-main">โรงเรียนสีตบุตรบำรุง</h2>
          <div class="doc-title-sub">รายงานสรุปยอดขายและการดำเนินงานร้านค้าสวัสดิการ</div>
        </div>
      </div>

      <!-- Shop & Date Info -->
      <div class="doc-meta-grid">
        <div><b>ชื่อร้านค้า:</b> ${rep.shopName}</div>
        <div><b>รหัสร้านค้า:</b> ${rep.shopId}</div>
        <div><b>หมวดหมู่:</b> ${rep.category}</div>
        <div><b>ประเภทร้าน:</b> ${isStockShop ? 'แบบที่ 2 (ร้านค้า + สต็อกสินค้า)' : 'แบบที่ 1 (ร้านค้าทั่วไป)'}</div>
        <div><b>ผู้รับผิดชอบร้าน:</b> ${shopOwner}</div>
        <div><b>วันที่ออกเอกสาร:</b> ${nowThaiStr}</div>
      </div>

      <!-- Summary KPI Boxes -->
      <div class="doc-summary-cards" style="grid-template-columns: repeat(${isStockShop ? '4' : '2'}, 1fr);">
        <div class="doc-summary-card">
          <div class="doc-summary-label">ยอดขายรวมสุทธิ</div>
          <div class="doc-summary-val" style="color: #0f2557;">฿${rep.totalSales.toLocaleString('th-TH', {minimumFractionDigits: 2})}</div>
        </div>
        <div class="doc-summary-card">
          <div class="doc-summary-label">จำนวนบิลที่ชำระ</div>
          <div class="doc-summary-val" style="color: #2563eb;">${rep.billCount} บิล</div>
        </div>
        ${isStockShop ? `
          <div class="doc-summary-card">
            <div class="doc-summary-label">ต้นทุนสินค้าที่ขาย</div>
            <div class="doc-summary-val" style="color: #b45309;">฿${prof.totalSoldCost.toLocaleString('th-TH', {minimumFractionDigits: 2})}</div>
          </div>
          <div class="doc-summary-card">
            <div class="doc-summary-label">กำไรขั้นต้น (${prof.profitMarginPercent.toFixed(1)}%)</div>
            <div class="doc-summary-val" style="color: #047857;">฿${prof.totalRealizedProfit.toLocaleString('th-TH', {minimumFractionDigits: 2})}</div>
          </div>
        ` : ''}
      </div>

      <!-- Section 1: Transactions Table -->
      <div style="margin-bottom: 22px;">
        <div style="font-weight: 700; font-size: 0.92rem; color: #0f2557; margin-bottom: 8px; border-left: 3.5px solid #0f2557; padding-left: 8px;">
          1. บันทึกรายการชำระเงินรายบุคคล (Transactions Log)
        </div>
        ${txList.length === 0 ? `
          <div style="text-align: center; color: #64748b; padding: 14px; border: 1px dashed #cbd5e1; border-radius: 4px; font-size: 0.85rem;">
            ไม่มีรายการเคลื่อนไหวชำระเงิน
          </div>
        ` : `
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width: 35px; text-align: center;">ที่</th>
                <th style="width: 130px;">วัน-เวลา</th>
                <th style="width: 85px;">รหัสผู้ซื้อ</th>
                <th>ชื่อ-สกุล</th>
                <th style="width: 80px;">ประเภท</th>
                <th style="width: 95px;">Card UID</th>
                ${isStockShop ? '<th>รายการสินค้า</th>' : ''}
                <th style="text-align: right; width: 85px;">จำนวนเงิน</th>
              </tr>
            </thead>
            <tbody>
              ${txList.map((t, idx) => `
                <tr>
                  <td style="text-align: center; color: #64748b;">${idx + 1}</td>
                  <td style="font-size: 0.78rem;">${formatThaiDateTimeFrontend(t.time)}</td>
                  <td><b>${t.payerId}</b></td>
                  <td>${t.payerName}</td>
                  <td>${t.payerType}</td>
                  <td style="font-family: monospace; font-size: 0.78rem;">${t.cardUid}</td>
                  ${isStockShop ? `<td style="font-size: 0.78rem;">${t.itemsSummary || '-'}</td>` : ''}
                  <td style="text-align: right; font-weight: 700;">฿${Number(t.amount).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="background: #e2e8f0; font-weight: 700;">
                <td colspan="${isStockShop ? '7' : '6'}" style="text-align: right;">รวมยอดเงินทั้งสิ้น:</td>
                <td style="text-align: right; font-weight: 800; color: #0f2557;">฿${rep.totalSales.toLocaleString('th-TH', {minimumFractionDigits: 2})}</td>
              </tr>
            </tfoot>
          </table>
        `}
      </div>

      <!-- Section 2: Stock Breakdown (if stock shop) -->
      ${(isStockShop && stockList.length > 0) ? `
        <div style="margin-bottom: 22px;">
          <div style="font-weight: 700; font-size: 0.92rem; color: #0f2557; margin-bottom: 8px; border-left: 3.5px solid #0f2557; padding-left: 8px;">
            2. ตารางวิเคราะห์ยอดขายและสถานะสต็อกสินค้าคงเหลือ
          </div>
          <table class="doc-table">
            <thead>
              <tr>
                <th>รหัส SKU</th>
                <th>ชื่อสินค้า</th>
                <th>หมวดหมู่</th>
                <th style="text-align: right;">ทุน</th>
                <th style="text-align: right;">ขาย</th>
                <th style="text-align: right;">กำไร/ชิ้น</th>
                <th style="text-align: center;">ขายได้</th>
                <th style="text-align: right;">กำไรที่ได้</th>
                <th style="text-align: center;">คงเหลือ</th>
                <th style="text-align: right;">กำไรในสต็อก</th>
              </tr>
            </thead>
            <tbody>
              ${stockList.map(item => `
                <tr>
                  <td style="font-family: monospace; font-size: 0.78rem;">${item.sku}</td>
                  <td><b>${item.name}</b></td>
                  <td>${item.category}</td>
                  <td style="text-align: right;">฿${Number(item.costPrice).toFixed(2)}</td>
                  <td style="text-align: right;">฿${Number(item.price).toFixed(2)}</td>
                  <td style="text-align: right; color: #0f2557;">+฿${Number(item.profitPerUnit || 0).toFixed(2)}</td>
                  <td style="text-align: center;">${item.soldQty} ${item.unit}</td>
                  <td style="text-align: right; font-weight: 700; color: #047857;">+฿${Number(item.soldGrossProfit || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</td>
                  <td style="text-align: center; font-weight: 600;">${item.remainingStock} ${item.unit}</td>
                  <td style="text-align: right; font-weight: 700; color: #1d4ed8;">+฿${Number(item.stockProjectedProfit || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr style="background: #e2e8f0; font-weight: 700;">
                <td colspan="6" style="text-align: right;">รวมทั้งสิ้น:</td>
                <td style="text-align: center;">${stockList.reduce((sum, i) => sum + i.soldQty, 0)} ชิ้น</td>
                <td style="text-align: right; color: #047857;">+฿${stockList.reduce((sum, i) => sum + (i.soldGrossProfit || 0), 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</td>
                <td style="text-align: center;">${stockList.reduce((sum, i) => sum + i.remainingStock, 0)} ชิ้น</td>
                <td style="text-align: right; color: #1d4ed8;">+฿${stockList.reduce((sum, i) => sum + (i.stockProjectedProfit || 0), 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      ` : ''}
    `;
  }

  openModal('modal-report-pdf-viewer');
}

function printReportPdfViewer() {
  const content = document.getElementById('pdf-viewer-printable-content');
  if (!content) {
    showToast('ไม่พบข้อมูลเอกสารสำหรับพิมพ์', 'warning');
    return;
  }

  // สร้างหรือใช้ iframe สำหรับพิมพ์โดยเฉพาะ (แก้ปัญหาหน้าว่าง 100%)
  let printIframe = document.getElementById('app-print-helper-iframe');
  if (!printIframe) {
    printIframe = document.createElement('iframe');
    printIframe.id = 'app-print-helper-iframe';
    printIframe.style.position = 'fixed';
    printIframe.style.right = '0';
    printIframe.style.bottom = '0';
    printIframe.style.width = '0';
    printIframe.style.height = '0';
    printIframe.style.border = '0';
    printIframe.style.visibility = 'hidden';
    document.body.appendChild(printIframe);
  }

  const iframeDoc = printIframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>รายงานยอดขาย - โรงเรียนสีตบุตรบำรุง</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;
          color: #1e293b;
          background: #ffffff;
          padding: 0;
          margin: 0;
          font-size: 13px;
          line-height: 1.5;
        }
        .doc-header-row {
          display: flex;
          align-items: center;
          gap: 16px;
          border-bottom: 2.5px solid #0f2557;
          padding-bottom: 14px;
          margin-bottom: 16px;
        }
        .doc-school-logo {
          width: 60px;
          height: 60px;
          object-fit: contain;
        }
        .doc-title-main {
          font-size: 19px;
          font-weight: 700;
          color: #0f2557;
          margin: 0;
        }
        .doc-title-sub {
          font-size: 14px;
          font-weight: 600;
          color: #334155;
        }
        .doc-meta-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 10px 14px;
          font-size: 12px;
          margin-bottom: 16px;
        }
        .doc-summary-cards {
          display: grid;
          gap: 10px;
          margin-bottom: 18px;
        }
        .doc-summary-card {
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 8px 12px;
          text-align: center;
        }
        .doc-summary-label {
          font-size: 11px;
          color: #475569;
          font-weight: 600;
        }
        .doc-summary-val {
          font-size: 16px;
          font-weight: 700;
          color: #0f2557;
          margin-top: 2px;
        }
        .doc-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 18px;
          font-size: 11.5px;
        }
        .doc-table th {
          background: #0f2557 !important;
          color: #ffffff !important;
          padding: 6px 8px;
          font-weight: 600;
          border: 1px solid #0f2557;
          text-align: left;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .doc-table td {
          padding: 6px 8px;
          border: 1px solid #cbd5e1;
          color: #1e293b;
        }
        .doc-table tr:nth-child(even) {
          background: #f8fafc;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        @page {
          size: A4 portrait;
          margin: 8mm;
        }
      </style>
    </head>
    <body>
      ${content.innerHTML}
    </body>
    </html>
  `);
  iframeDoc.close();

  // รอโหลดเนื้อหาและรูปภาพเล็กน้อยก่อนเรียกคำสั่งพิมพ์
  setTimeout(() => {
    try {
      printIframe.contentWindow.focus();
      printIframe.contentWindow.print();
    } catch (e) {
      console.warn('Iframe print fallback to window.print():', e);
      window.print();
    }
  }, 400);
}

/* ==========================================================================
   SHOP MANAGEMENT & STOCK MODAL CONTROLLER
   ========================================================================== */
function renderShopsTable() {
  const tbody = document.getElementById('shops-table-body');
  if (!tbody) return;

  tbody.innerHTML = AppState.shops.map(s => `
    <tr>
      <td><code>${s.shopId}</code></td>
      <td><b>${s.name}</b></td>
      <td>${s.category}</td>
      <td>
        <span class="tag-shop-type ${s.hasStock ? 'stock' : 'general'}">
          ${s.hasStock ? 'แบบที่ 2: ร้านค้า + สต็อก (ตัดสต็อก)' : 'แบบที่ 1: ร้านค้าทั่วไป (คิดเงินตามยอด)'}
        </span>
      </td>
      <td>${s.ownerName || '-'}</td>
      <td style="text-align: center; white-space: nowrap;">
        ${s.hasStock ? `
          <button class="btn btn-subtle" style="padding: 5px 11px; font-size: 0.78rem; margin-right: 6px; background: #e0f2fe; color: #0369a1; border-color: #bae6fd;" onclick="openManageStockModal('${s.shopId}')">
            <svg class="svg-icon" style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            จัดการสินค้า & สต็อก
          </button>
        ` : ''}
        <button class="btn btn-subtle" style="padding: 5px 10px; font-size: 0.78rem; margin-right: 6px; background: #ecfdf5; color: #047857; border-color: #a7f3d0; display: inline-flex; align-items: center; gap: 4px;" onclick="openImportQrModal('${s.shopId}')">
          <svg class="svg-icon" style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="none">
            <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" stroke="#047857" stroke-width="1.8" stroke-linecap="round"/>
            <rect width="4" height="4" x="6" y="6" rx="1" fill="#047857"/>
            <rect width="4" height="4" x="14" y="6" rx="1" fill="#047857"/>
            <rect width="4" height="4" x="6" y="14" rx="1" fill="#047857"/>
            <rect width="4" height="4" x="14" y="14" rx="1" fill="#10b981"/>
          </svg>
          ${s.qrCodeUrl ? 'แก้ไข QR Code' : 'นำเข้า QR Code'}
        </button>
        <button class="btn btn-primary" style="padding: 5px 12px; font-size: 0.78rem; margin-right: 6px;" onclick="openPosForShop('${s.shopId}')">
          <svg class="svg-icon" style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="9" cy="21" r="1"></circle>
            <circle cx="20" cy="21" r="1"></circle>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
          </svg>
          เปิดจุดคิดเงิน POS
        </button>
        <button class="btn btn-subtle" style="padding: 5px 10px; font-size: 0.78rem; margin-right: 6px;" onclick="openEditShopModal('${s.shopId}')">
          <svg class="svg-icon" style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
          แก้ไข
        </button>
        <button class="btn" style="padding: 5px 10px; font-size: 0.78rem; background: var(--status-danger-bg); color: var(--status-danger-text);" onclick="deleteShop('${s.shopId}')">
          ลบ
        </button>
      </td>
    </tr>
  `).join('');
}

function openAddShopModal() {
  document.getElementById('shop-input-id').value = '';
  document.getElementById('shop-input-name').value = '';
  document.getElementById('shop-input-category').value = '';
  document.getElementById('shop-input-owner').value = '';
  
  clearShopQrImage();
  selectShopTypeInModal(false);

  const title = document.getElementById('modal-shop-title');
  if (title) title.textContent = 'เพิ่มร้านค้าใหม่ในระบบ';
  const btn = document.getElementById('btn-submit-shop');
  if (btn) btn.textContent = 'บันทึกร้านค้า';

  openModal('modal-add-shop');
}

function openEditShopModal(shopId) {
  const shop = AppState.shops.find(s => s.shopId === shopId);
  if (!shop) return;

  document.getElementById('shop-input-id').value = shop.shopId;
  document.getElementById('shop-input-name').value = shop.name;
  document.getElementById('shop-input-category').value = shop.category || '';
  document.getElementById('shop-input-owner').value = shop.ownerName || '';
  
  if (shop.qrCodeUrl) {
    setShopQrImagePreview(shop.qrCodeUrl);
    const urlInput = document.getElementById('shop-input-qr-url');
    if (urlInput && shop.qrCodeUrl.startsWith('http')) urlInput.value = shop.qrCodeUrl;
  } else {
    clearShopQrImage();
  }

  selectShopTypeInModal(shop.hasStock);

  const title = document.getElementById('modal-shop-title');
  if (title) title.textContent = `แก้ไขข้อมูลร้านค้า (${shop.name})`;
  const btn = document.getElementById('btn-submit-shop');
  if (btn) btn.textContent = 'บันทึกการแก้ไข';

  openModal('modal-add-shop');
}

function selectShopTypeInModal(hasStock) {
  AppState.modalShopHasStock = hasStock;
  const cardGen = document.getElementById('card-type-general');
  const cardStock = document.getElementById('card-type-stock');

  if (hasStock) {
    if (cardGen) cardGen.classList.remove('selected');
    if (cardStock) cardStock.classList.add('selected');
  } else {
    if (cardGen) cardGen.classList.add('selected');
    if (cardStock) cardStock.classList.remove('selected');
  }
}

function handleShopQrFileSelected(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxDim = 600;
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setShopQrImagePreview(compressedDataUrl);
      const urlInput = document.getElementById('shop-input-qr-url');
      if (urlInput) urlInput.value = '';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleShopQrUrlInput(url) {
  const cleanUrl = (url || '').trim();
  if (cleanUrl) {
    setShopQrImagePreview(cleanUrl);
  } else {
    clearShopQrImage();
  }
}

function setShopQrImagePreview(src) {
  const previewTag = document.getElementById('shop-qr-preview-tag');
  const emptyText = document.getElementById('shop-qr-empty-text');
  const dataInput = document.getElementById('shop-input-qr-data');
  const btnClear = document.getElementById('btn-clear-shop-qr');

  if (previewTag && src) {
    previewTag.src = src;
    previewTag.style.display = 'block';
  }
  if (emptyText) emptyText.style.display = 'none';
  if (dataInput) dataInput.value = src || '';
  if (btnClear) btnClear.style.display = 'inline-flex';
}

function clearShopQrImage() {
  const fileInput = document.getElementById('shop-qr-file-input');
  const urlInput = document.getElementById('shop-input-qr-url');
  const dataInput = document.getElementById('shop-input-qr-data');
  const previewTag = document.getElementById('shop-qr-preview-tag');
  const emptyText = document.getElementById('shop-qr-empty-text');
  const btnClear = document.getElementById('btn-clear-shop-qr');

  if (fileInput) fileInput.value = '';
  if (urlInput) urlInput.value = '';
  if (dataInput) dataInput.value = '';
  if (previewTag) {
    previewTag.src = '';
    previewTag.style.display = 'none';
  }
  if (emptyText) emptyText.style.display = 'block';
  if (btnClear) btnClear.style.display = 'none';
}

function submitSaveShop() {
  const shopId = document.getElementById('shop-input-id').value.trim();
  const name = document.getElementById('shop-input-name').value.trim();
  const category = document.getElementById('shop-input-category').value.trim() || 'ทั่วไป';
  const owner = document.getElementById('shop-input-owner').value.trim();
  const hasStock = AppState.modalShopHasStock;
  const qrCodeUrl = (document.getElementById('shop-input-qr-data').value || document.getElementById('shop-input-qr-url').value || '').trim();

  if (!name) {
    showToast('กรุณาระบุชื่อร้านค้า', 'warning');
    return;
  }

  const payload = {
    shopId: shopId || undefined,
    name,
    category,
    hasStock: hasStock,
    ownerName: owner,
    status: 'ACTIVE',
    qrCodeUrl: qrCodeUrl
  };

  const btn = document.getElementById('btn-submit-shop');
  if (btn) btn.textContent = 'กำลังบันทึก...';

  if (typeof google === 'undefined' || !google.script) {
    if (shopId) {
      const idx = AppState.shops.findIndex(s => s.shopId === shopId);
      if (idx !== -1) AppState.shops[idx] = { ...AppState.shops[idx], ...payload };
    } else {
      AppState.shops.push({ shopId: `SHOP-${Date.now()}`, ...payload });
    }
    renderPosShopSelectionGrid();
    renderShopsTable();
    closeModal('modal-add-shop');
    showToast(shopId ? 'แก้ไขข้อมูลร้านค้าสำเร็จ' : 'เพิ่มร้านค้าสำเร็จ', 'success');
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      closeModal('modal-add-shop');
      showToast(shopId ? 'แก้ไขข้อมูลร้านค้าสำเร็จ' : 'เพิ่มร้านค้าสำเร็จ', 'success');
      loadInitialData();
    })
    .withFailureHandler(err => {
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'danger');
      if (btn) btn.textContent = shopId ? 'บันทึกการแก้ไข' : 'บันทึกร้านค้า';
    })
    .apiSaveShop(payload);
}

function deleteShop(shopId) {
  if (!confirm(`คุณต้องการลบร้านค้ารหัส ${shopId} หรือไม่?`)) return;

  if (typeof google === 'undefined' || !google.script) {
    AppState.shops = AppState.shops.filter(s => s.shopId !== shopId);
    renderPosShopSelectionGrid();
    renderShopsTable();
    showToast('ลบร้านค้าเรียบร้อยแล้ว', 'success');
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success) {
        showToast('ลบร้านค้าเรียบร้อยแล้ว', 'success');
        loadInitialData();
      } else {
        showToast('ไม่สามารถลบร้านค้าได้: ' + (res ? (res.error || res.message) : 'ไม่ทราบสาเหตุ'), 'danger');
      }
    })
    .withFailureHandler(err => {
      showToast('เกิดข้อผิดพลาดในการลบร้านค้า: ' + err.message, 'danger');
    })
    .apiDeleteShop(shopId);
}

/* ==========================================================================
   PRODUCT & STOCK MANAGEMENT (แบบที่ 2)
   ========================================================================== */
AppState.managingShopId = null;
AppState.shopStockList = [];

function openManageStockModal(shopId) {
  AppState.managingShopId = shopId;
  AppState.stockFilter = 'ALL';
  AppState.stockSearch = '';

  const searchInput = document.getElementById('stock-search-input');
  if (searchInput) searchInput.value = '';

  updateStockFilterTabStyles('ALL');

  const shop = AppState.shops.find(s => s.shopId === shopId);
  const shopName = shop ? shop.name : shopId;

  const titleEl = document.getElementById('modal-stock-shop-name');
  if (titleEl) titleEl.textContent = `ร้านค้า: ${shopName} (รหัส: ${shopId})`;

  loadAndRenderShopStock(shopId);
  openModal('modal-manage-shop-stock');
}

function updateStockFilterTabStyles(activeType) {
  const styles = {
    ALL: {
      active: { bg: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #3b82f6 100%)', color: '#ffffff', border: '1.5px solid #60a5fa', shadow: '0 4px 14px rgba(37,99,235,0.38)' },
      inactive: { bg: '#eff6ff', color: '#1e40af', border: '1.5px solid #bfdbfe', shadow: '0 2px 4px rgba(37,99,235,0.08)' }
    },
    LOW: {
      active: { bg: 'linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%)', color: '#ffffff', border: '1.5px solid #fbbf24', shadow: '0 4px 14px rgba(217,119,6,0.38)' },
      inactive: { bg: '#fffbeb', color: '#92400e', border: '1.5px solid #fde68a', shadow: '0 2px 4px rgba(245,158,11,0.08)' }
    },
    OUT: {
      active: { bg: 'linear-gradient(135deg, #991b1b 0%, #dc2626 50%, #ef4444 100%)', color: '#ffffff', border: '1.5px solid #f87171', shadow: '0 4px 14px rgba(220,38,38,0.4)' },
      inactive: { bg: '#fff5f5', color: '#991b1b', border: '1.5px solid #fecaca', shadow: '0 2px 4px rgba(239,68,68,0.08)' }
    }
  };

  ['ALL', 'LOW', 'OUT'].forEach(t => {
    const btn = document.getElementById(`tab-stock-${t.toLowerCase()}`);
    if (btn && styles[t]) {
      const isAct = (t === activeType);
      const cfg = isAct ? styles[t].active : styles[t].inactive;
      btn.style.setProperty('background', cfg.bg, 'important');
      btn.style.setProperty('color', cfg.color, 'important');
      btn.style.setProperty('border', cfg.border, 'important');
      btn.style.setProperty('box-shadow', cfg.shadow, 'important');
      btn.style.setProperty('border-radius', '22px', 'important');
      btn.style.setProperty('display', 'inline-flex', 'important');
      btn.style.setProperty('flex-direction', 'row', 'important');
      btn.style.setProperty('align-items', 'center', 'important');
      btn.style.setProperty('justify-content', 'center', 'important');
      btn.style.setProperty('white-space', 'nowrap', 'important');
      btn.style.setProperty('line-height', '1', 'important');
      btn.style.setProperty('appearance', 'none', 'important');
      btn.style.setProperty('-webkit-appearance', 'none', 'important');
      if (isAct) btn.classList.add('active');
      else btn.classList.remove('active');
    }
  });
}

function setStockFilter(filterType) {
  AppState.stockFilter = filterType;
  updateStockFilterTabStyles(filterType);
  renderManageStockTable();
}

function handleStockSearchInput(kw) {
  AppState.stockSearch = (kw || '').trim().toLowerCase();
  renderManageStockTable();
}

function loadAndRenderShopStock(shopId) {
  const tbody = document.getElementById('manage-stock-tbody');
  const countEl = document.getElementById('stock-items-count');
  if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 20px;">กำลังโหลดรายการสินค้า...</td></tr>`;

  if (typeof google === 'undefined' || !google.script) {
    AppState.shopStockList = AppState.products.filter(p => p.shopId === shopId);
    renderManageStockTable();
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success) {
        AppState.shopStockList = res.data || [];
        renderManageStockTable();
      } else {
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--status-danger-text); padding: 20px;">ไม่สามารถโหลดสินค้าได้</td></tr>`;
      }
    })
    .withFailureHandler(err => {
      if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--status-danger-text); padding: 20px;">เกิดข้อผิดพลาด: ${err.message}</td></tr>`;
    })
    .apiGetProducts(shopId);
}

function renderManageStockTable() {
  const tbody = document.getElementById('manage-stock-tbody');
  const countEl = document.getElementById('stock-items-count');
  if (!tbody) return;

  const rawProds = AppState.shopStockList || [];

  const isLowStockProd = (p) => {
    const s = Number(p.stock || 0);
    if (s <= 0) return false;
    const it = (AppState.lowStockItems || []).find(i => i.sku === p.sku);
    if (it) return !it.isOutOfStock;
    return s <= 10;
  };

  // อัปเดตตัวเลขบน Tab Counts
  const countAll = rawProds.length;
  const countOut = rawProds.filter(p => Number(p.stock || 0) <= 0).length;
  const countLow = rawProds.filter(p => isLowStockProd(p)).length;

  const tabAllEl = document.getElementById('stock-tab-count-all');
  const tabLowEl = document.getElementById('stock-tab-count-low');
  const tabOutEl = document.getElementById('stock-tab-count-out');
  if (tabAllEl) tabAllEl.textContent = countAll;
  if (tabLowEl) tabLowEl.textContent = countLow;
  if (tabOutEl) tabOutEl.textContent = countOut;

  // กรองตาม Filter Tab
  let prods = rawProds;
  if (AppState.stockFilter === 'LOW') {
    prods = prods.filter(p => isLowStockProd(p));
  } else if (AppState.stockFilter === 'OUT') {
    prods = prods.filter(p => Number(p.stock || 0) <= 0);
  }

  // กรองตามคำค้นหา
  if (AppState.stockSearch) {
    const kw = AppState.stockSearch;
    prods = prods.filter(p => 
      String(p.name || '').toLowerCase().includes(kw) || 
      String(p.sku || '').toLowerCase().includes(kw) ||
      String(p.category || '').toLowerCase().includes(kw)
    );
  }

  if (countEl) countEl.textContent = prods.length;

  if (prods.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 30px;">
          ${rawProds.length === 0 
            ? `ยังไม่มีรายการสินค้าในร้านนี้ <br><button class="btn btn-primary" style="margin-top: 10px; font-size: 0.8rem;" onclick="openAddProductForCurrentShop()">+ เพิ่มสินค้าชิ้นแรก</button>`
            : `ไม่พบรายการสินค้าที่ตรงกับเงื่อนไขการค้นหา/ตัวกรอง`
          }
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = prods.map(p => {
    const profitPerUnit = (Number(p.price) || 0) - (Number(p.costPrice) || 0);
    const stockNum = Number(p.stock || 0);
    const isOut = stockNum <= 0;
    const isCrit = stockNum > 0 && stockNum <= 5;
    const isLow = stockNum > 5 && stockNum <= 10;
    const isWarningOrCrit = isCrit || isLow;

    return `
    <tr style="${isOut ? 'background: #fff5f5;' : (isCrit ? 'background: #fffdf5;' : (isLow ? 'background: #f0fdf4;' : ''))}">
      <td><code>${p.sku}</code></td>
      <td>
        <div style="display: flex; align-items: center; gap: 10px;">
          ${p.imageUrl ? `
            <img src="${p.imageUrl}" class="stock-thumb-img" alt="${p.name}">
          ` : `
            <div class="stock-thumb-img">
              <svg class="svg-icon" style="width: 20px; height: 20px; opacity: 0.4;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                <circle cx="9" cy="9" r="2"/>
                <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
              </svg>
            </div>
          `}
          <div>
            <b>${p.name}</b>
            <div style="font-size: 0.78rem; color: var(--text-muted); display: flex; align-items: center; gap: 6px; margin-top: 2px; flex-wrap: wrap;">
              <span>${p.category || 'ทั่วไป'}</span>
              ${isOut 
                ? `<span class="badge-out-tag" style="display: inline-flex; align-items: center; gap: 4px;"><svg style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#ef4444"/><path d="M8 8l8 8m0-8L8 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg> หมดสต็อก (0 ชิ้น)</span>` 
                : (isCrit
                  ? `<span class="badge-low-tag" style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; display: inline-flex; align-items: center; gap: 4px;"><svg style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none"><path d="M12 3l10 18H2L12 3z" fill="#dc2626"/><line x1="12" y1="9" x2="12" y2="13" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="#fff"/></svg> วิกฤต (เหลือ ${stockNum} ${p.unit || 'ชิ้น'})</span>`
                  : (isLow 
                    ? `<span class="badge-low-tag" style="display: inline-flex; align-items: center; gap: 4px;"><svg style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none"><path d="M12 3l10 18H2L12 3z" fill="#f59e0b"/><line x1="12" y1="9" x2="12" y2="13" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="#fff"/></svg> ใกล้หมด (เหลือ ${stockNum} ${p.unit || 'ชิ้น'})</span>` 
                    : `<span class="badge-ok-tag" style="display: inline-flex; align-items: center; gap: 4px;"><svg style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#10b981"/><path d="M7 12.5l3.5 3.5 7-7" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg> สต็อกปกติ (${stockNum} ${p.unit || 'ชิ้น'})</span>`
                  )
                )
              }
            </div>
          </div>
        </div>
      </td>
      <td style="font-weight: 700; color: var(--primary-700);">฿${Number(p.price).toFixed(2)}</td>
      <td style="color: var(--text-muted);">
        ฿${Number(p.costPrice || 0).toFixed(2)}
        <div style="font-size: 0.74rem; color: #059669; font-weight: 600;">(กำไร +฿${profitPerUnit.toFixed(2)})</div>
      </td>
      <td style="text-align: center;">
        <div class="stock-adjust-group">
          <button class="stock-btn-qty" onclick="quickAdjustStock('${p.sku}', -1)">-</button>
          <span style="min-width: 45px; text-align: center; font-weight: 700; color: ${isOut ? 'var(--status-danger-text)' : (isLow ? '#b45309' : 'var(--status-success-text)')};">
            ${stockNum}
          </span>
          <button class="stock-btn-qty" onclick="quickAdjustStock('${p.sku}', 1)">+</button>
          <span style="font-size: 0.78rem; color: var(--text-muted); margin-left: 2px;">${p.unit || 'ชิ้น'}</span>
        </div>
      </td>
      <td style="text-align: center; white-space: nowrap;">
        <button class="btn btn-subtle" style="padding: 5px 9px; font-size: 0.76rem; margin-right: 4px; display: inline-flex; align-items: center; gap: 4px;" onclick="openEditProductModal('${p.sku}')" title="แก้ไขข้อมูลสินค้า">
          <svg class="svg-icon" style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          แก้ไข
        </button>
        <button class="btn" style="padding: 5px 9px; font-size: 0.76rem; background: #fff1f2; color: #e11d48; border: 1px solid #fecdd3; display: inline-flex; align-items: center; gap: 4px;" onclick="deleteProduct('${p.sku}')" title="ลบสินค้านี้ออกจากร้าน">
          <svg class="svg-icon" style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          ลบ
        </button>
      </td>
    </tr>
  `;
  }).join('');
}

function quickAdjustStock(sku, delta) {
  const prod = AppState.shopStockList.find(p => p.sku === sku);
  if (!prod) return;

  const newStock = Math.max(0, Number(prod.stock || 0) + delta);
  prod.stock = newStock;
  renderManageStockTable();

  if (typeof google === 'undefined' || !google.script) {
    showToast(`ปรับสต็อก ${prod.name} เป็น ${newStock} ${prod.unit}`, 'success');
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      showToast(`ปรับสต็อก ${prod.name} เป็น ${newStock} ${prod.unit}`, 'success');
      fetchRealtimeDashboard();
      if (AppState.activeShop && AppState.activeShop.shopId === AppState.managingShopId) {
        loadProductsForActiveShop();
      }
    })
    .withFailureHandler(err => {
      showToast('ไม่สามารถปรับสต็อกได้: ' + err.message, 'danger');
      loadAndRenderShopStock(AppState.managingShopId);
    })
    .apiUpdateProductStock(sku, AppState.managingShopId, newStock);
}

/* ==========================================================================
   LOW STOCK COMPREHENSIVE SUMMARY REPORT & MODAL ENGINE
   ========================================================================== */
AppState.summaryFilter = 'ALL';
AppState.summarySearch = '';

function openLowStockSummaryModal() {
  AppState.summaryFilter = 'ALL';
  AppState.summarySearch = '';

  const searchInput = document.getElementById('summary-search-input');
  if (searchInput) searchInput.value = '';

  updateSummaryFilterTabStyles('ALL');

  renderLowStockSummaryTable();
  openModal('modal-low-stock-summary');
}

function updateSummaryFilterTabStyles(activeType) {
  const styles = {
    ALL: {
      active: { bg: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #3b82f6 100%)', color: '#ffffff', border: '1.5px solid #60a5fa', shadow: '0 4px 14px rgba(37,99,235,0.38)' },
      inactive: { bg: '#eff6ff', color: '#1e40af', border: '1.5px solid #bfdbfe', shadow: '0 2px 4px rgba(37,99,235,0.08)' }
    },
    OUT: {
      active: { bg: 'linear-gradient(135deg, #991b1b 0%, #dc2626 50%, #ef4444 100%)', color: '#ffffff', border: '1.5px solid #f87171', shadow: '0 4px 14px rgba(220,38,38,0.4)' },
      inactive: { bg: '#fff5f5', color: '#991b1b', border: '1.5px solid #fecaca', shadow: '0 2px 4px rgba(239,68,68,0.08)' }
    },
    CRITICAL: {
      active: { bg: 'linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%)', color: '#ffffff', border: '1.5px solid #fbbf24', shadow: '0 4px 14px rgba(217,119,6,0.38)' },
      inactive: { bg: '#fffbeb', color: '#92400e', border: '1.5px solid #fde68a', shadow: '0 2px 4px rgba(245,158,11,0.08)' }
    },
    WARNING: {
      active: { bg: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', color: '#ffffff', border: '1.5px solid #38bdf8', shadow: '0 4px 14px rgba(2,132,199,0.38)' },
      inactive: { bg: '#e0f2fe', color: '#0369a1', border: '1.5px solid #bae6fd', shadow: '0 2px 4px rgba(2,132,199,0.08)' }
    }
  };

  ['ALL', 'OUT', 'CRITICAL', 'WARNING'].forEach(t => {
    const btn = document.getElementById(`tab-sum-${t.toLowerCase()}`);
    if (btn && styles[t]) {
      const isAct = (t === activeType);
      const cfg = isAct ? styles[t].active : styles[t].inactive;
      btn.style.setProperty('background', cfg.bg, 'important');
      btn.style.setProperty('color', cfg.color, 'important');
      btn.style.setProperty('border', cfg.border, 'important');
      btn.style.setProperty('box-shadow', cfg.shadow, 'important');
      btn.style.setProperty('border-radius', '22px', 'important');
      btn.style.setProperty('display', 'inline-flex', 'important');
      btn.style.setProperty('flex-direction', 'row', 'important');
      btn.style.setProperty('align-items', 'center', 'important');
      btn.style.setProperty('justify-content', 'center', 'important');
      btn.style.setProperty('white-space', 'nowrap', 'important');
      btn.style.setProperty('line-height', '1', 'important');
      btn.style.setProperty('appearance', 'none', 'important');
      btn.style.setProperty('-webkit-appearance', 'none', 'important');
      if (isAct) btn.classList.add('active');
      else btn.classList.remove('active');
    }
  });
}

function setSummaryFilter(filterType) {
  AppState.summaryFilter = filterType;
  updateSummaryFilterTabStyles(filterType);
  renderLowStockSummaryTable();
}

function handleSummarySearchInput(kw) {
  AppState.summarySearch = (kw || '').trim().toLowerCase();
  renderLowStockSummaryTable();
}

function renderLowStockSummaryTable() {
  const tbody = document.getElementById('low-stock-summary-tbody');
  if (!tbody) return;

  const rawItems = AppState.lowStockItems || [];

  // คำนวณ KPIs ตามสัดส่วนการนำเข้า
  const countOut = rawItems.filter(i => i.isOutOfStock).length;
  const countCritical = rawItems.filter(i => !i.isOutOfStock && (Number(i.remainingPercent) || 0) <= 10).length;
  const countWarning = rawItems.filter(i => !i.isOutOfStock && (Number(i.remainingPercent) || 0) > 10).length;
  const uniqueShops = new Set(rawItems.map(i => i.shopId)).size;

  // อัปเดต KPI Cards
  const kpiOutEl = document.getElementById('sum-kpi-out');
  const kpiCritEl = document.getElementById('sum-kpi-critical');
  const kpiWarnEl = document.getElementById('sum-kpi-warning');
  const kpiShopsEl = document.getElementById('sum-kpi-shops');
  if (kpiOutEl) kpiOutEl.textContent = `${countOut} รายการ`;
  if (kpiCritEl) kpiCritEl.textContent = `${countCritical} รายการ`;
  if (kpiWarnEl) kpiWarnEl.textContent = `${countWarning} รายการ`;
  if (kpiShopsEl) kpiShopsEl.textContent = `${uniqueShops} ร้าน`;

  // อัปเดต Tab Counts
  const tabAllEl = document.getElementById('sum-tab-count-all');
  const tabOutEl = document.getElementById('sum-tab-count-out');
  const tabCritEl = document.getElementById('sum-tab-count-critical');
  const tabWarnEl = document.getElementById('sum-tab-count-warning');
  if (tabAllEl) tabAllEl.textContent = rawItems.length;
  if (tabOutEl) tabOutEl.textContent = countOut;
  if (tabCritEl) tabCritEl.textContent = countCritical;
  if (tabWarnEl) tabWarnEl.textContent = countWarning;

  // กรองตาม Filter (สัดส่วน % ของยอดนำเข้า)
  let filtered = rawItems;
  if (AppState.summaryFilter === 'OUT') {
    filtered = filtered.filter(i => i.isOutOfStock);
  } else if (AppState.summaryFilter === 'CRITICAL') {
    filtered = filtered.filter(i => !i.isOutOfStock && (Number(i.remainingPercent) || 0) <= 10);
  } else if (AppState.summaryFilter === 'WARNING') {
    filtered = filtered.filter(i => !i.isOutOfStock && (Number(i.remainingPercent) || 0) > 10);
  }

  // กรองตาม Search
  if (AppState.summarySearch) {
    const kw = AppState.summarySearch;
    filtered = filtered.filter(i => 
      String(i.name || '').toLowerCase().includes(kw) || 
      String(i.sku || '').toLowerCase().includes(kw) ||
      String(i.shopName || '').toLowerCase().includes(kw) ||
      String(i.category || '').toLowerCase().includes(kw)
    );
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 40px 20px;">
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;">
            <div style="width: 68px; height: 68px; border-radius: 20px; background: linear-gradient(135deg, #ffffff 0%, #ecfdf5 50%, #d1fae5 100%); border: 2px solid #a7f3d0; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(16,185,129,0.22);">
              <svg class="visual-art-svg" style="width: 44px; height: 44px;" viewBox="0 0 48 48" fill="none">
                <defs>
                  <linearGradient id="tbl-empty-grad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#34d399"/>
                    <stop offset="60%" stop-color="#10b981"/>
                    <stop offset="100%" stop-color="#047857"/>
                  </linearGradient>
                </defs>
                <circle cx="24" cy="24" r="18" fill="url(#tbl-empty-grad)" filter="drop-shadow(0 4px 8px rgba(16,185,129,0.35))"/>
                <path d="M15 24.5l6 6 12-12" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <div style="font-size: 1.15rem; font-weight: 800; color: #065f46;">
              ${rawItems.length === 0 ? 'ยอดเยี่ยม! สต็อกสินค้าทุกรายการอยู่ในระดับปกติ สมบูรณ์ 100%' : 'ไม่พบรายการสินค้าที่ตรงกับเงื่อนไขการค้นหา/ตัวกรอง'}
            </div>
            <div style="font-size: 0.85rem; color: #047857; max-width: 480px;">
              ${rawItems.length === 0 ? 'ไม่มีสินค้ารายการใดในระบบที่อยู่ในเกณฑ์ใกล้หมดหรือหมดสต็อกในขณะนี้ • สามารถเลือกจัดการสต็อกสินค้าของแต่ละร้านค้าได้ตามต้องการ' : 'กรุณาลองเปลี่ยนคำค้นหาหรือตัวกรองสถานะด้านบน'}
            </div>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(it => {
    const stockNum = Number(it.stock || 0);
    const totalIntake = Number(it.totalIntake) || stockNum;
    const isOut = it.isOutOfStock;
    const remPercent = Number(it.remainingPercent) || 0;
    const isCrit = !isOut && remPercent <= 10;
    
    let urgencyBadge = '';
    let rowBg = '';
    if (isOut) {
      urgencyBadge = '<span class="badge-urgency-out"> หมดสต็อก</span>';
      rowBg = 'background: #fff5f5;';
    } else if (isCrit) {
      urgencyBadge = `<span class="badge-urgency-critical">วิกฤต (${remPercent}%)</span>`;
      rowBg = 'background: #fffdf5;';
    } else {
      urgencyBadge = `<span class="badge-urgency-warn"> ใกล้หมด (${remPercent}%)</span>`;
    }

    return `
      <tr style="${rowBg}">
        <td>
          <b style="color: var(--primary-900); font-size: 0.85rem;">${it.shopName}</b>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${it.shopId}</div>
        </td>
        <td><code>${it.sku}</code></td>
        <td>
          <div style="display: flex; align-items: center; gap: 8px;">
            ${it.imageUrl ? `
              <img src="${it.imageUrl}" class="stock-thumb-img" alt="${it.name}">
            ` : `
              <div class="stock-thumb-img">
                <svg class="svg-icon" style="width: 18px; height: 18px; opacity: 0.4;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                  <circle cx="9" cy="9" r="2"/>
                </svg>
              </div>
            `}
            <b style="color: var(--text-main); font-size: 0.85rem;">${it.name}</b>
          </div>
        </td>
        <td><span style="font-size: 0.8rem; color: var(--text-secondary);">${it.category || 'ทั่วไป'}</span></td>
        <td style="text-align: right; font-weight: 700; color: var(--primary-700);">฿${Number(it.price || 0).toFixed(2)}</td>
        <td style="text-align: right; color: var(--text-muted); font-size: 0.82rem;">฿${Number(it.costPrice || 0).toFixed(2)}</td>
        <td style="text-align: center;">
          <b style="font-size: 0.95rem; color: ${isOut ? '#dc2626' : (isCrit ? '#d97706' : '#2563eb')};">
            ${stockNum} / ${totalIntake}
          </b>
          <span style="font-size: 0.75rem; color: var(--text-muted); margin-left: 2px;">${it.unit || 'ชิ้น'}</span>
          <div style="font-size: 0.7rem; color: ${isOut ? '#dc2626' : '#64748b'}; font-weight: 500; margin-top: 1px;">
            ${isOut ? 'หมดเกลี้ยง' : `คงเหลือ ${remPercent}% (เกณฑ์ ≤ ${it.threshold})`}
          </div>
        </td>
        <td style="text-align: center;">${urgencyBadge}</td>
        <td style="text-align: center;">
          <button class="btn btn-primary" style="padding: 4px 10px; font-size: 0.76rem; border-radius: var(--radius-xs);" onclick="quickOpenStockFromSummary('${it.shopId}')">
             เติมสต็อก
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function quickOpenStockFromSummary(shopId) {
  closeModal('modal-low-stock-summary');
  openManageStockModal(shopId);
}

function printLowStockSummary() {
  const tableContent = document.getElementById('printable-low-stock-area');
  if (!tableContent) return;

  const nowStr = new Date().toLocaleString('th-TH');
  const printWin = window.open('', '_blank');
  if (!printWin) {
    showToast('กรุณาอนุญาต Pop-up เพื่อพิมพ์เอกสาร', 'warning');
    return;
  }

  printWin.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>รายงานสรุปรายการสินค้าใกล้หมดสต็อก - โรงเรียนสีตบุตรบำรุง</title>
        <link href="https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          * { box-sizing: border-box; }
          body {
            font-family: 'TH Sarabun New', 'TH SarabunPSK', 'TH Sarabun PSK', 'Sarabun', sans-serif;
            margin: 0;
            padding: 0;
            color: #1e293b;
            font-size: 11.5px;
            line-height: 1.45;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #0f2557;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }
          .header h2 { margin: 0; color: #0f2557; font-size: 16px; }
          .header p { margin: 4px 0 0 0; font-size: 0.85rem; color: #64748b; }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.82rem;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 6px 8px;
          }
          th {
            background-color: #0f2557 !important;
            color: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          tr:nth-child(even) {
            background: #f8fafc !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .badge-out { color: #dc2626; font-weight: bold; }
          .badge-crit { color: #d97706; font-weight: bold; }
          .badge-warn { color: #2563eb; font-weight: bold; }
          button { display: none !important; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>โรงเรียนสีตบุตรบำรุง - รายงานสรุปสินค้าใกล้หมดสต็อก & ต้องสั่งซื้อเติม</h2>
          <p>พิมพ์เมื่อวันที่: ${nowStr} | เกณฑ์สต็อกต่ำ: ≤ 10 ชิ้น</p>
        </div>
        ${tableContent.innerHTML}
        <script>
          window.onload = function() { window.print(); }
        <\/script>
      </body>
    </html>
  `);
  printWin.document.close();
}

/* ==========================================================================
   PRODUCT IMAGE UPLOAD & RESIZE ENGINE
   ========================================================================== */
function handleProductImageFileSelected(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      // ปรับขนาดรูปภาพอัตโนมัติให้พอดี ไม่เกิน 260px เพื่อความรวดเร็วสูงสุด
      const canvas = document.createElement('canvas');
      const maxDim = 260;
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      setProductImagePreview(compressedDataUrl);
      document.getElementById('prod-input-image-url').value = '';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleProductImageUrlInput(url) {
  const cleanUrl = (url || '').trim();
  if (cleanUrl) {
    setProductImagePreview(cleanUrl);
  } else {
    clearProductImage();
  }
}

function setProductImagePreview(src) {
  const previewTag = document.getElementById('prod-img-preview-tag');
  const emptyText = document.getElementById('prod-img-empty-text');
  const dataInput = document.getElementById('prod-input-image-data');
  const btnClear = document.getElementById('btn-clear-prod-img');

  if (previewTag && src) {
    previewTag.src = src;
    previewTag.style.display = 'block';
  }
  if (emptyText) emptyText.style.display = 'none';
  if (dataInput) dataInput.value = src || '';
  if (btnClear) btnClear.style.display = 'inline-flex';
}

function clearProductImage() {
  const fileInput = document.getElementById('prod-file-input');
  const urlInput = document.getElementById('prod-input-image-url');
  const dataInput = document.getElementById('prod-input-image-data');
  const previewTag = document.getElementById('prod-img-preview-tag');
  const emptyText = document.getElementById('prod-img-empty-text');
  const btnClear = document.getElementById('btn-clear-prod-img');

  if (fileInput) fileInput.value = '';
  if (urlInput) urlInput.value = '';
  if (dataInput) dataInput.value = '';
  if (previewTag) {
    previewTag.src = '';
    previewTag.style.display = 'none';
  }
  if (emptyText) emptyText.style.display = 'block';
  if (btnClear) btnClear.style.display = 'none';
}

function openAddProductForCurrentShop() {
  const currentShopId = AppState.managingShopId || (AppState.activeShop ? AppState.activeShop.shopId : (AppState.shops[0] ? AppState.shops[0].shopId : ''));
  const currentShop = AppState.shops.find(s => s.shopId === currentShopId);
  const currentShopName = currentShop ? currentShop.name : currentShopId;

  document.getElementById('prod-input-sku').value = '';
  document.getElementById('prod-input-shop-id').value = currentShopId;
  document.getElementById('prod-input-name').value = '';
  document.getElementById('prod-input-price').value = '';
  document.getElementById('prod-input-cost').value = '';
  document.getElementById('prod-input-stock').value = '50';
  document.getElementById('prod-input-unit').value = 'ชิ้น';
  document.getElementById('prod-input-category').value = '';

  clearProductImage();

  const titleEl = document.getElementById('modal-prod-title');
  if (titleEl) titleEl.textContent = 'เพิ่มสินค้าใหม่ในสต็อก';
  const displayShopEl = document.getElementById('prod-modal-shop-display');
  if (displayShopEl) displayShopEl.textContent = `ร้านค้า: ${currentShopName} (รหัส: ${currentShopId})`;
  const btn = document.getElementById('btn-submit-prod');
  if (btn) btn.textContent = 'บันทึกสินค้า';

  openModal('modal-add-product');
}

function openEditProductModal(sku) {
  const prod = AppState.shopStockList.find(p => p.sku === sku) || AppState.products.find(p => p.sku === sku);
  if (!prod) return;

  const targetShopId = prod.shopId || AppState.managingShopId || (AppState.activeShop ? AppState.activeShop.shopId : '');
  const targetShop = AppState.shops.find(s => s.shopId === targetShopId);
  const targetShopName = targetShop ? targetShop.name : targetShopId;

  document.getElementById('prod-input-sku').value = prod.sku;
  document.getElementById('prod-input-shop-id').value = targetShopId;
  document.getElementById('prod-input-name').value = prod.name;
  document.getElementById('prod-input-price').value = prod.price;
  document.getElementById('prod-input-cost').value = prod.costPrice || 0;
  document.getElementById('prod-input-stock').value = prod.stock;
  document.getElementById('prod-input-unit').value = prod.unit || 'ชิ้น';
  document.getElementById('prod-input-category').value = prod.category || '';

  if (prod.imageUrl) {
    setProductImagePreview(prod.imageUrl);
    const urlInput = document.getElementById('prod-input-image-url');
    if (urlInput && prod.imageUrl.startsWith('http')) urlInput.value = prod.imageUrl;
  } else {
    clearProductImage();
  }

  const titleEl = document.getElementById('modal-prod-title');
  if (titleEl) titleEl.textContent = `แก้ไขข้อมูลสินค้า (${prod.name})`;
  const displayShopEl = document.getElementById('prod-modal-shop-display');
  if (displayShopEl) displayShopEl.textContent = `ร้านค้า: ${targetShopName} (รหัส: ${targetShopId})`;
  const btn = document.getElementById('btn-submit-prod');
  if (btn) btn.textContent = 'บันทึกการแก้ไข';

  openModal('modal-add-product');
}

function submitSaveProduct() {
  const sku = document.getElementById('prod-input-sku').value.trim();
  const shopId = document.getElementById('prod-input-shop-id').value.trim();
  const name = document.getElementById('prod-input-name').value.trim();
  const price = parseFloat(document.getElementById('prod-input-price').value);
  const cost = parseFloat(document.getElementById('prod-input-cost').value) || 0;
  const stock = parseInt(document.getElementById('prod-input-stock').value) || 0;
  const unit = document.getElementById('prod-input-unit').value.trim() || 'ชิ้น';
  const category = document.getElementById('prod-input-category').value.trim() || 'ทั่วไป';
  const imageUrl = (document.getElementById('prod-input-image-data').value || '').trim();

  if (!shopId) {
    showToast('ไม่พบรหัสร้านค้า กรุณาเปิดจัดการสินค้าจากร้านที่ต้องการ', 'warning');
    return;
  }

  if (!name || isNaN(price)) {
    showToast('กรุณากรอกชื่อสินค้าและราคาที่ถูกต้อง', 'warning');
    return;
  }

  const payload = {
    sku: sku || undefined,
    shopId,
    name,
    category,
    costPrice: cost,
    price: price,
    stock: stock,
    unit: unit,
    status: 'พร้อมขาย',
    imageUrl: imageUrl
  };

  const btn = document.getElementById('btn-submit-prod');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'กำลังบันทึก...';
  }

  if (typeof google === 'undefined' || !google.script) {
    if (sku) {
      const idx = AppState.shopStockList.findIndex(p => p.sku === sku);
      if (idx !== -1) AppState.shopStockList[idx] = { ...AppState.shopStockList[idx], ...payload };
    } else {
      AppState.shopStockList.push({ sku: `SKU-${Date.now()}`, ...payload });
    }
    renderManageStockTable();
    renderProductGrid();
    closeModal('modal-add-product');
    if (btn) {
      btn.disabled = false;
      btn.textContent = sku ? 'บันทึกการแก้ไข' : 'บันทึกสินค้า';
    }
    showToast(sku ? 'แก้ไขสินค้าเรียบร้อย' : 'เพิ่มสินค้าเรียบร้อย', 'success');
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (btn) {
        btn.disabled = false;
        btn.textContent = sku ? 'บันทึกการแก้ไข' : 'บันทึกสินค้า';
      }
      if (res && res.success) {
        closeModal('modal-add-product');
        showToast(sku ? 'บันทึกการแก้ไขสินค้าสำเร็จ' : 'เพิ่มสินค้าใหม่เรียบร้อย', 'success');
        fetchRealtimeDashboard();
        if (AppState.managingShopId) loadAndRenderShopStock(AppState.managingShopId);
        if (AppState.activeShop && AppState.activeShop.shopId === shopId) loadProductsForActiveShop();
      } else {
        showToast('ไม่สามารถบันทึกสินค้าได้: ' + (res ? res.error : 'ไม่ทราบสาเหตุ'), 'danger');
      }
    })
    .withFailureHandler(err => {
      if (btn) {
        btn.disabled = false;
        btn.textContent = sku ? 'บันทึกการแก้ไข' : 'บันทึกสินค้า';
      }
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'danger');
    })
    .apiSaveProduct(payload);
}

function deleteProduct(sku) {
  if (!confirm(`คุณต้องการลบสินค้ารหัส ${sku} หรือไม่?`)) return;

  if (typeof google === 'undefined' || !google.script) {
    AppState.shopStockList = AppState.shopStockList.filter(p => p.sku !== sku);
    renderManageStockTable();
    showToast('ลบสินค้าเรียบร้อยแล้ว', 'success');
    return;
  }

  google.script.run
    .withSuccessHandler(res => {
      if (res && res.success) {
        showToast('ลบสินค้าเรียบร้อยแล้ว', 'success');
        fetchRealtimeDashboard();
        if (AppState.managingShopId) loadAndRenderShopStock(AppState.managingShopId);
        if (AppState.activeShop && AppState.activeShop.shopId === AppState.managingShopId) loadProductsForActiveShop();
      } else {
        showToast('ไม่สามารถลบสินค้าได้: ' + (res ? res.error : 'ไม่ทราบสาเหตุ'), 'danger');
      }
    })
    .withFailureHandler(err => {
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'danger');
    })
    .apiDeleteProduct(sku, AppState.managingShopId);
}

/* ==========================================================================
   GENERAL UTILITIES & TOAST ENGINE
   ========================================================================== */
/**
 * แปลงวันที่และเวลาตามมาตรฐานเวลาประเทศไทย (GMT+7 time2.navy.mi.th)
 * รูปแบบ: วว/ดด/ปปปป (พ.ศ.) ชช:นน:วว น.
 * ตัวอย่าง: 24/08/2569 14:57:29 น.
 * @param {string|Date|number} dateVal
 * @return {string}
 */
function formatThaiDateTimeFrontend(dateVal) {
  if (!dateVal) return '-';
  const str = String(dateVal).trim();
  if (!str || str === '-') return '-';

  // หากได้รับการแปลงเป็น วัน/เดือน/ปี ... น. มาเรียบร้อยแล้ว
  if (str.includes('/') && str.includes('น.')) return str;

  const d = new Date(str);
  if (isNaN(d.getTime())) return str;

  const pad = n => String(n).padStart(2, '0');
  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  let year = d.getFullYear();
  if (year < 2400) year += 543; // แปลงเป็น พ.ศ. ตามมาตรฐานไทย

  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  const seconds = pad(d.getSeconds());

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} น.`;
}

/**
 * แสดงการแจ้งเตือนแบบ Floating Toast นุ่มนวล ไม่บล็อกหน้าจอ
 * @param {string} message
 * @param {'success'|'danger'|'warning'} [type]
 */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast-item ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'fadeOutToast 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 250);
  }, 3000);
}

function updateDashboardStatsUI() {
  const s = AppState.stats;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('stat-total-shops', s.totalShops || AppState.shops.length || 0);
  setTxt('stat-total-products', s.totalProducts || 0);
  setTxt('stat-total-students', s.totalStudents || 0);
  setTxt('stat-total-sales', `฿${(s.totalSales || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}`);
}

function renderRecentTransactionsTable() {
  const tbody = document.getElementById('recent-transactions-tbody');
  if (!tbody) return;

  if (AppState.recentTransactions.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 20px;">
          ยังไม่มีรายการเคลื่อนไหวในวันนี้
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = AppState.recentTransactions.map(t => `
    <tr>
      <td><span style="font-size: 0.8rem; color: var(--text-muted); white-space: nowrap;">${formatThaiDateTimeFrontend(t.time)}</span></td>
      <td><b>${t.shopName}</b></td>
      <td>${t.payerName}</td>
      <td style="font-weight: 700; color: var(--primary-700);">฿${Number(t.amount).toFixed(2)}</td>
      <td><span style="font-size: 0.8rem; background: var(--bg-app); padding: 2px 8px; border-radius: 4px;">${t.paymentMethod === 'PROMPTPAY_QR' ? ' QR Code' : t.paymentMethod}</span></td>
      <td style="color: var(--status-success-text); font-weight: 600;">${(t.paymentMethod === 'PROMPTPAY_QR' || t.cardUid === 'PROMPTPAY_QR') ? '<span style="color: var(--text-muted);">-</span>' : `฿${Number(t.remainingBalance).toFixed(2)}`}</td>
    </tr>
  `).join('');
}

function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'flex';
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'none';
}

/* ==========================================================================
   IMPORT & MANAGE QR CODE MODAL ENGINE (เมนูนำเข้า QR CODE)
   ========================================================================== */
function populateImportQrShopDropdown(preserveSelectedId) {
  const selectEl = document.getElementById('import-qr-shop-select');
  if (!selectEl) return;

  const currentVal = preserveSelectedId !== undefined ? preserveSelectedId : (selectEl.value || 'ALL');

  if (!AppState.shops || AppState.shops.length === 0) {
    selectEl.innerHTML = `<option value="ALL"> ทุกร้านค้า / ร้านค้าทั้งหมด (ใช้ QR Code กลางร่วมกันทุกร้าน)</option>`;
    return;
  }

  let optionsHtml = `<option value="ALL"> ทุกร้านค้า / ร้านค้าทั้งหมด (ใช้ QR Code กลางร่วมกันทุกร้าน)</option>`;
  optionsHtml += AppState.shops.map(s => {
    return `<option value="${s.shopId}">${s.name} (${s.category})</option>`;
  }).join('');

  selectEl.innerHTML = optionsHtml;
  selectEl.value = currentVal;
}

function openImportQrModal(preSelectedShopId) {
  if (!AppState.shops || AppState.shops.length === 0) {
    showToast('ยังไม่มีร้านค้าในระบบ กรุณาเพิ่มร้านค้าก่อนนำเข้า QR Code', 'warning');
    return;
  }

  const targetShopId = preSelectedShopId || (AppState.activeShop ? AppState.activeShop.shopId : 'ALL');
  populateImportQrShopDropdown(targetShopId);

  onImportQrShopChanged();
  openModal('modal-import-qr');
}

function onImportQrShopChanged() {
  const selectEl = document.getElementById('import-qr-shop-select');
  if (!selectEl) return;

  const shopId = selectEl.value;
  const previewImg = document.getElementById('import-qr-preview-img');
  const noImgEl = document.getElementById('import-qr-no-img');
  const btnDelete = document.getElementById('btn-delete-import-qr');
  const urlInput = document.getElementById('import-qr-url-text');
  const dataHolder = document.getElementById('import-qr-data-holder');
  const filePicker = document.getElementById('import-qr-file-picker');

  if (filePicker) filePicker.value = '';
  if (dataHolder) dataHolder.value = '';

  let currentQr = '';
  if (shopId === 'ALL') {
    // หา QR Code ของร้านค้าแรกที่มี QR หรือถ้าทุกร้านใช้เหมือนกัน
    const anyShopWithQr = AppState.shops.find(s => s.qrCodeUrl);
    if (anyShopWithQr) {
      currentQr = anyShopWithQr.qrCodeUrl;
    }
  } else {
    const shop = AppState.shops.find(s => s.shopId === shopId);
    if (shop && shop.qrCodeUrl) {
      currentQr = shop.qrCodeUrl;
    }
  }

  if (currentQr) {
    if (previewImg) {
      previewImg.src = currentQr;
      previewImg.style.display = 'block';
    }
    if (noImgEl) noImgEl.style.display = 'none';
    if (btnDelete) btnDelete.style.display = 'inline-flex';
    if (urlInput) urlInput.value = currentQr.startsWith('http') ? currentQr : '';
    if (dataHolder) dataHolder.value = currentQr;
  } else {
    if (previewImg) {
      previewImg.src = '';
      previewImg.style.display = 'none';
    }
    if (noImgEl) noImgEl.style.display = 'block';
    if (btnDelete) btnDelete.style.display = 'none';
    if (urlInput) urlInput.value = '';
    if (dataHolder) dataHolder.value = '';
  }
}

function handleImportQrFileSelected(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];

  const btnSave = document.getElementById('btn-save-import-qr');
  if (btnSave) {
    btnSave.textContent = 'กำลังประมวลผลรูปภาพ...';
    btnSave.disabled = true;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxDim = 600;
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      
      const previewImg = document.getElementById('import-qr-preview-img');
      const noImgEl = document.getElementById('import-qr-no-img');
      const btnDelete = document.getElementById('btn-delete-import-qr');
      const dataHolder = document.getElementById('import-qr-data-holder');
      const urlInput = document.getElementById('import-qr-url-text');

      if (previewImg) {
        previewImg.src = compressedDataUrl;
        previewImg.style.display = 'block';
      }
      if (noImgEl) noImgEl.style.display = 'none';
      if (btnDelete) btnDelete.style.display = 'inline-flex';
      if (dataHolder) dataHolder.value = compressedDataUrl;
      if (urlInput) urlInput.value = '';

      if (btnSave) {
        btnSave.textContent = ' บันทึกรูป QR Code';
        btnSave.disabled = false;
      }
      showToast('เลือกรูปภาพสำเร็จ พร้อมบันทึก', 'success');
    };
    img.onerror = function() {
      if (btnSave) {
        btnSave.textContent = ' บันทึกรูป QR Code';
        btnSave.disabled = false;
      }
      showToast('ไม่สามารถเปิดไฟล์รูปภาพนี้ได้', 'danger');
    };
    img.src = e.target.result;
  };
  reader.onerror = function() {
    if (btnSave) {
      btnSave.textContent = ' บันทึกรูป QR Code';
      btnSave.disabled = false;
    }
    showToast('อ่านไฟล์ไม่สำเร็จ', 'danger');
  };
  reader.readAsDataURL(file);
}

function handleImportQrUrlTyped(url) {
  const cleanUrl = (url || '').trim();
  const previewImg = document.getElementById('import-qr-preview-img');
  const noImgEl = document.getElementById('import-qr-no-img');
  const btnDelete = document.getElementById('btn-delete-import-qr');
  const dataHolder = document.getElementById('import-qr-data-holder');

  if (cleanUrl) {
    if (previewImg) {
      previewImg.src = cleanUrl;
      previewImg.style.display = 'block';
    }
    if (noImgEl) noImgEl.style.display = 'none';
    if (btnDelete) btnDelete.style.display = 'inline-flex';
    if (dataHolder) dataHolder.value = cleanUrl;
  } else {
    deleteShopQrFromImportModal();
  }
}

function deleteShopQrFromImportModal() {
  const previewImg = document.getElementById('import-qr-preview-img');
  const noImgEl = document.getElementById('import-qr-no-img');
  const btnDelete = document.getElementById('btn-delete-import-qr');
  const dataHolder = document.getElementById('import-qr-data-holder');
  const urlInput = document.getElementById('import-qr-url-text');
  const filePicker = document.getElementById('import-qr-file-picker');

  if (filePicker) filePicker.value = '';
  if (urlInput) urlInput.value = '';
  if (dataHolder) dataHolder.value = '';
  if (previewImg) {
    previewImg.src = '';
    previewImg.style.display = 'none';
  }
  if (noImgEl) noImgEl.style.display = 'block';
  if (btnDelete) btnDelete.style.display = 'none';
}

function submitSaveImportQr() {
  const selectEl = document.getElementById('import-qr-shop-select');
  if (!selectEl) return;

  const shopId = selectEl.value;
  const dataHolder = document.getElementById('import-qr-data-holder');
  const urlInput = document.getElementById('import-qr-url-text');
  const previewImg = document.getElementById('import-qr-preview-img');

  let qrData = '';
  if (dataHolder && dataHolder.value) {
    qrData = dataHolder.value.trim();
  } else if (urlInput && urlInput.value) {
    qrData = urlInput.value.trim();
  } else if (previewImg && previewImg.src && previewImg.style.display !== 'none' && !previewImg.src.includes(window.location.href)) {
    qrData = previewImg.src.trim();
  }

  const btnSave = document.getElementById('btn-save-import-qr');

  if (shopId === 'ALL') {
    if (btnSave) {
      btnSave.textContent = 'กำลังอัปโหลดลง Drive และบันทึกทุกร้าน...';
      btnSave.disabled = true;
    }

    if (typeof google === 'undefined' || !google.script) {
      AppState.shops.forEach(s => { s.qrCodeUrl = qrData; });
      if (AppState.activeShop) AppState.activeShop.qrCodeUrl = qrData;
      populateImportQrShopDropdown('ALL');
      renderShopsTable();
      populateReportsShopFilter();
      closeModal('modal-import-qr');
      showToast('บันทึกรูป QR Code ให้กับทุกร้านค้าเรียบร้อยแล้ว', 'success');
      if (btnSave) {
        btnSave.textContent = ' บันทึกรูป QR Code';
        btnSave.disabled = false;
      }
      return;
    }

    google.script.run
      .withSuccessHandler(res => {
        if (btnSave) {
          btnSave.textContent = ' บันทึกรูป QR Code';
          btnSave.disabled = false;
        }
        if (res && res.success === false) {
          showToast('บันทึกไม่สำเร็จ: ' + (res.error || 'เกิดข้อผิดพลาด'), 'danger');
          return;
        }

        const finalQrUrl = (res && res.data && res.data.qrCodeUrl) ? res.data.qrCodeUrl : qrData;
        AppState.shops.forEach(s => { s.qrCodeUrl = finalQrUrl; });
        if (AppState.activeShop) AppState.activeShop.qrCodeUrl = finalQrUrl;

        populateImportQrShopDropdown('ALL');
        renderShopsTable();
        populateReportsShopFilter();

        closeModal('modal-import-qr');
        showToast('บันทึกและอัปโหลดรูป QR Code ให้กับทุกร้านค้าเรียบร้อยแล้ว', 'success');
        loadInitialData();
      })
      .withFailureHandler(err => {
        if (btnSave) {
          btnSave.textContent = ' บันทึกรูป QR Code';
          btnSave.disabled = false;
        }
        showToast('บันทึกรูป QR Code ไม่สำเร็จ: ' + err.message, 'danger');
      })
      .apiSaveShopQrToAll(qrData);

  } else {
    const shop = AppState.shops.find(s => s.shopId === shopId);
    if (!shop) {
      showToast('ไม่พบข้อมูลร้านค้า', 'warning');
      return;
    }

    if (btnSave) {
      btnSave.textContent = 'กำลังอัปโหลดลง Drive และบันทึก...';
      btnSave.disabled = true;
    }

    const updatedShop = {
      ...shop,
      qrCodeUrl: qrData
    };

    if (typeof google === 'undefined' || !google.script) {
      shop.qrCodeUrl = qrData;
      if (AppState.activeShop && AppState.activeShop.shopId === shop.shopId) {
        AppState.activeShop.qrCodeUrl = qrData;
      }
      populateImportQrShopDropdown(shop.shopId);
      renderShopsTable();
      populateReportsShopFilter();
      closeModal('modal-import-qr');
      showToast(`บันทึกรูป QR Code สำหรับร้าน ${shop.name} เรียบร้อยแล้ว`, 'success');
      if (btnSave) {
        btnSave.textContent = ' บันทึกรูป QR Code';
        btnSave.disabled = false;
      }
      return;
    }

    google.script.run
      .withSuccessHandler(res => {
        if (btnSave) {
          btnSave.textContent = ' บันทึกรูป QR Code';
          btnSave.disabled = false;
        }
        if (res && res.success === false) {
          showToast('บันทึกไม่สำเร็จ: ' + (res.error || 'เกิดข้อผิดพลาด'), 'danger');
          return;
        }

        const finalQrUrl = (res && res.data && res.data.qrCodeUrl) ? res.data.qrCodeUrl : qrData;
        shop.qrCodeUrl = finalQrUrl;
        if (AppState.activeShop && AppState.activeShop.shopId === shop.shopId) {
          AppState.activeShop.qrCodeUrl = finalQrUrl;
        }

        populateImportQrShopDropdown(shop.shopId);
        renderShopsTable();
        populateReportsShopFilter();

        closeModal('modal-import-qr');
        showToast(`บันทึกรูป QR Code สำหรับร้าน ${shop.name} เรียบร้อยแล้ว`, 'success');
        loadInitialData();
      })
      .withFailureHandler(err => {
        if (btnSave) {
          btnSave.textContent = ' บันทึกรูป QR Code';
          btnSave.disabled = false;
        }
        showToast('บันทึกรูป QR Code ไม่สำเร็จ: ' + err.message, 'danger');
      })
      .apiSaveShop(updatedShop);
  }
}

function setupMockData() {
  AppState.shops = [
    { shopId: 'SHOP-001', name: 'ร้านข้าวแกงป้าพร', category: 'อาหารจานด่วน', hasStock: false, ownerName: 'ป้าพร' },
    { shopId: 'SHOP-002', name: 'ร้านก๋วยเตี๋ยวเรือรสเด็ด', category: 'ก๋วยเตี๋ยว', hasStock: false, ownerName: 'ลุงสมชาย' },
    { shopId: 'SHOP-003', name: 'ร้านน้ำและเครื่องดื่มสวัสดิการ', category: 'เครื่องดื่ม', hasStock: true, ownerName: 'ครูสมศรี' },
    { shopId: 'SHOP-004', name: 'ร้านสหกรณ์โรงเรียน', category: 'เครื่องเขียนและอุปกรณ์', hasStock: true, ownerName: 'ฝ่ายสหกรณ์' }
  ];
  renderPosShopSelectionGrid();
}
