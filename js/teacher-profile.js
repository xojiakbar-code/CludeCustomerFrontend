// ============================================================
// TEACHER PROFILE - HAFTALIK DARS JADVALI + TO'LOV REJASI + QARZLAR + TAYMER
// ============================================================

let teacherId = null;
let currentTeacher = null;
let teacherDebtsList = [];
let teacherAttendanceData = [];
let attendanceFilterDate = '';

let teacherLessonsCache = [];
let teacherLessonsLoaded = false;
let teacherLessonsError = false;
let attendanceByDate = {};

let map = null;
let mapReady = false;
let mapMarker = null;
let currentMapType = 'standard';
let searchDebounceTimer = null;
let userLocationMarker = null;
let currentRadius = 100;
let pendingMapLocation = null;

let isFinancialRefreshing = false;
let lastAutoSyncedTarget = '';

window._forceUnlockTeacher = false;

const DAY_ORDER = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];

const DAY_SHORT = {
    'Dushanba': 'DUSH', 'Seshanba': 'SESH', 'Chorshanba': 'CHOR',
    'Payshanba': 'PAY', 'Juma': 'JUMA', 'Shanba': 'SHAN', 'Yakshanba': 'YAK'
};

const JS_DAY_TO_NAME = {
    0: 'Yakshanba', 1: 'Dushanba', 2: 'Seshanba', 3: 'Chorshanba',
    4: 'Payshanba', 5: 'Juma', 6: 'Shanba'
};

function normalizeDayName(v) {
    var s = String(v || '').trim().toLowerCase().replace(/['’`]/g, "'").replace(/\.+$/, '').replace(/\s+kuni$/, '').trim();
    var map = {
        'dushanba':'Dushanba','dush':'Dushanba','monday':'Dushanba','mon':'Dushanba','понедельник':'Dushanba','пн':'Dushanba','1':'Dushanba',
        'seshanba':'Seshanba','sesh':'Seshanba','tuesday':'Seshanba','tue':'Seshanba','tues':'Seshanba','вторник':'Seshanba','вт':'Seshanba','2':'Seshanba',
        'chorshanba':'Chorshanba','chor':'Chorshanba','wednesday':'Chorshanba','wed':'Chorshanba','среда':'Chorshanba','ср':'Chorshanba','3':'Chorshanba',
        'payshanba':'Payshanba','pay':'Payshanba','thursday':'Payshanba','thu':'Payshanba','thur':'Payshanba','thurs':'Payshanba','четверг':'Payshanba','чт':'Payshanba','4':'Payshanba',
        'juma':'Juma','friday':'Juma','fri':'Juma','пятница':'Juma','пт':'Juma','5':'Juma',
        'shanba':'Shanba','shan':'Shanba','saturday':'Shanba','sat':'Shanba','суббота':'Shanba','сб':'Shanba','6':'Shanba',
        'yakshanba':'Yakshanba','yak':'Yakshanba','sunday':'Yakshanba','sun':'Yakshanba','воскресенье':'Yakshanba','вс':'Yakshanba','0':'Yakshanba','7':'Yakshanba'
    };
    return map[s] || v;
}

const LESSON_COLORS = ['color-1', 'color-2', 'color-3', 'color-4', 'color-5', 'color-6'];
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

const MAP_TILES = {
    standard: {
        tiles: [
            'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
        ],
        attribution: '&copy; OpenStreetMap contributors',
        maxzoom: 19
    },
    satellite: {
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        attribution: '&copy; Esri',
        maxzoom: 18
    }
};

const DEFAULT_CENTER = [41.2995, 69.2401];

function isValidId(id) {
    return /^([0-9a-f]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test((id || '').trim());
}

function getSvgPresent() {
    return '<svg class="status-svg status-svg-present" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" opacity="0.15"/><rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.5L11 15.5L16.5 9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function getSvgAbsent() {
    return '<svg class="status-svg status-svg-absent" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" opacity="0.15"/><rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
}

function getSvgReason() {
    return '<svg class="status-svg status-svg-reason" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" opacity="0.15"/><rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M12 7V13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1.3" fill="currentColor"/></svg>';
}

function getSvgLive() {
    return '<svg class="status-svg status-svg-live" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.18"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M10 8.5L16 12L10 15.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
}

function getSvgFinished() {
    return '<svg class="status-svg status-svg-finished" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.15"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M8 12.5L11 15.5L16.5 9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function getSvgFuture() {
    return '<svg class="status-svg status-svg-future" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.12"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7V12L15.5 14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function getSvgUnknown() {
    return '<svg class="status-svg status-svg-unknown" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3"/><path d="M12 7V12L15 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function getStatusBadgeSvg(statusColor) {
    if (statusColor === 'present') return getSvgPresent();
    if (statusColor === 'absent') return getSvgAbsent();
    if (statusColor === 'reason') return getSvgReason();
    if (statusColor === 'live') return getSvgLive();
    if (statusColor === 'finished') return getSvgFinished();
    if (statusColor === 'future') return getSvgFuture();
    return getSvgUnknown();
}

function getEmptyColumnHtml(isToday, kind) {
    var sub = kind === 'work'
        ? (isToday ? 'Bugun ish yo\'q' : 'Ish yo\'q')
        : (isToday ? 'Bugun dars yo\'q' : 'Dars yo\'q');
    return '<div class="timetable-column-empty">' +
        '<span class="empty-lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.6" fill="currentColor" stroke="none"/></svg></span>' +
        '<span class="empty-title">Dam olish kuni</span>' +
        '<span class="empty-sub">' + sub + '</span></div>';
}

function getInitials(name) {
    if (!name) return 'A';
    var parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name[0].toUpperCase();
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    var parts = String(timeStr).split(':');
    if (parts.length >= 2) return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
    return 0;
}

function formatDateTimeFull(date) {
    if (!date) return 'Noma\'lum vaqt';
    if (typeof Utils !== 'undefined' && typeof Utils.formatDateTimeTashkent === 'function') {
        var formatted = Utils.formatDateTimeTashkent(date);
        if (formatted && formatted !== '-') return formatted;
    }
    try {
        var d = new Date(date);
        if (isNaN(d.getTime())) return 'Noma\'lum vaqt';
        var shifted = new Date(d.getTime() + TASHKENT_OFFSET_MS);
        var pad = function(n) { return String(n).padStart(2, '0'); };
        return pad(shifted.getUTCDate()) + '.' + pad(shifted.getUTCMonth() + 1) + '.' + shifted.getUTCFullYear() + ', ' + pad(shifted.getUTCHours()) + ':' + pad(shifted.getUTCMinutes()) + ':' + pad(shifted.getUTCSeconds());
    } catch (e) {
        return 'Noma\'lum vaqt';
    }
}

function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    var num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return Math.round(num).toLocaleString('uz-UZ') + ' so\'m';
}

function formatDate(date) {
    if (!date) return '-';
    var raw = String(date).trim();
    var ymdMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (ymdMatch) {
        var utcMid = new Date(Date.UTC(parseInt(ymdMatch[1], 10), parseInt(ymdMatch[2], 10) - 1, parseInt(ymdMatch[3], 10), 12, 0, 0));
        return formatUzDate(utcMid);
    }
    var d = new Date(raw);
    if (isNaN(d.getTime())) return '-';
    return formatUzDate(d);
}

function calculateAge(birthDate) {
    if (!birthDate) return '-';
    var today = new Date();
    var birth = new Date(birthDate);
    if (isNaN(birth.getTime())) return '-';
    var age = today.getFullYear() - birth.getFullYear();
    var m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
}

function getStatusClass(status) {
    var map = {
        'active': 'active', 'inactive': 'inactive', 'blocked': 'blocked',
        'present': 'present', 'absent': 'absent', 'absent_reason': 'absent-reason',
        'paid': 'paid', 'pending': 'pending', 'unpaid': 'unpaid', 'partial': 'pending'
    };
    return map[status] || 'inactive';
}

function formatStatus(status) {
    var map = {
        'active': 'Faol', 'inactive': 'Faol emas', 'blocked': 'Bloklangan',
        'present': 'Keldi', 'absent': 'Kelmadi', 'absent_reason': 'Sababli',
        'paid': 'To\'langan', 'pending': 'Kutilmoqda', 'unpaid': 'To\'lanmagan', 'partial': 'Qisman to\'langan'
    };
    return map[status] || status;
}

function formatPaymentTypeLabel(type) {
    if (typeof Utils !== 'undefined' && typeof Utils.formatPaymentTypeLabel === 'function') {
        return Utils.formatPaymentTypeLabel(type, 'teacher');
    }
    if (type === 'daily') return 'Kunlik oladi';
    if (type === 'monthly_advance') return 'Oylik oladi (oldindan / oy boshida)';
    return 'Oylik oladi (oy oxirida)';
}

function formatPaymentMethod(method) {
    var map = { 'cash': 'Naqd', 'card': 'Karta', 'transfer': 'Bank o\'tkazmasi' };
    return map[method] || method || 'Naqd';
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getTodayNameTashkent() {
    var now = new Date();
    var shifted = new Date(now.getTime() + TASHKENT_OFFSET_MS);
    return JS_DAY_TO_NAME[shifted.getUTCDay()];
}

function getTodayDateTashkent() {
    var now = new Date();
    var shifted = new Date(now.getTime() + TASHKENT_OFFSET_MS);
    var pad = function(n) { return String(n).padStart(2, '0'); };
    return shifted.getUTCFullYear() + '-' + pad(shifted.getUTCMonth() + 1) + '-' + pad(shifted.getUTCDate());
}

function getDayNameFromDateStr(dateStr) {
    if (!dateStr) return getTodayNameTashkent();
    var m = String(dateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
        var d = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)));
        return JS_DAY_TO_NAME[d.getUTCDay()];
    }
    var parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return getTodayNameTashkent();
    var shifted = new Date(parsed.getTime() + TASHKENT_OFFSET_MS);
    return JS_DAY_TO_NAME[shifted.getUTCDay()];
}

function getAttendanceDateKey(att) {
    if (!att || !att.date) return '';
    var raw = String(att.date).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    var d = new Date(raw);
    if (isNaN(d.getTime())) return raw.split('T')[0];
    var shifted = new Date(d.getTime() + TASHKENT_OFFSET_MS);
    var pad = function(n) { return String(n).padStart(2, '0'); };
    return shifted.getUTCFullYear() + '-' + pad(shifted.getUTCMonth() + 1) + '-' + pad(shifted.getUTCDate());
}

