// ============================================================
// STAFF PROFILE - XODIM PROFILI (v5.0)
// ⭐ Backend qarzlar/to'lov jadvali bilan to'liq integratsiya
// ⭐ Tepada qarzdorlik ogohlantirishi, jonli 1s taymer
// ⭐ Eng pastda "To'lovlar", uning ostida "Qarzlar" + "To'lash"
// ⭐ 2D Xarita (MapLibre), Davomat tarixi, Video/GIF Loop, Skeleton
// ============================================================

let staffId = null;
let currentStaff = null;

// XARITA
let map2d = null;
let mapMarker = null;
let userMarker = null;
let userPos = null;
let mapPos = { lat: 41.2995, lng: 69.2401 };
let currentMapType = 'standard';
let mapInitialized = false;
let usingFallbackTiles = false;
let tileErrorCount = 0;

let staffPaymentsData = [];
let staffDebtsData = [];
let staffAttendanceData = [];
let staffAttendanceFilterDate = '';
let attendanceFilterBound = false;
let lastAutoSyncedTarget = '';

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

function getApiBaseUrl() {
    const raw = window.__API_BASE_URL__ || (typeof API !== 'undefined' && API.baseURL) || '';
    if (!raw || raw.includes('onrender.com')) {
        return 'https://cloud-api-lb.xojiakbarxasanboyev28.workers.dev';
    }
    return raw.replace(/\/+$/, '');
}

function getAuthToken() {
    return localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken') || '';
}

