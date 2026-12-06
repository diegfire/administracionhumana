/* ==========================================================================
   KIOSCO FÁCIL • LÓGICA PRINCIPAL OFFLINE-FIRST (Vanilla JS)
   Administración Humana
   ========================================================================== */

(() => {
  'use strict';

  const BASE_STORAGE_KEY = 'kiosco_facil_ah_v1';
  const DEFAULT_OPENING_CASH = 20000;

  const DEFAULT_KIOSK_CLIENTS = {
    demo: {
      id: 'demo',
      storeName: 'Kiosco Fácil (Demo)',
      sellers: ['Dueño', 'Esposa'],
      requirePin: false,
      pins: ['2026'],
      seedFile: './data/seed_productos.json'
    },
    piloto: {
      id: 'piloto',
      storeName: 'Kiosco Piloto',
      sellers: ['Dueño', 'Esposa'],
      requirePin: true,
      pins: ['2026', '1234'],
      seedFile: './data/seed_productos.json'
    }
  };

  let activeClient = { ...DEFAULT_KIOSK_CLIENTS.demo };
  let activeStorageKey = BASE_STORAGE_KEY;
  let activeAuthKey = 'kiosco_facil_auth_demo';

  const DEFAULT_CATEGORIES = [
    'Bebidas',
    'Dulces y Snacks',
    'Panadería',
    'Cigarros',
    'Abarrotes',
    'Varios'
  ];

  const DEFAULT_SEED_PRODUCTS = [
    { id: 'prod-beb-01', name: 'Bebida Cola 350 ml (Lata)', category: 'Bebidas', cost: 650, price: 1100, stock: 24, minStock: 8, favorite: true },
    { id: 'prod-beb-02', name: 'Bebida Cola 1.5 L', category: 'Bebidas', cost: 1450, price: 2100, stock: 3, minStock: 6, favorite: true },
    { id: 'prod-beb-03', name: 'Agua Mineral Sin Gas 500 ml', category: 'Bebidas', cost: 420, price: 900, stock: 18, minStock: 6, favorite: true },
    { id: 'prod-beb-04', name: 'Jugo en Cajita 200 ml', category: 'Bebidas', cost: 320, price: 600, stock: 20, minStock: 6, favorite: false },
    { id: 'prod-dul-01', name: 'Galletas Rellenas Chocolate', category: 'Dulces y Snacks', cost: 520, price: 900, stock: 2, minStock: 5, favorite: true },
    { id: 'prod-dul-02', name: 'Papas Fritas Bolsa 130 g', category: 'Dulces y Snacks', cost: 1050, price: 1600, stock: 0, minStock: 5, favorite: false },
    { id: 'prod-dul-03', name: 'Super 8 Clásico', category: 'Dulces y Snacks', cost: 260, price: 500, stock: 30, minStock: 10, favorite: true },
    { id: 'prod-dul-04', name: 'Helado Paleta de Agua', category: 'Dulces y Snacks', cost: 350, price: 700, stock: 15, minStock: 6, favorite: false },
    { id: 'prod-pan-01', name: 'Pan Hallulla (Unidad)', category: 'Panadería', cost: 160, price: 250, stock: 4, minStock: 10, favorite: true },
    { id: 'prod-pan-02', name: 'Pan Marraqueta (Unidad)', category: 'Panadería', cost: 160, price: 250, stock: 14, minStock: 8, favorite: true },
    { id: 'prod-pan-03', name: 'Queque Casero (Porción)', category: 'Panadería', cost: 550, price: 1000, stock: 8, minStock: 4, favorite: false },
    { id: 'prod-cig-01', name: 'Cajetilla Cigarros 20 un.', category: 'Cigarros', cost: 4000, price: 4600, stock: 12, minStock: 5, favorite: true },
    { id: 'prod-cig-02', name: 'Encendedor Clásico', category: 'Cigarros', cost: 300, price: 700, stock: 14, minStock: 4, favorite: false },
    { id: 'prod-aba-01', name: 'Leche Entera 1 L', category: 'Abarrotes', cost: 1020, price: 1250, stock: 9, minStock: 4, favorite: false },
    { id: 'prod-aba-02', name: 'Huevo Unidad (Gallina)', category: 'Abarrotes', cost: 180, price: 300, stock: 30, minStock: 12, favorite: false },
    { id: 'prod-var-01', name: 'Pañuelos Desechables', category: 'Varios', cost: 220, price: 500, stock: 16, minStock: 5, favorite: false }
  ];

  // Estado persistente
  let state = {
    settings: {
      storeName: 'Kiosco Fácil',
      sellers: ['Dueño', 'Esposa'],
      activeSellerIndex: 0,
      fontScale: 'normal',
      theme: 'light',
      soundEnabled: true,
      tutorialSeen: false,
      chartType: 'donut',
      chartTypes: {}
    },
    categories: [...DEFAULT_CATEGORIES],
    products: [],
    sales: [],
    expenses: [],
    openingCashByDate: {},
    countedCashByDate: {}
  };

  // Estado temporal de sesión (no persistente)
  const ui = {
    activeTab: 'vender',
    posSearch: '',
    posCategory: 'all',
    invSearch: '',
    invFilter: 'all',
    invViewMode: 'table',
    invChartMode: 'category',
    bizChartTopic: 'payments',
    expenseType: 'mercaderia',
    expenseMethod: 'efectivo',
    expensePeriod: 'today',
    reportPeriod: 'today',
    cart: [],
    discountRaw: '',
    showDiscount: false,
    paymentMethod: 'efectivo',
    cashReceivedRaw: '',
    fiadoName: '',
    tutorialStep: 0,
    isProcessing: false
  };

  let audioCtx = null;

  /* ==================== HELPERS PUROS ==================== */

  function getLocalDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getPeriodStartKey(period) {
    const now = new Date();
    if (period === 'today') return getLocalDateKey(now);
    if (period === '7d') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      return getLocalDateKey(start);
    }
    if (period === 'month') {
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    }
    return '1970-01-01';
  }

  function formatCLP(amount) {
    const rounded = Math.round(Number(amount) || 0);
    const sign = rounded < 0 ? '-' : '';
    const absStr = Math.abs(rounded)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${sign}$${absStr}`;
  }

  function parseCLP(value) {
    if (typeof value === 'number') return Math.max(0, Math.round(value));
    const digits = String(value || '').replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function formatTime(timestamp) {
    const d = new Date(timestamp);
    return d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  }

  function formatHumanDate(date = new Date()) {
    return date.toLocaleDateString('es-CL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });
  }

  function calcMarginInfo(cost, price) {
    const c = Math.max(0, Math.round(cost || 0));
    const p = Math.max(0, Math.round(price || 0));
    const profit = p - c;
    const pct = p > 0 ? Math.round((profit / p) * 100) : 0;
    return { profit, pct };
  }

  function suggestPriceCLP(cost, markupPct) {
    const c = Math.max(0, Math.round(cost || 0));
    if (c <= 0) return 0;
    return Math.ceil((c * (1 + markupPct / 100)) / 50) * 50;
  }

  function getSellerOptions() {
    const s0 = (state.settings.sellers[0] || 'Dueño').trim() || 'Dueño';
    const s1 = (state.settings.sellers[1] || 'Esposa').trim() || 'Esposa';
    return [s0, s1, 'Ambos'];
  }

  function getActiveSellerName() {
    const options = getSellerOptions();
    const idx = state.settings.activeSellerIndex % options.length;
    return options[idx] || options[0];
  }

  function getOpeningCashForDate(dateKey = getLocalDateKey()) {
    if (Object.prototype.hasOwnProperty.call(state.openingCashByDate, dateKey)) {
      return Number(state.openingCashByDate[dateKey]) || 0;
    }
    return DEFAULT_OPENING_CASH;
  }

  /* ==================== AUDIO SUAVE OPCIONAL ==================== */

  function playBeep(type = 'ok') {
    if (!state.settings.soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      const now = audioCtx.currentTime;

      if (type === 'ok') {
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      } else {
        osc.frequency.setValueAtTime(340, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }
    } catch (_) {
      // Ignorar si el navegador restringe audio
    }
  }

  /* ==================== TOASTS Y MODALES PROPIOS ==================== */

  let toastTimer = null;

  function showToast(message, variant = 'ok', options = {}) {
    const container = document.getElementById('toastContainer');
    container.innerHTML = '';
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }

    const toast = document.createElement('div');
    toast.className = `toast ${variant === 'warning' ? 'is-warning' : variant === 'danger' ? 'is-danger' : ''}`;

    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast-msg';
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    if (options.actionLabel && typeof options.onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-undo-btn';
      actionBtn.textContent = options.actionLabel;
      actionBtn.addEventListener('click', () => {
        if (toastTimer) clearTimeout(toastTimer);
        toast.remove();
        options.onAction();
      });
      toast.appendChild(actionBtn);
    }

    container.appendChild(toast);
    const duration = typeof options.durationMs === 'number' ? options.durationMs : 3400;
    toastTimer = setTimeout(() => {
      toast.remove();
      toastTimer = null;
    }, duration);
  }

  function openModal({ title, bodyHtml, footerHtml = '', onMount = null }) {
    const overlay = document.getElementById('modalOverlay');
    const titleEl = document.getElementById('modalTitle');
    const bodyEl = document.getElementById('modalBody');
    const footerEl = document.getElementById('modalFooter');

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml;
    overlay.classList.remove('is-hidden');

    if (typeof onMount === 'function') {
      onMount({ overlay, bodyEl, footerEl });
    }

    const firstInput = bodyEl.querySelector('input, select, button');
    if (firstInput) firstInput.focus();
  }

  function closeModal() {
    document.getElementById('modalOverlay').classList.add('is-hidden');
  }

  function openConfirmModal({ title, message, confirmText = 'Sí, confirmar', confirmClass = 'btn-danger', onConfirm }) {
    openModal({
      title,
      bodyHtml: `<p style="margin:0; font-weight:600;">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" id="modalCancelBtn" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="modalAcceptBtn" class="btn ${confirmClass}">${escapeHtml(confirmText)}</button>
      `,
      onMount: () => {
        document.getElementById('modalCancelBtn').addEventListener('click', closeModal);
        document.getElementById('modalAcceptBtn').addEventListener('click', () => {
          closeModal();
          onConfirm();
        });
      }
    });
  }

  /* ==================== RESOLUCIÓN DE CLIENTE, ACCESO PIN Y PERSISTENCIA ==================== */

  function sanitizeClientId(raw) {
    const clean = String(raw || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, '');
    return clean || 'demo';
  }

  async function resolveClientConfig() {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('cliente') || params.get('c') || params.get('kiosco') || 'demo';
    const clientId = sanitizeClientId(requested);

    let registry = { ...DEFAULT_KIOSK_CLIENTS };
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const resp = await fetch('./data/clientes_kiosco.json', { cache: 'no-store' });
        if (resp.ok) {
          const json = await resp.json();
          if (json && typeof json === 'object') {
            registry = { ...registry, ...json };
          }
        }
      } catch (_) {
        // Usar respaldo embebido
      }
    }

    if (registry[clientId]) {
      activeClient = { ...registry[clientId], id: clientId };
    } else {
      const pretty = clientId.charAt(0).toUpperCase() + clientId.slice(1).replace(/[_-]/g, ' ');
      activeClient = {
        id: clientId,
        storeName: `Kiosco ${pretty}`,
        sellers: ['Dueño', 'Esposa'],
        requirePin: false,
        pins: ['2026'],
        seedFile: './data/seed_productos.json'
      };
    }

    activeStorageKey = clientId === 'demo' ? BASE_STORAGE_KEY : `kiosco_facil_ah_client_${clientId}`;
    activeAuthKey = `kiosco_facil_auth_${clientId}`;

    state.settings.storeName = activeClient.storeName || 'Kiosco Fácil';
    if (Array.isArray(activeClient.sellers) && activeClient.sellers.length >= 2) {
      state.settings.sellers = [String(activeClient.sellers[0]), String(activeClient.sellers[1])];
    }
  }

  function isClientAuthorized() {
    if (!activeClient.requirePin) return true;
    return (
      localStorage.getItem(activeAuthKey) === '1' ||
      sessionStorage.getItem(activeAuthKey) === '1'
    );
  }

  function showAuthGate() {
    const gate = document.getElementById('authGate');
    const shell = document.getElementById('appShell');
    document.getElementById('authStoreName').textContent = state.settings.storeName || activeClient.storeName || 'Kiosco Fácil';
    document.getElementById('authPinInput').value = '';
    document.getElementById('authErrorMsg').classList.add('is-hidden');
    gate.classList.remove('is-hidden');
    shell.classList.add('is-hidden');
    document.getElementById('authPinInput').focus();
  }

  function hideAuthGate() {
    document.getElementById('authGate').classList.add('is-hidden');
    document.getElementById('appShell').classList.remove('is-hidden');
  }

  function initAuthGate() {
    const pinInput = document.getElementById('authPinInput');
    const toggleBtn = document.getElementById('btnTogglePinVisible');
    const authForm = document.getElementById('authForm');
    const errBox = document.getElementById('authErrorMsg');

    toggleBtn.addEventListener('click', () => {
      const show = pinInput.type === 'password';
      pinInput.type = show ? 'text' : 'password';
      toggleBtn.textContent = show ? '🙈 Ocultar' : '👁️ Ver';
      pinInput.focus();
    });

    authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = pinInput.value.trim().toLowerCase();
      const validPins = Array.isArray(activeClient.pins)
        ? activeClient.pins.map((p) => String(p).trim().toLowerCase())
        : ['2026'];

      if (!entered || !validPins.includes(entered)) {
        errBox.classList.remove('is-hidden');
        playBeep('undo');
        pinInput.focus();
        pinInput.select();
        return;
      }

      errBox.classList.add('is-hidden');
      const remember = document.getElementById('authRememberChk').checked;
      if (remember) {
        localStorage.setItem(activeAuthKey, '1');
      } else {
        sessionStorage.setItem(activeAuthKey, '1');
      }
      playBeep('ok');
      hideAuthGate();
      renderActiveTab();
    });

    if (isClientAuthorized()) {
      hideAuthGate();
    } else {
      showAuthGate();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(activeStorageKey, JSON.stringify(state));
    } catch (err) {
      showToast('No se pudo guardar en este navegador.', 'danger');
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return false;
    state.settings = {
      storeName: raw.settings?.storeName || activeClient.storeName || 'Kiosco Fácil',
      sellers: Array.isArray(raw.settings?.sellers) && raw.settings.sellers.length >= 2
        ? [String(raw.settings.sellers[0]), String(raw.settings.sellers[1])]
        : [...(activeClient.sellers || ['Dueño', 'Esposa'])],
      activeSellerIndex: Number(raw.settings?.activeSellerIndex) || 0,
      fontScale: ['normal', 'large', 'xlarge'].includes(raw.settings?.fontScale) ? raw.settings.fontScale : 'normal',
      theme: raw.settings?.theme === 'dark' ? 'dark' : 'light',
      soundEnabled: raw.settings?.soundEnabled !== false,
      tutorialSeen: Boolean(raw.settings?.tutorialSeen),
      chartType: raw.settings?.chartType === 'bar' ? 'bar' : 'donut',
      chartTypes: raw.settings?.chartTypes && typeof raw.settings.chartTypes === 'object'
        ? { ...raw.settings.chartTypes }
        : {}
    };
    state.categories = Array.isArray(raw.categories) && raw.categories.length > 0
      ? raw.categories.map(String)
      : [...DEFAULT_CATEGORIES];
    state.products = Array.isArray(raw.products) ? raw.products : [];
    state.sales = Array.isArray(raw.sales) ? raw.sales : [];
    state.expenses = Array.isArray(raw.expenses) ? raw.expenses : [];
    state.openingCashByDate = raw.openingCashByDate && typeof raw.openingCashByDate === 'object' ? raw.openingCashByDate : {};
    state.countedCashByDate = raw.countedCashByDate && typeof raw.countedCashByDate === 'object' ? raw.countedCashByDate : {};
    return true;
  }

  async function loadInitialData() {
    const saved = localStorage.getItem(activeStorageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (normalizeState(parsed)) return;
      } catch (_) {
        // Continuar a carga inicial si el JSON guardado estaba corrupto
      }
    }

    let seed = DEFAULT_SEED_PRODUCTS;
    const seedPath = activeClient.seedFile || './data/seed_productos.json';
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const resp = await fetch(seedPath, { cache: 'no-store' });
        if (resp.ok) {
          const json = await resp.json();
          if (Array.isArray(json) && json.length > 0) {
            seed = json;
          }
        }
      } catch (_) {
        // Usar respaldo embebido
      }
    }

    state.products = seed.map((p) => ({ ...p }));
    saveState();
  }

  /* ==================== APLICAR PREFERENCIAS VISUALES ==================== */

  function applyPreferences() {
    const html = document.documentElement;
    html.setAttribute('data-theme', state.settings.theme);
    html.setAttribute('data-font-scale', state.settings.fontScale);

    document.getElementById('headerStoreName').textContent = state.settings.storeName;
    document.getElementById('headerDateLabel').textContent = formatHumanDate();
    document.getElementById('activeSellerLabel').textContent = getActiveSellerName();

    document.getElementById('btnToggleSound').textContent = state.settings.soundEnabled ? '🔊' : '🔇';
    document.getElementById('btnToggleTheme').textContent = state.settings.theme === 'dark' ? '🌙' : '☀️';

    const badge = document.getElementById('navAlertBadge');
    const alertCount = state.products.filter((p) => p.stock <= p.minStock).length;
    if (alertCount > 0) {
      badge.textContent = String(alertCount);
      badge.classList.remove('is-hidden');
    } else {
      badge.classList.add('is-hidden');
    }

    const banner = document.getElementById('welcomeBanner');
    if (banner) {
      banner.classList.toggle('is-hidden', Boolean(state.settings.tutorialSeen));
    }
  }

  /* ==================== NAVEGACIÓN ==================== */

  function switchTab(tabName) {
    ui.activeTab = tabName;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });
    document.querySelectorAll('.tab-view').forEach((sec) => {
      sec.classList.toggle('is-active', sec.id === `tab-${tabName}`);
    });
    renderActiveTab();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderActiveTab() {
    applyPreferences();
    if (ui.activeTab === 'vender') renderVenderView();
    if (ui.activeTab === 'productos') renderProductosView();
    if (ui.activeTab === 'gastos') renderGastosView();
    if (ui.activeTab === 'negocio') renderNegocioView();
  }

  /* ==================== MOTOR DE GRÁFICOS (CIRCULAR / BARRAS SVG) ==================== */

  const CHART_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
    'var(--chart-6)'
  ];

  function getChartType(_chartId, defaultType = 'donut') {
    if (state.settings.chartType === 'bar' || state.settings.chartType === 'donut') {
      return state.settings.chartType;
    }
    return defaultType;
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }

  function describeRingSlice(cx, cy, rOut, rIn, startAngle, endAngle) {
    const oStart = polarToCartesian(cx, cy, rOut, startAngle);
    const oEnd = polarToCartesian(cx, cy, rOut, endAngle);
    const iEnd = polarToCartesian(cx, cy, rIn, endAngle);
    const iStart = polarToCartesian(cx, cy, rIn, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return [
      'M', oStart.x.toFixed(2), oStart.y.toFixed(2),
      'A', rOut, rOut, 0, largeArc, 1, oEnd.x.toFixed(2), oEnd.y.toFixed(2),
      'L', iEnd.x.toFixed(2), iEnd.y.toFixed(2),
      'A', rIn, rIn, 0, largeArc, 0, iStart.x.toFixed(2), iStart.y.toFixed(2),
      'Z'
    ].join(' ');
  }

  function formatShortDateKey(dateKey) {
    const parts = String(dateKey || '').split('-');
    if (parts.length !== 3) return dateKey;
    return `${parts[2]}/${parts[1]}`;
  }

  function renderChartWidget(container, config) {
    if (!container) return;
    const {
      id,
      title,
      subtitle = '',
      subtitleByType = null,
      defaultType = 'donut',
      items = [],
      itemsByType = null,
      formatValue = (v) => String(v),
      totalLabel = 'Total',
      emptyText = 'Sin datos para mostrar.',
      subTabs = null,
      activeSubTab = null,
      onSubTabChange = null,
      collapsible = false,
      collapsed = false,
      onToggleCollapse = null,
      showPctInBar = true,
      showZeroInBar = false
    } = config;

    const currentType = getChartType(id, defaultType);
    const activeItemsRaw = itemsByType && itemsByType[currentType] ? itemsByType[currentType] : items;
    const normalizedItems = activeItemsRaw.map((item, idx) => ({
      label: String(item.label || ''),
      value: Number(item.value) || 0,
      color: item.color || CHART_COLORS[idx % CHART_COLORS.length]
    }));

    const activeSubtitle =
      subtitleByType && subtitleByType[currentType] !== undefined ? subtitleByType[currentType] : subtitle;

    const subTabsHtml =
      Array.isArray(subTabs) && subTabs.length > 0
        ? `<div class="chart-subtabs" role="tablist">${subTabs
            .map(
              (st) => `
            <button type="button" class="pill-btn ${st.id === activeSubTab ? 'is-selected' : ''}" data-chart-subtab="${escapeHtml(st.id)}">
              ${escapeHtml(st.label)}
            </button>
          `
            )
            .join('')}</div>`
        : '';

    const collapseBtnHtml = collapsible
      ? `<button type="button" class="btn btn-secondary btn-sm" data-chart-collapse>${collapsed ? '👁️ Ver gráfico' : '🔼 Ocultar'}</button>`
      : '';

    const toggleHtml = !collapsed
      ? `<div class="chart-type-toggle" role="group" aria-label="Elegir tipo de gráfico">
          <button type="button" class="chart-toggle-btn ${currentType === 'donut' ? 'is-active' : ''}" data-chart-type="donut">🍩 Circular</button>
          <button type="button" class="chart-toggle-btn ${currentType === 'bar' ? 'is-active' : ''}" data-chart-type="bar">📊 Barras</button>
        </div>`
      : '';

    let bodyHtml = '';
    if (!collapsed) {
      if (currentType === 'donut') {
        const positive = normalizedItems.filter((i) => i.value > 0);
        const total = positive.reduce((a, i) => a + i.value, 0);

        if (positive.length === 0 || total <= 0) {
          bodyHtml = `<div class="chart-empty">${escapeHtml(emptyText)}</div>`;
        } else {
          let currentAngle = -90;
          const slices = positive.map((item, idx) => {
            const share = item.value / total;
            const sweep = share * 360;
            const startAngle = currentAngle;
            const endAngle = currentAngle + sweep;
            currentAngle = endAngle;
            const pct = Math.round(share * 100);
            return { ...item, idx, startAngle, endAngle, pct };
          });

          const svgShapes =
            slices.length === 1 || slices.some((s) => s.endAngle - s.startAngle >= 359.95)
              ? (() => {
                  const fullSlice = slices.find((s) => s.value > 0) || slices[0];
                  return `<circle class="chart-slice" cx="110" cy="110" r="76" fill="none" stroke="${fullSlice.color}" stroke-width="36" data-slice-idx="${fullSlice.idx}" tabindex="0" role="button" aria-label="${escapeHtml(fullSlice.label)}: ${escapeHtml(formatValue(fullSlice.value))} (100%)" />`;
                })()
              : slices
                  .map(
                    (s) => `
                  <path
                    class="chart-slice"
                    d="${describeRingSlice(110, 110, 94, 58, s.startAngle, s.endAngle)}"
                    fill="${s.color}"
                    stroke="var(--bg-card)"
                    stroke-width="2.5"
                    data-slice-idx="${s.idx}"
                    tabindex="0"
                    role="button"
                    aria-label="${escapeHtml(s.label)}: ${escapeHtml(formatValue(s.value))} (${s.pct}%)"
                  ></path>
                `
                  )
                  .join('');

          const legendHtml = slices
            .map(
              (s) => `
              <button type="button" class="chart-legend-item" data-legend-idx="${s.idx}">
                <span class="chart-legend-left">
                  <span class="chart-dot" style="background:${s.color};"></span>
                  <span class="chart-legend-name">${escapeHtml(s.label)}</span>
                </span>
                <span class="chart-legend-val">${escapeHtml(formatValue(s.value))} (${s.pct}%)</span>
              </button>
            `
            )
            .join('');

          bodyHtml = `
            ${subTabsHtml}
            <div class="chart-donut-layout">
              <div class="chart-donut-wrap">
                <svg class="chart-donut-svg" viewBox="0 0 220 220" role="img" aria-label="${escapeHtml(title)}">
                  ${svgShapes}
                </svg>
                <div class="chart-donut-center">
                  <span class="chart-center-label">${escapeHtml(totalLabel)}</span>
                  <strong class="chart-center-value">${escapeHtml(formatValue(total))}</strong>
                  <span class="chart-center-pct"></span>
                </div>
              </div>
              <div class="chart-legend">${legendHtml}</div>
            </div>
          `;
        }
      } else {
        const barItems = showZeroInBar ? normalizedItems : normalizedItems.filter((i) => i.value !== 0);
        const hasAnyValue = barItems.some((i) => i.value !== 0);

        if (barItems.length === 0 || !hasAnyValue) {
          bodyHtml = `${subTabsHtml}<div class="chart-empty">${escapeHtml(emptyText)}</div>`;
        } else {
          const maxAbs = Math.max(...barItems.map((i) => Math.abs(i.value)), 1);
          const posSum = barItems.filter((i) => i.value > 0).reduce((a, i) => a + i.value, 0);

          const barsHtml = barItems
            .map((item) => {
              const widthPct = item.value === 0 ? 0 : Math.max(4, Math.round((Math.abs(item.value) / maxAbs) * 100));
              const fillColor = item.value < 0 ? 'var(--danger)' : item.color;
              const pctText =
                showPctInBar && posSum > 0 && item.value > 0 ? ` (${Math.round((item.value / posSum) * 100)}%)` : '';
              return `
                <div class="chart-bar-row">
                  <div class="chart-bar-head">
                    <span class="chart-bar-name">${escapeHtml(item.label)}</span>
                    <span class="chart-bar-val ${item.value < 0 ? 'text-danger' : ''}">${escapeHtml(formatValue(item.value))}${pctText}</span>
                  </div>
                  <div class="chart-bar-track" aria-hidden="true">
                    <div class="chart-bar-fill" style="width:${widthPct}%; background:${fillColor};"></div>
                  </div>
                </div>
              `;
            })
            .join('');

          bodyHtml = `${subTabsHtml}<div class="chart-bar-list">${barsHtml}</div>`;
        }
      }
    }

    container.innerHTML = `
      <div class="chart-header">
        <div class="chart-title-wrap">
          <h3 class="chart-title">${escapeHtml(title)}</h3>
          ${activeSubtitle && !collapsed ? `<p class="chart-subtitle">${escapeHtml(activeSubtitle)}</p>` : ''}
        </div>
        <div class="chart-header-actions">
          ${toggleHtml}
          ${collapseBtnHtml}
        </div>
      </div>
      ${bodyHtml}
    `;

    // Conectar eventos del widget
    container.querySelectorAll('[data-chart-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextType = btn.dataset.chartType;
        if (nextType === currentType) return;
        state.settings.chartType = nextType;
        saveState();
        if (ui.activeTab === 'negocio') {
          renderNegocioCharts(computeMetricsForPeriod(ui.reportPeriod));
        } else {
          renderChartWidget(container, config);
        }
      });
    });

    if (collapsible && typeof onToggleCollapse === 'function') {
      const colBtn = container.querySelector('[data-chart-collapse]');
      if (colBtn) {
        colBtn.addEventListener('click', () => onToggleCollapse());
      }
    }

    if (typeof onSubTabChange === 'function') {
      container.querySelectorAll('[data-chart-subtab]').forEach((btn) => {
        btn.addEventListener('click', () => onSubTabChange(btn.dataset.chartSubtab));
      });
    }

    // Selección interactiva en gráfico circular
    if (!collapsed && currentType === 'donut') {
      const positive = normalizedItems.filter((i) => i.value > 0);
      const total = positive.reduce((a, i) => a + i.value, 0);
      if (positive.length > 0 && total > 0) {
        let selectedIdx = null;
        const centerLabelEl = container.querySelector('.chart-center-label');
        const centerValueEl = container.querySelector('.chart-center-value');
        const centerPctEl = container.querySelector('.chart-center-pct');
        const sliceEls = container.querySelectorAll('[data-slice-idx]');
        const legendEls = container.querySelectorAll('[data-legend-idx]');

        function updateSelection(idx) {
          selectedIdx = selectedIdx === idx ? null : idx;
          sliceEls.forEach((el) => {
            const sIdx = Number(el.dataset.sliceIdx);
            el.classList.toggle('is-selected', selectedIdx === sIdx);
            el.classList.toggle('is-dimmed', selectedIdx !== null && selectedIdx !== sIdx);
          });
          legendEls.forEach((el) => {
            const lIdx = Number(el.dataset.legendIdx);
            el.classList.toggle('is-selected', selectedIdx === lIdx);
          });

          if (selectedIdx === null) {
            centerLabelEl.textContent = totalLabel;
            centerValueEl.textContent = formatValue(total);
            centerPctEl.textContent = '';
          } else {
            const item = positive[selectedIdx];
            if (item) {
              centerLabelEl.textContent = item.label;
              centerValueEl.textContent = formatValue(item.value);
              centerPctEl.textContent = `${Math.round((item.value / total) * 100)}%`;
            }
          }
        }

        sliceEls.forEach((el) => {
          el.addEventListener('click', () => updateSelection(Number(el.dataset.sliceIdx)));
          el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              updateSelection(Number(el.dataset.sliceIdx));
            }
          });
        });
        legendEls.forEach((el) => {
          el.addEventListener('click', () => updateSelection(Number(el.dataset.legendIdx)));
        });
      }
    }
  }

  /* ==================== 1. PESTAÑA VENDER (POS) ==================== */

  function getCartTotals() {
    let subtotal = 0;
    let totalCost = 0;
    let count = 0;
    for (const item of ui.cart) {
      subtotal += item.unitPrice * item.qty;
      totalCost += item.unitCost * item.qty;
      count += item.qty;
    }
    const discount = Math.min(subtotal, parseCLP(ui.discountRaw));
    const total = Math.max(0, subtotal - discount);
    return { subtotal, discount, total, totalCost, count };
  }

  function renderVenderView() {
    const today = getLocalDateKey();
    const openingCash = getOpeningCashForDate(today);
    document.getElementById('openingCashDisplay').textContent = formatCLP(openingCash);

    const todayActiveSales = state.sales.filter((s) => s.dateKey === today && !s.voided);
    const todayTotal = todayActiveSales.reduce((acc, s) => acc + s.total, 0);
    document.getElementById('todaySalesTotal').textContent = formatCLP(todayTotal);

    const btnUndo = document.getElementById('btnUndoLastSale');
    btnUndo.disabled = todayActiveSales.length === 0;

    renderPosCategories();
    renderPosGrid();
    renderCartPanel();
    renderTodaySalesList();
  }

  function renderPosCategories() {
    const container = document.getElementById('posCategoryPills');
    const pills = [
      { id: 'all', label: 'Todos' },
      { id: 'fav', label: '⭐ Más vendidos' },
      ...state.categories.map((cat) => ({ id: cat, label: cat }))
    ];
    container.innerHTML = pills
      .map(
        (p) => `
      <button type="button" class="pill-btn ${ui.posCategory === p.id ? 'is-selected' : ''}" data-pos-cat="${escapeHtml(p.id)}">
        ${escapeHtml(p.label)}
      </button>
    `
      )
      .join('');

    container.querySelectorAll('[data-pos-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.posCategory = btn.dataset.posCat;
        renderPosCategories();
        renderPosGrid();
      });
    });
  }

  function renderPosGrid() {
    const grid = document.getElementById('posProductGrid');
    const qRaw = ui.posSearch.trim();
    const q = qRaw.toLowerCase();

    const filtered = state.products
      .filter((p) => {
        const codeMatch = p.code && String(p.code).toLowerCase().includes(q);
        if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q) && !codeMatch) {
          return false;
        }
        if (ui.posCategory === 'fav') return Boolean(p.favorite);
        if (ui.posCategory !== 'all') return p.category === ui.posCategory;
        return true;
      })
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es-CL', { sensitivity: 'base', numeric: true }));

    if (filtered.length === 0) {
      const createLabel = qRaw
        ? `＋ Crear "${escapeHtml(qRaw)}" y agregarlo a la venta`
        : '＋ Agregar Producto Nuevo';
      grid.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align:center;">
          <p style="margin:0 0 10px; font-weight:700;">No hay productos con esa búsqueda.</p>
          <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-bottom:8px;">
            <button type="button" id="btnCreateFromSearch" class="btn btn-primary">${createLabel}</button>
          </div>
          <p class="helper-text" style="margin:0;">O use <strong>⚡ Venta Rápida ($)</strong> para cobrar un monto libre.</p>
        </div>
      `;
      document.getElementById('btnCreateFromSearch').addEventListener('click', () => {
        openProductModal(null, { prefillName: qRaw, addToCartAfter: true });
      });
      return;
    }

    const cartQtyMap = new Map();
    for (const item of ui.cart) {
      if (item.productId) {
        cartQtyMap.set(item.productId, (cartQtyMap.get(item.productId) || 0) + item.qty);
      }
    }

    grid.innerHTML = filtered
      .map((p) => {
        const stockClass = p.stock <= 0 ? 'stock-out' : p.stock <= p.minStock ? 'stock-low' : 'stock-ok';
        const stockLabel = p.stock <= 0 ? 'Agotado' : `Quedan ${p.stock}`;
        const inCartQty = cartQtyMap.get(p.id) || 0;
        const rightHint =
          inCartQty > 0
            ? `<span class="pos-in-cart-badge">✓ ${inCartQty} en bolsa</span>`
            : p.stock <= 0
              ? `<span class="pos-row-hint">Sin stock (vender igual)</span>`
              : `<span class="pos-row-hint">＋ Agregar</span>`;
        return `
        <button type="button" class="pos-card pos-list-item ${p.stock <= 0 ? 'is-out' : ''} ${inCartQty > 0 ? 'is-in-cart' : ''}" data-add-prod="${escapeHtml(p.id)}">
          <div class="pos-row-main">
            <span class="pos-row-name">${escapeHtml(p.name)}${p.favorite ? ' ⭐' : ''}</span>
            <div class="pos-row-meta">
              <span>${escapeHtml(p.category)}</span>
              <span class="stock-badge ${stockClass}">${stockLabel}</span>
            </div>
          </div>
          <div class="pos-row-right">
            <span class="pos-row-price">${formatCLP(p.price)}</span>
            ${rightHint}
          </div>
        </button>
      `;
      })
      .join('');

    grid.querySelectorAll('[data-add-prod]').forEach((card) => {
      card.addEventListener('click', () => addProductToCart(card.dataset.addProd));
    });
  }

  function addProductToCart(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;

    const existing = ui.cart.find((item) => item.productId === prod.id);
    if (existing) {
      existing.qty += 1;
    } else {
      ui.cart.push({
        productId: prod.id,
        name: prod.name,
        qty: 1,
        unitPrice: prod.price,
        unitCost: prod.cost,
        isQuickSale: false
      });
    }

    if (prod.stock <= 0) {
      showToast(`"${prod.name}" figura en 0 en bodega. Igual se agregó para no frenar la venta.`, 'warning');
    }
    playBeep('ok');
    renderPosGrid();
    renderCartPanel();
  }

  /* ==================== ESCÁNER DE CÓDIGO DE BARRAS (ANDROID + IPHONE) ==================== */

  function findProductByCode(rawCode) {
    const clean = String(rawCode || '').trim().toLowerCase();
    if (!clean) return null;
    return state.products.find((p) => String(p.code || '').trim().toLowerCase() === clean) || null;
  }

  const scanner = {
    active: false,
    mode: 'sell',
    stream: null,
    videoTrack: null,
    torchOn: false,
    timerId: null,
    nativeDetector: null,
    zxingReader: null,
    canvas: null,
    ctx: null,
    lastCode: '',
    lastAt: 0,
    paused: false,
    onCode: null,
    detecting: false
  };

  function updateScannerCartBar() {
    const bar = document.getElementById('scannerCartBar');
    if (!bar) return;
    if (scanner.mode !== 'sell' || ui.cart.length === 0) {
      bar.classList.add('is-hidden');
      return;
    }
    const { count, total } = getCartTotals();
    document.getElementById('scannerCartCount').textContent = `${count} ${count === 1 ? 'producto' : 'productos'}`;
    document.getElementById('scannerCartTotal').textContent = formatCLP(total);
    bar.classList.remove('is-hidden');
  }

  async function initBarcodeDetectorEngine() {
    if ('BarcodeDetector' in window) {
      try {
        const wanted = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'];
        let formats = wanted;
        if (typeof window.BarcodeDetector.getSupportedFormats === 'function') {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          const usable = wanted.filter((f) => supported.includes(f));
          if (usable.length > 0) {
            formats = usable;
          } else {
            return false;
          }
        }
        scanner.nativeDetector = new window.BarcodeDetector({ formats });
        return true;
      } catch (_) {
        scanner.nativeDetector = null;
      }
    }
    return false;
  }

  function decodeFrameWithZXing(videoEl) {
    if (!window.ZXing || !videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return '';
    if (!scanner.zxingReader) {
      const hints = new Map();
      const formats = [
        window.ZXing.BarcodeFormat.EAN_13,
        window.ZXing.BarcodeFormat.EAN_8,
        window.ZXing.BarcodeFormat.UPC_A,
        window.ZXing.BarcodeFormat.UPC_E,
        window.ZXing.BarcodeFormat.CODE_128,
        window.ZXing.BarcodeFormat.CODE_39,
        window.ZXing.BarcodeFormat.ITF,
        window.ZXing.BarcodeFormat.QR_CODE
      ].filter((f) => f !== undefined);
      hints.set(window.ZXing.DecodeHintType.POSSIBLE_FORMATS, formats);
      hints.set(window.ZXing.DecodeHintType.TRY_HARDER, true);
      scanner.zxingReader = new window.ZXing.MultiFormatReader();
      scanner.zxingReader.setHints(hints);
    }
    if (!scanner.canvas) {
      scanner.canvas = document.createElement('canvas');
      scanner.ctx = scanner.canvas.getContext('2d', { willReadFrequently: true });
    }
    const scale = Math.min(1, 640 / videoEl.videoWidth);
    const w = Math.max(1, Math.round(videoEl.videoWidth * scale));
    const h = Math.max(1, Math.round(videoEl.videoHeight * scale));
    if (scanner.canvas.width !== w || scanner.canvas.height !== h) {
      scanner.canvas.width = w;
      scanner.canvas.height = h;
    }
    scanner.ctx.drawImage(videoEl, 0, 0, w, h);
    try {
      const lumSource = new window.ZXing.HTMLCanvasElementLuminanceSource(scanner.canvas);
      const bitmap = new window.ZXing.BinaryBitmap(new window.ZXing.HybridBinarizer(lumSource));
      const res = scanner.zxingReader.decode(bitmap);
      return res && typeof res.getText === 'function' ? String(res.getText()).trim() : '';
    } catch (_) {
      return '';
    }
  }

  function flashScannerFrame() {
    const frame = document.getElementById('scannerFrame');
    if (!frame) return;
    frame.classList.add('is-hit');
    setTimeout(() => frame.classList.remove('is-hit'), 450);
  }

  function handleDetectedBarcode(rawCode, fromManual = false) {
    const code = String(rawCode || '').trim();
    if (!code || !scanner.active) return;

    const now = Date.now();
    if (!fromManual) {
      if (scanner.paused) return;
      if (code === scanner.lastCode && now - scanner.lastAt < 1600) return;
      if (now - scanner.lastAt < 700) return;
    }

    scanner.lastCode = code;
    scanner.lastAt = now;
    flashScannerFrame();
    if (navigator.vibrate) {
      try {
        navigator.vibrate(70);
      } catch (_) {
        // Ignorar si no soporta vibración
      }
    }

    if (scanner.mode === 'capture') {
      const cb = scanner.onCode;
      closeBarcodeScanner();
      if (typeof cb === 'function') cb(code);
      return;
    }

    const found = findProductByCode(code);
    const statusBox = document.getElementById('scannerStatusBox');
    const notFoundBox = document.getElementById('scannerNotFoundBox');

    if (scanner.mode === 'inventory') {
      closeBarcodeScanner();
      if (found) {
        playBeep('ok');
        showToast(`📦 Encontrado: ${found.name}`);
        openRestockModal(found.id);
      } else {
        playBeep('ok');
        showToast(`Código ${code} nuevo. Complete nombre y precio.`);
        openProductModal(null, { prefillCode: code });
      }
      return;
    }

    // Modo 'sell'
    if (found) {
      notFoundBox.classList.add('is-hidden');
      scanner.paused = false;
      addProductToCart(found.id);
      statusBox.classList.add('is-hit');
      statusBox.textContent = `✅ +1 ${found.name} (${formatCLP(found.price)})`;
      updateScannerCartBar();
    } else {
      playBeep('undo');
      scanner.paused = true;
      statusBox.classList.remove('is-hit');
      statusBox.textContent = `Código leído: ${code}`;
      document.getElementById('scannerNotFoundText').textContent =
        `El código ${code} todavía no está anotado en su kiosco.`;
      notFoundBox.classList.remove('is-hidden');

      const createBtn = document.getElementById('btnScannerCreateProd');
      createBtn.onclick = () => {
        closeBarcodeScanner();
        openProductModal(null, { prefillCode: code, addToCartAfter: true });
      };
      const resumeBtn = document.getElementById('btnScannerResume');
      resumeBtn.onclick = () => {
        notFoundBox.classList.add('is-hidden');
        scanner.paused = false;
        statusBox.textContent = 'Apunte la cámara al código de barras del envase.';
      };
    }
  }

  async function startScannerLoop() {
    const videoEl = document.getElementById('scannerVideo');
    const hasNative = await initBarcodeDetectorEngine();

    if (scanner.timerId) {
      clearInterval(scanner.timerId);
      scanner.timerId = null;
    }

    scanner.timerId = setInterval(async () => {
      if (!scanner.active || scanner.paused || scanner.detecting) return;
      if (!videoEl || videoEl.readyState < 2) return;
      scanner.detecting = true;
      try {
        let code = '';
        if (hasNative && scanner.nativeDetector) {
          try {
            const barcodes = await scanner.nativeDetector.detect(videoEl);
            if (Array.isArray(barcodes) && barcodes.length > 0 && barcodes[0].rawValue) {
              code = String(barcodes[0].rawValue).trim();
            }
          } catch (_) {
            // Intentar fallback con ZXing
          }
        }
        if (!code) {
          code = decodeFrameWithZXing(videoEl);
        }
        if (code) {
          handleDetectedBarcode(code, false);
        }
      } finally {
        scanner.detecting = false;
      }
    }, 240);
  }

  async function openBarcodeScanner({ mode = 'sell', title = '📷 Escanear producto', onCode = null } = {}) {
    closeBarcodeScanner();

    scanner.active = true;
    scanner.mode = mode;
    scanner.onCode = onCode;
    scanner.lastCode = '';
    scanner.lastAt = 0;
    scanner.paused = false;
    scanner.torchOn = false;

    const overlay = document.getElementById('scannerOverlay');
    const statusBox = document.getElementById('scannerStatusBox');
    const notFoundBox = document.getElementById('scannerNotFoundBox');
    const camMsg = document.getElementById('scannerCameraMsg');
    const torchBtn = document.getElementById('btnScannerTorch');
    const manualIn = document.getElementById('scannerManualInput');

    document.getElementById('scannerTitle').textContent = title;
    statusBox.classList.remove('is-hit');
    statusBox.textContent = 'Apunte la cámara al código de barras del envase.';
    notFoundBox.classList.add('is-hidden');
    camMsg.classList.add('is-hidden');
    torchBtn.classList.add('is-hidden');
    torchBtn.textContent = '🔦 Linterna';
    manualIn.value = '';
    updateScannerCartBar();
    overlay.classList.remove('is-hidden');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camMsg.textContent = 'Este navegador no permite abrir la cámara aquí. Puede escribir el código abajo.';
      camMsg.classList.remove('is-hidden');
      manualIn.focus();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      if (!scanner.active) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      scanner.stream = stream;
      const videoEl = document.getElementById('scannerVideo');
      videoEl.srcObject = stream;
      await videoEl.play().catch(() => {});

      const tracks = stream.getVideoTracks();
      scanner.videoTrack = tracks[0] || null;
      if (scanner.videoTrack && typeof scanner.videoTrack.getCapabilities === 'function') {
        const caps = scanner.videoTrack.getCapabilities();
        if (caps && caps.torch) {
          torchBtn.classList.remove('is-hidden');
        }
      }

      await startScannerLoop();
    } catch (_) {
      camMsg.textContent =
        'No se pudo activar la cámara (verifique permiso de cámara o HTTPS). Puede escribir el código abajo.';
      camMsg.classList.remove('is-hidden');
      manualIn.focus();
    }
  }

  function closeBarcodeScanner() {
    scanner.active = false;
    scanner.paused = false;
    scanner.detecting = false;
    scanner.onCode = null;
    if (scanner.timerId) {
      clearInterval(scanner.timerId);
      scanner.timerId = null;
    }
    if (scanner.videoTrack && scanner.torchOn && typeof scanner.videoTrack.applyConstraints === 'function') {
      scanner.videoTrack.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
    }
    scanner.torchOn = false;
    scanner.videoTrack = null;
    if (scanner.stream) {
      scanner.stream.getTracks().forEach((t) => t.stop());
      scanner.stream = null;
    }
    const videoEl = document.getElementById('scannerVideo');
    if (videoEl) videoEl.srcObject = null;
    const overlay = document.getElementById('scannerOverlay');
    if (overlay) overlay.classList.add('is-hidden');
  }

  function recordQuickCashSale(description, price, cost) {
    const today = getLocalDateKey();
    const sale = {
      id: generateId('sale'),
      dateKey: today,
      timestamp: Date.now(),
      seller: getActiveSellerName(),
      items: [
        {
          productId: null,
          name: description || 'Venta rápida',
          qty: 1,
          unitPrice: price,
          unitCost: cost,
          stockDeducted: 0,
          isQuickSale: true
        }
      ],
      subtotal: price,
      discount: 0,
      total: price,
      totalCost: cost,
      paymentMethod: 'efectivo',
      cashReceived: price,
      change: 0,
      customerName: '',
      fiadoPaid: true,
      fiadoPaidDate: null,
      fiadoPaidMethod: null,
      voided: false
    };
    state.sales.unshift(sale);
    saveState();
    playBeep('ok');
    showToast(`✅ Cobrado en efectivo: ${formatCLP(price)}`, 'ok', {
      actionLabel: '↩ Deshacer',
      onAction: () => voidSaleById(sale.id),
      durationMs: 5500
    });
    renderActiveTab();
  }

  function updateCartItemQty(index, delta) {
    const item = ui.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      ui.cart.splice(index, 1);
    }
    renderPosGrid();
    renderCartPanel();
  }

  function openSetCartQtyModal(index) {
    const item = ui.cart[index];
    if (!item) return;
    openModal({
      title: `Cantidad: ${item.name}`,
      bodyHtml: `
        <div>
          <label for="modalCartQtyIn" class="field-label">Escriba cuántas unidades lleva:</label>
          <input type="text" id="modalCartQtyIn" class="input-lg input-money" inputmode="numeric" value="${item.qty}">
        </div>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="mSave" class="btn btn-primary">Aplicar cantidad</button>
      `,
      onMount: () => {
        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => {
          const val = parseCLP(document.getElementById('modalCartQtyIn').value);
          if (val <= 0) {
            ui.cart.splice(index, 1);
          } else {
            item.qty = val;
          }
          closeModal();
          renderPosGrid();
          renderCartPanel();
        });
      }
    });
  }

  function renderCartPanel() {
    const listEl = document.getElementById('cartItems');
    const totalEl = document.getElementById('cartTotal');
    const confirmBtn = document.getElementById('btnConfirmSale');
    const mobileBar = document.getElementById('mobileCartBar');
    const mobileCount = document.getElementById('mobileCartCount');
    const mobileTotal = document.getElementById('mobileCartTotal');

    const { subtotal, discount, total, count } = getCartTotals();
    totalEl.textContent = formatCLP(total);

    const subtotalLine = document.getElementById('cartSubtotalLine');
    const discountRow = document.getElementById('discountRow');
    discountRow.classList.toggle('is-hidden', !ui.showDiscount);
    if (discount > 0) {
      subtotalLine.textContent = `Subtotal ${formatCLP(subtotal)} − ${formatCLP(discount)}`;
      subtotalLine.classList.remove('is-hidden');
    } else {
      subtotalLine.classList.add('is-hidden');
    }

    if (ui.cart.length === 0) {
      listEl.innerHTML = `<div class="cart-empty">Toque cualquier producto para empezar la venta.</div>`;
      confirmBtn.disabled = true;
      mobileBar.classList.add('is-hidden');
      document.getElementById('cartPanel').classList.remove('mobile-open');
    } else {
      listEl.innerHTML = ui.cart
        .map(
          (item, idx) => `
        <div class="cart-item-row">
          <div class="cart-item-head">
            <span>${escapeHtml(item.name)}</span>
            <strong>${formatCLP(item.unitPrice * item.qty)}</strong>
          </div>
          <div class="cart-item-controls">
            <span style="font-size:0.82rem; color:var(--text-muted);">${formatCLP(item.unitPrice)} c/u</span>
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-cart-minus="${idx}" aria-label="Restar uno">−</button>
              <button type="button" class="qty-val-btn" data-cart-setqty="${idx}" title="Tocar para escribir cantidad">${item.qty}</button>
              <button type="button" class="qty-btn" data-cart-plus="${idx}" aria-label="Sumar uno">＋</button>
              <button type="button" class="btn btn-ghost-danger btn-sm" data-cart-del="${idx}" aria-label="Quitar producto">🗑️</button>
            </div>
          </div>
        </div>
      `
        )
        .join('');

      listEl.querySelectorAll('[data-cart-minus]').forEach((b) =>
        b.addEventListener('click', () => updateCartItemQty(Number(b.dataset.cartMinus), -1))
      );
      listEl.querySelectorAll('[data-cart-setqty]').forEach((b) =>
        b.addEventListener('click', () => openSetCartQtyModal(Number(b.dataset.cartSetqty)))
      );
      listEl.querySelectorAll('[data-cart-plus]').forEach((b) =>
        b.addEventListener('click', () => updateCartItemQty(Number(b.dataset.cartPlus), 1))
      );
      listEl.querySelectorAll('[data-cart-del]').forEach((b) =>
        b.addEventListener('click', () => {
          ui.cart.splice(Number(b.dataset.cartDel), 1);
          renderPosGrid();
          renderCartPanel();
        })
      );

      mobileBar.classList.remove('is-hidden');
      mobileCount.textContent = `${count} ${count === 1 ? 'producto' : 'productos'}`;
      mobileTotal.textContent = formatCLP(total);
    }

    // Medios de pago
    document.querySelectorAll('.pay-btn').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.method === ui.paymentMethod);
    });
    document.getElementById('cashChangeBox').classList.toggle('is-hidden', ui.paymentMethod !== 'efectivo');
    document.getElementById('fiadoBox').classList.toggle('is-hidden', ui.paymentMethod !== 'fiado');

    // Cálculo de vuelto
    let cashValid = true;
    if (ui.paymentMethod === 'efectivo') {
      const cashBanner = document.getElementById('cashChangeBanner');
      const cashChangeVal = document.getElementById('cashChangeValue');
      const received = parseCLP(ui.cashReceivedRaw);
      if (!ui.cashReceivedRaw.trim() || total === 0) {
        cashBanner.classList.remove('is-insufficient');
        cashChangeVal.textContent = total > 0 ? '$0 (pago justo)' : '$0';
      } else if (received < total) {
        cashBanner.classList.add('is-insufficient');
        cashChangeVal.textContent = `Falta ${formatCLP(total - received)}`;
        cashValid = false;
      } else {
        cashBanner.classList.remove('is-insufficient');
        cashChangeVal.textContent = formatCLP(received - total);
      }
    }

    if (ui.paymentMethod === 'fiado') {
      renderFiadoSuggestions();
    }

    const fiadoValid = ui.paymentMethod !== 'fiado' || ui.fiadoName.trim().length > 0;
    confirmBtn.disabled = ui.cart.length === 0 || !cashValid || !fiadoValid;
  }

  function renderFiadoSuggestions() {
    const container = document.getElementById('fiadoSuggestions');
    const names = [...new Set(
      state.sales
        .filter((s) => s.paymentMethod === 'fiado' && s.customerName)
        .map((s) => s.customerName.trim())
    )].slice(0, 6);

    if (names.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = names
      .map(
        (name) =>
          `<button type="button" class="fiado-chip-btn" data-fiado-suggest="${escapeHtml(name)}">${escapeHtml(name)}</button>`
      )
      .join('');

    container.querySelectorAll('[data-fiado-suggest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.fiadoName = btn.dataset.fiadoSuggest;
        document.getElementById('fiadoNameInput').value = ui.fiadoName;
        renderCartPanel();
      });
    });
  }

  function confirmSale() {
    if (ui.isProcessing || ui.cart.length === 0) return;
    ui.isProcessing = true;

    try {
      const { subtotal, discount, total, totalCost } = getCartTotals();
      const today = getLocalDateKey();

      let cashReceived = total;
      let change = 0;
      if (ui.paymentMethod === 'efectivo') {
        const parsed = parseCLP(ui.cashReceivedRaw);
        if (ui.cashReceivedRaw.trim()) {
          if (parsed < total) {
            showToast('El monto recibido es menor al total.', 'danger');
            return;
          }
          cashReceived = parsed;
          change = parsed - total;
        }
      }

      const customerName = ui.paymentMethod === 'fiado' ? ui.fiadoName.trim() : '';
      if (ui.paymentMethod === 'fiado' && !customerName) {
        showToast('Escriba el nombre del vecino para anotar el fiado.', 'warning');
        return;
      }

      const saleItems = ui.cart.map((item) => {
        let stockDeducted = 0;
        if (item.productId) {
          const prod = state.products.find((p) => p.id === item.productId);
          if (prod) {
            stockDeducted = Math.min(prod.stock, item.qty);
            prod.stock = Math.max(0, prod.stock - item.qty);
          }
        }
        return {
          productId: item.productId,
          name: item.name,
          qty: item.qty,
          unitPrice: item.unitPrice,
          unitCost: item.unitCost,
          stockDeducted,
          isQuickSale: Boolean(item.isQuickSale)
        };
      });

      const sale = {
        id: generateId('sale'),
        dateKey: today,
        timestamp: Date.now(),
        seller: getActiveSellerName(),
        items: saleItems,
        subtotal,
        discount,
        total,
        totalCost,
        paymentMethod: ui.paymentMethod,
        cashReceived: ui.paymentMethod === 'efectivo' ? cashReceived : total,
        change: ui.paymentMethod === 'efectivo' ? change : 0,
        customerName,
        fiadoPaid: ui.paymentMethod !== 'fiado',
        fiadoPaidDate: null,
        fiadoPaidMethod: null,
        voided: false
      };

      state.sales.unshift(sale);
      saveState();

      // Reiniciar carrito
      ui.cart = [];
      ui.discountRaw = '';
      ui.showDiscount = false;
      ui.cashReceivedRaw = '';
      ui.fiadoName = '';
      document.getElementById('cartDiscountInput').value = '';
      document.getElementById('cashReceivedInput').value = '';
      document.getElementById('fiadoNameInput').value = '';
      document.getElementById('cartPanel').classList.remove('mobile-open');

      playBeep('ok');
      const msg =
        sale.paymentMethod === 'efectivo' && sale.change > 0
          ? `✅ Venta guardada (${formatCLP(sale.total)}). Vuelto: ${formatCLP(sale.change)}`
          : `✅ Venta guardada por ${formatCLP(sale.total)}`;
      showToast(msg, 'ok', {
        actionLabel: '↩ Deshacer',
        onAction: () => voidSaleById(sale.id),
        durationMs: 5500
      });
      renderActiveTab();
    } finally {
      ui.isProcessing = false;
    }
  }

  function voidSaleById(saleId) {
    if (ui.isProcessing) return;
    const sale = state.sales.find((s) => s.id === saleId);
    if (!sale || sale.voided) return;

    openConfirmModal({
      title: 'Anular venta',
      message: `¿Seguro que desea anular esta venta de ${formatCLP(sale.total)}? Se devolverán los productos al inventario.`,
      confirmText: 'Sí, anular y devolver stock',
      confirmClass: 'btn-danger',
      onConfirm: () => {
        if (sale.voided) return;
        sale.voided = true;
        for (const item of sale.items) {
          if (item.productId) {
            const prod = state.products.find((p) => p.id === item.productId);
            if (prod) {
              const restoreQty = typeof item.stockDeducted === 'number' ? item.stockDeducted : item.qty;
              prod.stock += restoreQty;
            }
          }
        }
        saveState();
        playBeep('undo');
        showToast('Venta anulada y stock devuelto al inventario.', 'warning');
        renderActiveTab();
      }
    });
  }

  function renderTodaySalesList() {
    const today = getLocalDateKey();
    const todaySales = state.sales.filter((s) => s.dateKey === today);
    const activeCount = todaySales.filter((s) => !s.voided).length;
    document.getElementById('todaySalesCount').textContent = `${activeCount} ${activeCount === 1 ? 'venta' : 'ventas'}`;

    const list = document.getElementById('todaySalesList');
    if (todaySales.length === 0) {
      list.innerHTML = `<p class="helper-text" style="margin:0;">Aún no registra ventas hoy.</p>`;
      return;
    }

    const methodLabels = {
      efectivo: '💵 Efectivo',
      tarjeta: '💳 Tarjeta',
      transferencia: '📱 Transferencia',
      fiado: '📒 Fiado'
    };

    list.innerHTML = todaySales
      .slice(0, 8)
      .map((s) => {
        const itemsText = s.items.map((i) => `${i.qty}x ${i.name}`).join(', ');
        const extra = s.paymentMethod === 'fiado' && s.customerName ? ` • ${s.customerName}` : '';
        return `
        <div class="sale-row ${s.voided ? 'is-voided' : ''}">
          <div class="sale-row-info">
            <strong>${formatCLP(s.total)} — ${methodLabels[s.paymentMethod] || s.paymentMethod}${escapeHtml(extra)}</strong>
            <span class="sale-row-meta">${formatTime(s.timestamp)} • ${escapeHtml(s.seller)} • ${escapeHtml(itemsText)}</span>
          </div>
          <div class="sale-row-actions">
            ${
              s.voided
                ? '<span class="pill-muted">Anulada</span>'
                : `<button type="button" class="btn btn-ghost-danger btn-sm" data-void-sale="${escapeHtml(s.id)}">↩ Deshacer</button>`
            }
          </div>
        </div>
      `;
      })
      .join('');

    list.querySelectorAll('[data-void-sale]').forEach((btn) => {
      btn.addEventListener('click', () => voidSaleById(btn.dataset.voidSale));
    });
  }

  /* ==================== 2. PESTAÑA INVENTARIO ==================== */

  function renderInvSummaryAndBadge() {
    const totalCount = state.products.length;
    const totalCostValue = state.products.reduce((acc, p) => acc + p.cost * p.stock, 0);
    const lowOrOut = state.products.filter((p) => p.stock <= p.minStock).length;

    document.getElementById('invSummary').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Productos</div>
        <div class="kpi-value">${totalCount}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Dinero invertido</div>
        <div class="kpi-value">${formatCLP(totalCostValue)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Por reponer</div>
        <div class="kpi-value ${lowOrOut > 0 ? 'text-danger' : 'text-success'}">${lowOrOut}</div>
      </div>
    `;
    applyPreferences();
  }

  const inlineSaveTimers = new Map();

  function renderProductosView() {
    renderInvSummaryAndBadge();

    const toggleBtn = document.getElementById('btnTogglePriceTable');
    if (toggleBtn) {
      toggleBtn.textContent = ui.invViewMode === 'table' ? '📋 Ver Tarjetas' : '📋 Ver Planilla';
    }

    document.querySelectorAll('[data-inv-filter]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.invFilter === ui.invFilter);
    });

    const q = ui.invSearch.trim().toLowerCase();
    const filtered = state.products
      .filter((p) => {
        const codeMatch = p.code && String(p.code).toLowerCase().includes(q);
        if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q) && !codeMatch) return false;
        if (ui.invFilter === 'low') return p.stock > 0 && p.stock <= p.minStock;
        if (ui.invFilter === 'out') return p.stock <= 0;
        if (ui.invFilter === 'lowmargin') return calcMarginInfo(p.cost, p.price).pct < 20;
        return true;
      })
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es-CL', { sensitivity: 'base', numeric: true }));

    const listEl = document.getElementById('invProductList');
    if (ui.invViewMode === 'table') {
      listEl.className = '';
      listEl.innerHTML = `
        <div class="price-table-wrap">
          <table class="price-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Me cuesta ($)</th>
                <th>Precio venta ($)</th>
                <th>Gano c/u</th>
                <th>Stock</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr class="price-empty-row"><td colspan="6" style="text-align:center; padding:16px; color:var(--text-muted); font-weight:700;">No hay productos en este filtro. Toque "+ Nuevo Producto" arriba para agregar uno.</td></tr>`
                  : filtered
                      .map((p) => {
                        const { profit, pct } = calcMarginInfo(p.cost, p.price);
                        const profitClass = profit <= 0 ? 'text-danger' : pct < 20 ? 'text-warning' : 'text-success';
                        return `
                          <tr>
                            <td class="cell-prod">
                              <strong>${escapeHtml(p.name)}</strong>
                              <div class="sale-row-meta">${escapeHtml(p.category)}${p.code ? ` • Cód: ${escapeHtml(p.code)}` : ''}</div>
                            </td>
                            <td class="cell-cost" data-label="Costo ($)">
                              <input type="text" class="price-inline-input" inputmode="numeric" value="${p.cost}" data-inline-field="cost" data-prod-id="${escapeHtml(p.id)}" aria-label="Costo de ${escapeHtml(p.name)}">
                            </td>
                            <td class="cell-price" data-label="Venta ($)">
                              <input type="text" class="price-inline-input is-price" inputmode="numeric" value="${p.price}" data-inline-field="price" data-prod-id="${escapeHtml(p.id)}" aria-label="Precio de venta de ${escapeHtml(p.name)}">
                            </td>
                            <td data-row-profit="${escapeHtml(p.id)}" data-label="Ganancia:" class="cell-profit ${profitClass}" style="font-weight:800; line-height:1.2;">
                              ${formatCLP(profit)} (${pct}%)
                            </td>
                            <td class="cell-stock" data-label="Stock">
                              <input type="text" class="price-inline-input is-stock" inputmode="numeric" value="${p.stock}" data-inline-field="stock" data-prod-id="${escapeHtml(p.id)}" aria-label="Stock de ${escapeHtml(p.name)}">
                            </td>
                            <td class="cell-actions">
                              <div class="table-actions-cell">
                                <button type="button" class="btn btn-primary btn-xs" data-restock-prod="${escapeHtml(p.id)}" title="Sumar mercadería">＋ Stock</button>
                                <button type="button" class="btn btn-secondary btn-xs" data-edit-prod="${escapeHtml(p.id)}" title="Editar detalles">✏️<span class="mobile-action-label"> Editar</span></button>
                                <button type="button" class="btn btn-ghost-danger btn-xs" data-quick-del-prod="${escapeHtml(p.id)}" aria-label="Eliminar ${escapeHtml(p.name)}" title="Eliminar producto">🗑️<span class="mobile-action-label"> Borrar</span></button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      `;

      listEl.querySelectorAll('[data-inline-field]').forEach((input) => {
        input.addEventListener('input', () => {
          const prod = state.products.find((x) => x.id === input.dataset.prodId);
          if (!prod) return;
          const field = input.dataset.inlineField;
          prod[field] = parseCLP(input.value);
          saveState();

          const { profit, pct } = calcMarginInfo(prod.cost, prod.price);
          const profitCell = listEl.querySelector(`[data-row-profit="${CSS.escape(prod.id)}"]`);
          if (profitCell) {
            profitCell.className = `cell-profit ${profit <= 0 ? 'text-danger' : pct < 20 ? 'text-warning' : 'text-success'}`;
            profitCell.innerHTML = `${formatCLP(profit)} (${pct}%) <span class="inline-saved-badge">✓ Guardado</span>`;
            const prevTimer = inlineSaveTimers.get(prod.id);
            if (prevTimer) clearTimeout(prevTimer);
            inlineSaveTimers.set(
              prod.id,
              setTimeout(() => {
                const badge = profitCell.querySelector('.inline-saved-badge');
                if (badge) badge.remove();
                inlineSaveTimers.delete(prod.id);
              }, 1800)
            );
          }
          renderInvSummaryAndBadge();
        });
      });

      listEl.querySelectorAll('[data-restock-prod]').forEach((b) =>
        b.addEventListener('click', () => openRestockModal(b.dataset.restockProd))
      );
      listEl.querySelectorAll('[data-edit-prod]').forEach((b) =>
        b.addEventListener('click', () => openProductModal(b.dataset.editProd))
      );
      listEl.querySelectorAll('[data-quick-del-prod]').forEach((b) =>
        b.addEventListener('click', () => {
          const prod = state.products.find((x) => x.id === b.dataset.quickDelProd);
          if (!prod) return;
          openConfirmModal({
            title: 'Eliminar producto',
            message: `¿Seguro que desea eliminar "${prod.name}" de su lista de productos?`,
            confirmText: 'Sí, eliminar',
            confirmClass: 'btn-danger',
            onConfirm: () => {
              state.products = state.products.filter((x) => x.id !== prod.id);
              saveState();
              playBeep('undo');
              showToast(`"${prod.name}" eliminado.`);
              renderActiveTab();
            }
          });
        })
      );
      return;
    }

    if (filtered.length === 0) {
      listEl.className = 'inv-list';
      listEl.innerHTML = `<div class="card"><p style="margin:0;">No hay productos en este filtro.</p></div>`;
      return;
    }

    listEl.className = 'inv-list';

    listEl.innerHTML = filtered
      .map((p) => {
        const { profit, pct } = calcMarginInfo(p.cost, p.price);
        const stockClass = p.stock <= 0 ? 'stock-out' : p.stock <= p.minStock ? 'stock-low' : 'stock-ok';
        const stockLabel = p.stock <= 0 ? 'Agotado (0)' : p.stock <= p.minStock ? `Quedan pocos (${p.stock})` : `Stock: ${p.stock}`;
        const marginWarn = pct < 20 ? `<span class="stock-badge stock-low">⚠️ Margen ${pct}%</span>` : '';

        return `
        <article class="inv-card">
          <div class="inv-card-header">
            <div>
              <h3 class="inv-card-title">${p.favorite ? '⭐ ' : ''}${escapeHtml(p.name)}</h3>
              <span class="pos-card-cat">${escapeHtml(p.category)} • Mínimo: ${p.minStock}${p.code ? ` • Cód: ${escapeHtml(p.code)}` : ''}</span>
            </div>
            <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
              <span class="stock-badge ${stockClass}">${stockLabel}</span>
              ${marginWarn}
            </div>
          </div>

          <div class="inv-metrics">
            <div class="inv-metric-item">
              <span class="inv-metric-label">Me cuesta</span>
              <span class="inv-metric-val">${formatCLP(p.cost)}</span>
            </div>
            <div class="inv-metric-item">
              <span class="inv-metric-label">Lo vendo a</span>
              <span class="inv-metric-val">${formatCLP(p.price)}</span>
            </div>
            <div class="inv-metric-item">
              <span class="inv-metric-label">Gano por c/u</span>
              <span class="inv-metric-val ${profit <= 0 ? 'text-danger' : 'text-success'}">${formatCLP(profit)} (${pct}%)</span>
            </div>
          </div>

          <div class="inv-card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-restock-prod="${escapeHtml(p.id)}">＋ Llegó mercadería</button>
            <button type="button" class="btn btn-secondary btn-sm" data-edit-prod="${escapeHtml(p.id)}">✏️ Editar</button>
            <button type="button" class="btn btn-ghost-danger btn-sm" data-shrink-prod="${escapeHtml(p.id)}">🗑️ Merma / Borrar</button>
          </div>
        </article>
      `;
      })
      .join('');

    listEl.querySelectorAll('[data-restock-prod]').forEach((b) =>
      b.addEventListener('click', () => openRestockModal(b.dataset.restockProd))
    );
    listEl.querySelectorAll('[data-edit-prod]').forEach((b) =>
      b.addEventListener('click', () => openProductModal(b.dataset.editProd))
    );
    listEl.querySelectorAll('[data-shrink-prod]').forEach((b) =>
      b.addEventListener('click', () => openShrinkOrDeleteModal(b.dataset.shrinkProd))
    );
  }

  /* ==================== 3. PESTAÑA GASTOS ==================== */

  function renderGastosView() {
    document.querySelectorAll('.exp-type-btn').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.exptype === ui.expenseType);
    });
    document.querySelectorAll('.exp-method-btn').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.expmethod === ui.expenseMethod);
    });
    document.querySelectorAll('[data-exp-period]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.expPeriod === ui.expensePeriod);
    });

    const startKey = getPeriodStartKey(ui.expensePeriod);
    const filtered = state.expenses.filter((e) => e.dateKey >= startKey);
    const totalAll = filtered.reduce((acc, e) => acc + e.amount, 0);
    const totalCash = filtered.filter((e) => e.method === 'efectivo').reduce((acc, e) => acc + e.amount, 0);

    document.getElementById('expensesSummaryBanner').innerHTML = `
      <span>Total salidas: <strong>${formatCLP(totalAll)}</strong></span>
      <span>Salió del cajón (efectivo): <strong>${formatCLP(totalCash)}</strong></span>
    `;

    const typeLabels = {
      mercaderia: '📦 Proveedor / Mercadería',
      local: '💡 Cuentas del local',
      retiro: '🏠 Retiro para la casa',
      merma: '🗑️ Merma / Vencido'
    };

    const listEl = document.getElementById('expensesList');
    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="helper-text" style="margin:0;">No hay salidas anotadas en este período.</p>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (e) => `
      <div class="expense-row">
        <div>
          <strong>${formatCLP(e.amount)} — ${typeLabels[e.type] || e.type}</strong>
          <div class="sale-row-meta">
            ${escapeHtml(e.description)} • ${e.method === 'efectivo' ? '💵 Efectivo cajón' : '💳 Banco/Transf.'} • ${e.dateKey} ${formatTime(e.timestamp)}
          </div>
        </div>
        <button type="button" class="btn btn-ghost-danger btn-sm" data-del-exp="${escapeHtml(e.id)}">Eliminar</button>
      </div>
    `
      )
      .join('');

    listEl.querySelectorAll('[data-del-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const expId = btn.dataset.delExp;
        openConfirmModal({
          title: 'Eliminar salida',
          message: '¿Desea borrar este registro de gasto o retiro?',
          confirmText: 'Sí, eliminar',
          onConfirm: () => {
            state.expenses = state.expenses.filter((x) => x.id !== expId);
            saveState();
            showToast('Registro eliminado.');
            renderActiveTab();
          }
        });
      });
    });
  }

  /* ==================== 4. PESTAÑA NEGOCIO ==================== */

  function computeMetricsForPeriod(period) {
    const startKey = getPeriodStartKey(period);
    const sales = state.sales.filter((s) => !s.voided && s.dateKey >= startKey);
    const expenses = state.expenses.filter((e) => e.dateKey >= startKey);

    const byMethod = { efectivo: 0, tarjeta: 0, transferencia: 0, fiado: 0 };
    let totalSales = 0;
    let totalCostOfGoods = 0;

    const productProfitMap = new Map();
    const categorySalesMap = new Map();
    const soldProductIds = new Set();
    const prodCategoryLookup = new Map(state.products.map((p) => [p.id, p.category || 'Varios']));

    for (const s of sales) {
      totalSales += s.total;
      totalCostOfGoods += s.totalCost;
      byMethod[s.paymentMethod] = (byMethod[s.paymentMethod] || 0) + s.total;

      for (const item of s.items) {
        if (item.productId) soldProductIds.add(item.productId);
        const key = item.productId || `quick:${item.name}`;
        const prev = productProfitMap.get(key) || { name: item.name, qty: 0, revenue: 0, profit: 0 };
        prev.qty += item.qty;
        prev.revenue += item.unitPrice * item.qty;
        prev.profit += (item.unitPrice - item.unitCost) * item.qty;
        productProfitMap.set(key, prev);

        const catName = item.isQuickSale ? 'Venta rápida' : (prodCategoryLookup.get(item.productId) || 'Varios');
        categorySalesMap.set(catName, (categorySalesMap.get(catName) || 0) + item.unitPrice * item.qty);
      }
    }

    const mercaderiaExp = expenses.filter((e) => e.type === 'mercaderia').reduce((a, e) => a + e.amount, 0);
    const localExp = expenses.filter((e) => e.type === 'local').reduce((a, e) => a + e.amount, 0);
    const retiroExp = expenses.filter((e) => e.type === 'retiro').reduce((a, e) => a + e.amount, 0);
    const mermaExp = expenses.filter((e) => e.type === 'merma').reduce((a, e) => a + e.amount, 0);
    const totalExpensesAll = mercaderiaExp + localExp + retiroExp + mermaExp;

    // Fiados cobrados en este período
    const fiadosCollectedPeriod = state.sales
      .filter((s) => !s.voided && s.paymentMethod === 'fiado' && s.fiadoPaid && s.fiadoPaidDate >= startKey)
      .reduce((a, s) => a + s.total, 0);

    // Ganancia de tus ventas (sin doble descontar compras de mercadería)
    const operatingProfit = totalSales - totalCostOfGoods - localExp - mermaExp;
    // Plata que quedó en mano (flujo real de caja del período)
    const cashFlowNet =
      byMethod.efectivo + byMethod.tarjeta + byMethod.transferencia + fiadosCollectedPeriod - totalExpensesAll;

    const topProfitProducts = Array.from(productProfitMap.values())
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);

    return {
      sales,
      expenses,
      totalSales,
      byMethod,
      totalCostOfGoods,
      mercaderiaExp,
      localExp,
      retiroExp,
      mermaExp,
      totalExpensesAll,
      operatingProfit,
      cashFlowNet,
      topProfitProducts,
      categorySalesMap,
      soldProductIds
    };
  }

  function computeTodayDrawer() {
    const today = getLocalDateKey();
    const opening = getOpeningCashForDate(today);
    const cashSales = state.sales
      .filter((s) => !s.voided && s.dateKey === today && s.paymentMethod === 'efectivo')
      .reduce((a, s) => a + s.total, 0);
    const fiadosCash = state.sales
      .filter(
        (s) =>
          !s.voided &&
          s.paymentMethod === 'fiado' &&
          s.fiadoPaid &&
          s.fiadoPaidDate === today &&
          s.fiadoPaidMethod === 'efectivo'
      )
      .reduce((a, s) => a + s.total, 0);
    const cashOut = state.expenses
      .filter((e) => e.dateKey === today && e.method === 'efectivo')
      .reduce((a, e) => a + e.amount, 0);

    const expected = opening + cashSales + fiadosCash - cashOut;
    const counted = Object.prototype.hasOwnProperty.call(state.countedCashByDate, today)
      ? state.countedCashByDate[today]
      : null;

    return { today, opening, cashSales, fiadosCash, cashOut, expected, counted };
  }

  function renderNegocioView() {
    document.querySelectorAll('[data-report-period]').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.reportPeriod === ui.reportPeriod);
    });

    const m = computeMetricsForPeriod(ui.reportPeriod);
    const investedInventoryTotal = state.products.reduce(
      (acc, p) => acc + Math.max(0, (Number(p.cost) || 0) * (Number(p.stock) || 0)),
      0
    );

    document.getElementById('kpiGrid').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Lo que vendiste</div>
        <div class="kpi-value">${formatCLP(m.totalSales)}</div>
        <div class="kpi-sub">
          💵 ${formatCLP(m.byMethod.efectivo)} • 💳 ${formatCLP(m.byMethod.tarjeta)}<br>
          📱 ${formatCLP(m.byMethod.transferencia)} • 📒 Fiado ${formatCLP(m.byMethod.fiado)}
        </div>
      </div>

      <div class="kpi-card is-highlight">
        <div class="kpi-label">Ganancia de ventas</div>
        <div class="kpi-value ${m.operatingProfit < 0 ? 'text-danger' : 'text-success'}">${formatCLP(m.operatingProfit)}</div>
        <div class="kpi-sub">
          Lo que ganaste sobre el costo de lo vendido.
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Dinero invertido</div>
        <div class="kpi-value">${formatCLP(investedInventoryTotal)}</div>
        <div class="kpi-sub">En mercadería actual (${state.products.length} productos).</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Gastos y retiros</div>
        <div class="kpi-value">${formatCLP(m.totalExpensesAll)}</div>
        <div class="kpi-sub">
          📦 Merc.: ${formatCLP(m.mercaderiaExp)} • 💡 Local: ${formatCLP(m.localExp)}<br>
          🏠 Casa: ${formatCLP(m.retiroExp)} • 🗑️ Mermas: ${formatCLP(m.mermaExp)}
        </div>
      </div>
    `;

    renderNegocioCharts(m);
    renderDrawerCard();
    renderInsightsCards(m);
  }

  function renderNegocioCharts(m) {
    // 1. Dinero Invertido (Inventario al costo o estado de stock)
    const invSubTabs = [
      { id: 'category', label: '💰 Por categoría' },
      { id: 'stock', label: '📦 Estado stock' }
    ];

    let invItems = [];
    let invFormatValue = formatCLP;
    let invTotalLabel = 'Invertido';
    let invSubtitle = 'Dónde está invertido tu dinero en mercadería (al costo).';
    let invEmptyText = 'Agrega productos con stock para ver el dinero invertido.';

    if (ui.invChartMode === 'stock') {
      const normalCount = state.products.filter((p) => p.stock > p.minStock).length;
      const lowCount = state.products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
      const outCount = state.products.filter((p) => p.stock <= 0).length;
      invItems = [
        { label: 'Stock normal', value: normalCount, color: 'var(--chart-6)' },
        { label: 'Quedan pocos', value: lowCount, color: 'var(--chart-3)' },
        { label: 'Agotados (0)', value: outCount, color: 'var(--chart-5)' }
      ];
      invFormatValue = (v) => `${Math.round(v)} prod.`;
      invTotalLabel = 'Productos';
      invSubtitle = 'Cuántos productos están bien, por acabarse o agotados.';
      invEmptyText = 'Aún no tienes productos registrados.';
    } else {
      const catMap = new Map();
      for (const p of state.products) {
        const val = Math.max(0, (Number(p.cost) || 0) * (Number(p.stock) || 0));
        if (val <= 0) continue;
        const cat = p.category || 'Varios';
        catMap.set(cat, (catMap.get(cat) || 0) + val);
      }
      const sortedInv = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);
      const topInv = sortedInv.slice(0, 5);
      const restInvSum = sortedInv.slice(5).reduce((a, [, val]) => a + val, 0);
      invItems = topInv.map(([label, value], idx) => ({
        label,
        value,
        color: CHART_COLORS[idx % CHART_COLORS.length]
      }));
      if (restInvSum > 0) {
        invItems.push({ label: 'Otras', value: restInvSum, color: CHART_COLORS[5] });
      }
    }

    renderChartWidget(document.getElementById('chartInvestedCard'), {
      id: `inv_${ui.invChartMode}`,
      title: ui.invChartMode === 'stock' ? '📦 Estado del Stock' : '💰 Dinero Invertido',
      subtitle: invSubtitle,
      defaultType: 'donut',
      items: invItems,
      formatValue: invFormatValue,
      totalLabel: invTotalLabel,
      emptyText: invEmptyText,
      subTabs: invSubTabs,
      activeSubTab: ui.invChartMode,
      onSubTabChange: (mode) => {
        ui.invChartMode = mode;
        renderNegocioCharts(m);
      }
    });

    // 2. Gráfico unificado de Ventas y Gastos con selector de tema
    const bizSubTabs = [
      { id: 'payments', label: '💳 Pagos' },
      { id: 'categories', label: '🏷️ Categorías' },
      { id: 'financial', label: '📈 Resumen' },
      { id: 'expenses', label: '🧾 Gastos' },
      { id: 'top_profit', label: '🏆 Top ganancia' },
      { id: 'daily', label: '📅 Por día' }
    ];

    const topic = bizSubTabs.some((t) => t.id === ui.bizChartTopic) ? ui.bizChartTopic : 'payments';
    let bizConfig = {
      id: `neg_${topic}`,
      title: '📊 Ventas y Gastos',
      formatValue: formatCLP,
      totalLabel: 'Total',
      subTabs: bizSubTabs,
      activeSubTab: topic,
      onSubTabChange: (nextTopic) => {
        ui.bizChartTopic = nextTopic;
        renderNegocioCharts(m);
      }
    };

    if (topic === 'payments') {
      bizConfig = {
        ...bizConfig,
        subtitle: 'Reparto de lo vendido según medio de pago.',
        defaultType: 'donut',
        totalLabel: 'Vendido',
        emptyText: 'Aún no hay ventas en este período para graficar.',
        items: [
          { label: '💵 Efectivo', value: m.byMethod.efectivo, color: 'var(--chart-1)' },
          { label: '💳 Tarjeta', value: m.byMethod.tarjeta, color: 'var(--chart-2)' },
          { label: '📱 Transferencia', value: m.byMethod.transferencia, color: 'var(--chart-3)' },
          { label: '📒 Fiado', value: m.byMethod.fiado, color: 'var(--chart-4)' }
        ]
      };
    } else if (topic === 'categories') {
      const sortedCats = Array.from(m.categorySalesMap.entries()).sort((a, b) => b[1] - a[1]);
      const topCats = sortedCats.slice(0, 5);
      const otherCatsSum = sortedCats.slice(5).reduce((a, [, v]) => a + v, 0);
      const catItems = topCats.map(([label, value], idx) => ({
        label,
        value,
        color: CHART_COLORS[idx % CHART_COLORS.length]
      }));
      if (otherCatsSum > 0) {
        catItems.push({ label: 'Otras', value: otherCatsSum, color: CHART_COLORS[5] });
      }
      bizConfig = {
        ...bizConfig,
        subtitle: 'Qué secciones del kiosco generan más ventas ($).',
        defaultType: 'bar',
        totalLabel: 'Vendido',
        emptyText: 'Aún no hay ventas por categoría en este período.',
        items: catItems
      };
    } else if (topic === 'financial') {
      bizConfig = {
        ...bizConfig,
        subtitleByType: {
          bar: 'Comparación entre vendido, costo, gastos y ganancia.',
          donut: 'Cómo se reparte lo que vendiste entre costo, gastos y ganancia.'
        },
        defaultType: 'bar',
        totalLabel: 'Vendido',
        emptyText: 'Registra ventas o gastos para ver el resumen.',
        showPctInBar: false,
        showZeroInBar: true,
        itemsByType: {
          bar: [
            { label: 'Lo que vendiste', value: m.totalSales, color: 'var(--chart-2)' },
            { label: 'Costo mercadería', value: m.totalCostOfGoods, color: 'var(--chart-3)' },
            { label: 'Gastos y retiros', value: m.totalExpensesAll, color: 'var(--chart-5)' },
            { label: 'Ganancia ventas', value: m.operatingProfit, color: m.operatingProfit < 0 ? 'var(--danger)' : 'var(--chart-6)' }
          ],
          donut: [
            { label: 'Costo mercadería', value: m.totalCostOfGoods, color: 'var(--chart-3)' },
            { label: 'Gastos local / Merma', value: m.localExp + m.mermaExp, color: 'var(--chart-5)' },
            { label: 'Ganancia positiva', value: Math.max(0, m.operatingProfit), color: 'var(--chart-6)' }
          ]
        }
      };
    } else if (topic === 'expenses') {
      bizConfig = {
        ...bizConfig,
        subtitle: 'En qué salió el dinero durante este período.',
        defaultType: 'donut',
        totalLabel: 'Salidas',
        emptyText: 'Aún no hay gastos o compras en este período.',
        items: [
          { label: '📦 Mercadería / Proveedor', value: m.mercaderiaExp, color: 'var(--chart-2)' },
          { label: '💡 Cuentas del local', value: m.localExp, color: 'var(--chart-3)' },
          { label: '🏠 Retiro para la casa', value: m.retiroExp, color: 'var(--chart-4)' },
          { label: '🗑️ Merma / Vencido', value: m.mermaExp, color: 'var(--chart-5)' }
        ]
      };
    } else if (topic === 'top_profit') {
      bizConfig = {
        ...bizConfig,
        subtitle: 'Los 5 productos que más ganancia dejaron.',
        defaultType: 'bar',
        totalLabel: 'Top 5',
        emptyText: 'Aún no hay ventas registradas en este período.',
        items: m.topProfitProducts.map((item, idx) => ({
          label: item.name,
          value: item.profit,
          color: CHART_COLORS[idx % CHART_COLORS.length]
        }))
      };
    } else {
      const dayMap = new Map();
      for (const s of m.sales) {
        dayMap.set(s.dateKey, (dayMap.get(s.dateKey) || 0) + s.total);
      }
      const dayItems = Array.from(dayMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-7)
        .map(([dateKey, value], idx) => ({
          label: formatShortDateKey(dateKey),
          value,
          color: CHART_COLORS[idx % CHART_COLORS.length]
        }));
      bizConfig = {
        ...bizConfig,
        subtitle: 'Evolución de ventas en los últimos días con movimiento.',
        defaultType: 'bar',
        totalLabel: 'Período',
        emptyText: 'Aún no hay días con ventas en este período.',
        showPctInBar: false,
        items: dayItems
      };
    }

    renderChartWidget(document.getElementById('chartBusinessCard'), bizConfig);
  }

  function renderDrawerCard() {
    const d = computeTodayDrawer();
    const countedVal = d.counted !== null && d.counted !== undefined ? String(d.counted) : '';
    let verdictHtml = '<span class="pill-muted">Escriba cuánto contó para revisar</span>';

    if (d.counted !== null && d.counted !== undefined && d.counted !== '') {
      const diff = Number(d.counted) - d.expected;
      if (diff === 0) {
        verdictHtml = `<span class="drawer-verdict stock-ok">✅ Cajón cuadrado exacto</span>`;
      } else if (diff > 0) {
        verdictHtml = `<span class="drawer-verdict stock-low">➕ Sobran ${formatCLP(diff)} en el cajón</span>`;
      } else {
        verdictHtml = `<span class="drawer-verdict stock-out">⚠️ Faltan ${formatCLP(Math.abs(diff))} en el cajón</span>`;
      }
    }

    document.getElementById('cashDrawerCard').innerHTML = `
      <div class="card-header-row">
        <h2>🧮 Cuadre de Caja de Hoy (Solo Efectivo)</h2>
        <button type="button" id="btnEditOpeningFromDrawer" class="btn btn-secondary btn-sm">Cambiar sencillo inicial</button>
      </div>
      <div class="drawer-math-grid">
        <div class="drawer-step">
          <div class="kpi-label">Sencillo inicial</div>
          <strong>${formatCLP(d.opening)}</strong>
        </div>
        <div class="drawer-step">
          <div class="kpi-label">+ Ventas efectivo</div>
          <strong>${formatCLP(d.cashSales)}</strong>
        </div>
        <div class="drawer-step">
          <div class="kpi-label">+ Fiados cobrados efectivo</div>
          <strong>${formatCLP(d.fiadosCash)}</strong>
        </div>
        <div class="drawer-step">
          <div class="kpi-label">− Salidas efectivo</div>
          <strong>${formatCLP(d.cashOut)}</strong>
        </div>
        <div class="drawer-step is-total">
          <div class="kpi-label">= Esperado en cajón</div>
          <strong style="font-size:1.25rem;">${formatCLP(d.expected)}</strong>
        </div>
      </div>
      <div class="drawer-count-row">
        <div class="drawer-count-field">
          <label for="countedCashInput" class="field-label">¿Cuánto efectivo contaste en el cajón?</label>
          <input type="text" id="countedCashInput" class="input-lg input-money" inputmode="numeric" value="${escapeHtml(countedVal)}" placeholder="Ej: ${d.expected}">
        </div>
        <div id="drawerVerdictBox">${verdictHtml}</div>
      </div>
    `;

    document.getElementById('btnEditOpeningFromDrawer').addEventListener('click', openOpeningCashModal);
    document.getElementById('countedCashInput').addEventListener('input', (e) => {
      const raw = e.target.value.trim();
      state.countedCashByDate[d.today] = raw ? parseCLP(raw) : null;
      saveState();
      const box = document.getElementById('drawerVerdictBox');
      if (!raw) {
        box.innerHTML = '<span class="pill-muted">Escriba cuánto contó para revisar</span>';
      } else {
        const diff = parseCLP(raw) - d.expected;
        if (diff === 0) box.innerHTML = `<span class="drawer-verdict stock-ok">✅ Cajón cuadrado exacto</span>`;
        else if (diff > 0) box.innerHTML = `<span class="drawer-verdict stock-low">➕ Sobran ${formatCLP(diff)} en el cajón</span>`;
        else box.innerHTML = `<span class="drawer-verdict stock-out">⚠️ Faltan ${formatCLP(Math.abs(diff))} en el cajón</span>`;
      }
    });
  }

  function buildRestockItems() {
    return state.products
      .filter((p) => p.stock <= p.minStock)
      .map((p) => {
        const suggestedQty = Math.max(p.minStock * 2 - p.stock, p.minStock, 1);
        return {
          product: p,
          suggestedQty,
          estimatedCost: suggestedQty * p.cost
        };
      });
  }

  function renderInsightsCards(m) {
    // 1. Lista de compras sugerida
    const restock = buildRestockItems();
    const totalRestockCost = restock.reduce((a, r) => a + r.estimatedCost, 0);
    const restockCard = document.getElementById('restockListCard');
    restockCard.innerHTML = `
      <h2>🛒 Lista de Compras Sugerida</h2>
      <p class="helper-text">Productos agotados o que quedan pocos. Costo estimado: <strong>${formatCLP(totalRestockCost)}</strong></p>
      <div class="insight-list">
        ${
          restock.length === 0
            ? '<p class="helper-text" style="margin:0;">✅ Todo el inventario está sobre el mínimo.</p>'
            : restock
                .map(
                  (r) => `
                <div class="insight-item">
                  <span><strong>${escapeHtml(r.product.name)}</strong> (hay ${r.product.stock})</span>
                  <span>Pedir ${r.suggestedQty} un. • ${formatCLP(r.estimatedCost)}</span>
                </div>
              `
                )
                .join('')
        }
      </div>
      ${
        restock.length > 0
          ? `<div class="insight-actions">
              <button type="button" id="btnCopyRestock" class="btn btn-secondary btn-sm">📋 Copiar lista</button>
              <button type="button" id="btnWaRestock" class="btn btn-whatsapp btn-sm">📲 Enviar por WhatsApp</button>
            </div>`
          : ''
      }
    `;

    if (restock.length > 0) {
      document.getElementById('btnCopyRestock').addEventListener('click', () => copyText(buildRestockText(restock, totalRestockCost)));
      document.getElementById('btnWaRestock').addEventListener('click', () => openWhatsappText(buildRestockText(restock, totalRestockCost)));
    }

    // 2. Fiados por cobrar
    const pendingFiados = state.sales.filter((s) => !s.voided && s.paymentMethod === 'fiado' && !s.fiadoPaid);
    const totalFiados = pendingFiados.reduce((a, s) => a + s.total, 0);
    const fiadosCard = document.getElementById('fiadosCard');
    fiadosCard.innerHTML = `
      <h2>📒 Fiados por Cobrar</h2>
      <p class="helper-text">Total pendiente por cobrar: <strong class="text-danger">${formatCLP(totalFiados)}</strong></p>
      <div class="insight-list">
        ${
          pendingFiados.length === 0
            ? '<p class="helper-text" style="margin:0;">✅ No hay fiados pendientes.</p>'
            : pendingFiados
                .map(
                  (s) => `
                <div class="insight-item">
                  <div>
                    <strong>${escapeHtml(s.customerName || 'Vecino')}</strong> — ${formatCLP(s.total)}
                    <div class="sale-row-meta">${s.dateKey} • ${escapeHtml(s.items.map((i) => `${i.qty}x ${i.name}`).join(', '))}</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-pay-fiado="${escapeHtml(s.id)}">✅ Cobrar</button>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;

    fiadosCard.querySelectorAll('[data-pay-fiado]').forEach((b) => {
      b.addEventListener('click', () => openCollectFiadoModal(b.dataset.payFiado));
    });

    // 3. Top 5 ganancia
    const topCard = document.getElementById('topProfitCard');
    topCard.innerHTML = `
      <h2>🏆 Lo que más plata te deja</h2>
      <p class="helper-text">Productos que más ganancia total dejaron en el período.</p>
      <div class="insight-list">
        ${
          m.topProfitProducts.length === 0
            ? '<p class="helper-text" style="margin:0;">Aún no hay ventas en este período.</p>'
            : m.topProfitProducts
                .map(
                  (item, idx) => `
                <div class="insight-item">
                  <span><strong>${idx + 1}. ${escapeHtml(item.name)}</strong> (${item.qty} un.)</span>
                  <strong class="text-success">+${formatCLP(item.profit)}</strong>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;

    // 4. Ojo con el precio (margen < 20%)
    const lowMargin = state.products.filter((p) => calcMarginInfo(p.cost, p.price).pct < 20);
    const lowMarginCard = document.getElementById('lowMarginCard');
    lowMarginCard.innerHTML = `
      <h2>⚠️ Ojo con el precio (Margen bajo)</h2>
      <p class="helper-text">Productos que dejan menos del 20% de ganancia.</p>
      <div class="insight-list">
        ${
          lowMargin.length === 0
            ? '<p class="helper-text" style="margin:0;">✅ Todos tus productos dejan buen margen.</p>'
            : lowMargin
                .map((p) => {
                  const { profit, pct } = calcMarginInfo(p.cost, p.price);
                  return `
                  <div class="insight-item">
                    <div>
                      <strong>${escapeHtml(p.name)}</strong>
                      <div class="sale-row-meta">Cuesta ${formatCLP(p.cost)} • Vende ${formatCLP(p.price)} • Gana ${formatCLP(profit)} (${pct}%)</div>
                    </div>
                    <button type="button" class="btn btn-warning btn-sm" data-adjust-price="${escapeHtml(p.id)}">Ajustar precio</button>
                  </div>
                `;
                })
                .join('')
        }
      </div>
    `;

    lowMarginCard.querySelectorAll('[data-adjust-price]').forEach((b) => {
      b.addEventListener('click', () => openProductModal(b.dataset.adjustPrice));
    });

    // 5. Plata dormida
    const deadStock = state.products
      .filter((p) => p.stock > 0 && !m.soldProductIds.has(p.id))
      .sort((a, b) => b.stock * b.cost - a.stock * a.cost)
      .slice(0, 6);
    const deadCard = document.getElementById('deadStockCard');
    deadCard.innerHTML = `
      <h2>💤 Plata dormida (Sin ventas)</h2>
      <p class="helper-text">Productos con stock que no se vendieron en este período.</p>
      <div class="insight-list">
        ${
          deadStock.length === 0
            ? '<p class="helper-text" style="margin:0;">✅ Todo tu stock tuvo movimiento.</p>'
            : deadStock
                .map(
                  (p) => `
                <div class="insight-item">
                  <span><strong>${escapeHtml(p.name)}</strong> (${p.stock} un.)</span>
                  <span>${formatCLP(p.stock * p.cost)} quietos</span>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;

    // 6. Ventas por persona / turno
    const sellerMap = new Map();
    for (const s of m.sales) {
      const who = s.seller || 'Dueño';
      const prev = sellerMap.get(who) || { count: 0, total: 0 };
      prev.count += 1;
      prev.total += s.total;
      sellerMap.set(who, prev);
    }
    const sellerRows = Array.from(sellerMap.entries()).sort((a, b) => b[1].total - a[1].total);
    document.getElementById('sellerBreakdownCard').innerHTML = `
      <h2>👥 Ventas por Persona / Turno</h2>
      <p class="helper-text">Cuánto vendió cada persona que atendió en el período.</p>
      <div class="insight-list">
        ${
          sellerRows.length === 0
            ? '<p class="helper-text" style="margin:0;">Aún no hay ventas registradas.</p>'
            : sellerRows
                .map(
                  ([who, info]) => `
                <div class="insight-item">
                  <span><strong>${escapeHtml(who)}</strong> (${info.count} ${info.count === 1 ? 'venta' : 'ventas'})</span>
                  <strong>${formatCLP(info.total)}</strong>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;

    // 7. Resumen día por día
    const dayMap = new Map();
    for (const s of m.sales) {
      const prev = dayMap.get(s.dateKey) || { dateKey: s.dateKey, sales: 0, cost: 0, count: 0 };
      prev.sales += s.total;
      prev.cost += s.totalCost;
      prev.count += 1;
      dayMap.set(s.dateKey, prev);
    }
    const dayRows = Array.from(dayMap.values())
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, 14);
    document.getElementById('dailyHistoryCard').innerHTML = `
      <h2>📅 Resumen Día por Día</h2>
      <p class="helper-text">Últimos días con ventas (ventas y ganancia bruta aproximada).</p>
      <div class="insight-list">
        ${
          dayRows.length === 0
            ? '<p class="helper-text" style="margin:0;">Aún no hay días registrados.</p>'
            : dayRows
                .map(
                  (d) => `
                <div class="insight-item">
                  <span><strong>${escapeHtml(d.dateKey)}</strong> (${d.count} ${d.count === 1 ? 'venta' : 'ventas'})</span>
                  <span>Vendido ${formatCLP(d.sales)} • <strong class="text-success">+${formatCLP(d.sales - d.cost)}</strong></span>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;
  }

  /* ==================== WHATSAPP Y RESPALDO ==================== */

  function buildRestockText(restock, totalCost) {
    const lines = [
      `🛒 *Lista de Compras — ${state.settings.storeName}*`,
      ...restock.map((r) => `• ${r.product.name}: pedir ${r.suggestedQty} un. (aprox ${formatCLP(r.estimatedCost)})`),
      `*Total estimado:* ${formatCLP(totalCost)}`
    ];
    return lines.join('\n');
  }

  function buildTodayCloseText() {
    const today = getLocalDateKey();
    const m = computeMetricsForPeriod('today');
    const d = computeTodayDrawer();
    const lines = [
      `🏪 *Cierre del Día — ${state.settings.storeName}*`,
      `📅 Fecha: ${today}`,
      `💰 Vendido hoy: ${formatCLP(m.totalSales)}`,
      `  • Efectivo: ${formatCLP(m.byMethod.efectivo)}`,
      `  • Tarjeta: ${formatCLP(m.byMethod.tarjeta)}`,
      `  • Transferencia: ${formatCLP(m.byMethod.transferencia)}`,
      `  • Fiado: ${formatCLP(m.byMethod.fiado)}`,
      `📦 Costo de lo vendido: ${formatCLP(m.totalCostOfGoods)}`,
      `🧾 Gastos/Retiros/Compras: ${formatCLP(m.totalExpensesAll)}`,
      `✅ Ganancia de ventas: ${formatCLP(m.operatingProfit)}`,
      `🧮 Efectivo esperado en cajón: ${formatCLP(d.expected)}`
    ];
    return lines.join('\n');
  }

  function openWhatsappText(text) {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Lista copiada. Ya puede pegarla en WhatsApp.');
        return;
      }
    } catch (_) {
      // Fallback
    }
    openModal({
      title: 'Copiar texto',
      bodyHtml: `<textarea class="input-lg" rows="7" readonly>${escapeHtml(text)}</textarea>`,
      footerHtml: `<button type="button" id="btnCloseCopy" class="btn btn-primary">Listo</button>`,
      onMount: () => document.getElementById('btnCloseCopy').addEventListener('click', closeModal)
    });
  }

  function exportBackup() {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-kiosco-${getLocalDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada.');
  }

  function restoreBackupFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.sales)) {
          showToast('El archivo no es un respaldo válido de Kiosco Fácil.', 'danger');
          return;
        }
        openConfirmModal({
          title: 'Restaurar copia de seguridad',
          message: `Se cargarán ${parsed.products.length} productos y ${parsed.sales.length} ventas. Esto reemplazará los datos actuales de este dispositivo.`,
          confirmText: 'Sí, restaurar copia',
          confirmClass: 'btn-primary',
          onConfirm: () => {
            normalizeState(parsed);
            saveState();
            ui.cart = [];
            showToast('Copia restaurada con éxito.');
            renderActiveTab();
          }
        });
      } catch (_) {
        showToast('No se pudo leer el archivo elegido.', 'danger');
      }
    };
    reader.readAsText(file);
  }

  /* ==================== MODALES OPERATIVOS ==================== */

  function openOpeningCashModal() {
    const today = getLocalDateKey();
    const current = getOpeningCashForDate(today);
    openModal({
      title: '💵 Sencillo inicial de hoy',
      bodyHtml: `
        <p class="helper-text" style="margin:0;">¿Con cuánta plata en efectivo partió el cajón esta mañana para dar vueltos?</p>
        <div>
          <label for="modalOpeningInput" class="field-label">Monto inicial ($)</label>
          <input type="text" id="modalOpeningInput" class="input-lg input-money" inputmode="numeric" value="${current}">
        </div>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="mSave" class="btn btn-primary">Guardar sencillo</button>
      `,
      onMount: () => {
        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => {
          state.openingCashByDate[today] = parseCLP(document.getElementById('modalOpeningInput').value);
          saveState();
          closeModal();
          showToast('Sencillo inicial actualizado.');
          renderActiveTab();
        });
      }
    });
  }

  function addQuickSaleToCart(description, price, cost) {
    ui.cart.push({
      productId: null,
      name: description || 'Venta rápida',
      qty: 1,
      unitPrice: price,
      unitCost: cost,
      isQuickSale: true
    });
    playBeep('ok');
    renderCartPanel();
  }

  function openQuickSaleModal() {
    openModal({
      title: '⚡ Cobrar monto rápido ($)',
      bodyHtml: `
        <p class="helper-text" style="margin:0;">Para cobrar algo suelto o que aún no anota en su lista.</p>
        <div>
          <label for="qsPrice" class="field-label">¿Cuánto cobra? ($)</label>
          <input type="text" id="qsPrice" class="input-lg input-money" inputmode="numeric" placeholder="Ej: 1000">
          <div class="quick-amount-grid" role="group" aria-label="Montos rápidos">
            <button type="button" class="quick-amt-btn" data-qs-amt="500">$500</button>
            <button type="button" class="quick-amt-btn" data-qs-amt="1000">$1.000</button>
            <button type="button" class="quick-amt-btn" data-qs-amt="1500">$1.500</button>
            <button type="button" class="quick-amt-btn" data-qs-amt="2000">$2.000</button>
            <button type="button" class="quick-amt-btn" data-qs-amt="3000">$3.000</button>
            <button type="button" class="quick-amt-btn" data-qs-amt="5000">$5.000</button>
          </div>
        </div>
        <div class="form-grid-2">
          <div>
            <label for="qsDesc" class="field-label">Detalle (opcional)</label>
            <input type="text" id="qsDesc" class="input-lg" placeholder="Ej: Dulces, recarga">
          </div>
          <div>
            <label for="qsCost" class="field-label">Costo aprox. (opcional)</label>
            <input type="text" id="qsCost" class="input-lg input-money" inputmode="numeric" placeholder="Ej: 650">
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="mSave" class="btn btn-accent">＋ Sumar a bolsa</button>
        <button type="button" id="mQuickCashNow" class="btn btn-primary">✅ Cobrar en Efectivo ahora</button>
      `,
      onMount: () => {
        const priceIn = document.getElementById('qsPrice');
        const descIn = document.getElementById('qsDesc');
        const costIn = document.getElementById('qsCost');

        function readQuickValues() {
          const price = parseCLP(priceIn.value);
          if (price <= 0) {
            showToast('Escriba o toque un monto mayor a $0.', 'warning');
            priceIn.focus();
            return null;
          }
          const desc = descIn.value.trim() || 'Venta rápida';
          const rawCost = costIn.value.trim();
          const cost = rawCost ? parseCLP(rawCost) : Math.round(price * 0.65);
          return { price, desc, cost };
        }

        document.querySelectorAll('[data-qs-amt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            priceIn.value = btn.dataset.qsAmt;
          });
        });

        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => {
          const v = readQuickValues();
          if (!v) return;
          closeModal();
          addQuickSaleToCart(v.desc, v.price, v.cost);
        });
        document.getElementById('mQuickCashNow').addEventListener('click', () => {
          const v = readQuickValues();
          if (!v) return;
          closeModal();
          recordQuickCashSale(v.desc, v.price, v.cost);
        });
      }
    });
  }

  function openProductModal(productId = null, options = {}) {
    const existing = productId ? state.products.find((p) => p.id === productId) : null;
    const prefillName = existing ? existing.name : (options.prefillName || '');
    const prefillCode = existing ? (existing.code || '') : (options.prefillCode || '');
    const addToCartAfter = Boolean(options.addToCartAfter);
    const catOptions = state.categories
      .map(
        (c) =>
          `<option value="${escapeHtml(c)}" ${existing && existing.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
      )
      .join('');

    openModal({
      title: existing ? '✏️ Editar Producto' : '＋ Agregar Producto Nuevo',
      bodyHtml: `
        <div>
          <label for="mpName" class="field-label">Nombre del producto</label>
          <input type="text" id="mpName" class="input-lg" value="${escapeHtml(prefillName)}" placeholder="Ej: Bebida Naranja 1.5 L">
        </div>
        <div class="price-highlight-section">
          <p class="price-highlight-title">💰 Precios del Producto</p>
          <div class="form-grid-2">
            <div>
              <label for="mpCost" class="field-label">Lo que me cuesta ($)</label>
              <input type="text" id="mpCost" class="input-lg input-money" inputmode="numeric" value="${existing ? existing.cost : ''}" placeholder="Ej: 1200">
            </div>
            <div>
              <label for="mpPrice" class="field-label">Precio de venta ($)</label>
              <input type="text" id="mpPrice" class="input-lg input-money" inputmode="numeric" value="${existing ? existing.price : ''}" placeholder="Ej: 1800">
            </div>
          </div>
          <div class="margin-preset-row">
            <span class="margin-preset-label">Sugerir precio según costo:</span>
            <button type="button" class="margin-preset-btn" data-mp-markup="30">+30%</button>
            <button type="button" class="margin-preset-btn" data-mp-markup="40">+40%</button>
            <button type="button" class="margin-preset-btn" data-mp-markup="50">+50%</button>
          </div>
          <div id="mpLiveProfit" class="live-profit-box">Escriba costo y precio de venta para ver su ganancia.</div>
        </div>
        <div class="form-grid-2">
          <div>
            <label for="mpCat" class="field-label">Categoría</label>
            <select id="mpCat" class="input-lg">${catOptions}</select>
          </div>
          <div>
            <label for="mpCode" class="field-label">Código de barras (opcional)</label>
            <div class="code-input-row">
              <input type="text" id="mpCode" class="input-lg" value="${escapeHtml(prefillCode)}" placeholder="Ej: 7801610">
              <button type="button" id="btnModalScanCode" class="btn btn-secondary">📷 Leer</button>
            </div>
          </div>
        </div>
        <div class="form-grid-2">
          <div>
            <label for="mpStock" class="field-label">Cantidad actual</label>
            <input type="text" id="mpStock" class="input-lg" inputmode="numeric" value="${existing ? existing.stock : '10'}">
          </div>
          <div>
            <label for="mpMin" class="field-label">Avisar si quedan menos de</label>
            <input type="text" id="mpMin" class="input-lg" inputmode="numeric" value="${existing ? existing.minStock : '5'}">
          </div>
        </div>
        <label style="display:flex; align-items:center; gap:10px; font-weight:700; cursor:pointer;">
          <input type="checkbox" id="mpFav" style="width:24px; height:24px;" ${existing?.favorite ? 'checked' : ''}>
          ⭐ Mostrar en "Más vendidos" para cobrar en 1 toque
        </label>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        ${!existing && !addToCartAfter ? '<button type="button" id="mSaveAndNew" class="btn btn-accent">Guardar y agregar otro</button>' : ''}
        <button type="button" id="mSave" class="btn btn-primary">${addToCartAfter ? 'Guardar y agregar a la venta' : 'Guardar producto'}</button>
      `,
      onMount: () => {
        const nameIn = document.getElementById('mpName');
        const codeIn = document.getElementById('mpCode');
        const costIn = document.getElementById('mpCost');
        const priceIn = document.getElementById('mpPrice');
        const stockIn = document.getElementById('mpStock');
        const minIn = document.getElementById('mpMin');
        const favIn = document.getElementById('mpFav');
        const profitBox = document.getElementById('mpLiveProfit');

        function updateLiveProfit() {
          const c = parseCLP(costIn.value);
          const p = parseCLP(priceIn.value);
          if (p <= 0) {
            profitBox.className = 'live-profit-box';
            profitBox.textContent = 'Escriba el precio de venta para calcular su ganancia.';
            return;
          }
          const { profit, pct } = calcMarginInfo(c, p);
          if (profit <= 0) {
            profitBox.className = 'live-profit-box is-danger';
            profitBox.textContent = `🚨 OJO: Con este precio PIERDE o sale empatado (${formatCLP(profit)} por unidad).`;
          } else if (pct < 20) {
            profitBox.className = 'live-profit-box is-warning';
            profitBox.textContent = `⚠️ Margen bajo: por cada uno gana ${formatCLP(profit)} (${pct}%).`;
          } else {
            profitBox.className = 'live-profit-box';
            profitBox.textContent = `✅ Por cada uno gana ${formatCLP(profit)} (${pct}% de ganancia).`;
          }
        }

        function saveProductFromModal(closeAfter) {
          const name = nameIn.value.trim();
          const code = codeIn.value.trim();
          const category = document.getElementById('mpCat').value;
          const cost = parseCLP(costIn.value);
          const price = parseCLP(priceIn.value);
          const stock = parseCLP(stockIn.value);
          const minStock = parseCLP(minIn.value);
          const favorite = favIn.checked;

          if (!name) {
            showToast('Escriba el nombre del producto.', 'warning');
            nameIn.focus();
            return;
          }
          if (price <= 0) {
            showToast('El precio de venta debe ser mayor a $0.', 'warning');
            priceIn.focus();
            return;
          }

          let savedProd = existing;
          if (existing) {
            existing.name = name;
            existing.code = code;
            existing.category = category;
            existing.cost = cost;
            existing.price = price;
            existing.stock = stock;
            existing.minStock = minStock;
            existing.favorite = favorite;
            showToast('Producto actualizado.');
          } else {
            savedProd = {
              id: generateId('prod'),
              name,
              code,
              category,
              cost,
              price,
              stock,
              minStock,
              favorite
            };
            state.products.unshift(savedProd);
            showToast(`"${name}" agregado al kiosco.`);
          }

          saveState();
          playBeep('ok');

          if (addToCartAfter && savedProd) {
            addProductToCart(savedProd.id);
          }

          if (closeAfter) {
            closeModal();
            renderActiveTab();
          } else {
            nameIn.value = '';
            codeIn.value = '';
            costIn.value = '';
            priceIn.value = '';
            stockIn.value = '10';
            minIn.value = '5';
            favIn.checked = false;
            updateLiveProfit();
            renderActiveTab();
            nameIn.focus();
          }
        }

        costIn.addEventListener('input', updateLiveProfit);
        priceIn.addEventListener('input', updateLiveProfit);
        document.querySelectorAll('[data-mp-markup]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const c = parseCLP(costIn.value);
            if (c <= 0) {
              showToast('Escriba primero cuánto le cuesta el producto.', 'warning');
              costIn.focus();
              return;
            }
            priceIn.value = String(suggestPriceCLP(c, Number(btn.dataset.mpMarkup)));
            updateLiveProfit();
          });
        });
        updateLiveProfit();

        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => saveProductFromModal(true));
        const saveAndNewBtn = document.getElementById('mSaveAndNew');
        if (saveAndNewBtn) {
          saveAndNewBtn.addEventListener('click', () => saveProductFromModal(false));
        }

        const scanCodeBtn = document.getElementById('btnModalScanCode');
        if (scanCodeBtn) {
          scanCodeBtn.addEventListener('click', () => {
            openBarcodeScanner({
              mode: 'capture',
              title: '📷 Leer código del producto',
              onCode: (code) => {
                codeIn.value = code;
                playBeep('ok');
                showToast(`Código leído: ${code}`);
                if (!nameIn.value.trim()) nameIn.focus();
                else priceIn.focus();
              }
            });
          });
        }
      }
    });
  }

  function openRestockModal(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;

    openModal({
      title: `＋ Llegó mercadería: ${prod.name}`,
      bodyHtml: `
        <p class="helper-text" style="margin:0;">Stock actual: <strong>${prod.stock} unidades</strong></p>
        <div>
          <label for="mrQty" class="field-label">¿Cuántas unidades llegaron?</label>
          <input type="text" id="mrQty" class="input-lg input-money" inputmode="numeric" value="12">
        </div>
        <div class="price-highlight-section">
          <p class="price-highlight-title">💰 Actualizar Costo y Precio de Venta</p>
          <div class="form-grid-2">
            <div>
              <label for="mrCost" class="field-label">Costo unitario actual ($)</label>
              <input type="text" id="mrCost" class="input-lg input-money" inputmode="numeric" value="${prod.cost}">
            </div>
            <div>
              <label for="mrPrice" class="field-label">Precio de venta ($)</label>
              <input type="text" id="mrPrice" class="input-lg input-money" inputmode="numeric" value="${prod.price}">
            </div>
          </div>
          <div class="margin-preset-row">
            <span class="margin-preset-label">Sugerir precio según costo:</span>
            <button type="button" class="margin-preset-btn" data-mr-markup="30">+30%</button>
            <button type="button" class="margin-preset-btn" data-mr-markup="40">+40%</button>
            <button type="button" class="margin-preset-btn" data-mr-markup="50">+50%</button>
          </div>
          <div id="mrMarginAlert" class="live-profit-box"></div>
        </div>
        <label style="display:flex; align-items:center; gap:10px; font-weight:700; cursor:pointer;">
          <input type="checkbox" id="mrLogExp" style="width:24px; height:24px;" checked>
          Anotar automáticamente el total pagado en GASTOS
        </label>
        <div id="mrPayBox">
          <label for="mrPayMethod" class="field-label">¿Cómo pagó esta mercadería?</label>
          <select id="mrPayMethod" class="input-lg">
            <option value="efectivo">💵 Efectivo del cajón</option>
            <option value="banco">💳 Tarjeta o Transferencia</option>
          </select>
        </div>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="mSave" class="btn btn-primary">Sumar al inventario</button>
      `,
      onMount: () => {
        const qtyIn = document.getElementById('mrQty');
        const costIn = document.getElementById('mrCost');
        const priceIn = document.getElementById('mrPrice');
        const alertBox = document.getElementById('mrMarginAlert');
        const logChk = document.getElementById('mrLogExp');
        const payBox = document.getElementById('mrPayBox');

        function updateRestockPreview() {
          const qty = parseCLP(qtyIn.value);
          const newCost = parseCLP(costIn.value);
          const newPrice = parseCLP(priceIn.value);
          const { profit, pct } = calcMarginInfo(newCost, newPrice);
          const totalBuy = qty * newCost;
          if (profit <= 0) {
            alertBox.className = 'live-profit-box is-danger';
            alertBox.textContent = `🚨 OJO: A ${formatCLP(newPrice)} pierde o sale empatado (${formatCLP(profit)} c/u). Total compra: ${formatCLP(totalBuy)}.`;
          } else if (pct < 20) {
            alertBox.className = 'live-profit-box is-warning';
            alertBox.textContent = `⚠️ Ojo: margen bajo de ${pct}% (ganas ${formatCLP(profit)} c/u). Total compra: ${formatCLP(totalBuy)}.`;
          } else {
            alertBox.className = 'live-profit-box';
            alertBox.textContent = `✅ Margen: ${pct}% (${formatCLP(profit)} c/u). Total compra: ${formatCLP(totalBuy)}.`;
          }
        }

        document.querySelectorAll('[data-mr-markup]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const c = parseCLP(costIn.value);
            if (c <= 0) return;
            priceIn.value = String(suggestPriceCLP(c, Number(btn.dataset.mrMarkup)));
            updateRestockPreview();
          });
        });

        logChk.addEventListener('change', () => payBox.classList.toggle('is-hidden', !logChk.checked));
        qtyIn.addEventListener('input', updateRestockPreview);
        costIn.addEventListener('input', updateRestockPreview);
        priceIn.addEventListener('input', updateRestockPreview);
        updateRestockPreview();

        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => {
          const qty = parseCLP(qtyIn.value);
          const newCost = parseCLP(costIn.value);
          const newPrice = parseCLP(priceIn.value);
          if (qty <= 0) {
            showToast('Ingrese cuántas unidades llegaron.', 'warning');
            return;
          }
          if (newPrice <= 0) {
            showToast('El precio de venta debe ser mayor a $0.', 'warning');
            priceIn.focus();
            return;
          }
          prod.stock += qty;
          prod.cost = newCost;
          prod.price = newPrice;

          if (logChk.checked && qty * newCost > 0) {
            state.expenses.unshift({
              id: generateId('exp'),
              dateKey: getLocalDateKey(),
              timestamp: Date.now(),
              type: 'mercaderia',
              amount: qty * newCost,
              description: `Compra ${qty}x ${prod.name}`,
              method: document.getElementById('mrPayMethod').value,
              seller: getActiveSellerName()
            });
          }

          saveState();
          closeModal();
          playBeep('ok');
          showToast(`Se sumaron ${qty} unidades a ${prod.name}.`);
          renderActiveTab();
        });
      }
    });
  }

  function openShrinkOrDeleteModal(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;

    openModal({
      title: `🗑️ Merma o Borrar: ${prod.name}`,
      bodyHtml: `
        <p class="helper-text" style="margin:0;">Si se venció o rompió mercadería, anote la merma sin borrar el producto. O bórrelo del todo si ya no lo vende.</p>
        <div class="card" style="background:var(--bg-subtle);">
          <label for="msQty" class="field-label">Opción 1: Anotar unidades perdidas / vencidas (hay ${prod.stock})</label>
          <input type="text" id="msQty" class="input-lg" inputmode="numeric" value="1">
          <button type="button" id="btnApplyShrink" class="btn btn-warning" style="width:100%; margin-top:10px;">
            🗑️ Descontar merma del stock
          </button>
        </div>
        <button type="button" id="btnDeleteProdForever" class="btn btn-danger">
          ❌ Eliminar producto del catálogo
        </button>
      `,
      footerHtml: `<button type="button" id="mCancel" class="btn btn-secondary">Cerrar</button>`,
      onMount: () => {
        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('btnApplyShrink').addEventListener('click', () => {
          const qty = parseCLP(document.getElementById('msQty').value);
          if (qty <= 0) return;
          const actual = Math.min(prod.stock, qty);
          prod.stock = Math.max(0, prod.stock - qty);
          if (actual * prod.cost > 0) {
            state.expenses.unshift({
              id: generateId('exp'),
              dateKey: getLocalDateKey(),
              timestamp: Date.now(),
              type: 'merma',
              amount: actual * prod.cost,
              description: `Merma ${actual}x ${prod.name}`,
              method: 'banco',
              seller: getActiveSellerName()
            });
          }
          saveState();
          closeModal();
          showToast(`Se descontó merma de ${prod.name}.`, 'warning');
          renderActiveTab();
        });
        document.getElementById('btnDeleteProdForever').addEventListener('click', () => {
          state.products = state.products.filter((p) => p.id !== prod.id);
          saveState();
          closeModal();
          showToast('Producto eliminado del catálogo.');
          renderActiveTab();
        });
      }
    });
  }

  function openCategoriesModal() {
    function renderCatList() {
      const box = document.getElementById('catListContainer');
      box.innerHTML = state.categories
        .map(
          (cat, idx) => `
          <div class="insight-item">
            <strong>${escapeHtml(cat)}</strong>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" data-rename-cat="${idx}">Renombrar</button>
              <button type="button" class="btn btn-ghost-danger btn-sm" data-del-cat="${idx}" ${state.categories.length <= 1 ? 'disabled' : ''}>Borrar</button>
            </div>
          </div>
        `
        )
        .join('');

      box.querySelectorAll('[data-rename-cat]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = Number(b.dataset.renameCat);
          const oldName = state.categories[idx];
          openModal({
            title: 'Renombrar categoría',
            bodyHtml: `<input type="text" id="renameCatIn" class="input-lg" value="${escapeHtml(oldName)}">`,
            footerHtml: `
              <button type="button" id="mBack" class="btn btn-secondary">Volver</button>
              <button type="button" id="mOk" class="btn btn-primary">Guardar</button>
            `,
            onMount: () => {
              document.getElementById('mBack').addEventListener('click', openCategoriesModal);
              document.getElementById('mOk').addEventListener('click', () => {
                const next = document.getElementById('renameCatIn').value.trim();
                if (!next) return;
                state.categories[idx] = next;
                state.products.forEach((p) => {
                  if (p.category === oldName) p.category = next;
                });
                saveState();
                openCategoriesModal();
                renderActiveTab();
              });
            }
          });
        });
      });

      box.querySelectorAll('[data-del-cat]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = Number(b.dataset.delCat);
          const removed = state.categories[idx];
          if (state.categories.length <= 1) return;
          state.categories.splice(idx, 1);
          const fallback = state.categories[0];
          state.products.forEach((p) => {
            if (p.category === removed) p.category = fallback;
          });
          saveState();
          renderCatList();
          renderActiveTab();
        });
      });
    }

    openModal({
      title: '🏷️ Categorías del Kiosco',
      bodyHtml: `
        <div style="display:flex; gap:8px;">
          <input type="text" id="newCatInput" class="input-lg" placeholder="Nueva categoría (ej: Lácteos)">
          <button type="button" id="btnAddNewCat" class="btn btn-primary">Agregar</button>
        </div>
        <div id="catListContainer" class="insight-list"></div>
      `,
      footerHtml: `<button type="button" id="mDone" class="btn btn-secondary">Cerrar</button>`,
      onMount: () => {
        renderCatList();
        document.getElementById('mDone').addEventListener('click', closeModal);
        document.getElementById('btnAddNewCat').addEventListener('click', () => {
          const val = document.getElementById('newCatInput').value.trim();
          if (!val) return;
          if (!state.categories.includes(val)) {
            state.categories.push(val);
            saveState();
            renderCatList();
            renderActiveTab();
          }
          document.getElementById('newCatInput').value = '';
        });
      }
    });
  }

  function openCollectFiadoModal(saleId) {
    const sale = state.sales.find((s) => s.id === saleId);
    if (!sale || sale.fiadoPaid) return;

    openModal({
      title: `✅ Cobrar Fiado de ${sale.customerName}`,
      bodyHtml: `
        <p style="margin:0; font-size:1.1rem; font-weight:700;">Monto pendiente: <strong class="text-primary">${formatCLP(sale.total)}</strong></p>
        <div>
          <label for="fiadoPayMethod" class="field-label">¿Cómo pagó hoy?</label>
          <select id="fiadoPayMethod" class="input-lg">
            <option value="efectivo">💵 Efectivo (entra al cajón de hoy)</option>
            <option value="transferencia">📱 Transferencia</option>
          </select>
        </div>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="mSave" class="btn btn-primary">Confirmar pago</button>
      `,
      onMount: () => {
        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => {
          sale.fiadoPaid = true;
          sale.fiadoPaidDate = getLocalDateKey();
          sale.fiadoPaidMethod = document.getElementById('fiadoPayMethod').value;
          saveState();
          closeModal();
          playBeep('ok');
          showToast(`Fiado de ${sale.customerName} marcado como pagado.`);
          renderActiveTab();
        });
      }
    });
  }

  function openSettingsModal() {
    const isAdminView = new URLSearchParams(window.location.search).get('admin') === '1';
    const accessSectionHtml = activeClient.requirePin || isAdminView
      ? `
        <hr style="border:none; border-top:2px solid var(--border); width:100%;">
        <div class="settings-access-box">
          ${
            isAdminView
              ? `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="field-label" style="margin:0;">🔗 Acceso de este Kiosco</span>
                  <span class="pill-muted">Espacio: ${escapeHtml(activeClient.id)}</span>
                </div>
                <button type="button" id="btnCopyClientLink" class="btn btn-secondary">🔗 Copiar link para este kiosco</button>`
              : ''
          }
          ${
            activeClient.requirePin
              ? '<button type="button" id="btnLockSession" class="btn btn-warning">🔒 Cerrar sesión (pedir clave de nuevo)</button>'
              : isAdminView
                ? '<button type="button" id="btnOpenPilotDemo" class="btn btn-accent">🔐 Probar pantalla con clave (Piloto)</button>'
                : ''
          }
        </div>
      `
      : '';

    openModal({
      title: '⚙️ Ajustes del Kiosco',
      bodyHtml: `
        <div class="settings-access-box">
          <div>
            <span class="field-label">Tamaño de letra</span>
            <div class="settings-pill-group">
              <button type="button" class="pill-btn ${state.settings.fontScale === 'normal' ? 'is-selected' : ''}" data-set-font="normal">Normal</button>
              <button type="button" class="pill-btn ${state.settings.fontScale === 'large' ? 'is-selected' : ''}" data-set-font="large">Grande</button>
              <button type="button" class="pill-btn ${state.settings.fontScale === 'xlarge' ? 'is-selected' : ''}" data-set-font="xlarge">Extra grande</button>
            </div>
          </div>
          <div>
            <span class="field-label">Sonido al cobrar</span>
            <button type="button" id="btnSettingsSound" class="btn btn-secondary" style="width:100%;">
              ${state.settings.soundEnabled ? '🔊 Sonido activado (tocar para silenciar)' : '🔇 Sonido silenciado (tocar para activar)'}
            </button>
          </div>
          <p class="helper-text" style="margin:0;">Los cambios de letra y sonido se guardan al instante.</p>
        </div>
        <div>
          <label for="setStoreName" class="field-label">Nombre de su Kiosco</label>
          <input type="text" id="setStoreName" class="input-lg" value="${escapeHtml(state.settings.storeName)}">
        </div>
        <div class="form-grid-2">
          <div>
            <label for="setSeller0" class="field-label">Persona 1 que atiende</label>
            <input type="text" id="setSeller0" class="input-lg" value="${escapeHtml(state.settings.sellers[0])}">
          </div>
          <div>
            <label for="setSeller1" class="field-label">Persona 2 que atiende</label>
            <input type="text" id="setSeller1" class="input-lg" value="${escapeHtml(state.settings.sellers[1])}">
          </div>
        </div>
        ${accessSectionHtml}
        <hr style="border:none; border-top:2px solid var(--border); width:100%;">
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button type="button" id="btnLoadSamples" class="btn btn-secondary">📦 Cargar productos de ejemplo</button>
          <button type="button" id="btnResetClean" class="btn btn-ghost-danger">🧹 Empezar limpio (borrar todo y dejar en cero)</button>
        </div>
      `,
      footerHtml: `
        <button type="button" id="mCancel" class="btn btn-secondary">Cancelar</button>
        <button type="button" id="mSave" class="btn btn-primary">Guardar cambios</button>
      `,
      onMount: () => {
        document.querySelectorAll('[data-set-font]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.settings.fontScale = btn.dataset.setFont;
            saveState();
            applyPreferences();
            document.querySelectorAll('[data-set-font]').forEach((b) =>
              b.classList.toggle('is-selected', b.dataset.setFont === state.settings.fontScale)
            );
          });
        });

        const soundBtn = document.getElementById('btnSettingsSound');
        soundBtn.addEventListener('click', () => {
          state.settings.soundEnabled = !state.settings.soundEnabled;
          saveState();
          applyPreferences();
          if (state.settings.soundEnabled) playBeep('ok');
          soundBtn.textContent = state.settings.soundEnabled
            ? '🔊 Sonido activado (tocar para silenciar)'
            : '🔇 Sonido silenciado (tocar para activar)';
        });

        document.getElementById('mCancel').addEventListener('click', closeModal);
        document.getElementById('mSave').addEventListener('click', () => {
          state.settings.storeName = document.getElementById('setStoreName').value.trim() || 'Kiosco Fácil';
          state.settings.sellers = [
            document.getElementById('setSeller0').value.trim() || 'Dueño',
            document.getElementById('setSeller1').value.trim() || 'Esposa'
          ];
          saveState();
          closeModal();
          showToast('Ajustes guardados.');
          renderActiveTab();
        });

        const copyBtn = document.getElementById('btnCopyClientLink');
        if (copyBtn) {
          copyBtn.addEventListener('click', () => {
            const url = new URL(window.location.href);
            url.searchParams.set('cliente', activeClient.id);
            copyText(url.toString());
          });
        }

        const lockBtn = document.getElementById('btnLockSession');
        if (lockBtn) {
          lockBtn.addEventListener('click', () => {
            localStorage.removeItem(activeAuthKey);
            sessionStorage.removeItem(activeAuthKey);
            closeModal();
            showAuthGate();
          });
        }

        const pilotBtn = document.getElementById('btnOpenPilotDemo');
        if (pilotBtn) {
          pilotBtn.addEventListener('click', () => {
            const url = new URL(window.location.href);
            url.searchParams.set('cliente', 'piloto');
            window.location.href = url.toString();
          });
        }

        document.getElementById('btnLoadSamples').addEventListener('click', () => {
          openConfirmModal({
            title: 'Cargar ejemplos',
            message: '¿Desea reemplazar la lista actual por los 16 productos de ejemplo para probar la aplicación?',
            confirmText: 'Sí, cargar ejemplos',
            confirmClass: 'btn-primary',
            onConfirm: () => {
              state.categories = [...DEFAULT_CATEGORIES];
              state.products = DEFAULT_SEED_PRODUCTS.map((p) => ({ ...p }));
              saveState();
              showToast('Productos de ejemplo cargados.');
              renderActiveTab();
            }
          });
        });

        document.getElementById('btnResetClean').addEventListener('click', () => {
          openConfirmModal({
            title: 'Empezar limpio desde cero',
            message: 'Esto borrará los productos de ejemplo, ventas y gastos guardados para que empiece con su propio kiosco. ¿Continuar?',
            confirmText: 'Sí, dejar en cero',
            confirmClass: 'btn-danger',
            onConfirm: () => {
              state.products = [];
              state.sales = [];
              state.expenses = [];
              state.openingCashByDate = {};
              state.countedCashByDate = {};
              ui.cart = [];
              saveState();
              showToast('Todo listo para empezar limpio con su kiosco.');
              renderActiveTab();
            }
          });
        });
      }
    });
  }

  /* ==================== IMPRESIÓN Y TUTORIAL INTERACTIVO ==================== */

  function printPriceList() {
    const sheet = document.getElementById('printPriceSheet');
    if (state.products.length === 0) {
      showToast('Aún no hay productos para imprimir.', 'warning');
      return;
    }

    const categories = [...new Set([...state.categories, ...state.products.map((p) => p.category)])];
    const sections = categories
      .map((cat) => {
        const prods = state.products
          .filter((p) => p.category === cat)
          .sort((a, b) => a.name.localeCompare(b.name));
        if (prods.length === 0) return '';
        return `
          <h3 class="print-cat-title">${escapeHtml(cat)}</h3>
          <table class="print-price-table">
            <tbody>
              ${prods
                .map(
                  (p) => `
                  <tr>
                    <td>${escapeHtml(p.name)}</td>
                    <td class="print-price-val">${formatCLP(p.price)}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        `;
      })
      .join('');

    sheet.innerHTML = `
      <div class="print-sheet-header">
        <div>
          <h1 style="margin:0; font-size:20pt;">🏪 ${escapeHtml(state.settings.storeName)} — Lista de Precios</h1>
        </div>
        <span>${escapeHtml(formatHumanDate())}</span>
      </div>
      ${sections}
    `;
    window.print();
  }

  const TUTORIAL_STEPS = [
    {
      title: '👋 ¡Bienvenido a Kiosco Fácil!',
      body: 'Esta aplicación reemplaza el cuaderno y lápiz. Todo se guarda automáticamente en su celular o computador, sin internet y sin miedo a equivocarse.',
      tip: '💡 Tranquilo: si cobra mal una venta, siempre tiene el botón "↩ Deshacer última venta" para devolver todo al instante.',
      tab: 'vender',
      highlight: '#btnUndoLastSale'
    },
    {
      title: '💰 1. Cómo cobrar rápido (VENTA)',
      body: 'Toque "📷 Escanear" para leer códigos de barras con la cámara o toque cualquier producto en la lista. Elija cómo paga el cliente y toque un billete ($5.000, $10.000) para ver el VUELTO al tiro.',
      tip: '💡 Si vende algo suelto que aún no anota, toque "⚡ Cobrar monto ($)" para cobrar directo en 1 toque.',
      tab: 'vender',
      highlight: '#btnPosScan'
    },
    {
      title: '📦 2. Productos y Precios en un solo lugar (INVENTARIO)',
      body: 'En "INVENTARIO" centraliza todo: nombre, código de barras, cuánto le cuesta, el Precio de Venta y su stock. Puede escanear envases con "📷 Escanear" para reponer o agregar nuevos rápido.',
      tip: '💡 Cuando pase el proveedor, escanee o toque "＋ Stock" para sumar unidades y actualizar el costo.',
      tab: 'productos',
      highlight: '#btnInvScan'
    },
    {
      title: '🧾 3. Cómo anotar compras y retiros (GASTOS)',
      body: 'Anote aquí cuando paga mercadería al proveedor, cuentas de luz/agua, o cuando saca plata del cajón para la casa.',
      tip: '💡 Comprar mercadería no se cuenta como pérdida del día: solo mueve efectivo del cajón hacia su estantería.',
      tab: 'gastos',
      highlight: '.nav-tab[data-tab="gastos"]'
    },
    {
      title: '📊 4. Dinero invertido, gráficos y cuadre (NEGOCIO)',
      body: 'Al cerrar el día verá cuánto vendió, su ganancia real, el dinero invertido en bodega con gráficos en Circular o Barras, la caja y los fiados.',
      tip: '💡 En ⚙️ Ajustes puede cambiar los nombres de quienes atienden o usar "Empezar limpio" cuando quiera borrar los ejemplos.',
      tab: 'negocio',
      highlight: '.nav-tab[data-tab="negocio"]'
    }
  ];

  function clearTutorialHighlights() {
    document.querySelectorAll('.tutorial-highlight').forEach((el) => {
      el.classList.remove('tutorial-highlight');
    });
  }

  function renderTutorialStep() {
    const step = TUTORIAL_STEPS[ui.tutorialStep] || TUTORIAL_STEPS[0];
    if (step.tab && ui.activeTab !== step.tab) {
      switchTab(step.tab);
    }

    clearTutorialHighlights();
    if (step.highlight) {
      const target = document.querySelector(step.highlight);
      if (target) target.classList.add('tutorial-highlight');
    }

    const totalSteps = TUTORIAL_STEPS.length;
    const isLast = ui.tutorialStep === totalSteps - 1;
    document.getElementById('tutorialStepBadge').textContent = `Paso ${ui.tutorialStep + 1} de ${totalSteps}`;
    document.getElementById('tutorialProgressBar').style.width = `${Math.round(((ui.tutorialStep + 1) / totalSteps) * 100)}%`;
    document.getElementById('tutorialTitle').textContent = step.title;
    document.getElementById('tutorialBody').textContent = step.body;
    document.getElementById('tutorialTipBox').textContent = step.tip;
    document.getElementById('chkHideTutorialAuto').checked = Boolean(state.settings.tutorialSeen);

    const prevBtn = document.getElementById('btnTutPrev');
    const nextBtn = document.getElementById('btnTutNext');
    prevBtn.disabled = ui.tutorialStep === 0;
    nextBtn.textContent = isLast ? '✅ ¡Empezar a usar!' : 'Siguiente →';
  }

  function openTutorial(startStep = 0) {
    ui.tutorialStep = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, startStep));
    document.getElementById('tutorialOverlay').classList.remove('is-hidden');
    renderTutorialStep();
  }

  function closeTutorial(markSeen = true) {
    clearTutorialHighlights();
    document.getElementById('tutorialOverlay').classList.add('is-hidden');
    if (markSeen) {
      state.settings.tutorialSeen = true;
      saveState();
      applyPreferences();
    }
  }

  /* ==================== INICIALIZACIÓN Y EVENTOS ==================== */

  function bindEvents() {
    // Navegación
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Cabecera
    document.getElementById('btnSwitchSeller').addEventListener('click', () => {
      state.settings.activeSellerIndex = (state.settings.activeSellerIndex + 1) % 3;
      saveState();
      applyPreferences();
      showToast(`Ahora atiende: ${getActiveSellerName()}`);
    });

    const scales = ['normal', 'large', 'xlarge'];
    document.getElementById('btnFontDecrease').addEventListener('click', () => {
      const idx = scales.indexOf(state.settings.fontScale);
      state.settings.fontScale = scales[Math.max(0, idx - 1)];
      saveState();
      applyPreferences();
    });
    document.getElementById('btnFontIncrease').addEventListener('click', () => {
      const idx = scales.indexOf(state.settings.fontScale);
      state.settings.fontScale = scales[Math.min(scales.length - 1, idx + 1)];
      saveState();
      applyPreferences();
    });

    document.getElementById('btnToggleSound').addEventListener('click', () => {
      state.settings.soundEnabled = !state.settings.soundEnabled;
      saveState();
      applyPreferences();
      if (state.settings.soundEnabled) playBeep('ok');
    });

    document.getElementById('btnToggleTheme').addEventListener('click', () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyPreferences();
    });

    document.getElementById('btnOpenSettings').addEventListener('click', openSettingsModal);
    document.getElementById('btnOpenTutorial').addEventListener('click', () => openTutorial(0));
    document.getElementById('btnStartTutorialBanner').addEventListener('click', () => openTutorial(0));
    document.getElementById('btnDismissWelcomeBanner').addEventListener('click', () => {
      state.settings.tutorialSeen = true;
      saveState();
      applyPreferences();
    });

    // Tutorial
    document.getElementById('btnCloseTutorial').addEventListener('click', () => closeTutorial(true));
    document.getElementById('chkHideTutorialAuto').addEventListener('change', (e) => {
      state.settings.tutorialSeen = e.target.checked;
      saveState();
      applyPreferences();
    });
    document.getElementById('btnTutPrev').addEventListener('click', () => {
      if (ui.tutorialStep > 0) {
        ui.tutorialStep -= 1;
        renderTutorialStep();
      }
    });
    document.getElementById('btnTutNext').addEventListener('click', () => {
      if (ui.tutorialStep < TUTORIAL_STEPS.length - 1) {
        ui.tutorialStep += 1;
        renderTutorialStep();
      } else {
        closeTutorial(true);
        switchTab('vender');
      }
    });

    // POS / Vender
    document.getElementById('btnEditOpeningCash').addEventListener('click', openOpeningCashModal);
    const posAddBtn = document.getElementById('btnPosAddProduct');
    if (posAddBtn) {
      posAddBtn.addEventListener('click', () => {
        openProductModal(null, { addToCartAfter: true });
      });
    }
    document.getElementById('btnPosScan').addEventListener('click', () => {
      openBarcodeScanner({ mode: 'sell', title: '📷 Escanear para vender' });
    });
    document.getElementById('btnQuickSale').addEventListener('click', openQuickSaleModal);

    // Escáner overlay controles
    document.getElementById('btnCloseScanner').addEventListener('click', closeBarcodeScanner);
    document.getElementById('btnScannerTorch').addEventListener('click', async () => {
      if (!scanner.videoTrack || typeof scanner.videoTrack.applyConstraints !== 'function') return;
      scanner.torchOn = !scanner.torchOn;
      try {
        await scanner.videoTrack.applyConstraints({ advanced: [{ torch: scanner.torchOn }] });
        document.getElementById('btnScannerTorch').textContent = scanner.torchOn ? '🔦 Apagar luz' : '🔦 Linterna';
      } catch (_) {
        scanner.torchOn = false;
      }
    });
    document.getElementById('scannerManualForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('scannerManualInput');
      const code = input.value.trim();
      if (!code) return;
      input.value = '';
      handleDetectedBarcode(code, true);
    });
    document.getElementById('btnScannerGoCart').addEventListener('click', () => {
      closeBarcodeScanner();
      if (ui.cart.length > 0) {
        document.getElementById('cartPanel').classList.add('mobile-open');
      }
    });

    document.getElementById('btnUndoLastSale').addEventListener('click', () => {
      const today = getLocalDateKey();
      const last = state.sales.find((s) => s.dateKey === today && !s.voided);
      if (last) voidSaleById(last.id);
    });

    const posSearch = document.getElementById('posSearch');
    const clearPos = document.getElementById('btnClearPosSearch');
    posSearch.addEventListener('input', () => {
      ui.posSearch = posSearch.value;
      clearPos.classList.toggle('is-hidden', !posSearch.value);
      renderPosGrid();
    });
    posSearch.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const val = posSearch.value.trim();
      if (!val) return;
      const match = findProductByCode(val);
      if (match) {
        e.preventDefault();
        addProductToCart(match.id);
        posSearch.value = '';
        ui.posSearch = '';
        clearPos.classList.add('is-hidden');
        renderPosGrid();
        showToast(`✅ +1 ${match.name}`);
      } else if (/^\d{6,}$/.test(val)) {
        e.preventDefault();
        posSearch.value = '';
        ui.posSearch = '';
        clearPos.classList.add('is-hidden');
        renderPosGrid();
        openProductModal(null, { prefillCode: val, addToCartAfter: true });
      }
    });
    clearPos.addEventListener('click', () => {
      posSearch.value = '';
      ui.posSearch = '';
      clearPos.classList.add('is-hidden');
      renderPosGrid();
      posSearch.focus();
    });

    document.getElementById('btnClearCart').addEventListener('click', () => {
      ui.cart = [];
      ui.discountRaw = '';
      ui.showDiscount = false;
      document.getElementById('cartDiscountInput').value = '';
      renderPosGrid();
      renderCartPanel();
    });

    document.getElementById('btnToggleDiscount').addEventListener('click', () => {
      ui.showDiscount = !ui.showDiscount;
      renderCartPanel();
      if (ui.showDiscount) document.getElementById('cartDiscountInput').focus();
    });

    document.getElementById('cartDiscountInput').addEventListener('input', (e) => {
      ui.discountRaw = e.target.value;
      renderCartPanel();
    });

    document.getElementById('btnOpenMobileCart').addEventListener('click', () => {
      document.getElementById('cartPanel').classList.add('mobile-open');
    });
    document.getElementById('btnCloseMobileCart').addEventListener('click', () => {
      document.getElementById('cartPanel').classList.remove('mobile-open');
    });

    document.querySelectorAll('.pay-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.paymentMethod = btn.dataset.method;
        renderCartPanel();
      });
    });

    document.querySelectorAll('.bill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { total } = getCartTotals();
        const bill = btn.dataset.bill;
        ui.cashReceivedRaw = bill === 'exact' ? String(total) : String(bill);
        document.getElementById('cashReceivedInput').value = ui.cashReceivedRaw;
        renderCartPanel();
      });
    });

    document.getElementById('cashReceivedInput').addEventListener('input', (e) => {
      ui.cashReceivedRaw = e.target.value;
      renderCartPanel();
    });

    document.getElementById('fiadoNameInput').addEventListener('input', (e) => {
      ui.fiadoName = e.target.value;
      renderCartPanel();
    });

    document.getElementById('btnConfirmSale').addEventListener('click', confirmSale);

    // Productos
    document.getElementById('btnAddProduct').addEventListener('click', () => openProductModal(null));
    document.getElementById('btnInvScan').addEventListener('click', () => {
      openBarcodeScanner({ mode: 'inventory', title: '📷 Escanear en inventario' });
    });
    document.getElementById('btnTogglePriceTable').addEventListener('click', () => {
      ui.invViewMode = ui.invViewMode === 'table' ? 'cards' : 'table';
      renderProductosView();
    });
    document.getElementById('btnManageCategories').addEventListener('click', openCategoriesModal);
    document.getElementById('btnPrintPrices').addEventListener('click', printPriceList);

    const invSearch = document.getElementById('invSearch');
    const clearInv = document.getElementById('btnClearInvSearch');
    invSearch.addEventListener('input', () => {
      ui.invSearch = invSearch.value;
      clearInv.classList.toggle('is-hidden', !invSearch.value);
      renderProductosView();
    });
    invSearch.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const val = invSearch.value.trim();
      if (!val) return;
      const match = findProductByCode(val);
      if (match) {
        e.preventDefault();
        invSearch.value = '';
        ui.invSearch = '';
        clearInv.classList.add('is-hidden');
        renderProductosView();
        openRestockModal(match.id);
      }
    });
    clearInv.addEventListener('click', () => {
      invSearch.value = '';
      ui.invSearch = '';
      clearInv.classList.add('is-hidden');
      renderProductosView();
      invSearch.focus();
    });

    document.querySelectorAll('[data-inv-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.invFilter = btn.dataset.invFilter;
        renderProductosView();
      });
    });

    // Gastos
    document.querySelectorAll('.exp-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.expenseType = btn.dataset.exptype;
        renderGastosView();
      });
    });
    document.querySelectorAll('.exp-method-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.expenseMethod = btn.dataset.expmethod;
        renderGastosView();
      });
    });
    document.querySelectorAll('[data-exp-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.expensePeriod = btn.dataset.expPeriod;
        renderGastosView();
      });
    });

    document.getElementById('expenseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseCLP(document.getElementById('expenseAmount').value);
      const description = document.getElementById('expenseDesc').value.trim();
      if (amount <= 0) {
        showToast('Escriba un monto mayor a $0.', 'warning');
        return;
      }
      if (!description) {
        showToast('Escriba un detalle corto.', 'warning');
        return;
      }

      state.expenses.unshift({
        id: generateId('exp'),
        dateKey: getLocalDateKey(),
        timestamp: Date.now(),
        type: ui.expenseType,
        amount,
        description,
        method: ui.expenseMethod,
        seller: getActiveSellerName()
      });
      saveState();

      document.getElementById('expenseAmount').value = '';
      document.getElementById('expenseDesc').value = '';
      playBeep('ok');
      showToast(`Salida anotada: ${formatCLP(amount)}`);
      renderGastosView();
    });

    // Mi Negocio
    document.querySelectorAll('[data-report-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.reportPeriod = btn.dataset.reportPeriod;
        renderNegocioView();
      });
    });

    document.getElementById('btnWhatsappSummary').addEventListener('click', () => {
      openWhatsappText(buildTodayCloseText());
    });
    document.getElementById('btnExportBackup').addEventListener('click', exportBackup);
    document.getElementById('inputRestoreBackup').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) restoreBackupFile(file);
      e.target.value = '';
    });

    // Modal cierre
    document.getElementById('btnCloseModal').addEventListener('click', closeModal);
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'modalOverlay') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (scanner.active) closeBarcodeScanner();
        closeModal();
        if (!document.getElementById('tutorialOverlay').classList.contains('is-hidden')) {
          closeTutorial(true);
        }
      }
    });
  }

  function registerServiceWorker() {
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    ) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
        // Ignorar si no se puede registrar en un entorno puntual
      });
    }
  }

  async function init() {
    await resolveClientConfig();
    await loadInitialData();
    applyPreferences();
    initAuthGate();
    bindEvents();
    registerServiceWorker();
    renderActiveTab();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