function getNowMinutes() {
    var now = new Date();
    var shifted = new Date(now.getTime() + TASHKENT_OFFSET_MS);
    return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

// ============================================================
// SKELETON LOADING
// ============================================================
function injectProfileSkeletonStyles() {
    if (document.getElementById('teacherProfileSkeletonStyles')) return;
    var style = document.createElement('style');
    style.id = 'teacherProfileSkeletonStyles';
    style.textContent = `
        #teacherProfileSkeleton { padding: 0 !important; box-sizing: border-box; }
        .skeleton-box { background: var(--bg-hover, #2c2c2e); border-radius: 8px; position: relative; overflow: hidden; box-sizing: border-box; }
        [data-theme="light"] .skeleton-box { background: #e4e4e7; }
        .skeleton-box::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); transform: translateX(-100%); animation: shimmerTeacherProfile 1.5s infinite; }
        [data-theme="light"] .skeleton-box::after { background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent); }
        @keyframes shimmerTeacherProfile { 100% { transform: translateX(100%); } }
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
        .sk-students { gap: 8px; max-height: 360px; overflow: hidden; padding-right: 6px; }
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
        @media (max-width: 640px) {
            .sk-students { max-height: 300px; }
        }
        @media (max-width: 480px) {
            .sk-map { height: 360px; }
            .sk-tt-wrap { padding: 8px; }
            .sk-tt-col { height: 265px; }
        }

        @keyframes fadeInTeacherProfileSkeleton { from { opacity: 0; } to { opacity: 1; } }
    `;
    document.head.appendChild(style);
}

function showTeacherProfileSkeleton() {
    injectProfileSkeletonStyles();

    var container = document.getElementById('profileContainer');
    if (!container) return;

    var allBlocks = container.querySelectorAll('.debt-warning-banner, .profile-header-card, .stats-grid-3, .profile-card, .section-card, .debts-section-card, .payments-section, .map-section');
    allBlocks.forEach(function(el) {
        el.style.display = 'none';
    });

    if (document.getElementById('teacherProfileSkeleton')) return;

    var skeleton = document.createElement('div');
    skeleton.id = 'teacherProfileSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInTeacherProfileSkeleton 0.3s ease;';

    // Tartib haqiqiy sahifa bilan bir xil: header, statistika, maosh,
    // qisqacha ma'lumot, haftalik dars jadvali, o'quvchilar, davomat,
    // xarita, to'lovlar, qarzlar. (Qarz banneri shartli — skeletonda yo'q.)
    skeleton.innerHTML = `
        <div class="sk-card sk-header">
            <div class="skeleton-box skeleton-circle" style="width:96px;height:96px;"></div>
            <div style="flex:1;min-width:0;width:100%;">
                <div class="skeleton-box skeleton-line" style="width:45%;min-width:160px;height:28px;margin-bottom:10px;"></div>
                <div class="skeleton-box skeleton-line" style="width:35%;min-width:130px;height:16px;margin-bottom:8px;"></div>
                <div class="skeleton-box skeleton-line" style="width:28%;min-width:110px;height:14px;"></div>
                <div class="sk-badges"><div class="skeleton-box skeleton-line" style="width:70px;height:28px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:90px;height:28px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:80px;height:28px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:110px;height:28px;border-radius:8px;"></div><div class="skeleton-box skeleton-line" style="width:140px;height:28px;border-radius:8px;"></div></div>
            </div>
        </div>
        <div class="sk-stats"><div class="skeleton-box sk-stat"></div><div class="skeleton-box sk-stat"></div><div class="skeleton-box sk-stat"></div></div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="sk-schedule"><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div></div>
            <div class="sk-salary"><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item"></div><div class="skeleton-box sk-item sk-full"></div></div>
        </div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="skeleton-box" style="height:48px;border-radius:8px;"></div>
        </div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="sk-tt-wrap"><div class="sk-tt"><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div><div class="skeleton-box sk-tt-col"></div></div></div>
        </div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="sk-rows sk-students"><div class="skeleton-box sk-row" style="height:58px;flex-shrink:0;"></div><div class="skeleton-box sk-row" style="height:58px;flex-shrink:0;"></div><div class="skeleton-box sk-row" style="height:58px;flex-shrink:0;"></div><div class="skeleton-box sk-row" style="height:58px;flex-shrink:0;"></div><div class="skeleton-box sk-row" style="height:58px;flex-shrink:0;"></div><div class="skeleton-box sk-row" style="height:58px;flex-shrink:0;"></div></div>
        </div>
        <div class="sk-card">
            <div class="skeleton-box skeleton-line sk-title"></div>
            <div class="skeleton-box sk-filter"></div>
            <div class="sk-rows"><div class="skeleton-box sk-row" style="height:64px;"></div><div class="skeleton-box sk-row" style="height:64px;"></div></div>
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

function hideTeacherProfileSkeleton() {
    var skeleton = document.getElementById('teacherProfileSkeleton');
    if (skeleton) skeleton.remove();

    var container = document.getElementById('profileContainer');
    if (!container) return;

    var allBlocks = container.querySelectorAll('.debt-warning-banner, .profile-header-card, .stats-grid-3, .profile-card, .section-card, .debts-section-card, .payments-section, .map-section');
    allBlocks.forEach(function(el) {
        el.style.display = '';
    });

    if (currentTeacher) {
        renderDebtWarningBanner(currentTeacher);
    }

    if (map) {
        setTimeout(function() {
            try { map.resize(); } catch (e) {}
        }, 200);
    }
}

// ============================================================
// GLASSMORPHISM TOAST
// ============================================================
function showGlassToast(message, isError) {
    var existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    var toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100001;
        padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.72)' : 'rgba(255, 255, 255, 0.78)'};
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.5)'};
        border-radius: 30px;
        box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.18);
        color: var(--text-primary);
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px;
        opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;

    var iconClass = isError ? 'fa-exclamation-circle' : 'fa-check-circle';
    var iconColor = isError ? '#ff3b30' : '#34c759';

    toast.innerHTML = `
        <i class="fas ${iconClass}" style="color: ${iconColor}; font-size: 1.2rem;"></i>
        <span>${escapeHtml(message)}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(function() {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    }, 50);

    setTimeout(function() {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(function() { toast.remove(); }, 400);
    }, 3200);
}

// ============================================================
// DARS HOLATINI ANIQLASH
// ============================================================
function getLessonStatus(lesson) {
    var todayName = getTodayNameTashkent();
    var nowMin = getNowMinutes();
    var startMin = timeToMinutes(lesson.startTime);
    var endMin = timeToMinutes(lesson.endTime);
    var todayStr = getTodayDateTashkent();

    var attendance = null;
    if (normalizeDayName(lesson.day) === todayName && attendanceByDate[todayStr]) {
        var todays = attendanceByDate[todayStr];
        attendance = todays.find(function(a) {
            if (a.startTime && timeToMinutes(a.startTime) === startMin) return true;
            var at = a.time ? timeToMinutes(a.time) : null;
            return at !== null && at >= startMin - 15 && at < ((endMin < startMin) ? endMin + 1440 : endMin) + 15;
        }) || (todays.length === 1 && teacherLessonsCache.filter(function(l){return normalizeDayName(l.day)===todayName;}).length === 1 ? todays[0] : null);
    }

    var isToday = (normalizeDayName(lesson.day) === todayName);
    var todayIdx = DAY_ORDER.indexOf(todayName);
    var lessonIdx = DAY_ORDER.indexOf(normalizeDayName(lesson.day));

    if (isToday) {
        if (nowMin < startMin) return { status: 'today-future', attendance: null, label: 'Kutilayotgan', color: 'future' };
        var effEnd = (endMin < startMin) ? endMin + 1440 : endMin;
        if (nowMin >= startMin && nowMin < effEnd) return { status: 'today-live', attendance: attendance, label: 'HOZIR', color: 'live' };
        if (attendance) {
            var attStatus = attendance.status || attendance.attendance || 'absent';
            if (attStatus === 'present') return { status: 'past', attendance: attendance, label: 'Qatnashgan', color: 'present' };
            if (attStatus === 'absent') return { status: 'past', attendance: attendance, label: 'Qatnashmagan', color: 'absent' };
            if (attStatus === 'absent_reason') return { status: 'past', attendance: attendance, label: 'Sababli', color: 'reason' };
        }
        return { status: 'past', attendance: null, label: 'Tugagan', color: 'finished' };
    }

    if (lessonIdx < todayIdx) return { status: 'past', attendance: null, label: 'Tugagan', color: 'finished' };

    return { status: 'future', attendance: null, label: 'Kutilayotgan', color: 'future' };
}

// ============================================================
// HAFTALIK DARS JADVALI
// ============================================================
function renderWeeklyTimetable(lessons) {
    teacherLessonsCache = Array.isArray(lessons) ? lessons.slice() : [];

    var container = document.getElementById('weeklyTimetable');
    var wrapper = document.getElementById('timetableWrapper');
    var emptyEl = document.getElementById('timetableEmpty');
    var statsEl = document.getElementById('timetableStats');

    if (!container || !wrapper) return;

    var todayName = getTodayNameTashkent();
    var totalLessons = teacherLessonsCache.length;
    var totalMinutes = teacherLessonsCache.reduce(function(sum, l) {
        var st = timeToMinutes(l.startTime);
        var en = timeToMinutes(l.endTime);
        return sum + Math.max(0, en - st);
    }, 0);

    if (statsEl) {
        var h = Math.floor(totalMinutes / 60);
        var m = totalMinutes % 60;
        statsEl.textContent = '(' + totalLessons + ' ta dars, ' + h + ':' + String(m).padStart(2, '0') + ' soat)';
    }

    wrapper.style.display = 'block';
    if (emptyEl) emptyEl.style.display = 'none';

    container.style.display = 'grid';
    container.style.gridTemplateColumns = 'repeat(7, minmax(170px, 1fr))';
    container.style.gap = '10px';
    container.style.minWidth = '';

    var html = '';

    DAY_ORDER.forEach(function(day) {
        var isToday = day === todayName;
        var dayLessons = teacherLessonsCache.filter(function(l) { return normalizeDayName(l.day) === day; });
        dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });

        html += '<div class="timetable-column ' + (isToday ? 'today-column' : '') + '">';
        html += '<div class="timetable-column-header ' + (isToday ? 'today' : '') + '">' + (DAY_SHORT[day] || day) + '</div>';
        html += '<div class="timetable-column-body">';

        if (dayLessons.length === 0) {
            html += getEmptyColumnHtml(isToday, 'lesson');
        } else {
            dayLessons.forEach(function(lesson, idx) {
                var status = getLessonStatus(lesson);
                var colorClass = getLessonColor(lesson.subject);
                var statusClass = status ? status.color : 'future';
                var statusBadge = getStatusBadgeSvg(statusClass);

                html += '<div class="timetable-lesson ' + colorClass + ' status-' + statusClass + '" data-day="' + escapeHtml(day) + '" data-index="' + idx + '">';
                html += '<div class="lesson-header-row">';
                html += '<div class="lesson-subject">' + escapeHtml(lesson.subject || 'Fan') + (lesson.group ? ' - ' + escapeHtml(lesson.group) : '') + '</div>';
                html += '<span class="lesson-status-badge ' + statusClass + '" title="' + escapeHtml(status ? status.label : '') + '">' + statusBadge + '</span>';
                html += '</div>';
                html += '<div class="lesson-time">' + escapeHtml(lesson.startTime || '') + '—' + escapeHtml(lesson.endTime || '') + '</div>';
                if (lesson.studentCount) html += '<div class="lesson-extra-text">' + lesson.studentCount + ' o\'quvchi</div>';
                if (lesson.room) html += '<div class="lesson-extra-text">' + escapeHtml(lesson.room) + '</div>';
                html += '</div>';
            });
        }
        html += '</div></div>';
    });

    container.innerHTML = html;

    container.querySelectorAll('.timetable-lesson').forEach(function(el) {
        el.addEventListener('click', function() {
            var day = this.dataset.day;
            var idx = parseInt(this.dataset.index, 10);
            var dayLessons = teacherLessonsCache.filter(function(l) { return normalizeDayName(l.day) === day; });
            dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });
            var lesson = dayLessons[idx];
            if (lesson) showLessonDetail(lesson, getLessonStatus(lesson));
        });
    });
}