function getTodayTashkent() {
    const t = new Date(Date.now() + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

(function hide3DBtnEarly() {
    const hide = () => {
        const btn3d = document.getElementById('mapToggle3D');
        if (btn3d) btn3d.style.display = 'none';
        const divider = document.querySelector('.map-type-divider');
        if (divider) divider.style.display = 'none';
    };
    hide();
    document.addEventListener('DOMContentLoaded', hide);
    window.addEventListener('load', hide);
})();

const PAYMENT_METHODS = {
    cash: { id: 'cash', name: 'Naqd pul', emoji: '💵', icon: '/Public/cash.png' },
    click: { id: 'click', name: 'Click', emoji: '📱', icon: '/Public/click.png' },
    paynet: { id: 'paynet', name: 'Paynet', emoji: '💳', icon: '/Public/paynet.png' },
    payme: { id: 'payme', name: 'Payme', emoji: '📲', icon: '/Public/payme.png' },
    uzum: { id: 'uzum', name: 'Uzum', emoji: '🟣', icon: '/Public/uzum.png' },
    uzcard: { id: 'uzcard', name: 'Uzcard', emoji: '💳', icon: '/Public/uzcard.png' },
    humo: { id: 'humo', name: 'Humo', emoji: '🟠', icon: '/Public/humo.png' },
    visa: { id: 'visa', name: 'Visa', emoji: '💳', icon: '/Public/visa.png' },
    mastercard: { id: 'mastercard', name: 'Mastercard', emoji: '💳', icon: '/Public/mastercard.png' },
    applepay: { id: 'applepay', name: 'Apple Pay', emoji: '📱', icon: '/Public/applepay.png' },
    googlepay: { id: 'googlepay', name: 'Google Pay', emoji: '📱', icon: '/Public/googlepay.png' },
    other: { id: 'other', name: 'Boshqa', emoji: '💳', icon: '/Public/other.png' }
};

const SVG_ICONS = {
    phone: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    salary: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    calendar: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    clock: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    id: '<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    monthly: '<svg class="icon-svg icon-monthly" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    yearly: '<svg class="icon-svg icon-yearly" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    daily: '<svg class="icon-svg icon-daily" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    workDays: '<svg class="icon-svg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    description: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
    warning: '<svg class="icon-svg icon-warning" viewBox="0 0 24 24"><path d="M12 9v4"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="10"/></svg>',
    check: '<svg class="icon-svg icon-success" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
    user: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    arrowLeft: '<svg class="icon-svg" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    edit: '<svg class="icon-svg" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg class="icon-svg" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'
};

// ============================================================
// YORDAMCHI FUNKSIYALAR
// ============================================================
function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return Math.round(num).toLocaleString('uz-UZ') + ' so\'m';
}

function formatBirthDate(date) {
    if (!date) return '-';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    return formatUzDate(d);
}

function formatDateTimeTashkent(date) {
    if (typeof Utils !== 'undefined' && typeof Utils.formatDateTimeTashkent === 'function') {
        return Utils.formatDateTimeTashkent(date);
    }
    if (!date) return '-';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    const t = new Date(d.getTime() + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(t.getUTCDate())}.${pad(t.getUTCMonth() + 1)}.${t.getUTCFullYear()} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
}

function formatPaymentTypeLabel(type) {
    if (typeof Utils !== 'undefined' && typeof Utils.formatPaymentTypeLabel === 'function') {
        return Utils.formatPaymentTypeLabel(type, 'staff');
    }
    if (type === 'daily') return 'Kunlik oladi';
    if (type === 'monthly_advance') return 'Oylik oladi (oldindan / oy boshida)';
    return 'Oylik oladi (oy oxirida)';
}

function formatMonthName(month) {
    if (!month) return '-';
    const monthNames = {
        '01': 'Yanvar', '02': 'Fevral', '03': 'Mart', '04': 'Aprel',
        '05': 'May', '06': 'Iyun', '07': 'Iyul', '08': 'Avgust',
        '09': 'Sentabr', '10': 'Oktabr', '11': 'Noyabr', '12': 'Dekabr'
    };
    const parts = String(month).split('-');
    if (parts.length === 2) return (monthNames[parts[1]] || parts[1]) + ' ' + parts[0];
    return month;
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function isValidId(id) {
    return /^([0-9a-f]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(id || '');
}

const FIELD_NAMES = {
    fullname: 'fullName',
    birthdate: 'birthDate',
    workdays: 'workDays',
    paidamount: 'paidAmount',
    lastpayment: 'lastPayment',
    createdat: 'createdAt',
    updatedat: 'updatedAt',
    paymentmethod: 'paymentMethod',
    paidat: 'paidAt',
    paymenttype: 'paymentType',
    paymentamount: 'paymentAmount',
    paymentstartdate: 'paymentStartDate',
    paymentanchor: 'paymentAnchor',
    nextpaymentdate: 'nextPaymentDate',
    duedate: 'dueDate',
    periodlabel: 'periodLabel',
    entitytype: 'entityType',
    entityid: 'entityId',
    entityname: 'entityName'
};

function normalizeRow(row) {
    if (!row) return row;
    const result = { ...row };
    Object.entries(FIELD_NAMES).forEach(([from, to]) => {
        if ((result[to] === undefined || result[to] === null) && result[from] !== undefined) {
            result[to] = result[from];
        }
    });
    if (!result._id && result.id) result._id = String(result.id);
    if (!result.id && result._id) result.id = String(result._id);
    return result;
}

function getProfileAvatarHtml(staff) {
    const initial = (staff.fullName || 'A').charAt(0).toUpperCase();
    const avatar = (staff.avatar || '').trim();
    if (!avatar) return `<span>${initial}</span>`;
    if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(avatar)) {
        return `<video src="${avatar}" autoplay loop muted playsinline preload="auto" class="profile-avatar-img media-loop-video" data-media-loop="video" onloadeddata="this.play().catch(function(){})" onended="this.currentTime=0;this.play().catch(function(){})" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;"></video>`;
    }
    if (/\.gif(\?|#|$)/i.test(avatar)) {
        return `<img src="${avatar}" class="profile-avatar-img media-loop-gif" data-media-loop="gif" data-gif-src="${avatar}" alt="${escapeHtml(staff.fullName)}" onerror="this.parentElement.innerHTML='<span>${initial.replace(/'/g, "\\'")}</span>';" />`;
    }
    return `<img src="${avatar}" class="profile-avatar-img" alt="${escapeHtml(staff.fullName)}" onerror="this.parentElement.innerHTML='<span>${initial.replace(/'/g, "\\'")}</span>';" />`;
}

function getPaymentStatusClass(status) {
    return ({ paid: 'paid', pending: 'pending', unpaid: 'unpaid', failed: 'unpaid' })[status] || 'unpaid';
}

function formatPaymentStatus(status) {
    return ({ paid: '✅ To\'langan', pending: '⏳ Kutilmoqda', unpaid: '❌ To\'lanmagan', failed: '❌ Bekor qilingan' })[status] || status;
}

function formatDebtStatusLabel(status) {
    if (status === 'paid') return '✅ To\'langan';
    if (status === 'partial') return '⏳ Qisman to\'langan';
    return '❌ To\'lanmagan';
}

function renderPaymentMethodDisplay(methodId) {
    var legacy = { card: { name: 'Karta', emoji: '💳', icon: '/Public/other.png' }, bank: { name: "Bank o'tkazmasi", emoji: '🏦', icon: '/Public/other.png' } };
    var method = PAYMENT_METHODS[methodId] || legacy[methodId] || PAYMENT_METHODS.cash;
    return '<span class="payment-method-display">' +
        '<img src="' + method.icon + '" alt="' + method.name + '" onerror="this.style.display=\'none\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\'inline-block\';">' +
        '<span class="method-emoji" style="display:none;">' + method.emoji + '</span>' +
        '<span class="method-name">' + method.name + '</span></span>';
}

const positionLabels = {
    tozalovchi: 'Tozalovchi', tamirlovchi: 'Tamirlovchi', haydovchi: 'Haydovchi',
    oshpaz: 'Oshpaz', farrosh: 'Farrosh', qorovul: 'Qorovul',
    ofitsiant: 'Ofitsiant', administrator: 'Administrator', buxgalter: 'Buxgalter',
    kotib: 'Kotib', menejer: 'Menejer', xodim: 'Xodim',
    mutaxassis: 'Mutaxassis', yordamchi: 'Yordamchi'
};

function showToast(msg, type) {
    document.querySelectorAll('.custom-toast').forEach(t => t.remove());
    const isMobile = window.innerWidth <= 480;
    const c = type === 'success'
        ? { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: 'fa-check-circle' }
        : { bg: '#fef2f2', border: '#fecaca', color: '#dc2626', icon: 'fa-exclamation-circle' };

    const div = document.createElement('div');
    div.className = 'custom-toast';
    div.style.cssText = `position:fixed;top:${isMobile ? '70px' : '20px'};right:${isMobile ? '12px' : '20px'};left:${isMobile ? '12px' : 'auto'};z-index:99999;padding:14px 18px;background:${c.bg};border:1px solid ${c.border};border-radius:10px;color:${c.color};max-width:${isMobile ? 'none' : '400px'};box-shadow:0 10px 40px rgba(0,0,0,0.1);display:flex;align-items:center;gap:10px;font-size:0.85rem;`;
    div.innerHTML = `<i class="fas ${c.icon}"></i><span style="flex:1;">${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" style="background:none;border:none;color:${c.color};cursor:pointer;font-size:1.1rem;">×</button>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), type === 'success' ? 3000 : 5000);
}
function showError(msg) { showToast(msg, 'error'); }
function showSuccess(msg) { showToast(msg, 'success'); }

function injectProfileSkeletonStyles() {
    if (document.getElementById('profileSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'profileSkeletonStyles';
    style.textContent = `
        #staffProfileSkeleton { padding: 0 !important; box-sizing: border-box; }
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; box-sizing: border-box; }
        [data-theme="light"] .skeleton-box { background: #e4e4e7; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerProfile 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerProfile { 100% { transform: translateX(100%); } }
        .skeleton-line { height: 14px; border-radius: 6px; }
        .skeleton-circle { border-radius: 50%; flex-shrink: 0; }
        .sk-card { background: var(--g-card-bg, var(--bg-card)); border: 1px solid var(--g-card-border, var(--border-color)); border-radius: 14px; padding: 20px 24px; margin-bottom: 16px; box-sizing: border-box; }
        .sk-header { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; padding: 28px 32px; margin-bottom: 20px; }
        .sk-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
        .sk-title { width: 230px; max-width: 65%; height: 20px; margin-bottom: 26px; }
        .sk-head-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 26px; }
        .sk-head-row .sk-title { margin-bottom: 0; }
        .sk-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }
        .sk-stat { height: 90px; border-radius: 14px; border: 1px solid var(--g-card-border, var(--border-color)); }
        .sk-schedule { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-bottom: 10px; }
        .sk-salary { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .sk-item { height: 72px; border-radius: 10px; }
        .sk-full { grid-column: 1 / -1; }
        .sk-tt-wrap { padding: 12px; border: 1px solid var(--g-card-border, var(--border-color)); border-radius: 12px; overflow-x: auto; }
        .sk-tt { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 10px; padding: 4px; }
        .sk-tt-col { height: 330px; border-radius: 12px; }
        .sk-filter { height: 62px; border-radius: 10px; margin-bottom: 12px; }
        .sk-rows { display: flex; flex-direction: column; gap: 10px; }
        .sk-row { border-radius: 10px; }
        .sk-map { height: 480px; border-radius: 12px; margin-bottom: 16px; }
        .sk-mapinputs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 16px; }
        .sk-mapbtn-row { display: flex; justify-content: flex-end; margin-top: 4px; }
        .sk-mapbtn { width: 150px; height: 44px; border-radius: 8px; }
        .sk-paystats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
        .sk-paystat { height: 64px; border-radius: 10px; }
        .sk-debtsum { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
        .sk-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
        .sk-tb-label { width: 110px; height: 14px; }
        .sk-tb-select { width: 92px; height: 38px; border-radius: 9px; }
        .sk-tb-search { flex: 1; min-width: 200px; height: 38px; border-radius: 9px; }
        @media (max-width: 900px) {
            .sk-tt { grid-template-columns: repeat(7, 140px); gap: 8px; }
        }
        @media (max-width: 768px) {
            .sk-card { padding: 16px; }
            .sk-header { flex-direction: column; text-align: center; padding: 20px; gap: 16px; }
            .sk-header .skeleton-line { margin-left: auto; margin-right: auto; }
            .sk-badges { justify-content: center; }
            .sk-stats { grid-template-columns: 1fr; }
            .sk-salary { grid-template-columns: 1fr; }
            .sk-salary .sk-full { grid-column: 1; }
            .sk-paystats { grid-template-columns: repeat(2, 1fr); gap: 8px; }
            .sk-debtsum { grid-template-columns: 1fr; gap: 8px; }
            .sk-map { height: 420px; }
            .sk-mapinputs { grid-template-columns: 1fr; gap: 10px; }
            .sk-mapbtn { width: 100%; }
            .sk-tt-wrap { padding: 10px; }
            .sk-tt-col { height: 290px; }
            .sk-filter { height: 186px; }
            .sk-tb-label { width: 100%; }
        }
        @media (max-width: 480px) {
            .sk-map { height: 360px; }
            .sk-tt-wrap { padding: 8px; }
            .sk-tt-col { height: 265px; }
        }

        .sk-profile-card { padding: 28px 32px; }
        .sk-staff-head { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; padding-bottom: 20px; margin-bottom: 16px; border-bottom: 1px solid var(--g-card-border, var(--border-color)); }
        .sk-actions { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; max-width: 340px; }
        .sk-action { width: 130px; height: 36px; border-radius: 8px; }
        .sk-schedule-staff { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
        .sk-details { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
        .sk-detail { height: 68px; border-radius: 10px; }
        .sk-inner { padding: 16px 20px; border: 1px solid var(--g-card-border, var(--border-color)); border-radius: 10px; margin-bottom: 20px; }
        .sk-inner-title { width: 180px; max-width: 60%; height: 14px; margin-bottom: 8px; }
        .sk-salary-row { display: flex; justify-content: space-between; align-items: center; height: 28px; }
        .sk-attstats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; padding: 14px 16px; border: 1px solid var(--g-card-border, var(--border-color)); border-radius: 12px; margin-bottom: 16px; }
        .sk-attstat { height: 36px; border-radius: 8px; }
        @media (max-width: 768px) {
            .sk-profile-card { padding: 16px 18px; }
            .sk-staff-head { flex-direction: column; text-align: center; }
            .sk-actions { margin-left: 0; width: 100%; max-width: none; justify-content: center; }
            .sk-details { grid-template-columns: 1fr; }
            .sk-details .sk-full { grid-column: 1; }
            .sk-attstats { grid-template-columns: repeat(2, 1fr); padding: 10px; gap: 8px; }
            .sk-inner { padding: 16px; }
        }
        @media (max-width: 480px) {
            .sk-profile-card { padding: 12px 14px; }
            .sk-staff-head .skeleton-circle { width: 72px !important; height: 72px !important; }
        }

        @keyframes fadeInStaffProfileSkeleton { from { opacity: 0; } to { opacity: 1; } }
    `;
    document.head.appendChild(style);
}

function showProfileSkeleton() {
    injectProfileSkeletonStyles();
    const container = document.querySelector('.profile-container');
    if (!container) return;

    ['debtWarningBanner', 'profileCard', 'staffAttendanceSection', 'mapSection', 'paymentsSection', 'debtsSection'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    if (document.getElementById('staffProfileSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'staffProfileSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInStaffProfileSkeleton 0.3s ease;';

    // Tartib haqiqiy sahifa bilan bir xil: profil karta (header+amallar,
    // to'lov rejasi, tafsilotlar, maosh tafsilotlari, ish kunlari,
    // tavsif), davomat, xarita, to'lovlar, qarzlar.
    skeleton.innerHTML = `
        <div class="sk-card sk-profile-card">
            <div class="sk-staff-head">
                <div class="skeleton-box skeleton-circle" style="width:90px;height:90px;"></div>
                <div style="flex:1;min-width:0;">
                    <div class="skeleton-box skeleton-line" style="width:55%;min-width:150px;height:28px;margin-bottom:8px;"></div>
                    <div class="skeleton-box skeleton-line" style="width:40%;min-width:110px;height:16px;"></div>
                    <div class="sk-badges" style="margin-top:6px;"><div class="skeleton-box skeleton-line" style="width:70px;height:26px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:80px;height:26px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:120px;height:26px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:100px;height:26px;border-radius:8px;"></div></div>
                </div>
                <div class="sk-actions"><div class="skeleton-box sk-action"></div><div class="skeleton-box sk-action"></div><div class="skeleton-box sk-action"></div><div class="skeleton-box sk-action"></div></div>
            </div>
            <div class="sk-schedule sk-schedule-staff"><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item sk-full"></div></div>
            <div class="sk-details"><div class="skeleton-box sk-detail"></div><div class="skeleton-box sk-detail"></div><div class="skeleton-box sk-detail"></div><div class="skeleton-box sk-detail"></div><div class="skeleton-box sk-detail sk-full"></div></div>
            <div class="sk-inner">
                <div class="skeleton-box skeleton-line sk-inner-title"></div>
                <div class="sk-salary-row"><div class="skeleton-box skeleton-line" style="width:110px;"></div><div class="skeleton-box skeleton-line" style="width:130px;"></div></div><div class="sk-salary-row"><div class="skeleton-box skeleton-line" style="width:110px;"></div><div class="skeleton-box skeleton-line" style="width:130px;"></div></div><div class="sk-salary-row"><div class="skeleton-box skeleton-line" style="width:110px;"></div><div class="skeleton-box skeleton-line" style="width:130px;"></div></div><div class="sk-salary-row"><div class="skeleton-box skeleton-line" style="width:110px;"></div><div class="skeleton-box skeleton-line" style="width:130px;"></div></div><div class="sk-salary-row"><div class="skeleton-box skeleton-line" style="width:110px;"></div><div class="skeleton-box skeleton-line" style="width:130px;"></div></div>
            </div>
            <div class="sk-inner">
                <div class="skeleton-box skeleton-line sk-inner-title"></div>
                <div class="sk-tt-wrap"><div class="sk-tt"><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div></div></div>
            </div>
            <div class="sk-inner" style="margin:12px 0 0;">
                <div class="skeleton-box skeleton-line sk-inner-title"></div>
                <div class="skeleton-box skeleton-line" style="width:70%;height:18px;"></div>
            </div>
        </div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="skeleton-box sk-filter" style="margin-bottom:14px;"></div>
            <div class="sk-attstats"><div class="skeleton-box sk-attstat"></div><div class="skeleton-box sk-attstat"></div><div class="skeleton-box sk-attstat"></div><div class="skeleton-box sk-attstat"></div></div>
            <div class="sk-rows"><div class="skeleton-box sk-row" style="height:60px;"></div><div class="skeleton-box sk-row" style="height:60px;"></div></div>
        </div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="skeleton-box sk-map"></div>
            <div class="sk-mapinputs"><div><div class="skeleton-box skeleton-line" style="width:55%;height:12px;margin-bottom:6px;"></div><div class="skeleton-box" style="height:42px;border-radius:8px;"></div></div><div><div class="skeleton-box skeleton-line" style="width:55%;height:12px;margin-bottom:6px;"></div><div class="skeleton-box" style="height:42px;border-radius:8px;"></div></div><div><div class="skeleton-box skeleton-line" style="width:55%;height:12px;margin-bottom:6px;"></div><div class="skeleton-box" style="height:42px;border-radius:8px;"></div></div>
            </div>
            <div class="sk-mapbtn-row"><div class="skeleton-box sk-mapbtn"></div></div>
        </div>
        <div class="sk-card">
            <div class="sk-head-row"><div class="skeleton-box skeleton-line sk-title" style="width:150px;"></div><div class="skeleton-box" style="width:150px;height:36px;border-radius:8px;"></div></div>
            <div class="sk-paystats"><div class="skeleton-box sk-paystat"></div><div class="skeleton-box sk-paystat"></div><div class="skeleton-box sk-paystat"></div><div class="skeleton-box sk-paystat"></div></div>
            <div class="sk-toolbar"><div class="skeleton-box skeleton-line sk-tb-label"></div><div class="skeleton-box sk-tb-select"></div><div class="skeleton-box sk-tb-search"></div></div>
            <div class="sk-rows"><div class="skeleton-box sk-row" style="height:68px;"></div><div class="skeleton-box sk-row" style="height:68px;"></div></div>
        </div>
        <div class="sk-card">
            <div class="sk-head-row"><div class="skeleton-box skeleton-line sk-title" style="width:170px;"></div></div>
            <div class="sk-debtsum"><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div></div>
            <div class="sk-toolbar"><div class="skeleton-box skeleton-line sk-tb-label"></div><div class="skeleton-box sk-tb-select"></div><div class="skeleton-box sk-tb-search"></div></div>
            <div class="sk-rows"><div class="skeleton-box sk-row" style="height:72px;"></div><div class="skeleton-box sk-row" style="height:72px;"></div></div>
        </div>
    `;
    container.appendChild(skeleton);
}

function hideProfileSkeleton() {
    document.getElementById('staffProfileSkeleton')?.remove();
    const banner = document.getElementById('debtWarningBanner');
    if (banner) banner.style.display = '';
    ['profileCard', 'staffAttendanceSection', 'mapSection', 'paymentsSection', 'debtsSection'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'block';
    });
    if (map2d) setTimeout(() => map2d.resize(), 100);
}

function showGlassToast(message) {
    document.querySelector('.glass-toast')?.remove();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position:fixed;top:85px;left:50%;transform:translateX(-50%) translateY(-20px);z-index:100000;padding:12px 24px;
        background:${isDark ? 'rgba(30,30,35,0.6)' : 'rgba(255,255,255,0.6)'};
        backdrop-filter:blur(16px) saturate(180%);border:1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.4)'};
        border-radius:30px;box-shadow:0 8px 32px rgba(0,0,0,0.15);color:var(--text-primary);font-size:0.9rem;font-weight:600;
        display:flex;align-items:center;gap:10px;opacity:0;transition:all 0.4s ease;
    `;
    toast.innerHTML = `<i class="fas fa-check-circle" style="color:#34c759;font-size:1.2rem;"></i> <span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateX(-50%) translateY(0)'; }, 50);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(-50%) translateY(-20px)'; setTimeout(() => toast.remove(), 400); }, 3000);
}

// ============================================================
// BO'LIMLAR TARTIBI: TO'LOVLAR ENG PASTDA, QARZLAR UNING OSTIDA
// ============================================================
function ensureSectionsOrder() {
    const container = document.getElementById('profileContainer');
    if (!container) return;
    const paymentsSection = document.getElementById('paymentsSection');
    const debtsSection = document.getElementById('debtsSection');
    if (paymentsSection) container.appendChild(paymentsSection);
    if (debtsSection) container.appendChild(debtsSection);
}

// ============================================================
// QARZ HISOB-KITOB VA OGOHLANTIRISH BANNERI
// ============================================================
function getDebtStats() {
    const unpaidList = staffDebtsData.filter(d => d.status !== 'paid' && Number(d.remainingAmount) > 0);
    const unpaidTotal = unpaidList.reduce((sum, d) => sum + (Number(d.remainingAmount) || 0), 0);
    const paidFromDebts = staffDebtsData.reduce((sum, d) => sum + (Number(d.paidAmount) || 0), 0);
    return {
        unpaidList,
        unpaidCount: unpaidList.length,
        unpaidTotal: Math.round(unpaidTotal * 100) / 100,
        paidFromDebts: Math.round(paidFromDebts * 100) / 100
    };
}

// Muddat o'tgan, lekin bazada ochiq qarz yo'q bo'lsa, qarz baribir ko'rsatiladi
function addOverdueDebt() {
    const s = currentStaff;
    if (!s || (s.status || 'active') !== 'active') return;
    if (!(Date.parse(s.nextPaymentDate || '') <= Date.now())) return;
    if (getDebtStats().unpaidCount > 0) return;

    const amount = Number(s.paymentAmount || s.salary || 0);
    staffDebtsData.push({
        id: 'overdue',
        virtual: true,
        status: 'unpaid',
        amount,
        remainingAmount: amount,
        paidAmount: 0,
        dueDate: s.nextPaymentDate,
        periodLabel: "Muddati o'tgan to'lov",
        paymentType: s.paymentType
    });
}

function renderDebtWarningBanner() {
    const banner = document.getElementById('debtWarningBanner');
    if (!banner || !currentStaff) return;

    const { unpaidCount, unpaidTotal } = getDebtStats();
    if (unpaidCount <= 0) {
        banner.classList.remove('visible');
        banner.innerHTML = '';
        return;
    }

    banner.innerHTML = `
        <div class="debt-warning-left">
            <div class="debt-warning-icon">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <div>
                <div class="debt-warning-title">
                    Diqqat! Xodimda ${unpaidCount} ta to'lanmagan to'lov (qarz) mavjud
                </div>
                <div class="debt-warning-sub">
                    Jami to'lanishi kerak summa: <strong>${formatMoney(unpaidTotal)}</strong>
                </div>
            </div>
        </div>
        <button type="button" class="btn-go-debts" onclick="scrollToDebtsSection()">
            <i class="fas fa-arrow-down"></i> Qarzlarga o'tish
        </button>
    `;
    banner.classList.add('visible');
}

window.scrollToDebtsSection = function() {
    const el = document.getElementById('debtsSection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// ============================================================
// ODDIY 2D XARITA (MapLibre GL)
// ============================================================
const DEFAULT_CENTER = [41.2995, 69.2401];
const STYLE_OSM = { version: 8, sources: { base: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '&copy; OpenStreetMap' } }, layers: [{ id: 'base', type: 'raster', source: 'base' }] };
const STYLE_CARTO = { version: 8, sources: { base: { type: 'raster', tiles: ['https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png', 'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO' } }, layers: [{ id: 'base', type: 'raster', source: 'base' }] };
const STYLE_SATELLITE = { version: 8, sources: { base: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18, attribution: 'Tiles &copy; Esri' } }, layers: [{ id: 'base', type: 'raster', source: 'base' }] };

function getMapStyle(type) {
    if (type === 'satellite') return STYLE_SATELLITE;
    return usingFallbackTiles ? STYLE_CARTO : STYLE_OSM;
}

function circleGeoJSON(lng, lat, radius, steps = 72) {
    const coords = [];
    const dLat = radius / 110574;
    const dLng = radius / (111320 * Math.cos(lat * Math.PI / 180));
    for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * 2 * Math.PI;
        coords.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
    }
    return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [coords] } }] };
}

function getRadiusValue() {
    const el = document.getElementById('staffRadius');
    let r = el ? parseInt(el.value, 10) : 100;
    if (isNaN(r)) r = 100;
    return Math.min(5000, Math.max(10, r));
}

function createMarkerEl() {
    const el = document.createElement('div');
    el.className = 'staff-pin';
    el.style.width = '44px';
    el.style.height = '54px';
    el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 54" width="44" height="54" style="filter:drop-shadow(0 4px 10px rgba(0,0,0,0.45));display:block;"><path d="M22 2 C12 2 4 10 4 20 C4 34 22 52 22 52 C22 52 40 34 40 20 C40 10 32 2 22 2 Z" fill="#1c1c1e" stroke="#ffffff" stroke-width="3"/><circle cx="22" cy="20" r="7" fill="#ffffff"/></svg>`;
    return el;
}

class LocationControl {
    onAdd(map) {
        this._map = map;
        const c = document.createElement('div');
        c.className = 'maplibregl-ctrl maplibregl-ctrl-group';
        const b = document.createElement('button');
        b.type = 'button';
        b.title = 'Joylashuvimni aniqlash';
        b.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); detectUserLocation(); });
        c.appendChild(b);
        this._container = c;
        return c;
    }
    onRemove() { this._container?.parentNode?.removeChild(this._container); this._map = undefined; }
}

