// ============================================================
// STUDENT PROFILE - HAFTALIK DARS JADVALI + TO'LOV REJASI + QARZLAR
// ⭐ Jonli sekundlik taymer, Qarz ogohlantirish banneri
// ⭐ "To'lovlar" tarixi va ostida "Qarzlar" + "To'lash" modali
// ⭐ Video va GIF avatarlarni qo'llab-quvvatlash
// ⭐ Davomatni guruh (groupId) bo'yicha to'g'ri aniqlash
// ============================================================

let studentId = null;
let currentStudent = null;
let studentAttendanceData = [];
let studentLessonsCache = [];
let attendanceByDate = {};
let groupsMap = {};
var isSilentRefreshing = false;
var studentCardLimitState = { payments: '10', debts: '10' };

function getStudentCardVisibleItems(items, cardType) {
    var list = Array.isArray(items) ? items : [];
    var limit = studentCardLimitState[cardType] || '10';
    return limit === 'all' ? list : list.slice(0, Math.max(1, Number(limit) || 10));
}

let lastExpireReload = 0;

// XARITA (MapLibre GL)
let map = null;
let mapReady = false;
let mapMarker = null;
let currentMapType = 'standard';
let searchDebounceTimer = null;
let userLocationMarker = null;
let currentRadius = 100;

window._forceUnlockStudent = false;
window._pendingMapInit = null;

const DAY_ORDER = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];

const DAY_SHORT = {
    'Dushanba': 'DUSH', 'Seshanba': 'SESH', 'Chorshanba': 'CHOR',
    'Payshanba': 'PAY', 'Juma': 'JUMA', 'Shanba': 'SHAN', 'Yakshanba': 'YAK'
};

const JS_DAY_TO_NAME = {
    0: 'Yakshanba', 1: 'Dushanba', 2: 'Seshanba', 3: 'Chorshanba',
    4: 'Payshanba', 5: 'Juma', 6: 'Shanba'
};

const LESSON_COLORS = ['color-1', 'color-2', 'color-3', 'color-4', 'color-5', 'color-6'];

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

// ============================================================
// SVG ICONLAR
// ============================================================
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
    return '<svg class="status-svg status-svg-live" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.2"/><circle cx="12" cy="12" r="5" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6" opacity="0.5"/></svg>';
}

function getSvgFuture() {
    return '<svg class="status-svg status-svg-future" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>';
}

function getSvgUnknown() {
    return '<svg class="status-svg status-svg-unknown" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3"/><path d="M12 7V12L15 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function getStatusBadgeSvg(statusColor) {
    if (statusColor === 'present') return getSvgPresent();
    if (statusColor === 'absent') return getSvgAbsent();
    if (statusColor === 'reason') return getSvgReason();
    if (statusColor === 'live') return getSvgLive();
    if (statusColor === 'future') return getSvgFuture();
    return getSvgUnknown();
}