function getLessonColor(subject) {
    if (!subject) return LESSON_COLORS[0];
    var hash = 0;
    var str = String(subject);
    for (var i = 0; i < str.length; i++) { hash = str.charCodeAt(i) + ((hash << 5) - hash); hash = hash & hash; }
    return LESSON_COLORS[Math.abs(hash) % LESSON_COLORS.length];
}

function showLessonDetail(lesson, status) {
    var old = document.querySelector('.timetable-lesson-modal');
    if (old) old.remove();

    var statusLabel = status ? status.label : 'Noma\'lum';
    var attendance = status ? status.attendance : null;
    var attendanceText = 'Hali belgilanmagan';
    var isEdited = false;

    if (attendance) {
        var attStatus = attendance.status || attendance.attendance;
        if (attStatus === 'present') attendanceText = 'Qatnashgan';
        else if (attStatus === 'absent') attendanceText = 'Qatnashmagan';
        else if (attStatus === 'absent_reason') attendanceText = 'Sababli: ' + (attendance.reason || '');

        var createdVal = attendance.createdAt || attendance.createdat;
        var updatedVal = attendance.updatedAt || attendance.updatedat;
        if (updatedVal && createdVal) {
            if (new Date(updatedVal).getTime() - new Date(createdVal).getTime() > 2000) isEdited = true;
        }
    }

    var modal = document.createElement('div');
    modal.className = 'timetable-lesson-modal';
    modal.innerHTML =
        '<div class="timetable-lesson-modal-content">' +
            '<div class="timetable-lesson-modal-header">' +
                '<h3>' + escapeHtml(lesson.subject || 'Fan') + (isEdited ? ' <span style="font-size:0.65rem;color:var(--color-warning);background:rgba(255,149,0,0.1);padding:2px 8px;border-radius:10px;">Tahrirlangan</span>' : '') + '</h3>' +
                '<button class="timetable-lesson-modal-close" type="button" aria-label="Yopish" title="Yopish">×</button>' +
            '</div>' +
            '<div class="timetable-lesson-modal-body">' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Holat</span><span class="detail-value" style="color: ' + (status ? 'var(--color-' + (status.color === 'present' ? 'success' : status.color === 'absent' ? 'danger' : 'warning') + ')' : 'inherit') + ';">' + escapeHtml(statusLabel) + '</span></div></div>' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Davomat</span><span class="detail-value">' + escapeHtml(attendanceText) + '</span></div></div>' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Kun</span><span class="detail-value">' + escapeHtml(lesson.day || '-') + '</span></div></div>' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Vaqt</span><span class="detail-value">' + escapeHtml(lesson.startTime || '-') + ' — ' + escapeHtml(lesson.endTime || '-') + '</span></div></div>' +
                (lesson.group ? '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Guruh</span><span class="detail-value">' + escapeHtml(lesson.group) + '</span></div></div>' : '') +
            '</div>' +
        '</div>';

    document.body.appendChild(modal);

    var closeBtn = modal.querySelector('.timetable-lesson-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', function() { modal.remove(); });
    modal.addEventListener('click', function(e) { if (e.target === modal) modal.remove(); });
    document.addEventListener('keydown', function escHandler(e) {
        if (e.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', escHandler); }
    });
}

// ============================================================
// PROFIL, TO'LOV REJASI VA QARZ OGOHLANTIRISHI
// ============================================================
function renderDebtWarningBanner(teacher) {
    var banner = document.getElementById('debtWarningBanner');
    var titleEl = document.getElementById('debtWarningTitle');
    var subEl = document.getElementById('debtWarningSub');
    if (!banner) return;

    var unpaidDebts = (teacherDebtsList || []).filter(function(d) { return d.status !== 'paid'; });
    var count = unpaidDebts.length > 0 ? unpaidDebts.length : (Number(teacher && teacher.unpaidDebtCount) || 0);
    var totalAmount = unpaidDebts.length > 0
        ? unpaidDebts.reduce(function(sum, d) {
            var rem = d.remainingAmount !== undefined ? Number(d.remainingAmount) : Math.max(0, (Number(d.amount) || 0) - (Number(d.paidAmount) || 0));
            return sum + rem;
        }, 0)
        : (Number(teacher && teacher.unpaidDebtAmount) || 0);

    if (count > 0) {
        if (titleEl) titleEl.textContent = count + ' ta to\'lanmagan maosh qarzi mavjud!';
        if (subEl) subEl.textContent = 'Jami to\'lanishi kerak: ' + formatMoney(totalAmount) + '. Pastdagi "Qarzlar" bo\'limidan to\'lashingiz mumkin.';
        banner.classList.add('visible');
    } else {
        banner.classList.remove('visible');
    }
}

function renderProfile(teacher) {
    function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value || '-';
    }

    var fullName = teacher.fullName || teacher.fullname || '';
    var tId = teacher._id || teacher.id || teacherId;

    var avatarEl = document.getElementById('teacherAvatar');
    if (avatarEl) {
        if (teacher.avatar) {
            if (teacher.avatar.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)) {
                avatarEl.innerHTML = '<video src="' + escapeHtml(teacher.avatar) + '" autoplay loop muted playsinline class="profile-avatar-img" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"></video>';
            } else {
                avatarEl.innerHTML = '<img src="' + escapeHtml(teacher.avatar) + '" class="profile-avatar-img" onerror="this.style.display=\'none\'; this.parentElement.textContent=\'' + escapeHtml(getInitials(fullName)) + '\';" />';
            }
        } else {
            avatarEl.textContent = getInitials(fullName);
        }

        avatarEl.style.cssText = 'position:relative;overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:2.2rem;font-weight:700;background:' + (teacher.avatar ? 'transparent' : 'var(--text-primary)') + ';color:' + (teacher.avatar ? 'inherit' : 'var(--bg-primary)') + ';';

        if (!avatarEl.querySelector('.avatar-upload-overlay')) {
            var overlay = document.createElement('div');
            overlay.className = 'avatar-upload-overlay';
            overlay.innerHTML = '<i class="fas fa-camera"></i><span>Rasm</span>';
            avatarEl.appendChild(overlay);
        }
        avatarEl.onclick = function() {
            if (typeof AvatarUpload !== 'undefined') AvatarUpload.open('teacher', tId, teacher.avatar);
        };
    }

    setText('teacherFullName', fullName);
    setText('teacherEmail', teacher.email);
    var phoneEl = document.getElementById('teacherPhone');
    if (phoneEl) phoneEl.innerHTML = '<i class="fas fa-phone"></i> ' + escapeHtml(teacher.phone || '-');
    setText('teacherProfileName', fullName);

    var subjEl = document.getElementById('teacherSubject');
    if (subjEl) subjEl.innerHTML = '<i class="fas fa-book"></i> ' + escapeHtml(teacher.subject || '-');

    setText('teacherStudentCount', teacher.studentCount || 0);
    setText('teacherJoined', formatDate(teacher.createdAt || teacher.createdat));

    var genderEl = document.getElementById('teacherGenderBadge');
    if (genderEl) {
        var gLabel = teacher.gender === 'male' ? 'Erkak' : (teacher.gender === 'female' ? 'Ayol' : '-');
        genderEl.innerHTML = (teacher.gender === 'male' ? '<i class="fas fa-mars"></i>' : teacher.gender === 'female' ? '<i class="fas fa-venus"></i>' : '') + ' ' + gLabel;
    }

    var statusEl = document.getElementById('teacherStatus');
    if (statusEl) {
        if (teacher.status === 'active') {
            statusEl.innerHTML = '<i class="fas fa-circle" style="color: var(--cf-green-text);"></i> Faol';
            statusEl.style.color = 'var(--cf-green-text)';
        } else if (teacher.status === 'blocked') {
            statusEl.innerHTML = '<i class="fas fa-circle" style="color: #ff3b30;"></i> Bloklangan';
            statusEl.style.color = '#ff3b30';
        } else {
            statusEl.innerHTML = '<i class="fas fa-circle" style="color: var(--text-muted);"></i> Faol emas';
            statusEl.style.color = 'var(--text-muted)';
        }
    }

    setText('statStudents', teacher.studentCount || 0);
    setText('statAge', calculateAge(teacher.birthDate || teacher.birthdate));
    setText('statStatus', teacher.status === 'active' ? 'Faol' : teacher.status === 'blocked' ? 'Bloklangan' : 'Faol emas');
    setText('studentCountBadge', teacher.studentCount || 0);

    var descEl = document.getElementById('teacherDescription');
    if (descEl) {
        if (teacher.description && teacher.description.trim() !== '') descEl.innerHTML = escapeHtml(teacher.description);
        else descEl.innerHTML = '<span class="text-muted" style="font-style:italic;">Ma\'lumot kiritilmagan</span>';
    }
}