function ensureOverlayLayers() {
    if (!map2d || !map2d.isStyleLoaded()) return;
    const color = '#007aff';
    const geojsonData = circleGeoJSON(mapPos.lng, mapPos.lat, getRadiusValue());
    ['radius-fill', 'radius-line', 'radius-line-glow', 'user-acc-fill'].forEach(l => { if (map2d.getLayer(l)) map2d.removeLayer(l); });
    ['radius-src', 'user-acc-src'].forEach(s => { if (map2d.getSource(s)) map2d.removeSource(s); });

    map2d.addSource('radius-src', { type: 'geojson', data: geojsonData });
    map2d.addLayer({ id: 'radius-fill', type: 'fill', source: 'radius-src', paint: { 'fill-color': color, 'fill-opacity': 0.15 } });
    map2d.addLayer({ id: 'radius-line', type: 'line', source: 'radius-src', paint: { 'line-color': color, 'line-width': 2.5, 'line-dasharray': [2, 2] } });
    if (userPos) {
        map2d.addSource('user-acc-src', { type: 'geojson', data: circleGeoJSON(userPos.lng, userPos.lat, userPos.acc || 30) });
        map2d.addLayer({ id: 'user-acc-fill', type: 'fill', source: 'user-acc-src', paint: { 'fill-color': color, 'fill-opacity': 0.15 } });
    }
}