// ============================================================
// BO'SH USTUN — 3D SVG O'RDAK
// ============================================================
function getEmptyColumnSvg() {
    var uid = 'd_' + Math.random().toString(36).substr(2, 9);
    var bodyPath = 'M7 46 C7 40 11 36 17 35 C25 36 31 38 38 37 C46 36 52 33 58 27 C61 33 60 42 54 49 C48 54 38 56 29 56 C16 56 7 53 7 46 Z';
    var wingPath = 'M33.5 43.5 C37.5 40 46 40.6 50.5 46 C47.5 51 40 52 35 49.2 C33 47.6 32.6 45.4 33.5 43.5 Z';
    var beakTop = 'M14.5 33 C9.5 30.6 4 31.6 3.4 35.2 C3 38.6 7.6 40.6 14 40.2 C17.2 40 18.8 36.6 18.2 34 Z';

    return (
        '<svg class="zzz-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.16)) drop-shadow(0 10px 16px rgba(0,0,0,0.16));">' +
        '<defs>' +
            '<radialGradient id="rdBody" cx="32%" cy="18%" r="95%"><stop offset="0%" stop-color="#FFE27A"/><stop offset="35%" stop-color="#FFC531"/><stop offset="75%" stop-color="#F5A00A"/><stop offset="100%" stop-color="#D97F00"/></radialGradient>' +
            '<radialGradient id="rdHead" cx="34%" cy="22%" r="85%"><stop offset="0%" stop-color="#FFE585"/><stop offset="40%" stop-color="#FFC531"/><stop offset="80%" stop-color="#F7A50C"/><stop offset="100%" stop-color="#DB8100"/></radialGradient>' +
            '<linearGradient id="rdWing" x1="10%" y1="0%" x2="90%" y2="100%"><stop offset="0%" stop-color="#FFD35A"/><stop offset="60%" stop-color="#F7A50C"/><stop offset="100%" stop-color="#E08A00"/></linearGradient>' +
            '<linearGradient id="rdBeak" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#FF7B4A"/><stop offset="45%" stop-color="#EE4A1D"/><stop offset="100%" stop-color="#C23210"/></linearGradient>' +
            '<linearGradient id="rdBeakLow" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#E4431A"/><stop offset="100%" stop-color="#A82A0B"/></linearGradient>' +
            '<radialGradient id="rdPillowTop" cx="38%" cy="30%" r="80%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="1"/><stop offset="55%" stop-color="#F0F0F5" stop-opacity="1"/><stop offset="100%" stop-color="#D2D2DA" stop-opacity="1"/></radialGradient>' +
            '<linearGradient id="rdPillowSide" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#BDBDC6" stop-opacity="1"/><stop offset="100%" stop-color="#8E8E98" stop-opacity="1"/></linearGradient>' +
            '<filter id="rdBlurS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.7"/></filter>' +
            '<filter id="rdBlurM" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>' +
            '<filter id="rdDrop" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.2"/><feOffset dx="0.6" dy="1.6" result="o"/><feComponentTransfer><feFuncA type="linear" slope="0.3"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
            '<clipPath id="rdBodyClip"><path d="' + bodyPath + '"/></clipPath>' +
            '<clipPath id="rdHeadClip"><ellipse cx="23" cy="29" rx="13" ry="12.6"/></clipPath>' +
        '</defs>' +
        '<g class="zzz-scene"><g class="zzz-pillow"><ellipse cx="31" cy="59" rx="27" ry="5" fill="url(#rdPillowSide)"/><ellipse cx="31" cy="57.4" rx="26.5" ry="4.8" fill="url(#rdPillowTop)"/><ellipse cx="22" cy="55.6" rx="12" ry="1.5" fill="#ffffff" opacity="0.4" filter="url(#rdBlurS)"/><ellipse cx="31" cy="57.4" rx="23" ry="3.8" stroke="#8E8E93" stroke-opacity="0.55" stroke-width="0.5" stroke-dasharray="1.6 1.4" fill="none"/><ellipse cx="31" cy="57.4" rx="26.5" ry="4.8" stroke="#000000" stroke-opacity="0.16" stroke-width="0.6" fill="none"/></g><ellipse class="zzz-shadow" cx="32" cy="56.4" rx="23" ry="2.4" fill="#000000" opacity="0.28" filter="url(#rdBlurS)"/><g class="zzz-duck" filter="url(#rdDrop)"><path d="' + bodyPath + '" fill="url(#rdBody)"/><g clip-path="url(#rdBodyClip)"><ellipse cx="31" cy="57" rx="26" ry="7" fill="#9A5200" opacity="0.5" filter="url(#rdBlurM)"/><ellipse cx="22" cy="54" rx="10" ry="1.6" fill="#FFFFFF" opacity="0.45" filter="url(#rdBlurS)"/><ellipse cx="25" cy="42" rx="12" ry="4" fill="#B96A00" opacity="0.4" filter="url(#rdBlurM)"/><ellipse cx="45" cy="37.6" rx="8" ry="2.2" transform="rotate(-18 45 37.6)" fill="#ffffff" opacity="0.55" filter="url(#rdBlurS)"/><ellipse cx="58" cy="43" rx="2.2" ry="9" fill="#FFE59A" opacity="0.5" filter="url(#rdBlurS)"/><g transform="translate(0.8 1.8)"><path d="' + wingPath + '" fill="#8A4A00" opacity="0.45" filter="url(#rdBlurS)"/></g></g><path d="' + bodyPath + '" stroke="#B86A00" stroke-opacity="0.45" stroke-width="0.6" fill="none"/><path class="zzz-wing" d="' + wingPath + '" fill="url(#rdWing)" stroke="#B86A00" stroke-opacity="0.6" stroke-width="0.6" stroke-linejoin="round"/><path d="M35 43.4 C38.6 41.4 44 41.8 47.6 44.4" stroke="#FFF0B0" stroke-width="0.9" stroke-linecap="round" opacity="0.75" fill="none" filter="url(#rdBlurS)"/><path d="M38.6 45.6 Q42.6 44.8 46 46.4 M37.6 47.8 Q41.4 47.2 44.2 48.4" stroke="#B86A00" stroke-width="0.5" stroke-linecap="round" opacity="0.55" fill="none"/><ellipse class="zzz-head" cx="23" cy="29" rx="13" ry="12.6" fill="url(#rdHead)"/><g clip-path="url(#rdHeadClip)"><ellipse cx="31" cy="37" rx="9" ry="6" fill="#B96A00" opacity="0.4" filter="url(#rdBlurM)"/><ellipse cx="16" cy="19.4" rx="6" ry="3" transform="rotate(-32 16 19.4)" fill="#ffffff" opacity="0.65" filter="url(#rdBlurS)"/><ellipse cx="14.6" cy="19.8" rx="1.8" ry="1" transform="rotate(-32 14.6 19.8)" fill="#ffffff" opacity="0.9"/><ellipse cx="35" cy="28" rx="2" ry="8" fill="#FFE59A" opacity="0.4" filter="url(#rdBlurS)"/></g><ellipse cx="23" cy="29" rx="13" ry="12.6" stroke="#B86A00" stroke-opacity="0.45" stroke-width="0.6" fill="none"/><path d="M4.4 36 C6.6 40.4 11 42.6 16 41.4 C17.6 41 18.4 39.2 18.2 37.2 C13.6 38.6 8 38.2 4.4 36 Z" fill="url(#rdBeakLow)" stroke="#8F2208" stroke-opacity="0.5" stroke-width="0.5" stroke-linejoin="round"/><path class="zzz-beak" d="' + beakTop + '" fill="url(#rdBeak)" stroke="#9A2A0A" stroke-opacity="0.55" stroke-width="0.6" stroke-linejoin="round"/><path d="M4 36.4 Q10 38.4 18 36.4" stroke="#7A1C05" stroke-width="0.6" stroke-linecap="round" opacity="0.75" fill="none"/><ellipse cx="9.6" cy="32.8" rx="4.4" ry="1.1" transform="rotate(-8 9.6 32.8)" fill="#ffffff" opacity="0.6" filter="url(#rdBlurS)"/><ellipse cx="13" cy="39.4" rx="3.2" ry="0.8" fill="#FF9A70" opacity="0.4" filter="url(#rdBlurS)"/><path d="M14.4 26.4 Q17.6 29.8 21.2 26.4 Q17.8 28 14.4 26.4 Z" fill="#B96A00" opacity="0.35"/><path class="zzz-eye" d="M14.2 26.2 Q17.6 30 21.4 26.2" stroke="#2a1a05" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M21.4 26.2 L23 25 M20 27.6 L21.4 28.8 M15.4 27.8 L14.2 29" stroke="#2a1a05" stroke-width="0.6" stroke-linecap="round" fill="none"/><path d="M13.6 23.8 Q17.4 22 21.8 23.6" stroke="#B86A00" stroke-width="0.6" stroke-linecap="round" fill="none" opacity="0.6"/></g></g>' +
        '<g class="zzz-letter z1"><text x="34.8" y="19.8" font-size="10" font-weight="900" font-family="Arial Black, Arial, sans-serif" fill="#000000" opacity="0.16">Z</text><text x="33.5" y="18.5" font-size="10" font-weight="900" font-family="Arial Black, Arial, sans-serif" style="fill:var(--text-primary)">Z</text></g>' +
        '<g class="zzz-letter z2"><text x="39.8" y="13.8" font-size="12" font-weight="900" font-family="Arial Black, Arial, sans-serif" fill="#000000" opacity="0.16">Z</text><text x="38.5" y="12.5" font-size="12" font-weight="900" font-family="Arial Black, Arial, sans-serif" style="fill:var(--text-primary)">Z</text></g>' +
        '<g class="zzz-letter z3"><text x="46.8" y="9.0" font-size="14" font-weight="900" font-family="Arial Black, Arial, sans-serif" fill="#000000" opacity="0.16">Z</text><text x="45.5" y="7.7" font-size="14" font-weight="900" font-family="Arial Black, Arial, sans-serif" style="fill:var(--text-primary)">Z</text></g>' +
        '</svg>'
    ).replace(/(["#])rd([A-Za-z]+)/g, '$1' + uid + '_$2');
}

// ============================================================
// YORDAMCHI FUNKSIYALAR
// ============================================================
function getInitials(name) {
    if (!name) return 'A';
    var parts = String(name).trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name)[0].toUpperCase();
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    var parts = String(timeStr).split(':');
    if (parts.length === 2) return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    return 0;
}

function formatMoney(amount) {
    if (!amount && amount !== 0) return "0 so'm";
    var num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return "0 so'm";
    return Math.round(num).toLocaleString('uz-UZ') + " so'm";
}

function formatDate(date) {
    if (!date) return '-';
    var raw = String(date).trim();
    var d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + 'T12:00:00+05:00') : new Date(raw);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent', year: 'numeric', month: 'long', day: 'numeric' });
}

function formatDateTimeTashkent(date) {
    if (!date) return '-';
    var d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString('uz-UZ', {
        timeZone: 'Asia/Tashkent',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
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

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getTodayNameTashkent() {
    var now = new Date();
    var utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    var tashkentMinutes = utcMinutes + 5 * 60;
    var daysOffset = Math.floor(tashkentMinutes / 1440);
    var jsDay = (now.getUTCDay() + daysOffset) % 7;
    return JS_DAY_TO_NAME[jsDay];
}

function getTodayDateTashkent() {
    var now = new Date();
    var utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    var tashkentMinutes = utcMinutes + 5 * 60;
    var daysOffset = Math.floor(tashkentMinutes / 1440);
    var d = new Date(now);
    d.setUTCDate(d.getUTCDate() + daysOffset);
    return d.toISOString().split('T')[0];
}

function getTashkentDayNameFromDateStr(dateStr) {
    if (!dateStr) return getTodayNameTashkent();
    var d = new Date(String(dateStr).slice(0, 10) + 'T12:00:00+05:00');
    if (isNaN(d.getTime())) return getTodayNameTashkent();
    var tashkent = new Date(d.getTime() + 5 * 60 * 60 * 1000);
    return JS_DAY_TO_NAME[tashkent.getUTCDay()];
}

function getNowMinutes() {
    var now = new Date();
    var utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    return utcMinutes + 5 * 60;
}

// ============================================================
// ⭐ SKELETON LOADING
// ============================================================
function injectStudentProfileSkeletonStyles() {
    if (document.getElementById('studentProfileSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'studentProfileSkeletonStyles';
    style.textContent = `
        #profileContainer.is-loading-skeleton > :not(#studentProfileSkeleton) {
            display: none !important;
        }
        .skeleton-box {
            background: var(--bg-hover, #2c2c2e);
            border-radius: 8px;
            position: relative;
            overflow: hidden;
        }
        [data-theme="light"] .skeleton-box {
            background: #e4e4e7;
        }
        .skeleton-box::after {
            content: "";
            position: absolute;
            top: 0; right: 0; bottom: 0; left: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent);
            transform: translateX(-100%);
            animation: shimmerStudentProfile 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent);
        }
        @keyframes shimmerStudentProfile {
            100% { transform: translateX(100%); }
        }
        @keyframes fadeInStudentProfileSkeleton {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .skeleton-line {
            height: 14px;
            border-radius: 6px;
            margin-bottom: 10px;
        }
        .skeleton-circle {
            border-radius: 50%;
        }
        .skeleton-profile-header {
            display: flex;
            gap: 24px;
            align-items: center;
            padding: 28px 32px;
            background: var(--bg-card);
            border-radius: 12px;
            border: 1px solid var(--border-color);
            margin-bottom: 20px;
            box-sizing: border-box;
        }
        .skeleton-profile-badges {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-top: 16px;
        }
        .skeleton-section {
            background: var(--bg-card);
            border-radius: 12px;
            padding: 20px 24px;
            border: 1px solid var(--border-color);
            margin-bottom: 20px;
            box-sizing: border-box;
        }
        .skeleton-stats-3 {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            padding: 20px 24px;
        }
        .skeleton-payment-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }
        .skeleton-timetable-scroll {
            overflow-x: auto;
        }
        .skeleton-timetable-grid {
            display: grid;
            grid-template-columns: repeat(7, minmax(140px, 1fr));
            gap: 12px;
        }
        .skeleton-input {
            height: 50px;
            border-radius: 10px;
        }
        @media (max-width: 768px) {
            .skeleton-profile-header {
                flex-direction: column;
                text-align: center;
                padding: 20px 16px;
                gap: 16px;
            }
            .skeleton-profile-header .skeleton-line {
                margin-left: auto;
                margin-right: auto;
            }
            .skeleton-profile-badges {
                justify-content: center;
            }
            .skeleton-section {
                padding: 16px;
            }
            .skeleton-stats-3 {
                grid-template-columns: 1fr;
                gap: 10px;
                padding: 16px;
            }
            .skeleton-payment-grid {
                grid-template-columns: 1fr;
            }
        }
    `;
    document.head.appendChild(style);
}

function showStudentProfileSkeleton() {
    injectStudentProfileSkeletonStyles();

    const container = document.getElementById('profileContainer');
    if (!container) return;

    container.classList.add('is-loading-skeleton');

    if (document.getElementById('studentProfileSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'studentProfileSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInStudentProfileSkeleton 0.3s ease;';

    const headerHtml = `
        <div class="skeleton-profile-header">
            <div class="skeleton-box skeleton-circle" style="width: 90px; height: 90px; flex-shrink: 0;"></div>
            <div style="flex: 1; width: 100%; min-width: 0;">
                <div class="skeleton-box skeleton-line" style="width: 45%; min-width: 160px; height: 24px; margin-bottom: 12px;"></div>
                <div class="skeleton-box skeleton-line" style="width: 35%; min-width: 130px;"></div>
                <div class="skeleton-profile-badges">
                    <div class="skeleton-box skeleton-line" style="width: 70px; height: 22px; border-radius: 10px; margin: 0;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 80px; height: 22px; border-radius: 10px; margin: 0;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 90px; height: 22px; border-radius: 10px; margin: 0;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 100px; height: 22px; border-radius: 10px; margin: 0;"></div>
                </div>
            </div>
        </div>
    `;

    const statsHtml = `
        <div class="skeleton-section skeleton-stats-3">
            <div class="skeleton-box skeleton-input" style="height: 70px;"></div>
            <div class="skeleton-box skeleton-input" style="height: 70px;"></div>
            <div class="skeleton-box skeleton-input" style="height: 70px;"></div>
        </div>
    `;

    const paymentHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 30%; min-width: 140px; margin-bottom: 16px;"></div>
            <div class="skeleton-payment-grid">
                <div class="skeleton-box skeleton-input" style="height: 60px;"></div>
                <div class="skeleton-box skeleton-input" style="height: 60px;"></div>
                <div class="skeleton-box skeleton-input" style="height: 60px;"></div>
                <div class="skeleton-box skeleton-input" style="height: 60px;"></div>
                <div class="skeleton-box skeleton-input" style="height: 60px; grid-column: 1 / -1;"></div>
            </div>
        </div>
    `;

    const timetableHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 30%; min-width: 160px; margin-bottom: 16px;"></div>
            <div class="skeleton-timetable-scroll">
                <div class="skeleton-timetable-grid">
                    ${Array(7).fill(0).map(() => `<div class="skeleton-box" style="height: 320px; border-radius: 12px;"></div>`).join('')}
                </div>
            </div>
        </div>
    `;

    const attendanceHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 30%; min-width: 120px; margin-bottom: 16px;"></div>
            <div class="skeleton-box skeleton-input" style="height: 120px;"></div>
        </div>
    `;

    const mapHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 30%; min-width: 150px; margin-bottom: 16px;"></div>
            <div class="skeleton-box" style="height: 400px; border-radius: 12px;"></div>
        </div>
    `;

    const bottomHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 28%; min-width: 130px; margin-bottom: 14px;"></div>
            <div class="skeleton-box skeleton-input" style="height: 90px; margin-bottom: 10px;"></div>
            <div class="skeleton-box skeleton-input" style="height: 90px;"></div>
        </div>
    `;

    skeleton.innerHTML = headerHtml + statsHtml + paymentHtml + timetableHtml + attendanceHtml + mapHtml + bottomHtml;
    container.insertBefore(skeleton, container.firstChild);
}

function hideStudentProfileSkeleton() {
    const skeleton = document.getElementById('studentProfileSkeleton');
    if (skeleton) skeleton.remove();

    const container = document.getElementById('profileContainer');
    if (container) container.classList.remove('is-loading-skeleton');

    if (window._pendingMapInit) {
        const p = window._pendingMapInit;
        window._pendingMapInit = null;
        setTimeout(function() {
            initMap(p.lat, p.lng, p.radius);
        }, 100);
    } else if (map) {
        setTimeout(function() {
            try { map.resize(); } catch (e) {}
        }, 200);
    }
}

// ============================================================
// ⭐ GLASSMORPHISM TOAST VA XABARLAR
// ============================================================
function showGlassToast(message, isError) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100002;
        padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.82)' : 'rgba(255, 255, 255, 0.88)'};
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isError ? 'rgba(255, 59, 48, 0.45)' : (isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)')};
        border-radius: 30px;
        box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.18);
        color: var(--text-primary);
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px;
        opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;

    toast.innerHTML = `
        <i class="fas ${isError ? 'fa-exclamation-circle' : 'fa-check-circle'}" style="color: ${isError ? '#ff3b30' : '#34c759'}; font-size: 1.2rem;"></i>
        <span>${escapeHtml(message)}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    }, 50);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// ============================================================
// DARS HOLATINI ANIQLASH
// ============================================================
function getLessonStatusForDate(lesson, dateStr) {
    var dayName = getTashkentDayNameFromDateStr(dateStr);
    if (lesson.day !== dayName) return null;

    var startMin = timeToMinutes(lesson.startTime);
    var attendance = null;
    if (attendanceByDate[dateStr]) {
        attendance = attendanceByDate[dateStr].find(function(a) {
            if (lesson.groupId && a.groupId && String(lesson.groupId) === String(a.groupId)) return true;
            var attTime = a.time ? timeToMinutes(a.time) : null;
            if (attTime !== null && Math.abs(attTime - startMin) <= 10) return true;
            return false;
        });
    }

    var todayStr = getTodayDateTashkent();
    var isToday = dateStr === todayStr;
    var isFuture = dateStr > todayStr;

    if (isFuture) return { color: 'future', label: 'Kutilayotgan' };

    if (isToday) {
        var nowMin = getNowMinutes();
        if (nowMin < startMin) return { color: 'future', label: 'Kutilayotgan' };
        if (nowMin >= startMin && nowMin < timeToMinutes(lesson.endTime)) return { color: 'live', label: 'HOZIR' };
    }

    if (attendance) {
        var attStatus = attendance.status || attendance.attendance;
        if (attStatus === 'present') return { color: 'present', label: 'Qatnashgan', attendance: attendance };
        if (attStatus === 'absent') return { color: 'absent', label: 'Qatnashmagan', attendance: attendance };
        if (attStatus === 'absent_reason') return { color: 'reason', label: 'Sababli', attendance: attendance };
    }

    return { color: 'unknown', label: 'Belgilanmagan' };
}

// ============================================================
// HAFTALIK DARS JADVALI
// ============================================================
function renderWeeklyTimetable(lessons) {
    studentLessonsCache = Array.isArray(lessons) ? lessons.slice() : [];
    var container = document.getElementById('weeklyTimetable');
    var wrapper = document.getElementById('timetableWrapper');
    var emptyEl = document.getElementById('timetableEmpty');
    var statsEl = document.getElementById('timetableStats');

    if (!container || !wrapper) return;

    var todayName = getTodayNameTashkent();
    var totalLessons = studentLessonsCache.length;
    var totalMinutes = studentLessonsCache.reduce(function(sum, l) {
        return sum + Math.max(0, timeToMinutes(l.endTime) - timeToMinutes(l.startTime));
    }, 0);

    if (statsEl) {
        var h = Math.floor(totalMinutes / 60);
        var m = totalMinutes % 60;
        statsEl.textContent = '(' + totalLessons + ' ta dars, ' + h + ':' + String(m).padStart(2, '0') + ' soat)';
    }

    if (totalLessons === 0) {
        container.innerHTML = '';
        wrapper.style.display = 'none';
        if (emptyEl) emptyEl.style.display = 'block';
        return;
    }

    wrapper.style.display = 'block';
    if (emptyEl) emptyEl.style.display = 'none';

    container.style.display = 'grid';
    container.style.gridTemplateColumns = 'repeat(7, minmax(190px, 1fr))';
    container.style.gap = '14px';

    var html = '';

    DAY_ORDER.forEach(function(day) {
        var isToday = day === todayName;
        var dayLessons = studentLessonsCache.filter(function(l) { return l.day === day; });
        dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });

        html += '<div class="timetable-column ' + (isToday ? 'today-column' : '') + '">';
        html += '<div class="timetable-column-header ' + (isToday ? 'today' : '') + '">' + (DAY_SHORT[day] || day) + '</div>';
        html += '<div class="timetable-column-body">';

        if (dayLessons.length === 0) {
            html += '<div class="timetable-column-empty">' + getEmptyColumnSvg() + '<span class="zzz-text">Dars yo\'q</span></div>';
        } else {
            dayLessons.forEach(function(lesson, idx) {
                var status = getLessonStatusForDate(lesson, getTodayDateTashkent());
                var colorClass = getLessonColor(lesson.subject);
                var statusClass = status ? status.color : 'unknown';
                var statusBadge = getStatusBadgeSvg(statusClass);
                var teacherLabel = lesson.teacherName || (currentStudent && currentStudent.teacherName) || '';

                html += '<div class="timetable-lesson ' + colorClass + ' status-' + statusClass + '" data-day="' + escapeHtml(day) + '" data-index="' + idx + '">';
                html += '<div class="lesson-header-row">';
                html += '<div class="lesson-subject">' + escapeHtml(lesson.subject || 'Fan') + (lesson.group ? ' - ' + escapeHtml(lesson.group) : '') + '</div>';
                html += '<span class="lesson-status-badge ' + statusClass + '">' + statusBadge + '</span>';
                html += '</div>';
                html += '<div class="lesson-time">' + escapeHtml(lesson.startTime || '') + '—' + escapeHtml(lesson.endTime || '') + '</div>';
                if (teacherLabel) html += '<div class="lesson-extra-text">' + escapeHtml(teacherLabel) + '</div>';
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
            var dayLessons = studentLessonsCache.filter(function(l) { return l.day === day; });
            dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });
            var lesson = dayLessons[idx];
            if (lesson) showLessonDetail(lesson, getLessonStatusForDate(lesson, getTodayDateTashkent()));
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

    var statusLabel = status ? status.label : "Noma'lum";
    var attendance = status ? status.attendance : null;
    var attendanceText = 'Hali belgilanmagan';
    var groupName = lesson.group || (attendance ? attendance.groupName : '');
    var isEdited = false;

    if (attendance) {
        var attStatus = attendance.status || attendance.attendance;
        if (attStatus === 'present') attendanceText = 'Qatnashgan';
        else if (attStatus === 'absent') attendanceText = 'Qatnashmagan';
        else if (attStatus === 'absent_reason') attendanceText = 'Sababli: ' + (attendance.reason || '');

        if (attendance.updatedAt && attendance.createdAt) {
            if (new Date(attendance.updatedAt).getTime() - new Date(attendance.createdAt).getTime() > 2000) isEdited = true;
        }
    }

    var modal = document.createElement('div');
    modal.className = 'timetable-lesson-modal';
    modal.innerHTML =
        '<div class="timetable-lesson-modal-content">' +
            '<div class="timetable-lesson-modal-header">' +
                '<h3>' + escapeHtml(lesson.subject || 'Fan') + (isEdited ? ' <span style="font-size:0.65rem;color:var(--color-warning);background:rgba(255,149,0,0.1);padding:2px 8px;border-radius:10px;">Tahrirlangan</span>' : '') + '</h3>' +
                '<button class="timetable-lesson-modal-close" type="button">×</button>' +
            '</div>' +
            '<div class="timetable-lesson-modal-body">' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Holat</span><span class="detail-value" style="color: ' + (status ? 'var(--color-' + (status.color === 'present' ? 'success' : status.color === 'absent' ? 'danger' : 'warning') + ')' : 'inherit') + ';">' + escapeHtml(statusLabel) + '</span></div></div>' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Davomat</span><span class="detail-value">' + escapeHtml(attendanceText) + '</span></div></div>' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Kun</span><span class="detail-value">' + escapeHtml(lesson.day || '-') + '</span></div></div>' +
                '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Vaqt</span><span class="detail-value">' + escapeHtml(lesson.startTime || '-') + ' — ' + escapeHtml(lesson.endTime || '-') + '</span></div></div>' +
                (groupName ? '<div class="lesson-detail-row"><div class="detail-content"><span class="detail-label">Guruh</span><span class="detail-value">' + escapeHtml(groupName) + '</span></div></div>' : '') +
            '</div>' +
        '</div>';

    document.body.appendChild(modal);
    modal.querySelector('.timetable-lesson-modal-close').onclick = function() { modal.remove(); };
    modal.onclick = function(e) { if (e.target === modal) modal.remove(); };
}

// ============================================================
// PROFIL + REJA + TO'LOVLAR + QARZLARNI RENDER QILISH
// ============================================================
// ⭐ Taymer tugagan, lekin qarz yozuvi yo'q bo'lsa: ekranda virtual qarz
function addOverdueDebt(student) {
    var due = student.nextPaymentDate || student.nextpaymentdate;
    var amount = Number(student.paymentAmount || student.paymentamount || student.monthlyPayment || student.monthlypayment || 0) || 0;
    var debts = Array.isArray(student.debts) ? student.debts : [];
    if ((student.status || 'active') !== 'active' || amount <= 0 || !(Date.parse(due || '') <= Date.now())) return;
    var hasOpen = debts.some(function(d) {
        return d.status !== 'paid' && Number(d.remainingAmount ?? (d.amount - (d.paidAmount || 0))) > 0;
    });
    if (hasOpen) return;

    student.debts = [{
        id: 'overdue',
        virtual: true,
        amount: amount,
        remainingAmount: amount,
        paidAmount: 0,
        status: 'unpaid',
        dueDate: due,
        paymentType: student.paymentType || student.paymenttype
    }].concat(debts);
    student.unpaidDebtCount = 1;
    student.unpaidDebtAmount = amount;
}

function renderProfile(student) {
    addOverdueDebt(student);
    function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = (value !== undefined && value !== null && value !== '') ? value : '-';
    }

    var fullName = student.fullName || student.fullname || '-';
    var sId = student._id || student.id || studentId;
    var sStatus = student.status || 'active';

    var avatarEl = document.getElementById('studentAvatar');
    if (avatarEl) {
        if (student.avatar) {
            var safeAvatarUrl = escapeHtml(student.avatar);
            if (student.avatar.match(/\.(mp4|webm)(\?|#|$)/i)) {
                avatarEl.innerHTML = '<video src="' + safeAvatarUrl + '" autoplay loop muted playsinline class="profile-avatar-img" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"></video>';
            } else {
                avatarEl.innerHTML = '<img src="' + safeAvatarUrl + '" class="profile-avatar-img" onerror="this.style.display=\'none\'; this.parentElement.textContent=\'' + escapeHtml(getInitials(fullName)) + '\';" />';
            }
        } else {
            avatarEl.textContent = getInitials(fullName);
        }

        avatarEl.style.cssText = 'position:relative;overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:2.2rem;font-weight:700;background:' + (student.avatar ? 'transparent' : 'var(--text-primary)') + ';color:' + (student.avatar ? 'inherit' : 'var(--bg-primary)') + ';';

        if (!avatarEl.querySelector('.avatar-upload-overlay')) {
            var o = document.createElement('div');
            o.className = 'avatar-upload-overlay';
            o.innerHTML = '<i class="fas fa-camera"></i><span>Rasm</span>';
            avatarEl.appendChild(o);
        }
        avatarEl.onclick = function() {
            if (typeof AvatarUpload !== 'undefined') AvatarUpload.open('student', sId, student.avatar);
        };
    }

    setText('studentFullName', fullName);
    setText('studentEmail', student.email);
    setText('studentPhone', student.phone);
    setText('studentProfileName', fullName);

    var statusEl = document.getElementById('studentStatus');
    if (statusEl) {
        if (sStatus === 'active') statusEl.innerHTML = '<i class="fas fa-circle" style="color:#34c759;"></i> Faol';
        else if (sStatus === 'frozen') statusEl.innerHTML = '<i class="fas fa-snowflake" style="color:#38bdf8;"></i> Muzlatilgan';
        else if (sStatus === 'blocked') statusEl.innerHTML = '<i class="fas fa-circle" style="color:#ff3b30;"></i> Bloklangan';
        else statusEl.innerHTML = '<i class="fas fa-circle" style="color:#8e8e93;"></i> Faol emas';
    }

    var groupEl = document.getElementById('studentGroup');
    if (groupEl) groupEl.innerHTML = '<i class="fas fa-users"></i> ' + escapeHtml(student.group || 'A');
    var xpEl = document.getElementById('studentXP');
    if (xpEl) xpEl.innerHTML = '<i class="fas fa-star"></i> ' + escapeHtml(student.totalXP || 0) + ' XP';
    var ageEl = document.getElementById('studentAge');
    if (ageEl) ageEl.innerHTML = '<i class="fas fa-calendar"></i> ' + escapeHtml(calculateAge(student.birthDate || student.birthdate)) + ' yosh';
    var teacherEl = document.getElementById('studentTeacher');
    if (teacherEl) teacherEl.innerHTML = '<i class="fas fa-chalkboard-teacher"></i> ' + escapeHtml(student.teacherName || '-');

    setText('statXP', student.totalXP || 0);
    setText('statAge', calculateAge(student.birthDate || student.birthdate));
    setText('statStatus', sStatus === 'active' ? 'Faol' : (sStatus === 'frozen' ? 'Muzlatilgan' : (sStatus === 'blocked' ? 'Bloklangan' : 'Faol emas')));

    // To'lov rejasi va jonli taymer
    var pType = student.paymentType || student.paymenttype || 'monthly_end';
    var pAmount = Number(student.paymentAmount ?? student.paymentamount ?? student.monthlyPayment ?? student.monthlypayment ?? 0) || 0;
    var pStart = student.paymentStartDate || student.paymentstartdate || student.createdAt || student.createdat || null;
    var nextDue = student.nextPaymentDate || student.nextpaymentdate || null;

    var typeLabel = (typeof Utils !== 'undefined' && typeof Utils.formatPaymentTypeLabel === 'function')
        ? Utils.formatPaymentTypeLabel(pType, 'student')
        : (pType === 'daily' ? "Kunlik to'laydi" : (pType === 'monthly_advance' ? 'Oylik (oldindan / oy boshida)' : 'Oylik (oy oxirida)'));

    setText('studentScheduleSubText', '(' + typeLabel + ')');
    setText('studentPaymentTypeDisplay', typeLabel);
    setText('studentPlanAmountDisplay', formatMoney(pAmount) + (pType === 'daily' ? ' / kun' : ' / oy'));
    setText('studentPaymentStartDisplay', pStart ? formatDateTimeTashkent(pStart) : '-');

    var countdownEl = document.getElementById('studentNextCountdown');
    if (countdownEl) {
        countdownEl.setAttribute('data-countdown-target', (sStatus === 'active' && nextDue) ? String(nextDue) : '');
        countdownEl.setAttribute('data-countdown-status', sStatus);
        countdownEl.setAttribute('data-countdown-mode', 'full');
    }

    var totalPaid = Number(student.totalPaid || 0) || 0;
    var unpaidAmount = Number(student.unpaidDebtAmount || 0) || 0;
    var remaining = unpaidAmount > 0 ? unpaidAmount : Math.max(0, pAmount - totalPaid);

    setText('studentPlanSalaryLabel', pType === 'daily' ? "Kunlik to'lov" : "Oylik to'lov");
    setText('studentMonthlyPaymentDisplay', formatMoney(pAmount));
    setText('studentTotalPaidDisplay', formatMoney(totalPaid));
    setText('studentRemainingLabel', unpaidAmount > 0 ? "To'lanmagan qarz" : "Qolgan qarz");
    setText('studentRemainingDisplay', formatMoney(remaining));

    if (pType === 'daily') {
        setText('studentYearlyPaymentDisplay', formatMoney(pAmount * 365));
        setText('studentDailyOrMonthlyLabel', 'Oylik taxminiy (30 kun)');
        setText('studentDailyPaymentDisplay', formatMoney(pAmount * 30));
    } else {
        setText('studentYearlyPaymentDisplay', formatMoney(pAmount * 12));
        setText('studentDailyOrMonthlyLabel', "Kunlik to'lov (30 kun)");
        setText('studentDailyPaymentDisplay', formatMoney(Math.round(pAmount / 30)));
    }

    var cS = document.getElementById('studentCommentSection');
    var cE = document.getElementById('studentComment');
    if (student.comment && student.comment.trim() !== '') {
        if (cS) cS.style.display = 'block';
        if (cE) cE.textContent = student.comment;
    } else {
        if (cS) cS.style.display = 'none';
    }

    renderDebtWarningBanner(student);
    renderPaymentHistory(student.paymentHistory || []);
    renderDebtsSection(student);

    if (typeof Utils !== 'undefined' && typeof Utils.startCountdownLoop === 'function') {
        Utils.startCountdownLoop(function() {
            // Muddati o'tgan holatda serverga har sekundda so'rov yubormaslik uchun
            if (Date.now() - lastExpireReload < 30000) return;
            lastExpireReload = Date.now();
            refreshStudentDebtsSilently();
        });
    }
}

function renderDebtWarningBanner(student) {
    var banner = document.getElementById('debtWarningBanner');
    var titleEl = document.getElementById('debtWarningTitle');
    var subEl = document.getElementById('debtWarningSub');
    if (!banner) return;

    var debts = Array.isArray(student.debts) ? student.debts : [];
    var unpaidList = debts.filter(function(d) {
        return d.status !== 'paid' && Number(d.remainingAmount ?? (d.amount - (d.paidAmount || 0))) > 0;
    });
    var debtCount = Number(student.unpaidDebtCount ?? unpaidList.length) || 0;
    var debtTotal = Number(student.unpaidDebtAmount ?? unpaidList.reduce(function(sum, d) { return sum + Number(d.remainingAmount || 0); }, 0)) || 0;

    if (debtCount > 0 && debtTotal > 0) {
        if (titleEl) titleEl.textContent = "Diqqat! " + debtCount + " ta to'lanmagan qarz mavjud";
        if (subEl) subEl.textContent = "Jami qarzdorlik: " + formatMoney(debtTotal) + ". Sahifa pastidagi \"Qarzlar\" bo'limidan to'lashingiz mumkin.";
        banner.classList.add('visible');
    } else {
        banner.classList.remove('visible');
    }
}

function renderPaymentHistory(history) {
    var container = document.getElementById('studentPaymentsHistoryList');
    var countEl = document.getElementById('paymentsHistoryCount');
    if (!container) return;

    var list = Array.isArray(history) ? history : [];
    var visibleList = getStudentCardVisibleItems(list, 'payments');
    if (countEl) countEl.textContent = '(' + list.length + ' ta)';

    if (list.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-money-bill-wave"></i><p>To\'lovlar tarixi mavjud emas</p></div>';
        return;
    }

    var statusLabels = {
        paid: "✅ To'langan",
        pending: "⏳ Kutilmoqda",
        unpaid: "❌ To'lanmagan",
        failed: "❌ Bekor qilingan"
    };

    container.innerHTML = visibleList.map(function(p) {
        var methodObj = PAYMENT_METHODS[p.paymentMethod] || PAYMENT_METHODS.cash;
        var st = p.status || 'paid';
        var stClass = st === 'paid' ? 'paid' : (st === 'pending' ? 'pending' : (st === 'failed' ? 'failed' : 'unpaid'));
        var dateLabel = formatDateTimeTashkent(p.paidAt || p.createdAt);
        var title = p.note ? escapeHtml(p.note) : (p.month ? escapeHtml(p.month) + " to'lovi" : "O'quvchi to'lovi");

        return '<div class="payment-item-full">' +
            '<div class="payment-info">' +
                '<div class="payment-name">' + title + '</div>' +
                '<div class="payment-date">' +
                    '<span><i class="fas fa-clock"></i> ' + escapeHtml(dateLabel) + '</span>' +
                    (p.month ? '<span><i class="fas fa-calendar"></i> ' + escapeHtml(p.month) + '</span>' : '') +
                    '<span>' + escapeHtml(methodObj.emoji + ' ' + methodObj.name) + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="payment-amount-box">' +
                '<div class="payment-amount">' + escapeHtml(formatMoney(p.amount || 0)) + '</div>' +
                '<span class="payment-status-badge ' + stClass + '">' + escapeHtml(statusLabels[st] || st) + '</span>' +
            '</div>' +
        '</div>';
    }).join('');
}

function renderDebtsSection(student) {
    var listEl = document.getElementById('studentDebtsList');
    var countBadge = document.getElementById('debtsCountBadge');
    var totalLabel = document.getElementById('debtsTotalAmountLabel');
    if (!listEl) return;

    var allDebts = Array.isArray(student.debts) ? student.debts : [];
    var openDebts = allDebts.filter(function(d) {
        return d.status !== 'paid' && Number(d.remainingAmount ?? (d.amount - (d.paidAmount || 0))) > 0;
    });
    var paidDebts = allDebts.filter(function(d) {
        return d.status === 'paid' || Number(d.remainingAmount ?? 0) <= 0;
    });

    var unpaidCount = Number(student.unpaidDebtCount ?? openDebts.length) || 0;
    var unpaidTotal = Number(student.unpaidDebtAmount ?? openDebts.reduce(function(s, d) { return s + Number(d.remainingAmount || 0); }, 0)) || 0;

    if (countBadge) {
        if (unpaidCount > 0) {
            countBadge.textContent = unpaidCount + ' ta';
            countBadge.style.display = 'inline-flex';
        } else {
            countBadge.style.display = 'none';
        }
    }

    if (totalLabel) {
        if (unpaidTotal > 0) {
            totalLabel.textContent = 'Jami qarz: ' + formatMoney(unpaidTotal);
            totalLabel.style.color = '#ff3b30';
        } else {
            totalLabel.textContent = 'Qarzdorlik yo\'q';
            totalLabel.style.color = 'var(--cf-green-text)';
        }
    }

    if (openDebts.length === 0 && paidDebts.length === 0) {
        listEl.innerHTML = '<div class="empty-state"><i class="fas fa-check-circle" style="color:#34c759;opacity:0.7;"></i><p>To\'lanmagan qarzlar yo\'q</p></div>';
        return;
    }

    var sorted = openDebts.concat(paidDebts);
    var visibleDebts = getStudentCardVisibleItems(sorted, 'debts');
    listEl.innerHTML = visibleDebts.map(function(debt) {
        var isPaid = debt.status === 'paid' || Number(debt.remainingAmount ?? 0) <= 0;
        var isPartial = !isPaid && debt.status === 'partial';
        var remAmt = Number(debt.remainingAmount ?? (debt.amount - (debt.paidAmount || 0))) || 0;
        var rowCls = isPaid ? 'paid' : (isPartial ? 'partial' : '');
        var typeText = (typeof Utils !== 'undefined' && typeof Utils.formatPaymentTypeLabel === 'function')
            ? Utils.formatPaymentTypeLabel(debt.paymentType || 'monthly_end', 'student')
            : '';

        var statusBadge = isPaid
            ? '<span class="payment-status-badge paid">✅ To\'langan</span>'
            : (isPartial
                ? '<span class="payment-status-badge pending">⏳ Qisman to\'langan</span>'
                : '<span class="payment-status-badge unpaid">❌ To\'lanmagan</span>');

        var payBtn = !isPaid
            ? '<button type="button" class="btn-pay-debt" data-debt-id="' + escapeHtml(debt.id) + '"><i class="fas fa-credit-card"></i> To\'lash</button>'
            : '';

        return '<div class="debt-item-row ' + rowCls + '">' +
            '<div class="debt-item-info">' +
                '<div class="debt-item-amount">' +
                    (isPaid ? escapeHtml(formatMoney(debt.amount)) : escapeHtml(formatMoney(remAmt))) +
                    (isPartial ? ' <span style="font-size:0.75rem;color:var(--text-muted);font-weight:500;">(Jami: ' + escapeHtml(formatMoney(debt.amount)) + ', To\'langan: ' + escapeHtml(formatMoney(debt.paidAmount || 0)) + ')</span>' : '') +
                '</div>' +
                '<div class="debt-item-meta">' +
                    (debt.periodLabel ? '<span><i class="fas fa-tag"></i> ' + escapeHtml(debt.periodLabel) + '</span>' : '') +
                    (typeText ? '<span><i class="fas fa-sync-alt"></i> ' + escapeHtml(typeText) + '</span>' : '') +
                    '<span><i class="fas fa-calendar-times"></i> Muddat: ' + escapeHtml(formatDateTimeTashkent(debt.dueDate)) + '</span>' +
                    (isPaid && debt.paidAt ? '<span><i class="fas fa-check"></i> Yopildi: ' + escapeHtml(formatDateTimeTashkent(debt.paidAt)) + '</span>' : '') +
                '</div>' +
            '</div>' +
            '<div class="debt-item-actions">' + statusBadge + payBtn + '</div>' +
        '</div>';
    }).join('');
}

async function refreshStudentDebtsSilently() {
    if (isSilentRefreshing || !studentId) return;
    isSilentRefreshing = true;
    try {
        var res = await API.getStudent(studentId);
        if (res && res.success && res.data) {
            currentStudent = res.data;
            renderProfile(currentStudent);
        }
    } catch (e) {
    } finally {
        isSilentRefreshing = false;
    }
}

// ============================================================
// QARZNI TO'LASH MODALI
// ============================================================
function renderPayDebtMethods(selectedMethod) {
    var grid = document.getElementById('payDebtMethodsGrid');
    if (!grid) return;
    var activeMethod = selectedMethod || 'cash';
    grid.innerHTML = Object.values(PAYMENT_METHODS).map(function(m) {
        return '<button type="button" class="pay-debt-method-btn ' + (m.id === activeMethod ? 'active' : '') + '" data-method="' + escapeHtml(m.id) + '">' +
            '<img src="' + escapeHtml(m.icon) + '" alt="' + escapeHtml(m.name) + '" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'block\';">' +
            '<span style="display:none;font-size:1.1rem;">' + escapeHtml(m.emoji) + '</span>' +
            '<span>' + escapeHtml(m.name) + '</span>' +
        '</button>';
    }).join('');
}

function openPayDebtModal(debtId) {
    if (!currentStudent || !Array.isArray(currentStudent.debts)) return;
    var debt = currentStudent.debts.find(function(d) { return String(d.id) === String(debtId); });
    if (!debt) {
        showGlassToast("Qarz topilmadi!", true);
        return;
    }

    var remAmt = Number(debt.remainingAmount ?? (debt.amount - (debt.paidAmount || 0))) || 0;
    if (remAmt <= 0) {
        showGlassToast("Bu qarz allaqachon yopilgan!", false);
        return;
    }

    var modal = document.getElementById('payDebtModal');
    var idInput = document.getElementById('payDebtId');
    var amtInput = document.getElementById('payDebtAmount');
    var methodInput = document.getElementById('payDebtMethod');
    var noteInput = document.getElementById('payDebtNote');
    var summaryBox = document.getElementById('payDebtSummaryBox');

    if (idInput) idInput.value = String(debt.id);
    if (amtInput) {
        amtInput.value = remAmt;
        amtInput.max = remAmt;
        amtInput.min = debt.virtual ? remAmt : 1;
    }
    if (methodInput) methodInput.value = 'cash';
    if (noteInput) noteInput.value = "Qarz to'lovi (" + (debt.periodLabel || formatDateTimeTashkent(debt.dueDate)) + ")";

    if (summaryBox) {
        summaryBox.innerHTML =
            '<div><strong>O\'quvchi:</strong> ' + escapeHtml(currentStudent.fullName || '-') + '</div>' +
            '<div><strong>Davr / Sana:</strong> ' + escapeHtml(debt.periodLabel || formatDateTimeTashkent(debt.dueDate)) + '</div>' +
            '<div><strong>To\'lanishi kerak:</strong> <span style="color:#ff3b30;font-weight:700;">' + escapeHtml(formatMoney(remAmt)) + '</span></div>';
    }

    renderPayDebtMethods('cash');

    var submitBtn = document.getElementById('payDebtSubmitBtn');
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-check"></i> To\'lash';
    }

    if (modal) modal.classList.add('active');
}

function closePayDebtModal() {
    var modal = document.getElementById('payDebtModal');
    if (modal) modal.classList.remove('active');
}

async function payOverdue(payload) {
    var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    var baseUrl = window.__API_BASE_URL__ || API.baseURL;
    var response = await fetch(baseUrl + '/api/students/' + studentId + '/pay-overdue', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return response.json();
}

async function handlePayDebtSubmit(e) {
    e.preventDefault();
    var debtId = document.getElementById('payDebtId') ? document.getElementById('payDebtId').value : '';
    var amtRaw = document.getElementById('payDebtAmount') ? Number(document.getElementById('payDebtAmount').value) : 0;
    var method = document.getElementById('payDebtMethod') ? document.getElementById('payDebtMethod').value : 'cash';
    var note = document.getElementById('payDebtNote') ? document.getElementById('payDebtNote').value.trim() : '';
    var submitBtn = document.getElementById('payDebtSubmitBtn');

    if (!debtId || !amtRaw || amtRaw <= 0) {
        showGlassToast("To'lov summasini to'g'ri kiriting!", true);
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> To\'lanmoqda...';
    }

    try {
        var payload = { paymentMethod: method || 'cash', note: note, amount: amtRaw };
        var res = debtId === 'overdue' ? await payOverdue(payload) : await API.payDebt(debtId, payload);

        if (res && res.success) {
            closePayDebtModal();
            showGlassToast(res.warning || "Qarz muvaffaqiyatli to'landi!", Boolean(res.warning));
            await loadStudentProfile();
        } else {
            showGlassToast((res && res.message) || "Qarzni to'lashda xatolik!", true);
        }
    } catch (err) {
        showGlassToast("Tarmoq xatosi!", true);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-check"></i> To\'lash';
        }
    }
}

// ============================================================
// TANLANGAN KUN DAVOMATI
// ============================================================
function renderSelectedDayInfo() {
    var container = document.getElementById('selectedDayInfo');
    if (!container) return;

    var input = document.getElementById('attendanceDate');
    var selectedDate = input ? input.value : getTodayDateTashkent();

    var selectedDayName = getTashkentDayNameFromDateStr(selectedDate);
    var dayLessons = studentLessonsCache.filter(function(l) { return l.day === selectedDayName; });
    var dayAttendances = attendanceByDate[selectedDate] || [];
    var isManuallyUnlocked = window._forceUnlockStudent || false;

    if (dayLessons.length === 0 && !isManuallyUnlocked) {
        container.innerHTML = `<div style="text-align:center;padding:30px 20px;color:var(--text-muted);background:var(--bg-hover);border-radius:12px;border:1px dashed var(--border-color);"><div style="width:60px;height:60px;border-radius:50%;background:var(--bg-card);display:flex;align-items:center;justify-content:center;margin:0 auto 12px;"><i class="fas fa-lock" style="font-size:1.8rem;opacity:0.6;"></i></div><p style="font-weight:600;margin-bottom:8px;font-size:0.95rem;color:var(--text-primary);">Davomat qulflangan</p><p style="font-size:0.8rem;margin-bottom:16px;">${escapeHtml(formatDate(selectedDate))} kuni dars yo'q (${escapeHtml(selectedDayName)}).</p><button type="button" onclick="window._forceUnlockStudent=true;renderSelectedDayInfo();" style="padding:8px 16px;background:var(--text-primary);color:var(--bg-primary);border:none;border-radius:8px;cursor:pointer;font-size:0.8rem;display:inline-flex;align-items:center;gap:6px;"><i class="fas fa-unlock"></i> Qulfni ochish</button></div>`;
        return;
    }

    if (dayLessons.length === 0 && dayAttendances.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:20px;color:var(--text-muted);">Bu kunda dars va davomat mavjud emas</div>`;
        return;
    }

    var html = '';
    var matchedAttIds = new Set();

    dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });

    dayLessons.forEach(function(lesson) {
        var att = null;

        if (lesson.groupId) {
            att = dayAttendances.find(function(a) { return String(a.groupId) === String(lesson.groupId); });
        }

        if (!att) {
            var startMin = timeToMinutes(lesson.startTime);
            att = dayAttendances.find(function(a) {
                var attTime = a.time ? timeToMinutes(a.time) : null;
                return attTime !== null && Math.abs(attTime - startMin) <= 10;
            });
        }

        if (att) matchedAttIds.add(String(att._id));

        var statusColor = 'unknown', statusLabel = 'Belgilanmagan', reason = '', isEdited = false;

        if (att) {
            if (att.status === 'present') { statusColor = 'present'; statusLabel = 'Keldi'; }
            else if (att.status === 'absent') { statusColor = 'absent'; statusLabel = 'Kelmadi'; }
            else if (att.status === 'absent_reason') { statusColor = 'reason'; statusLabel = 'Sababli'; }
            reason = att.reason || '';

            if (att.updatedAt && att.createdAt) {
                if (new Date(att.updatedAt).getTime() - new Date(att.createdAt).getTime() > 2000) isEdited = true;
            }
        } else {
            var st = getLessonStatusForDate(lesson, selectedDate);
            if (st) { statusColor = st.color; statusLabel = st.label; }
        }

        var statusBadge = getStatusBadgeSvg(statusColor);
        var displayGroup = lesson.group || (att ? att.groupName : '');
        var editedText = isEdited ? '<span style="font-size:0.65rem;color:#ff9500;background:rgba(255,149,0,0.1);padding:2px 6px;border-radius:6px;margin-left:6px;display:inline-flex;align-items:center;gap:4px;"><i class="fas fa-pen"></i> Tahrirlangan</span>' : '';

        html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--bg-card);border:1px solid var(--border-color);border-radius:10px;margin-bottom:8px;gap:12px;">';
        html += '<div style="display:flex;flex-direction:column;gap:4px;flex:1;min-width:0;">';
        html += '<div style="font-weight:700;font-size:0.9rem;color:var(--text-primary);display:flex;align-items:center;flex-wrap:wrap;">' + escapeHtml(lesson.subject || 'Fan') + editedText + '</div>';
        if (displayGroup) html += '<div style="font-size:0.72rem;color:var(--text-muted);font-weight:600;"><i class="fas fa-users" style="font-size:0.65rem;"></i> ' + escapeHtml(displayGroup) + '</div>';
        html += '<div style="font-size:0.72rem;color:var(--text-muted);"><i class="fas fa-clock" style="font-size:0.65rem;"></i> ' + escapeHtml(lesson.startTime) + ' — ' + escapeHtml(lesson.endTime) + '</div>';
        if (reason) html += '<div style="font-size:0.75rem;color:#ff9500;font-weight:500;margin-top:4px;"><i class="fas fa-comment"></i> ' + escapeHtml(reason) + '</div>';
        html += '</div>';
        html += '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">';
        html += '<span class="lesson-status-badge ' + statusColor + '" style="width:36px;height:36px;padding:6px;">' + statusBadge + '</span>';
        html += '<span style="font-size:0.65rem;font-weight:600;color:' + (statusColor === 'present' ? '#34c759' : statusColor === 'absent' ? '#ff3b30' : statusColor === 'reason' ? '#ff9500' : 'var(--text-muted)') + ';">' + escapeHtml(statusLabel) + '</span>';
        html += '</div></div>';
    });

    dayAttendances.forEach(function(att) {
        if (matchedAttIds.has(String(att._id))) return;

        var statusColor = 'reason';
        if (att.status === 'present') statusColor = 'present';
        else if (att.status === 'absent') statusColor = 'absent';

        var statusLabel = att.status === 'present' ? 'Keldi' : att.status === 'absent' ? 'Kelmadi' : 'Sababli';
        var statusBadge = getStatusBadgeSvg(statusColor);

        var isEdited = false;
        if (att.updatedAt && att.createdAt) {
            if (new Date(att.updatedAt).getTime() - new Date(att.createdAt).getTime() > 2000) isEdited = true;
        }
        var editedText = isEdited ? '<span style="font-size:0.65rem;color:#ff9500;background:rgba(255,149,0,0.1);padding:2px 6px;border-radius:6px;margin-left:6px;display:inline-flex;align-items:center;gap:4px;"><i class="fas fa-pen"></i> Tahrirlangan</span>' : '';

        html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--bg-card);border:1px dashed var(--color-success);border-radius:10px;margin-bottom:8px;gap:12px;">';
        html += '<div style="display:flex;flex-direction:column;gap:4px;flex:1;min-width:0;">';
        html += '<div style="font-weight:700;font-size:0.9rem;color:var(--text-primary);display:flex;align-items:center;flex-wrap:wrap;"><i class="fas fa-star" style="color:var(--color-success);font-size:0.8rem;margin-right:4px;"></i> Qo\'shimcha: ' + escapeHtml(att.groupName || 'Guruh') + editedText + '</div>';
        if (att.subject) html += '<div style="font-size:0.75rem;color:var(--text-muted);font-weight:600;">' + escapeHtml(att.subject) + '</div>';
        if (att.time) html += '<div style="font-size:0.72rem;color:var(--text-muted);"><i class="fas fa-clock" style="font-size:0.65rem;"></i> ' + escapeHtml(att.time) + '</div>';
        if (att.reason) html += '<div style="font-size:0.75rem;color:#ff9500;font-weight:500;margin-top:4px;"><i class="fas fa-comment"></i> ' + escapeHtml(att.reason) + '</div>';
        html += '</div>';
        html += '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">';
        html += '<span class="lesson-status-badge ' + statusColor + '" style="width:36px;height:36px;padding:6px;">' + statusBadge + '</span>';
        html += '<span style="font-size:0.65rem;font-weight:600;color:' + (statusColor === 'present' ? '#34c759' : statusColor === 'absent' ? '#ff3b30' : '#ff9500') + ';">' + escapeHtml(statusLabel) + '</span>';
        html += '</div></div>';
    });

    container.innerHTML = html;
}

function setupAttendanceFilter() {
    var dateInput = document.getElementById('attendanceDate');
    var viewBtn = document.getElementById('viewAttendanceBtn');
    var todayBtn = document.getElementById('todayAttendanceBtn');
    if (dateInput) dateInput.value = getTodayDateTashkent();
    if (dateInput) {
        dateInput.addEventListener('click', function() { if (typeof this.showPicker === 'function') { try { this.showPicker(); } catch (e) {} } });
        dateInput.addEventListener('change', function() { window._forceUnlockStudent = false; renderSelectedDayInfo(); });
    }
    if (viewBtn) viewBtn.addEventListener('click', function() { renderSelectedDayInfo(); });
    if (todayBtn) todayBtn.addEventListener('click', function() { if (dateInput) dateInput.value = getTodayDateTashkent(); window._forceUnlockStudent = false; renderSelectedDayInfo(); });
}

// ============================================================
// XARITA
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
    var points = 64, R = 6371008.8, d = radiusMeters / R, latR = lat * Math.PI / 180, lngR = lng * Math.PI / 180, coords = [];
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
    mapReady = false; mapMarker = null; userLocationMarker = null;
    currentRadius = radius; currentMapType = 'standard';

    var mapEl = document.getElementById('studentMap');
    if (!mapEl || typeof maplibregl === 'undefined') return;

    try {
        map = new maplibregl.Map({
            container: 'studentMap', center: [lng, lat], zoom: 15, minZoom: 3, maxZoom: 22,
            pitch: 0, bearing: 0, dragRotate: false, pitchWithRotate: false,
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
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
        map.addControl(new LocationControl(), 'bottom-right');

        map.on('load', function() {
            mapReady = true;
            map.addSource('radius-circle', { type: 'geojson', data: createCircleGeoJSON(lat, lng, radius) });
            map.addLayer({ id: 'radius-fill', type: 'fill', source: 'radius-circle', paint: { 'fill-color': '#007aff', 'fill-opacity': 0.15 } });
            map.addLayer({ id: 'radius-line', type: 'line', source: 'radius-circle', paint: { 'line-color': '#007aff', 'line-width': 2, 'line-opacity': 0.8, 'line-dasharray': [2, 2] } });

            setTimeout(function() { try { map.resize(); } catch (e) {} }, 100);
        });

        mapMarker = new maplibregl.Marker({ element: createPinElement(), draggable: true, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(map);
        mapMarker.on('dragend', function() { var p = mapMarker.getLngLat(); updateMarkerPosition(p.lat, p.lng); });
        map.on('click', function(e) { mapMarker.setLngLat([e.lngLat.lng, e.lngLat.lat]); updateMarkerPosition(e.lngLat.lat, e.lngLat.lng); });

        updateInputs(lat, lng, radius);
        setupMapTypeSwitcher();
        setupMapSearch();
        setupRadiusListener();
        setTimeout(function() { if (map) map.resize(); }, 300);
    } catch (error) { console.error('❌ Xarita xatosi:', error); }
}

function LocationControl() {}
LocationControl.prototype.onAdd = function() {
    var container = document.createElement('div'); container.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    var btn = document.createElement('button'); btn.type = 'button'; btn.title = 'Joylashuvni aniqlash'; btn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
    btn.addEventListener('click', function(e) { e.preventDefault(); e.stopPropagation(); detectUserLocation(); });
    container.appendChild(btn); this._container = container; return container;
};
LocationControl.prototype.onRemove = function() { if (this._container && this._container.parentNode) this._container.parentNode.removeChild(this._container); this._container = null; };

function detectUserLocation() {
    if (!navigator.geolocation || !map) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') return;

    navigator.geolocation.getCurrentPosition(
        function(position) {
            var uLat = position.coords.latitude, uLng = position.coords.longitude;
            if (userLocationMarker) userLocationMarker.setLngLat([uLng, uLat]);
            else { var dot = document.createElement('div'); dot.className = 'user-dot'; userLocationMarker = new maplibregl.Marker({ element: dot }).setLngLat([uLng, uLat]).addTo(map); }
            map.flyTo({ center: [uLng, uLat], zoom: 16 });
            setTimeout(function() {
                if (confirm("📍 Joylashuvingizni o'quvchi manzili sifatida belgilashni xohlaysizmi?")) {
                    mapMarker.setLngLat([uLng, uLat]); updateMarkerPosition(uLat, uLng);
                }
            }, 800);
        }, function() {}, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
}

function updateMarkerPosition(lat, lng) {
    updateRadiusCircle(lat, lng, currentRadius);
    var latInput = document.getElementById('studentLatitude'), lngInput = document.getElementById('studentLongitude');
    if (latInput) latInput.value = lat.toFixed(6); if (lngInput) lngInput.value = lng.toFixed(6);
}

function updateInputs(lat, lng, radius) {
    var latInput = document.getElementById('studentLatitude'), lngInput = document.getElementById('studentLongitude'), radiusInput = document.getElementById('studentRadius');
    if (latInput) latInput.value = parseFloat(lat).toFixed(6); if (lngInput) lngInput.value = parseFloat(lng).toFixed(6); if (radiusInput) radiusInput.value = radius;
}

function setupRadiusListener() {
    var rInput = document.getElementById('studentRadius'); if (!rInput) return;
    rInput.addEventListener('input', function() { var r = parseInt(this.value, 10) || 100; if (mapMarker) { var p = mapMarker.getLngLat(); updateRadiusCircle(p.lat, p.lng, r); } });
    rInput.addEventListener('blur', function() { var r = parseInt(this.value, 10) || 100; if (r < 10) r = 10; if (r > 5000) r = 5000; this.value = r; if (mapMarker) { var p = mapMarker.getLngLat(); updateRadiusCircle(p.lat, p.lng, r); } if (map) map.resize(); });
}

function setupMapTypeSwitcher() {
    var sBtn = document.getElementById('mapTypeStandard'), satBtn = document.getElementById('mapTypeSatellite');
    if (sBtn) sBtn.addEventListener('click', function() { switchMapType('standard'); });
    if (satBtn) satBtn.addEventListener('click', function() { switchMapType('satellite'); });
}

function switchMapType(type) {
    if (!map) return;
    var sBtn = document.getElementById('mapTypeStandard'), satBtn = document.getElementById('mapTypeSatellite');
    if (sBtn && satBtn) { if (type === 'standard') { sBtn.classList.add('active'); satBtn.classList.remove('active'); } else { sBtn.classList.remove('active'); satBtn.classList.add('active'); } }
    function apply() { map.setLayoutProperty('osm-layer', 'visibility', type === 'standard' ? 'visible' : 'none'); map.setLayoutProperty('satellite-layer', 'visibility', type === 'satellite' ? 'visible' : 'none'); }
    if (map.isStyleLoaded()) apply(); else map.once('load', apply);
    currentMapType = type;
}

function setupMapSearch() {
    var sBtn = document.getElementById('mapSearchBtn'), sInput = document.getElementById('mapSearchInput');
    if (sBtn) sBtn.addEventListener('click', function(e) { e.preventDefault(); performSearch(); });
    if (sInput) {
        sInput.addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); performSearch(); } });
        sInput.addEventListener('input', function() { clearTimeout(searchDebounceTimer); var q = this.value.trim(); if (q.length < 3) { hideSearchResults(); return; } searchDebounceTimer = setTimeout(performSearch, 600); });
    }
    document.addEventListener('click', function(e) { var results = document.getElementById('mapSearchResults'), wrapper = document.querySelector('.map-search-wrapper'); if (results && wrapper && !wrapper.contains(e.target) && !results.contains(e.target)) hideSearchResults(); });
}

function performSearch() {
    var sInput = document.getElementById('mapSearchInput'), sBtn = document.getElementById('mapSearchBtn'), rEl = document.getElementById('mapSearchResults');
    if (!sInput || !rEl) return;
    var q = sInput.value.trim(); if (!q || q.length < 2) { showSearchMessage('Iltimos, kamida 2 ta belgi kiriting', 'empty'); return; }
    if (sBtn) { sBtn.disabled = true; sBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Qidirilmoqda...</span>'; }
    rEl.innerHTML = '<div class="map-search-loading"><i class="fas fa-spinner fa-spin"></i> Qidirilmoqda...</div>'; rEl.classList.add('show');
    fetch('https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(q) + '&limit=5&accept-language=uz,ru,en')
        .then(function(r) { return r.json(); })
        .then(function(data) { if (!data || data.length === 0) { showSearchMessage('Hech narsa topilmadi.', 'empty'); return; } renderSearchResults(data); })
        .catch(function() { showSearchMessage('Qidiruvda xatolik.', 'empty'); })
        .finally(function() { if (sBtn) { sBtn.disabled = false; sBtn.innerHTML = '<i class="fas fa-search"></i> <span>Qidirish</span>'; } });
}

function renderSearchResults(results) {
    var rEl = document.getElementById('mapSearchResults'); if (!rEl) return;
    rEl.innerHTML = results.map(function(item) {
        var name = item.display_name.split(',')[0] || item.display_name, detail = item.display_name.split(',').slice(1).join(',').trim();
        return '<div class="map-search-result-item" data-lat="' + escapeHtml(item.lat) + '" data-lng="' + escapeHtml(item.lon) + '" data-name="' + escapeHtml(name) + '"><i class="fas fa-map-marker-alt"></i><div class="result-info"><span class="result-name">' + escapeHtml(name) + '</span><span class="result-detail">' + escapeHtml(detail) + '</span></div></div>';
    }).join('');
    rEl.querySelectorAll('.map-search-result-item').forEach(function(item) {
        item.addEventListener('click', function() { goToLocation(parseFloat(this.dataset.lat), parseFloat(this.dataset.lng), this.dataset.name); hideSearchResults(); });
    });
}

function goToLocation(lat, lng, name) {
    if (!map || !mapMarker) return;
    mapMarker.setLngLat([lng, lat]); updateMarkerPosition(lat, lng); map.flyTo({ center: [lng, lat], zoom: 16 });
    var popup = new maplibregl.Popup({ offset: 50, closeButton: true }).setLngLat([lng, lat]).setHTML('<strong>' + escapeHtml(name) + '</strong>').addTo(map);
    setTimeout(function() { try { popup.remove(); } catch (e) {} }, 4000);
}

function showSearchMessage(message, type) { var rEl = document.getElementById('mapSearchResults'); if (!rEl) return; rEl.innerHTML = '<div class="map-search-' + escapeHtml(type) + '">' + escapeHtml(message) + '</div>'; rEl.classList.add('show'); }
function hideSearchResults() { var rEl = document.getElementById('mapSearchResults'); if (rEl) rEl.classList.remove('show'); }

async function saveMapLocation() {
    var latInput = document.getElementById('studentLatitude'), lngInput = document.getElementById('studentLongitude'), rInput = document.getElementById('studentRadius'), saveBtn = document.getElementById('saveMapBtn'), statusEl = document.getElementById('mapSaveStatus');
    if (!latInput || !lngInput || !rInput) return;
    var latitude = parseFloat(latInput.value), longitude = parseFloat(lngInput.value), radius = parseInt(rInput.value, 10) || 100;
    if (isNaN(latitude) || isNaN(longitude)) { showMapStatus('Xato!', 'error'); return; }
    if (saveBtn) { saveBtn.disabled = true; saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...'; }
    showMapStatus('Saqlanmoqda...', 'loading');
    try {
        var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken'), baseUrl = window.__API_BASE_URL__ || API.baseURL;
        var response = await fetch(baseUrl + '/api/students/' + studentId + '/location', { method: 'PUT', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ latitude: latitude, longitude: longitude, radius: radius }) });
        var data = await response.json();
        if (data.success) { showMapStatus('Manzil saqlandi!', 'success'); if (currentStudent) currentStudent.location = { latitude: latitude, longitude: longitude, radius: radius }; }
        else showMapStatus((data.message || 'Xatolik!'), 'error');
    } catch (e) { showMapStatus('Tarmoq xatosi!', 'error'); }
    finally { if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Saqlash'; } setTimeout(function() { if (statusEl) statusEl.style.display = 'none'; }, 3000); }
}

function showMapStatus(message, type) {
    var sEl = document.getElementById('mapSaveStatus'); if (!sEl) return;
    sEl.textContent = message; sEl.className = 'map-save-status ' + type; sEl.style.display = 'inline-flex';
}

// ============================================================
// DOMContentLoaded
// ============================================================
document.addEventListener('DOMContentLoaded', async function() {
    var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
    if (!token) { window.location.href = 'index.html'; return; }
    var user = Auth.getUser();
    if (user) {
        if (document.getElementById('userName')) document.getElementById('userName').textContent = user.fullName || 'Admin';
        if (document.getElementById('userInitial')) document.getElementById('userInitial').textContent = Auth.getUserInitial();
    }
    var params = new URLSearchParams(window.location.search); studentId = params.get('id');
    if (!studentId) { alert("O'quvchi ID topilmadi!"); setTimeout(function() { window.location.href = 'students.html'; }, 2000); return; }

    initThemeToggle();
    if (typeof Utils !== 'undefined' && typeof Utils.injectDebtStyles === 'function') {
        Utils.injectDebtStyles();
    }

    showStudentProfileSkeleton();

    try {
        var groupsRes = await API.getGroups();
        if (groupsRes && groupsRes.success && groupsRes.data) {
            groupsRes.data.forEach(function(g) { groupsMap[String(g._id || g.id)] = g.name; });
        }
    } catch (e) { console.error('Guruhlarni yuklashda xatolik:', e); }

    await Promise.all([loadStudentProfile(), loadStudentLessons(), loadStudentAttendance()]);

    setupAttendanceFilter();
    setupListeners();

    hideStudentProfileSkeleton();
    showGlassToast("O'quvchi profili yuklandi");

    updateDivider();
    window.addEventListener('resize', updateDivider);

    setInterval(function() { if (studentLessonsCache.length > 0) renderWeeklyTimetable(studentLessonsCache); }, 120000);
});

function updateDivider() {
    var brand = document.querySelector('.sidebar-brand'), divider = document.getElementById('headerDivider');
    if (brand && divider) { var r = brand.getBoundingClientRect(); divider.style.top = r.bottom + 'px'; }
}

function initThemeToggle() {
    var saved = localStorage.getItem('theme') || 'dark';
    if (saved !== 'dark' && saved !== 'light') saved = 'dark';

    if (window.Theme && typeof window.Theme.applyTheme === 'function') {
        window.Theme.applyTheme(saved);
        return;
    }

    var btn = document.getElementById('themeToggleHeader');
    if (!btn) return;
    var html = document.documentElement;
    function updateIcons(theme) {
        var m = btn.querySelector('.moon-icon'), s = btn.querySelector('.sun-icon');
        if (theme === 'dark') { if (m) m.style.display = 'none'; if (s) s.style.display = 'block'; }
        else { if (m) m.style.display = 'block'; if (s) s.style.display = 'none'; }
    }
    html.setAttribute('data-theme', saved);
    updateIcons(saved);
    btn.addEventListener('click', function() {
        var cur = html.getAttribute('data-theme'), nw = cur === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', nw);
        localStorage.setItem('theme', nw);
        updateIcons(nw);
    });
}

async function loadStudentProfile() {
    try {
        var data = await API.getStudent(studentId);
        if (data.success && data.data) {
            currentStudent = data.data;

            // Profil endpointi paymentHistory ni qaytarmasa ham, umumiy payments endpointidan
            // aynan shu studentga tegishli tranzaksiyalarni olib, tarixga qo'shamiz.
            try {
                var paymentsRes = await API.getPayments({ studentId: studentId });
                // Backend /api/payments?studentId=... allaqachon student bo'yicha filterlaydi.
                // Turli versiyalarda studentId/studentid field nomi farq qilishi mumkin,
                // shuning uchun response qaytgan bo'lsa uni qo'shimcha frontend filterlamaymiz.
                var remotePayments = paymentsRes && paymentsRes.success && Array.isArray(paymentsRes.data)
                    ? paymentsRes.data
                    : [];
                var embeddedPayments = Array.isArray(currentStudent.paymentHistory) ? currentStudent.paymentHistory : [];
                var merged = embeddedPayments.concat(remotePayments);
                var seen = {};
                currentStudent.paymentHistory = merged.filter(function(p) {
                    var key = String(p._id || p.id || '') || JSON.stringify([p.amount, p.paidAt, p.createdAt, p.month]);
                    if (seen[key]) return false;
                    seen[key] = true;
                    return true;
                });
            } catch (paymentLoadError) {
                // Profil endpointidagi mavjud paymentHistory bilan ishlashda davom etamiz.
            }

            renderProfile(currentStudent);

            if (currentStudent.teacherName && studentLessonsCache.length > 0) {
                renderWeeklyTimetable(studentLessonsCache.map(function(l) {
                    return Object.assign({}, l, { teacherName: l.teacherName || currentStudent.teacherName });
                }));
            }

            if (!map) {
                var loc = currentStudent.location || {};
                window._pendingMapInit = {
                    lat: loc.latitude || DEFAULT_CENTER[0],
                    lng: loc.longitude || DEFAULT_CENTER[1],
                    radius: loc.radius || 100
                };
            }
        } else {
            alert("O'quvchi topilmadi!");
            setTimeout(function() { window.location.href = 'students.html'; }, 2000);
        }
    } catch (e) {
        showGlassToast('Tarmoq xatosi!', true);
    }
}

async function loadStudentLessons() {
    try {
        var lessonsData = await API.getStudentLessons({ studentId: studentId });
        var lessons = (lessonsData.success && lessonsData.data) ? lessonsData.data : [];
        if (currentStudent && currentStudent.teacherName) {
            lessons = lessons.map(function(l) { return Object.assign({}, l, { teacherName: currentStudent.teacherName }); });
        }

        var today = new Date(), sd = new Date(today), ed = new Date(today);
        sd.setDate(sd.getDate() - 60); ed.setDate(ed.getDate() + 30);

        var attData = await API.getAttendances({ studentId: studentId, type: 'student', dateFrom: sd.toISOString().split('T')[0], dateTo: ed.toISOString().split('T')[0] });
        var attList = (attData.success && attData.data) ? attData.data : [];

        attendanceByDate = {};
        attList.forEach(function(att) {
            var ds = att.date; if (!ds) return;
            if (!attendanceByDate[ds]) attendanceByDate[ds] = [];

            var groupIdStr = att.groupId ? String(att.groupId) : null;
            var groupName = groupIdStr ? (groupsMap[groupIdStr] || 'Guruh') : '';

            attendanceByDate[ds].push({
                _id: att._id,
                date: ds,
                time: att.time || null,
                status: att.attendance || att.status || 'absent',
                reason: att.reason || '',
                groupId: groupIdStr,
                groupName: groupName,
                createdAt: att.createdAt,
                updatedAt: att.updatedAt
            });
        });

        renderWeeklyTimetable(lessons);
        renderSelectedDayInfo();
    } catch (e) {
        renderWeeklyTimetable([]);
    }
}

async function loadStudentAttendance() {
    try {
        var input = document.getElementById('attendanceDate');
        var selectedDate = input ? input.value : getTodayDateTashkent();
        var base = new Date(String(selectedDate).slice(0, 10) + 'T12:00:00+05:00');
        var ed = new Date(base), sd = new Date(base);
        sd.setDate(sd.getDate() - 10); ed.setDate(ed.getDate() + 10);
        var data = await API.getAttendances({ studentId: studentId, type: 'student', dateFrom: sd.toISOString().split('T')[0], dateTo: ed.toISOString().split('T')[0] });
        if (data.success) { studentAttendanceData = data.data || []; }
        renderSelectedDayInfo();
    } catch (e) {}
}

function setupStudentCardLimitControls() {
    document.querySelectorAll('[data-student-card-limit]').forEach(function(select) {
        select.addEventListener('change', function() {
            var type = select.getAttribute('data-student-card-limit');
            if (!studentCardLimitState[type]) return;
            studentCardLimitState[type] = select.value;
            if (type === 'payments' && currentStudent) renderPaymentHistory(currentStudent.paymentHistory || []);
            if (type === 'debts' && currentStudent) renderDebtsSection(currentStudent);
        });
    });
}

function setupListeners() {
    setupStudentCardLimitControls();

    var logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        var nb = logoutBtn.cloneNode(true);
        logoutBtn.parentNode.replaceChild(nb, logoutBtn);
        nb.addEventListener('click', async function() { if (await appConfirm('Chiqmoqchimisiz?')) Auth.logout(); });
    }
    var backBtn = document.getElementById('backButton');
    if (backBtn) backBtn.addEventListener('click', function(e) { e.preventDefault(); window.location.href = 'students.html'; });
    var saveBtn = document.getElementById('saveMapBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveMapLocation);

    var goToDebtsBtn = document.getElementById('goToDebtsBtn');
    if (goToDebtsBtn) {
        goToDebtsBtn.addEventListener('click', function() {
            var debtsSec = document.getElementById('debtsSection');
            if (debtsSec) debtsSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    var debtsListEl = document.getElementById('studentDebtsList');
    if (debtsListEl) {
        debtsListEl.addEventListener('click', function(e) {
            var payBtn = e.target.closest('.btn-pay-debt');
            if (payBtn) {
                e.preventDefault();
                openPayDebtModal(payBtn.getAttribute('data-debt-id'));
            }
        });
    }

    var payDebtClose = document.getElementById('payDebtCloseBtn');
    var payDebtCancel = document.getElementById('payDebtCancelBtn');
    var payDebtModal = document.getElementById('payDebtModal');
    var payDebtForm = document.getElementById('payDebtForm');
    var payDebtGrid = document.getElementById('payDebtMethodsGrid');

    if (payDebtClose) payDebtClose.addEventListener('click', closePayDebtModal);
    if (payDebtCancel) payDebtCancel.addEventListener('click', closePayDebtModal);
    if (payDebtModal) {
        payDebtModal.addEventListener('click', function(e) {
            if (e.target === payDebtModal) closePayDebtModal();
        });
    }
    if (payDebtGrid) {
        payDebtGrid.addEventListener('click', function(e) {
            var btn = e.target.closest('.pay-debt-method-btn');
            if (!btn) return;
            payDebtGrid.querySelectorAll('.pay-debt-method-btn').forEach(function(b) { b.classList.remove('active'); });
            btn.classList.add('active');
            var hidden = document.getElementById('payDebtMethod');
            if (hidden) hidden.value = btn.getAttribute('data-method') || 'cash';
        });
    }
    if (payDebtForm) payDebtForm.addEventListener('submit', handlePayDebtSubmit);

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closePayDebtModal();
    });
}

// Sahifaga qaytilganda ma'lumotni yangilash (modal yopiq bo'lsa)
document.addEventListener('visibilitychange', function() {
    var modal = document.getElementById('payDebtModal');
    if (!document.hidden && !(modal && modal.classList.contains('active'))) refreshStudentDebtsSilently();
});

window.openPayDebtModal = openPayDebtModal;
window.closePayDebtModal = closePayDebtModal;

console.log('✅ student-profile.js yuklandi (To\'lov rejasi + Taymer + Qarzlar)');