async function renderStudents(teacher) {
    var container = document.getElementById('studentsList');
    if (!container) return;

    var students = [];
    if (teacher.students && Array.isArray(teacher.students)) {
        if (teacher.students.length > 0 && typeof teacher.students[0] === 'string') {
            var studentPromises = teacher.students.map(function(sId) {
                return API.getStudent(sId)
                    .then(function(response) { return response.success && response.data ? response.data : null; })
                    .catch(function() { return null; });
            });
            var studentResults = await Promise.all(studentPromises);
            students = studentResults.filter(function(s) { return s !== null; });
        } else {
            students = teacher.students;
        }
    }

    students = students.filter(function(s) { return s && typeof s === 'object' && !Array.isArray(s); });

    var formatted = students.map(function(s) {
        var fullName = s.fullName || s.fullname || s.name || 'Noma\'lum';
        var status = s.status || 'inactive';
        if (status === true || status === 'true' || status === 'active') status = 'active';
        else status = 'inactive';
        return { _id: s._id || s.id || '', fullName: fullName, status: status, avatar: s.avatar || null };
    });

    var valid = formatted.filter(function(s) {
        return s.fullName && s.fullName !== 'Noma\'lum' && String(s.fullName).trim() !== '';
    });

    var badge = document.getElementById('studentCountBadge');
    if (badge) badge.textContent = valid.length;

    if (valid.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>O\'quvchilar mavjud emas</p></div>';
        return;
    }

    container.innerHTML = valid.map(function(s, index) {
        var sClass = s.status === 'active' ? 'active' : 'inactive';
        var sLabel = s.status === 'active' ? 'Faol' : 'Faol emas';
        var link = s._id ? 'student-profile.html?id=' + encodeURIComponent(s._id) : '#';
        var avatarHtml = s.avatar
            ? (s.avatar.match(/\.(mp4|webm|mov|m4v)(\?|#|$)/i)
                ? '<video src="' + escapeHtml(s.avatar) + '" autoplay loop muted playsinline style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);"></video>'
                : '<img src="' + escapeHtml(s.avatar) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);" />')
            : '<span style="display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:var(--text-primary);color:var(--bg-primary);font-weight:700;font-size:0.8rem;">' + escapeHtml((s.fullName || 'A').charAt(0).toUpperCase()) + '</span>';

        return '<div class="student-list-item" onclick="window.location.href=\'' + link + '\'" style="cursor:pointer;">' +
            '<span class="name" style="display:flex;align-items:center;gap:10px;">' + avatarHtml + '<span>' + (index + 1) + '. ' + escapeHtml(s.fullName) + '</span></span>' +
            '<span class="status-badge ' + sClass + '" style="font-size:0.65rem;padding:4px 12px;">' + sLabel + '</span>' +
        '</div>';
    }).join('');
}

function updateTeacherSalary(teacher) {
    var pType = teacher.paymentType || 'monthly_end';
    var baseAmount = Number(teacher.paymentAmount ?? teacher.salary ?? 0) || 0;
    var monthly = pType === 'daily' ? baseAmount * 30 : baseAmount;
    var yearly = pType === 'daily' ? baseAmount * 365 : baseAmount * 12;
    var daily = pType === 'daily' ? baseAmount : Math.round(baseAmount / 30);

    var totalPaid = Number(teacher.totalPaid) || 0;
    var unpaidDebts = (teacherDebtsList || []).filter(function(d) { return d.status !== 'paid'; });
    var remaining = unpaidDebts.length > 0
        ? unpaidDebts.reduce(function(sum, d) {
            var rem = d.remainingAmount !== undefined ? Number(d.remainingAmount) : Math.max(0, (Number(d.amount) || 0) - (Number(d.paidAmount) || 0));
            return sum + rem;
        }, 0)
        : (Number(teacher.unpaidDebtAmount) || 0);

    function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    setText('teacherPaymentTypeBadge', '(' + formatPaymentTypeLabel(pType) + ')');
    setText('teacherScheduleType', formatPaymentTypeLabel(pType));
    setText('teacherScheduleAmount', formatMoney(baseAmount));
    setText('teacherScheduleStart', teacher.paymentStartDate ? formatDateTimeFull(teacher.paymentStartDate) : 'Belgilanmagan');

    var countdownEl = document.getElementById('teacherProfileCountdown');
    if (countdownEl) {
        var targetIso = teacher.nextPaymentDate || '';
        var statusVal = teacher.status || 'active';
        countdownEl.setAttribute('data-countdown-target', targetIso);
        countdownEl.setAttribute('data-countdown-status', statusVal);
        countdownEl.setAttribute('data-countdown-mode', 'full');
        if (typeof Utils !== 'undefined' && typeof Utils.formatCountdown === 'function') {
            var res = Utils.formatCountdown(targetIso, statusVal, 'full');
            countdownEl.textContent = res.text;
            countdownEl.classList.toggle('paused', !!res.paused);
            countdownEl.classList.toggle('due', !!res.due);
        }
    }

    setText('teacherMonthlySalaryDisplay', formatMoney(monthly));
    setText('teacherTotalPaidDisplay', formatMoney(totalPaid));
    setText('teacherRemainingDisplay', formatMoney(remaining));
    setText('teacherYearlySalaryDisplay', formatMoney(yearly));
    setText('teacherDailySalaryDisplay', formatMoney(daily));
    setText('teacherTotalSalaryDisplay2', formatMoney(totalPaid));
}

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

function renderPaymentMethodDisplay(methodId) {
    var legacy = { card: { name: 'Karta', emoji: '💳', icon: '/Public/other.png' }, bank: { name: "Bank o'tkazmasi", emoji: '🏦', icon: '/Public/other.png' } };
    var method = PAYMENT_METHODS[methodId] || legacy[methodId] || PAYMENT_METHODS.cash;
    return '<span class="payment-method-display">' +
        '<img src="' + method.icon + '" alt="' + method.name + '" onerror="this.style.display=\'none\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\'inline-block\';">' +
        '<span class="method-emoji" style="display:none;">' + method.emoji + '</span>' +
        '<span class="method-name">' + method.name + '</span></span>';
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

let teacherPaymentsData = [];

function debtRemaining(d) {
    return d.remainingAmount !== undefined
        ? Number(d.remainingAmount) || 0
        : Math.max(0, (Number(d.amount) || 0) - (Number(d.paidAmount) || 0));
}

function isOpenDebt(d) { return d.status !== 'paid' && debtRemaining(d) > 0; }

function money(v) { return formatMoney(v); }

function renderPayments(payments) {
    var container = document.getElementById('paymentsSection');
    if (!container) return;

    teacherPaymentsData = (payments || []).filter(function(p) {
        var type = p.paymentType || p.paymenttype || '';
        return !type || type === 'teacher_salary';
    }).sort(function(a, b) {
        return new Date(b.paidAt || b.createdAt || b.createdat || 0) - new Date(a.paidAt || a.createdAt || a.createdat || 0);
    });

    function sum(statuses) {
        return teacherPaymentsData
            .filter(function(p) { return statuses.indexOf(p.status) !== -1; })
            .reduce(function(s, p) { return s + (Number(p.amount) || 0); }, 0);
    }
    var totalPaid = sum(['paid']);
    var unpaidTotal = teacherDebtsList.filter(isOpenDebt).reduce(function(s, d) { return s + debtRemaining(d); }, 0);

    if (currentTeacher) currentTeacher.totalPaid = totalPaid;
    var paidDisplayEl = document.getElementById('teacherTotalPaidDisplay');
    if (paidDisplayEl) paidDisplayEl.textContent = money(totalPaid);

    function card(cls, icon, label, value) {
        return '<div class="payment-stat-card">' +
            '<div class="stat-icon-payment ' + cls + '"><i class="fas ' + icon + '"></i></div>' +
            '<div class="stat-info-payment"><div class="stat-label-payment">' + label + '</div>' +
            '<div class="stat-value-payment ' + cls + '">' + money(value) + '</div></div></div>';
    }

    var html = '<div class="payments-header">' +
            '<div class="payments-header-left">' +
                '<span class="payments-title"><i class="fas fa-money-bill-wave"></i> To\'lovlar</span>' +
                '<span class="payments-count">(' + teacherPaymentsData.length + ' ta)</span>' +
            '</div>' +
            '<button type="button" class="btn-pay-now" onclick="openTeacherPayModal()"><i class="fas fa-plus"></i> To\'lov qilish</button>' +
        '</div>' +
        '<div class="payments-stats-grid">' +
            card('paid', 'fa-check-circle', 'To\'langan', totalPaid) +
            card('pending', 'fa-clock', 'Kutilmoqda', sum(['pending'])) +
            card('unpaid', 'fa-times-circle', 'Bekor / To\'lanmagan', sum(['unpaid', 'failed'])) +
            card('remaining', 'fa-exclamation-triangle', 'Jami qolgan qarz', unpaidTotal) +
        '</div>';

    html += ProfileListTools.toolbar('teacher-payments', "O'qituvchi to'lovlaridan qidirish...");
    if (teacherPaymentsData.length === 0) {
        html += '<div class="payments-empty"><i class="fas fa-money-bill-wave"></i><p>To\'lovlar tarixi bo\'sh</p></div>';
    } else {
        html += '<div class="payments-list">' + teacherPaymentsData.map(function(p) {
            var st = p.status || 'unpaid';
            var cls = st === 'paid' ? 'paid' : (st === 'pending' ? 'pending' : 'unpaid');
            var label = st === 'paid' ? '✅ To\'langan' : (st === 'pending' ? '⏳ Kutilmoqda' : '❌ To\'lanmagan');
            var sep = '<span style="margin:0 6px;color:var(--text-muted);">•</span>';
            return '<div class="payment-item-full" data-search="' + escapeHtml([p.amount, money(p.amount), p.month || '', p.month ? formatMonthName(p.month) : '', p.paymentMethod || p.paymentmethod || '', formatDateTimeFull(p.paidAt || p.createdAt || p.createdat), p.note || '', label].join(' ')) + '">' +
                '<div class="payment-info">' +
                    '<span class="payment-name">' + money(p.amount) + '</span>' +
                    '<span class="payment-date">' +
                        (p.month ? '<i class="fas fa-calendar-alt"></i> ' + escapeHtml(formatMonthName(p.month)) + sep : '') +
                        renderPaymentMethodDisplay(p.paymentMethod || p.paymentmethod) + sep +
                        '<i class="fas fa-clock"></i> ' + escapeHtml(formatDateTimeFull(p.paidAt || p.createdAt || p.createdat)) +
                    '</span>' +
                    (p.note ? '<span style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;"><i class="fas fa-comment"></i> ' + escapeHtml(p.note) + '</span>' : '') +
                '</div>' +
                '<div class="payment-amount-box"><span class="payment-status-badge ' + cls + '">' + label + '</span></div>' +
            '</div>';
        }).join('') + '</div>';
    }
    container.innerHTML = html;
    ProfileListTools.init(container);
}

// ⭐ Taymer tugagan, lekin qarz yozuvi yo'q bo'lsa: ekranda virtual qarz
function addOverdueDebt(teacher) {
    var due = teacher.nextPaymentDate || teacher.nextpaymentdate;
    var amount = Number(teacher.paymentAmount || teacher.salary || 0) || 0;
    var debts = Array.isArray(teacher.debts) ? teacher.debts : [];
    if ((teacher.status || 'active') !== 'active' || amount <= 0 || !(Date.parse(due || '') <= Date.now())) return;
    if (debts.some(function(d) { return d.status !== 'paid'; })) return;

    teacher.debts = [{
        id: 'overdue',
        virtual: true,
        amount: amount,
        remainingAmount: amount,
        paidAmount: 0,
        status: 'unpaid',
        dueDate: due,
        paymentType: teacher.paymentType
    }].concat(debts);
    teacher.unpaidDebtCount = 1;
    teacher.unpaidDebtAmount = amount;
}

function renderTeacherDebts(debts) {
    var container = document.getElementById('debtsSection');
    if (!container) return;

    teacherDebtsList = Array.isArray(debts) ? debts.slice() : [];
    var open = teacherDebtsList.filter(isOpenDebt);
    var unpaidTotal = open.reduce(function(s, d) { return s + debtRemaining(d); }, 0);
    var paidFromDebts = teacherDebtsList.reduce(function(s, d) { return s + (Number(d.paidAmount) || 0); }, 0);
    var color = unpaidTotal > 0 ? '#ff3b30' : 'var(--cf-green-text)';

    function box(label, value, valueColor) {
        return '<div class="debt-summary-box"><div class="ds-label">' + label + '</div>' +
            '<div class="ds-val"' + (valueColor ? ' style="color:' + valueColor + ';"' : '') + '>' + value + '</div></div>';
    }

    var html = '<div class="debts-section-header">' +
            '<div class="debts-section-title" style="color:' + color + ';">' +
                '<i class="fas fa-file-invoice-dollar"></i> Qarzlar <span class="payments-count">(' + open.length + ' ta to\'lanmagan)</span>' +
            '</div>' +
        '</div>' +
        '<div class="debt-summary-grid">' +
            box('Jami qarzdorlik', money(unpaidTotal), color) +
            box('To\'lanmagan to\'lovlar', open.length + ' ta') +
            box('Qarzlar bo\'yicha to\'langan', money(paidFromDebts), 'var(--cf-green-text)') +
        '</div>';

    html += ProfileListTools.toolbar('teacher-debts', "O'qituvchi qarzlaridan qidirish...");
    if (teacherDebtsList.length === 0) {
        html += '<div class="payments-empty" style="padding:24px 16px;"><i class="fas fa-check-circle" style="color:var(--cf-green-text);opacity:0.75;"></i><p>To\'lanmagan qarzlar mavjud emas</p></div>';
    } else {
        var sorted = teacherDebtsList.slice().sort(function(a, b) {
            var diff = (isOpenDebt(a) ? 0 : 1) - (isOpenDebt(b) ? 0 : 1);
            return diff || new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
        });
        html += '<div class="debts-list">' + sorted.map(function(d) {
            var isPaid = !isOpenDebt(d);
            var isPartial = d.status === 'partial' && !isPaid;
            var total = Number(d.amount) || 0;
            var paid = Number(d.paidAmount) || 0;
            var label = isPaid ? '✅ To\'langan' : (isPartial ? '⏳ Qisman to\'langan' : '❌ To\'lanmagan');
            return '<div class="debt-item-row ' + (isPaid ? 'paid' : (isPartial ? 'partial' : '')) + '" data-search="' + escapeHtml([d.periodLabel || '', debtRemaining(d), total, paid, money(total), formatDateTimeFull(d.dueDate), formatPaymentTypeLabel(d.paymentType), label].join(' ')) + '">' +
                '<div class="debt-item-info">' +
                    '<div class="debt-item-amount">' + escapeHtml(d.periodLabel ? d.periodLabel + ' • ' : '') + money(isPaid ? total : debtRemaining(d)) + '</div>' +
                    '<div class="debt-item-meta">' +
                        '<span><i class="fas fa-calendar-times"></i> Muddat: ' + escapeHtml(formatDateTimeFull(d.dueDate)) + '</span>' +
                        '<span>• ' + escapeHtml(formatPaymentTypeLabel(d.paymentType)) + '</span>' +
                        '<span>• Summa: ' + money(total) + '</span>' +
                        (paid > 0 ? '<span>• To\'langan: ' + money(paid) + '</span>' : '') +
                        (isPaid && d.paidAt ? '<span>• Yopilgan: ' + escapeHtml(formatDateTimeFull(d.paidAt)) + '</span>' : '') +
                    '</div>' +
                '</div>' +
                '<div class="debt-item-actions">' +
                    '<span class="payment-status-badge ' + (isPaid ? 'paid' : (isPartial ? 'pending' : 'unpaid')) + '">' + label + '</span>' +
                    (isPaid ? '' : '<button type="button" class="btn-pay-debt" onclick="openPayDebtModal(\'' + escapeHtml(d.id || d._id) + '\')"><i class="fas fa-money-bill-wave"></i> To\'lash</button>') +
                '</div>' +
            '</div>';
        }).join('') + '</div>';
    }
    container.innerHTML = html;
    ProfileListTools.init(container);
}

// ============================================================
// TO'LOV MODALI (POST /api/teachers/:id/payments)
// ============================================================
function openPayDebtModal(debtId) {
    var debt = teacherDebtsList.find(function(d) { return String(d.id || d._id) === String(debtId); });
    if (!debt) { showGlassToast('Qarz topilmadi!', true); return; }
    var remaining = debtRemaining(debt);
    openTeacherPayModal({
        amount: remaining,
        max: remaining,
        min: debt.virtual ? remaining : 1,
        note: 'Qarz to\'lovi'
    });
}

function openTeacherPayModal(options) {
    if (!currentTeacher) return;
    options = options || {};
    var old = document.getElementById('payTeacherDebtModal');
    if (old) old.remove();

    var unpaidTotal = teacherDebtsList.filter(isOpenDebt).reduce(function(s, d) { return s + debtRemaining(d); }, 0);
    var amount = options.amount || unpaidTotal || Number(currentTeacher.paymentAmount || currentTeacher.salary || 0);
    var month = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 7);
    var methodOptions = Object.values(PAYMENT_METHODS).map(function(m) {
    return '<option value="' + m.id + '">' + m.name + '</option>';
}).join('');

    var backdrop = document.createElement('div');
    backdrop.id = 'payTeacherDebtModal';
    backdrop.className = 'profile-pay-backdrop';
    backdrop.innerHTML =
        '<div class="profile-pay-modal">' +
            '<h3 style="margin:0 0 14px;display:flex;align-items:center;gap:8px;"><i class="fas fa-money-bill-wave" style="color:#1ba34f;"></i> O\'qituvchiga to\'lov qilish</h3>' +
            '<form id="teacherPayForm">' +
                '<div class="profile-pay-field"><label>Summa (so\'m)</label>' +
                    '<input type="number" id="tpAmount" value="' + amount + '" min="' + (options.min || 1) + '"' + (options.max ? ' max="' + options.max + '"' : '') + ' step="any" required /></div>' +
                '<div class="profile-pay-field"><label>Oy</label><input type="month" id="tpMonth" value="' + month + '" required /></div>' +
                '<div class="profile-pay-field"><label>To\'lov usuli</label><select id="tpMethod">' + methodOptions + '</select></div>' +
                '<div class="profile-pay-field"><label>Izoh</label><input type="text" id="tpNote" value="' + escapeHtml(options.note || '') + '" placeholder="Izoh kiriting..." /></div>' +
                '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">' +
                    '<button type="button" class="btn-action btn-back" id="tpCancel">Bekor qilish</button>' +
                    '<button type="submit" class="btn-pay-now" id="tpSubmit"><i class="fas fa-check"></i> Saqlash</button>' +
                '</div>' +
            '</form>' +
        '</div>';
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', function(e) { if (e.target === backdrop) backdrop.remove(); });
    backdrop.querySelector('#tpCancel').addEventListener('click', function() { backdrop.remove(); });
    backdrop.querySelector('#teacherPayForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        var btn = backdrop.querySelector('#tpSubmit');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...';
        try {
            var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
            var baseUrl = window.__API_BASE_URL__ || API.baseURL;
            var response = await fetch(baseUrl + '/api/teachers/' + teacherId + '/payments', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: parseFloat(backdrop.querySelector('#tpAmount').value),
                    month: backdrop.querySelector('#tpMonth').value,
                    paymentMethod: backdrop.querySelector('#tpMethod').value,
                    note: backdrop.querySelector('#tpNote').value.trim()
                })
            });
            var res = await response.json();
            if (!res.success) throw new Error(res.message || 'Xatolik!');

            backdrop.remove();
            showGlassToast(res.warning || 'To\'lov saqlandi!', Boolean(res.warning));
            // Ro'yxatda darhol ko'rsatamiz, keyin serverdan yangilaymiz
            if (res.data) renderPayments([res.data].concat(teacherPaymentsData));
            await refreshTeacherFinancials();
        } catch (err) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check"></i> Saqlash';
            showGlassToast(err.message || 'Server xatosi!', true);
        }
    });
}