function updateRadiusSource() {
    if (!map2d) return;
    const src = map2d.getSource('radius-src');
    if (src) src.setData(circleGeoJSON(mapPos.lng, mapPos.lat, getRadiusValue()));
    else ensureOverlayLayers();
}

function initMap(lat, lng, radius) {
    if (map2d) { try { map2d.remove(); } catch (e) {} map2d = null; }
    const mapEl = document.getElementById('staffMap');
    if (!mapEl || typeof maplibregl === 'undefined') return;

    const safeLat = (typeof lat === 'number' && !isNaN(lat)) ? lat : DEFAULT_CENTER[0];
    const safeLng = (typeof lng === 'number' && !isNaN(lng)) ? lng : DEFAULT_CENTER[1];
    const safeRadius = (typeof radius === 'number' && !isNaN(radius)) ? radius : 100;

    mapPos = { lat: safeLat, lng: safeLng };
    const latInput = document.getElementById('staffLatitude');
    const lngInput = document.getElementById('staffLongitude');
    const radInput = document.getElementById('staffRadius');
    if (latInput) latInput.value = safeLat.toFixed(6);
    if (lngInput) lngInput.value = safeLng.toFixed(6);
    if (radInput) radInput.value = safeRadius;

    map2d = new maplibregl.Map({
        container: 'staffMap',
        style: getMapStyle(currentMapType),
        center: [safeLng, safeLat],
        zoom: 16,
        pitch: 0, maxPitch: 0, dragRotate: false,
        attributionControl: { compact: true }
    });
    map2d.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map2d.on('load', ensureOverlayLayers);
    map2d.on('style.load', ensureOverlayLayers);
    map2d.on('error', () => {
        tileErrorCount++;
        if (tileErrorCount === 6 && !usingFallbackTiles) {
            usingFallbackTiles = true;
            map2d.setStyle(getMapStyle('standard'));
        }
    });

    mapMarker = new maplibregl.Marker({ element: createMarkerEl(), draggable: true, anchor: 'bottom' }).setLngLat([safeLng, safeLat]).addTo(map2d);
    mapMarker.on('drag', () => { const p = mapMarker.getLngLat(); setPosition(p.lat, p.lng, false); });
    map2d.on('click', (e) => setPosition(e.lngLat.lat, e.lngLat.lng, true));

    setupMapTypeSwitcher();
    setupMapSearch();
    setupRadiusListener();
    mapInitialized = true;
}

function setPosition(lat, lng, move) {
    mapPos = { lat, lng };
    if (move && mapMarker) mapMarker.setLngLat([lng, lat]);
    updateRadiusSource();
    const latInput = document.getElementById('staffLatitude');
    const lngInput = document.getElementById('staffLongitude');
    if (latInput) latInput.value = lat.toFixed(6);
    if (lngInput) lngInput.value = lng.toFixed(6);
}

let radiusListenerBound = false;
function setupRadiusListener() {
    const el = document.getElementById('staffRadius');
    if (!el || radiusListenerBound) return;
    radiusListenerBound = true;
    el.addEventListener('input', updateRadiusSource);
}

function detectUserLocation() {
    if (!navigator.geolocation || !map2d) return;
    navigator.geolocation.getCurrentPosition((pos) => {
        const userLat = pos.coords.latitude, userLng = pos.coords.longitude;
        userPos = { lat: userLat, lng: userLng, acc: pos.coords.accuracy };
        if (userMarker) userMarker.setLngLat([userLng, userLat]);
        else {
            const dot = document.createElement('div');
            dot.className = 'user-dot';
            userMarker = new maplibregl.Marker({ element: dot, anchor: 'center' }).setLngLat([userLng, userLat]).addTo(map2d);
        }
        ensureOverlayLayers();
        map2d.flyTo({ center: [userLng, userLat], zoom: 17 });
        setTimeout(() => {
            if (confirm('Joylashuvingizni xodim manzili sifatida belgilaysizmi?')) {
                setPosition(userLat, userLng, true);
            }
        }, 600);
    }, () => showError('Joylashuvni aniqlab bo\'lmadi!'), { enableHighAccuracy: true, timeout: 10000 });
}

let switcherBound = false;
function setupMapTypeSwitcher() {
    if (switcherBound) return;
    switcherBound = true;
    document.getElementById('mapTypeStandard')?.addEventListener('click', () => {
        currentMapType = 'standard';
        document.getElementById('mapTypeStandard')?.classList.add('active');
        document.getElementById('mapTypeSatellite')?.classList.remove('active');
        map2d?.setStyle(getMapStyle('standard'));
    });
    document.getElementById('mapTypeSatellite')?.addEventListener('click', () => {
        currentMapType = 'satellite';
        document.getElementById('mapTypeSatellite')?.classList.add('active');
        document.getElementById('mapTypeStandard')?.classList.remove('active');
        map2d?.setStyle(getMapStyle('satellite'));
    });
}

let searchBound = false;
function setupMapSearch() {
    if (searchBound) return;
    searchBound = true;
    const input = document.getElementById('mapSearchInput');
    const btn = document.getElementById('mapSearchBtn');
    const resultsEl = document.getElementById('mapSearchResults');
    if (!input || !resultsEl) return;

    const search = () => {
        const q = input.value.trim();
        if (q.length < 2) return;
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5&accept-language=uz,ru,en`)
            .then(r => r.json())
            .then(data => {
                if (!data || !data.length) {
                    resultsEl.innerHTML = '<div class="map-search-empty">Hech narsa topilmadi</div>';
                    resultsEl.classList.add('show');
                    return;
                }
                resultsEl.innerHTML = data.map(item => `<div class="map-search-result-item" data-lat="${item.lat}" data-lng="${item.lon}"><i class="fas fa-map-marker-alt"></i><div class="result-info"><span class="result-name">${escapeHtml(item.display_name.split(',')[0])}</span><span class="result-detail">${escapeHtml(item.display_name)}</span></div></div>`).join('');
                resultsEl.classList.add('show');
                resultsEl.querySelectorAll('.map-search-result-item').forEach(el => {
                    el.addEventListener('click', function() {
                        const lat = parseFloat(this.dataset.lat), lng = parseFloat(this.dataset.lng);
                        setPosition(lat, lng, true);
                        map2d?.flyTo({ center: [lng, lat], zoom: 17 });
                        resultsEl.classList.remove('show');
                    });
                });
            }).catch(() => {});
    };
    btn?.addEventListener('click', search);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
}

async function saveMapLocation() {
    const lat = parseFloat(document.getElementById('staffLatitude')?.value);
    const lng = parseFloat(document.getElementById('staffLongitude')?.value);
    const radius = parseInt(document.getElementById('staffRadius')?.value, 10) || 100;
    if (isNaN(lat) || isNaN(lng)) return showError('Koordinata xato!');
    if (radius < 10 || radius > 5000) return showError('Radius 10 dan 5000 metrgacha bo\'lishi kerak!');

    const saveBtn = document.getElementById('saveMapBtn');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...'; }

    try {
        const res = await fetch(`${getApiBaseUrl()}/api/staff/${staffId}/location`, {
            method: 'PUT',
            headers: { 'Authorization': 'Bearer ' + getAuthToken(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude: lat, longitude: lng, radius })
        });
        const data = await res.json();
        if (data.success) showSuccess('Manzil saqlandi!');
        else showError(data.message || 'Xatolik!');
    } catch (e) {
        showError('Tarmoq xatosi!');
    } finally {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash'; }
    }
}

// ============================================================
// DAVOMAT
// ============================================================
async function loadStaffAttendance(date = null) {
    const container = document.getElementById('staffAttendanceList');
    if (!container) return;
    try {
        const params = new URLSearchParams();
        if (date) params.append('date', date);
        params.append('limit', '100');

        const res = await fetch(`${getApiBaseUrl()}/api/staff/${staffId}/attendance?${params.toString()}`, {
            headers: { 'Authorization': 'Bearer ' + getAuthToken() }
        });
        const data = await res.json();
        if (data.success) {
            staffAttendanceData = (data.data || []).map(normalizeRow);
            renderStaffAttendance(staffAttendanceData, data.stats);
        }
    } catch (e) {
        container.innerHTML = '<div class="empty-state"><p>Davomat yuklanmadi</p></div>';
    }
}

function renderStaffAttendance(attendances, stats) {
    const container = document.getElementById('staffAttendanceList');
    const statsContainer = document.getElementById('staffAttendanceStats');
    if (!container) return;

    if (statsContainer && stats) {
        statsContainer.style.display = 'grid';
        document.getElementById('staffAttPresent').textContent = stats.present || 0;
        document.getElementById('staffAttReason').textContent = stats.absent_reason || 0;
        document.getElementById('staffAttAbsent').textContent = stats.absent || 0;
        document.getElementById('staffAttPercent').textContent = (stats.percent || 0) + '%';
    }

    if (!attendances || attendances.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="fas fa-calendar-times"></i><p>Davomat ma'lumotlari mavjud emas</p></div>`;
        return;
    }

    const statusLabels = { present: 'Keldi', absent_reason: 'Sababli', absent: 'Kelmadi' };
    const statusClasses = { present: 'present', absent_reason: 'reason', absent: 'absent' };
    const dayNames = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

    container.innerHTML = attendances.map(att => {
        const st = att.attendance || 'not_marked';
        const dateObj = new Date(att.date);
        const dayName = isNaN(dateObj.getTime()) ? '' : dayNames[dateObj.getDay()];
        const isEdited = att.updatedAt && att.createdAt && (new Date(att.updatedAt).getTime() - new Date(att.createdAt).getTime() > 2000);
        const editedBadge = isEdited ? '<span style="font-size:0.65rem;color:#ff9500;background:rgba(255,149,0,0.1);padding:2px 6px;border-radius:6px;margin-left:6px;"><i class="fas fa-pen"></i> Tahrirlangan</span>' : '';
        return `
            <div class="attendance-history-item ${statusClasses[st] || 'not-marked'}">
                <div class="attendance-history-left">
                    <div class="attendance-history-date">${att.date ? String(att.date).split('T')[0].split('-').reverse().join('.') : '-'} <span class="attendance-history-day">(${dayName})</span> ${editedBadge}</div>
                    ${att.reason ? `<div class="attendance-history-reason">${escapeHtml(att.reason)}</div>` : ''}
                </div>
                <div class="attendance-history-status">
                    <span class="att-status-badge ${statusClasses[st] || 'not-marked'}">${statusLabels[st] || 'Belgilanmagan'}</span>
                </div>
            </div>
        `;
    }).join('');
}

