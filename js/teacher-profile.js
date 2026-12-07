// ============================================================
// TEACHER PROFILE - HAFTALIK DARS JADVALI (7 KUN)
// ⭐ YANGILANDI: Video va GIF avatarlarni qo'llab-quvvatlash
// ⭐ TUZATILDI: Rangli ikonkalar va "Tahrirlangan" yozuvi
// ⭐ TUZATILDI: Dars yo'q bo'lsa QULF va "Qulfni ochish" tugmasi
// ⭐ YANGI: Skeleton Loading (staff/dashboard kabi)
// ⭐ YANGI: Glassmorphism xabar (Yuklandi)
// ⭐ TUZATILDI: Supabase UUID va lowercase maydonlar + theme.js mosligi
// ============================================================

let teacherId = null;
let currentTeacher = null;
let teacherAttendanceData = [];
let attendanceFilterDate = new Date().toISOString().split('T')[0];

let teacherLessonsCache = [];
let attendanceByDate = {};

// XARITA (MapLibre GL)
let map = null;
let mapReady = false;
let mapMarker = null;
let currentMapType = 'standard';
let searchDebounceTimer = null;
let userLocationMarker = null;
let currentRadius = 100;

// ⭐ QULF HOLATI
window._forceUnlockTeacher = false;

// ============================================================
// KUNLAR
// ============================================================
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