function startProfileCountdown() {
    if (typeof Utils === 'undefined' || typeof Utils.startCountdownLoop !== 'function') return;

    Utils.startCountdownLoop(async function() {
        if (!currentTeacher || (currentTeacher.status || 'active') !== 'active') return;
        var target = currentTeacher.nextPaymentDate || '';
        if (!target) return;
        var targetMs = new Date(target).getTime();
        if (isNaN(targetMs) || targetMs > Date.now()) return;
        if (lastAutoSyncedTarget === target || isFinancialRefreshing) return;

        lastAutoSyncedTarget = target;
        await refreshTeacherFinancials();
    });
}

async function refreshTeacherFinancials() {
    if (isFinancialRefreshing || !teacherId) return;
    isFinancialRefreshing = true;

    try {
        var teacherRes = await API.getTeacher(teacherId);

        if (teacherRes && teacherRes.success && teacherRes.data) {
            currentTeacher = teacherRes.data;
            addOverdueDebt(currentTeacher);
            renderTeacherDebts(currentTeacher.debts || []);
            renderDebtWarningBanner(currentTeacher);

            renderPayments(currentTeacher.salaryPayments || []);
            updateTeacherSalary(currentTeacher);
            startProfileCountdown();
        }
    } catch (e) {
        console.error('❌ Moliyaviy ma\'lumotlarni yangilash xatosi:', e);
    } finally {
        isFinancialRefreshing = false;
    }
}