function setupAttendanceFilter() {
    const dateInput = document.getElementById('attendanceDateFilter');
    const filterBtn = document.getElementById('filterAttendanceBtn');
    const resetBtn = document.getElementById('resetAttendanceBtn');
    if (!dateInput || !filterBtn || !resetBtn) return;

    if (!staffAttendanceFilterDate) {
        staffAttendanceFilterDate = getTodayTashkent();
    }
    dateInput.value = staffAttendanceFilterDate;

    if (attendanceFilterBound) return;
    attendanceFilterBound = true;

    filterBtn.addEventListener('click', () => {
        if (!dateInput.value) return showError('Iltimos, sanani tanlang!');
        staffAttendanceFilterDate = dateInput.value;
        loadStaffAttendance(staffAttendanceFilterDate);
    });
    resetBtn.addEventListener('click', () => {
        const t = getTodayTashkent();
        dateInput.value = t;
        staffAttendanceFilterDate = t;
        loadStaffAttendance(t);
    });
}

// ============================================================
// TO'LOVLAR BO'LIMI (ENG PASTDA)
// ============================================================
function renderPaymentsSection() {
    const container = document.getElementById('paymentsSection');
    if (!container) return;

    const { unpaidTotal } = getDebtStats();
    const totalPaid = staffPaymentsData.filter(p => p.status === 'paid').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalPending = staffPaymentsData.filter(p => p.status === 'pending').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalUnpaid = staffPaymentsData.filter(p => p.status === 'unpaid' || p.status === 'failed').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    let html = `
        <div class="payments-header">
            <div class="payments-header-left">
                <span class="payments-title"><i class="fas fa-money-bill-wave"></i> To'lovlar</span>
                <span class="payments-count">(${staffPaymentsData.length} ta)</span>
            </div>
            <button type="button" class="btn-pay-now" onclick="openStaffPayModal()">
                <i class="fas fa-plus"></i> To'lov qilish
            </button>
        </div>

        <div class="payments-stats-grid">
            <div class="payment-stat-card">
                <div class="stat-icon-payment paid"><i class="fas fa-check-circle"></i></div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">To'langan</div>
                    <div class="stat-value-payment paid">${formatMoney(totalPaid)}</div>
                </div>
            </div>
            <div class="payment-stat-card">
                <div class="stat-icon-payment pending"><i class="fas fa-clock"></i></div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">Kutilmoqda</div>
                    <div class="stat-value-payment pending">${formatMoney(totalPending)}</div>
                </div>
            </div>
            <div class="payment-stat-card">
                <div class="stat-icon-payment unpaid"><i class="fas fa-times-circle"></i></div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">Bekor / To'lanmagan</div>
                    <div class="stat-value-payment unpaid">${formatMoney(totalUnpaid)}</div>
                </div>
            </div>
            <div class="payment-stat-card">
                <div class="stat-icon-payment remaining"><i class="fas fa-exclamation-triangle"></i></div>
                <div class="stat-info-payment">
                    <div class="stat-label-payment">Jami qolgan qarz</div>
                    <div class="stat-value-payment remaining">${formatMoney(unpaidTotal)}</div>
                </div>
            </div>
        </div>
    `;

    html += ProfileListTools.toolbar('staff-payments', "Xodim to'lovlaridan qidirish...");
    if (staffPaymentsData.length === 0) {
        html += `<div class="payments-empty"><i class="fas fa-money-bill-wave"></i><p>To'lovlar tarixi bo'sh</p></div>`;
    } else {
        html += '<div class="payments-list">';
        staffPaymentsData.forEach(payment => {
            const amount = Number(payment.amount) || 0;
            const st = payment.status || 'unpaid';
            const paidAt = payment.paidAt ? formatDateTimeTashkent(payment.paidAt) : formatDateTimeTashkent(payment.createdAt);
            html += `
                <div class="payment-item-full" data-search="${escapeHtml([amount, formatMoney(amount), payment.month || '', formatMonthName(payment.month || '-'), payment.paymentMethod || '', paidAt, payment.note || '', formatPaymentStatus(st)].join(' '))}">
                    <div class="payment-info">
                        <span class="payment-name">${formatMoney(amount)}</span>
                        <span class="payment-date">
                            <i class="fas fa-calendar-alt"></i> ${formatMonthName(payment.month || '-')}
                            <span style="margin:0 6px;color:var(--text-muted);">•</span>
                            ${renderPaymentMethodDisplay(payment.paymentMethod || payment.paymentmethod)}
                            <span style="margin:0 6px;color:var(--text-muted);">•</span>
                            <i class="fas fa-clock"></i> ${paidAt}
                        </span>
                        ${payment.note ? `<span style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;"><i class="fas fa-comment"></i> ${escapeHtml(payment.note)}</span>` : ''}
                    </div>
                    <div class="payment-amount-box">
                        <span class="payment-status-badge ${getPaymentStatusClass(st)}">${formatPaymentStatus(st)}</span>
                    </div>
                </div>
            `;
        });
        html += '</div>';
    }
    container.innerHTML = html;
    ProfileListTools.init(container);
}

// ============================================================
// QARZLAR BO'LIMI (TO'LOVLAR OSTIDA)
// ============================================================
function renderDebtsSection() {
    const container = document.getElementById('debtsSection');
    if (!container || !currentStaff) return;

    const { unpaidCount, unpaidTotal, paidFromDebts } = getDebtStats();

    const sortedDebts = [...staffDebtsData].sort((a, b) => {
        const aOpen = a.status !== 'paid' && Number(a.remainingAmount) > 0 ? 0 : 1;
        const bOpen = b.status !== 'paid' && Number(b.remainingAmount) > 0 ? 0 : 1;
        if (aOpen !== bOpen) return aOpen - bOpen;
        return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
    });

    let html = `
        <div class="debts-section-header">
            <div class="debts-section-title" style="color: ${unpaidTotal > 0 ? '#ff3b30' : 'var(--cf-green-text)'};">
                <i class="fas fa-file-invoice-dollar"></i> Qarzlar
                <span class="payments-count">(${unpaidCount} ta to'lanmagan)</span>
            </div>
        </div>

        <div class="debt-summary-grid">
            <div class="debt-summary-box">
                <div class="ds-label">Jami qarzdorlik</div>
                <div class="ds-val" style="color:${unpaidTotal > 0 ? '#ff3b30' : 'var(--cf-green-text)'};">${formatMoney(unpaidTotal)}</div>
            </div>
            <div class="debt-summary-box">
                <div class="ds-label">To'lanmagan to'lovlar</div>
                <div class="ds-val">${unpaidCount} ta</div>
            </div>
            <div class="debt-summary-box">
                <div class="ds-label">Qarzlar bo'yicha to'langan</div>
                <div class="ds-val" style="color:var(--cf-green-text);">${formatMoney(paidFromDebts)}</div>
            </div>
        </div>
    `;

    html += ProfileListTools.toolbar('staff-debts', "Xodim qarzlaridan qidirish...");
    if (sortedDebts.length === 0) {
        html += `
            <div class="payments-empty" style="padding: 24px 16px;">
                <i class="fas fa-check-circle" style="color:var(--cf-green-text);opacity:0.75;"></i>
                <p>Xodimda to'lanmagan qarzlar mavjud emas</p>
            </div>
        `;
    } else {
        html += '<div class="debts-list">';
        html += sortedDebts.map(debt => {
            const isPaid = debt.status === 'paid' || Number(debt.remainingAmount) <= 0;
            const isPartial = debt.status === 'partial' && !isPaid;
            const rowClass = isPaid ? 'paid' : (isPartial ? 'partial' : '');
            const remaining = Number(debt.remainingAmount) || 0;
            const paidAmt = Number(debt.paidAmount) || 0;
            const totalAmt = Number(debt.amount) || 0;

            return `
                <div class="debt-item-row ${rowClass}" data-search="${escapeHtml([debt.periodLabel || '', remaining, totalAmt, paidAmt, formatMoney(totalAmt), formatDateTimeTashkent(debt.dueDate), formatPaymentTypeLabel(debt.paymentType), formatDebtStatusLabel(debt.status)].join(' '))}">
                    <div class="debt-item-info">
                        <div class="debt-item-amount">
                            ${escapeHtml(debt.periodLabel || '-')} • ${formatMoney(isPaid ? totalAmt : remaining)}
                        </div>
                        <div class="debt-item-meta">
                            <span><i class="fas fa-calendar-times"></i> Muddat: ${formatDateTimeTashkent(debt.dueDate)}</span>
                            <span>• ${escapeHtml(formatPaymentTypeLabel(debt.paymentType))}</span>
                            <span>• Summa: ${formatMoney(totalAmt)}</span>
                            ${paidAmt > 0 ? `<span>• To'langan: ${formatMoney(paidAmt)}</span>` : ''}
                            ${isPaid && debt.paidAt ? `<span>• Yopilgan: ${formatDateTimeTashkent(debt.paidAt)}</span>` : ''}
                        </div>
                    </div>
                    <div class="debt-item-actions">
                        <span class="payment-status-badge ${isPaid ? 'paid' : (isPartial ? 'pending' : 'unpaid')}">
                            ${formatDebtStatusLabel(debt.status)}
                        </span>
                        ${!isPaid ? `
                            <button type="button" class="btn-pay-debt" onclick="openPayDebtModal('${escapeHtml(debt.id)}')">
                                <i class="fas fa-money-bill-wave"></i> To'lash
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
        html += '</div>';
    }

    container.innerHTML = html;
    ProfileListTools.init(container);
}

// ============================================================
// ANIQ QARZNI TO'LASH MODALI (POST /api/debts/:id/pay)
// ============================================================
window.openPayDebtModal = function(debtId) {
    const debt = staffDebtsData.find(d => String(d.id) === String(debtId));
    if (!debt || !currentStaff) return;

    document.getElementById('profileDebtPayModal')?.remove();
    const remaining = Number(debt.remainingAmount) || Number(debt.amount) || 0;

    // Bazada yozuvi yo'q qarz oddiy to'lov orqali yopiladi
    if (debt.virtual) {
        openStaffPayModal(remaining, "Qarz to'lovi");
        return;
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'profileDebtPayModal';
    backdrop.className = 'profile-pay-backdrop';
    backdrop.innerHTML = `
        <div class="profile-pay-modal">
            <h3 style="margin:0 0 12px;display:flex;align-items:center;gap:8px;">
                <i class="fas fa-file-invoice-dollar" style="color:#1ba34f;"></i> Qarzni to'lash
            </h3>
            <div style="padding:10px 12px;border-radius:8px;background:var(--bg-hover);margin-bottom:14px;font-size:0.82rem;line-height:1.5;">
                <div><strong>Xodim:</strong> ${escapeHtml(currentStaff.fullName || '-')}</div>
                <div><strong>Davr:</strong> ${escapeHtml(debt.periodLabel || '-')} (${formatDateTimeTashkent(debt.dueDate)})</div>
                <div><strong>Qolgan qarz:</strong> <span style="color:#ff3b30;font-weight:700;">${formatMoney(remaining)}</span></div>
            </div>
            <form id="debtPayForm">
                <div class="profile-pay-field">
                    <label>To'lov summasi (so'm)</label>
                    <input type="number" id="dpAmount" value="${remaining}" min="1" max="${remaining}" step="any" required />
                </div>
                <div class="profile-pay-field">
                    <label>To'lov usuli</label>
                    <select id="dpMethod">${paymentMethodOptionsHtml()}</select>
                </div>
                <div class="profile-pay-field">
                    <label>Izoh</label>
                    <input type="text" id="dpNote" value="Qarz to'lovi (${escapeHtml(debt.periodLabel || '')})" placeholder="Izoh kiriting..." />
                </div>
                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
                    <button type="button" class="btn-action btn-back" onclick="document.getElementById('profileDebtPayModal').remove()">Bekor qilish</button>
                    <button type="submit" class="btn-pay-now" id="dpSubmitBtn"><i class="fas fa-check"></i> To'lash</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.getElementById('debtPayForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('dpSubmitBtn');
        const payAmt = parseFloat(document.getElementById('dpAmount').value);
        if (!payAmt || payAmt <= 0 || payAmt > remaining) {
            return showError(`Summa 1 dan ${formatMoney(remaining)} gacha bo'lishi kerak!`);
        }

        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> To\'lanmoqda...';

        try {
            const res = await fetch(`${getApiBaseUrl()}/api/debts/${encodeURIComponent(debt.id)}/pay`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + getAuthToken(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: payAmt,
                    paymentMethod: document.getElementById('dpMethod').value,
                    note: document.getElementById('dpNote').value.trim()
                })
            });
            const json = await res.json();
            if (!json.success) throw new Error(json.message || 'Xatolik!');

            backdrop.remove();
            showSuccess('Qarz muvaffaqiyatli to\'landi!');
            await loadStaffProfile(staffId, true);
        } catch (err) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check"></i> To\'lash';
            showError(err.message || 'Server xatosi!');
        }
    });
};