// ============================================================
// MAP TILES
// ============================================================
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
// ⭐ ID TEKSHIRUVI (Supabase UUID + eski MongoDB 24-hex)
// ============================================================
function isValidId(id) {
    return /^([0-9a-f]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test((id || '').trim());
}

// ============================================================
// ⭐ SVG ICONLAR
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
// YORDAMCHI FUNKSIYALAR
// ============================================================
function getInitials(name) {
    if (!name) return 'A';
    var parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name[0].toUpperCase();
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    var parts = String(timeStr).split(':');
    if (parts.length === 2) return parseInt(parts[0]) * 60 + parseInt(parts[1]);
    return 0;
}

function minutesToTime(totalMinutes) {
    if (totalMinutes < 0) return '00:00';
    var hours = Math.floor(totalMinutes / 60);
    var minutes = totalMinutes % 60;
    return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0');
}

function calculateTotalHoursProfile(lessons) {
    if (!lessons || lessons.length === 0) return '0:00';
    var totalMinutes = 0;
    lessons.forEach(function(lesson) {
        if (lesson.startTime && lesson.endTime) {
            var s = timeToMinutes(lesson.startTime);
            var e = timeToMinutes(lesson.endTime);
            if (e > s) totalMinutes += (e - s);
        }
    });
    return minutesToTime(totalMinutes);
}

function formatDateTimeFull(date) {
    if (!date) return 'Noma\'lum vaqt';
    try {
        var d = new Date(date);
        if (isNaN(d.getTime())) return 'Noma\'lum vaqt';
        return d.toLocaleString('uz-UZ', {
            timeZone: 'Asia/Tashkent',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', hour12: false
        }).replace(/\//g, '-');
    } catch (e) { return 'Noma\'lum vaqt'; }
}

function formatMoney(amount) {
    if (!amount && amount !== 0) return '0 so\'m';
    var num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0 so\'m';
    return num.toLocaleString('uz-UZ') + ' so\'m';
}

function formatDate(date) {
    if (!date) return '-';
    var d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' });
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
        'paid': 'paid', 'pending': 'pending', 'unpaid': 'unpaid'
    };
    return map[status] || 'inactive';
}

function formatStatus(status) {
    var map = {
        'active': 'Faol', 'inactive': 'Faol emas', 'blocked': 'Bloklangan',
        'present': 'Keldi', 'absent': 'Kelmadi', 'absent_reason': 'Sababli',
        'paid': 'To\'langan', 'pending': 'Kutilmoqda', 'unpaid': 'To\'lanmagan'
    };
    return map[status] || status;
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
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

function getNowMinutes() {
    var now = new Date();
    var utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    return utcMinutes + 5 * 60;
}

// ============================================================
// ⭐ YANGI: SKELETON LOADING (staff/dashboard uslubida)
// ============================================================
function injectProfileSkeletonStyles() {
    if (document.getElementById('teacherProfileSkeletonStyles')) return;
    const style = document.createElement('style');
    style.id = 'teacherProfileSkeletonStyles';
    style.textContent = `
        .skeleton-box {
            background: var(--bg-hover, #2c2c2e);
            border-radius: 8px;
            position: relative;
            overflow: hidden;
        }
        .skeleton-box::after {
            content: "";
            position: absolute;
            top: 0; right: 0; bottom: 0; left: 0;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent);
            transform: translateX(-100%);
            animation: shimmerTeacherProfile 1.5s infinite;
        }
        [data-theme="light"] .skeleton-box::after {
            background: linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent);
        }
        @keyframes shimmerTeacherProfile {
            100% { transform: translateX(100%); }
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
            display: flex; gap: 24px; align-items: center;
            padding: 28px 32px; background: var(--bg-card);
            border-radius: 12px; border: 1px solid var(--border-color);
            margin-bottom: 20px;
        }
        .skeleton-section {
            background: var(--bg-card); border-radius: 12px; padding: 20px 24px;
            border: 1px solid var(--border-color); margin-bottom: 20px;
        }
        .skeleton-input {
            height: 50px;
            border-radius: 10px;
        }
        @keyframes fadeInTeacherProfileSkeleton {
            from { opacity: 0; }
            to { opacity: 1; }
        }
    `;
    document.head.appendChild(style);
}

function showTeacherProfileSkeleton() {
    injectProfileSkeletonStyles();

    const container = document.getElementById('profileContainer');
    if (!container) return;

    // ⭐ Barcha asosiy bloklarni yashirish
    const allBlocks = container.querySelectorAll('.profile-header-card, .stats-grid-3, .profile-card, .section-card, .payments-section, .map-section');
    allBlocks.forEach(el => {
        el.style.display = 'none';
    });

    if (document.getElementById('teacherProfileSkeleton')) return;

    const skeleton = document.createElement('div');
    skeleton.id = 'teacherProfileSkeleton';
    skeleton.style.cssText = 'width: 100%; animation: fadeInTeacherProfileSkeleton 0.3s ease;';

    // ⭐ Profile header
    let headerHtml = `
        <div class="skeleton-profile-header">
            <div class="skeleton-box skeleton-circle" style="width: 90px; height: 90px; flex-shrink: 0;"></div>
            <div style="flex: 1;">
                <div class="skeleton-box skeleton-line" style="width: 45%; height: 24px; margin-bottom: 12px;"></div>
                <div class="skeleton-box skeleton-line" style="width: 30%;"></div>
                <div style="display: flex; gap: 10px; margin-top: 16px;">
                    <div class="skeleton-box skeleton-line" style="width: 70px; height: 20px; border-radius: 10px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 90px; height: 20px; border-radius: 10px;"></div>
                    <div class="skeleton-box skeleton-line" style="width: 100px; height: 20px; border-radius: 10px;"></div>
                </div>
            </div>
        </div>
    `;

    // ⭐ Stats + details grid
    let detailsHtml = `
        <div class="skeleton-section" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <div class="skeleton-box skeleton-input"></div>
            <div class="skeleton-box skeleton-input"></div>
            <div class="skeleton-box skeleton-input"></div>
            <div class="skeleton-box skeleton-input"></div>
            <div class="skeleton-box skeleton-input" style="grid-column: 1/-1;"></div>
        </div>
    `;

    // ⭐ Salary / work days / description / students / payments — 4 ta umumiy blok
    let sectionsHtml = '';
    for (let i = 0; i < 4; i++) {
        sectionsHtml += `
            <div class="skeleton-section">
                <div class="skeleton-box skeleton-line" style="width: 30%; margin-bottom: 16px;"></div>
                <div class="skeleton-box skeleton-input" style="height: 120px;"></div>
            </div>
        `;
    }

    // ⭐ Haftalik jadval (7 kun)
    let timetableHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 30%; margin-bottom: 16px;"></div>
            <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px;">
                ${Array(7).fill(0).map(() => `<div class="skeleton-box" style="height: 380px; border-radius: 12px;"></div>`).join('')}
            </div>
        </div>
    `;

    // ⭐ Xarita
    let mapHtml = `
        <div class="skeleton-section">
            <div class="skeleton-box skeleton-line" style="width: 30%; margin-bottom: 16px;"></div>
            <div class="skeleton-box" style="height: 480px; border-radius: 12px;"></div>
        </div>
    `;

    skeleton.innerHTML = headerHtml + detailsHtml + sectionsHtml + timetableHtml + mapHtml;

    container.appendChild(skeleton);
}

function hideTeacherProfileSkeleton() {
    const skeleton = document.getElementById('teacherProfileSkeleton');
    if (skeleton) skeleton.remove();

    const container = document.getElementById('profileContainer');
    if (!container) return;

    // ⭐ Barcha asosiy bloklarni qayta ko'rsatish
    const allBlocks = container.querySelectorAll('.profile-header-card, .stats-grid-3, .profile-card, .section-card, .payments-section, .map-section');
    allBlocks.forEach(el => {
        el.style.display = '';
    });

    // ⭐ Xaritani qayta o'lchamlash (skelet paytida display:none bo'lgan)
    if (map) {
        setTimeout(() => {
            try { map.resize(); } catch (e) {}
        }, 200);
    }
}

// ============================================================
// ⭐ YANGI: GLASSMORPHISM TOAST
// ============================================================
function showGlassToast(message) {
    const existing = document.querySelector('.glass-toast');
    if (existing) existing.remove();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.style.cssText = `
        position: fixed; top: 85px; left: 50%; transform: translateX(-50%) translateY(-20px);
        z-index: 100000;
        padding: 12px 24px;
        background: ${isDark ? 'rgba(30, 30, 35, 0.6)' : 'rgba(255, 255, 255, 0.6)'};
        backdrop-filter: blur(16px) saturate(180%);
        -webkit-backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.4)'};
        border-radius: 30px;
        box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.15);
        color: var(--text-primary);
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem; font-weight: 600;
        display: flex; align-items: center; gap: 10px;
        opacity: 0;
        transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;

    toast.innerHTML = `
        <i class="fas fa-check-circle" style="color: #34c759; font-size: 1.2rem;"></i>
        <span>${message}</span>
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
function getLessonStatus(lesson) {
    var todayName = getTodayNameTashkent();
    var nowMin = getNowMinutes();
    var startMin = timeToMinutes(lesson.startTime);
    var endMin = timeToMinutes(lesson.endTime);
    var todayStr = getTodayDateTashkent();

    var attendance = null;
    if (lesson.day === todayName && attendanceByDate[todayStr]) {
        attendance = attendanceByDate[todayStr][0];
    }

    var isToday = (lesson.day === todayName);
    var todayIdx = DAY_ORDER.indexOf(todayName);
    var lessonIdx = DAY_ORDER.indexOf(lesson.day);

    if (isToday) {
        if (nowMin < startMin) return { status: 'today-future', attendance: null, label: 'Kutilayotgan', color: 'future' };
        if (nowMin >= startMin && nowMin < endMin) return { status: 'today-live', attendance: attendance, label: 'HOZIR', color: 'live' };
        if (attendance) {
            var attStatus = attendance.status || attendance.attendance || 'absent';
            if (attStatus === 'present') return { status: 'past', attendance: attendance, label: 'Qatnashgan', color: 'present' };
            if (attStatus === 'absent') return { status: 'past', attendance: attendance, label: 'Qatnashmagan', color: 'absent' };
            if (attStatus === 'absent_reason') return { status: 'past', attendance: attendance, label: 'Sababli', color: 'reason' };
        }
        return { status: 'past', attendance: null, label: 'Belgilanmagan', color: 'unknown' };
    }

    if (lessonIdx < todayIdx) return { status: 'past', attendance: null, label: 'Belgilanmagan', color: 'unknown' };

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
        var s = timeToMinutes(l.startTime);
        var e = timeToMinutes(l.endTime);
        return sum + Math.max(0, e - s);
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

    var daysToShow = DAY_ORDER.slice();
    container.style.display = 'grid';
    container.style.gridTemplateColumns = 'repeat(' + daysToShow.length + ', minmax(190px, 1fr))';
    container.style.gap = '14px';

    var html = '';

    daysToShow.forEach(function(day) {
        var isToday = day === todayName;
        var dayLessons = teacherLessonsCache.filter(function(l) { return l.day === day; });

        dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });

        html += '<div class="timetable-column ' + (isToday ? 'today-column' : '') + '">';
        html += '<div class="timetable-column-header ' + (isToday ? 'today' : '') + '">' + (DAY_SHORT[day] || day) + '</div>';
        html += '<div class="timetable-column-body">';

        if (dayLessons.length === 0) {
            html += '<div class="timetable-column-empty" style="display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:180px;">';
            html += '<div style="width:50px; height:50px; border-radius:50%; background:var(--bg-hover); display:flex; align-items:center; justify-content:center; margin-bottom:12px;">';
            html += '<i class="fas fa-lock" style="font-size:1.4rem; color:var(--text-muted); opacity:0.6;"></i>';
            html += '</div>';
            html += '<span class="zzz-text" style="font-size:0.75rem; font-weight:600; color:var(--text-muted);">Davomat qulflangan</span>';
            html += '</div>';
        } else {
            dayLessons.forEach(function(lesson, idx) {
                var status = getLessonStatus(lesson);
                var colorClass = getLessonColor(lesson.subject);
                var statusClass = status ? status.color : 'future';
                var statusBadge = getStatusBadgeSvg(statusClass);

                html += '<div class="timetable-lesson ' + colorClass + ' status-' + statusClass + '" data-day="' + day + '" data-index="' + idx + '">';
                html += '<div class="lesson-header-row">';
                html += '<div class="lesson-subject">' + escapeHtml(lesson.subject || 'Fan') + (lesson.group ? ' - ' + escapeHtml(lesson.group) : '') + '</div>';
                html += '<span class="lesson-status-badge ' + statusClass + '">' + statusBadge + '</span>';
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
            var idx = parseInt(this.dataset.index);
            var dayLessons = teacherLessonsCache.filter(function(l) { return l.day === day; });
            dayLessons.sort(function(a, b) { return timeToMinutes(a.startTime) - timeToMinutes(b.startTime); });
            var lesson = dayLessons[idx];
            if (lesson) {
                var status = getLessonStatus(lesson);
                showLessonDetail(lesson, status);
            }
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
                '<button class="timetable-lesson-modal-close" type="button">×</button>' +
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
// PROFILNI RENDER QILISH (Video va GIF bilan)
// ============================================================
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
            if (teacher.avatar.match(/\.(mp4|webm)$/i)) {
                avatarEl.innerHTML = '<video src="' + teacher.avatar + '" autoplay loop muted playsinline class="profile-avatar-img" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"></video>';
            } else {
                avatarEl.innerHTML = '<img src="' + teacher.avatar + '" class="profile-avatar-img" onerror="this.style.display=\'none\'; this.parentElement.textContent=\'' + getInitials(fullName) + '\';" />';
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
    setText('teacherPhone', teacher.phone);
    setText('teacherProfileName', fullName);
    setText('teacherSubject', teacher.subject);
    setText('teacherStudentCount', teacher.studentCount || 0);
    setText('teacherJoined', formatDate(teacher.createdAt || teacher.createdat));

    var genderEl = document.getElementById('teacherGenderBadge');
    if (genderEl) {
        var gLabel = teacher.gender === 'male' ? 'Erkak' : (teacher.gender === 'female' ? 'Ayol' : '-');
        genderEl.innerHTML = (teacher.gender === 'male' ? '<i class="fas fa-mars"></i>' : teacher.gender === 'female' ? '<i class="fas fa-venus"></i>' : '') + ' ' + gLabel;
    }

    var statusEl = document.getElementById('teacherStatus');
    if (statusEl) {
        if (teacher.status === 'active') { statusEl.textContent = 'Faol'; statusEl.style.color = 'var(--cf-green-text)'; }
        else if (teacher.status === 'blocked') { statusEl.textContent = 'Bloklangan'; statusEl.style.color = '#ff3b30'; }
        else { statusEl.textContent = 'Faol emas'; statusEl.style.color = 'var(--text-muted)'; }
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
            var studentPromises = teacher.students.map(function(studentId) {
                return API.getStudent(studentId)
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
            ? (s.avatar.match(/\.(mp4|webm)$/i)
                ? '<video src="' + s.avatar + '" autoplay loop muted playsinline style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);"></video>'
                : '<img src="' + s.avatar + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);" />')
            : '<span style="display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:var(--text-primary);color:var(--bg-primary);font-weight:700;font-size:0.8rem;">' + escapeHtml((s.fullName || 'A').charAt(0).toUpperCase()) + '</span>';

        return '<div class="student-list-item" onclick="window.location.href=\'' + link + '\'" style="cursor:pointer;">' +
            '<span class="name" style="display:flex;align-items:center;gap:10px;">' + avatarHtml + '<span>' + (index + 1) + '. ' + escapeHtml(s.fullName) + '</span></span>' +
            '<span class="status-badge ' + sClass + '" style="font-size:0.65rem;padding:4px 12px;">' + sLabel + '</span>' +
        '</div>';
    }).join('');
}

function renderWorkingHours(lessons) {
    var container = document.getElementById('teacherWorkingHours');
    if (!container) return;
    function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    if (!lessons || lessons.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>Ish vaqtlari belgilanmagan</p></div>';
        setText('teacherDailyLessons', '0 kun');
        setText('teacherLessonDuration', '0:00 soat');
        return;
    }

    var sorted = lessons.slice().sort(function(a, b) {
        var dDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
        if (dDiff !== 0) return dDiff;
        return (a.startTime || '').localeCompare(b.startTime || '');
    });

    container.innerHTML = sorted.map(function(lesson) {
        return '<div class="working-hour-item">' +
            '<div class="wh-top-row">' +
                '<span class="day">' + escapeHtml(lesson.day || '-') + '</span>' +
                '<span class="time">' + escapeHtml(lesson.startTime || '') + ' - ' + escapeHtml(lesson.endTime || '') + '</span>' +
            '</div>' +
        '</div>';
    }).join('');

    var uniqueDays = {};
    lessons.forEach(function(l) { if (l.day) uniqueDays[l.day] = true; });
    setText('teacherDailyLessons', Object.keys(uniqueDays).length + ' kun');
    setText('teacherLessonDuration', calculateTotalHoursProfile(lessons) + ' soat');
}

function updateTeacherSalary(teacher) {
    var salary = teacher.salary || 0;
    var totalPaid = teacher.totalPaid || 0;
    var remaining = Math.max(0, salary - totalPaid);
    var yearly = salary * 12;
    var daily = Math.round(salary / 30);

    function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
    }
    setText('teacherMonthlySalaryDisplay', formatMoney(salary));
    setText('teacherTotalPaidDisplay', formatMoney(totalPaid));
    setText('teacherRemainingDisplay', formatMoney(remaining));
    setText('teacherYearlySalaryDisplay', formatMoney(yearly));
    setText('teacherDailySalaryDisplay', formatMoney(daily));
    setText('teacherTotalSalaryDisplay2', formatMoney(totalPaid));
}

function renderPayments(payments) {
    var container = document.getElementById('teacherPaymentsList');
    if (!container) return;

    var totalPaid = 0;
    if (payments && payments.length > 0) {
        totalPaid = payments.filter(function(p) { return p.status === 'paid' || p.status === 'Paid'; })
            .reduce(function(sum, p) { return sum + (p.amount || 0); }, 0);
    }
    if (currentTeacher) currentTeacher.totalPaid = totalPaid;

    if (!payments || payments.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>To\'lovlar mavjud emas</p></div>';
        return;
    }

    var total = payments.reduce(function(sum, p) { return sum + (p.amount || 0); }, 0);
    var totalEl = document.getElementById('teacherTotalSalaryDisplay2');
    if (totalEl) totalEl.textContent = formatMoney(total);

    var html = payments.map(function(p) {
        var sLabel = p.status === 'paid' || p.status === 'Paid' ? 'To\'langan' : p.status === 'pending' ? 'Kutilmoqda' : 'To\'lanmagan';
        var sClass = p.status === 'paid' || p.status === 'Paid' ? 'paid' : p.status === 'pending' ? 'pending' : 'unpaid';
        var sName = p.studentName || (p.student && (p.student.fullName || p.student.fullname)) || 'Noma\'lum';
        var pDate = p.paidAt || p.paidat || p.createdAt || p.createdat || p.paymentDate || p.date || null;

        return '<div class="payment-item-full">' +
            '<div class="payment-info">' +
                '<span class="payment-name">' + escapeHtml(sName) + '</span>' +
                '<span class="payment-date"><i class="fas fa-calendar-alt"></i> ' + formatDateTimeFull(pDate) + '</span>' +
            '</div>' +
            '<div class="payment-amount-box">' +
                '<span class="payment-amount">' + formatMoney(p.amount) + '</span>' +
                '<span class="status status-badge ' + sClass + '">' + sLabel + '</span>' +
            '</div>' +
        '</div>';
    }).join('');

    container.innerHTML = '<div class="payments-scroll-container">' + html + '</div>';
}

// ============================================================
// DAVOMAT TARIXI (QULF TIZIMI VA RANGLAR)
// ============================================================
function renderAttendance(attendances) {
    var container = document.getElementById('teacherAttendanceList');
    if (!container) return;

    var dateToCheck = attendanceFilterDate || new Date().toISOString().split('T')[0];
    var dayNames = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
    var dayName = dayNames[new Date(dateToCheck).getDay()];

    var dayLessons = teacherLessonsCache.filter(function(l) { return l.day === dayName; });
    var isManuallyUnlocked = window._forceUnlockTeacher || false;

    if (dayLessons.length === 0 && !isManuallyUnlocked) {
        container.innerHTML = `
            <div style="text-align:center;padding:30px 20px;color:var(--text-muted); background: var(--bg-hover); border-radius: 12px; border: 1px dashed var(--border-color);">
                <div style="width:60px; height:60px; border-radius:50%; background:var(--bg-card); display:flex; align-items:center; justify-content:center; margin:0 auto 12px;">
                    <i class="fas fa-lock" style="font-size:1.8rem;opacity:0.6;"></i>
                </div>
                <p style="font-weight:600; margin-bottom:8px; font-size:0.95rem; color:var(--text-primary);">Davomat qulflangan</p>
                <p style="font-size:0.8rem; margin-bottom:16px;">${formatDate(dateToCheck)} kuni dars yo'q (${dayName}).</p>
                <button onclick="window._forceUnlockTeacher = true; loadTeacherAttendance();" style="padding:8px 16px; background:var(--text-primary); color:var(--bg-primary); border:none; border-radius:8px; cursor:pointer; font-size:0.8rem; display:inline-flex; align-items:center; gap:6px;">
                    <i class="fas fa-unlock"></i> Qulfni ochish
                </button>
            </div>
        `;
        return;
    }

    var filtered = attendances;
    if (attendanceFilterDate) {
        filtered = attendances.filter(function(a) {
            return String(a.date || '').split('T')[0] === attendanceFilterDate;
        });
    }

    if (!filtered || filtered.length === 0) {
        var dDisplay = attendanceFilterDate ? formatDate(attendanceFilterDate) : 'Bugun';
        container.innerHTML = '<div class="empty-state"><p>' + dDisplay + ' kuni davomat mavjud emas</p></div>';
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
            '<div class="left"><span class="name">' + (a.date ? formatDate(a.date) : '-') + editedText + '</span>' + reasonHtml + '</div>' +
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
        var today = new Date().toISOString().split('T')[0];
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
        map.addControl(new LocationControl(), 'bottom-right');

        map.on('load', function() {
            mapReady = true;

            map.addSource('radius-circle', { type: 'geojson', data: createCircleGeoJSON(lat, lng, radius) });
            map.addLayer({ id: 'radius-fill', type: 'fill', source: 'radius-circle', paint: { 'fill-color': '#007aff', 'fill-opacity': 0.15 } });
            map.addLayer({ id: 'radius-line', type: 'line', source: 'radius-circle', paint: { 'line-color': '#007aff', 'line-width': 2, 'line-opacity': 0.8, 'line-dasharray': [2, 2] } });

            map.addSource('user-accuracy', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
            map.addLayer({ id: 'user-accuracy-fill', type: 'fill', source: 'user-accuracy', paint: { 'fill-color': '#007aff', 'fill-opacity': 0.1 } });
            map.addLayer({ id: 'user-accuracy-line', type: 'line', source: 'user-accuracy', paint: { 'line-color': '#007aff', 'line-width': 1 } });

            // ⭐ Skelet paytida o'lcham noto'g'ri bo'lgan bo'lsa, to'g'rilash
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
        var r = parseInt(this.value) || 100;
        if (mapMarker) {
            var p = mapMarker.getLngLat();
            updateRadiusCircle(p.lat, p.lng, r);
        }
    });

    rInput.addEventListener('blur', function() {
        var r = parseInt(this.value) || 100;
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
        return '<div class="map-search-result-item" data-lat="' + item.lat + '" data-lng="' + item.lon + '" data-name="' + name.replace(/"/g, '&quot;') + '"><i class="fas fa-map-marker-alt"></i><div class="result-info"><span class="result-name">' + escapeHtml(name) + '</span><span class="result-detail">' + escapeHtml(detail) + '</span></div></div>';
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
    rEl.innerHTML = '<div class="map-search-' + type + '">' + message + '</div>';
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
    var latitude = parseFloat(latInput.value), longitude = parseFloat(lngInput.value), radius = parseInt(rInput.value) || 100;
    if (isNaN(latitude) || isNaN(longitude)) { showMapStatus('Xato!', 'error'); return; }
    if (saveBtn) { saveBtn.disabled = true; saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saqlanmoqda...'; }
    showMapStatus('Saqlanmoqda...', 'loading');
    try {
        var token = localStorage.getItem('customerToken') || sessionStorage.getItem('customerToken');
        var baseUrl = window.__API_BASE_URL__ || (typeof API !== 'undefined' ? API.baseURL : '');
        var response = await fetch(baseUrl + '/api/teachers/' + teacherId + '/location', {
            method: 'PUT',
            headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude: latitude, longitude: longitude, radius: radius })
        });
        var data = await response.json();
        if (data.success) { showMapStatus('Manzil saqlandi!', 'success'); if (currentTeacher) currentTeacher.location = { latitude: latitude, longitude: longitude, radius: radius }; }
        else showMapStatus((data.message || 'Xatolik!'), 'error');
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

    var user = Auth.getUser();
    if (user) {
        var nameEl = document.getElementById('userName');
        var initialEl = document.getElementById('userInitial');
        if (nameEl) nameEl.textContent = user.fullName || 'Admin';
        if (initialEl) initialEl.textContent = Auth.getUserInitial();
    }

    var params = new URLSearchParams(window.location.search);
    teacherId = (params.get('id') || '').trim();

    if (!teacherId) { alert('O\'qituvchi ID topilmadi!'); setTimeout(function() { window.location.href = 'teachers.html'; }, 2000); return; }
    if (!isValidId(teacherId)) { alert('Noto\'g\'ri ID!'); setTimeout(function() { window.location.href = 'teachers.html'; }, 2000); return; }

    var today = new Date().toISOString().split('T')[0];
    var attDateInput = document.getElementById('attendanceDateFilter');
    if (attDateInput) { attDateInput.value = today; attendanceFilterDate = today; }

    // ⭐ Skeletni darhol ko'rsatish
    showTeacherProfileSkeleton();

    // ⭐ Barcha ma'lumotlarni parallel yuklash
    await Promise.all([
        loadTeacherProfile(),
        loadTeacherLessons(),
        loadTeacherPayments(),
        loadTeacherAttendance()
    ]);

    // ⭐ Skeletni yashirish va xabar berish
    hideTeacherProfileSkeleton();
    if (currentTeacher) {
        showGlassToast('O\'qituvchi profili yuklandi');
    }

    setupListeners();
    updateDivider();
    setTimeout(updateDivider, 100);
    window.addEventListener('resize', updateDivider);

    setInterval(function() {
        if (teacherLessonsCache.length > 0) renderWeeklyTimetable(teacherLessonsCache);
    }, 120000);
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

            renderProfile(currentTeacher);
            updateTeacherSalary(currentTeacher);
            await renderStudents(currentTeacher);

            var loc = currentTeacher.location || {};
            setTimeout(function() { initMap(loc.latitude || DEFAULT_CENTER[0], loc.longitude || DEFAULT_CENTER[1], loc.radius || 100); }, 300);
        } else {
            alert(data.message || 'O\'qituvchi topilmadi!');
            setTimeout(function() { window.location.href = 'teachers.html'; }, 2000);
        }
    } catch (e) { console.error('❌', e); alert('Tarmoq xatosi!'); }
}

async function loadTeacherLessons() {
    try {
        var lessonsData = await API.getTeacherLessons({ teacherId: teacherId });
        var lessons = (lessonsData.success && lessonsData.data) ? lessonsData.data : [];
        teacherLessonsCache = lessons;

        var today = new Date();
        var sd = new Date(today); sd.setDate(sd.getDate() - 60);
        var ed = new Date(today); ed.setDate(ed.getDate() + 30);

        var attData = await API.getAttendances({
            studentId: teacherId, type: 'teacher',
            dateFrom: sd.toISOString().split('T')[0],
            dateTo: ed.toISOString().split('T')[0]
        });

        var attList = (attData.success && attData.data) ? attData.data : [];
        attendanceByDate = {};
        attList.forEach(function(att) {
            var ds = att.date ? String(att.date).split('T')[0] : '';
            if (!ds) return;
            if (!attendanceByDate[ds]) attendanceByDate[ds] = [];
            var ad = new Date(ds);
            var dn = JS_DAY_TO_NAME[ad.getDay()];
            var at = att.time ? timeToMinutes(att.time) : null;
            var matched = null;

            matched = lessons.find(function(l) { return l.day === dn; });

            if (!matched && at !== null) {
                matched = lessons.find(function(l) {
                    return l.day === dn && timeToMinutes(l.startTime) <= at && timeToMinutes(l.endTime) > at;
                });
            }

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

        renderWorkingHours(lessons);
        renderWeeklyTimetable(lessons);
    } catch (e) { console.error('❌', e); renderWeeklyTimetable([]); }
}

async function loadTeacherPayments() {
    try {
        var data = await API.getPayments({ teacherId: teacherId });
        if (data.success) {
            var salaryPayments=(data.data||[]).filter(function(p){var pt=p.paymenttype||p.paymentType||'';return pt==='teacher_salary';});
            renderPayments(salaryPayments);
            if (currentTeacher && salaryPayments.length > 0) {
                var tp = salaryPayments.filter(function(p) { return p.status === 'paid' || p.status === 'Paid'; }).reduce(function(s, p) { return s + (p.amount || 0); }, 0);
                currentTeacher.totalPaid = tp;
                updateTeacherSalary(currentTeacher);
            }
        }
    } catch (e) { console.error('❌', e); }
}

async function loadTeacherAttendance() {
    try {
        var ed = new Date(attendanceFilterDate); var sd = new Date(attendanceFilterDate);
        sd.setDate(sd.getDate() - 10); ed.setDate(ed.getDate() + 10);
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
        nb.addEventListener('click', function() { if (confirm('Chiqmoqchimisiz?')) Auth.logout(); });
    }
    var backBtn = document.getElementById('backButton');
    if (backBtn) backBtn.addEventListener('click', function(e) { e.preventDefault(); window.location.href = 'teachers.html'; });
    var saveBtn = document.getElementById('saveMapBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveMapLocation);
    setupAttendanceFilter();
}

// ============================================================
// PAYROLL INTEGRATION
// ============================================================
(function initTeacherPayrollProfile(){
    async function refresh(){
        if(!currentTeacher||!teacherId)return;
        const payRes=await API.getPayments({teacherId:teacherId,limit:1000});
        const payments=(payRes.data||[]).filter(p=>(p.paymenttype||p.paymentType)==='teacher_salary');
        const status=PayrollEngine.calculateCycleStatus(currentTeacher,payments,Date.now(),'teacher');
        const profile=document.getElementById('profileCard')||document.querySelector('.profile-card');
        if(profile){let live=profile.querySelector('[data-payroll-live]');if(!live){live=document.createElement('div');live.setAttribute('data-payroll-live','');live.style.cssText='margin-top:12px;padding:10px;border-radius:10px;background:var(--bg-hover);';profile.appendChild(live);}live.innerHTML=`<strong>${currentTeacher.salaryType||currentTeacher.salarytype||'monthly'} · ${currentTeacher.paymentTiming||currentTeacher.paymenttiming||'end'}</strong><br>Keyingi: ${status.nextDueAt?PayrollEngine.formatCountdown(status.msUntilNextDue):'—'} ${status.dueCount?`<span style="color:#fff;background:#ef4444;border-radius:999px;padding:2px 8px">${status.dueCount} ta to'lov vaqti kelgan</span>`:''}`;}
        const box=document.getElementById('teacherDebtsList'); if(box){box.innerHTML=`<b>Jami qarz: ${status.totalDebt.toLocaleString('uz-UZ')} so'm · ${status.dueCount} ta davr</b>`+(status.periods.filter(p=>p.debt>0).map(p=>`<div style="padding:10px;border-bottom:1px solid var(--border-color)">${p.periodLabel} — Belgilangan: ${p.expected.toLocaleString('uz-UZ')}, To'langan: ${p.paid.toLocaleString('uz-UZ')}, Qarz: ${p.debt.toLocaleString('uz-UZ')} <button type="button" onclick="window.__payTeacherPeriod=${p.debt};document.getElementById('teacherPayBtn').click()">To'lash</button></div>`).join('')||'<p>Qarzdorlik yo‘q</p>');}
    }
    document.getElementById('teacherPayBtn')?.addEventListener('click',async()=>{const amount=window.__payTeacherPeriod||(currentTeacher?.salary||0);if(!amount||amount<=0)return;const r=await API.createPayment({teacherId:teacherId,paymentType:'teacher_salary',amount,status:'paid',paidAt:new Date().toISOString(),paymentMethod:'cash',month:new Date().toLocaleDateString('uz-UZ')});if(r.success){window.__payTeacherPeriod=0;window.dispatchEvent(new CustomEvent('crm:payroll-updated'));await refresh();await loadTeacherPayments();}});
    refresh();setInterval(refresh,1000);
})();