// ============================================================
// DAVOMAT TARIXI
// ============================================================
function renderAttendance(attendances) {
    var container = document.getElementById('teacherAttendanceList');
    if (!container) return;

    var dateToCheck = attendanceFilterDate || getTodayDateTashkent();
    var dayName = getDayNameFromDateStr(dateToCheck);

    if (!teacherLessonsLoaded) { container.innerHTML = '<div class="empty-state"><p>Davomat yuklanmoqda...</p></div>'; return; }
    if (teacherLessonsError) { container.innerHTML = '<div class="empty-state"><p>Darslar yuklanmadi. Internetni tekshirib, qayta urining.</p><button type="button" onclick="loadTeacherLessons()" style="margin-top:10px;padding:8px 16px;background:var(--text-primary);color:var(--bg-primary);border:none;border-radius:8px;cursor:pointer;font-size:0.8rem;">Qayta urinish</button></div>'; return; }
    var dayLessons = teacherLessonsCache.filter(function(l) { return normalizeDayName(l.day) === dayName; });
    var isManuallyUnlocked = window._forceUnlockTeacher || false;

    if (dayLessons.length === 0 && !isManuallyUnlocked) {
        container.innerHTML = `
            <div style="text-align:center;padding:30px 20px;color:var(--text-muted); background: var(--bg-hover); border-radius: 12px; border: 1px dashed var(--border-color);">
                <div style="width:60px; height:60px; border-radius:50%; background:var(--bg-card); display:flex; align-items:center; justify-content:center; margin:0 auto 12px;">
                    <i class="fas fa-lock" style="font-size:1.8rem;opacity:0.6;"></i>
                </div>
                <p style="font-weight:600; margin-bottom:8px; font-size:0.95rem; color:var(--text-primary);">Davomat qulflangan</p>
                <p style="font-size:0.8rem; margin-bottom:16px;">${escapeHtml(formatDate(dateToCheck))} kuni dars yo'q (${escapeHtml(dayName)}).</p>
                <button onclick="window._forceUnlockTeacher = true; loadTeacherAttendance();" style="padding:8px 16px; background:var(--text-primary); color:var(--bg-primary); border:none; border-radius:8px; cursor:pointer; font-size:0.8rem; display:inline-flex; align-items:center; gap:6px;">
                    <i class="fas fa-unlock"></i> Qulfni ochish
                </button>
            </div>
        `;
        return;
    }

    var filtered = attendances || [];
    if (attendanceFilterDate) {
        filtered = filtered.filter(function(a) {
            return getAttendanceDateKey(a) === attendanceFilterDate;
        });
    }

    if (!filtered || filtered.length === 0) {
        var dDisplay = attendanceFilterDate ? formatDate(attendanceFilterDate) : 'Bugun';
        container.innerHTML = '<div class="empty-state"><p>' + escapeHtml(dDisplay) + ' kuni davomat mavjud emas</p></div>';
        return;
    }

    container.innerHTML = filtered.map(function(a) {
        var sClass = getStatusClass(a.attendance || a.status);
        var sLabel = formatStatus(a.attendance || a.status);
        var reasonHtml = a.reason ? '<span class="meta" style="color:#ff9500;font-weight:500;">' + escapeHtml(a.reason) + '</span>' : '';

        var isEdited = false;
        var createdVal = a.createdAt || a.createdat;
        var updatedVal = a.updatedAt || a.updatedat;
        if (updatedVal && createdVal) {
            if (new Date(updatedVal).getTime() - new Date(createdVal).getTime() > 2000) isEdited = true;
        }
        var editedText = isEdited ? ' <span style="font-size:0.65rem;color:#ff9500;background:rgba(255,149,0,0.1);padding:2px 6px;border-radius:6px;margin-left:6px;"><i class="fas fa-pen"></i> Tahrirlangan</span>' : '';

        return '<div class="history-item-slim">' +
            '<div class="left"><span class="name">' + (a.date ? escapeHtml(formatDate(getAttendanceDateKey(a))) : '-') + editedText + '</span>' + reasonHtml + '</div>' +
            '<div class="right"><span class="status status-badge ' + sClass + '">' + sLabel + '</span></div>' +
        '</div>';
    }).join('');
}

function setupAttendanceFilter() {
    var dateInput = document.getElementById('attendanceDateFilter');
    var filterBtn = document.getElementById('filterAttendanceBtn');
    var resetBtn = document.getElementById('resetAttendanceBtn');

    if (dateInput) {
        dateInput.addEventListener('click', function() {
            if (typeof this.showPicker === 'function') {
                try { this.showPicker(); } catch (e) {}
            }
        });
    }

    function applyDate(value) {
        if (!value) return;
        attendanceFilterDate = value;
        loadTeacherAttendance();
    }

    if (filterBtn) filterBtn.addEventListener('click', function() {
        if (dateInput) applyDate(dateInput.value);
    });
    if (dateInput) dateInput.addEventListener('change', function() {
        window._forceUnlockTeacher = false;
        applyDate(this.value);
    });
    if (resetBtn) resetBtn.addEventListener('click', function() {
        var today = getTodayDateTashkent();
        if (dateInput) dateInput.value = today;
        window._forceUnlockTeacher = false;
        applyDate(today);
    });
}

// ============================================================
// XARITA (MapLibre GL)
// ============================================================
function createPinElement() {
    var el = document.createElement('div');
    el.className = 'staff-pin';
    el.style.width = '44px';
    el.style.height = '54px';
    el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 54" width="44" height="54" style="display:block;filter: drop-shadow(0 4px 12px rgba(0,0,0,0.4));"><path d="M22 2 C12 2 4 10 4 20 C4 34 22 52 22 52 C22 52 40 34 40 20 C40 10 32 2 22 2 Z" fill="#000000" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/><circle cx="22" cy="20" r="7" fill="#ffffff" opacity="0.95"/></svg>';
    return el;
}

function createCircleGeoJSON(lat, lng, radiusMeters) {
    var points = 64;
    var R = 6371008.8;
    var d = radiusMeters / R;
    var latR = lat * Math.PI / 180;
    var lngR = lng * Math.PI / 180;
    var coords = [];

    for (var i = 0; i <= points; i++) {
        var brng = 2 * Math.PI * i / points;
        var lat2 = Math.asin(Math.sin(latR) * Math.cos(d) + Math.cos(latR) * Math.sin(d) * Math.cos(brng));
        var lng2 = lngR + Math.atan2(Math.sin(brng) * Math.sin(d) * Math.cos(latR), Math.cos(d) - Math.sin(latR) * Math.sin(lat2));
        coords.push([lng2 * 180 / Math.PI, lat2 * 180 / Math.PI]);
    }

    return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [coords] } };
}

function updateRadiusCircle(lat, lng, radius) {
    currentRadius = radius;
    if (!map || !mapReady) return;
    var src = map.getSource('radius-circle');
    if (src) src.setData(createCircleGeoJSON(lat, lng, radius));
}