// ============================================================
// UMUMIY TO'LOV MODALI (POST /api/staff/:id/payments)
// ============================================================
window.openStaffPayModal = function(prefillAmount = null, prefillNote = '') {
    if (!currentStaff) return;
    document.getElementById('profileStaffPayModal')?.remove();

    const { unpaidTotal } = getDebtStats();
    const baseAmount = Number(currentStaff.paymentAmount || currentStaff.salary || 0);
    const amountVal = prefillAmount !== null ? prefillAmount : (unpaidTotal > 0 ? unpaidTotal : baseAmount);
    const nowTashkent = new Date(Date.now() + TASHKENT_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    const monthVal = `${nowTashkent.getUTCFullYear()}-${pad(nowTashkent.getUTCMonth() + 1)}`;

    const backdrop = document.createElement('div');
    backdrop.id = 'profileStaffPayModal';
    backdrop.className = 'profile-pay-backdrop';
    backdrop.innerHTML = `
        <div class="profile-pay-modal">
            <h3 style="margin:0 0 14px;display:flex;align-items:center;gap:8px;">
                <i class="fas fa-money-bill-wave" style="color:#1ba34f;"></i> Xodimga to'lov qilish
            </h3>
            <form id="profilePayForm">
                <div class="profile-pay-field">
                    <label>Summa (so'm)</label>
                    <input type="number" id="ppAmount" value="${amountVal}" min="1" required />
                </div>
                <div class="profile-pay-field">
                    <label>Oy</label>
                    <input type="month" id="ppMonth" value="${monthVal}" required />
                </div>
                <div class="profile-pay-field">
                    <label>To'lov usuli</label>
                    <select id="ppMethod">${paymentMethodOptionsHtml()}</select>
                </div>
                <div class="profile-pay-field">
                    <label>Izoh</label>
                    <input type="text" id="ppNote" value="${escapeHtml(prefillNote)}" placeholder="Izoh kiriting..." />
                </div>
                <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
                    <button type="button" class="btn-action btn-back" onclick="document.getElementById('profileStaffPayModal').remove()">Bekor qilish</button>
                    <button type="submit" class="btn-pay-now" id="ppSubmitBtn"><i class="fas fa-check"></i> Saqlash</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.getElementById('profilePayForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('ppSubmitBtn');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';

        try {
            const res = await fetch(`${getApiBaseUrl()}/api/staff/${staffId}/payments`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + getAuthToken(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: parseFloat(document.getElementById('ppAmount').value),
                    month: document.getElementById('ppMonth').value,
                    paymentMethod: document.getElementById('ppMethod').value,
                    note: document.getElementById('ppNote').value.trim(),
                    status: 'paid',
                    paidAt: new Date().toISOString()
                })
            });
            const json = await res.json();
            if (!json.success) throw new Error(json.message || 'Xatolik!');

            backdrop.remove();
            showSuccess('To\'lov saqlandi!');
            if (json.warning) showError('Qarz yangilanmadi: ' + json.warning);

            // Ro'yxatda darhol ko'rsatamiz, keyin serverdan yangilaymiz
            if (json.data) {
                staffPaymentsData.unshift(normalizeRow(json.data));
                renderPaymentsSection();
            }
            await loadStaffProfile(staffId, true);
        } catch (err) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check"></i> Saqlash';
            showError(err.message || 'Server xatosi!');
        }
    });
};

function showStaffWorkDetail(card) {
    const old = document.querySelector('.timetable-lesson-modal');
    if (old) old.remove();
    const modal = document.createElement('div');
    modal.className = 'timetable-lesson-modal';
    const row = (label, value) => `<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">${label}</span><span class="detail-value">${escapeHtml(value || '-')}</span></div></div>`;
    modal.innerHTML = `<div class="timetable-lesson-modal-content"><div class="timetable-lesson-modal-header"><h3>${escapeHtml(card.dataset.title || 'Ish vaqti')}</h3><button class="timetable-lesson-modal-close" type="button" aria-label="Yopish" title="Yopish">×</button></div><div class="timetable-lesson-modal-body">${row('Holat', card.dataset.status)}${row('Kun', card.dataset.day)}${row('Vaqt', `${card.dataset.start || '-'} — ${card.dataset.end || '-'}`)}${card.dataset.note ? row('Izoh', card.dataset.note) : ''}</div></div>`;
    document.body.appendChild(modal);
    const close = () => { modal.remove(); document.removeEventListener('keydown', escHandler); };
    const escHandler = e => { if (e.key === 'Escape') close(); };
    modal.querySelector('.timetable-lesson-modal-close').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', escHandler);
}

// ============================================================
// PROFILNI RENDER QILISH
// ============================================================
function renderProfile(staff) {
    const container = document.getElementById('profileCard');
    document.getElementById('profileName').textContent = staff.fullName || 'Xodim';

    const { unpaidCount, unpaidTotal } = getDebtStats();
    const totalPaid = staffPaymentsData.filter(p => p.status === 'paid').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const paymentType = staff.paymentType || 'monthly_end';
    const isDaily = paymentType === 'daily';
    const periodAmount = Number(staff.paymentAmount || staff.salary || 0);
    const startIso = staff.paymentStartDate || staff.createdAt;
    const nextIso = staff.nextPaymentDate || '';

    const monthly = isDaily ? periodAmount * 30 : periodAmount;
    const yearly = isDaily ? periodAmount * 365 : periodAmount * 12;
    const daily = isDaily ? periodAmount : Math.round(periodAmount / 30);

    const statusMap = {
        active: { class: 'status-active', label: 'Faol' },
        inactive: { class: 'status-inactive', label: 'Faol emas' },
        frozen: { class: 'status-frozen', label: 'Muzlatilgan' }
    };
    const statusInfo = statusMap[staff.status] || statusMap.inactive;

    let genderHtml = '';
    if (staff.gender) {
        const g = staff.gender.toLowerCase();
        if (g === 'erkak') genderHtml = `<span class="badge-item gender-male">${SVG_ICONS.user} Erkak</span>`;
        else if (g === 'ayol') genderHtml = `<span class="badge-item gender-female">${SVG_ICONS.user} Ayol</span>`;
    }

    const todayNameStaff = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'][new Date(Date.now() + 5 * 60 * 60 * 1000).getUTCDay()];
    const normalizeDayName = v => { const m={'dushanba':'Dushanba','dush':'Dushanba','monday':'Dushanba','mon':'Dushanba','понедельник':'Dushanba','пн':'Dushanba','1':'Dushanba','seshanba':'Seshanba','sesh':'Seshanba','tuesday':'Seshanba','tue':'Seshanba','вторник':'Seshanba','вт':'Seshanba','2':'Seshanba','chorshanba':'Chorshanba','chor':'Chorshanba','wednesday':'Chorshanba','wed':'Chorshanba','среда':'Chorshanba','ср':'Chorshanba','3':'Chorshanba','payshanba':'Payshanba','pay':'Payshanba','thursday':'Payshanba','thu':'Payshanba','четверг':'Payshanba','чт':'Payshanba','4':'Payshanba','juma':'Juma','friday':'Juma','fri':'Juma','пятница':'Juma','пт':'Juma','5':'Juma','shanba':'Shanba','shan':'Shanba','saturday':'Shanba','sat':'Shanba','суббота':'Shanba','сб':'Shanba','6':'Shanba','yakshanba':'Yakshanba','yak':'Yakshanba','sunday':'Yakshanba','sun':'Yakshanba','воскресенье':'Yakshanba','вс':'Yakshanba','0':'Yakshanba','7':'Yakshanba'}; return m[String(v||'').trim().toLowerCase().replace(/\.+$/,'').replace(/\s+kuni$/,'').trim()] || v; };
    const staffDayOrder = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
    const staffDayShort = { 'Dushanba': 'DUSH', 'Seshanba': 'SESH', 'Chorshanba': 'CHOR', 'Payshanba': 'PAY', 'Juma': 'JUMA', 'Shanba': 'SHAN', 'Yakshanba': 'YAK' };
    const staffLockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.6" fill="currentColor" stroke="none"/></svg>';
    // Holat belgisi: tugagan = ptichka, boshlanmagan = soat, davom etayotgan = play
    const staffNowMin = (() => { const n = new Date(Date.now() + 5 * 60 * 60 * 1000); return n.getUTCHours() * 60 + n.getUTCMinutes(); })();
    const staffTimeMin = t => { const a = String(t || '').split(':'); return a.length >= 2 ? (parseInt(a[0], 10) || 0) * 60 + (parseInt(a[1], 10) || 0) : null; };
    const staffStatusSvg = {
        finished: '<svg class="status-svg status-svg-finished" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.15"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.5L11 15.5L16.5 9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        future: '<svg class="status-svg status-svg-future" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.12"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7V12L15.5 14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        live: '<svg class="status-svg status-svg-live" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.18"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M10 8.5L16 12L10 15.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    };
    const staffWorkStatus = (day, d) => {
        const di = staffDayOrder.indexOf(day), ti = staffDayOrder.indexOf(todayNameStaff);
        if (di < ti) return { cls: 'finished', label: 'Tugagan' };
        if (di > ti) return { cls: 'future', label: 'Kutilayotgan' };
        const st = staffTimeMin(d.startTime), en = staffTimeMin(d.endTime);
        if (st === null) return { cls: 'future', label: 'Kutilayotgan' };
        if (staffNowMin < st) return { cls: 'future', label: 'Kutilayotgan' };
        if (en !== null && en >= st && staffNowMin >= en) return { cls: 'finished', label: 'Tugagan' };
        return { cls: 'live', label: 'HOZIR' };
    };
    const staffColumns = staffDayOrder.map(day => {
        const isToday = day === todayNameStaff;
        const dayWork = (Array.isArray(staff.workDays) ? staff.workDays : []).filter(d => normalizeDayName(d.day) === day)
            .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
        const body = dayWork.length === 0
            ? `<div class="timetable-column-empty"><span class="empty-lock">${staffLockSvg}</span><span class="empty-title">Dam olish kuni</span><span class="empty-sub">${isToday ? "Bugun ish yo'q" : "Ish yo'q"}</span></div>`
            : dayWork.map(d => { const ws = staffWorkStatus(day, d); return `<div class="timetable-lesson color-1 status-${ws.cls}" role="button" tabindex="0" onclick="showStaffWorkDetail(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();showStaffWorkDetail(this);}" data-title="${escapeHtml(d.subject || d.type || 'Ish vaqti')}" data-status="${escapeHtml(ws.label)}" data-day="${escapeHtml(day)}" data-start="${escapeHtml(d.startTime || '-')}" data-end="${escapeHtml(d.endTime || '-')}" data-note="${escapeHtml(d.note || '')}"><div class="lesson-header-row"><div class="lesson-subject">${escapeHtml(d.subject || d.type || 'Ish vaqti')}</div><span class="lesson-status-badge ${ws.cls}" title="${ws.label}">${staffStatusSvg[ws.cls]}</span></div><div class="lesson-time">${escapeHtml(d.startTime || '-')}—${escapeHtml(d.endTime || '-')}</div>${d.note ? `<div class="lesson-extra-text">${escapeHtml(d.note)}</div>` : ''}</div>`; }).join('');
        return `<div class="timetable-column ${isToday ? 'today-column' : ''}"><div class="timetable-column-header ${isToday ? 'today' : ''}">${staffDayShort[day] || day}</div><div class="timetable-column-body">${body}</div></div>`;
    }).join('');
    const workDaysHtml = `<div class="work-days-section"><div class="section-title">${SVG_ICONS.workDays} Ish kunlari</div><div class="weekly-timetable-wrapper"><div class="weekly-timetable">${staffColumns}</div></div></div>`;

    const descriptionHtml = (staff.description && staff.description.trim() !== '' && staff.description !== 'null')
        ? `<div class="description-section"><div class="section-title">${SVG_ICONS.description} Qisqacha tavsif</div><div class="desc-text">${escapeHtml(staff.description)}</div></div>`
        : `<div class="description-section"><div class="section-title">${SVG_ICONS.description} Qisqacha tavsif</div><div class="desc-text empty">Tavsif kiritilmagan</div></div>`;

    container.innerHTML = `
        <div class="profile-header">
            <div class="profile-avatar" id="profileAvatarClickable" title="Rasm yuklash uchun bosing">
                ${getProfileAvatarHtml(staff)}
                <div class="avatar-upload-overlay"><i class="fas fa-camera"></i><span>Rasm</span></div>
            </div>
            <div class="profile-info">
                <h2>${escapeHtml(staff.fullName || '-')}</h2>
                <div class="position-text">${escapeHtml(positionLabels[staff.position] || staff.position || '-')}</div>
                <div class="profile-badges">
                    <span class="badge-item ${statusInfo.class}">${statusInfo.label}</span>
                    ${genderHtml}
                    <span class="badge-item" style="background:var(--bg-hover);">${escapeHtml(formatPaymentTypeLabel(paymentType))}</span>
                    ${unpaidCount > 0 ? `<span class="row-debt-badge"><i class="fas fa-exclamation-circle"></i> ${unpaidCount} ta qarz</span>` : `<span class="row-debt-clear"><i class="fas fa-check-circle"></i> Qarz yo'q</span>`}
                </div>
            </div>
            <div class="profile-actions">
                <button type="button" class="btn-pay-now" onclick="openStaffPayModal()"><i class="fas fa-money-bill-wave"></i> To'lov qilish</button>
                <a href="staff.html" class="btn-action btn-back">${SVG_ICONS.arrowLeft} Orqaga</a>
                <a href="staff-add.html?id=${staff._id}" class="btn-action btn-edit">${SVG_ICONS.edit} Tahrirlash</a>
                <button class="btn-action btn-delete" onclick="deleteStaff('${staff._id}')">${SVG_ICONS.trash} O'chirish</button>
            </div>
        </div>

        <div class="profile-schedule-box">
            <div class="profile-schedule-item">
                <div class="ps-label">To'lov turi</div>
                <div class="ps-value">${escapeHtml(formatPaymentTypeLabel(paymentType))}</div>
            </div>
            <div class="profile-schedule-item">
                <div class="ps-label">Belgilangan summa</div>
                <div class="ps-value" style="color:var(--cf-green-text);">${formatMoney(periodAmount)}</div>
            </div>
            <div class="profile-schedule-item">
                <div class="ps-label">Hisoblash boshlangan vaqt</div>
                <div class="ps-value">${formatDateTimeTashkent(startIso)}</div>
            </div>
            <div class="profile-schedule-item" style="grid-column: 1 / -1;">
                <div class="ps-label">Keyingi to'lovgacha qolgan vaqt</div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px;">
                    <span class="live-countdown-pill"
                          data-countdown-target="${escapeHtml(nextIso)}"
                          data-countdown-status="${escapeHtml(staff.status || 'active')}"
                          data-countdown-mode="full">Yuklanmoqda...</span>
                    ${(nextIso && staff.status === 'active') ? `<span style="font-size:0.78rem;color:var(--text-muted);">(${formatDateTimeTashkent(nextIso)})</span>` : ''}
                </div>
            </div>
        </div>

        <div class="details-grid">
            <div class="detail-item"><div class="detail-label">${SVG_ICONS.phone} Telefon</div><div class="detail-value">${escapeHtml(staff.phone || '-')}</div></div>
            <div class="detail-item"><div class="detail-label">${SVG_ICONS.salary} ${isDaily ? 'Kunlik maosh' : 'Oylik maosh'}</div><div class="detail-value" style="color:var(--color-success);">${formatMoney(periodAmount)}</div></div>
            <div class="detail-item"><div class="detail-label">${SVG_ICONS.calendar} Tug'ilgan sana</div><div class="detail-value">${formatBirthDate(staff.birthDate)}</div></div>
            <div class="detail-item"><div class="detail-label">${SVG_ICONS.clock} Ishga tushgan vaqt</div><div class="detail-value">${formatDateTimeTashkent(startIso)}</div></div>
            <div class="detail-item" style="grid-column:1/-1;"><div class="detail-label">${SVG_ICONS.id} ID</div><div class="detail-value id-value">${staff._id || '-'}</div></div>
        </div>

        <div class="salary-breakdown">
            <div class="section-title">${SVG_ICONS.salary} Maosh tafsilotlari</div>
            <div class="salary-row"><span class="row-label">${SVG_ICONS.monthly} Oylik</span><span class="row-value monthly">${formatMoney(monthly)}</span></div>
            <div class="salary-row"><span class="row-label">${SVG_ICONS.yearly} Yillik</span><span class="row-value yearly">${formatMoney(yearly)}</span></div>
            <div class="salary-row"><span class="row-label">${SVG_ICONS.daily} Kunlik</span><span class="row-value daily">${formatMoney(daily)}</span></div>
            <div class="salary-row" style="border-top:1px solid var(--border-color);margin-top:8px;padding-top:8px;">
                <span class="row-label">${SVG_ICONS.check} Jami to'langan</span><span class="row-value" style="color:var(--color-success);">${formatMoney(totalPaid)}</span>
            </div>
            <div class="salary-row">
                <span class="row-label">${SVG_ICONS.warning} Jami qolgan qarz</span><span class="row-value" style="color:${unpaidTotal > 0 ? 'var(--color-danger)' : 'var(--color-success)'};">${formatMoney(unpaidTotal)}</span>
            </div>
        </div>

        ${workDaysHtml}
        ${descriptionHtml}
    `;

    if (window.MediaLoop) MediaLoop.scan(container);

    document.getElementById('profileAvatarClickable')?.addEventListener('click', () => {
        if (typeof AvatarUpload === 'undefined') return showError('Rasm yuklash moduli yuklanmagan!');
        AvatarUpload.open('staff', staff._id, staff.avatar || null);
    });
}

// ============================================================
// JONLI TAYMER VA AVTO-YANGILASH
// ============================================================
function startProfileCountdown() {
    if (typeof Utils === 'undefined' || typeof Utils.startCountdownLoop !== 'function') return;

    Utils.startCountdownLoop(() => {
        if (!currentStaff || currentStaff.status !== 'active') return;
        const target = currentStaff.nextPaymentDate || '';
        if (!target) return;
        if (new Date(target).getTime() <= Date.now() && lastAutoSyncedTarget !== target) {
            lastAutoSyncedTarget = target;
            loadStaffProfile(staffId, true);
        }
    });
}

// ============================================================
// ASOSIY YUKLASH
// ============================================================
async function loadStaffProfile(id, isSilent = false) {
    if (!isSilent) showProfileSkeleton();
    try {
        const res = await fetch(`${getApiBaseUrl()}/api/staff/${id}`, {
            headers: { 'Authorization': 'Bearer ' + getAuthToken(), 'Content-Type': 'application/json' }
        });
        const data = await res.json();

        if (data.success && data.data) {
            currentStaff = normalizeRow(data.data);
            staffPaymentsData = Array.isArray(data.data.paymentHistory)
                ? data.data.paymentHistory.map(normalizeRow)
                : [];
            staffDebtsData = Array.isArray(data.data.debts)
                ? data.data.debts.map(normalizeRow)
                : [];

            addOverdueDebt();
            ensureSectionsOrder();
            renderDebtWarningBanner();
            renderProfile(currentStaff);
            renderPaymentsSection();
            renderDebtsSection();

            if (!isSilent) {
                setupAttendanceFilter();
                await loadStaffAttendance(staffAttendanceFilterDate);
                hideProfileSkeleton();

                if (!mapInitialized) {
                    const loc = currentStaff.location || {};
                    const lat = (typeof loc.latitude === 'number' && !isNaN(loc.latitude)) ? loc.latitude : DEFAULT_CENTER[0];
                    const lng = (typeof loc.longitude === 'number' && !isNaN(loc.longitude)) ? loc.longitude : DEFAULT_CENTER[1];
                    const rad = (typeof loc.radius === 'number' && !isNaN(loc.radius)) ? loc.radius : 100;
                    setTimeout(() => initMap(lat, lng, rad), 50);
                }

                showGlassToast('Xodim profili yuklandi');
            }

            startProfileCountdown();
        } else {
            if (!isSilent) hideProfileSkeleton();
            showError(data.message || 'Xodim topilmadi!');
            setTimeout(() => window.location.href = 'staff.html', 2000);
        }
    } catch (error) {
        console.error('❌ Staff profil xatosi:', error);
        if (!isSilent) hideProfileSkeleton();
        showError('Server xatosi!');
    }
}

async function deleteStaff(id) {
    if (!(await appConfirm('Haqiqatan ham bu xodimni o\'chirmoqchimisiz?'))) return;
    try {
        const res = await fetch(`${getApiBaseUrl()}/api/staff/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + getAuthToken() }
        });
        const result = await res.json();
        if (result.success) {
            showSuccess('Xodim o\'chirildi!');
            setTimeout(() => window.location.href = 'staff.html', 1000);
        } else {
            showError(result.message || 'Xatolik!');
        }
    } catch (e) {
        showError('Server xatosi!');
    }
}


// Ish jadvali holat belgilari (ptichka/soat/play) sahifa ochiq turganda
// o'zi yangilanadi — o'qituvchi/o'quvchi profilidagi kabi har 30 soniyada.
// Faqat belgilar joyida yangilanadi, profil qayta chizilmaydi.
function refreshStaffWorkStatusBadges() {
    const cards = document.querySelectorAll('.work-days-section .timetable-lesson[data-day]');
    if (!cards.length) return;
    const dayOrder = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
    const now = new Date(Date.now() + 5 * 60 * 60 * 1000);
    const today = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'][now.getUTCDay()];
    const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();
    const toMin = t => { const a = String(t || '').split(':'); return a.length >= 2 && a[0] !== '-' ? (parseInt(a[0], 10) || 0) * 60 + (parseInt(a[1], 10) || 0) : null; };
    const svgs = {
        finished: '<svg class="status-svg status-svg-finished" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.15"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.5L11 15.5L16.5 9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        future: '<svg class="status-svg status-svg-future" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.12"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7V12L15.5 14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        live: '<svg class="status-svg status-svg-live" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.18"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M10 8.5L16 12L10 15.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    };
    const labels = { finished: 'Tugagan', future: 'Kutilayotgan', live: 'HOZIR' };
    cards.forEach(card => {
        const di = dayOrder.indexOf(card.dataset.day), ti = dayOrder.indexOf(today);
        if (di < 0 || ti < 0) return;
        let cls;
        if (di < ti) cls = 'finished';
        else if (di > ti) cls = 'future';
        else {
            const st = toMin(card.dataset.start), en = toMin(card.dataset.end);
            if (st === null || nowMin < st) cls = 'future';
            else if (en !== null && en >= st && nowMin >= en) cls = 'finished';
            else cls = 'live';
        }
        if (card.classList.contains('status-' + cls)) return;
        card.classList.remove('status-finished', 'status-future', 'status-live');
        card.classList.add('status-' + cls);
        card.dataset.status = labels[cls];
        const badge = card.querySelector('.lesson-status-badge');
        if (badge) {
            badge.className = 'lesson-status-badge ' + cls;
            badge.title = labels[cls];
            badge.innerHTML = svgs[cls];
        }
    });
}