function initMap(lat, lng, radius) {
    if (typeof lat !== 'number' || isNaN(lat)) lat = DEFAULT_CENTER[0];
    if (typeof lng !== 'number' || isNaN(lng)) lng = DEFAULT_CENTER[1];
    if (typeof radius !== 'number' || isNaN(radius)) radius = 100;

    if (map) { try { map.remove(); } catch (e) {} map = null; }
    mapReady = false;
    mapMarker = null;
    userLocationMarker = null;
    currentRadius = radius;
    currentMapType = 'standard';

    var mapEl = document.getElementById('teacherMap');
    if (!mapEl) return;
    if (typeof maplibregl === 'undefined') return;

    try {
        map = new maplibregl.Map({
            container: 'teacherMap',
            center: [lng, lat],
            zoom: 15,
            minZoom: 3,
            maxZoom: 22,
            pitch: 0,
            bearing: 0,
            dragRotate: false,
            pitchWithRotate: false,
            doubleClickZoom: true,
            attributionControl: { compact: true },
            style: {
                version: 8,
                sources: {
                    'osm': { type: 'raster', tiles: MAP_TILES.standard.tiles, tileSize: 256, maxzoom: MAP_TILES.standard.maxzoom, attribution: MAP_TILES.standard.attribution },
                    'satellite': { type: 'raster', tiles: MAP_TILES.satellite.tiles, tileSize: 256, maxzoom: MAP_TILES.satellite.maxzoom, attribution: MAP_TILES.satellite.attribution }
                },
                layers: [
                    { id: 'osm-layer', type: 'raster', source: 'osm', layout: { visibility: 'visible' } },
                    { id: 'satellite-layer', type: 'raster', source: 'satellite', layout: { visibility: 'none' } }
                ]
            }
        });

        map.touchZoomRotate.disableRotation();
        map.addControl(new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }), 'bottom-right');

        map.on('load', function() {
            mapReady = true;

            map.addSource('radius-circle', { type: 'geojson', data: createCircleGeoJSON(lat, lng, radius) });
            map.addLayer({ id: 'radius-fill', type: 'fill', source: 'radius-circle', paint: { 'fill-color': '#007aff', 'fill-opacity': 0.15 } });
            map.addLayer({ id: 'radius-line', type: 'line', source: 'radius-circle', paint: { 'line-color': '#007aff', 'line-width': 2, 'line-opacity': 0.8, 'line-dasharray': [2, 2] } });

            map.addSource('user-accuracy', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
            map.addLayer({ id: 'user-accuracy-fill', type: 'fill', source: 'user-accuracy', paint: { 'fill-color': '#007aff', 'fill-opacity': 0.1 } });
            map.addLayer({ id: 'user-accuracy-line', type: 'line', source: 'user-accuracy', paint: { 'line-color': '#007aff', 'line-width': 1 } });

            setTimeout(function() { try { map.resize(); } catch (e) {} }, 100);
        });

        mapMarker = new maplibregl.Marker({ element: createPinElement(), draggable: true, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(map);

        mapMarker.on('drag', function() {
            var p = mapMarker.getLngLat();
            updateMarkerPosition(p.lat, p.lng);
        });
        mapMarker.on('dragend', function() {
            var p = mapMarker.getLngLat();
            updateMarkerPosition(p.lat, p.lng);
        });

        map.on('click', function(e) {
            mapMarker.setLngLat([e.lngLat.lng, e.lngLat.lat]);
            updateMarkerPosition(e.lngLat.lat, e.lngLat.lng);
        });

        updateInputs(lat, lng, radius);
        setupMapTypeSwitcher();
        setupMapSearch();
        setupRadiusListener();

        setTimeout(function() { if (map) map.resize(); }, 300);
    } catch (error) {
        console.error('❌ Xarita xatosi:', error);
    }
}

function LocationControl() {}
LocationControl.prototype.onAdd = function() {
    var container = document.createElement('div');
    container.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.title = 'Joylashuvimni aniqlash';
    btn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
    btn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        detectUserLocation();
    });
    container.appendChild(btn);
    this._container = container;
    return container;
};
LocationControl.prototype.onRemove = function() {
    if (this._container && this._container.parentNode) this._container.parentNode.removeChild(this._container);
    this._container = null;
};

function detectUserLocation() {
    if (!navigator.geolocation || !map) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;

    navigator.geolocation.getCurrentPosition(
        function(position) {
            var uLat = position.coords.latitude;
            var uLng = position.coords.longitude;
            var acc = position.coords.accuracy;

            if (userLocationMarker) userLocationMarker.setLngLat([uLng, uLat]);
            else {
                var dot = document.createElement('div');
                dot.className = 'user-dot';
                userLocationMarker = new maplibregl.Marker({ element: dot }).setLngLat([uLng, uLat]).addTo(map);
            }

            if (mapReady) {
                var accSrc = map.getSource('user-accuracy');
                if (accSrc) accSrc.setData(createCircleGeoJSON(uLat, uLng, acc));
            }

            map.flyTo({ center: [uLng, uLat], zoom: 16 });

            setTimeout(function() {
                if (confirm('📍 Joylashuvingizni o\'qituvchi manzili sifatida belgilashni xohlaysizmi?')) {
                    mapMarker.setLngLat([uLng, uLat]);
                    updateMarkerPosition(uLat, uLng);
                }
            }, 800);
        },
        function(error) { console.error('❌ GPS xatosi:', error); },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
}

function updateMarkerPosition(lat, lng) {
    updateRadiusCircle(lat, lng, currentRadius);
    var latInput = document.getElementById('teacherLatitude');
    var lngInput = document.getElementById('teacherLongitude');
    if (latInput) latInput.value = lat.toFixed(6);
    if (lngInput) lngInput.value = lng.toFixed(6);
}

function updateInputs(lat, lng, radius) {
    var latInput = document.getElementById('teacherLatitude');
    var lngInput = document.getElementById('teacherLongitude');
    var radiusInput = document.getElementById('teacherRadius');
    if (latInput) latInput.value = parseFloat(lat).toFixed(6);
    if (lngInput) lngInput.value = parseFloat(lng).toFixed(6);
    if (radiusInput) radiusInput.value = radius;
}

function setupRadiusListener() {
    var rInput = document.getElementById('teacherRadius');
    if (!rInput) return;

    rInput.addEventListener('input', function() {
        var r = parseInt(this.value, 10) || 100;
        if (mapMarker) {
            var p = mapMarker.getLngLat();
            updateRadiusCircle(p.lat, p.lng, r);
        }
    });

    rInput.addEventListener('blur', function() {
        var r = parseInt(this.value, 10) || 100;
        if (r < 10) r = 10;
        if (r > 50000) r = 50000;
        this.value = r;
        if (mapMarker) {
            var p = mapMarker.getLngLat();
            updateRadiusCircle(p.lat, p.lng, r);
        }
        if (map) map.resize();
    });
}

function setupMapTypeSwitcher() {
    var sBtn = document.getElementById('mapTypeStandard');
    var satBtn = document.getElementById('mapTypeSatellite');
    if (sBtn) sBtn.addEventListener('click', function() { switchMapType('standard'); });
    if (satBtn) satBtn.addEventListener('click', function() { switchMapType('satellite'); });
}

function switchMapType(type) {
    if (!map) return;
    var sBtn = document.getElementById('mapTypeStandard');
    var satBtn = document.getElementById('mapTypeSatellite');
    if (sBtn && satBtn) {
        if (type === 'standard') { sBtn.classList.add('active'); satBtn.classList.remove('active'); }
        else { sBtn.classList.remove('active'); satBtn.classList.add('active'); }
    }

    function apply() {
        map.setLayoutProperty('osm-layer', 'visibility', type === 'standard' ? 'visible' : 'none');
        map.setLayoutProperty('satellite-layer', 'visibility', type === 'satellite' ? 'visible' : 'none');
    }

    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);

    currentMapType = type;
}

function setupMapSearch() {
    var sBtn = document.getElementById('mapSearchBtn');
    var sInput = document.getElementById('mapSearchInput');
    if (sBtn) sBtn.addEventListener('click', function(e) { e.preventDefault(); performSearch(); });
    if (sInput) {
        sInput.addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); performSearch(); } });
        sInput.addEventListener('input', function() {
            clearTimeout(searchDebounceTimer);
            var q = this.value.trim();
            if (q.length < 3) { hideSearchResults(); return; }
            searchDebounceTimer = setTimeout(performSearch, 600);
        });
    }
    document.addEventListener('click', function(e) {
        var results = document.getElementById('mapSearchResults');
        var wrapper = document.querySelector('.map-search-wrapper');
        if (results && wrapper && !wrapper.contains(e.target) && !results.contains(e.target)) hideSearchResults();
    });
}