// ============================================================
// DOMContentLoaded
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    if (!getAuthToken()) { window.location.href = 'index.html'; return; }

    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }

    const user = Auth.getUser();
    if (user) {
        const nameEl = document.getElementById('userName');
        const initEl = document.getElementById('userInitial');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';
        if (initEl) initEl.textContent = Auth.getUserInitial();
    }

    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    menuToggle?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); sidebar?.classList.toggle('open'); overlay?.classList.toggle('show'); });
    overlay?.addEventListener('click', () => { sidebar?.classList.remove('open'); overlay?.classList.remove('show'); });

    document.getElementById('saveMapBtn')?.addEventListener('click', saveMapLocation);

    const params = new URLSearchParams(window.location.search);
    staffId = params.get('id');
    if (!staffId || !isValidId(staffId)) {
        showError('Noto\'g\'ri xodim ID!');
        setTimeout(() => window.location.href = 'staff.html', 2000);
        return;
    }

    loadStaffProfile(staffId, false);

    setInterval(refreshStaffWorkStatusBadges, 30000);

    // Boshqa oynadan qaytganda ma'lumotlar yangilanadi
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && currentStaff && !document.querySelector('.profile-pay-backdrop')) {
            loadStaffProfile(staffId, true);
        }
    });

    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => { if (map2d) map2d.resize(); }, 250);
    });
});