function performSearch() {
    var sInput = document.getElementById('mapSearchInput');
    var sBtn = document.getElementById('mapSearchBtn');
    var rEl = document.getElementById('mapSearchResults');
    if (!sInput || !rEl) return;
    var q = sInput.value.trim();
    if (!q || q.length < 2) { showSearchMessage('Iltimos, kamida 2 ta belgi kiriting', 'empty'); return; }
    if (sBtn) { sBtn.disabled = true; sBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Qidirilmoqda...</span>'; }
    rEl.innerHTML = '<div class="map-search-loading"><i class="fas fa-spinner fa-spin"></i> Qidirilmoqda...</div>';
    rEl.classList.add('show');

    fetch('https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(q) + '&limit=5&accept-language=uz,ru,en')
        .then(function(r) { return r.json(); })
        .then(function(data) {
            if (!data || data.length === 0) { showSearchMessage('Hech narsa topilmadi.', 'empty'); return; }
            renderSearchResults(data);
        })
        .catch(function(error) { console.error('❌', error); showSearchMessage('Qidiruvda xatolik.', 'empty'); })
        .finally(function() {
            if (sBtn) { sBtn.disabled = false; sBtn.innerHTML = '<i class="fas fa-search"></i> <span>Qidirish</span>'; }
        });
}

function renderSearchResults(results) {
    var rEl = document.getElementById('mapSearchResults');
    if (!rEl) return;
    rEl.innerHTML = results.map(function(item) {
        var name = item.display_name.split(',')[0] || item.display_name;
        var detail = item.display_name.split(',').slice(1).join(',').trim();
        return '<div class="map-search-result-item" data-lat="' + item.lat + '" data-lng="' + item.lon + '" data-name="' + escapeHtml(name) + '"><i class="fas fa-map-marker-alt"></i><div class="result-info"><span class="result-name">' + escapeHtml(name) + '</span><span class="result-detail">' + escapeHtml(detail) + '</span></div></div>';
    }).join('');
    rEl.querySelectorAll('.map-search-result-item').forEach(function(item) {
        item.addEventListener('click', function() {
            goToLocation(parseFloat(this.dataset.lat), parseFloat(this.dataset.lng), this.dataset.name);
            hideSearchResults();
        });
    });
}

function goToLocation(lat, lng, name) {
    if (!map || !mapMarker) return;
    mapMarker.setLngLat([lng, lat]);
    updateMarkerPosition(lat, lng);
    map.flyTo({ center: [lng, lat], zoom: 16 });

    var popup = new maplibregl.Popup({ offset: 50, closeButton: true })
        .setLngLat([lng, lat])
        .setHTML('<strong>' + escapeHtml(name) + '</strong>')
        .addTo(map);
    setTimeout(function() { try { popup.remove(); } catch (e) {} }, 4000);
}

function showSearchMessage(message, type) {
    var rEl = document.getElementById('mapSearchResults');
    if (!rEl) return;
    rEl.innerHTML = '<div class="map-search-' + type + '">' + escapeHtml(message) + '</div>';
    rEl.classList.add('show');
}

function hideSearchResults() {
    var rEl = document.getElementById('mapSearchResults');
    if (rEl) rEl.classList.remove('show');
}

async function saveMapLocation() {
    var latInput = document.getElementById('teacherLatitude');
    var lngInput = document.getElementById('teacherLongitude');
    var rInput = document.getElementById('teacherRadius');
    var saveBtn = document.getElementById('saveMapBtn');
    var statusEl = document.getElementById('mapSaveStatus');
    if (!latInput || !lngInput || !rInput) return;
    var latitude = parseFloat(latInput.value), longitude = parseFloat(lngInput.value), radius = parseInt(rInput.value, 10) || 100;
    if (isNaN(latitude) || isNaN(longitude)) { showMapStatus('Xato!', 'error'); return; }
    if (saveBtn) { saveBtn.disabled = true; saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...'; }
    showMapStatus('Saqlanmoqda...', 'loading');
    try {
        var data = await API.updateTeacherLocation(teacherId, { latitude: latitude, longitude: longitude, radius: radius });
        if (data && data.success) {
            showMapStatus('Manzil saqlandi!', 'success');
            if (currentTeacher) currentTeacher.location = { latitude: latitude, longitude: longitude, radius: radius };
        } else {
            showMapStatus((data && data.message) || 'Xatolik!', 'error');
        }
    } catch (e) { showMapStatus('Tarmoq xatosi!', 'error'); }
    finally {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash'; }
        setTimeout(function() { if (statusEl) statusEl.style.display = 'none'; }, 3000);
    }
}

function showMapStatus(message, type) {
    var sEl = document.getElementById('mapSaveStatus');
    if (!sEl) return;
    sEl.textContent = message;
    sEl.className = 'map-save-status ' + type;
    sEl.style.display = 'inline-flex';
}

// ============================================================
// DOMContentLoaded
// ============================================================
document.addEventListener('DOMContentLoaded', async function() {
    var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }

    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }

    var user = Auth.getUser();
    if (user) {
        var nameEl = document.getElementById('userName');
        var initialEl = document.getElementById('userInitial');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';
        if (initialEl) initialEl.textContent = Auth.getUserInitial();
    }

    var params = new URLSearchParams(window.location.search);
    teacherId = (params.get('id') || '').trim();

    if (!teacherId) {
        showGlassToast('O\'qituvchi ID topilmadi!', true);
        setTimeout(function() { window.location.href = 'teachers.html'; }, 2000);
        return;
    }
    if (!isValidId(teacherId)) {
        showGlassToast('Noto\'g\'ri ID!', true);
        setTimeout(function() { window.location.href = 'teachers.html'; }, 2000);
        return;
    }

    var today = getTodayDateTashkent();
    var attDateInput = document.getElementById('attendanceDateFilter');
    if (attDateInput) { attDateInput.value = today; attendanceFilterDate = today; }

    showTeacherProfileSkeleton();

    await Promise.all([
        loadTeacherProfile(),
        loadTeacherLessons(),
        loadTeacherAttendance()
    ]);

    hideTeacherProfileSkeleton();

    if (pendingMapLocation) {
        var loc = pendingMapLocation;
        setTimeout(function() {
            initMap(loc.latitude || DEFAULT_CENTER[0], loc.longitude || DEFAULT_CENTER[1], loc.radius || 100);
        }, 60);
    }

    if (currentTeacher) {
        startProfileCountdown();
        showGlassToast('O\'qituvchi profili yuklandi');
    }

    setupListeners();
    updateDivider();
    setTimeout(updateDivider, 100);
    window.addEventListener('resize', updateDivider);

    setInterval(function() {
        if (teacherLessonsCache.length > 0) renderWeeklyTimetable(teacherLessonsCache);
    }, 30000);
});

function updateDivider() {
    var brand = document.querySelector('.sidebar-brand');
    var divider = document.getElementById('headerDivider');
    if (brand && divider) { var r = brand.getBoundingClientRect(); divider.style.top = r.bottom + 'px'; }
}

async function loadTeacherProfile() {
    try {
        var data = await API.getTeacher(teacherId);
        if (data.success && data.data) {
            currentTeacher = data.data;
            var studentCount = 0;
            if (currentTeacher.students && Array.isArray(currentTeacher.students)) {
                if (currentTeacher.students.length > 0 && typeof currentTeacher.students[0] === 'string') {
                    studentCount = currentTeacher.students.length;
                } else {
                    studentCount = currentTeacher.students.filter(function(s) {
                        var name = s && (s.fullName || s.fullname || s.name);
                        return name && String(name).trim() !== '';
                    }).length;
                }
            }
            if (currentTeacher.studentCount > 0) studentCount = currentTeacher.studentCount;
            currentTeacher.studentCount = studentCount;

            addOverdueDebt(currentTeacher);
            renderTeacherDebts(currentTeacher.debts || []);
            renderDebtWarningBanner(currentTeacher);
            renderProfile(currentTeacher);
            renderPayments(currentTeacher.salaryPayments || []);
            updateTeacherSalary(currentTeacher);
            await renderStudents(currentTeacher);

            pendingMapLocation = currentTeacher.location || {};
        } else {
            showGlassToast(data.message || 'O\'qituvchi topilmadi!', true);
            setTimeout(function() { window.location.href = 'teachers.html'; }, 2000);
        }
    } catch (e) {
        console.error('❌', e);
        showGlassToast('Tarmoq xatosi!', true);
    }
}

async function loadTeacherLessons() {
    teacherLessonsError = false;
    try {
        var lessonsData = await API.getTeacherLessons({ teacherId: teacherId });
        if (!lessonsData || !lessonsData.success) throw new Error('lessons load failed');
        var lessons = lessonsData.data || [];
        teacherLessonsCache = lessons;

        var today = new Date();
        var sd = new Date(today); sd.setDate(sd.getDate() - 60);
        var ed = new Date(today); ed.setDate(ed.getDate() + 30);

        var attList = [];
        try {
            var attData = await API.getAttendances({
                studentId: teacherId, type: 'teacher',
                dateFrom: sd.toISOString().split('T')[0],
                dateTo: ed.toISOString().split('T')[0]
            });
            attList = (attData && attData.success && attData.data) ? attData.data : [];
        } catch (attErr) { console.error('❌', attErr); }
        attendanceByDate = {};
        attList.forEach(function(att) {
            var ds = getAttendanceDateKey(att);
            if (!ds) return;
            if (!attendanceByDate[ds]) attendanceByDate[ds] = [];
            var dn = getDayNameFromDateStr(ds);
            var at = att.time ? timeToMinutes(att.time) : null;
            var dayLs = lessons.filter(function(l) { return normalizeDayName(l.day) === dn; });
            var matched = null;
            if (at !== null) {
                matched = dayLs.find(function(l) {
                    var s0 = timeToMinutes(l.startTime), e0 = timeToMinutes(l.endTime);
                    return s0 - 15 <= at && at < ((e0 < s0) ? e0 + 1440 : e0) + 15;
                }) || null;
            }
            if (!matched && dayLs.length === 1) matched = dayLs[0];

            attendanceByDate[ds].push({
                _id: att._id || att.id,
                date: ds,
                time: att.time || (matched ? matched.startTime : null),
                status: att.attendance || att.status || 'absent',
                attendance: att.attendance || att.status || 'absent',
                reason: att.reason || '',
                day: matched ? matched.day : dn,
                startTime: matched ? matched.startTime : null,
                endTime: matched ? matched.endTime : null,
                subject: matched ? matched.subject : null,
                createdAt: att.createdAt || att.createdat,
                updatedAt: att.updatedAt || att.updatedat
            });
        });

        teacherLessonsLoaded = true;
        renderWeeklyTimetable(lessons);
        if (typeof teacherAttendanceData !== 'undefined' && teacherAttendanceData) renderAttendance(teacherAttendanceData);
    } catch (e) { console.error('❌', e); teacherLessonsLoaded = true; teacherLessonsError = true; if (typeof teacherAttendanceData !== 'undefined' && teacherAttendanceData) renderAttendance(teacherAttendanceData); }
}

async function loadTeacherAttendance() {
    try {
        var base = attendanceFilterDate || getTodayDateTashkent();
        var m = base.match(/^(\d{4})-(\d{2})-(\d{2})/);
        var ed = m ? new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10))) : new Date();
        var sd = new Date(ed.getTime());
        sd.setUTCDate(sd.getUTCDate() - 10);
        ed.setUTCDate(ed.getUTCDate() + 10);

        var data = await API.getAttendances({
            studentId: teacherId, type: 'teacher',
            dateFrom: sd.toISOString().split('T')[0],
            dateTo: ed.toISOString().split('T')[0]
        });
        if (data.success) {
            teacherAttendanceData = data.data || [];
            renderAttendance(teacherAttendanceData);
        }
    } catch (e) { console.error('❌', e); }
}

function setupListeners() {
    var logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        var nb = logoutBtn.cloneNode(true); logoutBtn.parentNode.replaceChild(nb, logoutBtn);
        nb.addEventListener('click', async function() { if (await appConfirm('Chiqmoqchimisiz?')) Auth.logout(); });
    }
    var backBtn = document.getElementById('backButton');
    if (backBtn) backBtn.addEventListener('click', function(e) { e.preventDefault(); window.location.href = 'teachers.html'; });
    var saveBtn = document.getElementById('saveMapBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveMapLocation);

    var goDebtsBtn = document.getElementById('goToDebtsBtn');
    if (goDebtsBtn) {
        goDebtsBtn.addEventListener('click', function() {
            var debtsEl = document.getElementById('debtsSection');
            if (debtsEl) debtsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    setupAttendanceFilter();
}

// Sahifaga qaytilganda ma'lumotni yangilash (modal yopiq bo'lsa)
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && currentTeacher && !document.getElementById('payTeacherDebtModal')) refreshTeacherFinancials();
});

console.log('✅ teacher-profile.js yuklandi (To\'lov rejasi + Qarzlar + Taymer)');
